// Обращения к серверу: таблица рекордов, токен игры, сохранение результата
NYGame.ScoreAPI = (() => {
  const TIMEOUT = 10000;

  const request = (url, options = {}) => {
    if (!window.fetch) {
      return Promise.resolve({ok: false, status: 0, data: null});
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT);

    return window.fetch(url, {...options, signal: controller.signal})
      .then((response) => response.text().then((text) => {
        let data = null;

        try {
          data = text ? JSON.parse(text) : null;
        }
        catch (error) {
          data = null;
        }

        return {ok: response.ok, status: response.status, data};
      }))
      .catch(() => ({ok: false, status: 0, data: null}))
      .finally(() => window.clearTimeout(timer));
  };

  return {
    fetchScores: (url, limit = 10) => request(`${url}?limit=${limit}`),

    fetchToken: (url) => request(url, {method: 'POST'}),

    saveScore: (url, payload) => request(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    }),
  };
})();
