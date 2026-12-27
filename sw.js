// Productive Registry — Service Worker (100% Offline App Shell)
const CACHE_NAME = 'productive-registry-v1.2.1';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/constants.js',
  './js/presets.js',
  './js/firebase.js',
  './js/jarvis.js',
  './js/state.js',
  './js/engine.js',
  './js/timer.js',
  './js/charts.js',
  './js/pwa.js',
  './js/notifications.js',
  './js/views-main.js',
  './js/views-customize.js',
  './js/app.js',
  './icons/icon.svg',
  './icons/favicon-32.png',
  './icons/icon-96.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow('./');
    })
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Document navigation requests only (avoid caching direct .js/.json/.png navigations as index.html)
  const isAssetPath = /\.(json|js|mjs|css|png|jpg|jpeg|svg|ico|webp|woff2?)$/i.test(url.pathname);
  if (req.mode === 'navigate' && !isAssetPath) {
    event.respondWith(
      caches.match('./index.html').then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            const ctype = res && res.headers ? (res.headers.get('content-type') || '') : '';
            if (res && res.ok && ctype.includes('text/html')) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
            }
            return res;
          })
          .catch(() => cached || caches.match('./'));
        return cached || networkFetch;
      })
    );
    return;
  }

  // Static assets: cache-first with opportunistic background revalidation
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
