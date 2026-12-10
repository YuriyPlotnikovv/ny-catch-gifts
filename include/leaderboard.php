<?php
// Таблица рекордов: серверный рендер top-N, JS обновляет её через data-leaderboard.

use core\ScoreBoard;

global $MESS;

$scores = (new ScoreBoard())->getTop();
?>

<section class="leaderboard" data-leaderboard aria-label="<?= $MESS['leaderboard']['title'] ?>">
    <h2 class="leaderboard__title section-title">
        <?= $MESS['leaderboard']['title'] ?>
    </h2>

    <?php if (count($scores) === 0): ?>
        <p class="leaderboard__empty" data-leaderboard-empty>
            <?= $MESS['leaderboard']['empty'] ?>
        </p>
    <?php else: ?>
        <table class="leaderboard__table">
            <thead class="leaderboard__head">
            <tr>
                <th class="leaderboard__cell leaderboard__cell--rank" scope="col">
                    <?= $MESS['leaderboard']['rank'] ?>
                </th>

                <th class="leaderboard__cell" scope="col">
                    <?= $MESS['leaderboard']['name'] ?>
                </th>

                <th class="leaderboard__cell leaderboard__cell--score" scope="col">
                    <?= $MESS['leaderboard']['score'] ?>
                </th>
            </tr>
            </thead>
            <tbody class="leaderboard__body" data-leaderboard-rows>
            <?php foreach ($scores as $row): ?>
                <tr class="leaderboard__row">
                    <td class="leaderboard__cell leaderboard__cell--rank">
                        <?= (int)$row['rank'] ?>
                    </td>

                    <td class="leaderboard__cell leaderboard__cell--name">
                        <?= $row['name'] ?>
                    </td>

                    <td class="leaderboard__cell leaderboard__cell--score">
                        <?= (int)$row['score'] ?>
                    </td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
    <?php endif; ?>
</section>
