'use strict';
const categories=['Nền','Lọc','Vi sinh','Khoáng','Đá & cây','Thiết bị'];
const materials=`Nền giàu dưỡng|170|Biofilm dày|NH₃ cao, thêm 5 ngày
Nền ít dưỡng|95|Ít NH₃|Ít thức ăn tự nhiên
Nền đệm axit|145|Giữ pH thấp|Xung đột khoáng kiềm
Nền hạt mịn|110|Dễ tạo dốc|Dễ bí đáy
Cát suối|70|Trơ, không hạ pH|Dễ đục khi rót
Sỏi bazan|90|Đáy thoáng|Kẹt cặn
Đất sét khoáng|125|Tăng TDS|Dễ dư khoáng
Nền cấy men|180|Rút ngắn cycle|Dư men gây đục
Lọc mút đơn|70|An toàn tép con|Dòng yếu, dễ váng
Lọc mút đôi|110|Giàu oxy|Chiếm chỗ
Lọc vách|165|Tăng diện tích vi sinh|Dễ bí bông
Lọc thác|180|Phá váng|Dễ bay hơi
Lọc thùng|350|Cycle nhanh|Cần mút bảo vệ đầu hút
Lọc đáy|160|Thông khí nền|Nền mịn dễ nghẹt
Lọc treo mini|95|Gọn, ít điện|Dễ váng
Lọc tràn|280|Dòng mạnh|Xới cát
Men khởi động|40|Giảm 3 ngày|Quá liều gây đục
Bột vi sinh đáy|35|Giảm 2 ngày|Dư bột sinh giun
Bột biofilm|25|Tăng màng thức ăn|Dễ bùng tảo
Men xử lý đạm|45|Giảm tải NH₃|Không thay lọc
Men đáy|50|Giảm khí đáy|Quá liều gây đục
Humic|30|Hạ pH 0,3|Quá axit
Men làm trong|32|Giảm đục|Chưa xử lý NO₂
Men nitrat hóa|58|Giảm 4 ngày|Vẫn cần chạy lọc
GH+ tép ong|60|TDS 120 · pH 6,4|Không nâng KH
GH/KH+ Neo|55|TDS 180 · pH 7,2|Lệch nước tép ong
Sula 7,5|95|TDS 165 · pH 7,7|Kỵ nền axit
Sula 8,5|120|TDS 200 · pH 8,3|Dễ quá kiềm
Khử clo|20|Xử lý nước máy|Không thêm khoáng
Đệm kiềm|30|pH +0,3|Quá kiềm
Khoáng lỏng|38|TDS +25|Dư khoáng
Khử kim loại|22|Giảm tải nước máy|Không khử clo
Đá suối|32|Trơ, chỗ trú|Chiếm đáy
Đá vôi|40|pH +0,4|Phá đệm axit
Lũa ngang|66|Tạo màng vi sinh|Dễ nấm trắng
Lũa đứng|77|Tạo bóng|Ra màu nước
Rêu Java|28|Hấp thu đạm|Dễ bám cặn
Mini Taiwan|45|Chỗ trú tép con|Cần đèn
Flame Moss|52|Hấp thu đạm|Nóng dễ tan
Ráy mini|45|Giữ nền|Thiếu đèn tan lá
LED thủy sinh|100|Nuôi rêu|Dư sáng sinh tảo
Sưởi 28 °C|140|Giữ nhiệt Sulawesi|Quá nóng cho tép lạnh
Chiller 22 °C|320|Ổn nhiệt tép ong|Quá lạnh cho Sula
Quạt 24 °C|90|Hạ nhiệt|Tăng bay hơi
Đĩa rót nước|16|Hạn chế xới nền|Chiếm đáy
Mút đầu hút|15|Bảo vệ tép con|Cần vệ sinh
Sứ lọc|36|Giảm 1 ngày cycle|Tốn chỗ trong lọc
Matrix|75|Giảm 2 ngày cycle|Cần lọc hoạt động`.split('\n').map((s,id)=>{let [name,n,good,bad]=s.split('|');return {name,id,cost:n*1000,good,bad}});
function blank(){return {water:0,grid:Array(405).fill(0),soil:-1,rev:1,items:[],days:0,cloud:0,light:8,tap:null,tests:{},paid:0}}
const familyNames=['Caridina','Sulawesi','Neocaridina'];
function reading(d){
 const ids=d.items.map(a=>a.id),has=k=>ids.includes(k),filter=ids.find(id=>id>=8&&id<16),salt=ids.find(id=>id>=24&&id<28),s=d.soil;
 const family=salt===24?0:salt===25?2:salt>=26?1:-1;
 let ph=( [6.4,7.2,7.7,8.3][salt-24]??7)+[ -.3,-.2,-.5,-.2,0,0,0,-.2][s]+.4*ids.filter(k=>k===33).length+.3*(+has(29)-has(21));
 if(s<0)ph=7;
 const temp=has(41)?28:has(42)?22:has(43)?24:26,tds=([120,180,165,200][salt-24]||0)+(has(30)?25:0)+(s===6?20:0)+(d.tap?35:0);
 const time=max(4,11+([5,0,1,1,0,0,2,-3][s]||0)+([3,0,-1,0,-2,1,2,-2][filter-8]||0)-[16,17,23,46,47].reduce((n,k,i)=>n+(has(k)?[3,2,4,1,2][i]:0),0));
 let alerts=[],plant=ids.some(k=>k>=36&&k<=39),age=d.days;
 let melt=plant&&age>2&&(!has(40)||temp>27&&has(38)),gas=Math.max(...d.grid)>4.6&&!has(20)&&filter!==13;
 if(d.cloud>25)alerts.push('Đục nước · rót chậm hoặc dùng men làm trong');
 if((has(34)||has(35))&&age<4&&d.water)alerts.push('Nấm trắng trên lũa mới · theo dõi 4 ngày');
 if(has(40)&&(d.light>10||has(18)&&s===0))alerts.push('Tảo nâu · giảm đèn hoặc dưỡng');
 if(filter===8||filter===14)alerts.push('Váng mặt · lọc yếu');
 if(gas)alerts.push('Khí đáy · gạt bớt nền hoặc thêm men đáy');
 if(melt)alerts.push('Tan lá · kiểm tra nhiệt và đèn');
 if(ids.filter(k=>k>=16&&k<=23).length>3)alerts.push('Dư men · giun chỉ');
 if(salt>=26&&[0,1,2,3,7].includes(s))alerts.push('Nền axit làm dao động pH');
 if(filter===12&&!has(45))alerts.push('Đầu hút chưa có mút chắn tép con');
 const nh=max(0,(1-age/time*1.6)*(s===0?3:1)*(has(19)?.4:1))+(melt||gas?.25:0);
 const no=max(0,1-Math.abs(age/time-.6)/.4);
 const safe=family===0?temp<=24&&ph>=5.5&&ph<=6.5&&tds<=150:family===1?temp===28&&ph>=7.5&&ph<=8.5&&tds<=220:family===2&&temp<=27&&ph>=6.5&&ph<=8&&tds<=280;
 let block=s<0||d.grid.filter(x=>x>.08).length<36?'Rải nền rộng hơn':filter==null?'Lắp lọc':d.water<99?'Rót đầy nước':d.tap&&!has(28)?'Khử clo nước máy':family<0?'Chọn khoáng':!safe?'Chỉnh nhiệt, pH hoặc TDS':age<time?'Chạy lọc thêm '+Math.ceil(time-age)+' ngày':nh||no>.001?'Xử lý đạm trong nước':d.cloud>25?'Chờ nước trong':'';
 return {ph:+ph.toFixed(1),temp,tds,time,family,filter,alerts,block,ready:!block,nh,no,nitrate:Math.max(0,Math.round(age*(plant?.46:.87))),film:Math.min(100,Math.floor(age*(has(18)||s===0?14:8)))}
}
function ageTank(d,days){
 if(d.water>=99&&d.items.some(o=>o.id>=8&&o.id<16))d.days+=days;
 d.cloud=Math.max(0,d.cloud-days*18)
}
let tool=-1,dragBench=null,pouring=0,tabBench=0,chosen=-1,latest=0,undoStack=[],serial=0;
function mountDraft(){
 const d=game.draft;view=d.index;pool().layout=d;room=true;pick=-1;mag=1;
 const r=reading(d);Object.assign(pool(),{family:r.family,temp:r.temp,ph:r.ph,tds:r.tds});
}
function workshop(){
 closePanel();
 if(!game.draft){
  let index=pools.findIndex(q=>!hasTank(q));if(index<0)return;
  const cost=pools.some(hasTank)?300000:0;
  if(cost&&!spend(cost))return;
  game.draft={...blank(),index,paid:cost};pool();
 }
 mountDraft();document.body.classList.add('building');tool=-1;undoStack=[];chosen=-1;
 const el=$('bench');el.hidden=false;
 el.innerHTML='<div class="benchHead"><strong>'+logo+'<span>'+pool().name+'<small id="fund"></small></span></strong><div class="glass"><button data-b="clock" id="btime"></button><button data-b="speed" id="bspeed"></button><button data-b="day">+1 ngày</button></div></div>'+
 '<aside id="shelf" class="glass" hidden></aside><div class="benchBase"><div id="assist"></div><div id="mini"></div><div class="benchDock glass">'+[['stock','shop','Vật tư'],['move','focus','Bố trí'],['pour','drop','Rót nước'],['cycle','waves','Cycle'],['breed','shrimp','Thả tép']].map(([a,i,n])=>'<button data-b="'+a+'">'+ico(i)+n+'</button>').join('')+'</div></div>';
 el.onclick=e=>{let b=e.target.closest('[data-b]');if(b&&!b.disabled)operate(b.dataset.b)};
 el.onpointerdown=e=>{let b=e.target.closest('[data-rate]');if(!b)return;b.setPointerCapture(e.pointerId);pouring=+b.dataset.rate};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{if(pouring)save();pouring=0};
 resetLens(true);benchStatus();hint('Hồ trống · Mở Vật tư để đọc và chọn từng món');save()
}
function hint(s){$('assist').textContent=s}
function keyB(a,n,c=''){return '<button class="'+c+'" data-b="'+a+'">'+n+'</button>'}
function benchStatus(){
 const d=game.draft;
 set('fund',money(game.coins));set('btime',dateAt(game.minutes)+' · '+timeAt(game.minutes));set('bspeed',game.paused?'Ⅱ':game.speed+'×');
 if($('fillLevel'))set('fillLevel','Đã rót '+floor(d.water)+'%');
 if($('clockDays'))set('clockDays',num(d.days.toFixed(1))+' ngày · '+reading(d).film+'% biofilm')
}
function panel(k){
 const d=game.draft;if(!d)return;
 const r=reading(d),box=$('shelf');box.hidden=!k;pouring=0;
 if(!k)return;
 const head=(s)=>'<header><b>'+s+'</b>'+keyB('close',ico('close'))+'</header>';
 let body='';
 if(k==='stock'){
 body=head('Kho vật tư · 48 món')+'<div class="cats">'+categories.map((n,i)=>keyB('cat'+i,n,i===tabBench?'lit':'')).join('')+'</div><div class="listB">'+materials.slice(tabBench*8,tabBench*8+8).map(o=>keyB('item'+o.id,'<b>'+o.name+'</b><em>'+money(o.cost)+'</em><small>+ '+o.good+'</small><small>− '+o.bad+'</small>',o.id===d.soil||d.items.some(v=>v.id===o.id)?'lit':'')).join('')+'</div>'
 }else if(k==='move'){
 body=head('Bố trí hồ')+'<div class="listB">'+keyB('orbit','Xoay và thu phóng')+keyB('front','Nhìn từ trước')+keyB('above','Nhìn từ trên')+keyB('soil','Rải thêm nền')+keyB('spade','Xẻng · gạt nền')+keyB('undo','Hoàn tác thao tác cuối')+keyB('clear','Dỡ hồ và thu hồi vật tư')+'<p>Chọn món đã lắp để di chuyển hoặc trả lại.</p>'+d.items.map((a,i)=>keyB('edit'+i,materials[a.id].name+' · '+(i+1))).join('')+'</div>'
 }else if(k==='pour'){
 body=head('Nước đầu vào')+'<div class="listB"><p>Nước máy cần khử clo. Nước RO cần bổ sung khoáng. Rót mạnh khi chưa có đĩa sẽ xới nền.</p>'+keyB('ro','Nước RO',d.tap===false?'lit':'')+keyB('tap','Nước máy',d.tap?'lit':'')+keyB('hold','Cầm bình rót','lit')+'</div>'
 }else if(k==='cycle'){
  const pct=Math.min(100,Math.round(r.time?r.days/r.time*100:0));
  const stageIdx=!(d.soil>=0&&r.filter!=null&&d.water>=99&&(!d.tap||d.items.some(o=>o.id===28))&&r.family>=0)?0:r.nh>.08?1:r.no>.05?2:3;
  const stageNames=['1. Chuẩn bị & Lắp lọc','2. Bùng NH₃ (Nuôi vi sinh)','3. Đỉnh NO₂ (Chuyển hóa)','4. Ổn định NO₃ & Thả tép'];
  const bar=(lbl,val,maxV,col,unit)=>'<div class="goalrow"><span>'+lbl+'</span><b>'+val+unit+'</b></div><div class="progress"><div style="width:'+Math.min(100,Math.round(val/maxV*100))+'%;background:'+col+'"></div></div>';
  body=head('Chu trình Cycle · '+pct+'%')+
   '<div class="listB"><h3 id="clockDays"></h3>'+
   '<div class="stageCard">'+stageNames.map((n,i)=>'<div class="cstep '+(i<stageIdx?'done':i===stageIdx?'active':'')+'">'+(i<stageIdx?'✓ ':i===stageIdx?'● ':'○ ')+n+'</div>').join('')+'</div>'+
   bar('NH₃ / NH₄⁺ (độc)',num(r.nh.toFixed(2)),3,'#e07a5f',' mg/L')+
   bar('NO₂ (độc)',num(r.no.toFixed(2)),1.2,'#d9629b',' mg/L')+
   bar('NO₃ (ít độc)',r.nitrate,30,'#e9c46a',' mg/L')+
   bar('Biofilm (thức ăn)',r.film,100,'#91f3ca','%')+
   '<p>'+(r.block||'✓ Đã ổn định! Hãy kiểm tra bút đo &amp; 3 ống trước khi thả tép.')+'</p>'+
   '<small>'+safeText(r.family)+'</small>'+
   (r.alerts.length?'<p class="warnTxt">'+r.alerts.join('<br>')+'</p>':'')+
   '<div class="cats">'+keyB('stock','Vật tư / Men')+keyB('pour','Rót nước')+keyB('test','Đo nước','lit')+'</div>'+
   keyB('day','Tua qua 1 ngày (+Cycle)','lit')+
   keyB('light','Đèn · '+d.light+' giờ/ngày')+
   '</div>';
 }else if(k==='breed'){
 body=head('Chọn đàn đầu tiên')+'<div class="cats">'+keyB('less','−')+'<center>'+amount+' con</center>'+keyB('more','+')+'</div>'+'<div class="cats">'+familyNames.map((n,i)=>keyB('fam'+i,n,i===speciesTab?'lit':'')).join('')+'</div><div class="listB"><p>'+safeText(speciesTab)+'</p><small>'+(gate(d,speciesTab)||'Đủ điều kiện thả')+'</small>'+[cold,warm,neo][speciesTab].map(i=>keyB('fish'+i,'<b>'+breeds[i]+'</b><small>'+amount+' con · '+money(priceFor(i)*amount)+'</small>')).join('')+'</div>'
 }else if(k==='clear')body=head('Dỡ hồ đang dựng?')+'<p>Thu hồi tiền và bỏ nước cùng tiến độ cycle của hồ này.</p>'+keyB('confirm','Dỡ hồ','lit');
 box.innerHTML=body;benchStatus()
}
let speciesTab=0,amount=1;
function safeText(i){return ['Caridina · 20–24 °C · pH 5,5–6,5 · TDS 100–150','Sulawesi · 27–29 °C · pH 7,5–8,5 · TDS 120–220','Neo · 20–27 °C · pH 6,5–8 · TDS 150–280'][i]||'Chưa chọn hệ khoáng'}
function gate(d,i){
 const r=reading(d);
 return r.block||(i!==r.family?'Hệ nước chưa phù hợp': ['probe',0,1,2].some(k=>!(d.tests[k]>=r.time))?'Đo lại bút và 3 ống sau cycle':'')
}
function checkpoint(){
 let d=game.draft;undoStack.push(copyData(d));if(undoStack.length>24)undoStack.shift()
}
function revise(reset=true){
 const d=game.draft;d.rev=++serial+Date.now();
 if(reset){d.days=0;d.tests={};pool().logs=[]}
 mountDraft();refreshScene=true;benchStatus();save()
}
function selectBench(id,msg){
 panel('');tool=id;hint(msg);$('mini').innerHTML=(id===-4?'<span id="fillLevel"></span><button data-rate="13">Giữ rót chậm</button><button data-rate="39">Rót mạnh</button>':id===-3?keyB('turn','Xoay')+keyB('size','Cỡ')+keyB('remove','Trả món'):id===-2||id>=0?keyB('undo','Hoàn tác'):'')+(id!==-1?keyB('orbit','Xong'):'');benchStatus()
}
function operate(code){
 const d=game.draft;if(!d)return;
 const [,a,n]=code.match(/^([a-z]+)(\d*)$/),i=+n;
 const error=s=>notify(s,3200);
 if(a==='close')return panel('');
 if(a==='cat'){tabBench=i;return panel('stock')}
 if(a==='fam'){speciesTab=i;return panel('breed')}
 if(a==='clock'){game.paused=!game.paused;return benchStatus()}
 if(a==='speed'){game.speed=game.speed===1?10:game.speed===10?30:1;game.paused=false;return benchStatus()}
 if(a==='day'){progress(DAY);benchStatus();save();if(!$('shelf').hidden)panel('cycle');return}
 if(a==='light'){d.light=d.light===8?12:d.light===12?6:8;save();return panel('cycle')}
 if(a==='test'){panel('');tests();return}
 if(a==='confirm'){
   game.coins+=d.paid;game.draft=null;pool().layout=null;pool().logs=[];panelExit();if(pools.some(hasTank)){choose(pools.findIndex(hasTank));return}return workshop()
 }
 if(a==='less'||a==='more'){amount=limit(amount+(a==='more'?1:-1),1,10);return panel('breed')}
 if(a==='fish'){
  const msg=gate(d,speciesTab);if(msg)return error(msg);
  if(!stock(pool()).includes(i)||!spend(amount*priceFor(i)))return;
  const q=pool();q.filter=reading(d).filter===12?2:1;q.heater=d.items.some(v=>[41,42,43].includes(v.id));
  q.nextEvent=game.minutes+DAY*7;
  for(let j=0;j<amount;j++)createPet(q,0,836+(j-(amount-1)/2)*110,j%2,1.13,i,{female:j%3===1,age:54});
  game.discovered=[...new Set(game.discovered)];
  game.draft=null;careState(q);panelExit();if(reef)changeLens(1);else roomView(false);save();return
 }
 if(a==='item'){
   if(i===d.soil)return operate('soil');
   if(game.coins<materials[i].cost)return error('Không đủ tiền. Có thể trả vật tư trong Bố trí.');
   if(i<8){checkpoint();if(d.soil>=0){game.coins+=materials[d.soil].cost;d.paid-=materials[d.soil].cost}
    d.soil=i;charge(i);revise();return operate('soil')}
   if(i<16||i>=32&&i<=44)return selectBench(i,'Chạm và kéo trên đáy hồ · '+materials[i].name);
   if(i>=45&&!d.items.some(v=>v.id<16))return error('Lắp lọc trước khi xếp vật liệu');
   if(d.items.some(v=>v.id===i))return error('Món này đã có trong hồ');
   checkpoint();addItem(i,0,0);revise(![19,20,22,28,31,45].includes(i));selectBench(-1,'Đã dùng '+materials[i].name);return
 }
 if(a==='ro'||a==='tap'){if(d.water)return error('Đã có nước trong hồ');d.tap=a==='tap';save();return panel('pour')}
 if(a==='hold'){if(d.tap===null)return error('Chọn nước RO hoặc nước máy');return selectBench(-4,'Giữ nút rót và thả tay để dừng')}
 if(a==='edit'){chosen=i;return selectBench(-3,materials[d.items[i].id].name+' · Kéo để đặt lại')}
 if(['remove','turn','size'].includes(a)){
   const o=d.items[chosen];if(!o)return;
   checkpoint();if(a==='remove'){refund(chosen);selectBench(-1,'Đã trả vật tư')}else if(a==='turn')o.angle+=.68;else o.size=o.size>=1.45?.6:o.size+.25;
   return revise(a==='remove')
 }
 if(a==='undo'){
  const prev=undoStack.pop();if(!prev)return error('Chưa có thao tác');
  game.coins+=d.paid-prev.paid;game.draft=prev;pool().logs=[];prev.tests={};revise(false);return selectBench(-1,'Đã hoàn tác')
 }
 if(a==='front'){reef?.front();return selectBench(-1,'Đã về mặt trước')}
 if(a==='above'){reef?.select(2,0,false);return selectBench(-1,'Góc nhìn từ trên · kéo để xoay')}
 if(a==='orbit')return selectBench(-1,'Kéo xoay · hai ngón để trượt và phóng to')
 if(a==='soil'||a==='spade'){
   if(d.soil<0)return error('Chọn nền từ kho vật tư');
   // Do NOT hijack user camera when switching to soil/spade tools!
   return selectBench(a==='soil'?d.soil:-2,a==='soil'?'Kéo trên đáy hồ để rải nền · đi lại để nâng dốc':'Kéo xẻng qua chỗ cao để gạt phẳng')
 }
 if(a==='breed'){speciesTab=max(0,reading(d).family);amount=1}
 panel(a)
}
function charge(i){game.coins-=materials[i].cost;game.draft.paid+=materials[i].cost}
function refund(j){const d=game.draft,[a]=d.items.splice(j,1);game.coins+=materials[a.id].cost;d.paid-=materials[a.id].cost}
function addItem(i,x,z){
 const d=game.draft;
 let j=d.items.findIndex(o=>i<16?o.id<16:i>=24&&i<=27?o.id>=24&&o.id<=27:i>=41&&i<=43?o.id>=41&&o.id<=43:false);
 if(j>=0)refund(j);
 charge(i);if(i===22)d.cloud=0;
 d.items.push({id:i,x,z,angle:x>0?3.4:-.3,size:1,seed:floor(Math.random()*50000)+1})
}
function panelExit(){window.pourActive=0;
 $('bench').hidden=true;document.body.classList.remove('building');tool=-1;pouring=0;dragBench=null;undoStack=[]
}
function groundB(e){
 if(reef)return reef.ground(e.clientX,e.clientY);
 const x=(e.clientX/innerWidth-.5)*62,z=(e.clientY/innerHeight-.5)*48;
 return abs(x)<26&&abs(z)<14?{x,z}:null
}
function handleBench(e){
 if(tool===-1)return !reef;
 const d=game.draft,p=groundB(e);if(!p||tool===-4)return true;
 if(dragBench)return true;
 if(tool>=8&&(d.items.length>=42||game.coins<materials[tool].cost)){notify('Không đủ tiền hoặc chỗ trống');return true}
 checkpoint();cvs.setPointerCapture(e.pointerId);dragBench={id:e.pointerId};
 if(tool>=8){addItem(tool,p.x,p.z);chosen=d.items.length-1}
 moveBench(e);return true
}
function moveBench(e){
 if(e.pointerId!==dragBench.id)return;
 const p=groundB(e);if(!p)return;const d=game.draft;
 if(tool>=8||tool===-3){
  const o=d.items[chosen];if(o){o.x=limit(p.x,-23,23);o.z=limit(p.z,-11,11)}
 }else{
  const prev=dragBench.p||p,n=max(1,Math.ceil(hypot(p.x-prev.x,p.z-prev.z)/2));
  for(let k=1;k<=n;k++)for(let j=0;j<405;j++){
    const f=1-hypot(j%27*2-26-lerp(prev.x,p.x,k/n),floor(j/27)*2-14-lerp(prev.z,p.z,k/n))/6;
    if(f>0)d.grid[j]=tool===-2?lerp(d.grid[j],.6,.85*f):min(6,d.grid[j]+.66*f)
  }
 }
 dragBench.p=p;d.rev=++serial;refreshScene=true
}
function endBench(){dragBench=null;const keepCycle=(tool===-3||tool===44||tool>=32&&tool<=35);revise(!keepCycle);if(tool>=8)selectBench(-3,'Kéo để đặt lại · chọn Xong khi vừa ý')}
function benchTick(delta,ms){
 const d=game.draft;
 window.pourActive=pouring;
 if(pouring&&d.water<100){
  const amount=min(100-d.water,pouring*min(delta,.15));d.water+=amount;
  if(pouring>20&&!d.items.some(o=>o.id===44)){
   d.cloud=min(100,d.cloud+amount);
   for(let j of [201,202,203,228,229,230])d.grid[j]*=max(0,1-.025*amount);
   d.rev=++serial
  }
  if(ms-latest>170)reef?.ripple(0,0)
 }
 if(ms-latest>190){latest=ms;benchStatus()}
}
function planFlat(d){
 const w=cvs.width,h=cvs.height;
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#19222b';ctx.fillRect(0,0,w,h);
 ctx.translate(w/2,h/2);ctx.scale(w/62,h/48);ctx.fillStyle='#08161a';ctx.fillRect(-26,-14,52,28);
 ctx.save();ctx.beginPath();ctx.rect(-26,-14,52,28);ctx.clip();
 for(let j=0;j<405;j++)if(d.grid[j]){
   ctx.fillStyle='hsl(29 24% '+(16+7*d.grid[j])+'%)';ctx.fillRect(j%27*2-27,floor(j/27)*2-15,2.1,2.1)
 }
 for(const a of d.items)if(a.id<16||a.id>=32&&a.id<=44){
  ctx.save();ctx.translate(a.x,a.z);ctx.rotate(a.angle);ctx.fillStyle=a.id<16?'#568a93':a.id<34?'#9e9184':a.id<36?'#845634':a.id<40?'#69a943':'#cfdfe4';
  ctx.beginPath();ctx.ellipse(0,0,a.size*3,a.size*1.6,0,0,TAU);ctx.fill();ctx.restore()
 }
 ctx.fillStyle='rgba(71,182,220,'+d.water*.003+')';ctx.fillRect(-26,-14,52,28);ctx.restore();
 ctx.strokeStyle='#8ec8c9';ctx.lineWidth=.2;ctx.strokeRect(-26,-14,52,28)
}
