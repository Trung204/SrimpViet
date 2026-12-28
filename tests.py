"""Gameplay regression checks for a local HTTP build. Run python3 tests.py."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
    wk=os.getenv('WK')
    client=pw.webkit.launch(executable_path=wk) if wk else pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']+(['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] if not os.getenv('LIGHT') else ['--disable-webgl']))
    p=client.new_page(viewport={'width':393,'height':852},has_touch=True,is_mobile=True)
    errors=[]
    p.add_init_script("const origRAF=window.requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?1:origRAF(f)")
    p.on('pageerror',lambda e:(errors.append(str(e)),print(str(e)[:200],flush=True)))
    p.on('console',lambda e:print('console',e.text[:180]) if e.type=='error' else None)
    single=os.getenv('SINGLE')
    if single:p.goto(Path(single).absolute().as_uri(),timeout=110000)
    else:p.goto(os.getenv('GAME_URL','http://localhost:3000/farm/'),timeout=100000)
    E=p.evaluate
    def wait():
        p.wait_for_function('typeof loaded!=="undefined" && loaded',timeout=130000)
    def press(*args):
        print('Inputs',args[0],args[-1],flush=True)
        for a in args:
            assert E("""a=>{
             const b=[...document.querySelectorAll('[data-act="'+a+'"]')].find(b=>!b.disabled&&b.offsetWidth&&b.offsetHeight&&!b.closest('[inert]'));
             if(b){b.click();return true}return false
             }""",a), (a,E('[modal,game.mode,view,currentID,game.build]'))
    wait()
    assert E('onTitle')
    assert E('!!reef')== (not bool(os.getenv('LIGHT')))
    print('Initialised',E('reef?.stats()'),flush=True)
    press('mode-1','plan-1','step-0','step-1','step-2','step-3','step-4')
    assert E('view===1&&game.coins===370000&&room&&pool().all.length===8')
    press('in','feed')
    E("for(let i=0;i<550;i++)advance(.04);draw()")
    assert E('game.ever.eat')
    press('pets','pet-1','hatch-1')
    assert E('pool().all.length===11')
    press('pets','pet-2','family-2','mate-1','protect-1','close','time','rate-60','pause')
    assert E("game.paused&&pool().all[0].eggs&&pool().all[0].lock")
    press('pause','time','rate-1','care','diet','food-2','care','lamps','lamp-2','settings','home','mode-2')
    assert E('game.mode===2&&game.coins===2500000&&pools.every(q=>q.all.length)')
    press('shop','gear','gearbuy-1','gearbuy-3','close','shop','buy-2')
    assert E("selected().breed===2&&pool().filter===2&&pool().auto&&game.coins===2500000")
    press('wide','pets','pet-3','transfer-3')
    assert E('!pool().all.some(o=>o.id===3)&&pools[2].all.some(o=>o.id===3)')
    press('tanks','tank-3','care','tests','care','close','camera')
    p.wait_for_function("document.getElementById('picture').naturalWidth>0",timeout=120000)
    press('close','diary','tab-1','reward-pic','tab-2','close','settings','home')
    if single:
        press('mode-2')
    else:
        press('mode-1')
        assert E("view===1&&game.mode===1&&game.coins===370000&&pool().all[0].lock")
        E("progress(20*DAY);save()")
        assert E('pool().all.length===14&&!pool().all[0].eggs&&pool().all[11].father')
        p.reload(timeout=110000);wait()
        assert E("!onTitle&&game.mode===1&&view===1&&pool().all.length===14")
        press('settings','home','mode-2')
    press('shop','league','win-0','close')
    assert E('game.medals[0]===0')
    if not single:
        E("game.paused=false;game.off=1;save()")
        p.add_init_script("if(!sessionStorage.replayed){const key=localStorage['srimpviet.last'];let prev=JSON.parse(localStorage[key]);prev.at-=172801000;localStorage[key]=JSON.stringify(prev);sessionStorage.replayed=1}")
        p.reload(timeout=110000);wait()
        assert E('game.sumBorn>=3')
        n=E("game.sumBorn")
        p.reload(timeout=110000);wait()
        assert E('game.sumBorn')==n
    E("""() => {
      if(modal)closePanel();
      game.paused=false;game.minutes=Math.ceil(game.minutes/DAY)*DAY;
      choose(0);follow(pool().all[0]);
      pool().all[0].eggs=true;pool().all[0].hatch=game.minutes+DAY;
      const before=game.coins;photoAward();const after=game.coins;
      photoAward();if(game.coins!==after||after-before!==120000)throw Error('duplicate photo');
      recordGoal('test');recordGoal('clean');recordGoal('eat');
      journeyAction('daily');journeyAction('daily');
      if(game.coins!==after+65000)throw Error('daily');
      recordGoal('eat');journeyAction('claim',0);journeyAction('claim',0);
      if(journey().step!==1||journey().tokens!==1)throw Error('chapter '+JSON.stringify(journey()));
      journeyAction('0',0);journeyAction('0',0);
      if(!skilled(0)||journey().tokens!==0)throw Error('perk');
      closePanel();save();
      if(reef){
        reef.snap(); draw(.05);if(reef.stats().count!==pool().all.length||reef.stats().overflow)throw Error('geometry')
      }
    }""")
    assert not errors,errors
    print('OK', 'WebKit' if wk else 'Chromium','standalone' if single else 'web',E('[game.mode,view,pool().all.length,game.sumBorn,frame]'))
    client.close()
