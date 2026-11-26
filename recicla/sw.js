// Service Worker da Recicla Villa (v2 - à prova de 404)
const CACHE_NAME = 'recicla-villa-pwa-v2';

// Arquivos opcionais para pré-cache (não depende do nome fixo do HTML)
const PRECACHE_ASSETS = [
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // Usa allSettled para nunca quebrar a instalação se algum arquivo não existir
      Promise.allSettled(
        PRECACHE_ASSETS.map((url) =>
          fetch(url).then((res) => {
            if (res && res.ok) return cache.put(url, res);
          })
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Nunca faz cache de requisições do Supabase ou métodos de gravação
  if (url.includes('supabase.co') || event.request.method !== 'GET') {
    return;
  }

  // Estratégia Network-First: baixa atualizado e salva no cache automaticamente
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
