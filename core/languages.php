<?php
// Определение языка страницы: выбор переключателя (cookie) > настройки браузера (Accept-Language) > русский.
// Адреса у языков общие — язык выбирается на сервере в момент запроса

const SITE_LANGUAGES = ['ru', 'en'];
const SITE_DEFAULT_LANGUAGE = 'ru';
const LANG_COOKIE = 'ny-lang';
const LANG_COOKIE_MAX_AGE = 31536000;
const LANG_PARAM = 'lang';

/**
 * Возвращает путь текущего запроса — всегда с одним слэшем в начале.
 */
function getRequestPath(): string
{
    return '/' . ltrim(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/', '/');
}

/**
 * Возвращает первый поддерживаемый язык из заголовка Accept-Language или null, если подходящего нет.
 */
function getLanguageFromHeader(string $header, array $allowedLanguages): ?string
{
    $qualities = [];

    foreach (explode(',', $header) as $part) {
        $params = explode(';', $part);
        $tag = strtolower(trim($params[0]));
        $quality = 1.0;

        foreach (array_slice($params, 1) as $param) {
            if (preg_match('/^\s*q\s*=\s*(\d*\.?\d+)\s*$/i', $param, $match) === 1) {
                $quality = (float)$match[1];
            }
        }

        if ($quality <= 0 || preg_match('/^([a-z]{2,8})(?:-[a-z0-9]+)*$/', $tag, $match) !== 1) {
            continue;
        }

        $qualities[$match[1]] ??= $quality;
    }

    arsort($qualities);

    foreach ($qualities as $language => $quality) {
        if (in_array($language, $allowedLanguages, true)) {
            return $language;
        }
    }

    return null;
}

/**
 * Возвращает язык, выбранный переключателем и сохранённый в cookie, или null.
 */
function getLanguageFromCookie(array $cookies): ?string
{
    $language = $cookies[LANG_COOKIE] ?? null;

    if (!is_string($language)) {
        return null;
    }

    $language = strtolower(trim($language));

    return in_array($language, SITE_LANGUAGES, true) ? $language : null;
}

/**
 * Запоминает выбор языка в cookie на год.
 */
function rememberLanguage(string $language): void
{
    setcookie(LANG_COOKIE, $language, [
        'expires' => time() + LANG_COOKIE_MAX_AGE,
        'path' => '/',
        'secure' => \core\Tools::isHttps(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

/**
 * Возвращает адрес переключателя языка: та же страница с параметром lang.
 */
function getLanguageSwitchUrl(string $language): string
{
    return htmlspecialchars(getRequestPath(), ENT_QUOTES, 'UTF-8') . '?' . LANG_PARAM . '=' . $language;
}

/**
 * Заголовки кэширования ответа, содержимое которого зависит от языка: браузер и прокси обязаны спрашивать сервер.
 */
function sendLanguageCacheHeaders(): void
{
    header('Cache-Control: private, no-cache');
    header('Vary: Accept-Language, Cookie');
}

$requestedLanguage = $_GET[LANG_PARAM] ?? null;
$requestedLanguage = is_string($requestedLanguage) ? strtolower(trim($requestedLanguage)) : '';

if (in_array($requestedLanguage, SITE_LANGUAGES, true)) {
    rememberLanguage($requestedLanguage);
    header('Cache-Control: no-store');
    header('Location: ' . getRequestPath(), true, 302);
    exit;
}

$LANG = getLanguageFromCookie($_COOKIE)
    ?? getLanguageFromHeader($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '', SITE_LANGUAGES)
    ?? SITE_DEFAULT_LANGUAGE;

$MESS = require DOCUMENT_ROOT . '/lang/' . $LANG . '.php';
