'use strict';
// Progress belongs to a play slot. All deadlines use aquarium days, including fast forward and offline time.
const chapters=[
 ['Bữa ăn đầu tiên','Chạm một con tép để theo dõi rồi cho ăn. Đợi tép tìm thấy cám.',[['follow','Ngắm cận cảnh'],['eat','Tép ăn cám']],125000],
 ['Hồ nước trong','Đo nước, thay nước và lắp một thiết bị để bảo vệ đàn.',[['test','Đo nước'],['clean','Thay 25% nước'],['gear','Nâng cấp thiết bị']],210000],
 ['Thế hệ mới','Đón tép con, rồi ghép một cặp trưởng thành cùng dòng.',[['born','Lứa đầu nở'],['pair','Ghép đôi']],330000],
 ['Hai miền nước','Nuôi được cả tép lạnh và Sulawesi, mỗi hệ ở hồ riêng.',[['cold','Hồ tép lạnh'],['lake','Hồ Sulawesi'],['album','Chụp 2 dòng tép',2]],420000],
 ['Chọn giống','Chuyển một con sang hồ cùng hệ và giao đơn tép tự nhân giống.',[['move','Chuyển hồ'],['order','Giao đơn tuyển giống']],550000],
 ['Nhà sưu tầm','Mở cả bốn hồ và sưu tầm đủ các dòng tép.',[['ponds','Hồ đang hoạt động',4],['types','Dòng đã nuôi',38]],700000],
 ['Triển lãm toàn quốc','Đạt đủ ba cúp và ghi lại ít nhất sáu dòng tép khác nhau.',[['cups','Cúp đã giành',3],['album','Dòng đã chụp',6]],1000000]
];
const perks=[
 ['Lọc sinh học','Cặn tích chậm hơn 30% ở cả bốn hồ.'],
 ['Vườn ươm','Thời gian ấp của các cặp ghép mới giảm từ 20 xuống 16 ngày.'],
 ['Chuyên gia tuyển giống','Nhận thêm 20% khi giao đơn ở Chợ tép.']
];
function journey(){
 if(!game.journey)game.journey={step:0,seen:{...game.ever},album:[],tokens:0,skills:[],daily:0,chosen:-1,completed:-1};
 return game.journey
}
const skilled=i=>!!game.journey?.skills?.includes(i);
const orderPrice=o=>Math.round(giftPrice(o)*1.35*(skilled(2)?1.2:1));
function recordGoal(key){
 if(!game.mode||onTitle)return;
 const j=journey();j.seen[key]=(Number(j.seen[key])||0)+1;
 if(key==='pic'&&selected()){
  const o=selected();
  if(!j.album.includes(o.breed))j.album.push(o.breed);
  if(o.eggs)j.seen.eggpic=1;
 }
 if(key==='test'||key==='clean'||key==='pic'||key==='eat'){
  const d=floor(game.minutes/DAY);
  if(j.day!==d){j.day=d;j.done=[]}
  if(!j.done.includes(key))j.done.push(key);
 }
}
function valueOfGoal(k){
 const j=journey();
 switch(k){
  case 'cold':return +pools.some(q=>q.all.length&&q.family===0);
  case 'lake':return +pools.some(q=>q.all.length&&q.family===1);
  case 'album':return j.album.length;
  case 'ponds':return pools.filter(hasTank).length;
  case 'types':return game.discovered.length;
  case 'cups':return game.medals.length;
  case 'gear':return Math.max(j.seen.gear||0,+pools.some(q=>q.filter||q.heater||q.auto));
  default:return Number(j.seen[k]||0)
 }
}
function completeChapter(){
 const c=chapters[journey().step];
 return !!c&&c[2].every(([k,_,n])=>valueOfGoal(k)>=(n||1))
}
const chores=[['Vệ sinh hồ','Đo nước và thay 25% nước',['test','clean']],['Giờ ăn của đàn','Đợi tép ăn, rồi chụp ảnh hồ',['eat','pic']],['Góc quan sát','Đo nước và chụp ảnh hồ',['test','pic']]];
function taskToday(){
 const j=journey(),day=floor(game.minutes/DAY),[name,tip,targets]=chores[day%chores.length];
 const count=targets.filter(a=>j.day===day&&j.done.includes(a)).length;
 return {day,name,tip,count,ready:count===targets.length&&j.completed!==day}
}
function updateGoals(){
 const j=journey();set('level',String(min(7,j.step+1)));
 $('quests').classList.toggle('ready',completeChapter()||taskToday().ready||j.tokens>0);
 if(modal==='quests'){
   const status=goalState();if(status!==lastGoals)journeyPanel()
 }
}
let lastGoals='';
function goalState(){
 const j=journey(),d=taskToday();
 return JSON.stringify([j.step,j.tokens,j.skills,d.day,j.completed,d.count,j.album,chapters[j.step]?.[2].map(t=>valueOfGoal(t[0]))])
}
function progressBar(v,n){
 return '<div class="progress"><div style="width:'+min(100,v*100/n)+'%"></div></div>'
}
function journeyPanel(){
 const j=journey(),c=chapters[j.step],d=taskToday();
 lastGoals=goalState();
 let html=c?'<div class="chapter"><small>CHẶNG '+(j.step+1)+' / '+chapters.length+'</small><h2>'+c[0]+'</h2><p>'+c[1]+'</p>'+
 c[2].map(([k,t,n=1])=>{const v=Math.min(n,valueOfGoal(k));return '<div class="goalrow">'+(v===n?ico('check'):ico('badge'))+'<span>'+t+'</span><b>'+v+' / '+n+'</b></div>'+progressBar(v,n)}).join('')+
 btn('chapter-'+j.step,'Nhận '+money(c[3])+(j.step<3?' và 1 điểm kỹ năng':''),'action line',!completeChapter())+'</div>':
 '<div class="chapter">'+ico('badge')+'<h2>Chủ trại xuất sắc</h2><p>Hoàn tất cả 7 chặng. Tiếp tục xây bộ ảnh và chăm các thế hệ mới.</p></div>';
 html+='<h3>Việc hôm nay · '+dateAt(game.minutes)+'</h3><div class="row">'+label(d.name,d.tip+' · '+d.count+'/2')+btn('goal-daily',j.completed===d.day?'Đã nhận':'+65.000 đ',d.ready?'action':'minor',!d.ready)+'</div>';
 html+=link('goal-hunt','camera','Săn khoảnh khắc',j.album.length+'/38 dòng · Tép ôm trứng '+(j.seen.eggpic?'✓':''));
 html+='<h3>Kỹ năng trại · '+j.tokens+' điểm</h3><p>Mỗi chặng trong ba chặng đầu tặng một điểm. Chọn nâng cấp bạn muốn dùng trước.</p>';
 html+=perks.map(([t,s],i)=>'<div class="row">'+label(t,s)+btn('goal-'+i,skilled(i)?'Đã mở':'1 điểm',skilled(i)||!j.tokens?'minor':'action',skilled(i)||!j.tokens)+'</div>').join('');
 show('quests','Hành trình chủ trại',html,modeName()+' · '+money(game.coins))
}
function hunt(){
 const j=journey();
 const expression=[['Trứng hổ phách','Tép đang ôm trứng'],['Lứa con đầu','Tép con dưới 35 ngày'],['Bữa tiệc','Tép đang ăn cám hoặc lá'],['Lướt qua dòng nước','Tép đang bơi']];
 let html='<p>Chạm để theo dõi đúng cá thể và bấm máy ảnh vào đúng lúc. Mỗi khoảnh khắc mới nhận 95.000 đ. Mỗi dòng chụp lần đầu nhận 25.000 đ.</p>';
 html+=expression.map(([n,tip],i)=>'<div class="row">'+ico(j.seen['moment'+i]?'check':'camera')+label(n,tip)+'</div>').join('');
 html+='<h3>Bộ ảnh · '+j.album.length+'/38</h3>'+progressBar(j.album.length,38)+breeds.map((name,i)=>'<div class="row">'+ico(j.album.includes(i)?'check':'focus')+label(name,isCard(i)?'Sulawesi':'Tép lạnh')+'</div>').join('');
 show('hunt','Săn khoảnh khắc',html+btn('quests','Trở về hành trình','minor line')+btn('pets','Chọn cá thể','action line'),'Phòng ảnh')
}
function photoAward(){
 const j=journey(),o=selected();
 if(!o){mark('pic');return ''}
 let sum=j.album.includes(o.breed)?0:25000;
 [o.eggs,o.age<35,o.meal,o.state==='swim'].forEach((yes,i)=>{
   if(yes&&!j.seen['moment'+i]){sum+=95000;j.seen['moment'+i]=1}
 });
 mark('pic');
 if(sum>0){award(sum,'Chụp ảnh '+breeds[o.breed]);return '<p class="mint">Ảnh mới · '+breeds[o.breed]+' · +'+money(sum)+'</p>'}
 return ''
}
function award(amount,label){
 game.coins+=amount;logEvent(pool(),label+' · +'+money(amount));effect(2)
}
function journeyAction(v,i){
 const j=journey(),d=taskToday();
 if(v==='hunt')return hunt();
 if(v==='claim'&&j.step===i&&completeChapter()){
  const c=chapters[j.step++];if(j.step<=3)j.tokens++;
  award(c[3],c[0]);notify('Hoàn thành '+c[0]+' · +'+money(c[3]))
 }else if(v==='daily'&&d.ready){
  j.completed=d.day;j.daily++;award(65000,d.name);notify('Đã nhận 65.000 đ')
 }else if(v===String(i)&&Number.isInteger(i)&&perks[i]&&!skilled(i)&&j.tokens>0){
  j.tokens--;j.skills.push(i);logEvent(pool(),'Mở kỹ năng '+perks[i][0]);notify('Đã mở '+perks[i][0]);effect(2)
 }
 journeyPanel()
}

