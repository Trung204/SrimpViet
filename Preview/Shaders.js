// All shading is done in display space, including the explicit final grading pass.
export const vertex = `
uniform float tm; attribute vec3 pigment;
attribute float gloss;
varying vec3 P,N,C;
varying float G;
void main(){
 P=position;N=normal;C=pigment;G=gloss;
 #ifdef BED
 if(gloss<0.){
   float tip=pow(clamp(-gloss,0.,1.),1.8);
   // Directional moss sway pushed gently from back-left filter outflow toward front-right.
   float gust=.55+.45*sin(tm*1.22-.35*P.x+.22*P.z);
   float sweep=.088*sin(tm*1.68-.52*P.x+P.y*.26)+.028*cos(2.75*tm+P.z*.88);
   P.x+=tip*(.095*gust+sweep);
   P.z+=tip*(.062*gust+.034*cos(tm*1.32+P.x*.44));
   N.x-=tip*sweep*1.1;N.z-=tip*.04*gust;G=.22;
 }
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const common=`
uniform float tm,room,biome;
uniform sampler2D jungle,grain;
varying vec3 P,N,C; varying float G;
float sat(float x){return clamp(x,0.,1.);}
float pow2(float x){return x*x;}
float hash(vec2 p){return texture2D(grain,p*.00390625).r;}
float stone(vec3 p){
  vec2 a=vec2(p.x+.78*p.z,p.y-.71*p.z);
  return .58*hash(a*9.)+.28*hash(a*29.)+.14*hash(a*76.);
}
float box(vec2 uv,vec2 size,float r){
  vec2 q=abs(uv)-size;return 1.-smoothstep(-r,r,max(q.x,q.y));
}
vec3 studio(vec3 d){
  vec2 uv=d.xz/max(.001,d.y);
  float l=box(uv-vec2(.06,-.07),vec2(.97,.067),.012)+.6*box(uv-vec2(-.12,.32),vec2(.88,.022),.015);
  float w=box(d.xy-vec2(-.7,.16),vec2(.09,.38),.025);
  return (d.y>.001?vec3(.84,.98,1.)*l:vec3(0.))+vec3(1.,.81,.56)*w*.51;
}
vec3 warm(vec3 r){
  vec2 q=r.xy/max(.1,abs(r.z));
  float lamp=1./(1.+dot(q-vec2(.48,-.24),q-vec2(.48,-.24))*135.);
  vec3 wall=mix(vec3(.13,.16,.19),vec3(.24,.29,.34),smoothstep(-.42,.45,q.y));
  wall*=.68+.32*smoothstep(-.54,-.33,q.x);
  wall*=.85+.15*smoothstep(-.05,.08,cos(q.x*14.+.8));
  wall+=vec3(.78,.68,.54)*lamp*.55;
  wall+=vec3(.17,.21,.25)*(1.-smoothstep(-.51,-.38,q.y));
  float slats=smoothstep(.15,.62,q.x)*(.52+.48*smoothstep(-.96,.43,sin(q.x*67.)));
  // IPS-friendly slate blue-grey room backdrop (no crushed black).
  vec3 shade=mix(vec3(.105,.135,.165),vec3(.19,.24,.29),smoothstep(-.48,.28,q.y));
  shade+=vec3(.12,.14,.16)*slats*.6;
  shade+=vec3(.14,.17,.19)*exp(-4.7*length(q-vec2(-.44,.31)));
  shade+=vec3(.24,.27,.29)*exp(-9.0*length(q-vec2(.49,-.01)));
  shade+=vec3(.18,.21,.24)*box(q-vec2(-.69,.12),vec2(.184,.36),.095);
  shade*=.62+.38*smoothstep(-.345,-.28,q.y);
  return shade+.18*wall+studio(r)*.12;
}
vec3 aqua(vec3 d,float blur){
  vec2 uv=clamp(vec2(.59+d.x*.42,.48+d.y*.44),.005,.995);
  vec3 deep=textureLod(jungle,uv,blur).rgb*vec3(.60,.70,.74)+vec3(.028,.055,.068);
  vec3 lake=mix(vec3(.035,.09,.135),vec3(.15,.38,.46),smoothstep(-.3,.8,d.y));
  return mix(deep,lake,biome);
}
// Layered crisp caustic interference network sweeping across driftwood & substrate.
float causticWeb(vec3 p){
  vec2 uv=p.xz*.28+vec2(p.y*.06,-p.y*.05);
  float t=tm*.62;
  float a=sin(uv.x*7.4+sin(uv.y*5.8+t)*1.35+t);
  float b=sin(uv.y*8.6+cos(uv.x*6.2-t*.82)*1.25-t*.9);
  float c=sin((uv.x+uv.y)*6.1+sin(uv.x*4.4-t*.64)+t*.75);
  float ridge=1.-abs(a+b)*.55;
  float ridge2=1.-abs(b-c)*.58;
  return pow(sat(ridge),4.2)+pow(sat(ridge2),4.6)*.72;
}
`;
export const bgVertex=`
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}
`;
export const bg=common+`
uniform mat3 axes;uniform float ratio,cone;varying vec2 vUv;
void main(){
 vec3 r=axes*normalize(vec3((vUv*2.-1.)*vec2(ratio,1.)*cone,-1.));
 vec3 interior=warm(r);
 if(room>.001 && r.y<-.001){
    vec2 st=cameraPosition.xz-r.xz*((cameraPosition.y+20.20)/r.y);
    float influence=1.-smoothstep(62.,168.,length(st));
    vec2 outside=max(abs(st)-vec2(26.35,14.35),vec2(0.));
    float contact=1.-.68*exp(-length(outside)*.13);
    vec3 oak=vec3(.21,.165,.138)*(.72+.20*hash(st*vec2(.22,2.8))+.10*sin(st.y*.38));
    oak+=vec3(.036,.046,.052)*max(0.,1.-abs(st.x+37.)*.025);
    interior=mix(interior,oak*contact,influence);
 }
 gl_FragColor=vec4(mix(aqua(r,4.),interior,room),1.);
}
`;
export const solid=common+`
uniform vec4 prawns[5]; uniform vec4 feedPos;
 #ifdef ANIMAL
 uniform sampler2D sceneryDepth;
 uniform vec2 viewport;
 #endif
