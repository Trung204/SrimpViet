'use strict';
// Each path is the measured contact surface of a rock, branch, or foreground soil.
const pools=[
 {name:'Hồ Rêu',species:'Ong đỏ',file:'reu.jpg',temp:23,ph:6.2,tds:112,paths:[
 [[58,819],[195,782],[315,814],[447,840],[582,820],[732,849],[842,830],[1005,817],[1166,813],[1300,838],[1508,866],[1611,838]],
 [[298,715],[384,680],[536,651],[644,629],[712,653],[805,698],[881,814],[1096,783],[1203,747],[1326,679],[1430,635],[1578,603]],
 [[128,419],[247,398],[330,405],[386,385],[467,310],[541,301],[643,254],[750,219],[843,174],[937,144],[1028,114],[1106,106]],
 [[79,593],[153,554],[240,566],[314,588],[399,588],[472,573]],
 [[1092,800],[1204,759],[1308,706],[1428,676],[1531,636],[1628,641]],
 [[916,193],[963,232],[1040,292],[1112,316],[1172,297],[1247,286]],
 [[112,320],[264,242],[351,263],[453,282]]
 ],start:[[0,797,0,1.20],[2,947,0,1.19],[1,544,1,1.15],[4,1335,0,1.25],[3,234,1,1.12],[5,1055,1,1.02],[0,384,1,1.25],[2,389,1,.91]]},
 {name:'Hồ Matano',species:'Cardinal',file:'matano.jpg',temp:28,ph:8,tds:190,paths:[
 [[60,884],[260,858],[476,869],[640,852],[819,839],[1000,855],[1190,875],[1350,851],[1555,835],[1606,825]],
 [[351,807],[491,796],[710,757],[857,738],[990,747],[1133,772],[1285,799]],
 [[75,475],[141,444],[239,427],[390,441],[474,450],[563,478],[620,521]],
 [[1198,540],[1272,504],[1360,461],[1475,425],[1541,401],[1610,391]],
 [[1174,733],[1230,680],[1325,630],[1417,597],[1485,594],[1555,579]],
 [[90,288],[187,285],[320,321],[375,351]]
 ],start:[[0,792,0,1.18],[2,332,1,1.11],[3,1383,0,1.07],[4,1246,1,.93],[0,1011,1,1.2],[1,486,0,1.14]]},
 {name:'Hồ Suối',species:'Ong đỏ',file:'suoi.jpg',temp:22,ph:6.1,tds:116,paths:[
 [[66,862],[167,857],[280,842],[388,851],[556,868],[755,853],[885,863],[1095,843],[1257,838],[1470,818],[1616,839]],
 [[75,808],[217,792],[432,797],[605,805],[765,779],[924,772],[1070,756],[1302,729],[1417,753],[1620,719]],
 [[370,457],[432,441],[518,431],[582,389],[641,369],[728,348],[824,357],[921,385],[981,375],[1078,324],[1136,306],[1225,284],[1310,295],[1381,244],[1431,219],[1514,219],[1552,233]],
 [[238,698],[312,667],[354,670],[417,719],[472,751]],
 [[475,578],[500,576],[539,604],[599,671],[680,688],[721,706]]
 ],start:[[0,519,0,1.31],[2,849,1,1.14],[1,1321,1,1.05],[2,1244,0,.83],[1,765,1,1.1]]},
];
function terrain(q,r,x){
 let path=q.paths[r],i=1;
 while(i<path.length-1&&x>path[i][0])i++;
 let [x0,y0]=path[i-1],[x1,y1]=path[i];
 return lerp(y0,y1,limit((x-x0)/(x1-x0),0,1))
}
function slope(q,r,x){return Math.atan((terrain(q,r,x+35)-terrain(q,r,x-35))/70)}
function span(q,r){const p=q.paths[r];return [p[0][0]+14,p[p.length-1][0]-14]}
let SAVE='srimpviet.demo.1';
const DAY=1440,CAP=24,textures={},events=[];
const breeds=['Red Bee PRL','Cardinal mắt cam','Ong đen','Blue Bolt','Panda','Wine Red','Black King Kong','Harlequin','Yellow Ring','Red Line','Blue Leg Poso','Pink Boxer','Black Galaxy Fishbone Snowflake','Red Galaxy Fishbone Snowflake','Yellow Galaxy Fishbone Snowflake','Black Galaxy BOA','Black Devil','Red Galaxy Tiger','Black Fancy Tiger','Pinto Đầu Bông Đen','Lẩu Thái','Snow White','Sulawesi Tigri','Sulawesi Galaxy','Yellow Nose','Red Orchid','Yellow Cheek','White Orchid','Red Cherry','Blue Dream','Yellow Fire','Orange Sakura','Chocolate','Snowball','Black Rose','Green Jade','Red Rili','Blue Rili'];
const names=['Đốm','Mây','Gạo','Nắng','Tiêu','Sữa','Bơ','Cốm','Cam','Muối','Mơ','Mít','Đào','Lúa','Me','Bắp'];
const meter={eat:'Đang ăn cám',walk:'Bò tìm mồi',graze:'Gặm màng vi sinh',swim:'Đang bơi',face:'Đổi hướng',rest:'Nghỉ chân',approach:'Đến chỗ ăn',clean:'Chải râu'};
let view=0,sim=0,pick=-1,mag=1,hidden=false,last=0,frame=0,loaded=false,offlineText='',inStorage=true;
let game={minutes:8*60+15,speed:1,paused:false,coins:2500000,volume:true,quality:true,stage:0,seen:0,ever:{},gifts:{},nextID:1,sumBorn:0,daylight:true,hint:false};
const pool=()=>pools[view],selected=()=>pool().all.find(o=>o.id===pick);
const pad=n=>String(floor(n)).padStart(2,'0'),num=n=>String(n).replace('.',','),money=n=>n.toLocaleString('vi-VN')+' đ';
const dateAt=t=>'Ngày '+pad(floor(t/DAY)+1),timeAt=t=>pad(t%DAY/60)+':'+pad(t%60);
const priceFor=b=>[70000,120000,90000,140000,180000,160000,230000,180000,210000,250000,270000,350000][b]??(b>=28?25000:b>=22?145000:125000);
const waterOK=q=>q.dirt<35&&!q.issue;
const logEvent=(q,text,t=game.minutes)=>{
 events.unshift({tank:q?q.idx:-1,t,text});if(events.length>50)events.pop()
};
function mark(key){game.ever[key]=true;recordGoal(key)}
function createPet(q,r,x,dir,size,breed=q.idx%2?1:0,info={}){
 const n=q.all.length,card=isCard(breed),id=info.id||game.nextID++;
 const female=info.female??(n%2===0),seedtex=(info.seedtex||((id-1)%4+1));
 const texid=breed+'-'+seedtex;
 const o={id,route:r,x,y:terrain(q,r,x),theta:slope(q,r,x),size,dir:dir?1:-1,yaw:dir?PI-.12:-.1,seed:rand(0,30),tempo:rand(.74,1.25),
  v:0,walk:rand(0,PI),air:0,rest:0,stride:0,belly:female?1.1:.95,eggs:false,meal:false,snap:0,glow:r<2?.99:.93,card,tex:null,state:n%2?'walk':'graze',
  remaining:rand(1.8,5),nextSwim:sim+(n===5?2.4:rand(10,39)),flight:null,goal:null,twist:rand(-.23,.24),timer:0,
  age:60+n*3,full:rand(43,78),hp:98,female,breed,name:names[(id-1)%names.length],seedtex,hatch:0,molt:game.minutes+(2+n*2)*DAY,gen:0,mother:'',...info};
 o.tex=textures[texid]||null;
 o.lock=!!info.lock;o.father=info.father||'';o.mate=info.mate||null;
 o.gene=info.gene||[id%2,(id+floor(id/3))%2];o.rank=info.rank||55+(id*13+4)%36;
 if(!game.discovered.includes(o.breed))game.discovered.push(o.breed);
 q.all.push(o);return o
}
function initTank(q,i,saved){
 Object.assign(q,{farm:null,layout:null,family:i%2,issue:null,filter:0,heater:false,auto:false,treatment:0,nextEvent:DAY*(6+i),logs:[],idx:i,photo:q.photo||new Image(),all:[],food:[],husks:[],dirt:5,filtered:0,cleaned:-DAY});
 if(!q.photo.src)q.photo.src='art/'+q.file;
 if(saved){
  Object.assign(q,saved.tech||{},{filtered:saved.filtered,cleaned:saved.cleaned,dirt:saved.dirt,husks:saved.husks,food:saved.food||[]});
  for(const o of saved.all) createPet(q,o.route,o.x,o.dir>0,o.size,o.breed,o)
 }else if(i<2){
  q.start.forEach(p=>createPet(q,...p));
  if(innerWidth/innerHeight<.9&&i===1){q.all[3].x=842;q.all[3].route=1;q.all[3].y=terrain(q,1,842);q.all[3].theta=slope(q,1,842)}
  if(innerWidth/innerHeight<.9&&i===0){q.all[5].x=978;q.all[5].y=terrain(q,5,978);q.all[5].theta=slope(q,5,978)}
  q.all[0].eggs=true;q.all[0].hatch=game.minutes+DAY*(i?5:2)
 }
}
function save(){
 if(!loaded||!inStorage||!game.mode||onTitle)return;
 try{
  const data=pools.map(q=>({tech:{farm:q.farm,layout:q.layout,family:q.family,temp:q.temp,tds:q.tds,ph:q.ph,issue:q.issue,filter:q.filter,heater:q.heater,auto:q.auto,treatment:q.treatment,nextEvent:q.nextEvent,logs:q.logs},dirt:q.dirt,filtered:q.filtered,cleaned:q.cleaned,husks:q.husks,food:q.food,all:q.all.map(o=>{
   let {route,x,dir,size,breed,id,full,hp,female,age,molt,gen,mother,name,eggs,hatch,seedtex,lock,gene,rank,father,mate,sick,since,isolated,alleles,restUntil}=o;
   return {route,x:limit(x,...span(q,route)),dir,size,breed,id,full,hp,female,age,molt,gen,mother,name,eggs,hatch,seedtex,lock,gene,rank,father,mate,sick,since,isolated,alleles,restUntil}
  })}));
  if(localStorage.getItem(SAVE)&&(!game.backup||Date.now()-game.backup>60000)){localStorage.setItem(SAVE+'.previous',localStorage.getItem(SAVE));game.backup=Date.now()}
  localStorage.setItem('srimpviet.last',SAVE);localStorage.setItem(SAVE,JSON.stringify({v:1,at:Date.now(),game,view,events,pools:data}))
 }catch{inStorage=false;notify('Không lưu được trên thiết bị này.')}
}
function catchUp(at){
 for(let q of pools)for(let f of q.food)f.scan=0;
 const seconds=max(0,(Date.now()-at)/1e3);
 if(game.paused||game.off===0||seconds<.1)return;
 const before=game.sumBorn,firstID=game.nextID,from=game.minutes,requested=seconds*game.off;
 progress(min(requested,730*DAY),true);
 const elapsed=game.minutes-from;
 const born=game.sumBorn-before;
 if(seconds>=120||born>0){
  const rows=pools.filter(q=>q.all.length).map(q=>({
   index:q.idx,count:q.all.length,ok:waterOK(q),issue:q.issue?.k??-1,
   full:Math.round(q.all.reduce((n,o)=>n+o.full,0)/q.all.length),
   newborn:q.all.filter(o=>o.id>=firstID).map(o=>o.id)
  }));
  if(!rows.length)return;
  game.returnVisit={from,to:game.minutes,elapsed,born,rows};
  offlineText=(born?'Có '+born+' tép mới nở. ':'Đã qua '+num((elapsed/DAY).toFixed(1))+' ngày trong hồ. ')+(elapsed+.01<requested?'Đã dừng để bạn kiểm tra sức khỏe đàn. ':'')+'Xem Nhật ký → Khi bạn vắng.';
 }
}
// One simulated minute per real second, independent of the skeletal animation rate.
function progress(minutes,away=false){
  if(!Number.isFinite(minutes)||minutes<=0)return;
  while(minutes>0){
   const n=minutes>730*DAY?minutes-730*DAY:min(minutes,DAY-game.minutes%DAY);
   stepFarm(n,away||minutes>100);minutes-=n;
   if(away&&pools.some(q=>q.all.some(o=>o.sick)))break;
  }
}
function stepFarm(minutes,away){
 if(minutes<=0)return;
 const start=game.minutes;game.minutes+=minutes;if(game.draft)ageTank(game.draft,minutes/DAY);
 for(const q of pools){
  if(!q.all.length)continue;
  ecology(q,start,away);farmStep(q,start,away);
  const days=minutes/DAY;
  q.dirt=limit(q.dirt+days*(skilled(0)?.70:1)*(1.5+q.all.length*.24)*(q.filter===2?.39:q.filter===1?.67:1),0,95);
  if(q.food.length&&q.food.some(f=>f.kind===3&&f.expires<=game.minutes))q.food=q.food.filter(f=>f.kind!==3||f.expires>game.minutes);
  if((away||minutes>100)&&minutes>35&&q.food.length){
   for(const f of q.food){
    if(f.kind===3)continue;
    let target=q.all.slice().sort((a,b)=>a.full-b.full)[0];
    if(target.full<90){
     target.full=min(100,target.full+30*f.mass);
     creditMeal(q,target,f,false)
    }
    else q.dirt=min(95,q.dirt+2)
   }
   q.food=q.food.filter(f=>f.kind===3)
  }
  q.husks=q.husks.filter(h=>h.end>game.minutes);
  for(let o of q.all.slice()){
   o.full=limit(o.full+(o.full<(waterOK(q)?35:18)?days*3:-days*9),waterOK(q)?35:18,100);
   // Top up after consumption so long absences and minute ticks use the same feeding threshold.
   if(q.auto&&!careState(q).fault)o.full=max(62,o.full);
   o.hp=limit(o.hp+((waterOK(q)&&o.full>=35)?3:-2)*days,48,100);
   o.age+=days;
   o.size=lengthOf(o)/2;
   if(checkLife(q,o,start,away))continue;
   if(game.minutes>=o.molt){
    const when=o.molt+floor((game.minutes-o.molt)/(16*DAY))*16*DAY;
    if(game.minutes-when<DAY*2)q.husks.push({route:o.route,x:limit(o.x-o.dir*35,...span(q,o.route)),dir:o.dir,size:o.size,end:when+DAY*2});
    logEvent(q,o.name+' đã lột vỏ. Lớp vỏ cũ sẽ tan dần.',when);o.molt=when+16*DAY;mark('molt');
    if(!away&&q===pool()&&minutes<DAY)notify(o.name+' vừa lột vỏ')
   }
   if(o.eggs&&game.minutes>=o.hatch){
    const n=min(CAP-q.all.length,3);
    if(n>0){
     for(let j=0;j<n;j++){
      let birthRoute=(o.route+j)%q.paths.length;
      let x=limit(o.x+(-1)**j*(110+j*84),...span(q,birthRoute));
      const age=(game.minutes-o.hatch)/DAY;
      createPet(q,birthRoute,x,j%2,min(1.12,.45+.036*age),o.breed,{age,gen:max(o.gen,o.mate?.gen||0)+1,mother:o.name+' #'+o.id,full:72,...inherit(o,j)})
     }
     game.sumBorn+=n;mark('born');logEvent(q,o.name+' đã nở '+n+' tép con F'+(max(o.gen,o.mate?.gen||0)+1)+'.',o.hatch);
     if(!away&&q===pool())notify(o.name+' vừa có '+n+' tép con!')
    }else logEvent(q,'Hồ đã đầy. Cần thêm chỗ trước khi ghép đôi.',o.hatch);
    o.restUntil=game.minutes+3*DAY;o.eggs=false;o.hatch=0;o.mate=null
   }
  }
  // Natural autonomous mating & random spawning when water is healthy and tank has room.
  if(waterOK(q)&&q.all.length<CAP&&floor(game.minutes/DAY)!==floor(start/DAY)){
   const roll=randgen(floor(game.minutes/DAY)*991+q.idx*337+q.all.length*19);
   const readyF=q.all.filter(o=>o.female&&fertile(o));
   const readyM=q.all.filter(o=>!o.female&&fertile(o));
   if(readyF.length&&readyM.length&&roll()<.28){
    const mom=readyF[floor(roll()*readyF.length)];
    const sameFam=readyM.filter(m=>q.family!==1||m.breed===mom.breed);
    const dad=(sameFam.length?sameFam:readyM)[floor(roll()*(sameFam.length||readyM.length))];
    if(dad){
     mom.eggs=true;
     mom.hatch=game.minutes+DAY*(skilled(1)?14:18)+floor(roll()*4*DAY);
     mom.mate={gen:dad.gen,breed:dad.breed,alleles:genes(dad),name:dad.name,id:dad.id,rank:dad.rank,gene:dad.gene.slice()};
     mark('pair');
     logEvent(q,mom.name+' và '+dad.name+' tự bắt cặp ôm trứng! Dự kiến đẻ sau '+Math.ceil((mom.hatch-game.minutes)/DAY)+' ngày.');
     if(!away&&q===pool())notify(mom.name+' vừa tự ôm trứng!')
    }
   }
  }
 }
 if(game.build&&game.build.step===2&&game.minutes>=game.build.ready){game.build.step=3;logEvent(pools[game.build.i],'Hồ đã ổn định. Hãy thuần nước cho đàn đầu tiên.',game.build.ready)}
}
function mode(o,state,dt){o.state=state;o.remaining=dt;o.timer=0;o.meal=state==='eat'}
function liftOff(o,q,route,x,leap=false){
 const delta=x-o.x;
 o.dir=delta<0?-1:1;
 if(leap)o.dir*=-1;
 let dist=hypot(delta,terrain(q,route,x)-o.y);
 let y1=terrain(q,route,x);
 o.flight={x:o.x,y:o.y,x1:x,y1,route,duration:leap?.65:limit(dist/175+rand(.32,.88),1.54,5.6),height:leap?61:limit(dist*.37+rand(57,117),80,233),leap};
 mode(o,'face',leap?.001:limit(abs(cos(o.yaw)+o.dir)*.34+.14,.15,.9))
}
function disperse(o,q){
 if(o.air>.1)return;
 const [l,r]=span(q,o.route);
 const dest=limit(o.x-o.dir*111,l,r);
 if(abs(o.x-dest)>10){
  o.goal=null;o.spooked=sim+3;liftOff(o,q,o.route,dest,true)
 }
}
function excursion(o,q){
 if(q===pool()&&cam.w<830&&mag===1&&o.x>cam.x+cam.w*.25&&abs(o.x-cam.x)<680){
  const r=q.idx===0?1:0,x=limit(cam.x+rand(-.19,.14)*cam.w,...span(q,r));
  if(q.all.every(b=>b===o||hypot(b.x-x,b.y-terrain(q,r,x))>98)){liftOff(o,q,r,x);return}
 }
 let choices=[];
 for(let n=0;n<16;n++){
  const r=floor(rand(0,q.paths.length));
  if(r===o.route)continue;
  const [l,h]=span(q,r),x=rand(l,h),y=terrain(q,r,x);
  if(y<125||abs(o.x-x)>672||abs(o.x-x)<90||q.all.some(b=>hypot(b.x-x,b.y-y)<165))continue;
  choices.push([r,x]);
 }
 if(!choices.length){o.nextSwim=sim+3;return}
 const [r,x]=choices[0];liftOff(o,q,r,x)
}
function face(o,dt){
 const base=(o.dir===1?PI:0)+(o.goal?o.twist*.28:o.twist)+sin(sim*.91+o.seed)*.106;
 let diff=atan2(sin(base-o.yaw),cos(base-o.yaw));
 if(abs(diff)>2.68)diff=(o.dir===1?-1:1)*abs(diff)
 o.yaw+=limit(diff,-4.2*dt,4.2*dt);
 if(abs(o.yaw)>TAU)o.yaw-=Math.sign(o.yaw)*TAU
}
function creditMeal(q,o,f,live){
 if(f.tasted)return;
 f.tasted=true;mark('eat');
 logEvent(q,o.name+(f.kind===3?' đã tìm thấy lá bàng.':' đã tìm thấy cám.'));
 if(live&&q===pool())notify(o.name+(f.kind===3?' đang gặm lá':' đang ăn cám'))
}
function updateOne(o,q,dt){
 o.remaining-=dt;o.timer+=dt;
 let ease=1-exp(-dt*6);
 if(o.goal&&(!q.food.includes(o.goal)||o.goal.mass<=0)){o.goal=null;if(o.state==='eat'||o.state==='approach')mode(o,'graze',rand(.6,2))}
 if(o.state==='face'){
  face(o,dt);
  o.stride=.48;
  o.walk+=dt*16;
  if(o.remaining<=0)mode(o,'swim',o.flight.duration);
  return
 }
 if(o.state==='swim'){
  let f=o.flight,a=limit(o.timer/f.duration,0,1),t=f.leap?1-(1-a)**3:sm(a);
  let up=sin(PI*t),peak=min(f.height,max(40,min(f.y,f.y1)-72))*up*(1+.13*cos(PI*t)+.042*sin(3*PI*t));
  o.x=lerp(f.x,f.x1,t);o.y=lerp(f.y,f.y1,t)-peak;
  o.air=limit(up*5,0,1);o.snap=f.leap?sin(PI*a)*exp(-a*2.4)*1.83:.32*exp(-((a-.095)**2)*520);
  let ang=atan2((f.y1-f.y)-f.height*PI*(cos(PI*t)+.13*cos(2*PI*t)),abs(f.x1-f.x)+90);
  let angle=limit(ang*o.dir,-.88,.91);
  let ground=lerp(slope(q,o.route,f.x),slope(q,f.route,f.x1),sm(t));
  o.theta=lerp(ground,angle,min(1,sin(PI*a)*2.85));
  o.stride*=1-ease;o.rest*=1-ease;
  face(o,dt);
  if(a>=1){
   o.x=f.x1;o.y=f.y1;o.route=f.route;o.air=0;o.snap=0;o.flight=null;o.v=0;
   mode(o,'graze',rand(2,5));o.nextSwim=sim+rand(21,49)
  }
  return
 }
 if(o.goal){
  let d=o.goal.x-o.x;
  let dx=abs(d),dd=dx-38*o.size;
  if(dx>3)o.dir=d>0?1:-1;
  if(o.route!==0||dx>295){
   liftOff(o,q,0,limit(o.goal.x-o.dir*47*o.size,...span(q,0)));
   return
  }
  if(abs(dd)<6&&-o.dir*cos(o.yaw)>.84){
   if(o.state!=='eat')mode(o,'eat',100);
   o.goal.mass-=dt/(o.goal.kind===3?150:o.goal.kind===1?19:14);
   o.full=min(100,o.full+dt*(o.goal.kind===3?1.8:o.goal.kind===2?7:5));o.hp=min(100,o.hp+dt*(o.goal.kind===1?.63:.2));
   creditMeal(q,o,o.goal,true)
   if(o.full>=99.9){o.goal=null;o.dir*=-1;mode(o,'walk',2.6)}
  }else{
   if(o.state!=='approach')mode(o,'approach',20);
  }
 }else if(sim>=o.nextSwim&&!q.all.some(b=>b!==o&&b.flight)){
  excursion(o,q);if(o.flight)return
 }else if(o.remaining<=0){
  if(o.state==='walk'||o.state==='approach'){
   if(R()<.18)mode(o,'clean',rand(2.1,4.2));else if(R()<.26)mode(o,'rest',rand(1.2,3.4));else mode(o,'graze',rand(2.9,6.5))
  }else{
   mode(o,'walk',rand(2.1,6));
   if(R()<.31)o.dir*=-1;
   o.twist=rand(-.49,.49)
  }
 }
 const [l,r]=span(q,o.route);
 if(!Number.isFinite(o.x))o.x=(l+r)/2;
 if(!o.goal&&((o.x<l+1&&o.dir<0)||(o.x>r-1&&o.dir>0)))o.dir*=-1;
 face(o,dt);
 let v=o.state==='walk'?(14+sin(sim*2.81+o.seed)*4)*o.tempo:o.state==='graze'?.83+.87*sin(sim*2.4):0;
 if(o.state==='approach'&&o.goal){
  let d=abs(o.goal.x-o.x)-38*o.size;
  v=limit(d*3,-19,55)
 }
 let dist=Infinity;
 for(let b of q.all){
  if(b===o||b.flight||b.route!==o.route)continue;
  if((b.x-o.x)*o.dir>0)dist=min(dist,abs(b.x-o.x))
 }
 if(dist<110*o.size&&!o.goal&&v>0){
  v=0;
  if(o.state==='walk'){mode(o,'graze',rand(1,3.2));o.dir*=-1}
 }
 if(-o.dir*cos(o.yaw)<.73)v=0
 o.v=lerp(o.v,v*o.dir,ease);
 o.x=limit(o.x+o.v*dt,l,r);o.y=terrain(q,o.route,o.x);
 o.theta=lerp(o.theta,slope(q,o.route,o.x),ease);
 o.walk+=dt*(2+abs(o.v)*.37);
 o.stride=lerp(o.stride,limit(abs(o.v)/11,0,1),ease);
 o.groom=lerp(o.groom||0,o.state==="clean"?1:0,ease);o.rest=lerp(o.rest,o.state==='rest'?1:0,ease)
}
function landingSpot(q,r,size=1){
 let best=[r,rand(...span(q,r))],score=-1;
 for(let j=0;j<30;j++){
  const route=j<10?r:floor(rand(0,q.paths.length)),x=rand(...span(q,route)),y=terrain(q,route,x);
  const dist=min(600,...q.all.map(o=>hypot(x-o.x,y-o.y)/max(.5,(size+o.size)*.5)));
  const v=dist-(y<126?95:0);
  if(v>score){best=[route,x];score=v}
 }
 return best
}
function advance(dt){
 sim+=dt;
 // Food diffuses outwards. Each flank has a single eating position.
 for(let q of pools){
  if(q!==pool()&&!q.food.length)continue;
  for(let f of q.food){
   f.age+=dt; f.y=min(f.y+dt*((f.kind===3?103:246)+26*sin(f.age*3)),f.end);
   if(f.y>=f.end)f.ready=true;
   if(f.ready&&sim>(f.scan||0)){
    f.scan=sim+.48;
    for(let s of [-1,1]){
     if(q.all.some(o=>o.goal===f&&s*(o.x-f.x)>=0))continue;
     let seek=q.all.filter(o=>!o.isolated&&!o.goal&&!o.flight&&o.full<(f.kind===3?78:94)&&!(o.spooked>sim)&&s*(o.x-f.x)>=0);
     const score=o=>hypot(o.x-f.x,o.y-f.y)+o.full*5;
     seek.sort((a,b)=>score(a)-score(b));
     if(seek[0]&&score(seek[0])<f.age*114+240)seek[0].goal=f
    }
   }
   if(f.kind!==3&&f.age>37){f.mass-=.25*dt;q.dirt=min(95,q.dirt+1.8*dt)}
  }
  q.food=q.food.filter(f=>f.mass>0);
  for(let o of q.all)if(!o.isolated)updateOne(o,q,dt)
 }
}
