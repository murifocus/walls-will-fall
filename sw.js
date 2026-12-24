// Walls Will Fall: запуск без интернета. Трогает только файлы своей папки и только свой кэш, другие игры на том же сайте не задевает.
const VER = '58cd95ca15ab', HOME = self.registration.scope, MINE = 'walls-will-fall ' + HOME + ' ', NAME = MINE + VER, EXTRA = ['manifest.json', 'icon-32.png', 'icon-192.png'];
// страница берётся, только если это та же версия, что и этот файл: на сайт могли успеть выложить не всё
async function fill() {
  const r = await fetch(HOME, { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) throw new Error('page ' + r.status);
  const page = await r.blob(); if (!(await page.text()).includes(`name="version" content="${VER}"`)) throw new Error('page is another version');
  const box = await caches.open(NAME); await Promise.all(EXTRA.map(async f => { try { const q = await fetch(HOME + f, { cache: 'no-cache' }); if (q.ok) await box.put(HOME + f, q); } catch {} }));
  await box.put(HOME, new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
}
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith(MINE) && n !== NAME).map(n => caches.delete(n))))));
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0]; if (e.request.method !== 'GET' || !url.startsWith(HOME)) return;
  const f = url.slice(HOME.length), page = f === '' || f === 'index.html'; if (!page && !EXTRA.includes(f)) return;
  e.respondWith((async () => {
    const got = await caches.match(page ? HOME : url, { cacheName: NAME }).catch(() => null); if (got) return got;
    if (page) e.waitUntil(fill().catch(() => {})); return fetch(e.request);   // кэш стёрли: играем из сети и собираем его заново
  })());
});
