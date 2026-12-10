<?php

namespace core;

use PDO;

/**
 * Ограничение частоты обращений с одного IP (IP хранится только в виде хэша).
 */
class RateLimiter
{
    /**
     * Регистрирует обращение и говорит, разрешено ли оно: не чаще одного раза в $interval секунд.
     */
    public static function hit(string $ip, string $scope, int $interval): bool
    {
        $pdo = Database::get();
        $now = time();

        $statement = $pdo->prepare(
            'INSERT INTO rate_limits (ip_hash, last_hit) VALUES (?, ?)
            ON CONFLICT (ip_hash) DO UPDATE SET last_hit = excluded.last_hit
            WHERE excluded.last_hit - rate_limits.last_hit >= ?'
        );
        $statement->bindValue(1, self::getKey($ip, $scope));
        $statement->bindValue(2, $now, PDO::PARAM_INT);
        $statement->bindValue(3, $interval, PDO::PARAM_INT);
        $statement->execute();

        // Изредка чистим старые записи
        if (random_int(1, 50) === 1) {
            $pdo->prepare('DELETE FROM rate_limits WHERE last_hit < ?')->execute([$now - 86400]);
        }

        return $statement->rowCount() === 1;
    }

    private static function getKey(string $ip, string $scope): string
    {
        $secret = Env::get('SCORE_SECRET');
        $body = "{$scope}|{$ip}";

        return $secret !== '' ? hash_hmac('sha256', $body, $secret) : hash('sha256', $body);
    }
}
