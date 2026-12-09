const CACHE='ysfm-offline-v2';
const STATIC=['/','/podcasts','/downloads','/settings','/ys-fm-logo.svg'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.allSettled(STATIC.map(async path=>{const response=await fetch(path,{cache:'reload'});if(response.ok)await cache.put(path,response)}));
  await self.skipWaiting();
 })());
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
 if(request.destination==='audio'||request.destination==='video'||request.headers.get('accept')?.includes('audio/')||url.pathname.startsWith('/api/podcasts/download'))return;
 if(request.destination==='image'){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(request);if(cached)return cached;try{const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}catch{return cached||Response.error()}})());
  return;
 }
 const isNavigation=request.mode==='navigate';
 const isRsc=request.headers.get('RSC')==='1';
 const cacheableApi=url.pathname==='/api/podcasts'||url.pathname==='/api/podcasts/catalog'||url.pathname==='/api/navigation';
 if(isNavigation||isRsc||cacheableApi||request.destination==='style'||request.destination==='script'||request.destination==='font'){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const key=isNavigation?url.pathname+(url.search||''):request;
   try{
    const response=await fetch(request);
    if(response.ok)await cache.put(key,response.clone());
    return response;
   }catch{
    const cached=await cache.match(key)||await cache.match(url.pathname);
    if(cached)return cached;
    if(isNavigation)return await cache.match('/')||new Response('<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><title>YS FM 107.1</title><body style="background:#050509;color:white;font:16px system-ui;padding:2rem"><h1>YS FM 107.1</h1><p>You are offline. Open a page you have visited before, or play a podcast saved in Downloads.</p><a href="/downloads" style="color:#67e8f9">Open Downloads</a></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
    return Response.error();
   }
  })());
 }
});
