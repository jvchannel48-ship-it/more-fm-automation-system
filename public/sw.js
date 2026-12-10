const CACHE='ysfm-static-v4';
const ART_CACHE='ysfm-artwork-v1';
const OFFLINE_ASSETS=['/ys-fm-logo.svg','/icon.svg','/manifest.webmanifest'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);await Promise.all(OFFLINE_ASSETS.map(async path=>{try{const response=await fetch(path,{cache:'reload'});if(response.ok)await cache.put(path,response)}catch{}}));await self.skipWaiting()})());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('ysfm-')&&key!==CACHE&&key!==ART_CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin){if(request.destination==='image')event.respondWith((async()=>{const cache=await caches.open(ART_CACHE);const cached=await cache.match(request);if(cached)return cached;try{const response=await fetch(request);if(response.ok||response.type==='opaque')await cache.put(request,response.clone());return response}catch{return cached||Response.error()}})());return;}
 // Keep page navigation, Next.js RSC, API, scripts and styles network-only.
 // Caching these across deployments can mix old HTML/chunks and break page loading.
 if(request.mode==='navigate'||request.headers.has('RSC')||url.pathname.startsWith('/_next/')||url.pathname.startsWith('/api/'))return;
 if(request.destination==='audio'||request.destination==='video'||request.headers.get('accept')?.includes('audio/'))return;
 if(request.destination==='image'){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const cached=await cache.match(request);
   if(cached)return cached;
   try{const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}catch{return Response.error()}
  })());
 }
});
