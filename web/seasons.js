'use strict';
pools.push({name:'Hồ Poso',species:'Blue Leg Poso',file:'poso.jpg',temp:27.5,ph:7.8,tds:187,paths:[
 [[38,837],[174,833],[280,851],[425,856],[630,819],[815,792],[1052,806],[1263,829],[1442,836],[1610,818]],
 [[384,812],[532,774],[693,680],[784,662],[993,688],[1184,712],[1345,717]],
 [[55,450],[177,457],[310,501],[412,510],[525,517],[612,535]],
 [[818,320],[990,301],[1110,311],[1240,264],[1391,246],[1543,211]],
 [[1172,678],[1251,629],[1393,604],[1480,621]],
 [[903,273],[974,258],[1061,243],[1118,251]],
 [[289,458],[377,425],[464,390],[571,425]]
 ],start:[[3,906,1,1.28],[2,446,0,1.13],[0,645,0,1.31],[4,1286,1,1.18],[1,863,1,.98],[3,1382,0,1.33]]});
const warm=[1,7,8,9,10,11,22,23,24,25,26,27],cold=[0,2,3,4,5,6,12,13,14,15,16,17,18,19,20,21],neo=[28,29,30,31,32,33,34,35,36,37],isCard=b=>warm.includes(b);
const stock=q=>[cold,warm,neo][q.family];
const defaults={...game,mode:null,off:1,discovered:[],diet:0,lamp:0,build:null,medals:[],orders:0,win:false,favoriteOnly:false,ambience:true,earn:0,lastTask:-1,challenge:true};
const slots=['srimpviet.manual.2'];
const modeName=()=>'Gây đàn',free=()=>false;
let onTitle=false,petFilter='all',sortKey='id';
const waves=new Audio('art/water.mp3');waves.loop=true;waves.preload='none';waves.volume=.58;
function ambient(){
 if(!game.ambience||document.hidden||onTitle){waves.pause();return}
 if(waves.paused)waves.play().catch(()=>{})
}
document.addEventListener('pointerdown',()=>{if(game.ambience)ambient()},{passive:true});
document.addEventListener('visibilitychange',ambient);
const hasTank=q=>!!q.all.length||!!(q.layout&&game.draft?.index!==q.idx);
const copyData=v=>JSON.parse(JSON.stringify(v));
function slotData(key){
 if(!inStorage)return null;
 try{
  const s=JSON.parse(localStorage.getItem(key));
  if(s?.v===1&&s.game&&Array.isArray(s.pools)&&Array.isArray(s.events))return s
 }catch{}
 return null
}
function loadSlot(mode,restore=false){
 SAVE=slots[mode-1];view=0;pick=-1;mag=1;room=false;document.body.classList.remove('room');
 const s=slotData(SAVE+(restore?'.previous':''))||slotData(SAVE);
 game=Object.assign(copyData(defaults),s?.game||{},{mode});
 if(!s&&mode===1)game.minutes=8*60;
 events.length=0;if(s)events.push(...s.events);
 for(let q of pools){
  const i=pools.indexOf(q);
  initTank(q,i,s?.pools[i]||((mode===1||i>=2)?{filtered:0,dirt:3,cleaned:-DAY,husks:[],all:[]}:null));

 }
 view=s?.view??0;
 if(!pools[view]||!hasTank(pools[view]))view=max(0,pools.findIndex(hasTank));
 offlineText='';if(s&&!restore)catchUp(s.at);
 if(restore)game.backup=Date.now();
 petFilter='all';sim=0;last=0;
}
function readGame(){loadSlot(1);onTitle=false;game.build=null;if(game.draft)mountDraft()}
function startMode(mode,restore=false){loadSlot(1,restore);onTitle=false;if(game.draft)mountDraft();closePanel();if(!pools.some(hasTank)||game.draft)workshop();else {panelExit();resetLens(true);refresh();save()}}
function titleScreen(){closePanel();tanks()}
const issueNames=['Tắc đầu hút','Nhiệt độ tăng','Đốm lạ trên vỏ','Rêu che mặt kính'];
const fixes=['Vệ sinh mút lọc','Cân chỉnh máy điều nhiệt','Chuyển tép sang hộp dưỡng','Vệ sinh kính và tỉa rêu'];
function ecology(q,start,away){
 if(!game.challenge&&free())q.issue=null;
 if(q.nextEvent<=game.minutes&&!q.issue&&(!free()||game.challenge)){
  let k=floor(q.nextEvent/DAY+q.idx+game.orders)%5;
  if(k===4){
   logEvent(q,'Màng vi sinh phát triển tốt. Cả đàn có thêm thức ăn.',q.nextEvent);
   q.all.forEach(o=>o.full=min(100,o.full+12))
  }else if(k===1&&q.heater||k===0&&q.filter===2){
   logEvent(q,'Thiết bị dự phòng đã giữ hồ ổn định.',q.nextEvent)
  }else{
   q.issue={k,at:q.nextEvent};
   logEvent(q,issueNames[k]+'. Mở Chăm hồ để xử lý.',q.nextEvent);
   if(!away&&view===q.idx)notify(issueNames[k]+' · Mở Chăm hồ');
   if(!away&&game.speed>1){game.speed=1;set('mult','1×')}
  }
  q.nextEvent=game.minutes+DAY*(8+q.idx)
 }



}
function pairWith(o,p){
 const q=pool();if(!o||!p||!adults(q,o).includes(p)||q.all.length>=CAP||!waterOK(q))return notify('Kiểm tra lại nước, cặp giống và chỗ trống.');
 let mom=o.female?o:p,dad=o.female?p:o;
 mom.eggs=true;mom.hatch=game.minutes+DAY*(skilled(1)?16:20);mom.mate={gen:dad.gen,breed:dad.breed,alleles:genes(dad),name:dad.name,id:dad.id,rank:dad.rank,gene:dad.gene.slice()};mark('pair');
 logEvent(q,mom.name+' và '+dad.name+' đã ghép đôi.');detail(mom.id)
}
function pedigree(o){
 const q=pool(),kin=a=>[a.mother,a.father].some(z=>z&&[o.mother,o.father,o.name+' #'+o.id].includes(z))||[o.mother,o.father].includes(a.name+' #'+a.id);
 let s=stats([['Đời','F'+o.gen],['Hoa văn',o.seedtex+'/4'],['Phẩm cấp',o.rank+'/99']])+
 '<p>'+geneText(o)+'</p><p>Mẹ · '+(o.mother||'Đàn gốc')+'<br>Bố · '+(o.father||'Đàn gốc')+'<br>Mỗi con nhận một biến thể hoa văn từ mỗi bố mẹ. Phẩm cấp có thể dao động giữa anh chị em.</p>';
 if(o.eggs)s+='<p>Đang ôm trứng · '+(o.mate?.name||'Đàn gốc')+'</p>';
 else if(!waterOK(q)||q.all.length>=CAP)s+='<p>Ổn định nước và chừa chỗ trống trước khi ghép đôi.</p>';
 else{
  let mates=adults(q,o);
  s+='<h3>Chọn bạn ghép</h3>'+(!mates.length?'<p>Cần tép khác giới khỏe, 35–299 ngày tuổi, cùng hệ và đã nghỉ sau sinh.</p>':mates.map(a=>link('mate-'+a.id,'heart',a.name+' #'+a.id,breeds[a.breed]+' · F'+a.gen+' · Phẩm cấp '+a.rank+(kin(a)?' · Có họ hàng':''),'<span class="pill">Ghép</span>')).join(''))
 }
 show('pedigree','Phả hệ · '+o.name,s+btn('pet-'+o.id,'Quay lại hồ sơ','minor line'),breeds[o.breed])
}
const lamps=['Ban ngày','Ánh trăng','Hoàng hôn','Nước biếc','Tôn màu'];
const diets=['Cám tổng hợp','Viên tảo','Cám đạm'];
const equipment=[['Lọc đáy',220000,'Giảm khoảng 33% tốc độ tích cặn'],['Lọc thùng',900000,'Giảm khoảng 61% tốc độ tích cặn, dự phòng khi tắc'],['Điều nhiệt',360000,'Tự ngăn sự cố nhiệt độ'],['Máy cho ăn',580000,'Tự bù cám khi độ no xuống thấp']];
const equipped=(q,i)=>[q.filter>=1,q.filter>=2,q.heater,q.auto][i];
function gear(){
 let q=pool();
 show('gear','Thiết bị',equipment.map(([name,cost,desc],i)=>'<div class="row">'+label(name,desc)+btn('gearbuy-'+i,equipped(q,i)?'Đã lắp':free()?'Lắp':money(cost),'minor',equipped(q,i))+'</div>').join('')+btn('shop','Về cửa hàng','minor line'),q.name+' · '+(free()?'Miễn phí':money(game.coins)))
}
function care(){
 let q=pool(),[t,p,d]=lastValues(q);
 show('care','Chăm hồ',farmMenu(q)+'<small>Bút đo · '+measuredAt(probeLog(q))+'</small><p>'+safeBand(q)+'</p>'+stats([['Nhiệt độ',t],['pH',p],['TDS',d]])+
 (q.issue?'<div class="stat"><b class="gold">'+issueNames[q.issue.k]+'</b>'+btn('repair',fixes[q.issue.k],'action line')+'</div>':'')+
 '<p>'+(q.dirt>=35?'Nước đang bẩn. Hãy thay nước. ':'')+'Cám dư · '+q.food.filter(f=>f.kind!==3).length+' phần　 Vỏ lột · '+q.husks.length+'</p>'+
 '<div class="bar">'+btn('clean','Thay 25% nước','action')+btn('vacuum','Gắp cám dư')+'</div>'+
 link('tests','drop','Đo nước','GH, KH, oxy, chất thải và lịch sử')+
 link('diet','feed','Thức ăn',diets[game.diet])+
 link('leaf','plant','Lá bàng',q.food.some(x=>x.kind===3)?'Nhấc lá ra khỏi hồ':'Đặt một lá lên nền cho tép gặm')+
 link('gear','gear','Thiết bị',['Lọc mút','Lọc đáy','Lọc thùng'][q.filter]+(q.auto?' · Cho ăn tự động':''))+
 link('lamps','sun','Đèn hồ',lamps[game.lamp])+
 link('knock','spark','Gõ nhẹ lên kính','Tép gần đó sẽ búng lùi')+link('tanks','tank','Quản lý hồ nuôi'))
}
function lampsPanel(){
 show('lamps','Ánh sáng',lamps.map((l,i)=>link('lamp-'+i,i===1?'moon':'sun',l,'',ico(game.lamp===i?'check':'right'))).join('')+'<p>Ánh sáng trưng bày áp dụng cho mọi hồ, độc lập với đồng hồ nuôi.</p>')
}
const giftPrice=o=>Math.round(priceFor(o.breed)*(o.gen?1.1+o.rank/200:.72));
const saleable=o=>!o.lock&&o.age>=35&&!o.eggs&&!o.sick&&!o.isolated;
function market(){
 const q=pool(),pay=game.lastTask!==floor(game.minutes/DAY),deal=q.all.filter(o=>saleable(o)&&o.gen>0&&o.hp>68).sort((a,b)=>b.rank-a.rank)[0];
 show('market','Chợ tép', '<p>Chọn tép trong Đàn tép để bán lẻ hoặc giao đơn đặc biệt tại đây. Tép đã khóa và tép ôm trứng luôn được giữ lại.</p>'+
 '<h3>Đơn hàng tuyển giống</h3><p>Tìm một con F1 trở lên đã trưởng thành, sức khỏe trên 68%. Thưởng thêm 35% giá bán.</p>'+
 (deal&&q.all.length>2?btn('order-'+deal.id,'Xem đơn · '+deal.name+' #'+deal.id,'action line'):'<small>Chưa có cá thể đủ điều kiện.</small>')+
 '<h3>Công việc trong ngày</h3><p>Nhận chăm bãi rêu và nhặt lá rụng cho một hồ trưng bày. Mỗi ngày làm được một lần.</p>'+
 btn('work',pay?'Chăm bãi rêu · +90.000 đ':'Đã hoàn thành','minor line',!pay)+btn('league',ico('badge')+' Thi tép cảnh','minor line')+btn('shop','Về cửa hàng','minor line'),money(game.coins))
}
const badges=[['Tép khỏe','Một cá thể trưởng thành có sức khỏe từ 95%',o=>o.hp>=95],['Hoa văn','Phẩm cấp từ 82, sức khỏe từ 85%',o=>o.rank>=82&&o.hp>=85],['Dòng thuần','Đạt đời F3 và phẩm cấp từ 70',o=>o.gen>=3&&o.rank>=70]];
function league(){
 let html='<p>Chọn một cá thể trưởng thành trong hồ hiện tại. Mỗi giải thưởng nhận một lần. Tép dự thi vẫn ở lại hồ.</p>';
 badges.forEach(([name,rule,ok],i)=>{
  let o=pool().all.filter(a=>a.age>=35&&ok(a)).sort((a,b)=>b.rank-a.rank)[0];
  html+='<div class="row">'+ico('badge')+label(name,rule)+btn('win-'+i,game.medals.includes(i)?'Đã có cúp':o?'Cử '+o.name:'Chưa đạt','minor',!o||game.medals.includes(i))+'</div>'
 });
 const targets=[['Hoàn thiện cả bốn hồ',pools.every(hasTank)],['Sưu tầm đủ 38 giống',game.discovered.length>=38],['Giành ba cúp',game.medals.length===3]];
 html+='<h3>Danh hiệu chủ trại</h3>'+targets.map(([t,ok])=>'<div class="row">'+ico(ok?'check':'clock')+t+'</div>').join('');
 if(targets.every(t=>t[1])){
  if(!game.win){game.win=true;game.coins+=1000000;logEvent(null,'Đạt danh hiệu Chủ trại SrimpViet · +1.000.000 đ')}
  html+=hero(12,'Phòng trưng bày')+'<p class="mint">Bạn đã hoàn thành hành trình Chủ trại. Bạn vẫn có thể tiếp tục nuôi và tuyển giống.</p>'
 }
 show('league','Thi tép cảnh',html+btn('shop','Về cửa hàng','minor line'),game.medals.length+'/3 cúp · '+modeName())
}
function collection(){
 const rows=breeds.map((n,i)=>'<div class="row"><canvas width="220" height="104" id="entry'+i+'"></canvas>'+label(n,(isCard(i)?'Sulawesi':'Tép lạnh')+' · '+pools.reduce((v,q)=>v+q.all.filter(o=>o.breed===i).length,0)+' con')+ico(game.discovered.includes(i)?'check':'shop')+'</div>').join('');
 show('collection','Sổ giống · '+game.discovered.length+'/38',rows+btn('league','Xem thành tựu','action line'),'SrimpViet');
 breeds.forEach((_,b)=>previewPet($('entry'+b),b))
}
function previewPet(canvas,b){
 const c=canvas.getContext('2d');c.translate(127,88);c.scale(1.58,1.58);
 let tid=b+'-1';const card=isCard(b);let tex=textures[tid]||(textures[tid]=pigment(1,card,b));
 animal(c,{tempo:1,seed:1,walk:0,stride:0,size:1,...pool().all[0],tex,breed:b,card,eggs:false,air:0,rest:0,snap:0,yaw:.1},0,185)
}
function transfer(o){
 let q=pool();if(!o||q.all.length<=2)return;
 const other=pools.find(t=>q!==t&&t.family===q.family&&t.all.length>0);
 if(!other||other.all.length>=CAP)return notify('Cần thêm một hồ cùng hệ còn chỗ.');
 recordGoal('move');q.all.splice(q.all.indexOf(o),1);Object.assign(o,{flight:null,route:0,air:0,goal:null,theta:0,x:830,y:terrain(other,0,830),v:0,snap:0});mode(o,'graze',3);other.all.push(o);
 logEvent(other,'Đón '+o.name+' từ '+q.name);if(o.id===pick)fit();closePanel();notify('Đã chuyển '+o.name+' tới '+other.name)
}
function campaignAction(a,i,v,o,q){
 const p=q.all.find(z=>z.id===currentID);
 switch(a){
 case 'home':tanks();break;
 case 'setup':expandRack();break;
 case 'family':if(o)pedigree(o);break;
 case 'mate':pairWith(p,o);break;
 case 'protect':o.lock=!o.lock;detail(o.id);break;
 case 'transfer':useTool('net');break;
 case 'filter':petFilter=v;pets();break;
 case 'sort':sortKey=sortKey==='full'?'id':'full';pets();break;
 case 'gear':gear();break;
 case 'gearbuy':if(!equipped(q,i)&&spend(equipment[i][1])){recordGoal('gear');
  if(i<2)q.filter=i+1;else if(i===2)q.heater=true;else q.auto=true;
  logEvent(q,'Lắp '+equipment[i][0]);gear()
 }break;
 case 'diet':show('diet','Thức ăn',diets.map((d,j)=>link('food-'+j,'feed',d,['Khẩu phần cơ bản','Ăn lâu hơn, hỗ trợ hồi sức','Tăng độ no nhanh hơn'][j],ico(j===game.diet?'check':'right'))).join(''));break;
 case 'food':game.diet=i;closePanel();notify('Đã chọn '+diets[i]);break;
 case 'tests':tests();break;
 case 'repair':if(q.issue){recordGoal('repair');logEvent(q,fixes[q.issue.k]+'. Đã xử lý sự cố.');q.issue=null;q.nextEvent=game.minutes+DAY*9;care();notify('Đã xử lý sự cố')}break;
 case 'leaf':
  closePanel();
  if(q.food.some(f=>f.kind===3)){q.food=q.food.filter(f=>f.kind!==3);notify('Đã nhấc lá bàng ra khỏi hồ.');break}
  if(reef||pick>=0||mag>1)fit();placeLeaf=true;notify('Chạm vị trí muốn đặt lá bàng trên nền',15000);break;
 case 'lamps':lampsPanel();break;
 case 'lamp':game.lamp=i;game.daylight=i!==1;closePanel();break;
 case 'market':market();break;
 case 'order':if(o&&saleable(o)&&o.gen>0&&o.hp>68&&q.all.length>2)show('order','Giao '+o.name+' #'+o.id+'?', '<p>Tép sẽ rời hồ sau khi xác nhận. Giá đã gồm thưởng tuyển giống và kỹ năng hiện có.</p>'+btn('ship-'+i,'Giao · '+money(orderPrice(o)),'action line')+btn('market','Giữ lại','minor line'));break;
 case 'ship':if(o&&saleable(o)&&o.gen>0&&q.all.length>2){
  const sum=orderPrice(o);game.orders++;recordGoal('order');game.coins+=sum;
  q.all.splice(q.all.indexOf(o),1);if(pick===o.id)fit();logEvent(q,'Giao đơn tuyển giống · +'+money(sum));market();notify('Đã nhận '+money(sum))
 }break;
 case 'work':if(game.lastTask!==floor(game.minutes/DAY)){game.lastTask=floor(game.minutes/DAY);game.coins+=90000;logEvent(q,'Chăm bãi rêu · +90.000 đ');market();notify('+90.000 đ')}break;
 case 'league':league();break;
 case 'collect':collection();break;
 case 'win':if(!game.medals.includes(i)&&q.all.some(z=>z.age>=35&&badges[i][2](z))){
  const pay=250000*(i+1);game.medals.push(i);recordGoal('cup');game.coins+=pay;logEvent(q,'Đạt cúp '+badges[i][0]+' · +'+money(pay));league();notify('Đạt cúp · +'+money(pay))
 }break;
 case 'off':game.off=i;speedPanel();break;
 case 'ambient':game.ambience=!game.ambience;ambient();settings();break;
 case 'issues':game.challenge=!game.challenge;settings();break;
 case 'restore':show('confirm','Khôi phục bản lưu?','<p>Trở về mốc dự phòng gần nhất. Bạn sẽ mất thay đổi sau mốc đó.</p>'+btn('loadprev','Khôi phục','action line')+btn('settings','Hủy','minor line'));break;
 case 'loadprev':startMode(game.mode,true);break
 }
}
