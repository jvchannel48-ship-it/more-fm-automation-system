const CACHE='ysfm-static-v3';
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{await caches.open(CACHE);await self.skipWaiting()})());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('ysfm-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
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
