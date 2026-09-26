/* Yatra Nepal service worker — offline fallback and faster repeat visits.
 *
 * Deliberately conservative: it never touches API calls (another origin),
 * signed-in pages, admin, payment callbacks or Next.js data (RSC) requests,
 * so nobody is ever shown stale bookings or another user's data.
 * Bump VERSION to discard every older cache on the next visit.
 */
const VERSION = 'v3';
const STATIC_CACHE = `yatra-static-${VERSION}`;
const PAGE_CACHE = `yatra-pages-${VERSION}`;
const IMAGE_CACHE = `yatra-images-${VERSION}`;
const CURRENT = [STATIC_CACHE, PAGE_CACHE, IMAGE_CACHE];
const OFFLINE_URL = '/offline';

const PRIVATE = /^\/(admin|api|bookings|wishlist|loyalty|payments|login|register|forgot-password|reset-password)(\/|$)/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, '/icons/icon-192.png', '/manifest.webmanifest']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !CURRENT.includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/** Keep a cache to its newest `max` entries. */
async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

function store(cacheName, request, response, max) {
  const copy = response.clone();
  caches
    .open(cacheName)
    .then((cache) => cache.put(request, copy))
    .then(() => trim(cacheName, max))
    .catch(() => {});
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // API, gateways, third parties: straight to network
  if (PRIVATE.test(url.pathname)) return;
  if (url.searchParams.has('_rsc') || request.headers.get('RSC') === '1') return; // Next.js navigation data

  // Pages: always try the network; offline, show the last copy or the offline page.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) store(PAGE_CACHE, request, response, 40);
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match(OFFLINE_URL)) || Response.error()),
    );
    return;
  }

  // Build assets and icons are content-hashed or versioned: cache first.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) store(STATIC_CACHE, request, response, 300);
            return response;
          }),
      ),
    );
    return;
  }

  // Optimized images: serve the cached copy instantly, refresh it in the background.
  if (url.pathname.startsWith('/_next/image')) {
    event.respondWith(
      caches.match(request).then((hit) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) store(IMAGE_CACHE, request, response, 150);
            return response;
          })
          .catch(() => hit);
        return hit || network;
      }),
    );
  }
});
