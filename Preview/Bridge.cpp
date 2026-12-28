#include "../Source/SrimpViet/Aquarium.h"
using namespace sv;
constexpr int capacity=budgets[0]+budgets[1]+budgets[2]+budgets[3]+budgets[4];
static Vertex verts[capacity];
static unsigned indices[capacity*6];
static Tank sim;
#ifdef __wasm__
#define EX(name) __attribute__((export_name(#name)))
#else
#define EX(name)
#endif
extern "C" {
EX(boot) void boot(){
    int p=0;
    for(int k=0;k<Total;k++){
        sim.bind(k,verts+p,indices+p*6);p+=budgets[k];
    }
    Scape{sim.parts[Glass]}.glass();
    sim.ripple(-9,6);
    sim.water();
}
EX(levelsPtr) float* levelsPtr(){return levels;}
EX(fill) void fill(float value){waterY=23*value;}
EX(beginScape) void beginScape(int soil){
 custom=true;airX=50;
 Mesh &m=sim.parts[Landscape];m.reset();Rng rnd{531};
 m.box({0,-.77f,0},{52,1.51f,28},rgb(0x222528));
 m.box({0,-1.78f,0},{53.3f,.53f,29.3f},rgb(0x222521));
 m.box({0,-11.1f,0},{52.7f,18.2f,28.7f},rgb(0x27241f));
 if(soil<0)return;
 unsigned colors[]={0x33251e,0x493427,0x24201f,0x534337,0xb29877,0x807873,0x85543e,0x332d31};
 V c=rgb(colors[soil]);
 for(int j=0;j<=56;j++)for(int i=0;i<=104;i++){
   float x=i*.5f-26,z=j*.5f-14,y=bed(x,z);
   m.point({x,y,z},unit({bed(x-.25f,z)-bed(x+.25f,z),.5f,bed(x,z-.25f)-bed(x,z+.25f)}),y>.05f?c*rnd.range(.6f,1.27f):rgb(0x222528));
   if(i&&j){int b=m.n-1;m.quad(b-106,b-1,b,b-105);}
 }
 for(int j=0;j<4;j++)for(int i=0;i<=(j<2?104:56);i++){
   float x=j<2?i*.5f-26:j==2?-26:26,z=j>1?i*.5f-14:j?-14:14;
   m.point({x,0,z},front,c);m.point({x,bed(x,z),z},front,c*rnd.range(.55f,.9f));
   if(i){int b=m.n-1;m.quad(b-3,b-2,b,b-1);}
 }
 for(int i=0;i<2050;i++){
   float x=rnd.range(-25.9f,25.9f),z=rnd.range(-13.9f,13.9f),y=bed(x,z),r=rnd.range(.075f,.21f);
   if(y>.09f)m.ell({x,y,z},{r,r*.72f,r},c*rnd.range(.7f,1.6f),5,3,.21f);
 }
}
EX(place) void place(int k,float x,float z,float angle,float size,int seed,float support){
 Mesh &m=sim.parts[Landscape];Scape s{m};s.rnd.s=seed;s.portable=true;
 V p{x,bed(x,z)+support,z};V dir{cosf(angle),0,sinf(angle)};
 if(k<16){
  airX=x;airZ=z;
  float r=1.2f+(k%3)*.32f;
  m.rod(p,p+up*7,r,r,rgb(0x252a30),18);
  for(int i=0;i<12;i++)m.rod(p+up*(.45f+i*.51f),p+up*(.68f+i*.51f),r+.15f,r+.15f,rgb(0x444b4c),18);
  m.rod(p+up*7,{x,25,z},.49f,.49f,rgb(0x93abab),14);
  m.rod({x,25,z},{x*.82f,25,z*.85f},.5f,.5f,rgb(0x93abab),12);
 }else if(k<34){s.lake=k==33?3:0;s.stone(p+up*(size*.87f),{3.31f*size,(k==33?4.7f:3.2f)*size,2.64f*size},seed);}
 else if(k<36){
   V v=(dir*8+up*(k==34?4.f:8.f))*size;
   s.limb(p,v,1.45f*size,0);
   for(int j=1;j<5;j++)s.limb(p+v*(j*.16f),V{dir.x*4.f,2.f+j,dir.z*4.f+(j%2?2.f:-2.f)}*size,.65f*size,0);
 }else if(k<39){
   for(int i=0;i<14;i++)s.moss(p+V{s.rnd.range(-1.55f,1.55f),0,s.rnd.range(-1.2f,1.2f)}*size,size*(k==38?2.8f:k==37?1.05f:1.65f),24);
 }else if(k==39)s.plant(p,size*6,12);
 else if(k==40)m.box({x,27,z},{15,.7f,2},rgb(0xdddcd9));
 else if(k<=43){m.rod(p,{x,22,z},.52f,.52f,rgb(0x393d45),10);m.rod({x,20,z},{x,21,z},.53f,.53f,rgb(k==41?0xff5a11:0x35bddd),10);}
 else if(k==44)m.ell(p+up*.26f,{3,.24f,3},rgb(0xe7e5df),22,5);
}
EX(habitat) void habitat(int kind,int gear){
 custom=false;waterY=23;
    Scape{sim.parts[Landscape]}.build(kind,gear);
    sim.first=true;
    sim.ripple(0,6);
}
EX(condition) void condition(int i,int female,int illness){sim.shrimp[i].hen=female;sim.shrimp[i].ill=illness;}
EX(pose) void pose(int i,int id,int breed,int variant,float grade,int eggs,float x,float z,
                   float lift,float yaw,float scale,float stride,float walk,float burst,
                   int state,float rest,float groom,float dt){
    Animal& a=sim.shrimp[i];
    if(a.identity!=id){
        auto hen=a.hen;auto ill=a.ill;a=Animal{};a.hen=hen;a.ill=ill; a.identity=id; a.brush=fract(id*.319f);a.yaw=yaw;
    }
    a.turn=clamp(atan2f(sinf(yaw-a.yaw),cosf(yaw-a.yaw))/(dt+.0001f),-2,2);
    a.breed=breed;a.variant=variant;a.grade=grade;a.eggs=eggs!=0;
    if(a.lake())scale*=.82f;
    a.pos={x,bed(x,z)+.534f*scale+.062f+lift,z};a.lift=lift;
    a.yaw=yaw;a.scale=scale;a.clock=sim.time+fract(id*.417f)*19.f;
    a.stride=stride;a.walk=walk;a.burst=burst;a.state=state;
    a.rest=rest;a.groom=groom;a.animate(dt);
}
EX(tick) void tick(float dt,float aspect,float clock,int count,int watch,int detail){
    sim.active=count;sim.watch=watch;sim.detail=detail;
    sim.time+=clock;sim.shotTime+=dt;
    for(auto& w:sim.waves) w.age+=dt;
    sim.camera(dt,aspect);sim.render(sim.view.focus.y>3 || sim.view.eye.y>19 || sim.mode==1);
}
EX(edible) void edible(float x,float z,float h,float mass,int k){sim.edible(x,z,h,mass,k);}
EX(husk) void husk(float x,float z,float d,float scale){sim.husk(x,z,d,scale);}
EX(height) float height(float x,float z){return bed(x,z);}
EX(topology) int topology(){return sim.topology;}
EX(overflow) int overflow(){int v=0;for(int i=0;i<Total;i++)if(sim.parts[i].overflow)v|=1<<i;return v;}
EX(translate) void translate(float x,float y){sim.translate(x,y);}
EX(focal) float focal(){return sim.optical;}
EX(center) void center(float x){sim.pan=clamp(x,-20.f,20.f);}
EX(magnify) void magnify(float z){sim.zoom=z;}
EX(selectView) void selectView(int k,int id){
    sim.preset(k); sim.watch=id;
}
EX(orbit) void orbit(float x,float y,float z){
    sim.drag(x,y,z);
}
EX(disturb) void disturb(float x,float z){sim.ripple(x,z);}

EX(lens) float* lens(){return &sim.view.eye.x;}
EX(animal) float* animal(int i){return &sim.shrimp[i].pos.x;}
EX(behavior) int behavior(int i){return sim.shrimp[i].state;}
EX(count) int count(int k){return sim.parts[k].n;}
EX(elements) int elements(int k){return sim.parts[k].ni;}
EX(vertices) Vertex* vertices(int k){return sim.parts[k].v;}
EX(tris) unsigned* tris(int k){return sim.parts[k].idx;}
EX(pellet) float* pellet(){return &sim.food.x;}
EX(remaining) float remaining(){return sim.meal;}
EX(seconds) float seconds(){return sim.time;}
EX(snap) void snap(){sim.first=true;}
}
