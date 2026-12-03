// The Divine Trinity — offline cache.
// DEVELOPMENT COPY: same-origin requests are network-first so edits show up immediately,
// with the cache as offline fallback. The published original (Site/Existing_Site/sw.js) is cache-first.
const VERSION = 'divine-trinity-dev-9-astro';
const CORE = ['./', './index.html', './home.css', './manifest.webmanifest', './art/temperance.png', './art/magician.png', './art/empress.png',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './brand/prism-symbol-160.png', './brand/prism-symbol.png', './brand/trinorya.svg', './vendor/astronomy.browser.min.js', './login.html', './auth.js', './auth-config.js', './vendor/supabase-2.45.4.min.js', './orbits.js', './astrolabe.js',
  './deck/web-deck.json', './deck/meanings.json', './deck/cards/BACK.png', './deck/cards/MA14.png', './deck/cards/MA01.png', './deck/cards/MA03.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.open(VERSION).then(async c => { const hit = await c.match(req); const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'))));
});
