// The Divine Trinity — offline cache.
// DEVELOPMENT COPY: same-origin requests are network-first so edits show up immediately,
// with the cache as offline fallback. The published original (Site/Existing_Site/sw.js) is cache-first.
const VERSION = 'divine-trinity-beta-25';
const CORE = ['./', './index.html', './home.css', './celestial.css', './skywater.js', './manifest.webmanifest', './art/web/temperance.webp', './art/web/magician.webp', './art/web/empress.webp',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './brand/prism-symbol-160.png', './brand/prism-symbol.webp', './brand/trinorya.svg', './vendor/astronomy.browser.min.js', './natal.js', './personal-trinity.js', './horoscope.js', './identity.js', './zht-runtime.js', './login.html', './auth.js', './account.js', './demo.js', './backclose.js', './auth-config.js', './vendor/supabase-2.45.4.min.js', './orbits.js', './astrolabe.js', './library.js', './library/en.js', './astrotools.js', './tools.js', './tools-text.js', './tools.css', './astromore.js', './tools-more.js', './tools-more-text.js', './tools-more.css',
  './deck/web-deck.json', './deck/meanings.json', './deck/cards/web/BACK.webp', './deck/cards/thumb/BACK.webp', './deck/cards/web/MA14.webp', './deck/cards/web/MA01.webp', './deck/cards/web/MA03.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.open(VERSION).then(async c => { const hit = await c.match(req); const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
    return;
  }
  if (url.origin !== location.origin || req.headers.has('authorization')) return;
  if (/\/(?:auth|rest|functions)\/v1(?:\/|$)/.test(url.pathname)) return;
  // Full-size card PNGs (3–4 MB each) are only fetched for Wallpaper Studio exports: never keep them in the cache.
  if (/\/deck\/cards\/[^/]+\.png$/.test(url.pathname)) return;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'))));
});
