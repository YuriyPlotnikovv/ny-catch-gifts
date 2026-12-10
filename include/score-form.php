<?php
// Форма сохранения рекорда (Vue 3): показывается после окончания игры.
// Высота блока одинакова во всех состояниях: ошибка — в строке подписи, подтверждение — на месте кнопки

use core\ScoreBoard;

global $MESS;

$nameMaxLength = (new ScoreBoard())->getNameMaxLength();
?>

<div class="score-form" data-vue="score-form" data-score-form hidden>
    <h3 class="score-form__title section-title"><?= $MESS['form']['title'] ?></h3>

    <form class="score-form__wrapper" @submit.prevent="submit" autocomplete="off" novalidate>
        <div class="score-form__head">
            <label class="score-form__label" for="score-name">
                <?= $MESS['form']['nameLabel'] ?>
            </label>

            <span class="score-form__error" id="score-name-error" role="alert" aria-live="polite">
                {{ error }}
            </span>
        </div>

        <input class="score-form__input"
               :class="{'score-form__input--invalid': invalid}"
               type="text"
               name="name"
               id="score-name"
               ref="input"
               v-model.trim="name"
               maxlength="<?= $nameMaxLength ?>"
               placeholder="<?= $MESS['form']['placeholder'] ?>"
               autocomplete="nickname"
               aria-describedby="score-name-error"
               :disabled="state === 'submitting' || state === 'success'"
               required
        >

        <button class="score-form__button button"
                :class="state === 'success' ? 'button--success' : 'button--secondary'"
                type="submit"
                :disabled="state !== 'idle'"
        >
            {{ state === 'submitting' ? '<?= $MESS['form']['saving'] ?>' : (state === 'success' ? message :
            '<?= $MESS['form']['submit'] ?>') }}
        </button>

        <span class="visually-hidden" role="status" aria-live="polite">
            {{ state === 'success' ? message : '' }}
        </span>
    </form>
</div>
