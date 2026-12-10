<?php
// API игры: выдаёт одноразовый токен на партию

require __DIR__ . '/../core/bootstrap.php';

use core\Env;
use core\GameToken;
use core\RateLimiter;
use core\Tools;

$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
$rateInterval = max(0, (int)Env::get('TOKEN_RATE_LIMIT_SECONDS', '3'));

try {
    if (!RateLimiter::hit($ip, 'token', $rateInterval)) {
        Tools::jsonResponse(['success' => false, 'state' => 'RATE_LIMIT_ERROR'], 429);
    }

    $token = GameToken::issue();
} catch (Throwable $exception) {
    Tools::logError('Не удалось выдать токен игры: ' . $exception->getMessage());

    Tools::jsonResponse(['success' => false, 'state' => 'ERROR'], 500);
}

$issuedAt = time();

Tools::jsonResponse([
    'success' => true,
    'token' => $token,
    'issuedAt' => $issuedAt,
    'expiresAt' => $issuedAt + GameToken::getTtl(),
    'serverTime' => $issuedAt,
]);
