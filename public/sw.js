const CACHE='ysfm-offline-v1';
const STATIC=['/','/ys-fm-logo.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(STATIC)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const ks=await caches.keys();await Promise.all(ks.filter(k=>k.startsWith('ysfm-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin&& !r.destination.match(/^(image)$/))return;
if(r.destination==='image'){e.respondWith((async()=>{const c=await caches.open(CACHE);const cached=await c.match(r);if(cached)return cached;try{const res=await fetch(r);if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}catch{return cached||Response.error()}})());return}
if(u.origin===location.origin&&(u.pathname==='/'||u.pathname.startsWith('/api/news')||r.destination==='style'||r.destination==='script'||r.destination==='font')){e.respondWith((async()=>{const c=await caches.open(CACHE);try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}catch{return await c.match(r)||await c.match('/')||Response.error()}})())}});
