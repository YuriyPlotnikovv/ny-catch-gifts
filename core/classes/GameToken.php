<?php

namespace core;

use PDO;
use RuntimeException;

/**
 * HMAC-токен одной игры: выдаётся на старте, один раз проверяется при сохранении результата.
 */
class GameToken
{
    private const DEFAULT_TTL = 3600;
    private const DEFAULT_MAX_SCORE = 100000;
    private const DEFAULT_MAX_PER_SECOND = 30;
    private const DEFAULT_SLACK = 50;

    /**
     * Выдаёт новый токен и запоминает его хэш в базе.
     */
    public static function issue(): string
    {
        $secret = Env::get('SCORE_SECRET');

        if ($secret === '') {
            throw new RuntimeException('SCORE_SECRET не задан');
        }

        $issuedAt = time();
        $nonce = bin2hex(random_bytes(8));
        $token = "{$issuedAt}.{$nonce}." . self::sign($issuedAt, $nonce, $secret);
        $pdo = Database::get();

        $statement = $pdo->prepare('INSERT INTO game_tokens (token_hash, issued_at) VALUES (?, ?)');
        $statement->execute([self::hash($token), $issuedAt]);

        // Убираем просроченные токены, чтобы таблица не росла бесконечно
        $statement = $pdo->prepare('DELETE FROM game_tokens WHERE issued_at < ?');
        $statement->execute([$issuedAt - self::getTtl() - 60]);

        return $token;
    }

    /**
     * Проверяет подпись, срок жизни, правдоподобие счёта и то, что токен ещё не использован.
     */
    public static function verify(string $token, int $score): bool
    {
        $secret = Env::get('SCORE_SECRET');

        if ($secret === '' || preg_match('/^(\d{10})\.([0-9a-f]{16})\.([0-9a-f]{64})$/', $token, $matches) !== 1) {
            return false;
        }

        [, $issuedAt, $nonce, $hmac] = $matches;
        $issuedAt = (int)$issuedAt;

        if (!hash_equals(self::sign($issuedAt, $nonce, $secret), $hmac)) {
            return false;
        }

        $now = time();

        if ($issuedAt > $now + 30 || $now - $issuedAt > self::getTtl()) {
            return false;
        }

        $elapsed = max(0, $now - $issuedAt);
        $maxScore = (int)Env::get('SCORE_MAX', (string)self::DEFAULT_MAX_SCORE);
        $rate = (int)Env::get('SCORE_MAX_PER_SECOND', (string)self::DEFAULT_MAX_PER_SECOND);
        $slack = (int)Env::get('SCORE_SLACK', (string)self::DEFAULT_SLACK);

        if ($score < 0 || $score > $maxScore || $score > $elapsed * $rate + $slack) {
            return false;
        }

        $statement = Database::get()->prepare('SELECT used_at FROM game_tokens WHERE token_hash = ?');
        $statement->execute([self::hash($token)]);
        $row = $statement->fetch();

        return $row !== false && $row['used_at'] === null;
    }

    /**
     * Помечает токен использованным. Возвращает количество затронутых строк (1 — успех).
     */
    public static function consume(PDO $pdo, string $token): int
    {
        $statement = $pdo->prepare('UPDATE game_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL');
        $statement->execute([time(), self::hash($token)]);

        return $statement->rowCount();
    }

    /**
     * Срок жизни токена в секундах.
     */
    public static function getTtl(): int
    {
        return max(60, (int)Env::get('SCORE_TOKEN_TTL', (string)self::DEFAULT_TTL));
    }

    private static function sign(int $issuedAt, string $nonce, string $secret): string
    {
        return hash_hmac('sha256', "{$issuedAt}.{$nonce}", $secret);
    }

    private static function hash(string $token): string
    {
        return hash('sha256', $token);
    }
}
