'use strict';
// Accept a new page only after verifying the entire self-contained release.
const VERSION='eae2f4464487';
const PREFIX='cherry-room-'+self.registration.scope+'-';
const CACHE=PREFIX+VERSION;
const HOME=new URL('index.html',self.registration.scope).href;
const CHECKSUM='620e40ccf24013d80b22886d54b7831dc26ac31f81b5f02586786986a9602978';
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const store=await caches.open(CACHE);
  try{
    const html=await fetch(HOME,{cache:'reload'});
    if(!html.ok||!html.headers.get('content-type')?.includes('text/html'))throw Error('missing page');
    const digest=await crypto.subtle.digest('SHA-256',await html.clone().arrayBuffer());
    const actual=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
    if(actual!==CHECKSUM)throw Error('incomplete page');
    await store.put(HOME,html);
  }catch(e){await caches.delete(CACHE);throw e}
})()));
self.addEventListener('message',e=>{
  if(e.data==='install-now')e.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url);
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
  const page=request.mode==='navigate'&&(u.pathname===new URL(HOME).pathname||u.pathname===new URL(self.registration.scope).pathname);
  if(!page)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    return (await cache.match(HOME))||fetch(request);
  })());
});