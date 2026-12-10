// Оркестратор игры: связывает движок, интерфейс, музыку и сервер
(() => {
  const root = document.querySelector('[data-game]');

  if (!root || !window.NYGame || !window.NYGame.Engine) {
    return;
  }

  const {CONFIG, Assets, Audio, Engine, ScoreAPI, Leaderboard, UI} = window.NYGame;
  const {getPluralForm} = window.NYGame.utils;

  if (!UI) {
    return;
  }

  const appConfig = window.GAME_CONFIG || {};
  const messages = window.MESSAGES || {};
  const gameKey = CONFIG.storage.gameKey;
  const TOKEN_RETRIES = 5;
  const TOKEN_RETRY_DELAY = 15000;
  const SNAPSHOT_TTL = 60000;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = root.querySelector('[data-game-canvas]');

  const assetsReady = Assets.load(appConfig.assets || {});

  const audio = Audio(root.querySelector('[data-game-music]'));
  const engine = Engine.create({
    canvas,
    assets: Assets.images,
    reducedMotion,
    messages: {candy: messages.candy},
    callbacks: {
      onScore: UI.setScore,
      onLives: UI.setLives,
      onTime: UI.setTime,
      onReady: () => UI.showBanner(messages.ready, CONFIG.intro.readyDuration * 1000, 'start'),
      onBurst: (active) => {
        UI.setBurst(active);

        if (active) {
          UI.showBanner(messages.burst, CONFIG.burst.bannerDuration);
        }
      },
      onMiss: UI.flashMiss,
      onGameOver: (result) => {
        audio.stop();
        UI.showHud(false);
        UI.setBurst(false);
        UI.setPlaying(false);
        UI.setReason(result.reason === 'lives' ? messages.reasonLives : messages.reasonManual);
        UI.setFinalScore(result.score);
        lastScore = result.score;
        UI.setShareable(result.score > 0);
        UI.showOverlay('game-over');
        Leaderboard.refresh();
        document.dispatchEvent(new CustomEvent('ny:game-over', {
          detail: {score: result.score, reason: result.reason, time: result.time, token, canSave: Boolean(token)},
        }));
      },
    },
  });

  let token = '';
  let tokenTimer = 0;
  let retries = 0;
  let playing = false;

  const requestToken = () => {
    if (!appConfig.tokenUrl) {
      return;
    }

    ScoreAPI.fetchToken(appConfig.tokenUrl)
      .then((response) => {
        if (response.ok && response.data && response.data.token) {
          token = response.data.token;
        } else {
          scheduleTokenRetry();
        }
      });
  };

  const scheduleTokenRetry = () => {
    if (retries >= TOKEN_RETRIES || !playing) {
      return;
    }

    retries += 1;
    tokenTimer = window.setTimeout(requestToken, TOKEN_RETRY_DELAY);
  };

  const sessionStore = (action, ...args) => {
    try {
      return window.sessionStorage[action](...args);
    }
    catch (error) {
      return null;
    }
  };

  const saveGame = () => {
    const game = engine.snapshot();

    if (!game) {
      sessionStore('removeItem', gameKey);

      return;
    }

    sessionStore('setItem', gameKey, JSON.stringify({savedAt: Date.now(), token, game}));
  };

  const restoreGame = () => {
    const raw = sessionStore('getItem', gameKey);

    sessionStore('removeItem', gameKey);

    if (!raw) {
      return;
    }

    let snapshot = null;

    try {
      snapshot = JSON.parse(raw);
    }
    catch (error) {
      return;
    }

    const savedAt = snapshot ? snapshot.savedAt : NaN;

    if (!Number.isFinite(savedAt) || Date.now() - savedAt > SNAPSHOT_TTL || !engine.restore(snapshot.game)) {
      return;
    }

    token = typeof snapshot.token === 'string' ? snapshot.token : '';
    playing = true;
    retries = 0;
    UI.showOverlay('pause');
    UI.showHud(true);
    UI.setPlaying(true);
    UI.setBurst(engine.getState().burst);
    UI.setPauseStats(engine.getState());

    assetsReady.then(() => engine.resize());

    if (!token) {
      requestToken();
    }
  };

  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  let lastScore = 0;

  const copyBySelection = (text) => {
    const field = document.createElement('textarea');

    field.value = text;
    field.className = 'visually-hidden';
    field.setAttribute('readonly', '');
    document.body.appendChild(field);

    field.select();
    field.setSelectionRange(0, field.value.length);

    let copied = false;

    try {
      copied = document.execCommand('copy');
    }
    catch (error) {
      copied = false;
    }

    document.body.removeChild(field);

    if (copied) {
      UI.setShareCopied(true);
    }
  };

  const copyToClipboard = (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(() => UI.setShareCopied(true))
        .catch(() => copyBySelection(text));

      return;
    }

    copyBySelection(text);
  };

  const shareResult = () => {
    const share = messages.share || {};
    const forms = share.forms || [];
    const unit = forms.length === 3 ? ` ${getPluralForm(lastScore, forms)}` : '';
    const text = (share.text || '').replace('{score}', lastScore + unit);
    const url = window.location.origin + window.location.pathname;

    if (!navigator.share) {
      copyToClipboard(`${text} ${url}`);

      return;
    }

    navigator.share({title: share.title || '', text: isIOS ? `${text} ${url}` : text, url})
      .catch((error) => {
        if (!error || error.name !== 'AbortError') {
          copyToClipboard(`${text} ${url}`);
        }
      });
  };

  const startGame = () => {
    audio.play();
    UI.showOverlay(null);
    UI.showHud(true);
    UI.setPlaying(true);
    UI.setBurst(false);

    playing = true;
    window.clearTimeout(tokenTimer);
    retries = 0;
    token = '';
    requestToken();

    engine.playIntro();
  };

  const pauseGame = () => {
    engine.pause();
    UI.setPauseStats(engine.getState());
    UI.showOverlay('pause');
  };

  const resumeGame = () => {
    audio.play();
    UI.showOverlay(null);
    engine.resume();
  };

  const goHome = () => {
    playing = false;
    window.clearTimeout(tokenTimer);
    engine.reset();
    audio.stop();
    UI.showOverlay('welcome');
    UI.showHud(false);
    UI.setPlaying(false);
    Leaderboard.refresh();
  };

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');

    if (!button) {
      return;
    }

    switch (button.dataset.action) {
      case 'start':
      case 'restart':
        startGame();
        break;
      case 'pause':
        pauseGame();
        break;
      case 'resume':
        resumeGame();
        break;
      case 'end':
        engine.end('manual');
        break;
      case 'mute':
        UI.setMuted(audio.toggleMute());
        break;
      case 'home':
        event.preventDefault();
        goHome();
        break;
      case 'share':
        shareResult();
        break;
      default:
        break;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
      return;
    }

    const phase = engine.getState().phase;

    if (phase === 'running') {
      pauseGame();
    } else if (phase === 'paused') {
      resumeGame();
    }
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-lang-switch]');

    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    saveGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.getState().phase === 'running') {
      pauseGame();
    }
  });

  UI.setMuted(audio.isMuted());
  UI.setSoundAvailable(audio.isAvailable());
  Leaderboard.refresh();
  restoreGame();
})();
