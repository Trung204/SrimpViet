const assert=require("node:assert/strict");
const s=new WebAssembly.Instance(new WebAssembly.Module(require("fs").readFileSync(__dirname+"/tank.wasm")),{env:{atan2f:Math.atan2}}).exports;
s.boot();s.habitat(0,16);
const pose=(type=1,dt=.04)=>s.pose(0,1,type,1,.95,0,0,6,0,0,1,.4,0,0,0,0,0,dt);
const frame=(ratio=1.78)=>{
 s.tick(.06,ratio,.05,1,0,1);
 let [x,y,z,u,v,w]=new Float32Array(s.memory.buffer,s.lens(),6);
 assert(y>=0.68 && (Math.abs(x)>26.2||Math.abs(z)>14.2||y>26.2),'camera crossed glass at '+[x,y,z]);
 assert(!s.overflow());return [x,y,z,u,v,w]
};
pose();s.selectView(0,0);s.snap();frame();
assert(s.focal()>1);
s.selectView(1,0);s.snap();const before=frame();
s.translate(.15,-.2);s.snap();const after=frame();
assert(Math.abs(after[3]-before[3])>1 && Math.abs(after[4]-before[4])>1);
for(let i=0;i<84;i++){s.orbit(.16,.06*Math.sin(i/8),1);s.magnify(Math.exp(-4*i/84));frame(.46)}
s.selectView(0,0);s.snap();
function attrs(type){pose(type);frame();const buf=new Float32Array(s.memory.buffer,s.vertices(2),s.count(2)*10);return Array.from({length:s.count(2)},(_,i)=>buf.slice(i*10,i*10+10))}
const range=(a,i)=>Math.max(...a.map(p=>p[i]))-Math.min(...a.map(p=>p[i]));
const cold=attrs(0),lake=attrs(1),lake2=attrs(1);
assert(range(lake,0)>7.1);
assert(range(lake.slice(0,4088),1)<range(cold.slice(0,4088),1)*.90);
assert(lake.filter(v=>v[9]>.93&&v[6]>.8&&v[7]<.65&&v[8]<.2).length>40);
assert(lake.filter((v,i)=>v[1]<.7&&v[6]>.84&&Math.abs(v[1]-lake2[i][1])>.04).length>20);
console.log('PASS optical clamp, rotation, pan, orange eye, shell, antennae and brushes')
