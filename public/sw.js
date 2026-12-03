/* Festivos by XivIoT - Offline Service Worker */
const BASE_PATH = '__BASE_PATH__';
const BUILD_VERSION = '__BUILD_VERSION__';
const PRECACHE_URLS = __PRECACHE_URLS__;
const CACHE_NAME = `festivos-xiviot-${BUILD_VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        if (Array.isArray(PRECACHE_URLS) && PRECACHE_URLS.length > 0) {
          return Promise.allSettled(
            PRECACHE_URLS.map((url) =>
              cache.add(new Request(url, {cache: 'reload'})).catch(() => undefined),
            ),
          );
        }
        return undefined;
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('festivos-xiviot-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isExcludedRequest(url) {
  if (url.pathname.includes('/api/')) return true;
  if (url.pathname.includes('/@vite') || url.pathname.includes('/@react-refresh') || url.pathname.includes('__vite_ping')) {
    return true;
  }
  if (url.searchParams.has('t') && url.pathname.endsWith('.tsx')) return true;
  return false;
}

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type !== 'opaque') {
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    return new Response('Offline', {status: 503, statusText: 'Offline'});
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    return cached;
  }
  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }
  return new Response('', {status: 504, statusText: 'Offline asset unavailable'});
}

self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isExcludedRequest(url)) return;

  const isNavigation = request.mode === 'navigate' || request.destination === 'document';
  const isFallbackJson = url.pathname.endsWith('/data/festivos_es.json') || url.pathname.endsWith('festivos_es.json');

  if (isNavigation) {
    event.respondWith(networkFirst(request, `${BASE_PATH}index.html`));
    return;
  }

  if (isFallbackJson) {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
