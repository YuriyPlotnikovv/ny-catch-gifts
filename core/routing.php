<?php
// Определение типа страницы по URL

/**
 * Возвращает тип страницы по пути: 'main' или 'not-found'.
 */
function resolveRoute(string $path): string
{
    if ($path === '/') {
        return 'main';
    }

    return 'not-found';
}
