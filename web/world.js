'use strict';
let room=false,placeLeaf=false;
const leafPhoto=new Image();leafPhoto.src='art/leaf.png';
const roomPhoto=new Image();roomPhoto.src='art/room.jpg';
const cvs=$('world'),ctx=cvs.getContext('2d',{alpha:false});
const mote=Array.from({length:154},()=>[rand(0,W),rand(0,H),rand(.25,1.9),rand(-.55,.52),rand(0,10)]);
const bubbles=Array.from({length:58},()=>[rand(0,1),rand(0,9),rand(1.3,5.6),rand(0,1)]);
const cam={x:W/2,y:H/2,z:1,tx:W/2,ty:H/2,scale:1,w:W,h:H,sx:1,sy:1,base:1,baseY:1,bottom:1};
function sizeScene(){
 if(reef)reef.resize(game.quality);refreshScene=true;
 const w=cvs.clientWidth,h=cvs.clientHeight;
 if(!w||!h)return;cam.width=w;cam.height=h;
 const px=reef?min(1,640/w):min(game.quality?2:1,devicePixelRatio||1,(game.quality?2240:1344)/w,(game.quality?1860:1170)/h);
 cvs.width=Math.round(w*px);cvs.height=Math.round(h*px);
 cam.pad=min(h*.23,max(innerWidth<521?82:32,h*.062,$('dock').offsetHeight*.65))*px;
 cam.base=max((cvs.height-cam.pad)/H*(w<h?.9:1),cvs.width/W);
 cam.baseY=(cvs.height-cam.pad)/H;
 camera(3)
}
function camera(dt){
 if(room){
  // Fit the aquarium inside the view while preserving its glass rim and table.
  const width=cvs.width,height=cvs.height;
  cam.rx=min(width/1260,max(width/W,height/H));
  cam.ry=min(height/835,max(cam.rx*.84,height/H));
  cam.left=(width-W*cam.rx)/2;cam.top=(height-H*cam.ry)/2;
  cam.sx=cam.rx*1224/W;cam.sy=cam.ry*519/H;cam.scale=sqrt(cam.sx*cam.sy);
  cam.x=(W/2-224)*cam.rx/cam.sx;cam.y=(H/2-194)*cam.ry/cam.sy;
  cam.w=width/cam.sx;cam.h=height/cam.sy;
  return
 }
 let diff=dt>1?1:1-exp(-dt*6);
 let o=selected();
 if(o){
  cam.tx=o.x-o.size*15*cos(o.yaw);cam.ty=o.y-18+34/cam.z;
 }
 cam.z=lerp(cam.z,mag,diff);
 cam.sx=cam.base*cam.z;cam.sy=cam.baseY*cam.z;
 cam.scale=sqrt(cam.sx*cam.sy);
 cam.w=cvs.width/cam.sx;cam.h=cvs.height/cam.sy;
 cam.x=limit(lerp(cam.x,cam.tx,diff),cam.w/2,W-cam.w/2);
 cam.y=limit(lerp(cam.y,cam.ty,diff),cam.h/2,H-cam.h/2+cam.pad/cam.sy);
}
function shadow(ctx,o){
 let r=o.size,rx=max(15,abs(cos(o.yaw))*48)*r;
 let ry=9.2*r;
 ctx.save();ctx.translate(o.x,o.y+1);ctx.rotate(o.theta);ctx.scale(rx,ry);
 let g=ctx.createRadialGradient(0,0,0,0,0,1.2);
 g.addColorStop(0,'#000a06cb');g.addColorStop(.52,'#06130980');g.addColorStop(1,'#00130000');
 ctx.fillStyle=g;ctx.globalAlpha=pow(1-o.air,4)*.9;ctx.fillRect(-1.25,-1.25,2.5,2.5);ctx.restore()
}
function drawFlat(){
 let q=pool(),m=cam.scale;
 const {sx,sy}=cam;
 if(room){
  ctx.save();
  ctx.fillStyle='#100e0d';ctx.fillRect(0,0,cvs.width,cvs.height);
  ctx.setTransform(cam.rx,0,0,cam.ry,cam.left,cam.top);
  ctx.drawImage(roomPhoto,0,0,W,H);
  if(cam.top>0||cam.left>0){
   for(let vertical of [true,false]){
    if((vertical?cam.top:cam.left)<=0)continue;
    const edge=vertical?ctx.createLinearGradient(0,0,0,H):ctx.createLinearGradient(0,0,W,0);
    edge.addColorStop(0,'#100e0d');edge.addColorStop(.092,'#100e0d00');edge.addColorStop(.916,'#100e0d00');edge.addColorStop(1,'#100e0d');
    ctx.fillStyle=edge;ctx.fillRect(0,0,W,H)
   }
  }
  ctx.beginPath();ctx.rect(224,194,1224,519);ctx.clip()
 }
 ctx.setTransform(sx,0,0,sy,cvs.width/2-cam.x*sx,cvs.height/2-cam.y*sy);
 ctx.imageSmoothingEnabled=true;
 ctx.drawImage(q.photo,0,0,W,H);
 // Extend dark gravel below the control area on ultra-wide screens.
 if(!room&&cam.y+cam.h/2>H-.1){
  ctx.save();ctx.translate(0,2*H-1);ctx.scale(1,-1);ctx.drawImage(q.photo,0,0,W,H);ctx.restore();
  let g=ctx.createLinearGradient(0,H-32,0,H+135);g.addColorStop(0,'#00111000');g.addColorStop(.24,'#01171a8a');g.addColorStop(1,'#02171aff');
  ctx.fillStyle=g;ctx.fillRect(0,H-32,W,270)
 }
 ctx.save();
 if(game.quality)for(let i=0;i<5;i++){
  const x=109+294*i+sin(sim*.13+i)*59;
  let g=ctx.createLinearGradient(x-186,0,x+111,78);
  g.addColorStop(0,'#aaddff00');g.addColorStop(.45,'#abf5ff0c');g.addColorStop(.64,'#7ae3ff05');g.addColorStop(1,'#86d3ff00');
  ctx.fillStyle=g;ctx.globalAlpha=.4+.31*sin(sim*.54+i);
  ctx.fillRect(x-470,0,670,H)
 }
 ctx.restore();
 for(let f of q.food){
  if(f.kind===3){
   ctx.save();ctx.translate(f.x,f.y-7);
   ctx.rotate(f.ready?slope(q,0,f.x):.14*sin(f.age*2));
   if(f.ready){
    ctx.fillStyle='#05030081';ctx.beginPath();ctx.ellipse(0,5,112,14,0,0,TAU);ctx.fill()
   }
   ctx.globalAlpha=.95;ctx.drawImage(leafPhoto,-130,-28,260,55);ctx.restore();continue
  }
  let x=f.x+sin(f.age*4.6)*min(7,(f.end-f.y)*.13),y=f.y-4;
  ctx.save();ctx.translate(x,y);ctx.rotate(f.age*.8*(f.ready?0:1));ctx.scale(sqrt(f.mass),sqrt(f.mass));
  if(f.ready){ctx.fillStyle='#00130b9c';ctx.beginPath();ctx.ellipse(1,4,13,4,0,0,TAU);ctx.fill()}
  for(let i=0;i<27;i++){
   let a=cos(2.4*i)*sqrt(i)*1.49,b=sin(2.4*i)*sqrt(i);
   let fill=ctx.createRadialGradient(a-.2,b-1,0,a,b,2.65);fill.addColorStop(0,['#eab97d','#f5d985','#c68f5c','#d4ab64'][i%4]);fill.addColorStop(.58,['#965e2c','#4b872d','#b55029'][f.kind||0]);fill.addColorStop(1,'#4b3015');
   ctx.fillStyle=fill;ctx.beginPath();ctx.arc(a,b,2.1,0,TAU);ctx.fill()
  }
  ctx.restore()
 }
 for(const h of q.husks){
  const molt={...q.all[0],eggs:false,air:0,rest:1,meal:false,snap:0,stride:0,tex:textures.husk||(textures.husk=pigment(2,false,99)),card:false,yaw:h.dir===1?PI:0};
  ctx.save();ctx.translate(h.x,terrain(q,h.route,h.x));ctx.rotate(slope(q,h.route,h.x)+.07);ctx.scale(h.size*.84,h.size*.68);
  ctx.globalAlpha=.39;animal(ctx,molt,0,92);ctx.restore()
 }
 for(let o of q.all.filter(o=>!o.isolated).sort((a,b)=>a.y-b.y)){
  if(abs(o.x-cam.x)>cam.w/2+185||abs(o.y-cam.y)>cam.h/2+182)continue;
  if(o.air<.9)shadow(ctx,o);
  ctx.save();ctx.translate(o.x,o.y);
  ctx.scale(m/sx,m/sy);ctx.rotate(Math.atan(Math.tan(o.theta)*sy/sx));
  ctx.scale(o.size,o.size);
  animal(ctx,o,sim,112*o.size*m*(game.quality?1:.7));
  ctx.restore()
 }
 if(game.quality)for(const [a,b,r,c] of bubbles){
  let d=(a+sim*(.06+.005*r))%1,y=(1-d)*780;
  let x=(view===1?560:1272)+b*11+sin(sim*1.6+b*4+d*6)*9+d*(c-.45)*156;
  ctx.globalAlpha=.22+.26*c;
  ctx.strokeStyle='#d1fff6ab';ctx.lineWidth=.5;
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
  ctx.lineWidth=r*.36;ctx.strokeStyle='#edffff';ctx.beginPath();ctx.arc(x,y,r*.66,3.5,4.67);ctx.stroke()
 }
 ctx.globalAlpha=1;
 if(game.lamp){ctx.fillStyle=['','#051e51a3','#bb5a1129','#0477bc24','#98255333'][game.lamp];ctx.fillRect(0,0,W,H+200)}
 if(q.dirt>35){ctx.fillStyle='rgba(155,129,60,'+((q.dirt-35)/390)+')';ctx.fillRect(0,0,W,H)}
 for(let a of mote){
  let u=(a[0]+sin(sim*.36+a[4])*7+sim*(2+a[3])*a[2])%W,v=(a[1]+sim*(1.4+a[3]*6)+sin(a[4]+sim*.5)*2+H*5000)%H;
  ctx.globalAlpha=limit(.11+.052*sin(sim*.9+a[0])+.06*a[2],0,.29);
  ctx.beginPath();ctx.arc(u,v,a[2],0,TAU);ctx.fillStyle='#e2fff5';ctx.fill();
  if(a[2]>1.2){ctx.globalAlpha=.039;ctx.beginPath();ctx.arc(u,v,a[2]*2.14,0,TAU);ctx.fill()}
 }
 ctx.globalAlpha=1;
 if(room){
  const glass=ctx.createLinearGradient(0,0,0,H);
  glass.addColorStop(0,'#02141573');glass.addColorStop(.11,'#d4fdff09');glass.addColorStop(.75,'#84deff08');glass.addColorStop(1,'#04171991');
  ctx.fillStyle=glass;ctx.fillRect(0,0,W,H);
  ctx.setTransform(cam.rx,0,0,cam.ry,cam.left,cam.top);ctx.globalCompositeOperation='screen';
  ctx.drawImage(roomPhoto,224,194,105,433,224,194,105,433);
  ctx.drawImage(roomPhoto,224,194,1224,11,224,194,1224,11);
  ctx.globalAlpha=.48;
  ctx.drawImage(roomPhoto,1382,194,66,477,1382,194,66,477);
  ctx.restore()
 }
 ctx.setTransform(1,0,0,1,0,0)
}
function foodAt(x,y){
 const q=pool();
 if(placeLeaf){
  placeLeaf=false;clearTimeout(toastID);$('toast').classList.remove('on');
  x=limit(x,175,W-175);q.food=q.food.filter(f=>f.kind!==3);
  q.food.push({kind:3,x,y:min(y,terrain(q,0,x)-40),end:terrain(q,0,x),mass:1,ready:false,age:0,expires:game.minutes+DAY*3});
  if(reef){reef.drop(x);reef.center(x)}
  logEvent(q,'Đã đặt lá bàng. Tép sẽ tìm đến gặm trên lá.');sound(true);save();return
 }
 if(game.paused)return notify('Hãy bấm phát để tiếp tục cho ăn.');
 if(q.food.filter(f=>f.kind!==3).length>=3)return notify('Còn cám trong hồ. Chờ tép ăn hoặc hút cám thừa.');
 if(q.all.every(o=>o.full>=94))return notify('Cả đàn đã no. Hãy cho ăn sau.');
 x=limit(x,159,W-159);
 const end=terrain(q,0,x);
 const origin=x;
 for(const offset of [0,145,-145,290,-290,435,-435]){
   const point=limit(origin+offset,155,W-155);
   if(q.food.every(f=>abs(f.x-point)>=95)){x=point;break}
 }
 if(!reef&&(pick>=0||mag>1)){fit();cam.tx=x}
 if(reef){
    // Keep user's current camera angle untouched when feeding!
    reef.drop(x);effect(1);
 }
 q.food.push({kind:game.diet,x,y:min(y,end-20),end:terrain(q,0,x),age:0,ready:false,mass:1});
 q.dirt=min(95,q.dirt+1);mark('food');sound(true);save()
}
function roomView(enable){
 if(reef){return enable?changeLens(4):changeLens(1)}
 pick=-1;mag=1;room=enable;cam.tx=cam.x=W/2;cam.ty=cam.y=H/2;cam.z=1;
 document.body.classList.toggle('room',room);camera(3);refresh();draw()
}
function fit(){
 // Keep camera facing front glass cleanly — NEVER jump to the bottom!
 if(reef&&!onTitle){
   pick=-1;mag=1;
   if(reef.mode===0||reef.mode===3){reef.select(1,0,false)}
   refresh();refreshScene=true;return;
 }
 pick=-1;mag=1;cam.tx=W/2;cam.ty=H/2;refresh()
}
function choose(i){
 view=i;
 if(reef){reef.setRackMode?.(false);reef.front();pick=-1;mag=1;refreshScene=true;updateLensLabel();refresh();save();return}
 fit();cam.x=W/2;cam.y=H/2;cam.z=1;camera(2);draw();save()
}
function follow(o){
 if(reef)return changeLens(reef.mode===3?3:0,o.id);
 if(room)roomView(false);
 pick=o.id;mag=limit(4.1/max(1,cam.base/cam.baseY)*(cam.w*cam.z<600?.51:1),1.55,5);mark('follow');refresh()
}
function zoom(d){
 if(reef){
   cameraZoom(exp(-d*.69));return
 }
 if(room){if(d>0)roomView(false);return}
 if(d<0&&mag===1&&pick<0){roomView(true);return}
 mag=limit(Math.round((mag+d)*10)/10,1,5);
 if(mag===1)fit();else refresh()
}
function toggleUI(){
 hidden=!hidden;document.body.classList.toggle('quiet',hidden);
 if(hidden)$('toast').classList.remove('on')
}
function pos(e){return [cam.x+(e.clientX/cvs.clientWidth-.5)*cam.w,cam.y+(e.clientY/cvs.clientHeight-.5)*cam.h]}
let hand=null,points=new Map();
function distance(){const a=[...points.values()];return hypot(a[0].x-a[1].x,a[0].y-a[1].y)}
cvs.onpointerdown=e=>{
 cvs.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
 hand={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:points.size>1,z:cam.z,dist:points.size>1?max(1,distance()):1}
};
cvs.onpointermove=e=>{
 if(!hand||!points.has(e.pointerId))return;
 points.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(points.size>=2){if(room){if(distance()>hand.dist*1.1)roomView(false);return}mag=limit(hand.z*distance()/hand.dist,1,5);refresh();return}
 const dx=e.clientX-hand.x,dy=e.clientY-hand.y;
 if(hypot(dx,dy)>6)hand.moved=true;
 if(hand.moved&&!room){
  pick=-1;cam.tx=limit(hand.cx-dx*cam.w/cvs.clientWidth,cam.w/2,W-cam.w/2);cam.ty=limit(hand.cy-dy*cam.h/cvs.clientHeight,cam.h/2,H-cam.h/2+cam.pad/cam.sy);refresh()
 }
};
cvs.onpointerup=e=>{
 points.delete(e.pointerId);if(!hand)return;let moved=hand.moved;hand=null;
 if(moved)return;
 if(hidden)return toggleUI();
 let [x,y]=pos(e);
 if(room&&(x<0||y<0||x>W||y>H))return roomView(false);
 const dist=b=>hypot(b.x-x,(b.y-b.size*20-y)*1.38);
 let o=pool().all.filter(o=>!o.isolated).sort((a,b)=>dist(a)-dist(b))[0];
 if(!placeLeaf&&o&&dist(o)<max(o.size*59,25*cam.w/cvs.clientWidth)){
  if(pick===o.id)detail(o.id);else follow(o);return
 }
 if(pick>=0&&!placeLeaf)return fit();
 foodAt(x,y)
};
cvs.onpointercancel=e=>{points.delete(e.pointerId);hand=null};
cvs.addEventListener('wheel',e=>{e.preventDefault();if(!reef&&game.draft)return;if(reef)cameraZoom(exp(limit(e.deltaY*(e.deltaMode===1?.045:.00165),-.62,.62)));else zoom(e.deltaY<0?.35:-.35)},{passive:false});
const resizeAfterLoad=()=>{if(loaded)sizeScene()};
window.addEventListener('resize',resizeAfterLoad);
window.visualViewport?.addEventListener('resize',resizeAfterLoad);
