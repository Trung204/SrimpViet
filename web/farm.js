'use strict';
const diseases=[
 null,['Kẹt vỏ · vòng trắng','Ổn định GH và TDS, chuyển sang hộp dưỡng','Dưỡng khoáng',2],
 ['Scutariella / Vorticella','Tách cá thể, kiểm tra và vệ sinh nước','Xử lý ký sinh',4],
 ['Đốm gỉ sắt','Cách ly, loại bỏ cặn và xử lý vỏ','Chăm vỏ',5],
 ['Sữa đục cơ','Cách ly, ổn định oxy và nhiệt','Dưỡng hồi phục',3],
 ['Sán Planaria','Hút cám dư, đặt bẫy sán trong hồ','Đặt bẫy',5]
];
const stage=o=>o.age<3?'Mới nở':o.age<16?'Tép con':o.age<35?'Thương phẩm':o.age<300?'Sinh sản':'Già';
const lengthOf=o=>o.age<16?.32+.042*o.age:o.age<35?1+.023*(o.age-16):min(o.female?2.45:2.12,1.8+.01*(o.age-35));
const fertile=o=>o.age>=35&&o.age<300&&!o.eggs&&!o.sick&&!o.isolated&&o.hp>55&&!(o.restUntil>game.minutes);
const genes=o=>o.alleles||[o.breed,o.breed];
function geneText(o){
 return 'Gen màu · '+genes(o).map(i=>breeds[i]).join(' × ')+'<br>Gen hoa văn · '+o.gene.join(' / ')+'<br>F2 có thể biểu hiện lại màu của ông bà.'
}
function inherit(o,j){
 const p=o.mate||{id:0,name:'Đàn gốc',breed:o.breed,rank:70,gene:[0,1]};
 const roll=randgen(o.id*697+p.id*3457+floor(o.hatch)+j*311);
 const gene=[o.gene[floor(roll()*2)],p.gene[floor(roll()*2)]];
 const pair=genes(p),alleles=[genes(o)[floor(roll()*2)],pair[floor(roll()*2)]??o.breed];
 let breed=alleles[gene[0]^gene[1]];
 if(max(o.gen,p.gen||0)>0&&isCard(o.breed)===false&&o.breed<22&&gene[0]===1&&gene[1]===1&&roll()<.22)breed=[12,19,3][floor(roll()*3)];
 return {breed,alleles,gene,seedtex:1+gene[0]+2*gene[1],female:j===1,rank:limit(Math.round((p.rank+o.rank)/2+roll()*24-7),45,99),father:p.name+' #'+p.id}
}
function rack(){
 const r=game.rack??={slots:[0,1,2,3],capacity:1};
 r.capacity=max(r.capacity,pools.filter(hasTank).length);return r
}
function careState(q){
 return q.farm??={gh:q.family?7:5,wear:100,fault:0,autoFill:false,dose:false,shock:0,debris:[],lost:0}
}
function mineralsOK(q){
 const f=careState(q),[a,b,g,h]=[[100,150,4,6],[120,220,5,9],[150,280,6,11]][q.family]||[100,280,4,11];
 return q.tds>=a&&q.tds<=b&&f.gh>=g&&f.gh<=h&&f.shock<=game.minutes
}
function sick(q,o,k){
 if(!o||o.sick)return;
 o.sick=k;o.since=game.minutes;
 logEvent(q,o.name+' #'+o.id+' · '+diseases[k][0]+'. '+diseases[k][1]);
 if(q===pool()&&!away){game.speed=1;notify(diseases[k][0]+' · Mở Chăm hồ',4500)}
}
function farmStep(q,start,offline){
 if(floor(game.minutes/DAY)===floor(start/DAY))return;
 const f=careState(q),d=floor(game.minutes/DAY),roll=randgen(157*d+q.idx*977+5323);
 f.wear=max(0,f.wear-(q.auto||f.dose||f.autoFill?2:1));
 if(!f.wear&&!f.fault){
  const options=[1,2];if(q.auto)options.push(3);if(f.dose)options.push(4);
  f.fault=options[floor(roll()*options.length)];
  if(f.fault===4)q.tds+=60;
  logEvent(q,faultNames[f.fault]+'. Mở Chăm hồ để sửa.')
 }
 if(f.fault)q.dirt+=1.6;
 if(q.layout&&!(f.autoFill&&!f.fault)){
  q.layout.water=max(68,q.layout.water-.26);q.tds=min(400,q.tds+.34)
 }
 if(f.dose&&!f.fault&&f.gh<(q.family?7:5))f.gh++;
 for(let j=0;j<1+floor(q.all.length/8)&&f.debris.length<34;j++)f.debris.push({x:roll()*32-16,z:3+roll()*7});
 if(q.dirt>34&&d%4===0){
  const atRisk=q.all.filter(o=>!o.isolated&&!o.sick);
  const k=q.food.length>=2?5:2+floor(roll()*4);
  sick(q,atRisk[floor(roll()*atRisk.length)],k)
 }
}
function checkLife(q,o,start,offline){
 if(o.sick){
  o.hp=max(0,98-(game.minutes-o.since)/DAY*(o.isolated?4:13));
 }
 let cause=o.age>=420+(o.id*23)%151?'tuổi già':o.sick&&(game.minutes-o.since)>DAY*diseases[o.sick][3]*(o.isolated?3:1)?diseases[o.sick][0]:'';
 if(!cause){
  if(game.minutes>=o.molt&&!mineralsOK(q)&&!o.sick){sick(q,o,1);return true}
  return o.sick===1
 }
 const f=careState(q);f.lost++;
 f.debris.push({x:(o.x-836)*.0285,z:6,body:true});
 q.all.splice(q.all.indexOf(o),1);q.dirt+=4;
 logEvent(q,o.name+' #'+o.id+' đã mất · '+cause);
 if(q===pool()&&pick===o.id){pick=-1;if(reef)resetLens(true);refresh()}
 return true
}
const faultNames=['Hoạt động','Bơm bị kẹt','Mất điện','Kẹt cám','Châm quá liều'];
function timeLeft(mins){
 if(mins<=0)return 'sắp tới';
 const d=floor(mins/DAY),h=floor((mins%DAY)/60);
 return d>0?d+' ngày '+h+' giờ':h+' giờ';
}
function lifeCard(o){
 let breedInfo='';
 if(o.eggs){
  const left=max(0,o.hatch-game.minutes);
  breedInfo='<br><b class="mint">Ôm trứng · Đẻ sau '+timeLeft(left)+'</b> ('+dateAt(o.hatch)+')';
 }else if(o.restUntil>game.minutes){
  breedInfo='<br>Nghỉ sau sinh còn '+timeLeft(o.restUntil-game.minutes);
 }else if(fertile(o)){
  breedInfo='<br>Sẵn sàng tự phối khi đủ cặp &amp; nước ổn định';
 }else if(o.age<35){
  breedInfo='<br>Còn '+Math.ceil(35-o.age)+' ngày để trưởng thành';
 }
 return '<p class="stage">'+stage(o)+' · '+num(lengthOf(o).toFixed(2))+' cm · '+(o.female?'Cái':'Đực')+'<br>Lột vỏ dự kiến · '+dateAt(o.molt)+' ('+timeLeft(max(0,o.molt-game.minutes))+')'+breedInfo+'</p>'+
 (o.sick||o.isolated?link('clinic','heart',o.sick?diseases[o.sick][0]:'Đang cách ly','Kiểm tra sức khỏe'):'')
}
function healthBadge(q){
 const count=q.all.filter(o=>o.sick).length,alert=count||q.farm?.fault;
 const b=document.querySelector('#dock [data-act=care]');
 b.classList.toggle('attention',!!alert);
 if(alert)set('stable',count?count+' tép bệnh':'Thiết bị hỏng')
}
function farmMenu(q){
 const f=careState(q),n=q.all.filter(o=>o.sick).length;
 return '<div class="utility">'+btn('net',ico('shrimp')+' Vợt')+btn('hose',ico('waves')+' Hút cặn')+btn('pinch',ico('plant')+' Nhíp')+'</div>'+
 link('clinic','heart',n?n+' tép cần điều trị':'Sức khỏe đàn',f.lost+' đã mất · '+q.all.filter(o=>o.isolated).length+' cách ly')+
 link('refill','drop','Pha nước RO và khoáng','Mực nước '+floor(q.layout?.water??100)+'% · '+(mineralsOK(q)?'Ổn định':'Nguy cơ kẹt vỏ'))+
 link('service','gear','Bảo trì và tự động hóa',faultNames[f.fault]+' · Độ bền '+f.wear+'%')
}
function clinic(){
 const q=pool();
 const s=q.all.filter(o=>o.sick||o.isolated).map(o=>{
   const k=diseases[o.sick];
   return '<div class="stat"><b>'+o.name+' #'+o.id+' · '+(k?k[0]:'Đã hồi phục')+'</b><p>'+(k?k[1]+' · Hạn '+dateAt(o.since+k[3]*DAY*(o.isolated?3:1)):'Có thể trả về đàn')+'</p>'+
    (!o.isolated?btn('isolate-'+o.id,'Tách vào hộp dưỡng','minor line'):!k?btn('release-'+o.id,'Trả về đàn','minor line'):btn('cure-'+o.id,k[2],'action line',o.sick===1&&!mineralsOK(q)))+'</div>'
 }).join('');
 show('clinic','Sức khỏe đàn',(s||'<p>Chưa phát hiện bệnh.</p>')+link('refill','drop','Ổn định khoáng','Kiểm tra trước khi xử lý kẹt vỏ')+'<h3>Sổ bệnh trong game</h3>'+diseases.slice(1).map(k=>'<p><b>'+k[0]+'</b><br>'+k[1]+'</p>').join('')+btn('care','Chăm hồ','minor line'))
}
function service(){
 const q=pool(),f=careState(q);
 show('service','Bảo trì',stats([['Độ bền',f.wear+'%'],['Tình trạng',faultNames[f.fault]]])+btn('mend','Vệ sinh và khởi động lại','action line')+
 '<p>Thiết bị hết độ bền có thể mất điện, kẹt bơm, kẹt cám hoặc châm quá liều.</p>'+
 link('gear','gear','Lọc và máy cho ăn',q.auto?'Đã gắn máy cho ăn':'Mua tại cửa hàng')+
 ['Bơm bù nước RO','Máy định lượng GH'].map((n,i)=>btn('install-'+i,n+' · '+(f[i?'dose':'autoFill']?'Đã lắp':'220.000 đ'),'minor line',f[i?'dose':'autoFill'])).join(''))
}
function refill(){
 const q=pool(),f=careState(q);
 show('refill','Bình pha RO','<p>'+safeText(q.family)+' · GH '+['4–6','5–9','6–11'][q.family]+'</p>'+
 stats([['Mực nước',floor(q.layout?.water??100)+'%'],['GH',f.gh],['TDS',Math.round(q.tds)]])+
 '<label>TDS nước mới <output id="ppm"></output><input id="mixT" type="range" min="0" max="400" step="5" value="'+[120,165,180][q.family]+'"></label><label>GH <output id="degree"></output><input id="mixG" type="range" min="0" max="16" value="'+(q.family?7:5)+'"></label><p id="mixed"></p>'+
 btn('slow','Châm từ từ','action line')+btn('fastfill','Đổ nhanh · dễ sốc nước','minor line')+btn('care','Chăm hồ','minor line'))
 $('mixT').oninput=$('mixG').oninput=()=>{
  set('ppm',$('mixT').value+' ppm');set('degree',$('mixG').value);
  set('mixed','Thay 25% và bù phần đã hút. TDS dự kiến '+mixJug().tds+(f.shock>game.minutes?' · Sốc nước đến '+timeAt(f.shock):''))
 };$('mixT').oninput()
}
function mixJug(){
 const q=pool(),f=careState(q),r=1-(q.layout?.water??100)*.0075;
 return {tds:Math.round(lerp(q.tds,+$('mixT').value,r)),gh:Math.round(lerp(f.gh,+$('mixG').value,r)*10)/10}
}
let handMode='',handPoint=null,caught=-1,holdSince=0,handCount=0;
function useTool(kind){
 closePanel();handMode=kind;handPoint=null;handCount=0;holdSince=0;
 const root=$('implement');root.hidden=false;$('toolBar').hidden=false;
 document.body.classList.add('working');
 $('toolBar').innerHTML='<span id="toolText"></span>'+btn('stow','Xong','action');
 set('toolText',kind==='net'?'Kéo vợt chậm đến tép, giữ rồi nhấc lên':kind==='hose'?'Kéo đầu hút qua cặn nâu':'Chạm vào vỏ, lá, cám hoặc xác');
 paintTool()
}
function stopTool(){
 handMode='';handPoint=null;$('implement').hidden=$('toolBar').hidden=true;document.body.classList.remove('working');save();refresh()
}
function petXY(o){
 return reef?reef.project(o.id):[(o.x-cam.x+cam.w/2)*innerWidth/cam.w,(o.y-cam.y+cam.h/2)*innerHeight/cam.h]
}
function targetXY(a){
 return reef?reef.floorPoint(a.x,a.z):[(a.x/.0285+836-cam.x+cam.w/2)*innerWidth/cam.w,innerHeight*.61+(a.z-6)*9]
}
function scraps(q){
 const f=careState(q);
 return [...f.debris.map(o=>[f.debris,o,targetXY(o),o.body?'body':'dirt']),
 ...q.food.map(o=>[q.food,o,targetXY({x:(o.x-836)*.0285,z:6.1}),o.kind===3?'leaf':'pellet']),
 ...q.husks.map(o=>[q.husks,o,targetXY({x:(o.x-836)*.0285,z:[6.1,8.74,4.55,7.42,5.45,9.57,3.71][o.route]||6.1}),'shell'])]
}
function toolScan(){
 const h=handPoint,q=pool();if(!h)return;
 const near=xy=>xy?hypot(h.x-xy[0],h.y-xy[1]):1e5;
 if(handMode==='net'){
  const o=q.all.filter(o=>!o.isolated).sort((a,b)=>near(petXY(a))-near(petXY(b)))[0];
  const d=o?near(petXY(o)):1e5;
  if(d<83&&h.speed>1.05&&!(o.spooked>sim))disperse(o,q);
  if(d<43&&h.speed<1.05){
   if(caught!==o.id){caught=o.id;holdSince=performance.now()}
   if(performance.now()-holdSince>360)h.id=o.id;
  }else if(!h.id){caught=-1;holdSince=0}
  set('toolText',h.id?'Đã vào vợt · nhấc tay lên':caught>=0?'Giữ yên vợt…':'Đưa vợt tới gần tép');
  return
 }
 const hose=handMode==='hose';
 if(hose)for(const o of q.all)if(near(petXY(o))<54&&!(o.spooked>sim))disperse(o,q);
 for(const [list,o,xy,k] of scraps(q)){
  if(near(xy)>30||hose!==(k==='dirt'))continue;
  if(hose&&q.layout.water<=65){set('toolText','Nước 65% — bấm Xong rồi mở Bình pha RO để bù nước');return}
  list.splice(list.indexOf(o),1);handCount++;q.dirt=max(0,q.dirt-(k==='body'?4:2));q.cleaned=game.minutes;
  if(hose)q.layout.water=max(65,q.layout.water-1.5);
  mark('clean');set('toolText','Đã dọn '+handCount+' · Nước '+floor(q.layout?.water??100)+'%');break
 }
}
function paintTool(){
 const c=$('implement'),g=c.getContext('2d'),w=innerWidth,h=innerHeight;
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 g.clearRect(0,0,w,h);
 if(handPoint&&performance.now()-handPoint.t>95)handPoint.speed=0;
 toolScan();
 if(handMode!=='net')for(const [,,xy,k] of scraps(pool())){
  if(!xy)continue;
  const [x,y]=xy;
  g.beginPath();g.ellipse(x,y,k==='dirt'?6:13,k==='dirt'?4:7,-.45,0,TAU);g.fillStyle=k==='dirt'?'#78462a':k==='body'?'#edd2b0':'#bce5db33';
  g.fill();g.strokeStyle=k==='dirt'?'#eda65d':'#b5ffd7';g.lineWidth=1.4;g.stroke()
 }
 if(!handPoint)return;
 const p=handPoint;
 g.save();g.translate(p.x,p.y);
 function line(a,b,x,y,width,color){g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
 if(handMode==='net'){
  line(30,-26,240,-238,8,'#365d62');line(30,-26,240,-238,3,'#c9e6e9');
  g.beginPath();g.arc(0,0,42,0,TAU);g.fillStyle='#54ceb62f';g.fill();g.strokeStyle=p.id?'#7fff9b':'#ecfffd';g.lineWidth=3;g.stroke();
  g.clip();for(let i=-84;i<84;i+=9){line(-50,i-50,50,i+50,.6,'#d0f8f88a');line(-50,i+50,50,i-50,.6,'#d0f8f88a')}
 }else if(handMode==='hose'){
  line(0,0,130,-h,23,'#c5edf185');line(4,0,134,-h,3,'#ebfffe');
  g.beginPath();g.arc(0,0,13,0,TAU);g.fillStyle='#0a3541';g.fill();g.strokeStyle='#a6e6dc';g.lineWidth=3;g.stroke()
 }else for(let i of [-1,1])line(i*5,0,75+i*10,-225,5,'#d1edeb');
 g.restore()
}
function initHand(){
 const c=$('implement');
 c.onpointerdown=e=>{
  c.setPointerCapture(e.pointerId);caught=-1;holdSince=0;
  handPoint={x:e.clientX,y:e.clientY,speed:0,t:performance.now()};paintTool()
 };
 c.onpointermove=e=>{
  const h=handPoint;if(!h)return;
  const t=performance.now();h.speed=hypot(e.clientX-h.x,e.clientY-h.y)/max(1,t-h.t);
  Object.assign(h,{x:e.clientX,y:e.clientY,t});paintTool()
 };
 c.onpointerup=()=>{
   toolScan();const o=pool().all.find(o=>o.id===handPoint?.id);handPoint=null;
   if(o){stopTool();netCard(o)}else save()
 };
 c.onpointercancel=()=>{handPoint=null;save()}
}
function netCard(o){
 const q=pool(),rows=pools.filter(t=>hasTank(t)&&q!==t&&q.family===t.family&&t.all.length<CAP);
 currentID=o.id;
 show('netcard',o.name+' #'+o.id,lifeCard(o)+
 btn('pet-'+o.id,'Xem cá thể','minor line')+
 btn('isolate-'+o.id,'Đưa vào hộp cách ly','minor line')+
 btn('sell-'+o.id,'Bán · '+money(giftPrice(o)),'minor line',!saleable(o)||q.all.length<=2)+
 '<h3>Chuyển sang hồ cùng hệ</h3>'+(rows.map(t=>btn('relocate-'+t.idx,t.name+' · '+t.all.length+'/24','minor line',!!o.sick)).join('')||'<p>Chưa có hồ cùng hệ còn chỗ.</p>')+btn('close','Thả lại','action line'),breeds[o.breed])
}
let moving=-1;
function tanks(){
 const r=rack();
 const cards=r.slots.map((id,j)=>{
   if(j>=r.capacity)return '<div class="bay locked">'+ico('gear')+'<small>Chưa mở</small></div>';
   const q=pools[id];
   if(!hasTank(q))return btn('setup',ico('plus')+' Dựng hồ','bay');
   return '<div class="bay '+(moving===j?'picked':'')+'">'+btn(moving<0?'tank-'+id:'swap-'+j,img(q.file,q.name)+'<b>'+q.name+'</b><small>'+familyNames[q.family]+' · '+q.all.length+' con</small><small>'+(q.all.some(o=>o.sick)?'Có tép bệnh':q.farm?.fault?'Cần sửa':'Nước '+floor(q.layout?.water??100)+'%')+'</small>','bayFace')+btn('swap-'+j,moving===j?'Hủy':'Đổi vị trí','swap')+'</div>'
 }).join('');
 show('tanks','Kệ thép · '+r.capacity+'/4','<div class="shelfGrid">'+cards+'</div><p>'+(moving<0?'Chạm hồ để vào. Chọn Đổi vị trí rồi chạm ô muốn đổi.':'Chọn hồ để hoán đổi.')+'</p>'+
 (reef?btn('rack3d',ico('eye')+' Mở phòng kệ sắt 3D (kéo thả trực tiếp)','action line'):'')+
 (pools.filter(hasTank).length<4?btn('setup',pools.filter(hasTank).length<r.capacity?'Dựng hồ · 300.000 đ':'Mua tầng kệ · 300.000 đ','minor line'):'')+
 link('front','tank','Về mặt trước hồ hiện tại','Khóa góc nhìn thẳng mặt trước'),money(game.coins))
}
function expandRack(){
 const r=rack();moving=-1;
 if(r.capacity<=pools.filter(hasTank).length){
  if(r.capacity<4&&spend(300000)){r.capacity++;save();tanks()}return
 }
 workshop()
}
function farmAction(code){
 const [a,b]=code.split('-'),i=Number(b),q=pool();
 if(!q||!loaded)return false;
 const o=q.all.find(o=>o.id===i);
 switch(a){
 case 'net':case 'hose':case 'pinch':useTool(a);break;
 case 'stow':stopTool();break;
 case 'clinic':clinic();break;
 case 'rack3d':closePanel();changeLens(4);break;
 case 'front':closePanel();changeLens(1);break;
 case 'isolate':case 'release':
  if(o&&!(a==='release'&&o.sick)){o.isolated=a==='isolate';o.goal=null;clinic()}break;
 case 'cure':
  if(o?.sick&&o.isolated&&(o.sick!==1||mineralsOK(q))){
   if(o.sick===5){q.food=[];q.dirt=min(q.dirt,20)}
   if(o.sick===1)o.molt=game.minutes+DAY;
   o.sick=0;o.hp=80;logEvent(q,o.name+' đã hồi phục.');clinic()
  }break;
 case 'service':service();break;
 case 'install':{
  const k=i?'dose':'autoFill',f=careState(q);if(!f[k]&&spend(220000))f[k]=true;service();break}
 case 'mend':Object.assign(careState(q),{wear:100,fault:0});q.issue=null;service();break;
 case 'refill':refill();break;
 case 'slow':case 'fastfill':{
   if(modal!=='refill')break;
   const f=careState(q),m=mixJug();
   if(a==='fastfill'&&abs(q.tds-m.tds)>20)f.shock=game.minutes+DAY;
   q.tds=m.tds;f.gh=m.gh;q.layout.water=100;q.dirt*=.75;q.cleaned=game.minutes;mark('clean');refill();break}
 case 'swap':
  if(moving<0)moving=i;
  else{const r=rack();[r.slots[moving],r.slots[i]]=[r.slots[i],r.slots[moving]];moving=-1}
  tanks();break;
 case 'relocate':{
  const t=pools[i],p=q.all.find(z=>z.id===currentID);
  if(!p||p.sick||!t||!hasTank(t)||t===q||t.family!==q.family||t.all.length>=CAP)break;
  q.all.splice(q.all.indexOf(p),1);Object.assign(p,{x:836,y:terrain(t,0,836),route:0,goal:null,flight:null,air:0,isolated:false});mode(p,'graze',2);t.all.push(p);
  logEvent(t,p.name+' đến từ '+q.name);recordGoal('move');closePanel();fit();break}
 default:return false
 }
 save();return true
}
initHand()
