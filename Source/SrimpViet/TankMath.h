#pragma once
// Units: centimetres. Right-handed, Y up, camera on the +Z side.
#if defined(__wasm__)
extern "C" float sinf(float),cosf(float),expf(float);
extern "C" __attribute__((import_module("env"),import_name("atan2f"))) float atan2f(float,float);
#define SV_SQRT __builtin_sqrtf
#else
#include <cmath>
#define SV_SQRT sqrtf
#endif
namespace sv {
constexpr float pi = 3.14159265f, tau = 2*pi;
inline float clamp(float x,float a=0,float b=1){return x<a?a:(x>b?b:x);}
inline float absVal(float a){return a<0?-a:a;}
inline float fract(float a){return a-int(a)+(a<int(a)?1:0);}
inline float smooth(float t){t=clamp(t);return t*t*(3-2*t);}
inline float sq(float t){return t*t;}
inline float mix(float a,float b,float t){return a+(b-a)*t;}
struct V {
    float x,y,z;
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(float f)const{return {x*f,y*f,z*f};}
    V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
};
constexpr V up{0,1,0}, right{1,0,0}, front{0,0,1},white{1,1,1};
inline V blend(V a,V b,float t){return a+(b-a)*t;}
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float len(V a){return SV_SQRT(dot(a,a));}
inline V unit(V a){float k=len(a);return k<0.000001f?up:a*(1/k);}
inline V rgb(unsigned c){return V{float((c>>16)&255),float((c>>8)&255),float(c&255)}*(1.f/255);}
struct Rng {
    unsigned s;
    float next(){s=1664525u*s+1013904223u;return float(s>>8)*(1.f/16777216);}
    float range(float a,float b){return mix(a,b,next());}
};
struct Vertex {V position,normal,color; float finish;};
struct Mesh {
    Vertex* v; unsigned* idx;
    int maxV,maxI,n=0,ni=0; bool overflow=false;
    void reset(){n=ni=0;overflow=false;}
    void point(V p,V norm,V col,float gloss=.2f){
        if(n<maxV) v[n++]={p,norm,col,gloss}; else overflow=true;
    }
    void tri(int a,int b,int c){
        if(ni+3>maxI||a<0||b<0||c<0||a>=n||b>=n||c>=n){overflow=true;return;}
        idx[ni++]=a;idx[ni++]=b;idx[ni++]=c;
    }
    void quad(int a,int b,int c,int d){tri(a,b,c);tri(a,c,d);}
    void stitch(int count){
        int a=n-count*2;
        for(int i=0;i<count;i++){int j=(i+1)%count;quad(a+i,a+j,a+j+count,a+i+count);}
    }
    void ell(V p,V r,V col,int sides=10,int rings=6,float gloss=.35f,float variation=0,unsigned seed=41){
        Rng rand{seed};
        for(int j=0;j<=rings;j++){
            float f=pi*(float(j)/rings-.5f),u=cosf(f);
            for(int i=0;i<sides;i++){
                float a=tau*i/sides;
                V d{sinf(f),u*cosf(a),u*sinf(a)};
                float noise=variation*(rand.next()-.5f);
                V norm=unit({d.x/r.x,d.y/r.y,d.z/r.z});
                point(p+d*r*(1+noise),norm,col*(.87f+.13f*d.y+noise*.65f),gloss);
            }
            if(j) stitch(sides);
        }
    }
    // Parallel transport along a chain. The first and last sections can taper to a hair.
    void tube(const V* pts,const float* radii,int count,V col,int sides=6,float gloss=.32f,V tip={-1,0,0}){
        V u=up;
        for(int j=0;j<count;j++){
            V t=unit(pts[j+1<count?j+1:j]-pts[j?j-1:j]);
            if(absVal(dot(t,u))>.975f) u=absVal(t.z)<.9f?front:right;
            V b=unit(cross(t,u));u=cross(b,t);
            V c=tip.x<0?col:blend(col,tip,float(j)/(count-1));
            for(int i=0;i<sides;i++){
                float a=tau*i/sides;
                V d=u*cosf(a)+b*sinf(a);
                point(pts[j]+d*radii[j],d,c,gloss);
            }
            if(j) stitch(sides);
        }
    }
    void rod(V a,V b,float r,float end,V col,int sides=6,float gloss=.3f){
        V p[]={a,b};float w[]={r,end};tube(p,w,2,col,sides,gloss);
    }
    void box(V p,V size,V c,float gloss=.25f){
        V axes[]={right,up,front};
        for(int k=0;k<3;k++)for(int s=-1;s<=1;s+=2){
            V norm=axes[k]*float(s),center=p+norm*size*.5f;
            V a=axes[(k+1)%3]*size*.5f, b=axes[(k+2)%3]*size*(.5f*s);
            int base=n;
            point(center-a-b,norm,c,gloss);point(center+a-b,norm,c,gloss);
            point(center+a+b,norm,c,gloss);point(center-a+b,norm,c,gloss);
            quad(base,base+1,base+2,base+3);
        }
    }
};
inline float soil(float x,float z){
    return .35f+.135f*sinf(.7f*x+.5f*z)+.13f*cosf(.55f*z-.26f*x)+.04f*cosf(1.65f*x+.8f*z)
        +.95f*smooth((-z+2)*.083f)+.68f*smooth((absVal(x)-8)*.086f);
}
inline float ridge(float x,float z){
    float span=smooth((5.9f-absVal(x))*.57f);
    float d=absVal(z-(5.87f+.139f*sinf(.86f*x)));
    return span*smooth((1.53f-d)*.987f);
}
inline bool custom=false;
inline float levels[27*15],airX,airZ;
inline float bed(float x,float z){
 if(custom){
    float u=clamp((x+26)*.5f,0,25.999f),v=clamp((z+14)*.5f,0,13.999f);
    auto p=levels+int(v)*27+int(u);
    return .03f+mix(mix(*p,p[1],fract(u)),mix(p[27],p[28],fract(u)),fract(v));
 }
    float h=soil(x,z);
    float local=.79f-.012f*x+.041f*sinf(.84f*x)+.026f*sinf(2.9f*z+x);
    return mix(h,local,ridge(x,z)*.83f);
}
}
#undef SV_SQRT
