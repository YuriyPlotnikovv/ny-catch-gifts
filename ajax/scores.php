<?php
// API таблицы рекордов: GET — топ, POST — сохранение результата

require __DIR__ . '/../core/bootstrap.php';

use core\ScoreBoard;
use core\Tools;

$board = new ScoreBoard();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $limit = filter_var($_GET['limit'] ?? null, FILTER_VALIDATE_INT, [
        'options' => [
            'min_range' => 1,
            'max_range' => 100,
        ],
    ]);

    Tools::jsonResponse([
        'success' => true,
        'state' => ScoreBoard::STATE_SUCCESS,
        'scores' => $board->getTop($limit === false ? null : $limit),
    ]);
}

if ($method !== 'POST') {
    Tools::jsonResponse(['success' => false, 'state' => 'METHOD_NOT_ALLOWED'], 405);
}

$data = json_decode((string)file_get_contents('php://input'), true);

if (!is_array($data)) {
    $data = $_POST;
}

$name = is_string($data['name'] ?? null) ? $data['name'] : '';
$score = $data['score'] ?? null;
$token = is_string($data['token'] ?? null) ? $data['token'] : '';
$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');

$result = $board->save($name, $score, $token, $ip);

$status = match ($result['state']) {
    ScoreBoard::STATE_SUCCESS => 200,
    ScoreBoard::STATE_VALIDATION_ERROR => 422,
    ScoreBoard::STATE_RATE_LIMIT_ERROR => 429,
    ScoreBoard::STATE_TOKEN_ERROR => 403,
    default => 500,
};

Tools::jsonResponse($result, $status);
