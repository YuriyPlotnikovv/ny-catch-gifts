<?php

require_once __DIR__ . '/core/init.php';

$manifest = [
    'id' => '/',
    'name' => $MESS['manifest']['name'],
    'short_name' => $MESS['manifest']['shortName'],
    'description' => $MESS['meta']['description'],
    'lang' => $LANG,
    'dir' => 'ltr',
    'start_url' => '/',
    'scope' => '/',
    'display' => 'standalone',
    'orientation' => 'any',
    'background_color' => '#0b1d3a',
    'theme_color' => '#0b1d3a',
    'icons' => [
        [
            'src' => '/web-app-manifest-192x192.png',
            'sizes' => '192x192',
            'type' => 'image/png',
            'purpose' => 'any',
        ],
        [
            'src' => '/web-app-manifest-512x512.png',
            'sizes' => '512x512',
            'type' => 'image/png',
            'purpose' => 'any',
        ],
        [
            'src' => '/web-app-manifest-192x192.maskable.png',
            'sizes' => '192x192',
            'type' => 'image/png',
            'purpose' => 'maskable',
        ],
        [
            'src' => '/web-app-manifest-512x512.maskable.png',
            'sizes' => '512x512',
            'type' => 'image/png',
            'purpose' => 'maskable',
        ],
    ],
];

header('Content-Type: application/manifest+json; charset=utf-8');
// Язык манифеста зависит от cookie и Accept-Language — кэш обязан спрашивать сервер
sendLanguageCacheHeaders();
header('X-Content-Type-Options: nosniff');

echo json_encode($manifest, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
