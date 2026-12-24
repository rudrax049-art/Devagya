const CACHE_NAME = 'devagya-tools-v11';
const CORE_ASSETS = [
  './',
  './tools/',
  './site.css',
  './architectural.css',
  './custom.css',
  './styles.css',
  './assets/logo-mark-128.png',
  './main.js',
  './script.js',
  './components/navigation.js',
  './components/vastu-devtas.js',
  './components/language-data.json',
  './analytics.js',
  './components/planning-tools.js',
  './components/consultation-intake.js',
  './components/lead-brief.js',
  './components/mandala-overlay.js',
  './overlay.css',
  './tools/overlay/',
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
        const networkUpdate = fetch(event.request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
          .catch(() => cached || caches.match('./').then((root) => root || new Response('Offline', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          })));

        return cached || networkUpdate;
      }).catch(() => caches.match('./tools/'))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkUpdate = fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached || Response.error());

      return cached || networkUpdate;
    })
  );
});
