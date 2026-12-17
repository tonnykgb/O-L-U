const CACHE_NAME = 'our-little-universe-v5';
const APP_FILES = [
  './', './index.html', './style.css?v=10', './app.js?v=11',
  './forgot-password.html', './reset-password.html', './i18n.js?v=1', './wedding.html', './behind-scenes.html', './wedding-due-date.html',
  './pictures.html', './memories.html', './bucket-list.html',
  './love-letters.html', './dreams.html', './restaurants.html',
  './activities.html', './trips.html', './our-kids.html', './family.html', './angry.html',
  './manifest.webmanifest', './icons/app-icon-192.png', './icons/app-icon-512.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  // Never cache Supabase requests, authentication responses, or third-party services.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('/config.js')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      return response;
    }).catch(async () => (await caches.match(request)) || (await caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(request, copy)); }
    return response;
  })));
});
