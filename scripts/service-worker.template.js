/* Generated at build time by scripts/build-sw.mjs. Never cache personal data or remote APIs. */
const CACHE_NAME = '__CACHE_NAME__';
const APP_SHELL = __APP_SHELL__;
const SHELL_PATH = '/index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => (key.startsWith('aclinic-shell-')||key.startsWith('aclinic-public-')) && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never cache private API responses, personal data, payment or booking requests.
  if (url.origin !== self.location.origin || (url.pathname.startsWith('/.netlify/functions/')||url.pathname.startsWith('/api/')||/^\/admin(?:\.html|\/)?$/.test(url.pathname))) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((response) => {
        // HTML navigation stays network-first to pick up new releases.
        if (response.ok && response.type === 'basic' && (url.pathname === '/' || url.pathname === SHELL_PATH)) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(SHELL_PATH, copy)));
        }
        return response;
      }).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(SHELL_PATH)) || Response.error();
      })
    );
    return;
  }

  // Serve only assets explicitly built into the current release. No runtime caching.
  if (APP_SHELL.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((cached) => cached || fetch(request)));
  }
});
