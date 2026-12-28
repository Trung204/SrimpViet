const fs=require("fs"),assert=require("assert");
const sim=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(__dirname+"/tank.wasm")),{env:{atan2f:Math.atan2}}).exports;
sim.boot();
const stats=()=>[0,1,2,3,4].map(i=>[sim.count(i),sim.elements(i)/3]);
function run(k,count=24){
 for(let i=0;i<count;i++)sim.pose(i,i+1,i%12,i%4,.85,1,(i-12)*1.22,6,0,.2,.95,2,.5,.2,1,0,0,.016);
 sim.tick(.016,1.6,.016,count,0,1);
 for(let i=0;i<4;i++)sim.edible(i,6,1,.7,i);
 for(let i=0;i<24;i++)sim.husk(i,7,1,1);
 assert.strictEqual(sim.overflow(),0);
}
for(let i=0;i<8;i++){
 sim.habitat(i%4,i<4?14:30);sim.selectView(0,0); run(i);
 console.log(i,stats());
 for(let k=0;k<5;k++){
  sim.selectView(k,0);sim.snap();run(k);
  for(let j=0;j<5;j++){
   const values=new Float32Array(sim.memory.buffer,sim.vertices(j),sim.count(j)*10);
   if(j!==0||k===0)assert(values.every(Number.isFinite));
   const index=new Uint32Array(sim.memory.buffer,sim.tris(j),sim.elements(j));
   if(j!==0||k===0)assert(index.every(a=>a<sim.count(j)));
  }
 }
}
for(let k=0;k<5;k++){
 sim.selectView(k,0);sim.snap();run(k);
 const start=performance.now();
 for(let i=0;i<100;i++)run(k);
 console.log('Camera',k,'24 shrimp, simulation and geometry ms/frame',((performance.now()-start)/100).toFixed(2));
}
