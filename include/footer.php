<?php

global $MESS;

// Год выпуска проекта и текущий год: «© 2026» или «© 2026–2027»
$startYear = 2026;
$year = (int)date('Y');
$years = $year > $startYear ? "{$startYear}–{$year}" : (string)$startYear;

$githubUrl = 'https://github.com/YuriyPlotnikovv/ny-catch-gifts';
$authorUrl = 'https://yuriyplotnikovv.ru';
?>

</main>

<footer class="page__footer footer">
    <div class="footer__wrapper">
        <span class="footer__copyright">
            © <?= $years ?> Yuriy Plotnikov
        </span>

        <nav class="footer__links" aria-label="<?= $MESS['footer']['links'] ?>">
            <a class="footer__link" href="<?= $githubUrl ?>" target="_blank" rel="noopener noreferrer">
                <?= $MESS['footer']['github'] ?>
            </a>

            <a class="footer__link" href="<?= $authorUrl ?>" target="_blank" rel="noopener noreferrer">
                <?= $MESS['footer']['author'] ?>
            </a>
        </nav>
    </div>
</footer>

</body>
</html>
