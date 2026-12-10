<?php

namespace core;

/**
 * Набор вспомогательных инструментов проекта.
 */
class Tools
{
    /**
     * Расширения файлов, среди которых ищется ассет (в порядке приоритета).
     */
    private const ASSET_EXTENSIONS = ['webp', 'svg', 'png', 'jpg', 'jpeg'];
    private const MUSIC_EXTENSIONS = ['mp3', 'ogg', 'wav'];

    /**
     * Подключает файл из папки include.
     */
    public static function includeFile(string $fileName): void
    {
        $filePath = DOCUMENT_ROOT . '/include/' . ltrim($fileName, '/') . '.php';

        if (!is_file($filePath)) {
            self::logError("Файл {$filePath} не найден");
            return;
        }

        require $filePath;
    }

    /**
     * Добавляет к пути файла метку времени для сброса кэша браузера.
     */
    public static function addTimestampToFile(string $filePath): string
    {
        $absolutePath = DOCUMENT_ROOT . $filePath;
        $timestamp = is_file($absolutePath) ? filemtime($absolutePath) : time();

        return $filePath . '?v=' . $timestamp;
    }

    /**
     * Возвращает путь к ассету: первый существующий файл с подходящим расширением.
     */
    public static function resolveAsset(string $name, string $dir = '/public/assets/img/', array $extensions = self::ASSET_EXTENSIONS): string
    {
        foreach ($extensions as $extension) {
            $filePath = rtrim($dir, '/') . '/' . $name . '.' . $extension;

            if (is_file(DOCUMENT_ROOT . $filePath)) {
                return self::addTimestampToFile($filePath);
            }
        }

        return rtrim($dir, '/') . '/' . $name . '.svg';
    }

    /**
     * Возвращает путь к музыкальному файлу или пустую строку, если файла нет.
     */
    public static function resolveMusic(): string
    {
        foreach (self::MUSIC_EXTENSIONS as $extension) {
            $filePath = '/public/assets/music.' . $extension;

            if (is_file(DOCUMENT_ROOT . $filePath)) {
                return self::addTimestampToFile($filePath);
            }
        }

        return '';
    }

    /**
     * Спрайт иконок (public/img/sprite.svg) для встраивания в начало body: <use href="#id">.
     */
    public static function getInlineSprite(): string
    {
        static $sprite = null;

        if ($sprite === null) {
            $filePath = DOCUMENT_ROOT . '/public/img/sprite.svg';
            $svg = is_file($filePath) ? (string)file_get_contents($filePath) : '';

            $sprite = (string)preg_replace('/<svg/', '<svg class="sprite" aria-hidden="true" focusable="false"', $svg, 1);
        }

        return $sprite;
    }

    /**
     * Возвращает текущий URL.
     */
    public static function getCurrentUrl(): string
    {
        return self::getBaseUrl() . ($_SERVER['REQUEST_URI'] ?? '/');
    }

    /**
     * Возвращает разметку Open Graph.
     */
    public static function getOpenGraphMetaTags(string $pageTitle, string $pageDescription): string
    {
        global $LANG;

        $url = htmlspecialchars(self::getCurrentUrl(), ENT_QUOTES, 'UTF-8');
        $title = htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8');
        $description = htmlspecialchars($pageDescription, ENT_QUOTES, 'UTF-8');
        $locale = mb_strtolower($LANG) . '_' . mb_strtoupper($LANG);

        return "<meta property=\"og:type\" content=\"website\">\n"
            . "<meta property=\"og:title\" content=\"{$title}\">\n"
            . "<meta property=\"og:description\" content=\"{$description}\">\n"
            . "<meta property=\"og:url\" content=\"{$url}\">\n"
            . "<meta property=\"og:locale\" content=\"{$locale}\">\n"
            . "<meta property=\"og:image\" content=\"" . self::getBaseUrl() . "/public/img/og-image.png\">\n"
            . "<meta property=\"og:image:width\" content=\"1200\">\n"
            . "<meta property=\"og:image:height\" content=\"630\">";
    }

    /**
     * Возвращает разметку Schema.org (JSON-LD).
     */
    public static function getSchemaOrgTags(string $name, string $description): string
    {
        global $LANG;

        $author = [
            '@type' => 'Person',
            'name' => 'Yuriy Plotnikov',
            'url' => 'https://yuriyplotnikovv.ru',
        ];

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'VideoGame',
            'name' => $name,
            'description' => $description,
            'url' => self::getCurrentUrl(),
            'image' => self::getBaseUrl() . '/public/img/og-image.png',
            'inLanguage' => $LANG,
            'applicationCategory' => 'GameApplication',
            'operatingSystem' => 'Any',
            'genre' => 'Arcade game',
            'gamePlatform' => 'Web browser',
            'playMode' => 'SinglePlayer',
            'creator' => $author,
            'publisher' => $author,
        ];

        $json = json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS);

        return '<script type="application/ld+json">' . $json . '</script>';
    }

    /**
     * Пишет сообщение об ошибке в errors.log.
     */
    public static function logError(string $message): void
    {
        $timestamp = date('Y-m-d H:i:s');

        @error_log("[{$timestamp}] {$message}\n", 3, DOCUMENT_ROOT . '/errors.log');
    }

    /**
     * Выводит JSON-ответ и завершает работу скрипта.
     */
    public static function jsonResponse(array $payload, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');

        echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        exit;
    }

    /**
     * Проверяет, пришёл ли запрос по HTTPS.
     */
    public static function isHttps(): bool
    {
        return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (int)($_SERVER['SERVER_PORT'] ?? 0) === 443;
    }

    /**
     * Возвращает протокол и хост текущего запроса.
     */
    private static function getBaseUrl(): string
    {
        $isHttps = self::isHttps();
        $host = htmlspecialchars($_SERVER['HTTP_HOST'] ?? 'localhost', ENT_QUOTES, 'UTF-8');

        return ($isHttps ? 'https' : 'http') . '://' . $host;
    }
}
