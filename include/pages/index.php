<?php

// Шаблон главной страницы: инициализация уже выполнена в index.php
use core\Tools;

$PAGE_TITLE = $MESS['meta']['title'];
$PAGE_DESCRIPTION = $MESS['meta']['description'];
$PAGE_TYPE = 'main';

require DOCUMENT_ROOT . '/include/header.php';
?>

<?php Tools::includeFile('game'); ?>

<?php require DOCUMENT_ROOT . '/include/footer.php'; ?>
