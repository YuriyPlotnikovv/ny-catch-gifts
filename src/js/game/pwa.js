// Service worker (sw.js в корне): игра открывается без сети и устанавливается на домашний экран.
(() => {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Не удалось зарегистрировать (нет сети, режим инкогнито) — игра работает как обычная страница
    });
  });
})();
