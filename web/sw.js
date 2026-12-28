'use strict';
const prefix='sv-farm-v3-',name=prefix+'upgraded-20261228b';
const paths=["./app.js", "./art/1.jpg", "./art/10.jpg", "./art/11.jpg", "./art/12.jpg", "./art/2.jpg", "./art/3.jpg", "./art/4.jpg", "./art/5.jpg", "./art/6.jpg", "./art/8.jpg", "./art/9.jpg", "./art/LICENSE.txt", "./art/bold.ttf", "./art/icon192.png", "./art/icon512.png", "./art/leaf.png", "./art/mark.svg", "./art/matano.jpg", "./art/medium.ttf", "./art/poso.jpg", "./art/reu.jpg", "./art/room.jpg", "./art/suoi.jpg", "./art/water.mp3", "./farm.js", "./icons.js", "./index.html", "./journey.js", "./lab.js", "./life.js", "./manifest.webmanifest", "./nursery.js", "./reef.js", "./scene.js", "./seasons.js", "./shrimp.js", "./studio.js", "./style.css", "./world.js"];
const url=p=>new URL(p,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name);
 const pending=paths.slice();
 async function next(){
  while(pending.length){
   const p=pending.pop(),target=url(p);
   const response=await fetch(target,{cache:'reload',credentials:'same-origin'});
   if(!response.ok||response.redirected)throw Error('Không tải được '+p);
   if(p.endsWith('.js')&&!response.headers.get('content-type')?.includes('javascript'))throw Error('Script');
   if(p==='./index.html'&&!(await response.clone().text()).includes('SrimpViet 3D · Trại tép'))throw Error('HTML');
   await c.put(target,response);
  }
 }
 await Promise.all([next(),next(),next(),next()]);
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 let path='./'+req.url.slice(self.registration.scope.length).split('?')[0];
 if(path==='./')path='./index.html';
 if(!paths.includes(path))return;
 e.respondWith((async()=>{
  const c=await caches.open(name),r=await c.match(url(path),{ignoreVary:true});
  if(!r)return fetch(req);
  const range=req.headers.get('range');
  if(range&&path.endsWith('.mp3')){
    const m=/^bytes=([0-9]+)-([0-9]*)$/.exec(range);
    if(m){
      const data=await r.arrayBuffer(),size=data.byteLength,start=Number(m[1]),end=m[2]?Math.min(size-1,Number(m[2])):size-1;
      if(start>end)return new Response(null,{status:416});
      return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+size}})
    }
  }
  return r;
 })())
});
