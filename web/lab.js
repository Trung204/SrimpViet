'use strict';
const assays=[
 ['NH₃ / NH₄⁺',4,[0,.1,.25,.5],['#fcf3a3','#cad867','#82b35a','#377b63']],
 ['NO₂',3,[0,.05,.2,.5],['#cdeaf7','#e3b0cc','#cc6fad','#922a61']],
 ['NO₃',5,[0,5,15,30],['#fce792','#f9af53','#e96b38','#b93634']]
];
let sample=null;
function probeLog(q){return q.logs.find(r=>r.type==='probe')}
function lastValues(q){return probeLog(q)?.values||['—','—','—']}
function measuredAt(r){return r?dateAt(r.at)+' · '+timeAt(r.at):'Chưa đo'}
function safeBand(q){
 return q.family===2?'Neo · 20–27 °C · pH 6,5–8 · TDS 150–280 ppm':q.family===1?'Sulawesi · 27–29 °C · pH 7,5–8,5 · TDS 120–220 ppm':'Caridina · 20–24 °C · pH 5,5–6,5 · TDS 100–150 ppm'
}
function tests(){
 sample=null;
 const q=pool(),[t,p,d]=lastValues(q),last=probeLog(q);
 const history=q.logs.map(r=>'<div class="row">'+(Array.isArray(r)?label('Ngày '+r[0]+' · Bản cũ',r.slice(1,4).join(' · ')):label(measuredAt(r),r.type==='probe'?r.values[0]+' · pH '+r.values[1]+' · '+r.values[2]:assays[r.index][0]+' · '+num(r.reading)+' mg/L'))+'</div>').join('');
 show('tests','Đo nước','<small>Vùng an toàn</small><p>'+safeBand(q)+'</p><h3>Bút đo · '+measuredAt(last)+'</h3>'+stats([['Nhiệt độ',t],['pH',p],['TDS',d]])+
 link('probe','waves','Bút đo đa năng','Đo nhiệt độ, pH và TDS')+
 '<h3>Bộ nhỏ giọt</h3>'+assays.map(([name,n],i)=>{
   const r=q.logs.find(x=>x.index===i);
   return link('tube-'+i,'drop',name+(r?' · '+num(r.reading)+' mg/L':''),measuredAt(r))
 }).join('')+
 '<h3>Độ cứng và oxy</h3>'+stats([['GH',last?last.gh+' °dH':'—'],['KH',last?last.kh+' °dH':'—'],['Oxy',last?last.oxygen+' mg/L':'—']])+
 '<h3>Nhật ký đo</h3>'+history+btn(game.draft?'close':'care',game.draft?'Trở về hồ':'Về chăm hồ','minor line'),q.name);
}
function labAction(a,i){
 const q=pool();
 if(a==='probe'||a==='tube'){
  if(a==='tube'&&!assays[i])return;
  sample={q,index:a==='probe'?-1:i,count:0,ready:false,required:assays[i]?.[1]};
 }else if(!sample||sample.q!==q||modal!=='sample')return;
 const s=sample;
 function record(data){
  const r={...data,at:s.at};
  q.logs.unshift(r);
  // Keep the latest measurement of each substance even after repeated tests.
  const seen=new Set();
  q.logs=q.logs.filter((e,j)=>{const k=e.type==='probe'?'probe':e.index;const keep=j<7||k!==undefined&&!seen.has(k);seen.add(k);return keep});
  if(game.draft)game.draft.tests[data.type==='probe'?'probe':data.index]=game.draft.days;
  recordGoal('test');readouts();tests();save();
 }
 const back=btn('tests','Về bộ đo','minor line');
 if(s.index===-1){
  if(a==='dip'&&!s.ready){
   Object.assign(s,{ready:true,at:game.minutes,values:vitals(q),gh:careState(q).gh,kh:q.family?4:1,oxygen:q.issue?.k===0?'4,1':'7,5'});
  }
  if(a==='record'&&s.ready){
    const {values,gh,kh,oxygen}=s;
    return record({type:'probe',values,gh,kh,oxygen})
  }
  const result=s.ready?stats([['Nhiệt độ',s.values[0]],['pH',s.values[1]],['TDS',s.values[2]]]):'';
  return show('sample','Bút đo đa năng','<div class="probe '+(s.ready?'wet':'')+'"><i></i></div>'+result+'<p>'+safeBand(q)+'</p>'+btn(s.ready?'record':'dip',s.ready?'Ghi kết quả':'Nhúng bút vào nước','action line')+back)
 }
 const [name,n,scale,colors]=assays[s.index];
 if(a==='sample'&&!s.ready){
   const d=q.dirt,cycle=game.draft&&reading(game.draft);
   s.match=s.index===0?(d<60?0:d<75?1:d<90?2:3):s.index===1?(d<40?0:d<64?1:d<80?2:3):(d<4?0:d<24?1:d<52?2:3);
   if(cycle){const raw=[cycle.nh,cycle.no,cycle.nitrate][s.index];s.match=scale.reduce((best,n,j)=>n<=raw?j:best,0)}
   s.at=game.minutes;s.ready=true;
 }
 if(a==='drop'&&s.ready&&!s.shaken&&s.count<n)s.count++;
 if(a==='shake'&&s.count===n)s.shaken=true;
 if(a==='compare'&&s.shaken){
   if(i===s.match)return record({type:'tube',reading:scale[i],index:s.index});
   s.wrong=true
 }
 const tint=s.shaken?colors[s.match]:s.ready?'#97cad7':'transparent';
 const choice=scale.map((v,j)=>btn('compare-'+j,'<i style="background:'+colors[j]+'"></i>'+num(v),'minor swatch')).join('');
 show('sample',name,'<div class="vial '+(s.shaken?'shaken':'')+'"><i style="background:'+tint+'"></i></div>'+
 (s.shaken?'<p>'+(s.wrong?'Màu chưa khớp. Thử lại nhé.':'Chọn màu trùng với ống mẫu (mg/L).')+'</p><div class="bar">'+choice+'</div>':
 '<p>Định lượng trong game · '+s.count+'/'+n+' giọt</p>'+
 (!s.ready?btn('sample','Lấy mẫu nước','action line'):s.count<n?btn('drop','Nhỏ một giọt','action line'):btn('shake','Lắc ống nghiệm','action line')))+back)
}
