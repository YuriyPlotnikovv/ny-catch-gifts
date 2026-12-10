// Интерфейс: оверлеи, HUD, баннеры, вспышка пропуска
NYGame.UI = (() => {
  const root = document.querySelector('[data-game]');

  if (!root) {
    return null;
  }

  const CONFIG = NYGame.CONFIG;
  const {formatTime} = NYGame.utils;
  const hud = root.querySelector('[data-hud]');
  const scoreNode = root.querySelector('[data-hud-score]');
  const timeNode = root.querySelector('[data-hud-time]');
  const livesNode = root.querySelector('[data-hud-lives]');
  const banner = root.querySelector('[data-banner]');
  const flash = root.querySelector('[data-game-flash]');
  const game = root;
  const muteButtons = root.querySelectorAll('[data-action="mute"]');
  const overlays = {};

  root.querySelectorAll('[data-overlay]').forEach((node) => {
    overlays[node.dataset.overlay] = node;
  });

  let bannerTimer = 0;

  const showOverlay = (name) => {
    Object.keys(overlays).forEach((key) => {
      overlays[key].hidden = key !== name;
    });

    if (name && overlays[name]) {
      const focusable = overlays[name].querySelector('button, a');

      if (focusable) {
        window.setTimeout(() => focusable.focus(), 50);
      }
    }
  };

  const showHud = (show) => {
    hud.hidden = !show;
  };

  const setScore = (value) => {
    scoreNode.textContent = String(value);
  };

  const setTime = (seconds) => {
    timeNode.textContent = formatTime(seconds);
  };

  const createHeart = (lost, extra) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

    svg.setAttribute('class', 'hud__heart' + (lost ? ' hud__heart--lost' : '') + (extra ? ' hud__heart--extra' : ''));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');

    use.setAttribute('href', '#icon-heart');
    svg.appendChild(use);

    return svg;
  };

  const setLives = (lives) => {
    livesNode.innerHTML = '';
    livesNode.setAttribute('data-lives', String(lives));

    for (let i = 0; i < CONFIG.lives.max; i += 1) {
      livesNode.appendChild(createHeart(i >= lives, i >= CONFIG.lives.base));
    }
  };

  const setMuted = (muted) => {
    const label = muted ? (window.MESSAGES.unmute) : (window.MESSAGES.mute);

    muteButtons.forEach((button) => {
      const use = button.querySelector('use');

      if (use) {
        use.setAttribute('href', `#icon-sound-${muted ? 'off' : 'on'}`);
      }

      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
      button.setAttribute('aria-pressed', muted ? 'true' : 'false');

      if (button.hasAttribute('data-mute-label')) {
        button.textContent = label;
      }
    });
  };

  const setSoundAvailable = (available) => {
    muteButtons.forEach((button) => {
      button.hidden = !available;
    });
  };

  const setBurst = (active) => {
    game.classList.toggle('game--burst', active);
  };

  const showBanner = (text, duration = 2000, modifier = '') => {
    window.clearTimeout(bannerTimer);
    banner.textContent = text;
    banner.className = 'banner' + (modifier ? ` banner--${modifier}` : '');
    banner.style.setProperty('--banner-duration', `${duration}ms`);
    banner.hidden = false;
    bannerTimer = window.setTimeout(() => {
      banner.hidden = true;
    }, duration);
  };

  const flashMiss = () => {
    flash.classList.remove('game__flash--miss');

    void flash.offsetWidth;
    flash.classList.add('game__flash--miss');
  };

  const setPlaying = (playing) => {
    document.body.classList.toggle('is-playing', playing);
  };

  const setFinalScore = (score) => {
    const node = root.querySelector('[data-final-score]');

    if (node) {
      node.textContent = String(score);
    }
  };

  const setPauseStats = (state) => {
    const score = root.querySelector('[data-pause-score]');
    const time = root.querySelector('[data-pause-time]');

    if (score) {
      score.textContent = String(state.score);
    }

    if (time) {
      time.textContent = formatTime(state.time);
    }
  };

  const setReason = (text) => {
    const node = root.querySelector('[data-game-reason]');

    if (node) {
      node.textContent = text;
    }
  };

  const shareButton = root.querySelector('[data-action="share"]');
  const shareLabel = root.querySelector('[data-share-label]');
  const shareDefaultLabel = shareLabel ? shareLabel.textContent : '';
  let shareTimer = 0;

  const setShareable = (available) => {
    if (shareButton) {
      shareButton.hidden = !available;
    }
  };

  const setShareCopied = (copied) => {
    if (!shareLabel) {
      return;
    }

    window.clearTimeout(shareTimer);
    shareLabel.textContent = copied ? window.MESSAGES.share.copied : shareDefaultLabel;

    if (copied) {
      shareTimer = window.setTimeout(() => {
        shareLabel.textContent = shareDefaultLabel;
      }, 2500);
    }
  };

  return {
    showOverlay,
    showHud,
    setScore,
    setTime,
    setLives,
    setMuted,
    setSoundAvailable,
    setBurst,
    showBanner,
    flashMiss,
    setPlaying,
    setFinalScore,
    setPauseStats,
    setReason,
    setShareable,
    setShareCopied,
    scoreForm: root.querySelector('[data-score-form]'),
  };
})();
