const CACHE_NAME = 'devagya-tools-v9';
const CORE_ASSETS = [
  './',
  './tools/',
  './site.css',
  './architectural.css',
  './assets/logo-mark-128.png',
  './components/navigation.js',
  './components/vastu-devtas.js',
  './components/language-data.json',
  './analytics.js',
  './components/planning-tools.js',
  './components/consultation-intake.js',
  './components/calendar.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys
      .filter((key) => key.startsWith('devagya-tools-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const networkUpdate = fetch(event.request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });

        if (cached) {
          networkUpdate.catch(() => null);
          return cached;
        }
        return networkUpdate.catch(() => caches.match('./tools/'));
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkUpdate = fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });

      if (cached) {
        networkUpdate.catch(() => null);
        return cached;
      }
      return networkUpdate;
    })
  );
});
