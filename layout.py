"""Check all HUD controls on representative phone, tablet, split screen and desktop layouts."""
from playwright.sync_api import sync_playwright
import shutil,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which("chromium"),args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(has_touch=True,is_mobile=True,service_workers="block")
 p.route("**/*.js",lambda r:r.continue_() if r.request.url.endswith('icons.js') else r.fulfill(status=200,body=''))
 p.goto(os.getenv('GAME_URL','http://localhost:3000/farm/'),timeout=120000)
 p.evaluate("""async()=>{
  await document.fonts.ready; $('loading').hidden=true; $('angles').hidden=false;$('track').hidden=false;
  $('petname').textContent='Nắng · Black King Kong';$('doing').textContent='Gặm màng vi sinh';
  $('tankTitle').textContent='Hồ Matano';$('date').textContent='Ngày 120';$('time').textContent='23:59';
  $('mult').textContent='60×';$('pause').innerHTML=ico('pause');$('angles').querySelector('span').textContent='Mặt nước';
 }""")
 errors=[]
 for w,h in [(320,640),(360,780),(393,852),(844,390),(932,430),(768,1024),(1024,768),(716,780),(1280,800),(1280,720),(810,375),(580,385),(432,345),(344,882),(667,375),(740,360),(800,1280),(1366,768)]:
  p.set_viewport_size({'width':w,'height':h})
  bad=p.evaluate("""()=>{const b=[...document.querySelectorAll('#hud button')].filter(el=>el.offsetWidth>0);
  let bad=[];for(const a of b){const r=a.getBoundingClientRect(),name=a.dataset.act;
   if(r.left<-.2||r.right>innerWidth+.2||r.bottom>innerHeight+.2||r.top<-.2)bad.push(name+' out of view');
   for(const c of b){if(b.indexOf(c)>=b.indexOf(a))break;
    const s=c.getBoundingClientRect();
    if(Math.min(s.right,r.right)-Math.max(s.left,r.left)>1&&Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top)>1)bad.push(name+' overlaps '+c.dataset.act)
   }
  }return bad}""")
  if bad: errors.append([w,h,bad])
 print("18 HUD layouts",errors,flush=True);b.close()
 assert not errors

