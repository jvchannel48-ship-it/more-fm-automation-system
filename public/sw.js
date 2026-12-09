const CACHE='ysfm-offline-v1';
const STATIC=['/','/ys-fm-logo.svg'];
const TEMP_CACHE_PREFIXES=['ysfm-downloads-','ysfm-temp-'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(STATIC)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const ks=await caches.keys();
  await Promise.all(ks.filter(k=>(k.startsWith('ysfm-')&&k!==CACHE)||TEMP_CACHE_PREFIXES.some(p=>k.startsWith(p))).map(k=>caches.delete(k)));
  // Remove any previously cached audio responses so songs are always fetched fresh.
  const cache=await caches.open(CACHE);
  for(const request of await cache.keys()){
    const response=await cache.match(request);
    if(response?.headers.get('content-type')?.toLowerCase().startsWith('audio/')) await cache.delete(request);
  }
  await self.clients.claim();
})())});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  // Never cache music/audio media: let the browser stream it directly from its source.
  if(r.destination==='audio'||r.destination==='video'||r.headers.get('accept')?.includes('audio/')||u.pathname.startsWith('/api/podcasts/download'))return;
  if(u.origin!==location.origin&&!r.destination.match(/^(image)$/))return;
  if(r.destination==='image'){e.respondWith((async()=>{const c=await caches.open(CACHE);const cached=await c.match(r);if(cached)return cached;try{const res=await fetch(r);if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}catch{return cached||Response.error()}})());return}
  if(u.origin===location.origin&&(r.mode==='navigate'||r.headers.get('RSC')==='1'||u.pathname==='/'||u.pathname.startsWith('/api/news')||u.pathname==='/api/podcasts'||u.pathname==='/api/podcasts/catalog'||r.destination==='style'||r.destination==='script'||r.destination==='font')){e.respondWith((async()=>{const c=await caches.open(CACHE);try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}catch{return await c.match(r)||await c.match('/')||Response.error()}})())}
});
