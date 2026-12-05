/* Service Worker exclusivo da Lista Mestra.
   Isolamento: escopo /listamestra/, caches com prefixo próprio e nenhuma
   interferência em caches ou requisições de outros apps do mesmo domínio. */
const APP_PREFIX = 'listamestra-';
const CACHE_VERSION = 'v13';
const CACHE_NAME = APP_PREFIX + CACHE_VERSION;
const SCOPE = self.registration.scope; // ex.: https://eguilherme88-wq.github.io/listamestra/

const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './infografico-registro.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        // Remove SOMENTE caches antigos deste app (nunca os de outros sistemas)
        keys.filter((k) => k.startsWith(APP_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  // Só atende requisições dentro do próprio escopo
  if (!req.url.startsWith(SCOPE)) return;

  // Páginas: rede primeiro (sempre pega a versão nova), cache como reserva offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html', { cacheName: CACHE_NAME }))
    );
    return;
  }

  // Demais arquivos: cache primeiro, atualizando em segundo plano
  event.respondWith(
    caches.match(req, { cacheName: CACHE_NAME, ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
