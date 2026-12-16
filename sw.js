// Service worker: houdt de app en de NEVO-data offline beschikbaar.
// Verhoog VERSION bij elke nieuwe uitgave. De telefoon downloadt dan de nieuwe bestanden
// en de app toont "Nieuwe versie beschikbaar"; na een tik op Vernieuwen wordt die gebruikt.
const VERSION = 'eetdagboek-v17';
const FILES = ['./', './index.html', './nevo.json', './gerechten.json', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './lib/zxing.min.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // cache: 'reload' slaat de HTTP-cache over, zodat echt de nieuwe bestanden binnenkomen.
    await cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    // Eerste installatie: meteen actief. Bij een update wachten tot de gebruiker op Vernieuwen tikt.
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('eetdagboek-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Eerst uit de cache (snel en offline), op de achtergrond verversen.
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