void main(){
 vec3 v=normalize(cameraPosition-P);
 vec3 n=normalize(N);
 if(dot(v,n)<0.)n=-n;
 vec3 l=normalize(vec3(-.32,1.,.26)),h=normalize(l+v);
 float dist=distance(cameraPosition,P);
 vec3 c=C;
 float ao=1.;
 #ifdef BED
   float detail=stone(P*2.2);
   float grit=stone(P*7.);
   n=normalize(n+.54*(vec3(grit,detail,hash(P.xz*53.))-.5));
   c*=.49+detail*.82+grit*.39;
   float green=smoothstep(.01,.13,c.g-c.r);
   float mineral=sin(P.y*17.+P.z*4.+P.x*3.+detail*4.);
   c*=1.+.12*mineral;
   c=mix(c,c*vec3(.91,1.19,.74),green);
   for(int i=0;i<5;i++){
     vec3 d=P-prawns[i].xyz;float a=prawns[i].w;
     vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*d.xz;
     float shade=exp(-dot(q*vec2(.97,3.33),q*vec2(.97,3.33)));
     ao*=1.-.85*shade*sat(1.6+d.y*.62);
   }
   ao*=1.-feedPos.w*.76*exp(-24.*dot(P.xz-feedPos.xz,P.xz-feedPos.xz));
   ao*=mix(.58,1.,smoothstep(-.32,.58,n.y));
 #endif
 #ifdef ANIMAL
   if(gl_FragCoord.z>texture2D(sceneryDepth,gl_FragCoord.xy/viewport).r+.000001)discard;
   vec3 loc=P;float nearest=1.e5;
   for(int i=0;i<5;i++){
      vec3 offset=P-prawns[i].xyz;float r2=dot(offset,offset);
      if(r2<nearest){
        nearest=r2;float a=prawns[i].w;
        loc=offset;loc.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*offset.xz;
      }
   }
   float grain1=stone(loc*12.);
   float grain2=hash(vec2(loc.x+loc.z,loc.y-loc.z)*163.);
   float red=smoothstep(.16,.41,c.r-c.g)*(1.-smoothstep(.18,.46,c.g));
   c=mix(c,c*vec3(.94,.43,.45),red);
   float flecks=smoothstep(.62,.92,grain2*.65+grain1*.35);
   c+=flecks*vec3(.06,.092,.08)*red;
   c=mix(c,c*vec3(.95,.98,1.06),.40*(1.-red));
   c+=vec3(.19,.13,.09)*smoothstep(.68,.89,grain1)*red;
   c*=.84+.20*grain1+.09*grain2;
   // Lift dark shrimp pigments slightly so black Caridina stays crisp on IPS.
   float luma=dot(c,vec3(.299,.587,.114));
   if(luma<.16)c+=vec3(.05,.06,.07)*(1.-luma/.16);
   if(G>.54 && G<.67)c*=.86;
   n=normalize(n+(vec3(grain1,grain2,hash(loc.xy*130.))-.5)*.068*(1.-step(.93,G)));
 #endif
 vec3 r=reflect(-v,n);
 float ndl=dot(l,n),ndv=sat(dot(n,v));
 float wrap=sat(.42+.60*ndl);
 float ca=causticWeb(P)*sat(.35+.65*n.y);
 float rim=pow(1.-ndv,3.);
 vec3 amb=vec3(.22,.275,.285)+vec3(.10,.098,.082)*sat(n.y+.35);
 vec3 key=vec3(1.,.982,.945)*wrap*(.88+ca*.42);
 vec3 fill=vec3(.18,.15,.13)*sat(dot(n,normalize(vec3(.51,-.14,.82))));
 float spec=pow(sat(dot(h,n)),mix(28.,155.,G));
 vec3 wet=vec3(.82,.95,1.)*(spec*.58+.18*rim)*G;
 wet+=studio(r)*(.14+.82*rim+.52*G)*G;
 wet+=vec3(.44,.64,.58)*pow(sat(dot(n,normalize(v+vec3(.19,.7,-.7)))),20.)*G;
 #ifdef ANIMAL
   wet*=G>.94?.88:(G>.67?.52:.34);
 #endif
 vec3 result=(amb+key+fill)*c+wet;
 #ifdef ANIMAL
   result-=.72*max(vec3(0.),result-.78);
   result+=vec3(.38,.052,.016)*red*rim*.44;
   if(G<.68)result=mix(result,vec3(.28,.34,.35),.12);
 #endif
 #ifdef BED
   if(P.y < -2.01){
     float panel=smoothstep(.045,.14,abs(P.x));
     result=mix(vec3(.11,.13,.15),vec3(.24,.26,.28),panel*(.68+.32*sat(n.z))*(.82+.18*sat(-.21*P.y)));
     result+=vec3(.015)*sin(P.x*21.0+hash(P.xy*.6));
   }
   result*=.90; result*=mix(.70,1.,smoothstep(-.2,2.,P.y));
   result+=vec3(.12,.20,.03)*smoothstep(.06,.28,c.g-c.r)*sat(-ndl);
   // Soft blue-cyan caustics glint across upward-facing rock, driftwood & substrate.
   result+=vec3(.11,.18,.19)*ca*sat(n.y)*smoothstep(-1.,2.,P.y)*.55;
 #endif
 #ifdef ANIMAL
   if(G>.94){
      result+=vec3(.24,.27,.29)*rim;
      if(C.r>.8&&C.b<.2)result=mix(result,vec3(.985,.39,.06)+.34*wet,.78);
   }
   result+=vec3(.10,.07,.035)*sat(-ndl)*sat(c.r);
 #endif
 result*=ao;
 float fog=(1.-exp(-.038*max(0.,dist-12.)))*(1.-room);
 #ifdef ANIMAL
 fog=0.;
 #endif
 result=mix(result,vec3(.04,.095,.11)+.12*vec3(.45,.63,.76)*sat(P.y*.08),fog*.78);
 result+=vec3(.028,.066,.06)*fog*sat(.46+.54*sin(P.x*.81+P.y*.39+sin(P.x*3.+tm*.3)));
 gl_FragColor=vec4(result,1.);
}
`;
export const liquid=common+`
void main(){
 vec3 v=normalize(cameraPosition-P);vec3 n=normalize(N);
 bool backFace=dot(N,v)<0.;
 if(backFace)n=-n;
 vec3 r=reflect(-v,n);
 float fres=pow(1.-sat(dot(n,v)),3.2);
 vec3 sky=warm(r);
 #ifdef PANE
   // Clearly separate frosted back glass (z ~ -14) from crystal-clear front glass (z ~ +14).
   bool isBackGlass=P.z<-13.2 && abs(N.z)>.5;
   float edge=1.-smoothstep(.028,.125,min(abs(P.y-26.),min(abs(abs(P.x)-26.12)+step(.5,abs(n.x))*2.,abs(abs(P.z)-14.06)+step(.5,abs(n.z))*2.)));
   if(isBackGlass){
     vec3 frosted=mix(vec3(.102,.129,.157),vec3(.149,.188,.227),smoothstep(-2.,26.,P.y));
     frosted+=vec3(.018)*hash(P.xy*6.);
     frosted+=vec3(.04,.08,.09)*causticWeb(P)*.22;
     gl_FragColor=vec4(mix(frosted,vec3(.48,.66,.72),edge*.65),0.90);
   }else{
     vec3 tint=mix(sky*.55+vec3(.09,.20,.23),vec3(.58,.84,.86),edge*.90);
     float alpha=clamp(.035+.24*fres+.58*edge,.025,.76);
     gl_FragColor=vec4(tint+studio(r)*.72,max(room,.62)*alpha);
   }
 #elif defined DROP
   vec3 c=vec3(.54,.74,.72)+studio(r)+.55*fres;
   gl_FragColor=G>.8 ? vec4(c,.24+.55*fres) : vec4(C*(.82+.35*n.y)+.16*fres,G>.69?.42:.97);
 #else
   float ripple=sin(P.x*7.4+tm*1.2+sin(P.z*4.8-tm*1.85))*cos(P.z*5.9-tm*.82);
   vec3 illum=studio(r);
   vec3 mirror=mix(aqua(r,2.1),sky,.70);
   float bands=smoothstep(.88,.99,sin(r.x*7.3+r.y*3.6+r.z*6.));
   float line=1.-smoothstep(.032,.17,min(26.-abs(P.x),14.-abs(P.z)));
   float glow=pow(sat(dot(r,normalize(vec3(.22,.48,-.87)))),19.);
   vec3 c=vec3(.045,.115,.132)+mirror*.92+illum*.82+vec3(.66,.86,.95)*(bands*.22+glow*.62+.31*line);
   c+=.17*(C-.31)+(.30+.19*ripple)*pow(abs(n.x)+abs(n.z),1.45);
   gl_FragColor=vec4(c,clamp(.42+.38*fres+.42*line+.36*glow+.53*length(n.xz),0.,.94));
 #endif
}
`;
export const post=`
varying vec2 vUv;
uniform sampler2D frame,depth,subject;
uniform float optics,oled;uniform vec3 lighting;uniform float haze,economy;uniform vec2 px;uniform float focus,macro,tm;
float distAt(vec2 uv){float z=texture2D(depth,uv).x;return .046*680./(680.-z*(680.-.046));}
void main(){
 vec2 q=vUv-.5;
 float d=distAt(vUv);
 float dif=abs(d-focus)*optics/max(.2,d);
 float blur=clamp((dif-.11)*3.45,0.,1.)*macro;
 float rad=blur*.012/px.y;
 float lod=log2(max(1.,rad*.46));
 vec3 rgb=textureLod(frame,vUv,lod).rgb;
 float ao=0.;
 if(economy>.5){rgb=mix(rgb,textureLod(frame,vUv,lod+.68).rgb,blur*.6);}else if(blur>.03){
    vec3 sum=rgb;float weight=1.;
    vec2 off=vec2(.53,.72);
    for(int i=0;i<7;i++){
      vec2 loc=vUv+off*px*rad;
      vec3 c=textureLod(frame,loc,lod).rgb;
      float w=.49+dot(c,c)*1.73;
      sum+=w*c;weight+=w;
      off=mat2(-.737,.676,-.676,-.737)*off;
      if(i==4)off*=.51;
    }
    rgb=sum/weight;
 }else{
   vec2 off=vec2(.72,.39);
   for(int i=0;i<5;i++){
     float dz=d-distAt(vUv+off*px*(3.+float(i)*.88));
     ao+=smoothstep(.003,.021,dz)*exp(-max(dz,0.)*9.);
     off=mat2(-.737,.676,-.676,-.737)*off;
   }
   rgb*=1.-.058*ao;
 }
 vec4 shrimp=texture2D(subject,vUv);
 rgb=rgb*(1.-shrimp.a)+shrimp.rgb;
 rgb=(rgb-.24)*1.045+.24;
 rgb*=1.-.38*dot(q,q);
 rgb+=vec3(.004,.014,.018);
 rgb*=lighting;
 rgb=mix(rgb,vec3(.24,.32,.18),haze*(.28+dot(q,q))*(1.-.87*shrimp.a));
 rgb=max(rgb,vec3(0.));
 // IPS (PC default): floor lift toward cool slate #1A2128-#26303A so driftwood & dark shrimp pop.
 vec3 ipsBase=vec3(.102,.129,.157);
 vec3 ips=mix(ipsBase,rgb,smoothstep(0.,.14,max(rgb.r,max(rgb.g,rgb.b))))*.84+rgb*.22;
 ips+=vec3(.055,.068,.082)*pow(max(vec3(0.),1.-rgb),vec3(2.8));
 // OLED (Mobile): deeper blacks & richer saturation.
 vec3 vivid=(rgb-.036)*1.095;
 vivid=mix(vec3(dot(vivid,vec3(.25,.64,.11))),vivid,1.10);
 rgb=mix(ips,vivid,oled);
 float film=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 gl_FragColor=vec4(clamp(rgb+.010*(film-.5),0.,1.),1.);
}
`;
