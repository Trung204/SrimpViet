import * as THREE from 'three';
import * as S from './Shaders.js';
import wasmURL from './tank.wasm';
import rewardURL from '../Content/Audio/Reward.wav';
import tapURL from '../Content/Audio/Tap.wav';
import flakesURL from '../Content/Audio/Flakes.wav';

const buffer=async url=>{
 if(url.startsWith('data:')&&url.includes(';base64,')){
  const raw=atob(url.slice(url.indexOf(',')+1));
  const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes.buffer;
 }
 return (await fetch(url)).arrayBuffer();
};
window.reefSounds=[new Audio(tapURL),new Audio(flakesURL),new Audio(rewardURL)];

window.openReef=async function(canvas,background){
 const {instance:{exports:sim}}=await WebAssembly.instantiate(await buffer(wasmURL),{env:{atan2f:Math.atan2}});
 sim.boot();
 const memory=sim.memory.buffer,at=(p,n=3)=>new Float32Array(memory,p,n);
 const display=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
 display.autoClear=false;

 const terrain=new THREE.Scene(),animals=new THREE.Scene(),end=new THREE.Scene(),rackScene=new THREE.Scene();
 const cam=new THREE.PerspectiveCamera(38,1,.046,680);
 const flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const tex=new THREE.Texture(background);tex.needsUpdate=true;
 const grain=new THREE.DataTexture(Uint8Array.from({length:256*256},()=>Math.random()*256),256,256,THREE.RedFormat);
 grain.magFilter=grain.minFilter=THREE.LinearFilter;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.needsUpdate=true;

 const u={};
 for(let [k,value] of Object.entries({tm:0,cone:.344,room:0,biome:0,jungle:tex,grain,ratio:1,axes:new THREE.Matrix3(),prawns:Array.from({length:5},()=>new THREE.Vector4()),feedPos:new THREE.Vector4()}))u[k]={value};

 const mats=['BED','PANE','ANIMAL','WATER','DROP'].map((key,i)=>{
   let clear=i===1||i===3||i===4;
   // PANE (1) uses FrontSide + separate back glass panel to eliminate double-layer overlap.
   const side=(i===1)?THREE.FrontSide:THREE.DoubleSide;
   return new THREE.ShaderMaterial({
     uniforms:u,
     defines:{[key]:1},
     side,
     transparent:clear,
     forceSinglePass:true,
     depthWrite:i!==1&&i!==4,
     vertexShader:S.vertex,
     fragmentShader:clear?S.liquid:S.solid
   });
 });

 const groups=[];
 function build(i){
    let n=[0,0,66000,0,20000][i]||sim.count(i),size=i===2||i===4?n*6:sim.elements(i);
    let g=new THREE.BufferGeometry();
    let b=new THREE.InterleavedBuffer(at(sim.vertices(i),n*10),10);
    if(i>1)b.setUsage(THREE.DynamicDrawUsage);
    for(let [name,offset] of Object.entries({position:0,normal:3,pigment:6,gloss:9})){
      g.setAttribute(name,new THREE.InterleavedBufferAttribute(b,name==='gloss'?1:3,offset));
    }
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(memory,sim.tris(i),size),1));
    if(i===2||i===4)g.index.setUsage(THREE.DynamicDrawUsage);
    let obj=new THREE.Mesh(g,mats[i]);obj.frustumCulled=false;
    obj.renderOrder=[0,5,1,3,2][i];
    (i===2?animals:terrain).add(obj);
    if(groups[i]){terrain.remove(groups[i].obj);groups[i].g.dispose()}
    groups[i]={obj,b,g,n,size};
 }
 for(let i=1;i<5;i++)build(i);

 // --- Back frosted IPS glass panel + rear-mounted filter in/out pipes + front rim ---
 const backGlassMat=new THREE.MeshBasicMaterial({color:0x222b35,side:THREE.FrontSide,depthWrite:true});
 const backGlass=new THREE.Mesh(new THREE.PlaneGeometry(52.4,28.2),backGlassMat);
 backGlass.position.set(0,12.0,-14.18);
 backGlass.renderOrder=0;
 terrain.add(backGlass);

 // Subtle rear frame edges to unmistakably anchor front vs back orientation
 const backFrameMat=new THREE.MeshBasicMaterial({color:0x32404d});
 const frontEdgeMat=new THREE.MeshBasicMaterial({color:0x9ad8dc,transparent:true,opacity:0.42,depthWrite:false});
 const frameGroup=new THREE.Group();
 const topBack=new THREE.Mesh(new THREE.BoxGeometry(52.6,0.42,0.42),backFrameMat);topBack.position.set(0,26.1,-14.18);
 const leftBack=new THREE.Mesh(new THREE.BoxGeometry(0.42,28.2,0.42),backFrameMat);leftBack.position.set(-26.2,12.0,-14.18);
 const rightBack=new THREE.Mesh(new THREE.BoxGeometry(0.42,28.2,0.42),backFrameMat);rightBack.position.set(26.2,12.0,-14.18);
 const topFront=new THREE.Mesh(new THREE.BoxGeometry(52.4,0.16,0.16),frontEdgeMat);topFront.position.set(0,26.05,14.08);
 const botFront=new THREE.Mesh(new THREE.BoxGeometry(52.4,0.22,0.22),frontEdgeMat);botFront.position.set(0,-1.8,14.08);
 frameGroup.add(topBack,leftBack,rightBack,topFront,botFront);

 // Filter pipes mounted tight against the back glass (left outflow, right intake + sponge)
 const pipeMat=new THREE.MeshBasicMaterial({color:0x78a8b4,transparent:true,opacity:0.68,depthWrite:false});
 const spongeMat=new THREE.MeshBasicMaterial({color:0x252d36});
 const outPipe=new THREE.Mesh(new THREE.CylinderGeometry(0.58,0.58,13,10),pipeMat);outPipe.position.set(-22.2,19.4,-12.5);
 const outNozzle=new THREE.Mesh(new THREE.CylinderGeometry(1.15,0.58,2.6,10),pipeMat);outNozzle.rotation.z=Math.PI/2;outNozzle.rotation.y=0.25;outNozzle.position.set(-20.4,19.8,-11.8);
 const inPipe=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.55,19,10),pipeMat);inPipe.position.set(22.2,16.5,-12.5);
 const inSponge=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.55,5.8,12),spongeMat);inSponge.position.set(22.2,8.5,-12.5);
 const airStone=new THREE.Mesh(new THREE.CylinderGeometry(0.8,0.9,0.9,10),new THREE.MeshBasicMaterial({color:0x607280}));airStone.position.set(19.2,1.6,-11.8);
 frameGroup.add(outPipe,outNozzle,inPipe,inSponge,airStone);
 terrain.add(frameGroup);

 // --- 3D Rising Bubbles (irregular stream from back-right air stone) ---
 const BUBBLE_N=48;
 const bubblePos=new Float32Array(BUBBLE_N*3);
 const bubbleMeta=Array.from({length:BUBBLE_N},(_,i)=>({
   phase:Math.random(),speed:0.14+Math.random()*0.20,drift:(Math.random()-0.5)*2.4,
   rad:0.25+Math.random()*0.9,seed:i*2.17
 }));
 const bubbleGeo=new THREE.BufferGeometry();
 bubbleGeo.setAttribute('position',new THREE.BufferAttribute(bubblePos,3));
 const bubbleMat=new THREE.PointsMaterial({color:0xd8faff,size:0.75,transparent:true,opacity:0.55,depthWrite:false,sizeAttenuation:true});
 const bubbles3D=new THREE.Points(bubbleGeo,bubbleMat);
 bubbles3D.renderOrder=4;
 terrain.add(bubbles3D);

 // --- 3D Convection Dust Motes (following filter outflow -> right -> down -> back) ---
 const MOTE_N=96;
 const motePos=new Float32Array(MOTE_N*3);
 const moteMeta=Array.from({length:MOTE_N},()=>({
   x:(Math.random()-0.5)*46,y:Math.random()*22+1,z:(Math.random()-0.5)*22,
   sp:0.65+Math.random()*1.15,ph:Math.random()*Math.PI*2
 }));
 const moteGeo=new THREE.BufferGeometry();
 moteGeo.setAttribute('position',new THREE.BufferAttribute(motePos,3));
 const moteMat=new THREE.PointsMaterial({color:0xe8f9f5,size:0.34,transparent:true,opacity:0.32,depthWrite:false,sizeAttenuation:true});
 const motes3D=new THREE.Points(moteGeo,moteMat);
 motes3D.renderOrder=4;
 terrain.add(motes3D);

 // Water pour jet
 const jet=new THREE.Mesh(new THREE.CylinderGeometry(.32,.22,1,9),new THREE.MeshBasicMaterial({color:0xa2e4ff,transparent:true,opacity:.68,depthWrite:false}));
 terrain.add(jet);jet.visible=false;

 // --- 3D Iron Rack & Shrimp Room Scene (lightweight, mobile-friendly) ---
 rackScene.background=new THREE.Color(0x1b222a);
 const rackAmbient=new THREE.AmbientLight(0xdce8f2,0.88);
 const rackKey=new THREE.DirectionalLight(0xfff5e4,1.15);rackKey.position.set(16,28,22);
 rackScene.add(rackAmbient,rackKey);

 const steelMat=new THREE.MeshStandardMaterial({color:0x2f3a44,metalness:0.6,roughness:0.42});
 const oakMat=new THREE.MeshStandardMaterial({color:0x5f4a37,roughness:0.78});
 const wallMat=new THREE.MeshStandardMaterial({color:0x222b35,roughness:0.95});
 const ledMat=new THREE.MeshBasicMaterial({color:0xf3fbff});

 const roomBackWall=new THREE.Mesh(new THREE.PlaneGeometry(110,60),wallMat);roomBackWall.position.set(0,12,-14);rackScene.add(roomBackWall);
 const roomFloor=new THREE.Mesh(new THREE.PlaneGeometry(110,70),new THREE.MeshStandardMaterial({color:0x262e36,roughness:0.9}));
 roomFloor.rotation.x=-Math.PI/2;roomFloor.position.set(0,-11,6);rackScene.add(roomFloor);

 // 4 corner steel posts (2 tiers x 2 bays)
 const rackW=30,rackH=24,rackD=11;
 for(const px of [-rackW/2,rackW/2])for(const pz of [-rackD/2,rackD/2]){
   const post=new THREE.Mesh(new THREE.BoxGeometry(0.9,rackH+6,0.9),steelMat);
   post.position.set(px,2,pz);rackScene.add(post);
 }
 // 2 shelf decks + overhead LED bars
 const shelfYs=[-4.5,6.8];
 for(const sy of shelfYs){
   const deck=new THREE.Mesh(new THREE.BoxGeometry(rackW+0.6,0.85,rackD+0.6),steelMat);
   deck.position.set(0,sy,0);rackScene.add(deck);
   const ledBar=new THREE.Mesh(new THREE.BoxGeometry(rackW-3.2,0.32,0.7),ledMat);
   ledBar.position.set(0,sy+8.8,-0.8);rackScene.add(ledBar);
 }
 const topCap=new THREE.Mesh(new THREE.BoxGeometry(rackW+0.6,0.8,rackD+0.6),steelMat);
 topCap.position.set(0,16.8,0);rackScene.add(topCap);

 // Side tool bench
 const benchTop=new THREE.Mesh(new THREE.BoxGeometry(11,0.9,8.5),oakMat);benchTop.position.set(22.5,-4.0,0);rackScene.add(benchTop);
 const benchLegL=new THREE.Mesh(new THREE.BoxGeometry(0.8,7,7.5),steelMat);benchLegL.position.set(18,-7.7,0);rackScene.add(benchLegL);
 const benchLegR=new THREE.Mesh(new THREE.BoxGeometry(0.8,7,7.5),steelMat);benchLegR.position.set(27,-7.7,0);rackScene.add(benchLegR);

 const slotPositions=[
   new THREE.Vector3(-7.4,11.0,0),
   new THREE.Vector3(7.4,11.0,0),
   new THREE.Vector3(-7.4,-0.3,0),
   new THREE.Vector3(7.4,-0.3,0)
 ];
 const slotMeshes=[];
 const slotTargets=[];
 const rackRay=new THREE.Raycaster();
 const dragPlane=new THREE.Plane(new THREE.Vector3(0,0,1),0);

 for(let s=0;s<4;s++){
   const holder=new THREE.Group();holder.position.copy(slotPositions[s]);
   const waterMat=new THREE.MeshStandardMaterial({color:0x2b6e78,transparent:true,opacity:0.55,roughness:0.2});
   const water=new THREE.Mesh(new THREE.BoxGeometry(11.6,6.8,7.4),waterMat);
   const soil=new THREE.Mesh(new THREE.BoxGeometry(11.6,1.1,7.4),new THREE.MeshStandardMaterial({color:0x362d26,roughness:0.95}));
   soil.position.y=-2.85;
   const glassEdge=new THREE.LineSegments(
     new THREE.EdgesGeometry(new THREE.BoxGeometry(11.9,7.4,7.7)),
     new THREE.LineBasicMaterial({color:0x9ae8d8})
   );
   // Mini swimming shrimp dots inside each rack tank
   const miniPts=new THREE.Points(
     new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(24*3),3)),
     new THREE.PointsMaterial({color:0xff725c,size:0.48})
   );
   holder.add(water,soil,glassEdge,miniPts);
   holder.userData={slot:s,water,waterMat,soil,glassEdge,miniPts,empty:false};
   rackScene.add(holder);
   slotMeshes.push(holder);

   const outline=new THREE.Mesh(
     new THREE.BoxGeometry(12.2,7.8,8.0),
     new THREE.MeshBasicMaterial({color:0x91f3ca,wireframe:true,transparent:true,opacity:0})
   );
   outline.position.copy(slotPositions[s]);
   rackScene.add(outline);
   slotTargets.push(outline);
 }

 // Rack camera state (only moves on user input!)
 let rackMode=false;
 const rackCam={yaw:0.18,pitch:0.12,dist:44,target:new THREE.Vector3(0,4.5,0)};
 let rackDragSlot=-1,rackHoverSlot=-1;

 // --- Locked User Camera State (single source of truth; UI NEVER forces bottom zoom!) ---
 const DEFAULT_CAM={yaw:0,pitch:0.10,dist:68,tx:0,ty:8.5,tz:0};
 const userCam={...DEFAULT_CAM,followId:-1,dragging:false};

 let drawn=0,habitatKey='',topology=-1,lastFood='';
 const tiles=[];
 function landscape(q){
   const d=q.layout;
   if(d)sim.fill(d.water/100);
   const gear=(touchDevice||!high?16:0)+q.filter+(q.heater?4:0)+(q.auto?8:0),key=q.idx+':'+gear+(d?':'+d.rev:'');
   if(key===habitatKey)return;
   habitatKey=key;
   for(const mesh of tiles){terrain.remove(mesh);mesh.geometry.dispose()}
   tiles.length=0;
   if(d){
     at(sim.levelsPtr(),405).set(d.grid);sim.beginScape(d.soil);
     for(const a of d.items)if(a.id<16||a.id>=32&&a.id<=44){
       let support=0;
       if(a.id>=36&&a.id<=38)for(const base of d.items){
        if(base.id<32||base.id>35)continue;
        const dist=Math.hypot(base.x-a.x,base.z-a.z)/base.size;
        if(dist<2.7)support=Math.max(support,base.size*(base.id<34?.8+(base.id===33?4.25:2.79)*Math.sqrt(1-(dist/2.7)**2):1.05));
       }
       sim.place(a.id,a.x,a.z,a.angle,a.size,a.seed,support)
     }
   }else sim.habitat(q.idx,gear);
   u.biome.value=d?+(q.family===1):q.idx%2;
   build(0);
   if(d)return;
   const {obj,g,b}=groups[0],index=g.index.array;
   terrain.remove(obj);
   const buckets=new Uint16Array(index.length/3),sizes=new Uint32Array(800);
   for(let f=0,j=0;f<index.length;f+=3,j++){
      const p=index[f]*10;
      const cell=Math.max(0,Math.min(799,Math.floor((b.array[p]+30)/5)+Math.floor((b.array[p+2]+20)/5)*12+Math.floor((b.array[p+1]+25)/8)*96));
      buckets[j]=cell;sizes[cell]+=3;
   }
   const arrays=Array.from(sizes,n=>new Uint32Array(n));sizes.fill(0);
   for(let f=0,j=0;f<index.length;f+=3,j++){
     const cell=buckets[j],list=arrays[cell],start=sizes[cell];
     list[start]=index[f];list[start+1]=index[f+1];list[start+2]=index[f+2];sizes[cell]+=3;
   }
   for(let key=0;key<arrays.length;key++){
     if(!sizes[key])continue;
     const part=new THREE.BufferGeometry();
     for(let name in g.attributes)part.setAttribute(name,g.attributes[name]);
     part.setIndex(new THREE.BufferAttribute(arrays[key],1));
     let box=new THREE.Box3(),p=new THREE.Vector3();
     for(let i of arrays[key])box.expandByPoint(p.fromArray(b.array,i*10));
     part.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
     const mesh=new THREE.Mesh(part,mats[0]);terrain.add(mesh);tiles.push(mesh);
   }
 }

 const touchDevice=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
 const rt=new THREE.WebGLRenderTarget(1,1,{samples:0,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType),minFilter:THREE.LinearMipMapLinearFilter,generateMipmaps:true});
 const gl=display.getContext();
 const subject=new THREE.WebGLRenderTarget(1,1,{samples:Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),generateMipmaps:false});
 u.sceneryDepth={value:rt.depthTexture};
 u.viewport={value:new THREE.Vector2()};
 const later={subject:{value:subject.texture},oled:{value:0},optics:{value:1},frame:{value:rt.texture},depth:{value:rt.depthTexture},px:{value:new THREE.Vector2()},focus:{value:68},macro:{value:0},tm:u.tm,lighting:{value:new THREE.Vector3(1,1,1)},haze:{value:0},economy:{value:0}};
 function plane(sc,fs,uniforms){
   const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,vertexShader:S.bgVertex,fragmentShader:fs}));
   m.frustumCulled=false;sc.add(m);
 }
 plane(terrain,S.bg,u);terrain.children[terrain.children.length-1].renderOrder=-1;
 plane(end,S.post,later);

 let w=0,h=0,quality=1,high=true,mode=1,frames=0,seconds=0,low=false;
 const focus=new THREE.Vector3(),node=new THREE.Vector3(),lensPoints=[],ray=new THREE.Raycaster();
 const lamps=[[1.065,1.057,1.05],[.58,.76,1.0],[1.15,.91,.71],[.88,1.055,1.16],[1.16,1.02,1.095]];
 const toX=x=>(x-836)*.0285, toZ=i=>[6.10,8.74,4.55,7.42,5.45,9.57,3.71][i]||6.1;
 const limit=(x,min,max)=>Math.min(max,Math.max(min,x));

 function resize(full=high){
    if(full!==high){quality=1;frames=0;seconds=0}
    high=full;
    w=canvas.clientWidth||innerWidth;h=canvas.clientHeight||innerHeight;
    cam.aspect=w/h;u.ratio.value=w/h;
    const pixels=(touchDevice?1210000:2200000)*(high?1:.52);
    const dpr=Math.min(devicePixelRatio*(touchDevice?1:1.03),2,Math.sqrt(pixels/(w*h)))*(high?Math.max(.88,quality):quality);
    let width=Math.max(2,Math.round(w*dpr)),height=Math.max(2,Math.round(h*dpr));
    if(canvas.width!==width||canvas.height!==height)display.setSize(width,height,false);
    const rw=Math.max(2,Math.round(width*quality)),rh=Math.max(2,Math.round(height*quality));
    rt.setSize(rw,rh);subject.setSize(width,height);u.viewport.value.set(width,height);
    later.px.value.set(1/rw,1/rh);
    low=!high||quality<.79;
    later.economy.value=low?1:0;
 }
 function adapt(elapsed){
    if(elapsed<=0)return;elapsed=Math.min(.24,elapsed);
    seconds+=elapsed;frames++;
    if(seconds<1.65||frames<12)return;
    const fps=frames/seconds,prev=quality;
    if(fps<(high?37:23))quality=Math.max(.60,quality-(fps<22?.16:.09));
    if(fps>(high?54:29)&&quality<1)quality=Math.min(1,quality+.045);
    if(prev!==quality)resize();
    frames=seconds=0;
 }

 function front(){
   rackMode=false;
   mode=1;
   userCam.followId=-1;
   const asp=Math.max(0.55,(w||innerWidth)/Math.max(1,(h||innerHeight)));
   // Frame tank to fill ~65-75% of viewport cleanly from the front glass.
   userCam.yaw=0;
   userCam.pitch=0.10;
   userCam.dist=limit(asp<1?98:68/Math.min(1.12,asp*0.85),56,112);
   userCam.tx=0;userCam.ty=8.5;userCam.tz=0;
   scaleNow=1;
 }
 let scaleNow=1;
 function select(k,index=0,instant=false){
    // Only follow modes (0, 3) change camera automatically; all UI resets keep front/user view!
    mode=k;
    if(k===1||k===4){
      if(instant)front();
      userCam.followId=-1;
    }else if(k===2){
      userCam.yaw=0;userCam.pitch=0.78;userCam.dist=52;userCam.tx=0;userCam.ty=22;userCam.tz=0;
      userCam.followId=-1;
    }else if(k===0||k===3){
      userCam.followId=index;
      userCam.dist=Math.min(userCam.dist,24);
    }
    sim.selectView(k,Math.max(0,index));
    if(instant)sim.snap();
 }

 function update(i,vertices,indices){
    const {g,b}=groups[i];
    g.setDrawRange(0,sim.elements(i));
    if(vertices&&sim.count(i)){
       b.clearUpdateRanges();b.addUpdateRange(0,sim.count(i)*10);b.needsUpdate=true;
    }
    if(indices&&sim.elements(i)){
       g.index.clearUpdateRanges();g.index.addUpdateRange(0,sim.elements(i));g.index.needsUpdate=true;
    }
 }

 function tickParticles(t){
   const bAttr=bubbleGeo.getAttribute('position');
   for(let i=0;i<BUBBLE_N;i++){
     const m=bubbleMeta[i];
     const life=(m.phase+t*m.speed)%1;
     const y=2.0+life*23.5;
     const x=19.2+Math.sin(t*2.1+m.seed+life*5.2)*m.rad+life*m.drift*0.65;
     const z=-11.6+Math.cos(t*1.8+m.seed)*0.8;
     bAttr.setXYZ(i,x,y,z);
   }
   bAttr.needsUpdate=true;

   const mAttr=moteGeo.getAttribute('position');
   for(let i=0;i<MOTE_N;i++){
     const m=moteMeta[i];
     // Convection loop: left->right near top, right->left near bottom.
     const flowDir=m.y>11?1:-0.65;
     m.x+=flowDir*m.sp*0.035;
     if(m.x>24)m.x=-24;if(m.x<-24)m.x=24;
     const y=m.y+Math.sin(t*0.7+m.ph)*0.45;
     const z=m.z+Math.cos(t*0.5+m.ph)*0.35;
     mAttr.setXYZ(i,m.x,y,z);
   }
   mAttr.needsUpdate=true;
 }

 function updateRackVisuals(poolsRef,rackState,t){
   const slots=rackState?.slots||[0,1,2,3];
   const cap=rackState?.capacity||1;
   for(let s=0;s<4;s++){
     const mesh=slotMeshes[s];
     if(s===rackDragSlot)continue;
     mesh.position.copy(slotPositions[s]);
     const id=slots[s],q=poolsRef?.[id];
     const has=q&&(q.all.length>0||(q.layout&&window.draftIndex!==q.idx));
     const unlocked=s<cap;
     mesh.visible=unlocked;
     if(!unlocked)continue;
     const {water,soil,waterMat,glassEdge,miniPts}=mesh.userData;
     water.visible=!!has;soil.visible=!!has;miniPts.visible=!!has;
     if(has){
       const col=q.family===1?0x276e8a:q.family===2?0x2c7d70:0x2b6e5e;
       waterMat.color.setHex(col);
       waterMat.opacity=0.45+0.20*Math.min(1,(q.layout?.water??100)/100);
       const alert=q.all.some(o=>o.sick)||q.farm?.fault;
       glassEdge.material.color.setHex(alert?0xff8c52:0x91f3ca);
       const pAttr=miniPts.geometry.getAttribute('position');
       const n=Math.min(24,q.all.length);
       for(let i=0;i<24;i++){
         if(i<n){
           pAttr.setXYZ(i,Math.sin(t*0.9+i*1.7)*4.8,-1.8+Math.abs(Math.sin(t*0.6+i*2.1))*3.4,Math.cos(t*0.8+i*1.3)*2.5);
         }else pAttr.setXYZ(i,999,999,999);
       }
       pAttr.needsUpdate=true;
       miniPts.material.color.setHex(q.family===1?0xff5b4a:0xf2e3c6);
     }else{
       glassEdge.material.color.setHex(0x607280);
     }
     slotTargets[s].material.opacity=(s===rackHoverSlot&&rackDragSlot>=0)?0.85:0;
   }
 }

 function renderRack(poolsRef,rackState,dt){
   if(!w||canvas.clientWidth!==w||canvas.clientHeight!==h)resize(high);
   const t=sim.seconds()+dt;
   updateRackVisuals(poolsRef,rackState,t);
   const cp=Math.cos(rackCam.pitch);
   cam.fov=40;
   cam.position.set(
     rackCam.target.x+Math.sin(rackCam.yaw)*cp*rackCam.dist,
     rackCam.target.y+Math.sin(rackCam.pitch)*rackCam.dist,
     rackCam.target.z+Math.cos(rackCam.yaw)*cp*rackCam.dist
   );
   cam.lookAt(rackCam.target);
   cam.clearViewOffset();
   cam.updateProjectionMatrix();cam.updateMatrixWorld();
   display.setRenderTarget(null);
   display.clear();
   display.render(rackScene,cam);
 }

 function render(q,game,index,dt,home=false){
    if(rackMode)return renderRack(window.poolsRef,game.rack,dt);
    if(!w||game.quality!==high||canvas.clientWidth!==w||canvas.clientHeight!==h)resize(game.quality);
    landscape(q);
    jet.visible=!!q.layout&&q.layout.water<100&&!!window.pourActive;
    if(jet.visible){const level=q.layout.water*.23;jet.position.set(0,(level+34)*.5,0);jet.scale.set(window.pourActive/15,34-level,window.pourActive/15)}
    const all=home?q.all.slice(0,1):q.all,watch=Math.max(0,index),modeMacro=mode===0||mode===3;
    const clock=game.paused&&!home?0:Math.min(.15,dt);
    for(let i=0;i<all.length;i++){
       const o=all[i], f=o.flight;sim.condition(i,+!!o.female,o.sick||0);
       let z=toZ(o.route),lift=0;
       if(f&&o.state==='swim'){
          let k=limit(o.timer/f.duration,0,1);
          k=f.leap?1-(1-k)**3:k*k*(3-2*k);
          z+=(toZ(f.route)-z)*k;
          lift=Math.sin(k*Math.PI)*(f.leap?1.2:Math.min(f.height*.017,3.4));
       }
       const hero=home&&i===watch;
       sim.pose(i,o.id,o.breed,o.seedtex,o.rank*.01,o.eggs?1:0,hero?0:toX(o.x),hero?6:z,hero?0:lift,
            hero?.08:o.yaw,hero?1.0:o.size*.955,o.walk,o.stride,o.snap||0,o.meal?2:lift>.1?3:o.state==='walk'?1:0,o.rest||0,o.groom||0,clock);
    }
    sim.tick(Math.min(dt,.12),w/h,clock,all.length,watch,high?1:0);
    if(!home)for(const f of q.food)sim.edible(toX(f.x),6.1,Math.max(0,f.end-f.y)*.026,f.mass,f.kind);
    if(!home)for(const o of q.husks)sim.husk(toX(o.x),toZ(o.route),o.dir,o.size);
    const key=sim.topology();update(2,true,key!==topology);topology=key;
    const foodKey=home?"home":q.food.map(f=>f.kind).join(',')+';'+q.husks.length;
    update(4,true,foodKey!==lastFood);lastFood=foodKey;

    const tNow=sim.seconds();
    tickParticles(tNow);

    // Update lensPoints first so Follow mode reads latest shrimp position cleanly.
    lensPoints.length=all.length;
    for(let i=0;i<all.length;i++){
       let pt=lensPoints[i]||(lensPoints[i]={v:new THREE.Vector3()});
       pt.id=all[i].id;pt.i=i;pt.v.fromArray(at(sim.animal(i)));pt.size=all[i].size;
       pt.d=pt.v.distanceToSquared(focus);
    }

    // Apply JS-owned user camera (no unwanted WASM snap to bottom!).
    if(userCam.followId>=0 && all[index] && (mode===0||mode===3)){
       const targetPos=at(sim.animal(index));
       userCam.tx+=(targetPos[0]-userCam.tx)*Math.min(1,dt*6);
       userCam.ty+=(targetPos[1]-userCam.ty)*Math.min(1,dt*6);
       userCam.tz+=(targetPos[2]-userCam.tz)*Math.min(1,dt*6);
    }
    focus.set(userCam.tx,userCam.ty,userCam.tz);
    const cp=Math.cos(userCam.pitch);
    cam.position.set(
       focus.x+Math.sin(userCam.yaw)*cp*userCam.dist,
       focus.y+Math.sin(userCam.pitch)*userCam.dist,
       focus.z+Math.cos(userCam.yaw)*cp*userCam.dist
    );
    cam.lookAt(focus);
    cam.clearViewOffset();
    cam.fov=38;
    const lensGain=1.0;
    later.optics.value=lensGain;
    u.cone.value=Math.tan(cam.fov*Math.PI/360);
    later.oled.value=Number(document.body.dataset.display==="oled");
    cam.updateProjectionMatrix();cam.updateMatrixWorld();

    const eye=cam.position;
    u.axes.value.setFromMatrix4(cam.matrixWorld);u.tm.value=tNow;
    // Keep glass panes & back panel ALWAYS clearly visible in tank view.
    u.room.value=1.0;
    groups[1].obj.visible=true;
    backGlass.visible=true;
    frameGroup.visible=true;
    groups[3].obj.visible=!q.layout||q.layout.water>0;
    if(groups[3].obj.visible)update(3,true,false);

    later.focus.value=eye.distanceTo(focus);
    later.macro.value=modeMacro?0.85:0;
    const color=lamps[home?0:game.daylight?(game.lamp===1?0:game.lamp):1];
    later.lighting.value.fromArray(color);
    later.haze.value=home?0:Math.min(.50,(q.layout?.cloud||0)*.006+q.dirt*.003+(q.issue?.k===3?.24:0));

    lensPoints.sort((a,b)=>a.d-b.d);
    for(let j=0;j<5;j++){
       const vec=u.prawns.value[j],pt=lensPoints[j];
       if(pt)vec.fromArray(at(sim.animal(pt.i),4));else vec.set(200,200,200,0);
    }
    const feed=home?null:q.food[0];
    u.feedPos.value.set(feed?toX(feed.x):0,0,6.10,feed?.ready?1:0);
    const useTiles=!q.layout&&(modeMacro||mode===4);
    if(groups[0].obj.parent===null)terrain.add(groups[0].obj);
    groups[0].obj.visible=!useTiles;
    for(const tile of tiles){
       const ball=tile.geometry.boundingSphere;
       tile.visible=useTiles&&ball.center.distanceTo(focus)<ball.radius+Math.max(18,later.focus.value*1.35);
    }
    display.setRenderTarget(rt);display.clear();display.render(terrain,cam);drawn=display.info.render.triangles;
    display.setRenderTarget(subject);display.setClearColor(0x000000,0);display.clear();
    display.render(animals,cam);drawn+=display.info.render.triangles;
    display.setRenderTarget(null);display.clear();display.render(end,flat);
 }

 function hit(x,y){
    ray.setFromCamera(new THREE.Vector2(2*x/w-1,1-2*y/h),cam);
    if(rackMode){
      const hits=ray.intersectObjects(slotMeshes.filter(m=>m.visible),true);
      if(hits.length){
        let o=hits[0].object;while(o&&o.userData?.slot===undefined)o=o.parent;
        if(o)return {rackSlot:o.userData.slot};
      }
      return {rackSlot:-1};
    }
    let best=Infinity,id=-1;
    for(const a of lensPoints){
       const distance=ray.ray.distanceToPoint(a.v);
       const radius=Math.max(.9*a.size,cam.position.distanceTo(a.v)*Math.min(.05,16/h));
       if(distance<radius&&distance/radius<best){best=distance/radius;id=a.id}
    }
    const y0=mode===2?23:1;
    const p=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y0),node);
    const valid=!!p&&Math.abs(p.x)<26&&Math.abs(p.z)<14;
    const zDist=ray.ray.direction.z;
    const t=(6.1-cam.position.z)/zDist;
    let groundX=t>0&&Math.abs(zDist)>.15?cam.position.x+t*ray.ray.direction.x:valid?p.x:focus.x;
    return {id,x:limit(groundX/.0285+836,158,1514),u:valid?p.x:focus.x,v:valid?p.z:focus.z};
 }

 function ground(x,y){
   ray.setFromCamera(new THREE.Vector2(2*x/w-1,1-2*y/h),cam);
   const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
   for(let k=0;k<3;k++){
     if(!ray.ray.intersectPlane(plane,node))return null;
     plane.constant=-sim.height(node.x,node.z);
   }
   return Math.abs(node.x)<=26&&Math.abs(node.z)<=14?{x:node.x,z:node.z}:null;
 }

 // Rack drag-and-drop API
 function rackPick(x,y){
   const hRes=hit(x,y);
   if(hRes.rackSlot>=0){rackDragSlot=hRes.rackSlot;rackHoverSlot=hRes.rackSlot;return rackDragSlot}
   return -1;
 }
 function rackMove(x,y){
   if(rackDragSlot<0)return false;
   rackRay.setFromCamera(new THREE.Vector2(2*x/w-1,1-2*y/h),cam);
   const pt=new THREE.Vector3();
   if(rackRay.ray.intersectPlane(dragPlane,pt)){
     slotMeshes[rackDragSlot].position.set(limit(pt.x,-18,18),limit(pt.y,-4,14),2.4);
     let best=rackDragSlot,bd=Infinity;
     for(let s=0;s<4;s++){
       if(!slotMeshes[s].visible)continue;
       const d=pt.distanceTo(slotPositions[s]);
       if(d<bd){bd=d;best=s}
     }
     rackHoverSlot=best;
   }
   return true;
 }
 function rackDrop(){
   if(rackDragSlot<0)return null;
   const from=rackDragSlot,to=rackHoverSlot;
   rackDragSlot=-1;rackHoverSlot=-1;
   slotTargets.forEach(o=>o.material.opacity=0);
   return from!==to&&to>=0?{from,to}:null;
 }

 return {
    ground,render,resize,select,adapt,hit,front,
    setRackMode:v=>{rackMode=!!v;if(rackMode){rackCam.yaw=0.18;rackCam.pitch=0.12;rackCam.dist=44}},
    get rackMode(){return rackMode},
    rackPick,rackMove,rackDrop,
    get mode(){return mode},
    get x(){return userCam.tx/.0285+836},
    pan:(x,y)=>{
      if(rackMode){rackCam.target.x=limit(rackCam.target.x-x*0.04,-14,14);rackCam.target.y=limit(rackCam.target.y+y*0.04,-4,14);return}
      const scale=userCam.dist*0.0014;
      const right=new THREE.Vector3(Math.cos(userCam.yaw),0,-Math.sin(userCam.yaw));
      userCam.tx=limit(userCam.tx-right.x*x*scale,-28,28);
      userCam.tz=limit(userCam.tz-right.z*x*scale,-16,16);
      userCam.ty=limit(userCam.ty+y*scale,-4,28);
    },
    orbit:(dx,dy)=>{
      if(rackMode){
        rackCam.yaw=limit(rackCam.yaw+dx*0.95,-1.1,1.1);
        rackCam.pitch=limit(rackCam.pitch+dy*0.75,-0.2,0.85);
        return;
      }
      // Restrict yaw smoothly so user stays oriented; can rotate around full 360° intentionally.
      userCam.yaw+=dx;
      userCam.pitch=limit(userCam.pitch+dy,-0.15,1.25);
    },
    center:()=>{/* intentionally disabled auto-override so user keeps camera orientation */},
    zoomBy:ratio=>{
      if(rackMode){
        rackCam.dist=limit(rackCam.dist*ratio,22,72);
        return rackCam.dist/44;
      }
      userCam.dist=limit(userCam.dist*ratio,11,118);
      scaleNow=68/userCam.dist;
      return 1/scaleNow;
    },
    snap:()=>{},
    ripple:sim.disturb,
    drop:x=>sim.disturb(toX(x),6.1),
    stats:()=>({lens:[cam.position.x,cam.position.y,cam.position.z,focus.x,focus.y,focus.z],fov:cam.fov,oled:later.oled.value,count:lensPoints.length,overflow:sim.overflow(),triangles:drawn,vertices:sim.count(2),habitat:habitatKey,quality,width:canvas.width,height:canvas.height,mode,rackMode}),
    floorPoint:(x,z)=>{
      node.set(x,sim.height(x,z)+.12,z).project(cam);
      return node.z<1&&node.z>-1?[(node.x+1)*w/2,(1-node.y)*h/2]:[-500,-500]
    },
    project:id=>{const found=lensPoints.find(a=>a.id===id);if(!found)return null;
       const screen=found.v.clone().project(cam);return [(screen.x+1)*w/2,(1-screen.y)*h/2]}
 };
};
