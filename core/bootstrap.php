<?php
// Автозагрузка Composer и переменные окружения из .env (если файл есть)

define('DOCUMENT_ROOT', dirname(__DIR__));

require_once __DIR__ . '/../vendor/autoload.php';

use Symfony\Component\Dotenv\Dotenv;

if (is_file(DOCUMENT_ROOT . '/.env')) {
    (new Dotenv())->load(DOCUMENT_ROOT . '/.env');
}
