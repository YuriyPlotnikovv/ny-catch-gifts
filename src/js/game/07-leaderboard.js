// Таблица рекордов: обновляет все [data-leaderboard] (серверный рендер + JS)
NYGame.Leaderboard = (() => {
  const labels = () => (window.MESSAGES && window.MESSAGES.leaderboard) || {};

  let highlightRank = 0;

  const buildTable = (scores, labelsData) => {
    const table = document.createElement('table');

    table.className = 'leaderboard__table';

    const head = document.createElement('thead');

    head.className = 'leaderboard__head';

    const headRow = document.createElement('tr');

    [
      ['leaderboard__cell leaderboard__cell--rank', labelsData.rank],
      ['leaderboard__cell', labelsData.name],
      ['leaderboard__cell leaderboard__cell--score', labelsData.score],
    ].forEach(([className, text]) => {
      const cell = document.createElement('th');

      cell.className = className;
      cell.scope = 'col';
      cell.textContent = text;
      headRow.appendChild(cell);
    });

    head.appendChild(headRow);

    const body = document.createElement('tbody');

    body.className = 'leaderboard__body';
    body.setAttribute('data-leaderboard-rows', '');

    scores.forEach((row) => {
      const tr = document.createElement('tr');

      tr.className = 'leaderboard__row' + (row.rank === highlightRank ? ' leaderboard__row--you' : '');

      const rank = document.createElement('td');

      rank.className = 'leaderboard__cell leaderboard__cell--rank';
      rank.textContent = String(row.rank);

      const name = document.createElement('td');

      name.className = 'leaderboard__cell leaderboard__cell--name';
      name.textContent = row.name;

      const score = document.createElement('td');

      score.className = 'leaderboard__cell leaderboard__cell--score';
      score.textContent = String(row.score);

      tr.append(rank, name, score);
      body.appendChild(tr);
    });

    table.append(head, body);

    return table;
  };

  const render = (scores) => {
    const list = Array.isArray(scores) ? scores : [];

    document.querySelectorAll('[data-leaderboard]').forEach((section) => {
      section.querySelectorAll('.leaderboard__table, .leaderboard__empty').forEach((node) => node.remove());

      if (list.length === 0) {
        const empty = document.createElement('p');

        empty.className = 'leaderboard__empty';
        empty.textContent = labels().empty;
        section.appendChild(empty);

        return;
      }

      section.appendChild(buildTable(list, labels()));
    });
  };

  const refresh = (limit = 10) => {
    const url = window.GAME_CONFIG && window.GAME_CONFIG.scoresUrl;

    if (!url) {
      return;
    }

    NYGame.ScoreAPI.fetchScores(url, limit)
      .then((response) => {
        if (response.ok && response.data && response.data.success) {
          render(response.data.scores);
        }
      });
  };

  document.addEventListener('ny:leaderboard-update', (event) => {
    const detail = event.detail || {};

    highlightRank = Number(detail.rank) || 0;
    render(detail.scores);
  });

  return {render, refresh};
})();
