<?php

// Шаблон страницы 404: статус ответа выставляет index.php
$PAGE_TITLE = $MESS['notFound']['title'] . ' — ' . $MESS['meta']['title'];
$PAGE_DESCRIPTION = $MESS['notFound']['text'];
$PAGE_TYPE = 'not-found';

require DOCUMENT_ROOT . '/include/header.php';
?>

<section class="not-found">
    <p class="not-found__label">
        404
    </p>

    <h1 class="not-found__title">
        <?= $MESS['notFound']['title'] ?>
    </h1>

    <p class="not-found__text">
        <?= $MESS['notFound']['text'] ?>
    </p>

    <a class="not-found__link button button--primary" href="/">
        <?= $MESS['notFound']['link'] ?>
    </a>
</section>

<?php require DOCUMENT_ROOT . '/include/footer.php'; ?>
