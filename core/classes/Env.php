<?php

namespace core;

/**
 * Доступ к переменным окружения.
 */
class Env
{
    /**
     * Возвращает значение переменной окружения или значение по умолчанию.
     */
    public static function get(string $name, string $default = ''): string
    {
        $value = $_ENV[$name] ?? $_SERVER[$name] ?? null;

        return ($value === null || $value === '') ? $default : (string)$value;
    }
}
