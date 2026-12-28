'use strict';
const {sin,cos,PI,abs,sqrt,min,max,hypot,exp,atan2,floor,pow}=Math,TAU=2*PI;
const limit=(x,a,b)=>max(a,min(x,b)),lerp=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t);
function randgen(s){return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
const R=randgen(801),rand=(a,b)=>lerp(a,b,R());
const W=1672,H=941;
// Redesigned anatomical profile: thick domed carapace (-44..-9), slight waist pinch,
// arched abdominal hump peaking at segment 3 (+3..+12), tapering into tail base (+39..+44).
const ring=[
  [-44,-20.2,1.6,1.8],[-42,-20.2,4.6,3.8],[-39.5,-20.4,7.4,5.4],[-36.5,-20.8,9.4,6.7],
  [-33,-21.1,10.8,7.6],[-28.5,-21.4,11.6,8.2],[-23,-21.7,11.9,8.4],[-17.5,-22.0,11.8,8.3],
  [-12.5,-22.1,11.1,7.9],[-9.5,-22.0,9.5,7.0],[-7.5,-22.4,10.4,7.4],[-3.5,-23.1,10.7,7.5],
  [0.5,-23.4,10.6,7.4],[4.5,-23.4,10.2,7.1],[8.5,-23.0,9.5,6.6],[12.5,-22.1,9.0,6.2],
  [16.5,-20.9,8.1,5.7],[20.5,-19.6,7.2,5.1],[24.5,-18.1,6.2,4.4],[28,-16.7,5.4,3.9],
  [31.5,-15.2,4.6,3.4],[35,-13.7,4.0,2.9],[38.5,-12.2,3.4,2.5],[41.5,-10.9,2.8,2.1],[43.5,-10.3,1.7,1.6]
];
const seams=[-9.5,0.5,8.5,16.5,24.5,31.5,38.5],U=320,V=144;
function pigment(id,card,breed=0){
 const r=randgen(id*21327+4739),tex=new Uint8ClampedArray(U*V*4),spots=[];
 for(let j=0;j<3;j++)for(let i=0;i<11;i++)spots.push([-40+i*7.65+r()*3,j*.84+r()*.37-.99,.52+r()*.62]);
 const variety=id%4;
 for(let j=0;j<V;j++){
  const a=(j/V-.5)*TAU,phi=Math.asin(sin(a)),d=sin(a);
  let noise=0;
  for(let i=0;i<U;i++){
   let x=i/U*88-44,k=(j*U+i)*4;
   noise=noise*.73+(r()-.5)*.8;
   const specks=(r()-.5)*.64+noise*.46;
   let ed=x+sin(3*phi+.21*x)*.6+sin(13*phi-.45*x)*.23+specks*.6;
   let white=0;
   if(card){
    for(let spot of spots){
     if(abs(x-spot[0])>2)continue;
     let delta=(ed-spot[0])**2+((phi-spot[1])*(x>18?5:8))**2;
     if(delta<spot[2]*spot[2])white=.94;
    }
   }else{
    const middle=variety==2?7:variety==3?11:5;
    if(ed< -39.5 || ed> -12+1.2*d && ed<middle+1.8*d || ed>15.8+1.7*d && ed<(variety==1?25:29)+1.8*d || ed>35.8)white=1;
    if(variety!=1 && (ed+32.5-1.3*d)**2+(d+.98)**2*32<6.4)white=1;
    if(variety==2 && (ed+23-1.4*d)**2+(d+.86)**2*26<5.9)white=1;
    if(x>6&&x<17&&variety===0&&abs(ed-10)<d*6)white=1;
    if(r()<.012&&d<.83)white=lerp(white,1,.34);
   }
   if(breed===4)white=ed>5&&ed<17||ed<-41||ed>33?1:0;
   if(breed===3)white=limit((x+19)/49+specks*.13,.04,.98);
   if(breed===6)white=ed>31&&ed<37||ed<-39?1:0;
   if(breed===7)white=abs(sin((ed+3.4*d)*.26))>.73||ed<-38?1:.02;
   if(breed===8)white=abs(ed-15+2*d)<1.8||abs(ed+10+2*d)<1.6?1:.03;
   if(breed===9)white=abs(sin(ed*.45+d))>.9||abs(d+.34)<.065?.9:0;
   if(breed===10)white=white*.78+.13;
   if(breed===11)white=white*.56+.11;
   if(breed===99)white=.96;
   if(!card&&x<-32)white=lerp(white,.55,limit((-32-x)/12,0,.58));
   if(d>.45&&r()<.13)white=lerp(white,1,.3);
   let pattern=sin(phi*23+x*1.04)*sin(x*1.7-phi*32)*.018+sin(.7*x+phi*2.4)*.018;
   let shell=1,highlight=0;
   // Stronger overlapping tergite plate shading for distinct segmented exoskeleton.
   for(let s of seams){
    let t=x-s-(s<6?d*1.8:-d*2.1)-sin(phi*3)*.25;
    if(abs(t)<.28)shell=.68;
    else if(t>-.85&&t<0)highlight=34;
    else if(t>0&&t<1.4)shell=.90+.10*t/1.4;
   }
   let val=(1+pattern+specks*.19-.08*max(0,d))*shell;
   let cut=sin(2.8*x+phi*21)*sin(x*1.34-phi*29);
   if(cut>.77&&d>-.5)val*=.88;
   if(x<-35 || d>.77)val*=.975+.025*sin(x*5+phi*16);
   if(x<-36&&r()<.07)white=lerp(white,.58,.3);
   if(card)val*=.95;
   if(d>.75&&r()>.76)val*=.95;
   let baseRed=card?184+9*variety:215+5*variety;
   let green=card?14:20,blue=card?26:13;
   if(breed===2||breed===4||breed===6){baseRed=30;green=36;blue=44}
   if(breed===5){baseRed=152;green=10;blue=20}
   if(breed===3){baseRed=28;green=142;blue=214}
   if(breed===8){baseRed=58;green=33;blue=28}
   if(breed===9){baseRed=162;green=48;blue=22}
   if(breed===10){baseRed=26;green=74;blue=102}
   if(breed>=12){
    const c=parseInt('18232f bd1716 e7ac23 2d2932 1c1417 ad2114 292e34 2b2832 d33920 edf4fd a0281e a30921 c33221 a22418 f8efec 4e9bbc c21718 2384be efbc19 ee7626 3d201e f5efde 322a44 27864a a60017 218cd5'.split(' ')[breed-12],16);
    baseRed=c>>16;green=c>>8&255;blue=c&255;
    white=breed>=28?(breed>=36&&abs(ed)<9?.78:.03):breed>=22?(specks>.75?.93:.04):breed===16?.01:abs(sin(ed*.34+d*3))>.83?.88:.05;
   }
   if(breed===11){baseRed=220;green=103;blue=117}
   if(r()<.024)highlight+=38;
   if(x<-38)val+=.125*sin(phi*18+x*.7);
   if(x< -14&&x> -35&&d>0)val*=.86+.13*abs(sin(phi*4+x*.3));
   tex[k]=val*lerp(baseRed,246,white)+highlight;
   tex[k+1]=val*lerp(green,breed===8?195:245,white)+highlight+specks*9;
   tex[k+2]=val*lerp(blue,breed===8?53:232,white)+highlight+specks*8;
   tex[k+3]=max(0,(1-white)*4+1);
  }
 }
 return tex;
}
// Triangular surface with depth-tested perspective, painted in the shrimp's local coordinates.
const MAX=640,sh=document.createElement('canvas');sh.width=sh.height=MAX;
const cc=sh.getContext('2d'),im=cc.createImageData(MAX,MAX),rgba=im.data,depth=new Float32Array(MAX*MAX);
function triangle(a,b,c,tex,dim){
 const x0=a.x,y0=a.y,ax=b.x-x0,ay=b.y-y0,bx=c.x-x0,by=c.y-y0;
 const den=ax*by-ay*bx;
 if(abs(den)<.0001)return;
 const dx=by/den,dy=-bx/den,dx2=-ay/den,dy2=ax/den;
 const L=max(0,Math.ceil(min(x0,b.x,c.x))),T=max(0,Math.ceil(min(y0,b.y,c.y))),B=min(dim-1,floor(max(y0,b.y,c.y))),E=min(dim-1,floor(max(x0,b.x,c.x)));
 for(let y=T;y<=B;y++){
  let p=(L-x0)*dx+(y-y0)*dy,q=(L-x0)*dx2+(y-y0)*dy2;
  for(let x=L;x<=E;x++,p+=dx,q+=dx2){
   let h=1-p-q;
   if(p<-.00001||q<-.00001||h<-.00001)continue;
   let idx=x+MAX*y,z=h*a.z+p*b.z+q*c.z;
   if(z<depth[idx])continue;
   depth[idx]=z;
   let u=(h*a.u+p*b.u+q*c.u)|0,v=(h*a.v+p*b.v+q*c.v)|0;
   let t=(v*U+u)*4,i=idx*4,l=h*a.l+p*b.l+q*c.l,s=h*a.s+p*b.s+q*c.s;
   rgba[i]=tex[t]*l+s+6;rgba[i+1]=tex[t+1]*l+s+8;rgba[i+2]=tex[t+2]*l+s*.96+8;
   rgba[i+3]=max(176,min(255,(u-5)*4+198,(625-u)*1.9+214));
  }
 }
}
const facets=26;
function carapace(ctx,o,pose,P,pixels){
 let dim=min(MAX-2,Math.ceil(max(108,pixels*1.42)/2)*2),res=dim/116,half=dim/2;
 const {yaw,top,flex,card}=pose,cy=cos(yaw),sy=sin(yaw);
 // Species morphology: Caridina = thick chunky porcelain body; Sulawesi = slimmer & sleeker.
 const girthX=card?.93:1.05,girthY=card?.86:1.06,glossBoost=card?.82:1.18;
 rgba.fill(0,0,MAX*(dim+1)*4);depth.fill(-1e5,0,MAX*dim);
 let prev;
 for(let ix=0;ix<ring.length;ix++){
  const [x,y,h,b]=ring[ix],row=[];
  let last=ring[max(0,ix-1)],next=ring[min(ix+1,ring.length-1)],dh=(next[2]-last[2])/(next[0]-last[0]),dy=(next[1]-last[1])/(next[0]-last[0]);
  // Natural overlapping pleon (abdominal) step ridges behind carapace seam.
  const ridge=x>-9.5?1+.055*abs(sin((x+9.5)*.41)):1.02;
  let ca=flex*limit((x-2)/44,0,1);
  for(let j=0;j<=facets;j++){
   let a=TAU*(j/facets-.5),s=sin(a),c=cos(a);
   let [X,Y,Z]=P(x,y+h*girthY*ridge*s*(s>0?o.belly:1),b*girthX*ridge*c);
   let nx=-dh-dy*s-s*ca,ny=s*.86,nz=c;
   let face=nx*sy+nz*cy;
   let up=-ny*cos(top)+face*sin(top);
   let front=ny*sin(top)+face*cos(top);
   let side=nx*cy-nz*sy, mag=hypot(nx,ny,nz);
   up/=mag;front/=mag;side/=mag;
   let light=limit(up*.9+front*.23-side*.16,0,1);
   let spec=pow(limit(.74*up+.663*front-.11*side,0,1),card?36:58)*(72+20*cos(x*.48))*glossBoost;
   let spec2=pow(limit(.43*up+.8*front+.417*side,0,1),card?92:132)*64*glossBoost;
   let shade=limit(.57+.42*light+.14*up+.06*front+.13*max(0,up)*pow(1-abs(front),3),.31,1.15);
   row.push({x:half+X*res,y:half+(Y+20)*res,z:Z,u:(x+44)/88*(U-1),v:j/facets*(V-1),l:shade*o.glow,s:spec+spec2});
   if(prev&&j){
    triangle(prev[j-1],row[j-1],row[j],o.tex,dim);
    triangle(prev[j-1],row[j],prev[j],o.tex,dim);
   }
  }
  prev=row;
 }
 cc.putImageData(im,0,0,0,0,dim+1,dim+1);
 ctx.drawImage(sh,0,0,dim,dim,-58,-78,116,116);
}
function animal(ctx,o,time,pixels){
 if(!o.tex){const texid=o.breed+'-'+o.seedtex;o.tex=textures[texid]||(textures[texid]=pigment(o.seedtex,o.card,o.breed))}
 const card=!!o.card;
 const t=time*o.tempo+o.seed,walk=o.walk,swim=o.air,feeding=o.meal,rest=o.rest;
 let yaw=o.yaw,sy=sin(yaw),cy=cos(yaw),top=.207+.07*sin(t*.73),frontSign=cy>0?1:-1;
 let wave=.5+.5*sin(t*4+1.4*sin(t));
 let lean=(.002+.038*wave)*(1-swim)*(1-rest)+.014*sin(2*t)+swim*.035*sin(6*t);
 // Pronounced natural bend at the 3rd abdominal segment (x > 2).
 let flex=.11+.055*sin(2.1*t)+.043*sin(4.6*t)+swim*(-.42+.2*sin(9*t))+o.snap*1.65;
 let wiggle=.04*sin(2.2*t)+swim*.21*sin(t*9);
 const lift=sin(t*3.1)*.28+swim*.6;
 function P(x,y,z){
  // Hinged bend focused around abdominal segment 3 (x > 2) for authentic shrimp arch.
  let a=max(0,x-2),k=a/42,angle=k*flex,mid=angle*.55,gh=wiggle*k;
  const bendArch=x>2?pow(k,1.35)*3.4:0;
  const X=x+a*(cos(mid)*cos(gh)-1)-(y+21)*sin(angle)-z*sin(gh);
  const Y=y+a*sin(mid)+(y+21)*(cos(angle)-1)+bendArch-lean*(x+24)+lift;
  const Z=z+a*sin(gh);
  const u=X*cy-Z*sy,v=X*sy+Z*cy;
  return [u,Y*cos(top)+v*sin(top),v*cos(top)-Y*sin(top)];
 }
 function line(A,B,w,color){
  ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
 }
 function poly(A,B,C,w,color){
  ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.quadraticCurveTo(B[0],B[1],C[0],C[1]);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
 }
 function orb(pt,r,c){
  ctx.beginPath();ctx.arc(pt[0],pt[1],r,0,TAU);ctx.fillStyle=c;ctx.fill();
 }
 function fin(a,b,c,d,col){
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(b[0],b[1],c[0],c[1]);ctx.quadraticCurveTo(d[0],d[1],a[0],a[1]);ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.lineWidth=.28;ctx.strokeStyle='#fffbe3a6';ctx.stroke();
 }
 ctx.lineCap='round';ctx.lineJoin='round';
 function tail(){
  // 5 fanned uropods + telson with delicate radiating fin rays.
  let f=1.18-.44*swim+.16*sin(t*3);
  for(let j=-2;j<=2;j++){
   let anchor=P(39,-10.6,j*.65),e=P(58-abs(j)*1.9,-3.8-abs(j)*1.3,j*f*4.25);
   let end=P(55.5-abs(j)*1.5,-4.6-abs(j),j*f*4.55+3.7),mid=P(52.5,-2.9-abs(j),j*f*4.6-4.8);
   const tint=[2,4,6,10].includes(o.breed)?'#182d38df':card?'#a62621b2':'#e5dcafab';
   fin(anchor,end,e,mid,tint);
   for(let m=-3;m<=3;m++)line(P(42,-9.8,j*1.2),P(57.2-abs(j)*1.6-abs(m)*.55,-3.9-abs(j)*1.1+.5*sin(m),j*f*4.2+m*.58),.24,m%2===0?'#fffdddb5':'#b58665a0');
   line(anchor,P(50,-6.2,j*f*3.0),.96,card?'#e04a3dc4':'#fbf4ddcc');
  }
 }
 function eye(side){
  // Prominent stalked glossy black eyes; Cardinal (breed 1) reflects fiery orange-amber.
  const orangeEye=o.breed===1||o.breed===23;
  const p=P(-45.2,-23.0,5.2*side);
  line(P(-39,-21.4,side*2.6),p,2.6,'#ddb08cd2');
  line(P(-38.2,-20.8,side*3.0),p,.78,'#fff6d3c4');
  let g=ctx.createRadialGradient(p[0]-.6,p[1]-1.05,.08,p[0],p[1],2.15);
  if(orangeEye){
    g.addColorStop(0,'#fff3c4');g.addColorStop(.26,'#ff8c1a');g.addColorStop(.62,'#b83a05');g.addColorStop(.92,'#2a0c04');g.addColorStop(1,'#8f5425');
  }else{
    g.addColorStop(0,'#f2fff8');g.addColorStop(.22,'#444e4a');g.addColorStop(.52,'#101214');g.addColorStop(.9,'#1a1516');g.addColorStop(1,'#876a4e');
  }
  orb(p,2.16,g);
  orb([p[0]-.64,p[1]-.98],.44,orangeEye?'#ffe9b3':'#ffffff');
 }
 function feelers(s,near){
  // 2 long graceful pairs of antennae curving & sweeping with the water current; Sulawesi has extra-long feelers.
  const lenMul=card?1.34:1.05;
  let shade=near?(card?'#ffffffd4':'#f9f7dfb8'):(card?'#e6f4f796':'#d0d1c885'),z=s*3.1,base=P(-43,-21.4,z);
  for(let i=0;i<3;i++){
   let a=.75*sin(t*(1.4+i*.3)+s*4+i*2)+.22*sin(t*3.5+i*4)+.28*sin(time*1.3);
   let k=i===0?1:i===1?.78:.48;
   let root=P(-52.5-i,-22.2+i,z*1.7);
   line(base,root,i===0?.98:.72,shade);
   let prev=root;
   for(let j=1;j<19;j++){
    let u=j/18,dx=-(i===0?78:60)*lenMul*u*k+swim*26*u*u+.25*u*u*sin(time*1.6)*18;
    let dy=(-30+i*16)*u+(o.groom||0)*22*u+((15+i*3)*a)*u*u+13*u*u*u-7*u*(1-u);
    let p=P(-52.5-i+dx,-22.2+i+dy,z*1.7+s*(16+i*14+15*a)*u);
    line(prev,p,(.60-.36*u)*(near?1:.88),shade);prev=p;
   }
  }
  poly(base,P(-61,-17,z*4.2),P(-70,-12.5+3.2*sin(4*t+s),z*6.4),.34,shade);
 }
 function legs(s,near){
  let color=near?(card?'#fffdf6d8':'#eee3c5c8'):'#ad9881bd';
  let knee=[2,4,6,10].includes(o.breed)?'#6a8496df':card?'#b82a20ee':'#e47451b0';
  let claw=o.breed===10?'#7cceff':o.breed===11?'#faa4b0':card?'#ffffff':'#f9f2d9cb';
  // Full 5 pairs of walking/gripping legs (3 rear pereiopods + 2 chelipeds/front grabbing legs)
  // Rear 5-segment pereiopod spread for stable terrain grip (no worm look!).
  for(let j=0;j<5;j++){
   const x=-9.5-4.3*j,phase=walk+j*1.65+(s>0?PI:0);
   const isFrontPair=j>=3;
   let wave=sin(phase)*o.stride,raise=max(0,cos(phase))*o.stride*3.1;
   let base=P(x,-13.8,s*3.2);
   let kneeP=P(x+3.0-j*2.0+wave*2,-10.2-raise*.55,s*(10.4+sin(phase)*.8));
   let tipX=x+11.5-j*6.4+wave*4.1,tipY=-raise-1-swim*7;
   if(isFrontPair&&card&&!swim){
     // Characteristic Sulawesi rapid white-legged sweeping/tapping motion.
     const flick=sin(t*18.5+j*2.3+s*1.9);
     tipY-=3.2+2.6*max(0,flick);
     tipX-=2.2+2.4*flick;
   }
   let ankle=P(tipX*.72+x*.28,tipY-3.5,s*(11.2+j*.7));
   let toe=P(tipX+swim*6,tipY,s*(12.8+j*.4));
   line(base,kneeP,isFrontPair?1.08:1.05,knee);
   line(base,kneeP,.44,isFrontPair&&card?claw:color);
   line(kneeP,ankle,.78,isFrontPair&&card?claw:color);
   line(ankle,toe,isFrontPair&&card?.68:.56,isFrontPair&&card?claw:color);
   orb(kneeP,.62,near?'#e6cdb0':'#896451');
   line(toe,P(tipX+swim*6-.8,tipY+.9,s*12.7),.34,card?'#ffffffdc':'#ebdcafcb');
  }
  // Paired front chelipeds (pincers) sweeping algae/pellets; Sulawesi flicks faster with white gloves.
  for(let j=0;j<2;j++){
   const speed=card?22:feeding?16:12;
   const a=t*speed+s*2.64+PI*j+.7*sin(t*2.8);
   let pull=(1-swim)*(1-rest)*(.5+.5*sin(a))**(card?.95:1.25),busy=(1-swim)*(1-rest);
   const p0=P(-28-4.5*j,-16.2,s*4.1),p1=P(-27-5.5*j,-8.4-2.4*pull,s*7.2);
   let handX=-35-5*j+2.4*sin(a+2)+swim*5-4.8*pull;
   let handY=-2.2-10.5*pull-6.5*(1-busy);
   if(o.groom){handY-=(10+4*sin(a*.22))*o.groom;handX-=(13+5*cos(a*.22))*o.groom}
   let p2=P(handX+1,handY-1.2,s*(8.2-5*pull));
   let p3=P(handX-2.3,handY,s*(7.2-4*pull));
   line(p0,p1,1.18,knee);
   line(p1,p2,card?1.65:.95,claw);
   line(p2,p3,card?1.6:.98,claw);
   line(p3,P(handX-2.6,handY+1.1,s*(6-5*pull)),.54,claw);
   for(let k=0;k<4;k++)line(p3,P(handX-3.2+k*.25,handY+.9+k*.1,s*(6-5*pull)),.22,claw);
  }
  // Mouthparts (maxillipeds)
  for(let j=0;j<4;j++){
   const a=t*19+j*4+s*2;
   poly(P(-38,-16.2,s*3.1),P(-39-3*j,-10.2,s*5.1),P(-43-2*j+1.5*sin(a),-10.8+2*sin(a+1),s*4.1),.44,color);
  }
 }
 function paddles(side){
  // Rhythmic pleopods (swimmerets) fanning under the abdomen
  for(let i=4;i>=0;i--){
   let x=-5+i*5.8,y=-15.6+i*.32;
   let pulse=sin(t*(swim?24:11)+1.18*i)*(.6+.4*cos(t*1.8))*(1-rest*.7);
   let end=x+5.2+2.3*pulse+swim*3.2;
   let z=3.3*side;
   fin(P(x-2,y,z),P(x-2,y+9.2,z),P(end,y+8.6-i*.46,z*1.2),P(x+4.2,y+6.2,z*1.3),card?'#a61d1db5':'#f2c59685');
   for(let k=0;k<3;k++)line(P(x+k*.6,y+3,z),P(end+k*.7-1,y+9.8-i*.46,z*1.3),.24,'#f6dab19a');
  }
 }
 function face(){
  // Sharp serrated rostrum (distinct nose horn)
  let root=P(-38,-24.6,0),tip=P(-58.5,-25.4,0);
  fin(root,P(-45,-25.6,0),tip,P(-45.5,-21.2,0),card?'#cf533ba6':'#dfd4afdb');
  line(root,tip,.78,'#f3ebd0d9');
  for(let i=0;i<7;i++)line(P(-44.5-i*1.8,-25.0,0),P(-45.8-i*1.8,-26.1,0),.26,'#fbe0bed9');
 }
 if(sy<.45)tail();
 if(sy>.45)face();
 eye(-frontSign);feelers(-frontSign,false);legs(-frontSign,false);paddles(-frontSign);
 if(o.eggs){
  for(let i=0;i<16;i++){
   let p=P(-4+i%8*2.7+sin(t*7+i)*.22,-10.8+floor(i/8)*2.6+sin(i*13)*.47,0);
   orb(p,1.98,'#a88236');orb([p[0]-.54,p[1]-.54],.6,'#e3b859');
  }
 }
 paddles(frontSign);
 carapace(ctx,o,{yaw,top,flex,card},P,pixels);
 if(sy<=.45)face();
 if(sy>=.45)tail();
 if(sy<.71){legs(frontSign,true);eye(frontSign);feelers(frontSign,true)}
 else{legs(frontSign,false);feelers(frontSign,false)}
}
