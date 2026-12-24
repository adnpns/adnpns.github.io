/* Ouvre l'app sans réseau : on essaie le réseau, sinon la dernière version gardée. */
const CACHE = 'repas-1', FICHIERS = ['./', 'style.css', 'plats.js', 'moteur.js', 'dessins.js', 'app.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, {cache:'reload'}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('repas-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(CACHE).then(async c => { const g = await c.match(e.request); if (g) return g; const r = await fetch(e.request); if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }));
    return;
  }
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  const cle = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(async c => {
    const garde = await c.match(cle);
    const reseau = fetch(u.href, {cache:'no-cache'}).then(r => { if (r.ok) c.put(cle, r.clone()); return r.ok || !garde ? r : garde; });
    if (!garde) return reseau;
    return Promise.race([reseau.catch(() => garde), new Promise(ok => setTimeout(() => ok(garde), 3500))]);
  }));
});
