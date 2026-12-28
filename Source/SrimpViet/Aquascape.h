#pragma once
#include "TankMath.h"
namespace sv {
inline float waterY=23;
struct Scape {
    Mesh& m; Rng rnd{97151}; int lake=0; bool portable=false;
    void stone(V pos,V r,unsigned seed){
        Rng rand{seed};int n=portable?12:18;
        for(int i=0;i<=12;i++){
            float h=i*pi/12;
            for(int j=0;j<n;j++){
                float b=tau*j/n;V d{cosf(b)*sinf(h),-cosf(h),sinf(b)*sinf(h)};
                float f=.96f+.092f*sinf(d.x*8+d.z*5+seed)+.061f*cosf(d.y*12+d.x*4)+rand.range(-.055f,.055f);
                float vein=sq(sq(sq(.5f+.5f*sinf(d.y*16+d.x*7+d.z*5))));
                V p=pos+d*r*f+right*(.23f*d.y*r.y);
                V c=lake?blend(rgb(lake==1?0x34363e:0x654936),rgb(lake==1?0xadb3b9:0xdab184),vein*.46f+rand.next()*.27f):blend(rgb(0x383930),rgb(0x987d55),vein*.44f+rand.next()*.21f);
                c=blend(c,rgb(0x707c33),clamp(d.y-.29f)*rand.next()*(lake?.22f:1.f));
                m.point(p,unit({d.x/r.x,d.y/r.y,d.z/r.z}),c*clamp(.66f+d.y,.32f,1),.29f);
            }
            if(i)m.stitch(n);
        }
    }
    void leaf(V base,V axis,float width,float bend,V tint,int steps){
        V side=unit(cross(axis,up)),norm=unit(cross(side,axis));
        if(portable&&steps>4)steps=5;int seg=steps>4&&!portable?4:2;
        for(int i=0;i<=steps;i++){
            float k=float(i)/steps;
            V mid=base+axis*k+up*(bend*sinf(pi*k)),t=axis+up*(bend*pi*cosf(pi*k));
            float w=.001f+width*sinf(pi*k)*(.74f+.44f*k);
            for(int j=0;j<=seg;j++){
                float f=2.f*j/seg-1.f;
                V p=mid+side*(f*w)+norm*(.23f*w*absVal(f)+.046f*w*sinf(k*21)*f);
                V c=tint*(.47f+.47f*k+.09f*cosf(k*24+f*4)+.16f*absVal(f));
                if(j*2==seg)c=c*1.23f;
                m.point(p,unit(cross(side+norm*(f*.45f),t)),c,-.01f-k);
                if(i&&j){int b=m.n-1;m.quad(b-seg-2,b-seg-1,b,b-1);}
            }
        }
    }
    void plant(V p,float h,int count){
        for(int i=0;i<count;i++){
            float b=rnd.next()*tau;
            V d{cosf(b),0,sinf(b)};
            float y=h*rnd.range(.25f,1.f);
            V end=p+d*(rnd.range(.13f,.45f)*h)+up*(y*.65f);
            m.rod(p,end,h*.009f,h*.005f,rgb(0x557322),5);
            V color=blend(rgb(0x1c4c1d),rgb(0x64912c),rnd.next());
            leaf(end,d*(h*rnd.range(.27f,.62f))+up*rnd.range(-y*.2f,y*.52f),h*rnd.range(.055f,.134f),h*.082f,color,7);
        }
    }
    void moss(V p,float r,int count){
        if(portable)count=(count+1)/2;
        for(int i=0;i<count;i++){
            float a=tau*rnd.next(),h=rnd.range(.16f,1)*r;
            V d=V{cosf(a),0,sinf(a)}*r;
            V root=p+d*rnd.range(0,1);
            V axis=d*rnd.range(.08f,.42f)+up*h;
            V col=blend(rgb(0x366013),rgb(0xa1c929),rnd.next());
            leaf(root,axis,h*.077f,h*.12f,col,3);
            leaf(root+axis*.33f,axis*.42f+d*.29f,h*.071f,h*.092f,col,2);
        }
    }
    void limb(V p,V dir,float r,int depth){
        V bend{rnd.range(-1.8f,1.8f),rnd.range(-2,2),rnd.range(-1,1)};
        V u=unit(cross(dir,front)),v=unit(cross(dir,u));
        int slices=depth?32:12,rows=depth?29:12;
        for(int i=0;i<=rows;i++){
            float k=float(i)/rows;
            float radius=r*(1.05f-k*.91f)*(.95f+.12f*sinf(k*14));
            V mid=p+dir*k+bend*sinf(k*pi);
            for(int j=0;j<slices;j++){
                float a=tau*j/slices+.61f*k+.18f*sinf(8*k);
                V d=u*cosf(a)+v*sinf(a);
                float noise=.5f+.5f*sinf(j*17.1f+k*1.65f);
                V color=blend(rgb(0x211510),rgb(0x8b552e),noise*rnd.range(.44f,1));
                m.point(mid+d*(radius*(.81f+.23f*noise+.08f*rnd.next())),d,color,.14f);
            }
            if(i)m.stitch(slices);
        }
        for(int i=1;i<rows;i++){
            float k=float(i)/rows;
            V mid=p+dir*k+bend*sinf(k*pi);
            if(depth>0&&rnd.next()<.82f)moss(mid+up*(r*(1-k*.87f)*.90f),(.47f+r*.5f)*(1.1f-k*.6f),20);
            if(depth>0&&(i==9||i==16||i==23)){
                limb(mid,V{dir.x*.32f+rnd.range(-3,3),rnd.range(-2,5),rnd.range(-3,3)},r*.42f,depth-1);
            }
        }
    }
    void bottom(){
        const int nx=portable?136:208,nz=portable?72:112;
        for(int i=0;i<=nz;i++)for(int j=0;j<=nx;j++){
            float x=-26+52.f*j/nx,z=-14+28.f*i/nz;
            m.point({x,soil(x,z)-.05f+rnd.range(-.025f,.03f),z},up,rgb(lake?(lake==1?0x777066:0x967958):0x30231d)*rnd.range(.56f,1.21f));
            if(i&&j){int v=m.n-1;m.quad(v-nx-2,v-1,v,v-nx-1);}
        }
        // Denser grains in the camera's macro area.
        int dense=portable?2080:4800;
        for(int i=0;i<(portable?3000:6300);i++){
            float x=rnd.range(-25.91f,25.91f),z=rnd.range(-13.91f,13.91f);
            if(i>dense){x=rnd.range(-8,8);z=rnd.range(2,10);}
            float r=rnd.range(.078f,.239f);
            if(absVal(x)<8&&z>2&&z<10)r*=.78f;
            V c=blend(rgb(0x251e19),rgb(0x83624c),sq(rnd.next()));
            if(lake)c=blend(c,rgb(lake==1?0xd9d0bd:0xe5c58e),rnd.range(.15f,.85f));
            if(rnd.next()>.965f)c=rgb(0xb6936b);
            m.ell({x,soil(x,z)-.011f,z},{r,r*rnd.range(.5f,.91f),r*.91f},c,(i>dense?6:5),(i>dense?4:3),.17f,.23f,i+324);
        }
        m.box({0,-.77f,0},{52,1.51f,28},rgb(0x211b16));
        m.box({0,-1.78f,0},{53.3f,.53f,29.3f},rgb(0x222521));
        m.box({0,-11.1f,0},{52.7f,18.2f,28.7f},rgb(0x27241f));
    }
    void grazingRidge(){
        // One continuous submerged root, with a matching height function for foot placement.
        Rng gen{13617};
        constexpr int nx=226,nz=75;
        for(int i=0;i<=nz;i++)for(int j=0;j<=nx;j++){
            float x=-6+12.f*j/nx,z=4.12f+3.54f*i/nz;
            float cover=ridge(x,z);
            float grain=.5f+.5f*sinf(64.f*z+3.f*sinf(x*2+z*6)+sinf(x*4+z*15));
            float y=bed(x,z)+.022f*grain-.058f*(1-cover)+gen.range(-.009f,.009f);
            V norm=unit({bed(x-.023f,z)-bed(x+.023f,z),.046f,bed(x,z-.023f)-bed(x,z+.023f)});
            V tint=blend(rgb(0x241c13),rgb(0x866346),grain*gen.range(.33f,1));
            float mossy=.45f+.25f*sinf(2*x+z*11)+.29f*sinf(x*5+z*4);
            m.point({x,y,z},norm,lake?blend(rgb(0x353237),rgb(lake==1?0x85827e:0xb0916b),.55f*mossy+.25f*grain):blend(tint,rgb(0x66712e),.62f*mossy),.24f);
            if(i&&j){int q=m.n-1;m.quad(q-nx-2,q-1,q,q-nx-1);}
        }
        for(int group=0;group<(lake?56:portable?310:500);group++){
            float gx=gen.range(-5.3f,5.3f),gz=gen.range(4.6f,7.21f);
            float cluster=gen.range(.036f,.17f);
            float tall=smooth((absVal(gz-6)-.43f)*2.6f);
            for(int j=0;j<8;j++){
                float a=gen.next()*tau;
                float x=gx+gen.range(-cluster,cluster),z=gz+gen.range(-cluster,cluster);
                V base{x,bed(x,z)+.004f,z};
                float h=gen.range(.022f,.087f)*(1+1.38f*tall);
                V axis=V{.22f+.45f*cosf(a),1.f,.39f*sinf(a)}*h;
                V side=V{-sinf(a),0,cosf(a)}*(.105f*h);
                V norm=unit(cross(side,axis));
                V tint=blend(rgb(0x648020),rgb(0xbccf43),gen.next());
                for(int n=0;n<3;n++){
                    float frac=n*.5f;
                    V mid=base+axis*frac+right*(h*.31f*frac*frac);
                    V w=side*(n==1?1.f:.12f);
                    V col=tint*(.26f+.74f*frac);
                    m.point(mid-w,norm,col,.19f);
                    m.point(mid+w,norm,col,.19f);
                    if(n){int q=m.n-1;m.quad(q-3,q-2,q,q-1);}
                }
                if(j%2==0){
                    V tip=base+axis*.76f+side*3.f;
                    int q=m.n;
                    m.point(base+axis*.31f,norm,tint*.31f);
                    m.point(base+axis*.56f+side*.41f,norm,tint*.58f);
                    m.point(tip,norm,tint*.88f);
                    m.tri(q,q+1,q+2);
                }
            }
        }
    }
    void build(int kind=0,int gear=0){
        portable=(gear&16)!=0;lake=kind%2?kind:0; rnd.s=97151+kind*47389;
        m.reset();bottom();grazingRidge();
        if(lake){
            for(int i=0;i<51;i++){
                float x=rnd.range(-22,22),z=rnd.range(-10,-4.8f),r=rnd.range(1.7f,4.1f);
                float high=lake==1?1.1f+.64f*cosf((x+12)*.24f):1.21f+.7f*sinf(x*.22f);
                stone({x,bed(x,z),z},{r,r*high*1.47f,r*.85f},i+134);
            }
            for(int j=0;j<83;j++){
                float x=rnd.range(-24,24),z=rnd.range(-3,1.5f),r=rnd.range(.38f,1.7f);
                stone({x,bed(x,z)-.11f,z},{r,r*.73f,r*.69f},j+500);
                if(j%14==1) moss({x,bed(x,z)+r*.6f,z},.41f,8);
            }
            if(lake==3)for(int j=0;j<10;j++)plant({rnd.range(-21,22),1,-3},rnd.range(3,8),5);
            for(int i=0;i<210;i++){
                float x=rnd.range(-24,24),z=rnd.range(10.4f,13.1f);
                float r=rnd.range(.18f,.54f);
                m.ell({x,bed(x,z),z},{r,.59f*r,.76f*r},blend(rgb(0x736359),rgb(0xbda78c),rnd.next()),7,4,.23f,.13f,i+72);
            }
        }else{
        for(int i=0;i<30;i++){
            float x=rnd.range(-23.f,23.f),z=rnd.range(-11.f,-3.f);
            float r=rnd.range(1.15f,4.15f);
            stone({x,bed(x,z)-.46f,z},{r,r*rnd.range(.62f,1.81f),.76f*r},i+45);
            plant({x,bed(x,z),z-1.4f},rnd.range(4.1f,10.2f),9);
        }
        for(int i=0;i<18;i++){
            float x=rnd.range(-22,22);
            plant({x,1,-11},rnd.range(7,16),8);
        }
        if(kind==2){
            limb({17,1,-4},{-25,9,2},2.31f,2);limb({14,2,-6},{5,11,1},2.4f,1);
        }else{
        limb({-18,1,-2},{24,12,-1},2.75f,2);
        limb({-14,2,-3},{6,15,0},1.85f,1);
        limb({21,1,-6},{-10,9,4},2.4f,2);
        limb({-18,2,-2},{11,1.6f,2.4f},1.58f,1);
        }
        for(int i=0;i<30;i++){
            float x=rnd.range(-24,24),z=rnd.range(-1.5f,1.35f);
            float r=rnd.range(.6f,2.6f);
            V p{x,bed(x,z),z};
            stone(p,{r,r*.81f,r*.79f},i+121);
            moss(p+up*(r*.75f),r*.55f,15);
        }
        for(int i=0;i<60;i++){
            float x=rnd.range(-25,25),z=i<51?rnd.range(1.3f,2.94f):rnd.range(10.4f,13.5f);
            float r=rnd.range(.34f,1.32f);
            moss({x,bed(x,z),z},r,14);
        }
        for(int i=0;i<18;i++){
            float x=rnd.range(-23,23),z=rnd.range(-.8f,1.33f);
            plant({x,bed(x,z),z},rnd.range(1.1f,4.85f),10);
        }
        }
        if(gear&4) {
            m.rod({19,4,-10},{19,23,-10},.54f,.54f,rgb(0x353535),12);
            m.rod({19,20,-10},{19,20.47f,-10},.55f,.55f,rgb(0xf59042),12);
        }
        if(gear&8) m.box({9,26,-12},{7,2.5f,4.5f},rgb(0x242c2f));
        if((gear&3)==2)m.box({-21,15,-10},{3,6,2},rgb(0x383e3f));
        // Inflow pipe, filter intake and strainer.
        V pipe[21];float widths[21];
        pipe[0]={-19,7,-11};pipe[1]={-19,26,-11};widths[0]=widths[1]=.37f;
        for(int i=0;i<=17;i++){
            float a=pi*i/17;
            pipe[i+2]={-19,26+2.46f*sinf(a),-13.46f+2.46f*cosf(a)};
            widths[i+2]=.37f;
        }
        pipe[20]={-19,4,-15.92f};widths[20]=.37f;
        m.tube(pipe,widths,21,rgb(0x889e9e),16,.95f);
        for(int i=0;i<20;i++)m.rod({-19,6+.21f*i,-11},{-19,6.12f+.21f*i,-11},.72f,.72f,rgb(0x363935),16,.88f);
    }
    void glass(){
        m.reset();V c=rgb(0x99c8cf);
        for(int s=-1;s<=1;s+=2){
            m.box({26.08f*s,12.25f,0},{.16f,27.5f,28.3f},c);
            m.box({0,12.25f,14.06f*s},{52,.0f+27.5f,.12f},c);
        }
        m.box({0,-1.54f,0},{52.32f,.17f,28.3f},c);
    }
};
}
