declare const __KEEP__: boolean;
const can = import.meta.env.PROD && 'serviceWorker' in navigator, off = new URLSearchParams(location.search).get('sw') === '0';
async function remove() { const r = await navigator.serviceWorker.getRegistration(); if (r?.scope === new URL('./', location.href).href) await r.unregister(); await caches.delete('trikk-files'); }
/** `?sw=0` removes the service worker from this browser, for comparing. A page it already looks after is loaded again, since the worker would go on keeping files for it. */
export async function unkeep() { if (can && off) try { const had = !!navigator.serviceWorker.controller; await remove(); if (had) location.reload(); } catch (e) { console.info('the service worker stays', e); } }
/** Puts the service worker (keep.js) in place once the town is up, so that it never competes with the first picture. */
export async function keeper() {
  if (!can || off) return;
  try {
    if (!__KEEP__) return await remove();
    await navigator.serviceWorker.register('sw.js'); const r = await navigator.serviceWorker.ready;
    r.active?.postMessage({ fetched: performance.getEntriesByType('resource').map(e => e.name) });
  } catch (e) { console.info('no service worker', e); }
}
