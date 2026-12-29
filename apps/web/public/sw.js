/* The router goes off in a power cut too, so the app has to open without the internet. */
const CACHE = 'old-phone-1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['/', '/icon.svg'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const page = request.mode === 'navigate';
  const key = page ? '/' : request;
  const load = () =>
    fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)));
      }
      return response;
    });
  // Pages: newest first. Other files have their version in the name, so a copy is as good.
  event.respondWith(
    page
      ? load().catch(() => caches.match('/'))
      : caches.match(request).then((copy) => copy ?? load()),
  );
});
