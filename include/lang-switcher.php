<?php

global $LANG;

$name = $LANG === 'ru' ? 'en' : 'ru';
$link = getLanguageSwitchUrl($name);
?>

<a class="header__lang-switcher" href="<?= $link ?>" hreflang="<?= $name ?>" title="<?= $name ?>" data-lang-switch>
    <?= $name ?>
</a>
