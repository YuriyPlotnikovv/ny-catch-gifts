<?php

namespace core;

use PDO;
use PDOException;
use Throwable;

/**
 * Таблица рекордов: чтение топа и сохранение результата с проверками.
 */
class ScoreBoard
{
    public const STATE_SUCCESS = 'SUCCESS';
    public const STATE_VALIDATION_ERROR = 'VALIDATION_ERROR';
    public const STATE_RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR';
    public const STATE_TOKEN_ERROR = 'TOKEN_ERROR';
    public const STATE_SAVE_ERROR = 'SAVE_ERROR';

    private const ORDER_BY = 'ORDER BY score DESC, created_at ASC, id ASC';

    private int $displayLimit;
    private int $nameMaxLength;

    public function __construct()
    {
        $this->displayLimit = max(1, (int)Env::get('LEADERBOARD_DISPLAY', '10'));
        $this->nameMaxLength = max(1, (int)Env::get('SCORE_NAME_MAX_LENGTH', '20'));
    }

    /**
     * Возвращает имя с убранными управляющими символами и лишними пробелами.
     */
    public function normalizeName(string $name): string
    {
        $name = preg_replace('/[\x00-\x1F\x7F]/u', '', $name) ?? '';
        $name = preg_replace('/\s+/u', ' ', $name) ?? '';

        return trim($name);
    }

    /**
     * Возвращает максимальную длину имени.
     */
    public function getNameMaxLength(): int
    {
        return $this->nameMaxLength;
    }

    /**
     * Возвращает топ таблицы рекордов с местами (при сбое базы — пустой список).
     */
    public function getTop(?int $limit = null): array
    {
        $limit = max(1, min($limit ?? $this->displayLimit, 100));
        $scores = [];

        try {
            $statement = Database::get()->prepare('SELECT name, score FROM scores ' . self::ORDER_BY . ' LIMIT ?');
            $statement->bindValue(1, $limit, PDO::PARAM_INT);
            $statement->execute();
        } catch (Throwable $exception) {
            Tools::logError('Не удалось прочитать таблицу рекордов: ' . $exception->getMessage());

            return $scores;
        }

        $rank = 1;

        foreach ($statement as $row) {
            $scores[] = [
                'rank' => $rank++,
                'name' => $row['name'],
                'score' => (int)$row['score'],
            ];
        }

        return $scores;
    }

    /**
     * Сохраняет результат после валидации, лимита частоты и проверки токена.
     */
    public function save(string $name, mixed $score, string $token, string $ip): array
    {
        $name = $this->normalizeName($name);
        $nameLength = mb_strlen($name);

        if ($nameLength < 1 || $nameLength > $this->nameMaxLength) {
            return self::error(self::STATE_VALIDATION_ERROR);
        }

        $scoreString = is_int($score) ? (string)$score : (is_string($score) ? $score : '');

        if (preg_match('/^\d{1,7}$/', $scoreString) !== 1 || (int)$scoreString > self::getMaxScore()) {
            return self::error(self::STATE_VALIDATION_ERROR);
        }

        $scoreValue = (int)$scoreString;

        try {
            if (!RateLimiter::hit($ip, 'score', self::getRateInterval())) {
                return self::error(self::STATE_RATE_LIMIT_ERROR);
            }

            if (!GameToken::verify($token, $scoreValue)) {
                return self::error(self::STATE_TOKEN_ERROR);
            }

            $rank = $this->insert($name, $scoreValue, $token);
        } catch (Throwable $exception) {
            Tools::logError('Не удалось сохранить результат: ' . $exception->getMessage());

            return self::error(self::STATE_SAVE_ERROR);
        }

        if ($rank === null) {
            return self::error(self::STATE_TOKEN_ERROR);
        }

        return [
            'success' => true,
            'state' => self::STATE_SUCCESS,
            'rank' => $rank,
            'scores' => $this->getTop(),
        ];
    }

    /**
     * Вставляет запись внутри транзакции и возвращает занятое место (null — токен уже использован).
     */
    private function insert(string $name, int $score, string $token): ?int
    {
        $pdo = Database::get();
        $createdAt = gmdate('Y-m-d H:i:s');
        $rank = null;

        $pdo->exec('BEGIN IMMEDIATE');

        try {
            $statement = $pdo->prepare('INSERT INTO scores (name, score, created_at) VALUES (?, ?, ?)');
            $statement->execute([$name, $score, $createdAt]);
            $id = (int)$pdo->lastInsertId();

            if (GameToken::consume($pdo, $token) === 0) {
                $pdo->exec('ROLLBACK');

                return null;
            }

            $statement = $pdo->prepare(
                'SELECT COUNT(*) FROM scores
                WHERE score > :score OR (score = :score AND (created_at < :created_at OR (created_at = :created_at AND id < :id)))'
            );
            $statement->execute(['score' => $score, 'created_at' => $createdAt, 'id' => $id]);
            $rank = (int)$statement->fetchColumn() + 1;

            $statement = $pdo->prepare('DELETE FROM scores WHERE id NOT IN (SELECT id FROM scores ' . self::ORDER_BY . ' LIMIT ?)');
            $statement->bindValue(1, self::getLeaderboardSize(), PDO::PARAM_INT);
            $statement->execute();

            $pdo->exec('COMMIT');
        } catch (PDOException $exception) {
            if ($pdo->inTransaction()) {
                $pdo->exec('ROLLBACK');
            }

            throw $exception;
        }

        return $rank;
    }

    private static function error(string $state): array
    {
        return ['success' => false, 'state' => $state];
    }

    private static function getMaxScore(): int
    {
        return max(1, (int)Env::get('SCORE_MAX', '100000'));
    }

    private static function getRateInterval(): int
    {
        return max(0, (int)Env::get('SCORE_RATE_LIMIT_SECONDS', '10'));
    }

    private static function getLeaderboardSize(): int
    {
        return max(10, (int)Env::get('SCORE_LEADERBOARD_SIZE', '1000'));
    }
}
