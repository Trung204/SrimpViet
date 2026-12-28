import os, shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 mobile=os.getenv('WK')
 if mobile: b=w.webkit.launch(executable_path=mobile)
 else:b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1180,'height':710},is_mobile=bool(mobile),has_touch=bool(mobile),service_workers='block')
 p.set_default_timeout(130000)
 p.add_init_script("const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?1:raf(f)")
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m: print(m.text[:300]) if m.type=='error' else None)
 p.goto(os.getenv('GAME_URL','http://localhost:3000/farm/')+'#ngam')
 p.wait_for_function("typeof loaded!=='undefined' && loaded")
 E=p.evaluate
 print('init',E('reef?.stats()'),flush=True)
 assert E('!!document.querySelector("#studio:not([hidden])")&&reef.stats().count===2')
 assert E('document.body.dataset.display')==('oled' if mobile else 'ips')
 p.add_style_tag(content='*{transition:none!important;animation:none!important}')
 def take(name,code=''):
  E('()=>{'+code+';reef.snap();draw(.05)}')
  if mobile:p.wait_for_timeout(650)
  if os.getenv('SHOTS') and name in ['tank','bee','sula','farm']:p.screenshot(path=os.environ['SHOTS']+('mob' if mobile else 'pc')+name+'.jpg',quality=95)
  print(name,E('[reef.mode,reef.stats().fov,reef.stats().overflow]'),flush=True)
 take('tank')
 take('bee',"document.querySelector('[data-demo=bee]').click()")
 take('sula',"document.querySelector('[data-demo=sula]').click()")
 assert E("reef.mode===3")
 def span():
  return E("()=>{const {lens:l,fov}=reef.stats();return Math.hypot(l[0]-l[3],l[1]-l[4],l[2]-l[5])*Math.tan(fov*Math.PI/360)}")
 f=span()
 take('zoom',"cvs.dispatchEvent(new WheelEvent('wheel',{deltaY:-126}))")
 assert span()<f*.96
 loc=E('reef.stats().lens.slice(3)')
 if not mobile:
  p.mouse.move(630,321);p.mouse.down(button='right');p.mouse.move(690,360);p.mouse.up(button='right')
 else:
  E("""()=>{for(let [kind,id,x] of [['down',1,100],['down',2,200],['move',1,120],['move',2,220],['up',1,120],['up',2,220]])cvs.dispatchEvent(new PointerEvent('pointer'+kind,{pointerId:id,clientX:x,clientY:400,pointerType:'touch'}))}""")
 take('pan',"document.querySelector('[data-demo=display]').click()")
 assert E('reef.stats().lens.slice(3)')!=loc
 assert E('reef.stats().oled')==int(not mobile)
 E("document.querySelector('[data-demo=zen]').click()")
 assert E('hidden')
 E("screenTap(24,24);document.querySelector('[data-demo=exit]').click()")
 assert E('!hidden&&onTitle&&document.querySelector("#studio").hidden')
 take('farm',"action('mode-2')")
 assert E("reef.mode===1&&pool().all.length===8")
 E("action('time');document.querySelector('[data-act=rate-30]').click()")
 assert E("game.speed===30")
 assert not errors,errors
 print('PASS')
 b.close()
