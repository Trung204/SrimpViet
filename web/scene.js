'use strict';
// The farm owns the animals. The renderer reads their current state, including flights and hunger.
let reef=null, offlineReady=false, lastRender=0, camMotion=[0,0], refreshScene=true;
const lensNames=['Cận cảnh','Mặt trước','Mặt nước','Theo tép','Kệ 3D'];
const surface=$('reef');
const cameraIcon=['focus','tank','waves','shrimp','eye'];
function effect(index){
 if(!game.volume)return;
 const sample=window.reefSounds?.[index];if(!sample)return;
 sample.currentTime=0;sample.volume=.68;sample.play().catch(()=>{});
}
function renderFallback(){
 if(studio){demoAction('exit')}reef=null;surface.hidden=true;cvs.style.opacity='1';$('angles').hidden=true;
 sizeScene();drawFlat()
}
async function prepareScene(){
 try{
  if(!window.openReef||!surface.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'}))return renderFallback();
  window.poolsRef=pools;
  reef=await window.openReef(surface,pools[0].photo);
  cvs.style.opacity='0';$('angles').hidden=false;
  surface.addEventListener('webglcontextlost',e=>{e.preventDefault();save();renderFallback();notify('Đã chuyển về chế độ nhẹ. Tải lại để bật 3D.',5400)});
  resetLens(true);draw();
 }catch(error){console.warn('WebGL',error);renderFallback()}
}
function displayPool(){
 window.draftIndex=game.draft?game.draft.index:-1;
 return modal==='workshop'&&game.build?pools[game.build.i]:pool();
}
function renderLens(dt){
 if(!reef)return;
 const q=displayPool(),hero=onTitle&&q.all.length>0;
 const selectedIndex=!hero&&q===pool()&&pick>=0?q.all.indexOf(selected()):0;
 if(!fingers.size&&abs(camMotion[0])+abs(camMotion[1])>.004){
   const fall=exp(-dt*10.5),travel=(1-fall)/10.5;
   reef.orbit(camMotion[0]*travel,camMotion[1]*travel,1);camMotion[0]*=fall;camMotion[1]*=fall;
 }
 if(studio)return drawDemo(dt);
 if(q.all.some(o=>o.isolated)){const all=q.all.filter(o=>!o.isolated);return reef.render({...q,all},game,max(0,all.indexOf(q.all[selectedIndex])),dt,hero)}
 reef.render(q,game,selectedIndex,dt,hero);
}
function draw(dt=0){
 if(reef)renderLens(dt);else if(game.draft)planFlat(game.draft);else drawFlat();
 refreshScene=false;
}
function resetLens(snap=false){
 if(!reef)return;
 camMotion=[0,0];
 reef.setRackMode?.(false);
 reef.front();
 pick=-1;mag=1;room=true;
 document.body.classList.add('room');
 refreshScene=true;updateLensLabel();
}
function updateLensLabel(){
 if(!reef)return;
 const label=reef.rackMode?'Phòng kệ 3D':lensNames[reef.mode]||'Mặt trước';
 $('angles').querySelector('span').textContent=label;
 $('angles').querySelector('i').innerHTML=ico(cameraIcon[reef.mode]||'tank');
 $('angles').title='Góc nhìn · '+label;
}
function changeLens(k,id=pick,immediate=false){
 if(!reef)return;
 if(k===4){
   reef.setRackMode(true);
   pick=-1;mag=1;room=true;camMotion=[0,0];
   updateLensLabel();refresh();refreshScene=true;return;
 }
 reef.setRackMode?.(false);
 const q=pool();
 const o=q.all.find(b=>b.id===id)||q.all[0];
 if(k===1){
   reef.front();pick=-1;mag=1;room=true;
   document.body.classList.add('room');
   camMotion=[0,0];updateLensLabel();refresh();refreshScene=true;return;
 }
 if(!o&&(k===0||k===3)){
   reef.front();pick=-1;mag=1;room=true;refresh();return;
 }
 room=k===1;document.body.classList.toggle('room',room);
 pick=(k===0||k===3)?o.id:-1;mag=pick>=0?2.6:1;
 if(pick>=0)mark('follow');
 const index=Math.max(0,q.all.indexOf(o));
 reef.select(k,index,immediate);camMotion=[0,0];
 cam.tx=cam.x=pick>=0?o.x:W/2;
 if(k===2)effect(0);
 updateLensLabel();refresh();refreshScene=true;
}
function lensMenu(){
 show('views','Góc nhìn 3D',[
   link('view-1','tank','Về mặt trước (Khóa góc)','Nhìn thẳng hồ kính, chiếm ~70% khung hình',ico(!reef.rackMode&&reef.mode===1?'check':'right')),
   link('view-4','eye','Phòng kệ sắt 3D','Kéo thả sắp xếp 4 hồ, chạm để zoom vào chăm',ico(reef.rackMode?'check':'right')),
   link('view-0','focus','Theo dõi tép','Chạm một con tép để theo dõi cận cảnh',ico(!reef.rackMode&&reef.mode===0?'check':'right')),
   link('view-2','waves','Mặt nước','Nhìn từ trên xuống, chạm để tạo gợn sóng',ico(!reef.rackMode&&reef.mode===2?'check':'right'))
 ].join('')+'<p>Camera CHỈ di chuyển khi bạn chủ động kéo/zoom hoặc bấm Theo tép / Về mặt trước. PC: kéo trái xoay, kéo phải pan, cuộn zoom. Mobile: 1 ngón xoay, 2 ngón zoom/pan.</p>',pool().name)
}
function cameraZoom(ratio){
 if(!reef)return;
 const scale=reef.zoomBy(ratio);
 refreshScene=true;
 if(studio)return;
 mag=limit((reef.mode===0||reef.mode===3?3:1)/scale,1,5);
 refresh();
}
function screenTap(x,y){
 if(game.draft)return;if(hidden)return toggleUI();
 if(reef?.rackMode){
   const hit=reef.hit(x,y);
   if(hit.rackSlot>=0){
     const r=rack(),id=r.slots[hit.rackSlot],q=pools[id];
     if(hit.rackSlot>=r.capacity)return notify('Ô kệ này chưa mở. Mua thêm tầng kệ trong Quản lý hồ.');
     if(hasTank(q)){reef.setRackMode(false);choose(id);reef.front();updateLensLabel();notify('Đang chăm '+q.name)}
     else workshop();
   }
   return;
 }
 const hit=reef.hit(x,y);
 if(studio){
   if(reef.mode===2){reef.ripple(hit.u,hit.v);effect(0)}
   else if(hit.id>0)demoAction(hit.id===951?'sula':'bee');
   else if(reef.mode!==1)demoAction('tank');
   else reef.ripple(hit.u,hit.v);
   return
 }
 if(placeLeaf)return foodAt(hit.x,280);
 if(reef.mode===2){reef.ripple(hit.u,hit.v);effect(0);return}
 let o=pool().all.find(a=>a.id===hit.id);
 if(o){if(o.id===pick)detail(o.id);else follow(o);return}
 // Do NOT reset/zoom camera on empty background tap! Only drop food if user is grazing front view.
 if(!selected())foodAt(hit.x,180);
}
const fingers=new Map();
function pinch(){const [a,b]=fingers.values();return hypot(a.x-b.x,a.y-b.y)}
let gesture=null,rackDragging=false;
function setupControls(){
 cvs.oncontextmenu=e=>e.preventDefault();
 const fallback=[cvs.onpointerdown,cvs.onpointermove,cvs.onpointerup,cvs.onpointercancel];
 cvs.onpointerdown=e=>{
   // Ignore any event that bubbled from UI overlays.
   if(e.target!==cvs)return;
   if(game.draft&&handleBench(e))return;
   if(!reef)return fallback[0](e);
   if(cvs.hasPointerCapture(e.pointerId)||e.isTrusted)cvs.setPointerCapture(e.pointerId);
   camMotion=[0,0];
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(reef.rackMode&&fingers.size===1&&e.button!==2){
     const picked=reef.rackPick(e.clientX,e.clientY);
     rackDragging=picked>=0;
   }
   gesture={pan:e.button===2,x:e.clientX,y:e.clientY,t:e.timeStamp,moved:fingers.size>1,d:fingers.size===2?pinch():0}
 };
 cvs.onpointermove=e=>{
   if(dragBench)return moveBench(e);
   if(!reef)return fallback[1](e);
   const a=fingers.get(e.pointerId);if(!a||!gesture)return;
   const x=e.clientX,y=e.clientY;
   fingers.set(e.pointerId,{x,y});
   if(fingers.size>1){
     if(fingers.size!==2)return;
     rackDragging=false;
     reef.pan((x-a.x)/2,(y-a.y)/2);const d=pinch();if(d>3&&gesture.d>3)cameraZoom(gesture.d/d);gesture.d=d;gesture.moved=true;camMotion=[0,0];return
   }
   if(hypot(x-gesture.x,y-gesture.y)>6)gesture.moved=true;
   if(!gesture.moved)return;
   if(reef.rackMode&&rackDragging){reef.rackMove(x,y);return}
   if(gesture.pan){reef.pan(x-a.x,y-a.y);return}
   const speed=3.2/max(360,min(innerWidth,innerHeight));
   const dx=(a.x-x)*speed,dy=(y-a.y)*speed;
   reef.orbit(dx,dy,1);
   const dt=max(.01,(e.timeStamp-gesture.t)/1000);
   camMotion[0]=limit(.55*camMotion[0]+.45*dx/dt,-2.4,2.4);camMotion[1]=limit(.55*camMotion[1]+.45*dy/dt,-2.2,2.2);
   gesture.t=e.timeStamp
 };
 cvs.onpointerup=e=>{
   if(dragBench)return endBench();
   if(!reef)return fallback[2](e);
   if(reef.rackMode&&rackDragging){
     const swap=reef.rackDrop();rackDragging=false;
     if(swap){
       const r=rack();
       [r.slots[swap.from],r.slots[swap.to]]=[r.slots[swap.to],r.slots[swap.from]];
       save();notify('Đã đổi vị trí hồ trên kệ 3D');
       return;
     }
   }
   if(gesture&&!gesture.pan&&fingers.size===1&&!gesture.moved)screenTap(e.clientX,e.clientY);
   if(!gesture||e.timeStamp-gesture.t>65)camMotion=[0,0];
   fingers.delete(e.pointerId);if(!fingers.size)gesture=null;else if(fingers.size===2)gesture.d=pinch()
 };
 cvs.onpointercancel=e=>{
   if(dragBench)return endBench();
   if(!reef)return fallback[3](e);
   rackDragging=false;reef.rackDrop?.();
   fingers.clear();gesture=null;camMotion=[0,0]
 };
 // Stop UI button clicks/touches from ever reaching the canvas.
 for(const id of ['hud','bench','toolBar','modal']){
   const el=$(id);if(!el)continue;
   el.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,input,select,#panel,#shelf,#toolBar'))e.stopPropagation()});
   el.addEventListener('wheel',e=>{if(e.target.closest('#panel,#shelf,#content'))e.stopPropagation()},{passive:true});
 }
}
setupControls();
function takeShot(){
 if(!reef)return cvs.toDataURL('image/jpeg',.96);
 draw(0);return surface.toDataURL('image/jpeg',.96)
}
async function installWeb(){
 if(!('serviceWorker' in navigator)||!isSecureContext||!location.protocol.startsWith('http')||window.SrimpNative)return;
 try{
  const r=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  if(!r)return;
  let active=r.installing||r.waiting||r.active;
  function status(){
   if(active?.state!=='activated')return;
   offlineReady=true;
   if($('saved'))$('saved').textContent='Đã lưu để chơi ngoại tuyến';
   if((navigator.standalone||matchMedia('(display-mode: standalone)').matches)&&!sessionStorage.getItem('sv30')){
    sessionStorage.setItem('sv30','1');notify('Đã lưu để chơi ngoại tuyến');
   }
  }
  active?.addEventListener('statechange',status);status()
 }catch(e){console.warn('Offline cache',e)}
}
