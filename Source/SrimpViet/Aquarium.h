#pragma once
#include "Aquascape.h"
#include "Caridina.h"
namespace sv {
inline float svRoot(float x){
#if defined(__wasm__)
return __builtin_sqrtf(x);
#else
return sqrtf(x);
#endif
}
enum Part {Landscape,Glass,Shrimps,Surface,Objects,Total};
constexpr int budgets[]={485000,180,66000,18300,20000};
constexpr int population=24;
struct Impact {V origin; float age=99;};
struct Camera {V eye,focus;};
struct Tank {
    Mesh parts[Total]{};
    Animal shrimp[population]{};
    int active=0,detail=1,topology=0;
    Impact waves[5]{}; int waveIndex=0;
    V food{};float meal=0,time=0;
    int watch=0,mode=0;
    float azimuth=-.085f,elevation=.128f,zoom=1;
    float shotTime=0,pan=0;
    float lensAngle=0,lensPitch=.15f,lensRadius=5;
    float tracking=0,optical=1;
    V shift{};
    // Pan in view coordinates as fractions of the visible height.
    void translate(float x,float y){
        float size=.728f*lensRadius;
        V side{cosf(lensAngle),0,-sinf(lensAngle)};
        V vertical{-sinf(lensAngle)*sinf(lensPitch),cosf(lensPitch),-cosf(lensAngle)*sinf(lensPitch)};
        shift=shift+(side*x+vertical*y)*size;
        V base=view.focus;
        V candidate=base+(side*x+vertical*y)*size;
        shift.x=clamp(shift.x,-24,24)-candidate.x+clamp(candidate.x,-25,25);
        shift.y=clamp(shift.y,-22,22)-candidate.y+clamp(candidate.y,.55f,25.5f);
        shift.z=clamp(shift.z,-13,13)-candidate.z+clamp(candidate.z,-13.5f,13.5f);
    }
    void drag(float dx,float dy,float scale){
        azimuth+=dx;
        elevation=clamp(elevation+dy,mode==2?.1f:.021f,1.42f);
        zoom=clamp(zoom*scale,.005f,60.f);
    }
    Camera view{};bool first=true;
    void bind(int part,Vertex* v,unsigned* i){
        parts[part]={v,i,budgets[part],budgets[part]*6};
    }
    void ripple(float x,float z){
        waves[waveIndex]={{clamp(x,-25.7f,25.7f),waterY,clamp(z,-13.8f,13.8f)},0};
        waveIndex=(waveIndex+1)%5;
    }
    void preset(int i){
        shift={};mode=i;zoom=1;shotTime=0;pan=0;
        azimuth=i==1?.265f:(i==2?-.12f:(i==0?-.085f:0));
        elevation=i==1?.198f:(i==2?.48f:(i==4?.282f:(i==3?.298f:.226f)));
        if(i==2)ripple(0,5);
    }
    // Smooth polar coordinates so rotating through half a turn never crosses the animal.
    void camera(float dt,float aspect){
        const Animal& a=shrimp[watch];
        bool macro=mode==0||mode==3;
        float k=first?1:1-expf(-dt*3.8f);
        tracking=mix(tracking,cosf(a.yaw),k);
        float arc=sinf(shotTime*.39f-.72f);
        float yaw=azimuth,pitch=elevation;
        float radius=4.89f*a.scale;
        V focus=a.world({-.227f-.53f*smooth((1-zoom)*1.8f),.041f,0});
        if(mode==1){
            radius=76.5f;
            float wide=clamp((zoom-.085f)*1.08f);
            focus={0,mix(1.35f,9.55f,wide),mix(6.1f,0,wide)};
            pitch=mix(.085f,elevation,smooth(zoom*2.5f))+(1-smooth(zoom*2.5f))*(elevation-.198f);
        }else if(mode==2){
            radius=17.f;
            focus={0,waterY,4};
        }else if(mode==3){
            // Drift from a three-quarter portrait towards the side. Allow manual offset.
            yaw+=tracking*(-.42f+.36f*arc);
            pitch+=.101f*cosf(shotTime*.37f);
            radius=(4.91f+.44f*sinf(shotTime*.28f))*a.scale;
            focus=a.world({-.39f-.174f*cosf(shotTime*.43f),.053f,0});
        }else if(mode==4){
            focus={pan,1.12f,6.56f};
            radius=15.78f;
        }
        if(macro && !active){focus={0,2,6};radius=19;}
        float adjust=clamp((macro?1.19f:(mode==4?.91f:1.53f))/aspect,1,4.25f);
        if(mode==1)adjust=clamp(1.50f/aspect,1,7.5f);
        radius=clamp(radius*zoom*adjust,1.18f,clamp(125.f*adjust,145.f,515.f));
        focus=focus+shift;
        focus.x=clamp(focus.x,-25,25);focus.y=clamp(focus.y,.55f,25.5f);focus.z=clamp(focus.z,-13.5f,13.5f);
        pitch=clamp(pitch,.016f,1.45f);
        float transit=first?1:1-expf(-dt*9.7f);
        float angleGain=first?1:1-expf(-dt*16.f);
        float yawDelta=atan2f(sinf(yaw-lensAngle),cosf(yaw-lensAngle));
        lensAngle+=yawDelta*angleGain;
        lensPitch=mix(lensPitch,pitch,angleGain);
        lensRadius=mix(lensRadius,radius,transit);
        view.focus=blend(view.focus,focus,transit);
        V ray{sinf(lensAngle)*cosf(lensPitch),sinf(lensPitch),cosf(lensAngle)*cosf(lensPitch)};
        // Stay outside the rim even when the subject is right against the glass.
        // Once on the glass, narrow the field of view for continuous magnification.
        float clip=700;
        auto exitPlane=[&](float c,float d,float end){
            if(absVal(d)<.00001f)return;
            float t=((d>0?end:-end)-c)/d;
            if(t>0&&t<clip)clip=t;
        };
        exitPlane(view.focus.x,ray.x,26.48f);
        exitPlane(view.focus.z,ray.z,14.48f);
        exitPlane(view.focus.y,ray.y,26.45f);
        float actual=clamp(lensRadius,clip,650);
        optical=actual/lensRadius;
        view.eye=view.focus+ray*actual;
        if(view.eye.y<.69f)view.eye.y=.69f;
        first=false;
    }
    void water(){
        Mesh& m=parts[Surface]; const int cached=m.ni; m.reset();
        constexpr int nx=176,nz=96;
        // Separable phase tables keep the number of trigonometric calls linear
        // in grid dimensions, independent of the surface area.
        struct Phases { V cosine,sine; };
        Phases col[nx+1],row[nz+1];
        for(int j=0;j<=nx;j++){
            float x=-26+52.f*j/nx;
            V a{.94f*x,-.4f*x,x*2.34f};
            col[j]={{cosf(a.x),cosf(a.y),cosf(a.z)},{sinf(a.x),sinf(a.y),sinf(a.z)}};
        }
        for(int i=0;i<=nz;i++){
            float z=-14+28.f*i/nz;
            V a{.8f*z+time*1.81f,1.47f*z-time*1.55f,1.77f*z+time*3.3f};
            row[i]={{.041f*cosf(a.x),.031f*cosf(a.y),.015f*cosf(a.z)},
                    {.041f*sinf(a.x),.031f*sinf(a.y),.015f*sinf(a.z)}};
        }
        for(int i=0;i<=nz;i++)for(int j=0;j<=nx;j++){
            float x=-26+52.f*j/nx,z=-14+28.f*i/nz;
            const auto& a=col[j];const auto& b=row[i];
            float y=waterY+a.sine.x*b.cosine.x+a.cosine.x*b.sine.x
                    +a.cosine.y*b.cosine.y-a.sine.y*b.sine.y
                    +a.sine.z*b.cosine.z+a.cosine.z*b.sine.z;
            float crest=0;
            for(const auto& w:waves)if(w.age<4){
                float d=svRoot(sq(w.origin.x-x)+sq(w.origin.z-z)),v=d-w.age*6.65f;
                if(absVal(v)>5.1f)continue;
                float amp=.39f*expf(-w.age*1.12f-.35f*v*v);
                y+=amp*cosf(4.1f*v);crest+=amp;
            }
            m.point({x,y,z},up,blend(rgb(0x498481),white,clamp(crest*2)),.94f);
            if(!cached&&i&&j){int b=m.n-1;m.quad(b-nx-2,b-1,b,b-nx-1);}
        }
        if(cached)m.ni=cached;
        for(int i=0;i<=nz;i++)for(int j=0;j<=nx;j++){
            int k=i*(nx+1)+j;
            V du=m.v[k+(j<nx)].position-m.v[k-(j>0)].position;
            V dv=m.v[k+(i<nz)*(nx+1)].position-m.v[k-(i>0)*(nx+1)].position;
            m.v[k].normal=unit(cross(dv,du));
        }
    }
    void particles(){
        Mesh& m=parts[Objects];m.reset();
        Rng rnd{243};if(custom&&waterY<1)return;
        for(int i=0;i<98;i++){
            float x=rnd.range(-24,24),z=rnd.range(-13,13);
            bool stream=i<42;if(custom&&airX>30&&stream)continue;
            float speed=stream?rnd.range(.12f,.25f):rnd.range(.007f,.025f);
            float y=fract(time*speed+rnd.next())*22;
            float eddy=.16f*sinf(y*1.4f+time*1.7f+i);
            if(!stream){x+=1.18f*sinf(time*.39f+i)+eddy;z+=.44f*cosf(time*.57f+i); }
            if(custom)y*=clamp((waterY-1)/22);float r=stream?rnd.range(.038f,.104f):rnd.range(.013f,.036f);
            if(stream){x=(custom?airX:-18)+x*.036f+eddy+y*.068f;z=(custom?airZ:-8)+z*.066f;r*=.12f+.88f*smooth((22.f-y)*3.8f);}
            m.ell({x+.24f*sinf(i*2+y),y+1,z+.23f*cosf(y*1.67f+i)},{r,r*.95f,r},rgb(0xbcdad2),6,4,.98f);
        }
    }
    void edible(float x,float z,float altitude,float mass,int kind){
        Mesh& m=parts[Objects]; Rng rnd{561};
        float y=bed(x,z)+.12f+altitude;
        if(kind==3){
            // Dried Indian almond leaf, hugging the substrate as it settles.
            V rib[21];
            for(int i=0;i<=20;i++){
                float k=i/20.f, u=(k-.5f)*4.8f;
                float span=.043f+1.18f*sinf(pi*k)*(.73f+.46f*k);
                for(int j=0;j<=8;j++){
                    float t=j*.25f-1.f,v=t*span;
                    float xx=x+u-.24f*v,zz=z+v+.24f*u;
                    V p{xx,bed(xx,zz)+altitude+.105f+.09f*t*t+.044f*sinf(15*k+t),zz};
                    V c=blend(rgb(0x743617),rgb(0xb76e25),rnd.range(.15f,.73f));
                    m.point(p,up,(j==4||i%3==0)?c*1.29f:c,.23f);
                    if(i&&j){int n=m.n-1;m.quad(n-10,n-9,n,n-1);}
                    if(j==4)rib[i]=p;
                }
            }
            for(int i=1;i<=20;i++)m.rod(rib[i-1]+up*.02f,rib[i]+up*.02f,.035f,.032f,rgb(0xb48755),4,.74f);
        }else{
            V c=rgb(kind==1?0x729932:(kind==2?0xe06c34:0xe5af5a));
            for(int j=0;j<11;j++){
                float k=clamp(mass*2,.14f,1)*rnd.range(.065f,.14f);
                V p{x+.27f*cosf(j*3.83f),y+rnd.range(-.036f,.13f),z+.19f*sinf(j*3.83f)};
                m.ell(p,{k,k*.79f,k*.77f},c,7,4,.23f,.25f);
            }
        }
    }
    void husk(float x,float z,float dir,float size){
        Mesh& m=parts[Objects]; V shell=rgb(0xb5bcad);
        for(int j=0;j<8;j++){
            float xx=x+dir*j*.17f*size;
            V p{xx,bed(xx,z)+.18f,z+.02f*j};
            float r=(.21f-.016f*j)*size;
            m.ell(p,{r*1.14f,r,r*.95f},shell,7,4,.74f);
            if(j<5)for(int a=-1;a<=1;a+=2)m.rod(p,p+V{-.15f,-.10f,.37f*a},.011f,.006f,shell,3,.74f);
        }
    }
    void render(bool includeSurface=true){
        Mesh& m=parts[Shrimps];m.reset();
        int secondary=0; unsigned key=1;
        for(int i=0;i<active;i++){
            Animal& a=shrimp[i];
            bool macro=mode==0||mode==3;
            float d=len(view.focus-a.pos)+lensRadius*.67f;
            if(mode==2&&view.eye.y>23.f&&view.focus.y>20.f)continue;
            if(macro&&i!=watch){
                V r=view.eye-view.focus;
                float t=dot(a.pos-view.focus,r)/(dot(r,r)+.0001f);
                if(len(a.pos-view.focus)>lensRadius*1.42f+3.1f)continue;
                // Avoid a nearer shrimp covering the tracked subject in close-up.
                if(t>.06f&&t<1.4f&&len(a.pos-view.focus-r*t)<1.29f*a.scale+.78f)continue;
            }
            
            int lod=2;
            if(macro&&i==watch)lod=detail?0:1;
            else if(mode!=2&&d<19.f&&secondary<(detail?4:1)){lod=1;secondary++;}
            Caridina body{m,a,a.clock,0,0,0,lod};
            // Rig, LOD and egg sac each affect the index buffer, including when
            // they change without a change in the number of visible shrimp.
            key=key*37u+1u+lod*6u+(a.breed==1?4u:a.lake()?2u:0u)+a.eggs;body.draw(i);
        }
        topology=int(key);if(includeSurface)water();
        particles();
    }
};
}
#undef SV_SQRT
