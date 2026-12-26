/* The service worker: keeps files on the visitor's disk, so that the next visit does not fetch them again. vite.config.ts puts KEEP and FILES (every file of this version) in front and writes it as sw.js.
 * Only addresses that change with their content are kept (assets/name-hash and data/name?v=hash), so there is never an old file to be given by mistake. The page itself always comes from the network when there is one. */
const CACHE = 'trikk-files', scope = self.registration.scope, full = n => new URL(n, scope).href, now = new Set(FILES.map(full));
/** Is this an address whose content never changes? Files of a newer version than this worker count too. */
const fixed = u => u.startsWith(scope) && (/^assets\/[^?]+$/.test(u.slice(scope.length)) || /^data\/[\w.]+\?v=[0-9a-f]{12}$/.test(u.slice(scope.length)));
/** Just after a deploy the server may give new content for an old address. Data is therefore checked against its hash before it is kept. */
async function store(url, res) {
  try {
    const want = new URL(url).searchParams.get('v');
    if (want) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer())); if ([...d.slice(0, 6)].map(b => b.toString(16).padStart(2, '0')).join('') !== want) return; }
    await (await caches.open(CACHE)).put(url, res);
  } catch { /* the disk is full, or the download was cut off: the site works without */ }
}
async function file(e) {
  const url = e.request.url, hit = await caches.match(url, { cacheName: CACHE }).catch(() => undefined); if (hit) return hit;
  const res = await fetch(e.request); if (res.status === 200) e.waitUntil(store(url, res.clone())); return res;
}
async function page(e) {
  try { const res = await e.preloadResponse || await fetch(e.request); if (res.status === 200) e.waitUntil(store(scope, res.clone())); return res; }
  catch (x) { const hit = await caches.match(scope, { cacheName: CACHE }).catch(() => undefined); if (hit) return hit; throw x; }
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  if (!KEEP) { await caches.delete(CACHE); await self.registration.unregister(); return; }
  await self.registration.navigationPreload?.enable(); const c = await caches.open(CACHE);
  for (const r of await c.keys()) if (r.url !== scope && !now.has(r.url)) await c.delete(r);
  await self.clients.claim();
})()));
if (KEEP) {
  self.addEventListener('fetch', e => {
    const r = e.request, u = r.url.split(/[?#]/)[0]; if (r.method !== 'GET') return;
    if (r.mode === 'navigate') { if (u === scope || u === scope + 'index.html') e.respondWith(page(e)); }
    else if (fixed(r.url) && !r.headers.has('range')) e.respondWith(file(e));
  });
  // the first visit is over before the worker is in place: the page says what it has fetched, and it is taken from the browser's own cache
  self.addEventListener('message', e => { if (Array.isArray(e.data?.fetched)) e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const u of [scope, ...e.data.fetched.filter(fixed)]) if (!await c.match(u)) try { const res = await fetch(u, { cache: 'force-cache' }); if (res.status === 200) await store(u, res); } catch { /* next time */ }
  })()); });
}
