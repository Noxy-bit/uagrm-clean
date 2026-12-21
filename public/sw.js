const CACHE = 'ecouagrm-offline-v1';
const OFFLINE = '/offline.html';
const PUBLIC_PAGES = new Set(['/', '/privacidad', '/terminos', '/eliminar-cuenta']);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith('ecouagrm-offline-') && key !== CACHE)
        .map((key) => caches.delete(key))
    ))
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      url.origin !== self.location.origin || !PUBLIC_PAGES.has(url.pathname)) return;

  event.respondWith(fetch(request).catch(async () => {
    const fallback = await caches.match(OFFLINE, { cacheName: CACHE });
    return fallback || Response.error();
  }));
});
