from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from functools import partial
import shutil,os
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
with sync_playwright() as w:
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(Path(__file__).parent/'web')))
 thread=Thread(target=server.serve_forever,daemon=True);thread.start()
 url='http://127.0.0.1:'+str(server.server_port)+'/'
 wk=os.getenv('WK')
 browser=w.webkit.launch(executable_path=wk) if wk else w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 ctx=browser.new_context(is_mobile=True,has_touch=True,viewport={'width':375,'height':667})
 ctx.set_default_timeout(160000)
 ctx.add_init_script("const original=window.requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?1:original(f)")
 errors=[]
 def enter():
  p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
  res=p.goto(url,wait_until='domcontentloaded')
  assert res.status==200
  p.wait_for_function("typeof loaded!=='undefined'&&loaded&&!!reef")
  print('3D',p.evaluate('reef.stats()'),flush=True)
  return p
 p=enter()
 p.wait_for_function('offlineReady && !!navigator.serviceWorker.controller')
 p.evaluate("action('mode-2');choose(3);game.paused=true;save()")
 count=p.evaluate('caches.keys().then(async a=>(await(await caches.open(a[0])).keys()).length)')
 print('Cached',count,flush=True)
 assert count>25
 p.close()
 server.shutdown();server.server_close()
 p=enter()
 assert p.evaluate("!onTitle&&game.paused&&view===3&&pool().all[0].breed===10")
 assert not errors,errors
 print("PASS offline restart after shutdown with saved Poso tank",flush=True)
 browser.close()
