/* 인터넷이 되면 늘 최신판을 받고, 안 되면 마지막으로 받은 판을 연다 */
const C='samhan-app-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!='GET'||u.origin!=location.origin)return;
 const k=u.origin+u.pathname;
 e.respondWith(fetch(r).then(x=>{if(x.ok&&x.status==200){const y=x.clone();e.waitUntil(caches.open(C).then(c=>c.put(k,y)))}return x}).catch(()=>caches.open(C).then(c=>c.match(k)).then(m=>m||Response.error())))});
