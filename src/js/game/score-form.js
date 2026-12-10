// Форма сохранения рекорда
(() => {
  const root = document.querySelector('[data-vue="score-form"]');

  if (!root || !window.Vue || !window.NYGame || !window.NYGame.ScoreAPI) {
    return;
  }

  const {createApp, ref, watch} = window.Vue;
  const messages = window.MESSAGES || {};
  const appConfig = window.GAME_CONFIG || {};
  const nameKey = window.NYGame.CONFIG.storage.nameKey;
  let lastResult = null;

  const getStoredName = () => {
    try {
      return window.localStorage.getItem(nameKey) || '';
    }
    catch (error) {
      return '';
    }
  };

  const normalizeName = (value) => String(value || '').trim().replace(/\s+/g, ' ');

  createApp({
    setup() {
      const name = ref(getStoredName());
      const error = ref('');
      const invalid = ref(false);
      const attempted = ref(false);
      const state = ref('idle');
      const message = ref('');
      const input = ref(null);

      const validationError = (value) => {
        const maxLength = Number(appConfig.nameMaxLength) || 20;

        if (!value) {
          return messages.errors.nameRequired;
        }

        if (value.length > maxLength) {
          return messages.errors.nameTooLong.replace('{max}', maxLength);
        }

        return '';
      };

      const validateName = () => {
        error.value = validationError(normalizeName(name.value));
        invalid.value = Boolean(error.value);

        return !invalid.value;
      };

      const submit = () => {
        if (state.value !== 'idle') {
          return;
        }

        attempted.value = true;

        if (!validateName()) {
          if (input.value) {
            input.value.focus();
          }

          return;
        }

        error.value = '';

        if (!lastResult || !lastResult.token) {
          error.value = messages.errors.network;

          return;
        }

        state.value = 'submitting';

        NYGame.ScoreAPI.saveScore(appConfig.scoresUrl, {
          name: normalizeName(name.value),
          score: lastResult.score,
          token: lastResult.token,
        })
          .then((response) => {
            const data = response.data || {};

            if (response.ok && data.success) {
              state.value = 'success';
              message.value = (messages.form.success || '').replace('{rank}', data.rank);

              try {
                window.localStorage.setItem(nameKey, normalizeName(name.value));
              }
              catch (storageError) {
                // Хранилище недоступно — имя не запомним
              }

              document.dispatchEvent(new CustomEvent('ny:leaderboard-update', {
                detail: {
                  scores: data.scores,
                  rank: data.rank,
                },
              }));
            } else {
              state.value = 'idle';
              invalid.value = data.state === 'VALIDATION_ERROR';
              error.value = messages.errors[data.state] || messages.errors.SAVE_ERROR;
            }
          })
          .catch(() => {
            state.value = 'idle';
            invalid.value = false;
            error.value = messages.errors.network;
          });
      };

      watch(name, () => {
        if (attempted.value && state.value === 'idle' && invalid.value) {
          validateName();
        }
      });

      document.addEventListener('ny:game-over', (event) => {
        lastResult = event.detail || null;
        attempted.value = false;
        name.value = getStoredName();
        message.value = '';
        invalid.value = false;

        if (lastResult && lastResult.score > 0) {
          root.hidden = false;
          state.value = lastResult.canSave ? 'idle' : 'unavailable';
          error.value = lastResult.canSave ? '' : messages.errors.network;
        } else {
          root.hidden = true;
        }
      });

      return {name, error, invalid, state, message, input, submit};
    },
  }).mount(root);
})();
