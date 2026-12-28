#!/usr/bin/env python3
"""Regenerate the offline manifest, a self-contained HTML and a source zip."""
from pathlib import Path
import sys, base64, json, re, mimetypes,hashlib,zipfile
root=Path(__file__).resolve().parent
web=root/'web'
dest=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root/'out'
dest.mkdir(parents=True,exist_ok=True)
webfiles=sorted(f for f in web.rglob('*') if f.is_file() and f.name!='sw.js')
version=hashlib.sha256(Path(__file__).read_bytes()+b''.join(f.read_bytes() for f in webfiles)).hexdigest()[:14]
paths=['./'+f.relative_to(web).as_posix() for f in webfiles]
worker="""'use strict';
const prefix='sv-farm-v3-',name=prefix+'@version';
const paths=@paths;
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
"""
(web/'sw.js').write_text(worker.replace('@version',version).replace('@paths',json.dumps(paths)))
def data(name):
 f=web/name
 return 'data:'+mimetypes.guess_type(str(f))[0]+';base64,'+base64.b64encode(f.read_bytes()).decode()
html=(web/'index.html').read_text()
html=html.replace('</head>','<!-- '+(web/'art'/'LICENSE.txt').read_text().replace('--','- -')+' -->\n</head>')
html=re.sub('<link rel="manifest"[^>]*>','',html)
html=html.replace('art/icon192.png',data('art/icon192.png'))
css=(web/'style.css').read_text()
for font in ['art/medium.ttf','art/bold.ttf']:css=css.replace(font,data(font))
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
files={f.name:data(f.relative_to(web)) for f in (web/'art').glob('*.jpg')}
html=html.replace('<script src="icons.js">','<script>const embedded='+json.dumps(files)+'</script><script src="icons.js">')
def inline(m):
 js=(web/m.group(1)).read_text()
 js=js.replace("'art/water.mp3'","'"+data('art/water.mp3')+"'")
 js=js.replace("'art/leaf.png'","'"+data('art/leaf.png')+"'")
 js=js.replace("roomPhoto.src='art/room.jpg'","roomPhoto.src=embedded['room.jpg']")
 js=js.replace("q.photo.src='art/'+q.file","q.photo.src=embedded[q.file]")
 js=re.sub(r"function img\(file,alt\).*","""function img(file,alt){return '<img src="'+embedded[file]+'" alt="'+alt+'">'}""",js)
 js=re.sub(r"function hero\(file,alt\).*","""function hero(file,alt){return '<img class="hero" src="'+embedded[file+'.jpg']+'" alt="'+alt+'">'}""",js)
 js=js.replace("if('serviceWorker' in navigator","if(false && 'serviceWorker' in navigator")
 return '<script>'+js.replace('</script','<\\/script')+'</script>'
html=re.sub(r'<script src="(\w+\.js)"></script>',inline,html)
(dest/'SrimpViet-3.3.0.html').write_text(html)
with zipfile.ZipFile(dest/'SrimpViet-3.3.0-WebApp.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in web.rglob('*'):
  if p.is_file():z.write(p,'farm/'+p.relative_to(web).as_posix())
print('Version',version,'Assets',len(paths),'HTML',len(html))
