# syntax=docker/dockerfile:1.7

# 1. Сборка фронтенда
FROM node:22-bookworm-slim AS assets

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY gulpfile.mjs ./
COPY src ./src
RUN npm run build

# 2. Зависимости PHP
FROM php:8.3-cli-bookworm AS vendor

COPY --from=mlocati/php-extension-installer /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions mbstring pdo_sqlite zip

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction --no-progress

# 3. Runtime
FROM php:8.3-apache AS runtime

COPY --from=mlocati/php-extension-installer /usr/bin/install-php-extensions /usr/local/bin/

RUN install-php-extensions mbstring pdo_sqlite opcache \
    && a2enmod rewrite expires deflate headers remoteip \
    && sed -i 's/AllowOverride None/AllowOverride All/' /etc/apache2/apache2.conf \
    && echo 'ServerName localhost' > /etc/apache2/conf-enabled/servername.conf \
    && printf 'RemoteIPHeader X-Forwarded-For\nRemoteIPInternalProxy 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16\n' \
       > /etc/apache2/conf-enabled/remoteip.conf \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

WORKDIR /var/www/html

COPY . .
COPY --from=assets /app/public ./public
COPY --from=vendor /app/vendor ./vendor

RUN mkdir -p /data \
    && chown www-data:www-data /data \
    && touch errors.log \
    && chown www-data:www-data errors.log

ENV DB_FILE=/data/game.sqlite

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD php -r 'exit(@file_get_contents("http://127.0.0.1/ajax/scores.php") !== false ? 0 : 1);'

CMD ["sh", "-c", "chown -R www-data:www-data /data 2>/dev/null || true; exec apache2-foreground"]
