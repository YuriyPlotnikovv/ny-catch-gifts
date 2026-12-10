<?php

namespace core;

use PDO;
use PDOException;
use RuntimeException;

/**
 * Подключение к SQLite и миграции.
 */
class Database
{
    /**
     * Версия схемы базы данных (PRAGMA user_version).
     */
    private const SCHEMA_VERSION = 1;

    private static ?PDO $pdo = null;

    /**
     * Возвращает подключение к базе (при первом обращении выполняет миграцию).
     */
    public static function get(): PDO
    {
        if (self::$pdo === null) {
            self::$pdo = self::connect();
            self::migrate(self::$pdo);
        }

        return self::$pdo;
    }

    /**
     * Закрывает подключение (для тестов и долгоживущих процессов).
     */
    public static function close(): void
    {
        self::$pdo = null;
    }

    /**
     * Возвращает путь к файлу базы данных.
     */
    public static function getFile(): string
    {
        $file = Env::get('DB_FILE');

        if ($file === '') {
            return dirname(__DIR__, 2) . '/data/game.sqlite';
        }

        return $file;
    }

    private static function connect(): PDO
    {
        $file = self::getFile();
        $dir = dirname($file);

        if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new RuntimeException("Не удалось создать папку базы данных: {$dir}");
        }

        $pdo = new PDO('sqlite:' . $file, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);

        $pdo->exec('PRAGMA journal_mode = WAL');
        $pdo->exec('PRAGMA busy_timeout = 5000');
        $pdo->exec('PRAGMA synchronous = NORMAL');

        return $pdo;
    }

    /**
     * Создаёт таблицы, если их ещё нет (идемпотентно, под блокировкой на запись).
     */
    private static function migrate(PDO $pdo): void
    {
        $version = (int)$pdo->query('PRAGMA user_version')->fetchColumn();

        if ($version >= self::SCHEMA_VERSION) {
            return;
        }

        $pdo->exec('BEGIN IMMEDIATE');

        try {
            $pdo->exec('CREATE TABLE IF NOT EXISTS scores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                score INTEGER NOT NULL,
                created_at TEXT NOT NULL
            )');
            $pdo->exec('CREATE INDEX IF NOT EXISTS idx_scores_rank ON scores (score DESC, created_at ASC, id ASC)');
            $pdo->exec('CREATE TABLE IF NOT EXISTS game_tokens (
                token_hash TEXT PRIMARY KEY,
                issued_at INTEGER NOT NULL,
                used_at INTEGER
            )');
            $pdo->exec('CREATE TABLE IF NOT EXISTS rate_limits (
                ip_hash TEXT PRIMARY KEY,
                last_hit INTEGER NOT NULL
            )');
            $pdo->exec('PRAGMA user_version = ' . self::SCHEMA_VERSION);
            $pdo->exec('COMMIT');
        } catch (PDOException $exception) {
            if ($pdo->inTransaction()) {
                $pdo->exec('ROLLBACK');
            }

            throw $exception;
        }
    }
}
