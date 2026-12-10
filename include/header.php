<?php

use core\Tools;
use core\Env;

require_once DOCUMENT_ROOT . '/core/init.php';
global $MESS, $PAGE_TYPE, $LANG;
$bodyClass = $PAGE_TYPE === 'main' ? 'page__body page__body--main' : 'page__body page__body--not-found';
?>

<!DOCTYPE html>
<html class="page" lang="<?= $LANG ?>">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">

    <title><?= $PAGE_TITLE ?></title>
    <meta name="description" content="<?= $PAGE_DESCRIPTION ?>">
    <meta name="theme-color" content="#0b1d3a">

    <?= Tools::getOpenGraphMetaTags($PAGE_TITLE, $PAGE_DESCRIPTION); ?>
    <?= Tools::getSchemaOrgTags($MESS['welcome']['title'], $MESS['meta']['description']) ?>

    <link rel="preload" href="/public/fonts/Montserrat-Variable.woff2" as="font"
          type="font/woff2" crossorigin="anonymous">

    <link rel="icon" href="<?= Tools::addTimestampToFile('/favicon.ico') ?>" sizes="any">
    <link rel="icon" href="<?= Tools::addTimestampToFile('/favicon-96x96.png') ?>" type="image/png" sizes="96x96">
    <link rel="apple-touch-icon" href="<?= Tools::addTimestampToFile('/apple-touch-icon.png') ?>" sizes="180x180">
    <?php // Манифест запрашивается вместе с cookie: без use-credentials браузер не пришлёт их и название приложения будет не на выбранном языке ?>
    <link rel="manifest" href="/site.webmanifest" crossorigin="use-credentials">

    <meta name="application-name" content="<?= $MESS['manifest']['name'] ?>">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black">
    <meta name="apple-mobile-web-app-title" content="<?= $MESS['manifest']['shortName'] ?>">

    <link href="<?= Tools::addTimestampToFile('/public/css/style.min.css') ?>" rel="stylesheet">

    <script src="/public/js/vendor/vue.min.js" defer></script>
    <script src="<?= Tools::addTimestampToFile('/public/js/script.min.js') ?>" defer></script>
</head>

<body class="<?= $bodyClass ?>">

<?= Tools::getInlineSprite() ?>

<header class="page__header header">
    <div class="header__wrapper">
        <a href="/" class="header__logo-link link" title="<?= $MESS['welcome']['title'] ?>">
            <img class="header__logo-image"
                 src="<?= Tools::addTimestampToFile('/public/img/logo.webp') ?>"
                 width="32"
                 height="32"
                 alt=""
            >

            <span class="header__logo-text">
                <?= $MESS['welcome']['title'] ?>
            </span>
        </a>

        <?php Tools::includeFile('lang-switcher'); ?>
    </div>
</header>

<main class="page__main <?= $PAGE_TYPE ?>-page">
