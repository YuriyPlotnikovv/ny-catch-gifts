<?php
// Точка входа: / — игра, остальные адреса — страница 404

require_once __DIR__ . '/core/init.php';

$pageType = resolveRoute(getRequestPath());

// Язык страницы зависит от cookie и Accept-Language — кэш обязан спрашивать сервер
sendLanguageCacheHeaders();

if ($pageType === 'not-found') {
    http_response_code(404);
}

require DOCUMENT_ROOT . '/include/pages/' . ($pageType === 'main' ? 'index.php' : '404.php');
