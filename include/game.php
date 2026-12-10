<?php
// Игровое поле: canvas, HUD, оверлеи и музыка. Настройки и тексты уходят в JS через window.GAME_CONFIG / window.MESSAGES

use core\ScoreBoard;
use core\Tools;

global $MESS, $LANG;

$gameConfig = [
    'lang' => $LANG,
    'assets' => [
        'gifts' => [],
        'candy' => Tools::resolveAsset('candy'),
        'bag' => Tools::resolveAsset('bag'),
        'sleigh' => Tools::resolveAsset('sleigh'),
        'yaga' => Tools::resolveAsset('yaga'),
    ],
    'music' => Tools::resolveMusic(),
    'scoresUrl' => '/ajax/scores.php',
    'tokenUrl' => '/ajax/game-token.php',
    'nameMaxLength' => (new ScoreBoard())->getNameMaxLength(),
];

for ($i = 1; $i <= 6; $i++) {
    $gameConfig['assets']['gifts'][] = Tools::resolveAsset("gift-{$i}");
}

$messages = [
    'ready' => $MESS['game']['ready'],
    'burst' => $MESS['game']['burst'],
    'candy' => $MESS['game']['candy'],
    'mute' => $MESS['hud']['mute'],
    'unmute' => $MESS['hud']['unmute'],
    'pause' => $MESS['hud']['pause'],
    'end' => $MESS['hud']['end'],
    'reasonLives' => $MESS['gameOver']['reasonLives'],
    'reasonManual' => $MESS['gameOver']['reasonManual'],
    'share' => $MESS['share'],
    'form' => [
        'success' => $MESS['form']['success'],
    ],
    'errors' => $MESS['errors'],
    'leaderboard' => [
        'empty' => $MESS['leaderboard']['empty'],
        'rank' => $MESS['leaderboard']['rank'],
        'name' => $MESS['leaderboard']['name'],
        'score' => $MESS['leaderboard']['score'],
    ],
];

$jsonFlags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS;
?>

