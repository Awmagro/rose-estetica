const CACHE_NAME = 'rose-estetica-pwa-v33';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.map(key => {
        if (key !== CACHE_NAME) {
          console.log('[SW] Removendo cache antigo:', key);
          return caches.delete(key);
        }
      })
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = event.request.url;
  // Requisicoes para a API do Google Script ou nao-GET vao direto para a rede
  if (url.includes('script.google.com') || event.request.method !== 'GET') {
    return;
  }

  // Para navegacao HTML (index.html), usar Stale-While-Revalidate para abertura instantanea
  const isHtml = event.request.mode === 'navigate' || 
                 (event.request.headers.get('accept') && event.request.headers.get('accept').includes('text/html')) ||
                 url.endsWith('/index.html') ||
                 url.endsWith('/rose-estetica/');

  if (isHtml) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache => {
        return cache.match(event.request).then(cached => {
          const networkPromise = fetch(event.request)
            .then(response => {
              if (response && response.status === 200) {
                cache.put(event.request, response.clone());
              }
              return response;
            })
            .catch(() => cached || caches.match('./index.html'));
          event.waitUntil(networkPromise);
          return cached || networkPromise;
        });
      })
    );
    return;
  }

  // Para assets estaticos (icones, manifest), Cache-First com fallback para rede
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
