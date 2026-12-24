/* L'app a déménagé : on efface les copies gardées et on se retire. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('repas-')).map(k => caches.delete(k)))).then(() => self.registration.unregister()).then(() => self.clients.matchAll()).then(L => L.forEach(c => c.navigate(c.url)))));
