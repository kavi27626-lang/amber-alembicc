const CACHE_NAME = 'amber-alembic-v1';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './assets/images/icon.svg',
  './css/style.css',
  './css/menu.css',
  './css/game.css',
  './css/responsive.css',
  './js/main.js',
  './js/engine.js',
  './js/background.js',
  './js/storage.js',
  './js/progression.js',
  './js/levels.js',
  './js/ui.js',
  './js/game.js',
  './js/physics.js',
  './js/input.js',
  './js/gravity.js',
  './js/vapor.js',
  './js/alchemy.js',
  './js/temperature.js',
  './js/resin.js',
  './js/scoring.js',
  './js/audio.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
