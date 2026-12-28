'use strict';
let modal='',currentID=0,toastID,audioCtx,prevFocus,activeTab='events',birthNotice=0,buyQty=1;
const goals=[
 ['eat','Đợi tép ăn viên cám đầu tiên',60000],['follow','Quan sát một con ở cự ly gần',40000],
 ['pic','Chụp ảnh đàn tép',50000],['clean','Thay nước cho hồ',40000],['born','Đón lứa tép đầu tiên',160000],
 ['pair','Ghép một cặp tép trưởng thành',85000],['new','Dựng xong Hồ Suối',200000]
];
const available=()=>goals.some(([key])=>game.ever[key]&&!game.gifts[key]);
function sound(drop=false){
 if(!game.volume)return;
 try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  let a=audioCtx;if(a.state==='suspended')a.resume();
  for(let i=0;i<(drop?4:1);i++){
   const t=a.currentTime+i*.09,f=drop?540+Math.random()*400:870;
   let o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);
   o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(drop?2.1:1.37),t+.06);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.039,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+.085);
   o.start(t);o.stop(t+.1)
  }
 }catch{}
}
function notify(s,ms=2650){
 clearTimeout(toastID);$('toast').textContent=s;$('toast').classList.add('on');toastID=setTimeout(()=>$('toast').classList.remove('on'),ms)
}
function set(id,v){if($(id).textContent!==v)$(id).textContent=v}
function vitals(q){
 return [num(q.temp+(q.issue?.k===1?2.5:0))+' °C',num((q.ph+floor(q.dirt/30)*.1).toFixed(1)),Math.round(q.tds)+floor(q.dirt*.18)+' ppm']
}
function status(o){if(o.sick)return diseases[o.sick][0];if(o.isolated)return 'Cách ly';if(o.meal&&o.goal?.kind===3)return 'Gặm lá bàng';return o.eggs&&o.state==='rest'?'Quạt trứng':meter[o.state]}
function readouts(){
 const q=pool(),o=selected(),v=lastValues(q);
 updateGoals();set('date',dateAt(game.minutes));set('time',timeAt(game.minutes));
 set('stable',waterOK(q)?measuredAt(probeLog(q)):'Cần chăm hồ');$('water').classList.toggle('warn',!waterOK(q));healthBadge(q);
 set('temp',v[0]);set('ph',v[1]);set('tds',v[2]);
 if(o){set('petname',o.name+' · '+breeds[o.breed]);set('doing',status(o))}
 $('journal').classList.toggle('alert',available());
 if(modal==='time')set('simtime',dateAt(game.minutes)+' · '+timeAt(game.minutes));
 if(modal==='workshop'&&game.build?.step===3&&$('content').querySelector('[data-act=step-2]'))workshop();
 if(modal==='pet'){
  let p=q.all.find(a=>a.id===currentID);
  if(p)set('current',status(p)+' · '+(p.eggs?'Ôm trứng':'Sức khỏe '+floor(p.hp)+'%'))
 }
}
function refresh(){
 set('tankTitle',pool().name);
 set('mult',game.speed+'×');$('pause').innerHTML=ico(game.paused?'play':'pause');
 $('pause').setAttribute('aria-label',game.paused?'Tiếp tục':'Tạm dừng');
 $('clock').querySelector('i').innerHTML=ico(game.daylight?'sun':'moon');
 $('track').hidden=!selected();
 $('wide').hidden=!reef&&!selected()&&mag<=1;
 if($('wide').querySelector('span'))$('wide').querySelector('span').textContent='Về mặt trước';
 else $('wide').textContent='Về mặt trước';
 for(const b of document.querySelectorAll('.money'))b.textContent=money(game.coins);
 document.querySelector('[data-act=in]').disabled=!reef&&mag>=5;
 const minus=document.querySelector('[data-act=out]');
 minus.disabled=!reef&&room;
 minus.title=mag===1?'Xem cả hồ kính':'Thu nhỏ';minus.setAttribute('aria-label',minus.title);
 readouts()
}
function show(key,title,html,sub=pool().name){
 $('toast').classList.remove('on');
 if(!modal)prevFocus=document.activeElement;
 const pos=key===modal?$('content').scrollTop:0;
 refreshScene=true;modal=key;$('modal').hidden=false;document.body.classList.add('open');$('hud').inert=true;
 $('panel').classList.toggle('setup',key==='workshop'&&!!game.build);
 $('panel').querySelector('[data-act=close]').hidden=false;set('title',title);set('eyebrow',sub);$('panel').classList.toggle('photo',key==='photo');
 $('content').innerHTML=html;$('content').scrollTop=pos;
 $('panel').querySelector('button').focus({preventScroll:true});
}
function closePanel(){
 if(!modal)return;
 
 $('panel').querySelector('[data-act=close]').hidden=false;
 refreshScene=true;$('modal').hidden=true;$('content').innerHTML='';modal='';document.body.classList.remove('open');$('hud').inert=false;
 if(prevFocus?.isConnected)prevFocus.focus({preventScroll:true});refresh();save()
}
function btn(a,t,c='minor',disabled=false){return '<button class="'+c+'" data-act="'+a+'" '+(disabled?'disabled':'')+'>'+t+'</button>'}
function label(t,s=''){return '<div class="grow"><b>'+t+'</b>'+(s?'<small>'+s+'</small>':'')+'</div>'}
function img(file,alt){return '<img src="art/'+file+'" alt="'+alt+'">'}
function hero(file,alt){return '<img class="hero" src="art/'+file+'.jpg" alt="'+alt+'">'}
function link(a,i,t,s='',suffix=ico('right')){return btn(a,(i?ico(i):'')+label(t,s)+suffix,'row')}
function stat(t,v){return '<div class="stat"><small>'+t+'</small><b>'+v+'</b></div>'}
function stats(arr){return '<div class="bar">'+arr.map(e=>stat(...e)).join('')+'</div>'}
function pets(){
 const q=pool();const tests={all:()=>true,eggs:o=>o.eggs,baby:o=>o.age<35,lock:o=>o.lock};
 const list=q.all.filter(tests[petFilter]).sort((a,b)=>a[sortKey]-b[sortKey]);
 show('pets','Đàn tép · '+q.all.length+'/'+CAP,
 '<div class="tabs">'+Object.entries({all:'Tất cả',eggs:'Trứng',baby:'Tép con',lock:'Đã khóa'}).map(([k,t])=>btn('filter-'+k,t,petFilter===k?'chosen':'')).join('')+'</div>'+
 '<div class="bar">'+btn('sort',sortKey==='id'?'Xếp theo độ no':'Xếp theo mã')+btn('collect','Sổ giống')+'</div>'+
 (list.map(o=>btn('pet-'+o.id,'<canvas width="220" height="104" id="pet'+o.id+'"></canvas>'+label(o.name+' · '+breeds[o.breed],(o.eggs?'Ôm trứng':o.age<35?'Tép con F'+o.gen:o.female?'Cái':'Đực')+' · No '+floor(o.full)+'%'+(o.lock?' · Khóa':''))+ico('right'),'row')).join('')||'<p>Không có tép thuộc nhóm này.</p>')+btn('shop','Mua thêm tép','minor line'));
 for(let o of list){
  let c=$('pet'+o.id).getContext('2d');c.translate(127,88);c.scale(1.58,1.58);animal(c,{...o,air:0,rest:0,snap:0,yaw:.1},0,185)
 }
}
const adults=(q,o)=>q.all.filter(a=>a!==o&&a.female!==o.female&&fertile(o)&&fertile(a)&&(q.family!==1||a.breed===o.breed));
function detail(id){
 const q=pool(),o=q.all.find(a=>a.id===id);if(!o)return pets();currentID=id;
 let partner=adults(q,o)[0],n=q.all.length;
 const sellPrice=giftPrice(o);
 let txt=o.eggs?'Trứng dự kiến nở vào '+dateAt(o.hatch).toLowerCase()+'.':o.age<35?'Tép còn nhỏ. Có thể ghép đôi khi đủ 35 ngày.':!partner?'Cần bạn ghép khỏe, trưởng thành.':!waterOK(q)?'Chăm hồ trước khi ghép đôi.':'Có thể ghép với '+partner.name+'.';
 show('pet',o.name+' · '+breeds[o.breed],'<div class="row"><canvas id="portrait" width="280" height="140"></canvas>'+label('#'+o.id+' · '+(o.age<35?'Tép con':o.female?'Cái':'Đực')+' · F'+o.gen,'<span id="current">'+status(o)+'</span>')+'</div>'+
 stats([['Tuổi',floor(o.age)+' ngày'],['Độ no',floor(o.full)+'%'],['Sức khỏe',floor(o.hp)+'%']])+
 lifeCard(o)+'<p>'+txt+(o.mother?' Mẹ là '+o.mother+'.':'')+'</p>'+btn('follow-'+id,ico('focus')+' Theo dõi cận cảnh','action line')+
 (o.eggs?btn('hatch-'+id,ico('fast')+' Tua tới khi nở','minor line'):'')+
 btn('family-'+id,'Phả hệ và ghép đôi','minor line')+
 '<div class="bar">'+btn('protect-'+id,o.lock?'Bỏ khóa':'Khóa giống')+btn('transfer-'+id,'Chuyển hồ','minor',n<=2)+'</div>'+
 btn('sell-'+id,'Bán · '+money(Math.round(sellPrice)),'minor line',n<=2||!saleable(o))+btn('pets','Quay lại đàn','minor line'),q.name);
 let c=$('portrait').getContext('2d');c.translate(164,107);c.scale(2,2);animal(c,{...o,air:0,rest:0,snap:0,yaw:.12},0,225);readouts()
}
function speedPanel(){
 show('time','Thời gian','<div class="row">'+ico('clock')+'<b id="simtime">'+dateAt(game.minutes)+' · '+timeAt(game.minutes)+'</b></div><div class="tabs">'+[1,5,10,30,60].map(n=>btn('rate-'+n,n+'×',game.speed===n&&!game.paused?'chosen':'')).join('')+'</div>'+
 '<p>Ở 1×, một phút thực bằng một giờ trong hồ. Tua nhanh vẫn giữ nhịp bơi tự nhiên của tép.</p>'+
 link('skip','fast','Tua thêm 1 ngày','Áp dụng cho mọi hồ')+
 link('pause',game.paused?'play':'pause',game.paused?'Tiếp tục':'Tạm dừng',game.paused?'Đồng hồ đang dừng':'Tạm dừng cả khi thoát game')+
 '<h3>Khi đóng game</h3><div class="tabs">'+[0,1,5].map(n=>btn('off-'+n,n?n+'×':'Dừng',game.off===n?'chosen':'')).join('')+'</div><p>Khi quay lại, xem thay đổi trong Nhật ký. Nút tạm dừng được ưu tiên.</p>')
}
function shop(){
 const q=pool(),left=max(0,CAP-q.all.length);
 const qtyTabs='<div class="tabs bulk">'+[1,3,5,10].map(n=>btn('qty-'+n,'×'+n+' con',buyQty===n?'chosen':'',n>left&&n>1)).join('')+'</div>';
 const rows=stock(q).map(b=>{
  const total=priceFor(b)*buyQty,canBuy=left>0&&(free()||game.coins>=total);
  return '<div class="row"><canvas id="breed'+b+'" width="220" height="104"></canvas>'+label(breeds[b],free()?'Miễn phí':money(total)+(buyQty>1?' ('+buyQty+' con)':''))+btn('buy-'+b,'Mua ×'+buyQty,'minor',!canBuy||left<buyQty)+'</div>';
 }).join('');
 show('shop','Cửa hàng','<div class="tabs">'+btn('gear','Thiết bị')+btn('market','Chợ tép')+btn('league','Thi đấu')+'</div><div class="row">'+ico('coin')+label('<span class="gold">'+money(game.coins)+'</span>',q.name+' · '+q.all.length+'/'+CAP+' con · Trống '+left+' chỗ')+'</div>'+qtyTabs+rows+
 '<p>Chỉ hiển thị giống phù hợp hệ nước. Mua nhiều con sẽ tự chia tỷ lệ đực/cái để đàn tự phối &amp; đẻ ngẫu nhiên.</p>'+btn('tanks','Quản lý hồ nuôi','minor line'),modeName());
 for(let b of stock(q))previewPet($('breed'+b),b)
}
function spend(n){
 if(free())return true;
 if(game.coins<n){notify('Chưa đủ tiền. Nhận thưởng trong Nhật ký.');return false}
 game.coins-=n;return true
}
function diary(tab){
 activeTab=tab;
 const tabs='<div class="tabs">'+['Sự kiện','Nhiệm vụ','Sổ ảnh'].map((t,i)=>btn('tab-'+i,t,tab===i?'chosen':'')).join('')+'</div>';
 let body='';
 if(tab===0)body=events.slice().sort((a,b)=>b.t-a.t).map(e=>'<div class="row">'+ico('clock')+label(e.text,dateAt(e.t)+' · '+timeAt(e.t)+' · '+(pools[e.tank]?.name||'Trại tép'))+'</div>').join('');
 if(tab===1)body=goals.map(([k,t,n])=>'<div class="row">'+ico(game.gifts[k]?'check':'badge')+label(t,'+'+money(n))+btn('reward-'+k,game.gifts[k]?'Đã nhận':'Nhận',game.ever[k]&&!game.gifts[k]?'action':'minor',!game.ever[k]||game.gifts[k])+'</div>').join('');
 if(tab===2)body='<p>Ảnh minh họa các giai đoạn nuôi tép.</p>'+[[5,'Bữa ăn của đàn Ong đỏ'],[6,'Vỏ lột sau khi thay áo'],[8,'Tép cái ôm trứng'],[9,'Tép con trên thảm rêu'],[10,'Ong đỏ trưởng thành'],[11,'Cardinal · Tép chân trắng'],[12,'Phòng nuôi nhiều hồ']].map(([i,t])=>hero(i,t)+'<small>'+t+'</small>').join('');
 const r=game.returnVisit;
 const report=r?link('report','clock','Khi bạn vắng',dateAt(r.to)+' · '+r.born+' tép mới nở · '+r.rows.length+' hồ'):'';
 show('diary','Nhật ký',tabs+report+link('quests','badge','Hành trình chủ trại','Kỹ năng, việc hôm nay và săn khoảnh khắc')+body,'SrimpViet · '+dateAt(game.minutes))
}
function settings(){
 show('settings','Cài đặt',link('screen','sun','Màu màn hình · '+document.body.dataset.display.toUpperCase(),'Chạm để đổi giữa IPS và OLED')+link('tanks','tank','Quản lý hồ',modeName())+link('ambient','waves','Tiếng nước trong hồ',game.ambience?'Đang bật':'Đang tắt')+(free()?link('issues','spark','Sự cố thiết bị và sức khỏe',game.challenge?'Đang bật':'Đang tắt'):'')+link('volume','sound','Âm thanh thao tác',game.volume?'Đang bật':'Đang tắt')+link('quality','spark','Hình ảnh',game.quality?'Chi tiết cao':'Tiết kiệm pin')+
 (document.fullscreenEnabled?link('full','focus',document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình'):'')+
 link('help','book','Cách chơi và cài trên điện thoại')+
 (location.protocol.startsWith('http')&&!window.SrimpNative?'<p id="saved">'+(offlineReady?'Đã lưu để chơi ngoại tuyến':'Đang chờ trình duyệt lưu dữ liệu ngoại tuyến.')+'</p>':'')+
 link('tanks','tank','Đổi hồ nuôi')+
 '<p>'+(inStorage?'Tự lưu trên thiết bị này.':'Trình duyệt không cho phép lưu.')+' SrimpViet 3.3.0 · '+(reef?'3D':'Chế độ nhẹ 2,5D')+' · Các thông số chỉ dùng trong game.</p>'+(slotData(SAVE+'.previous')?btn('restore','Khôi phục mốc dự phòng','minor line'):'')+
 btn('reset','Chơi lại từ đầu','minor line'),'SrimpViet')
}
function help(){
 show('help','Cách chơi','<h3>Ngắm và cho ăn</h3><p>Chọn Hồ kính để xem toàn cảnh. Kéo để xoay, kéo bằng chuột phải hoặc hai ngón để trượt. Chọn Ngắm đàn để vào lại hồ. Chạm một con tép để bám theo, chạm lần nữa để xem hồ sơ. Chạm nền hoặc nhấn Cho ăn để thả cám. Nút góc nhìn mở 5 góc máy 3D. Kéo để xoay hoặc di chuyển dọc hồ, chụm hai ngón để thu nhỏ. Nhấn biểu tượng mắt để ngắm hồ, chạm lại để hiện nút.</p><h3>Nuôi đàn</h3><p>Mở Thử thách để nhận phần thưởng và mở kỹ năng. Thử tua tới kỳ nở của Đốm trong Đàn tép. Ghép các con trưởng thành cùng dòng, giữ nước ổn định và nhận phần thưởng trong Nhật ký. Trong Chăm hồ, chọn Lá bàng rồi chạm vào nền để tạo bãi ăn. Bấm tên hồ để quản lý trại. Mở Cửa hàng để thi đấu và nhận đơn tại Chợ tép. Mỗi chế độ chơi có tiến độ riêng.</p><h3>Thiết bị</h3><p>Trên iPhone và iPad, mở trang game bằng Safari, bấm Chia sẻ rồi chọn Thêm vào Màn hình chính. Trên Android có thể dùng APK. Mỗi trình duyệt và ứng dụng giữ bản lưu riêng.</p><p>Máy tính hỗ trợ phím cách để tạm dừng, H để ngắm hồ, F để cho ăn và phím + hoặc − để đổi độ phóng đại.</p>'+btn('close','Đã hiểu','action line'),'SrimpViet')
}
function photo(){
 const src=takeShot(),awardText=photoAward();
 const mobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent);
 show('photo','Khoảnh khắc trong hồ',awardText+'<img class="hero" alt="Ảnh chụp hồ tép" id="picture" src="'+src+'">'+
 (mobile?'<p>Nhấn giữ ảnh để lưu vào thư viện.</p>':'')+
 (window.SrimpNative?btn('savePic',ico('camera')+' Lưu vào Ảnh','action line'):'<a class="action line" download="SrimpViet-'+Date.now()+'.jpg" href="'+src+'">Lưu ảnh JPEG</a>')+btn('close','Về hồ','minor line'))
}
function back(){
 if(studio){demoAction('exit');return true}
 if(game.draft&&!modal){panel('');return true}if(handMode){stopTool();return true}if(onTitle)return false;if(modal){closePanel();return true}
 if(hidden){toggleUI();return true}
 if(pick>=0||mag>1||reef?.mode===2){fit();return true}
 if(room){roomView(false);return true}
 return false
}
function action(code){if(farmAction(code))return;
 if(placeLeaf){placeLeaf=false;$('toast').classList.remove('on')}
 const [a,v]=code.split('-'),i=Number(v),q=pool(),o=q.all.find(z=>z.id===i);
 refreshScene=true;if(a!=='feed')sound();
 switch(a){
 case 'probe':case 'tube':case 'dip':case 'record':case 'sample':case 'drop':case 'shake':case 'compare':labAction(a,i);break;
 case 'quests':journeyPanel();break;
 case 'chapter':journeyAction('claim',i);break;
 case 'goal':if(v!=='claim')journeyAction(v,i);break;
 case 'screen':flipDisplay();settings();break;
 case 'studio':exhibit();return;
 case 'views':if(reef)lensMenu();break;
 case 'view':closePanel();changeLens(i);break;
 case 'close':closePanel();break;
 case 'in':zoom(.5);break;
 case 'out':zoom(-.5);break;
 case 'hide':toggleUI();break;
 case 'wide':changeLens(1);break;
 case 'next':follow(q.all[(q.all.indexOf(selected())+1)%q.all.length]);break;
 case 'detail':if(selected())detail(pick);break;
 case 'pet':detail(i);break;
 case 'follow':if(o){closePanel();follow(o)}break;
 case 'camera':photo();break;
 case 'savePic':window.SrimpNative?.savePhoto($('picture').src);break;
 case 'feed':{
  const aim=selected(),x=reef?(aim?aim.x+aim.dir*aim.size*41:reef.mode===4?reef.x+rand(-48,48):836):cam.x+rand(-.08,.08)*cam.w;
  foodAt(x,40);break
 }
 case 'pets':pets();break;
 case 'care':care();break;
 case 'clean':refill();break;
 case 'vacuum':useTool('pinch');break;
 case 'knock':{
  closePanel();effect(0);reef?.drop(reef.x);
  let nearby=q.all.filter(o=>!o.flight).sort((a,b)=>abs(a.x-(reef?.x??cam.x))-abs(b.x-(reef?.x??cam.x)));
  for(let p of nearby.slice(0,3))disperse(p,q);
  if(game.paused)notify('Tiếp tục thời gian để thấy tép phản ứng.');break
 }
 case 'light':game.daylight=!game.daylight;closePanel();break;
 case 'room':closePanel();roomView(!room);break;
 case 'tanks':tanks();break;
 case 'tank':if(pools[i]&&hasTank(pools[i])){closePanel();choose(i)}break;
 
 case 'shop':shop();break;
 case 'time':speedPanel();break;
 case 'rate':game.speed=i;game.paused=false;closePanel();break;
 case 'pause':game.paused=!game.paused;closePanel();notify(game.paused?'Đã tạm dừng':'Đã tiếp tục',1250);break;
 case 'skip':progress(DAY);closePanel();notify(dateAt(game.minutes)+' · '+timeAt(game.minutes));break;
 case 'hatch':if(o?.eggs){const hatch=o.hatch;closePanel();progress(max(0,hatch-game.minutes));fit()}break;
 case 'sell':if(o&&saleable(o)&&q.all.length>2)show('confirm','Bán '+o.name+'?','<p>'+breeds[o.breed]+' #'+i+' sẽ rời hồ. Bạn còn '+(q.all.length-1)+' con.</p>'+btn('sold-'+i,'Bán · '+money(giftPrice(o)),'action line')+btn('pet-'+i,'Giữ lại','minor line'));break;
 case 'sold':if(o&&saleable(o)&&q.all.length>2){
  q.all.splice(q.all.indexOf(o),1);let sum=giftPrice(o);game.coins+=sum;logEvent(q,'Bán '+o.name+' · +'+money(sum));if(pick===i)fit();pets();notify('Đã nhận '+money(sum))
 }break;
 case 'qty':buyQty=i||1;shop();break;
 case 'buy':{
  const want=min(buyQty,CAP-q.all.length);
  if(!game.draft&&want>0&&stock(q).includes(i)&&spend(priceFor(i)*want)){
   recordGoal('buy');
   for(let k=0;k<want;k++){
    let [r,x]=landingSpot(q,floor(rand(0,q.paths.length)),1.12);
    createPet(q,r,x,k%2,1.12,i,{age:42+floor(rand(0,18)),female:(q.all.filter(a=>a.breed===i).length+k)%5<2});
   }
   logEvent(q,'Đã thả '+want+' con '+breeds[i]+' vào hồ.');closePanel();notify('Đã thả '+want+' con '+breeds[i]+' vào hồ (giữ nguyên góc nhìn)')
  }break
 }
 case 'report':returnPanel();break;
 case 'visit':case 'newborn':revisit(i,a==='newborn');break;
 case 'diary':diary(available()?1:0);break;
 case 'tab':diary(i);break;
 case 'reward':{
  const goal=goals.find(g=>g[0]===v);
  if(goal&&game.ever[v]&&!game.gifts[v]){game.gifts[v]=1;game.coins+=goal[2];logEvent(q,'Hoàn thành nhiệm vụ · +'+money(goal[2]));diary(1);notify('+'+money(goal[2]))}break
 }
 case 'settings':settings();break;
 case 'volume':game.volume=!game.volume;sound();settings();break;
 case 'quality':game.quality=!game.quality;sizeScene();settings();break;
 case 'full':closePanel();(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('Không thể bật toàn màn hình.'));break;
 case 'help':help();break;
 case 'reset':show('confirm','Chơi lại từ đầu?','<p>Các hồ và tiến độ của chế độ '+modeName()+' sẽ bị xóa trên thiết bị này.</p>'+btn('reallyreset','Xóa bản lưu và chơi lại','action line')+btn('settings','Hủy','minor line'));break;
 case 'reallyreset':try{localStorage.removeItem(SAVE);localStorage.removeItem(SAVE+'.previous')}catch{}onTitle=true;startMode(game.mode);return;
 default:campaignAction(a,i,v,o,q);break
 }
 refresh();save()
}
document.addEventListener('click',e=>{
 if(e.target===$('modal')){closePanel();return}
 const b=e.target.closest('[data-act]');
 if(b&&!b.disabled&&loaded)action(b.dataset.act)
});
document.addEventListener('keydown',e=>{
 if(game.draft&&e.key!=='Escape')return;
 if(handMode&&e.key!=='Escape')return;if(studio){if(e.key==='Escape')demoAction('exit');else if(e.key.toLowerCase()==='h')toggleUI();return}
 if(e.key==='Escape'){back();return}
 if(modal||!loaded||onTitle||hidden&&e.key.toLowerCase()!=='h')return;
 let a={' ':'pause','h':'hide','f':'feed','+':'in','=':'in','-':'out','1':'tank-0','2':'tank-1','3':'tank-2','4':'tank-3','v':'views','j':'quests','c':'camera'}[e.key.toLowerCase()];
 if(a){e.preventDefault();action(a)}
});
let away=0,lastSave=0,lastRead=0,wall=0;
function loop(ms){
 if(!loaded)return;
 if(cvs.clientWidth!==cam.width||cvs.clientHeight!==cam.height)sizeScene();
 const delta=last?max(0,(ms-last)/1000):0;
 if(away||(delta>0&&delta<(modal?.075:game.quality?.014:.030))){requestAnimationFrame(loop);return}
 last=ms;
 if(!studio&&!game.paused&&!onTitle&&(game.draft||pools.some(hasTank))){
  progress(delta>3?delta:delta*game.speed,delta>3);
  let left=min(.2,delta);while(left>0){advance(min(left,.04));left-=.04}
 }
 if(onTitle&&!reef&&frame%2===0)advance(min(delta*1.35,.05));
 camera(min(delta,.15));
 if(refreshScene||(!modal&&(!onTitle||ms-lastRender>32))||ms-lastRender>650){
   if(reef&&!modal&&(!onTitle||studio))reef.adapt(delta);
   draw(min((ms-lastRender)/1000,.16));lastRender=ms
 }
 frame++;
 if(handMode)paintTool();if(game.draft)benchTick(delta,ms);if(ms-lastRead>360){lastRead=ms;readouts()}
 if(ms-lastSave>4000){lastSave=ms;save()}
 requestAnimationFrame(loop)
}
function suspend(){if(handMode)stopTool();
 if(!away){away=Date.now();save()}
}
function resume(){
 if(!loaded||!away)return;
 last=0;offlineText='';catchUp(away);away=0;sizeScene();refresh();save();if(offlineText)notify(offlineText,5500)
}
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',resume);
async function start(){
 displayMode();readGame();await Promise.all([...pools.map(q=>q.photo.decode()),roomPhoto.decode(),leafPhoto.decode()]);
 sizeScene();await prepareScene();loaded=true;refresh();save();$('loading').hidden=true;
 if(game.draft||!pools.some(hasTank))workshop();else if(offlineText)notify(offlineText,5600);
 requestAnimationFrame(loop);
 installWeb();
}
start().catch(e=>{console.error(e);$('loading').innerHTML='<p>Không thể tải hồ. Hãy kiểm tra kết nối rồi tải lại.</p><button class="minor" onclick="location.reload()">Tải lại</button>'})