// Only the latest substantial absence belongs in the diary shortcut.
// Store IDs so a sale, later litter or a change in sort order cannot select another animal.
function returnPanel(){
 const r=game.returnVisit;
 if(!r)return diary(0);
 let html=stats([['Trong hồ',num((r.elapsed/DAY).toFixed(1))+' ngày'],['Mới nở',r.born+' con'],['Cần chăm',r.rows.filter(row=>!row.ok).length+' hồ']]);
 html+='<p>'+dateAt(r.from)+' · '+timeAt(r.from)+' → '+dateAt(r.to)+' · '+timeAt(r.to)+'</p>';
 for(const row of r.rows){
  const q=pools[row.index];
  if(!q?.all.length)continue;
  const child=q.all.find(o=>row.newborn.includes(o.id));
  const detail=row.count+' con'+(row.newborn.length?' · '+row.newborn.length+' mới nở':'')+' · Độ no TB '+row.full+'%';
  html+='<section class="returnTank"><div class="row">'+img(q.file,q.name)+label(q.name,detail)+'<i class="'+(row.ok?'mint':'gold')+'">'+ico(row.ok?'check':'drop')+'</i></div>'+
   (row.ok?'':'<small class="gold">'+(row.issue>=0?issueNames[row.issue]:'Nước cần được thay')+'</small>')+
   '<div class="bar">'+(child?btn('newborn-'+q.idx,ico('focus')+' Xem tép con','action'):'')+
   btn('visit-'+q.idx,waterOK(q)?'Vào hồ':'Chăm ngay','minor')+'</div></section>';
 }
 show('report','Khi bạn vắng',html+btn('tab-0','Về Nhật ký','minor line'),'Báo cáo gần nhất · '+modeName());
}
function revisit(index,newborn){
 const q=pools[index],row=game.returnVisit?.rows.find(item=>item.index===index);
 if(!row||!q?.all.length)return;
 const child=q.all.find(o=>row.newborn.includes(o.id));
 closePanel();choose(index);
 if(newborn&&child)follow(child);
 else if(!waterOK(q))care();
}
