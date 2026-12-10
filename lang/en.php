<?php
// Interface texts (English version)

return [
    'meta' => [
        'title' => 'Catch the Gifts — New Year game',
        'description' => 'A New Year browser game: catch falling gifts, collect candies and bags of gifts, set records and make it to the leaderboard.',
    ],
    'manifest' => [
        'name' => 'Catch the Gifts',
        'shortName' => 'Gifts',
    ],
    'welcome' => [
        'label' => 'New Year game',
        'title' => 'Catch the Gifts',
        'text' => 'Gifts are falling from the sky — catch them all! A missed gift costs a life, a candy restores a life, and a bag of gifts brings several points at once. Beware of Baba Yaga: clicking her costs you gifts! Warning: once a minute the gifts speed up for a while!',
        'start' => 'Start',
    ],
    'rules' => [
        'title' => 'How to play',
        'items' => [
            'gift' => ['label' => 'Gift', 'value' => '+1'],
            'candy' => ['label' => 'Candy', 'value' => '+1 life', 'note' => 'max 8'],
            'bag' => ['label' => 'Bag of gifts', 'value' => '+5…10'],
            'pause' => ['label' => 'Pause', 'value' => 'Esc'],
            'yaga' => ['label' => 'Baba Yaga', 'value' => '−1…10', 'note' => 'do not click her'],
        ],
    ],
    'hud' => [
        'score' => 'Gifts',
        'time' => 'Time',
        'lives' => 'Lives',
        'mute' => 'Mute',
        'unmute' => 'Unmute',
        'pause' => 'Pause',
        'end' => 'End game',
    ],
    'pause' => [
        'label' => 'Game paused',
        'title' => 'Paused',
        'text' => 'Take a breath — the gifts will wait.',
        'resume' => 'Resume',
        'end' => 'End game',
    ],
    'gameOver' => [
        'title' => 'Game over',
        'score' => 'Your score',
        'reasonLives' => 'Out of lives',
        'reasonManual' => 'Game finished',
        'restart' => 'Play again',
        'home' => 'Back to start',
        'share' => 'Share your score',
    ],
    'game' => [
        'ready' => 'Go!',
        'burst' => 'Speed up!',
        'candy' => '+1 life',
    ],
    'share' => [
        'title' => 'Catch the Gifts',
        'text' => 'My high score is {score}! Can you beat it?',
        'copied' => 'Score copied',
    ],
    'leaderboard' => [
        'title' => 'Leaderboard',
        'empty' => 'No records yet — be the first!',
        'rank' => '#',
        'name' => 'Name',
        'score' => 'Gifts',
    ],
    'form' => [
        'title' => 'Save your score',
        'nameLabel' => 'Your name',
        'placeholder' => 'What is your name?',
        'submit' => 'Save',
        'saving' => 'Saving…',
        'success' => 'Score saved! Rank #{rank}',
    ],
    'errors' => [
        'nameRequired' => 'Enter your name',
        'nameTooLong' => 'The name is longer than {max} characters',
        'VALIDATION_ERROR' => 'Check the name and the score',
        'RATE_LIMIT_ERROR' => 'Not more than once every 10 seconds',
        'TOKEN_ERROR' => 'The score could not be verified. Play again',
        'SAVE_ERROR' => 'Could not save. Please try again later',
        'network' => 'No connection to the server — the score cannot be saved',
    ],
    'footer' => [
        'links' => 'Links',
        'github' => 'GitHub project',
        'author' => 'Design & development',
    ],
    'notFound' => [
        'title' => 'Page not found',
        'text' => 'This page does not exist — it looks like the gift got lost along the way.',
        'link' => 'Back to the main page',
    ],
];
