const CACHE_NAME = "certisoft-shell-v4.1.0-cf-main";
const APP_SHELL = ["./login.html","./manifest.webmanifest","certisof-cf-32.png","certisof-cf-180.png","certisof-cf-192.png","certisof-cf-512.png"];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('zima-shell-') || key.startsWith('certisoft-shell-')) && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  // Always use the live app and data; only use the cached login screen when offline.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./login.html')));
  }
});
