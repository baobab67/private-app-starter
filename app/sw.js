// Service worker: keeps the app working offline.
// Shell + data: network first (3 s limit) so updates arrive, else the saved copy. Only clean responses are saved,
// so a hotel or airport Wi-Fi login page is never stored as the app.
const V = 'app-v1';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'data/changelog.json', 'data/gate.json', 'data/private.enc.json'];
const OFFLINE_EXTRA = []; // add big files (maps, photos) here; they are saved only when someone taps "Save for offline"
const WANT = p => /\.js$/.test(p) ? /javascript/ : /\.css$/.test(p) ? /css/ : /\.(json|webmanifest)$/.test(p) ? /json|manifest/ : /\.png$/.test(p) ? /image/ : /html/;
const clean = (r, path) => r && r.ok && !r.redirected && r.type === 'basic' && WANT(path).test(r.headers.get('content-type') || '');

async function saveAll(list) {
  const c = await caches.open(V); let count = 0;
  for (const u of list) { try { const r = await fetch(new Request(u, { cache: 'reload' })); if (clean(r, new URL(u, location.href).pathname)) { await c.put(u, r); count++; } } catch {} }
  return count;
}
self.addEventListener('install', e => e.waitUntil(saveAll(SHELL).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'save-offline') { const all = [...SHELL, ...OFFLINE_EXTRA]; saveAll(all).then(n => e.ports[0].postMessage({ ok: n >= SHELL.length - 2, count: n })); } });

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V), key = req.mode === 'navigate' ? 'index.html' : u.pathname.replace(/^\//, '') || 'index.html';
    const net = fetch(req).then(async r => { if (clean(r, req.mode === 'navigate' ? '/index.html' : u.pathname)) await c.put(key, r.clone()); return r; });
    const timeout = new Promise(res => setTimeout(res, 3000));
    try { const r = await Promise.race([net, timeout]); if (r) return r; } catch {}
    return (await c.match(key)) || net;
  })());
});
