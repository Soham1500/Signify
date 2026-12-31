// Signify PWA Service Worker
// Caches core shell assets while keeping Supabase Auth & Postgres API calls strictly network-only.
const CACHE_NAME = 'signify-shell-v3';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {})),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never cache external API calls (Supabase auth/data, Google Fonts, etc.) or downloadable binaries
  if (url.origin !== self.location.origin || url.pathname.startsWith('/downloads/')) return;

  // Keep hashed JS/CSS, WASM, and MediaPipe model cache-first for fast offline/repeat loads
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/mediapipe/') ||
    url.pathname.startsWith('/models/') ||
    url.pathname.startsWith('/icons/')
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(request, clone)).catch(() => {});
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Navigation requests: network-first so deployments update immediately, falling back to cached shell offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('/index.html', clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/index.html')),
    );
  }
});
