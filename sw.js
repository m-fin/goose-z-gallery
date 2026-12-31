// Offline support for Goose Z Gallery. Network first, so visitors always get the latest version; the cache is only a fallback.
const CACHE = 'goose-z-gallery-v1';
const PRECACHE = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/gallery.js",
  "./favicon.svg",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./fonts/cormorant-garamond-500-italic.woff2",
  "./fonts/cormorant-garamond-500.woff2",
  "./fonts/cormorant-garamond-600.woff2",
  "./images/contact-01-640.webp",
  "./images/contact-02-640.webp",
  "./images/contact-03-640.webp",
  "./images/contact-04-640.webp",
  "./images/contact-05-640.webp",
  "./images/contact-06-640.webp",
  "./images/cover-wrap-640.webp",
  "./images/cover-wrap-v2-640.webp",
  "./images/spread-01-pp8-9-640.webp",
  "./images/spread-02-pp14-15-640.webp",
  "./images/spread-03-pp66-67-640.webp",
  "./images/spread-04-pp104-105-640.webp"
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('goose-z-gallery-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(scope.pathname) || req.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok && res.status === 200) {
        await c.put(req, res.clone()).catch(() => {});
      }
      return res;
    } catch (err) {
      const hit = await c.match(req);
      if (hit) return hit;
      if (req.destination === 'image') {
        const small = url.pathname.replace(/-\d+\.(webp|jpg)$/, '-640.webp');
        if (small !== url.pathname) {
          const alt = await c.match(new URL(small, self.location.origin).href);
          if (alt) return alt;
        }
      }
      if (req.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html')) {
        const home = await c.match(new URL('./index.html', scope).href);
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
