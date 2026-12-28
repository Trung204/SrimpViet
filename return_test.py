"""Regression tests for feeding, offline credit and the farm diary."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-webgl'])
 p=b.new_page(is_mobile=True,has_touch=True,viewport={'width':393,'height':852},service_workers='block')
 p.set_default_timeout(110000)
 p.add_init_script("const nativeFrame=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:nativeFrame(f)")
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('GAME_URL','http://localhost:3000/farm/'),wait_until='domcontentloaded')
 p.wait_for_function("typeof loaded!=='undefined' && loaded")
 E=p.evaluate
 E("action('mode-2');game.challenge=false;game.volume=false;game.ambience=false;ambient();game.off=1;game.paused=false")
 values=E("""()=>{
   let [a,b,c]=pools;
   for (const q of [a,b,c])q.all[0].full=50;
   a.auto=true;b.auto=true;
   const who=a.all[0],fresh=b.all[0],plain=c.all[0];
   b.auto=false;progress(3*DAY,true);
   const offline=who.full;
   a.auto=false;b.auto=true;fresh.full=50;
   for(let i=0;i<4320;i++)progress(1);
   return [offline,fresh.full,plain.full]
 }""")
 print('Auto feeder, three days in one update vs minute ticks and no feeder',values,flush=True)
 E("""()=>{
  game.paused=false;game.off=1;pool().auto=false;
  for(const a of pool().all)a.full=50;
  foodAt(780,40);catchUp(Date.now()-90000)
 }""")
 credit=E("[pool().food.length,Math.max(...pool().all.map(o=>o.full)),!!game.ever.eat]")
 print('Pellets left, fullness, feeding credit',credit,flush=True)
 assert not errors,errors
 assert abs(values[0]-values[1])<.02 and values[0]>values[2]+20,values
 assert credit[0]==0 and credit[1]>75 and credit[2],credit
 E("""()=>{
   game.paused=true;const o=pool().all[0];o.eggs=true;o.hatch=game.minutes+2880;
   let before=game.minutes;catchUp(Date.now()-1800000);
   if(game.minutes!==before)throw Error('paused farm advanced');
   game.paused=false;game.off=0;catchUp(Date.now()-1800000);
   if(game.minutes!==before)throw Error('offline disabled');
   game.off=5;catchUp(Date.now()-600000);
   if(pool().all.length!==14)throw Error('expected two litters');
   save();action('diary')
 }""")
 open_report=p.locator('[data-act=report]')
 assert open_report.count()==1,'The diary needs a route to the last absence summary'
 open_report.click()
 babies=p.locator('[data-act=newborn-0]')
 assert babies.is_visible()
 babies.click()
 assert E("view===0&&selected().gen===1&&selected().age<1")
 E("save()")
 p.reload(wait_until='domcontentloaded')
 p.wait_for_function("typeof loaded!=='undefined' && loaded")
 assert E("pool().all.length===14")
 E("action('diary')")
 assert open_report.count()==1
 open_report.click()
 assert p.locator('[data-act=newborn-0]').is_visible()
 assert not errors,errors
 b.close()
 print('OK auto-feeding, credit, paused, 5x, hatch, diary and reopen')

