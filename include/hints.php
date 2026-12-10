<?php
// Карточки правил «Как играть»: общий список для экранов приветствия и паузы

global $MESS;

$hintIcons = [
    'gift' => 'icon-gift',
    'candy' => 'icon-heart',
    'bag' => 'icon-bag',
    'pause' => 'icon-pause',
    'yaga' => 'icon-broom',
];
?>

<ul class="hints">
    <?php foreach ($MESS['rules']['items'] as $key => $rule):
        $isKey = $key === 'pause';
        $isDanger = $key === 'yaga';
        ?>

        <li class="hint<?= $isKey ? ' hint--keyboard' : '' ?><?= $isDanger ? ' hint--danger' : '' ?>">
            <span class="hint__badge" aria-hidden="true">
                <svg class="hint__icon" focusable="false">
                    <use href="#<?= $hintIcons[$key] ?>"/>
                </svg>
            </span>

            <span class="hint__text">
                <?php if ($isKey): ?>
                    <kbd class="hint__value hint__value--key">
                        <?= $rule['value'] ?>
                    </kbd>
                <?php elseif ($isDanger): ?>
                    <b class="hint__value hint__value--danger">
                        <?= $rule['value'] ?>
                    </b>
                <?php else: ?>
                    <b class="hint__value">
                        <?= $rule['value'] ?>
                    </b>
                <?php endif; ?>

                <span class="hint__name">
                    <?= $rule['label'] ?>
                </span>

                <?php if (isset($rule['note'])): ?>
                    <span class="hint__note">
                        <?= $rule['note'] ?>
                    </span>
                <?php endif; ?>
            </span>
        </li>
    <?php endforeach; ?>
</ul>