<section class="game" data-game>
    <canvas class="game__canvas"
            data-game-canvas
            aria-label="<?= $MESS['welcome']['title'] ?>"
    ></canvas>

    <div class="game__flash" data-game-flash aria-hidden="true"></div>

    <div class="hud" data-hud hidden>
        <div class="hud__stats">
            <span class="hud__stat" title="<?= $MESS['hud']['score'] ?>">
                <svg class="hud__icon" aria-hidden="true" focusable="false">
                    <use href="#icon-gift"/>
                </svg>
                <b class="hud__value" data-hud-score>0</b>
            </span>

            <span class="hud__stat" title="<?= $MESS['hud']['time'] ?>">
                <svg class="hud__icon" aria-hidden="true" focusable="false">
                    <use href="#icon-time"/>
                </svg>
                <b class="hud__value" data-hud-time>0:00</b>
            </span>

            <span class="hud__stat hud__stat--lives" data-hud-lives title="<?= $MESS['hud']['lives'] ?>"></span>
        </div>

        <div class="hud__controls">
            <button class="hud__button"
                    type="button"
                    data-action="mute"
                    aria-label="<?= $MESS['hud']['mute'] ?>"
                    title="<?= $MESS['hud']['mute'] ?>"
            >
                <svg class="hud__icon" aria-hidden="true" focusable="false">
                    <use href="#icon-sound-on"/>
                </svg>
            </button>

            <button class="hud__button"
                    type="button"
                    data-action="pause"
                    aria-label="<?= $MESS['hud']['pause'] ?>"
                    title="<?= $MESS['hud']['pause'] ?>"
            >
                <svg class="hud__icon" aria-hidden="true" focusable="false">
                    <use href="#icon-pause"/>
                </svg>
            </button>

            <button class="hud__button"
                    type="button"
                    data-action="end"
                    aria-label="<?= $MESS['hud']['end'] ?>"
                    title="<?= $MESS['hud']['end'] ?>"
            >
                <svg class="hud__icon" aria-hidden="true" focusable="false">
                    <use href="#icon-stop"/>
                </svg>
            </button>
        </div>
    </div>

    <div class="banner" data-banner hidden aria-live="polite"></div>

    <div class="overlay overlay--welcome" data-overlay="welcome">
        <div class="overlay__panel">
            <div class="overlay__columns">
                <div class="overlay__main">
                    <header class="overlay__header">
                        <div class="overlay__heading">
                            <p class="eyebrow">
                                <?= $MESS['welcome']['label'] ?>
                            </p>

                            <h1 class="overlay__title">
                                <?= $MESS['welcome']['title'] ?>
                            </h1>
                        </div>
                    </header>

                    <p class="overlay__text">
                        <?= $MESS['welcome']['text'] ?>
                    </p>

                    <div class="overlay__actions">
                        <button class="overlay__button button button--primary" type="button" data-action="start">
                            <?= $MESS['welcome']['start'] ?>
                        </button>
                    </div>

                    <section class="overlay__section">
                        <h2 class="section-title">
                            <?= $MESS['rules']['title'] ?>
                        </h2>

                        <?php Tools::includeFile('hints'); ?>
                    </section>
                </div>

                <aside class="overlay__side">
                    <?php Tools::includeFile('leaderboard'); ?>
                </aside>
            </div>
        </div>
    </div>

    <div class="overlay overlay--pause" data-overlay="pause" hidden>
        <div class="overlay__panel">
            <header class="overlay__header">
                <div class="overlay__heading">
                    <p class="eyebrow">
                        <?= $MESS['pause']['label'] ?>
                    </p>

                    <h2 class="overlay__title">
                        <?= $MESS['pause']['title'] ?>
                    </h2>
                </div>

                <div class="overlay__stats">
                    <div class="stat">
                        <span class="stat__label">
                            <?= $MESS['hud']['score'] ?>
                        </span>
                        <b class="stat__value" data-pause-score>0</b>
                    </div>

                    <div class="stat">
                        <span class="stat__label">
                            <?= $MESS['hud']['time'] ?>
                        </span>
                        <b class="stat__value" data-pause-time>0:00</b>
                    </div>
                </div>
            </header>

            <p class="overlay__text">
                <?= $MESS['pause']['text'] ?>
            </p>

            <div class="overlay__actions">
                <button class="overlay__button button button--primary"
                        type="button"
                        data-action="resume"
                >
                    <?= $MESS['pause']['resume'] ?>
                </button>

                <button class="overlay__button button button--secondary"
                        type="button"
                        data-action="end"
                >
                    <?= $MESS['pause']['end'] ?>
                </button>

                <button class="overlay__button button button--secondary"
                        type="button"
                        data-action="mute"
                        data-mute-label
                >
                    <?= $MESS['hud']['mute'] ?>
                </button>
            </div>

            <section class="overlay__section">
                <h2 class="section-title">
                    <?= $MESS['rules']['title'] ?>
                </h2>

                <?php Tools::includeFile('hints'); ?>
            </section>
        </div>
    </div>

    <div class="overlay overlay--game-over" data-overlay="game-over" hidden>
        <div class="overlay__panel">
            <div class="overlay__columns">
                <div class="overlay__main">
                    <header class="overlay__header">
                        <div class="overlay__heading">
                            <p class="eyebrow" data-game-reason></p>

                            <h2 class="overlay__title">
                                <?= $MESS['gameOver']['title'] ?>
                            </h2>
                        </div>

                        <div class="stat stat--score">
                            <span class="stat__label">
                                <?= $MESS['gameOver']['score'] ?>
                            </span>
                            <b class="stat__value" data-final-score>0</b>
                        </div>
                    </header>

                    <div class="overlay__controls">
                        <?php Tools::includeFile('score-form'); ?>

                        <div class="overlay__actions">
                            <button class="overlay__button button button--primary"
                                    type="button"
                                    data-action="restart"
                            >
                                <?= $MESS['gameOver']['restart'] ?>
                            </button>

                            <a class="overlay__button button button--secondary"
                               href="/"
                               data-action="home"
                            >
                                <?= $MESS['gameOver']['home'] ?>
                            </a>

                            <button class="overlay__button overlay__button--wide button button--secondary"
                                    type="button"
                                    data-action="share"
                                    hidden
                            >
                                <svg class="button__icon" aria-hidden="true" focusable="false">
                                    <use href="#icon-share"/>
                                </svg>

                                <span data-share-label>
                                    <?= $MESS['gameOver']['share'] ?>
                                </span>
                            </button>
                        </div>
                    </div>
                </div>

                <aside class="overlay__side">
                    <?php Tools::includeFile('leaderboard'); ?>
                </aside>
            </div>
        </div>
    </div>

    <audio class="game__music"
           data-game-music
           src="<?= $gameConfig['music'] ?>"
           loop
           preload="none"
    ></audio>
</section>

<script>
    window.GAME_CONFIG = <?= json_encode($gameConfig, $jsonFlags) ?>;
    window.MESSAGES = <?= json_encode($messages, $jsonFlags) ?>;
</script>
