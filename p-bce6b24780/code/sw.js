// Cache hors ligne de l'appli Code. Changer VERSION à chaque mise en ligne.
const VERSION="code-v8",FICHIERS=["./","index.html","app.css","app.js","dessins.js","data.js","permis.js","jourj.js","manifest-pauline.webmanifest","manifest.webmanifest","icon-180.png","icon-512.png","img/avenue.png","img/auto.png","img/soir.png","img/feu.png","img/velo.png","img/scooter.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FICHIERS)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
 const police=/fonts\.(googleapis|gstatic)\.com/.test(u.host);
 if(u.origin!==location.origin&&!police)return;
 // fichiers de l'appli : réseau d'abord (mises à jour immédiates), cache si hors ligne. Polices : cache d'abord.
 if(!police){const cle=e.request.mode==="navigate"?"./":e.request;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(VERSION).then(x=>x.put(cle,c))}return r}).catch(()=>caches.match(cle,{ignoreSearch:true})));return}
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(m=>m||fetch(e.request).then(r=>{if(r.ok||r.type==="opaque"){const c=r.clone();caches.open(VERSION).then(x=>x.put(e.request,c))}return r})))});
