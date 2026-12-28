import os,shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-webgl'])
 p=b.new_page(viewport={'width':360,'height':780},service_workers='block')
 p.set_default_timeout(100000)
 p.add_init_script("let raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?1:raf(f)")
 p.goto(os.getenv('GAME_URL','http://localhost:3000/farm/'))
 ready='typeof loaded!=="undefined"&&loaded'
 p.wait_for_function(ready)
 E=p.evaluate
 E("action('mode-2');action('care');action('tests')")
 assert E("!pool().logs.length&&document.querySelector('#tds').textContent==='—'")
 E("action('probe');action('dip');action('record')")
 before=E('pool().logs[0]')
 E("pool().dirt=67;progress(1440);readouts()")
 assert E("pool().logs.length===1&&$('tds').textContent") == before['values'][2]
 E("action('tube-0');action('sample');action('shake');action('record')")
 assert E('pool().logs.length===1')
 E("for(let k=0;k<sample.required;k++)action('drop');action('shake');action('compare-'+((sample.match+1)%4))")
 assert E("pool().logs.length===1&&!!sample")
 E("action('compare-'+sample.match);save()")
 assert E('pool().logs.length===2')
 p.reload();p.wait_for_function(ready)
 assert E("pool().logs.length===2&&$('tds').textContent") == before['values'][2]
 E("choose(1);action('tests')")
 assert E("!pool().logs.length&&$('content').innerText.includes('7,5')&&$('content').innerText.includes('220')")
 print('PASS measurements, exact dose, colour check, 1-day skip, restart, lake isolation')
 b.close()
