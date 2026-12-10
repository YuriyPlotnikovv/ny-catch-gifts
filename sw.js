// Service worker: игра устанавливается на домашний экран (PWA) и открывается без сети.
const VERSION = '2026-12-10-2';
const CACHE_PREFIX = 'ny-gifts-';
const CACHE = CACHE_PREFIX + VERSION;

const SHELL = [
  '/',
  '/favicon.ico',
  '/favicon-96x96.png',
  '/apple-touch-icon.png',
  '/web-app-manifest-192x192.png',
  '/web-app-manifest-512x512.png',
  '/web-app-manifest-192x192.maskable.png',
  '/web-app-manifest-512x512.maskable.png',
];

const ICONS = [
  '/favicon.ico',
  '/favicon-96x96.png',
  '/apple-touch-icon.png',
  '/web-app-manifest-192x192.png',
  '/web-app-manifest-512x512.png',
  '/web-app-manifest-192x192.maskable.png',
  '/web-app-manifest-512x512.maskable.png',
];

const PAGE_KEYS = {
  '/': '/',
  '/index.php': '/',
};

const pageKey = (url) => PAGE_KEYS[url.pathname] || null;
const assetKey = (url) => url.origin + url.pathname;

const offlineResponse = () => new Response(
  '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
  + '<title>Поймай подарки — нет сети</title>'
  + '<style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;height:100vh;margin:0;'
  + 'background:#0b1d3a;color:#fff;font:16px/1.5 sans-serif;text-align:center}</style></head>'
  + '<body><b>Нет соединения с интернетом</b><p>Откройте игру снова, когда сеть появится.<br>No internet connection. Please try again later.</p></body></html>',
  {
    status: 503,
    headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'},
  },
);

const networkFirstPage = async (request, url) => {
  const key = pageKey(url);
  const cache = await caches.open(CACHE);

  try {
    const response = await fetch(request);

    if (key && response.ok) {
      await cache.put(key, response.clone());
    }

    return response;
  }
  catch (error) {
    const cached = key ? await cache.match(key) : null;

    return cached || offlineResponse();
  }
};

const staleWhileRevalidate = async (request, url) => {
  const cache = await caches.open(CACHE);
  const key = assetKey(url);
  const cached = await cache.match(key);

  const network = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(key, response.clone()).catch(() => {
        });
      }

      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const fresh = await network;

  if (!fresh) {
    throw new Error('No network and no cached copy');
  }

  return fresh;
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE))
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.headers.has('range')) {
    return;
  }

  if (url.pathname.startsWith('/ajax/')) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request, url));

    return;
  }

  if (url.pathname.startsWith('/public/') || ICONS.includes(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, url));
  }
});
