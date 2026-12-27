// Praca bez internetu. Adres jest wspólny z innymi aplikacjami Tomka: ruszamy tylko pamięć z własnym przedrostkiem.
const PRZEDROSTEK = 'okiemczapli-';
const WERSJA = `${PRZEDROSTEK}v1`;
const PLIKI = ['./', './index.html', './manifest.webmanifest', './css/app.css', './icons/bird.svg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  ...['Regular', 'SemiBold', 'Bold'].map((x) => `./fonts/ZillaSlab-${x}.ttf`),
  ...['app', 'checklist', 'db', 'package', 'paste', 'photos', 'screen-defect', 'screen-inspection', 'screen-parts', 'util'].map((x) => `./js/${x}.js`)];

/** Cudza aktualizacja mogła skasować naszą pamięć, dlatego braki uzupełniamy przy każdym starcie. */
async function uzupelnij() {
  const c = await caches.open(WERSJA);
  await Promise.allSettled(PLIKI.map(async (p) => { if (!(await c.match(p, { ignoreSearch: true }))) await c.add(new Request(p, { cache: 'no-cache' })); }));
}

self.addEventListener('install', (z) => { z.waitUntil(uzupelnij()); self.skipWaiting(); });
self.addEventListener('activate', (z) => z.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PRZEDROSTEK) && k !== WERSJA) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', (z) => { if (z.data === 'uzupelnij') z.waitUntil(uzupelnij()); });

self.addEventListener('fetch', (z) => {
  const url = new URL(z.request.url);
  if (z.request.method !== 'GET' || !url.href.startsWith(self.registration.scope) || url.pathname.includes('/__')) return;
  z.respondWith((async () => {
    const c = await caches.open(WERSJA);
    try {
      // słaby zasięg w bloku: po 3 sekundach bierzemy wersję z telefonu
      const siec = fetch(z.request, { cache: 'no-cache' }).then((o) => { if (o.ok) c.put(z.request, o.clone()); return o; });
      const zPamieci = c.match(z.request, { ignoreSearch: true });
      const pierwsza = await Promise.race([siec, new Promise((ok) => setTimeout(ok, 3000))]);
      if (pierwsza?.ok) return pierwsza;
      return (await zPamieci) || pierwsza || await siec; // także gdy serwer oddał błąd
    } catch {
      return (await c.match(z.request, { ignoreSearch: true })) || (z.request.mode === 'navigate' && await c.match('./index.html')) || Response.error();
    }
  })());
});
