// Фоновая музыка: запуск по кнопке «Начать» (жест пользователя), mute хранится в localStorage
NYGame.Audio = (element) => {
  const config = NYGame.CONFIG.audio;
  const storage = NYGame.CONFIG.storage;
  let available = Boolean(element && element.getAttribute('src'));
  let muted = false;

  try {
    muted = localStorage.getItem(storage.mutedKey) === '1';
  }
  catch (error) {
    muted = false;
  }

  if (available) {
    element.volume = config.volume;
    element.muted = muted;
  } else if (element) {
    element.removeAttribute('src');
  }

  const setMuted = (value) => {
    muted = value;

    if (available) {
      element.muted = muted;
    }

    try {
      localStorage.setItem(storage.mutedKey, muted ? '1' : '0');
    }
    catch (error) {
      // Хранилище недоступно — просто не запоминаем
    }
  };

  const play = () => {
    if (!available) {
      return;
    }

    const playing = element.play();

    if (playing && typeof playing.catch === 'function') {
      playing.catch(() => {
        // Браузер не дал запустить звук — играем без музыки
      });
    }
  };

  const stop = () => {
    if (!available) {
      return;
    }

    element.pause();

    try {
      element.currentTime = 0;
    }
    catch (error) {
      // Некоторые браузеры не дают перемотать незагруженный файл
    }
  };

  return {
    play,
    stop,
    setMuted,
    toggleMute: () => {
      setMuted(!muted);

      return muted;
    },
    isMuted: () => muted,
    isAvailable: () => available,
  };
};
