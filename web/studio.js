'use strict';
// Exhibition only. The two subjects never enter the farm, its saves or its economy.
let studio=null;
function displayMode(next){
 const d=document.body.dataset;
 if(!next){
   try{next=localStorage.getItem('sv.screen')}catch{}
   if(!next)next=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches?'oled':'ips';
 }
 d.display=next==='oled'?'oled':'ips';
 try{localStorage.setItem('sv.screen',d.display)}catch{}
 const b=document.querySelector('[data-demo=display]');
 if(b)b.textContent=d.display.toUpperCase();
 refreshScene=true;
}
function flipDisplay(){displayMode(document.body.dataset.display==='oled'?'ips':'oled')}
function exhibit(){
 if(!reef)return;
 const animal=(breed,x)=>({id:950+breed,breed,seedtex:1,rank:97,route:0,x,yaw:.03,size:1.19,walk:0,stride:0,state:'graze'});
 studio={idx:0,all:[animal(0,702),animal(1,970)],dirt:3,filter:0,food:[],husks:[],t:0,watch:0};
 document.body.classList.add('exhibit');
 $('home').hidden=true;
 const ui=$('studio');
 ui.hidden=false;
 ui.innerHTML='<div class="demoBrand">'+logo+'<span>Srimp<b>Viet</b></span></div>'+
 '<div class="demoTools glass"><button data-demo="display" title="Chuyển IPS / OLED">'+document.body.dataset.display.toUpperCase()+'</button><button data-demo="zen" aria-label="Ẩn giao diện">'+ico("eye")+'</button><button data-demo="exit">Vào trại '+ico("arrow")+'</button></div>'+
 '<div class="demoFoot"><div class="glass demoGroup">'+[['tank','tank','Toàn hồ'],['bee','shrimp','Red Bee'],['sula','shrimp','Sulawesi'],['surface','waves','Mặt nước']].map(([a,i,l])=>'<button data-demo="'+a+'">'+ico(i)+l+'</button>').join('')+'</div>'+
 '<div class="demoHint">'+(navigator.maxTouchPoints?'Kéo để xoay · Dùng hai ngón để trượt và thu phóng':'Kéo trái để xoay · Kéo phải để trượt · Lăn chuột để thu phóng')+'</div></div>';
 ui.onclick=e=>{const b=e.target.closest('[data-demo]');if(b)demoAction(b.dataset.demo)};
 demoAction('tank',true);draw(0);
}
function demoAction(k,snap=false){
 if(!studio)return;
 if(k==='display')return flipDisplay();
 if(k==='zen')return toggleUI();
 if(k==='exit'){
   studio=null;document.body.classList.remove('exhibit');$('studio').hidden=true;
   if(hidden)toggleUI();
   if(location.hash==='#ngam')try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
   if(onTitle)titleScreen();else {resetLens(true);if(!pools.some(hasTank))workshop()}
   return
 }
 studio.watch=k==='sula'?1:0;
 const m=k==='tank'?1:k==='surface'?2:3;
 for(const b of document.querySelectorAll('.demoGroup button'))b.setAttribute('aria-pressed',b.dataset.demo===k?'true':'false');
 reef.select(m,studio.watch,snap);camMotion=[0,0];refreshScene=true;
}
function drawDemo(dt){
 const a=studio;a.t+=dt;
 for(let i=0;i<2;i++){
   const o=a.all[i],t=a.t+2.38*i;
   // Short grazing excursions, with the stance cycle tied to displacement.
   const old=o.x,phase=.43*t+.64*sin(.65*t);
   o.x=(i?970:702)+20*sin(phase);
   const dx=(o.x-old)*.0285;
   o.stride-=dx*13.9;o.walk=dt?min(1,abs(dx)/dt*3):0;
   o.yaw=.18*sin(t*.74)+.074*cos(t*1.97);
   o.groom=max(0,sin(t*.76)-.89)*8.8;
   o.snap=max(0,1-abs((t%17)-12)*4);
   if(o.snap)o.x+=o.snap*9;
 }
 reef.render(a,{...game,daylight:true,lamp:0,paused:false},a.watch,dt);
}
