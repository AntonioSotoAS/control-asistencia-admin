/* ==========================================================================
   Service Worker — SIGMA-T PWA
   Autor: Antonio Soto
   ========================================================================== */

// Subir la versión borra la caché anterior (incluida la de v1, que crecía sin límite).
const CACHE_NAME = 'sigma-t-cache-v2';
const MAX_ENTRADAS = 60;

// Recursos esenciales para la concha de la aplicación (App Shell)
const STATIC_ASSETS = [
  '/index.html',
  '/manifest.webmanifest',
  '/manifest.json',
  '/logo/sigma-lOGO-192.png',
  '/logo/SIGMA-Logo-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

/** Mantiene la caché acotada eliminando las entradas más antiguas. */
async function recortarCache(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_ENTRADAS; i++) {
    await cache.delete(keys[i]);
  }
}

async function guardar(request, response) {
  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, response);
  await recortarCache(cache);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Solo recursos del propio origen; la API y terceros van directo a la red.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api')) return;

  // Navegación SPA: siempre red (datos y versión frescos); sin conexión, index.html cacheado.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/index.html')));
    return;
  }

  // Bundles con hash de Vite (/assets/*): inmutables -> cache-first.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((res) => {
          if (res.ok && res.type === 'basic') {
            event.waitUntil(guardar(request, res.clone()));
          }
          return res;
        });
      })
    );
    return;
  }

  // Resto de estáticos (logos, manifest): red primero, caché como respaldo.
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok && res.type === 'basic' && STATIC_ASSETS.includes(url.pathname)) {
          event.waitUntil(guardar(request, res.clone()));
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});
