#pragma once
#include "TankMath.h"
namespace sv {
struct Animal {
    V pos; float yaw,scale,clock=0,stride=0,walk=0,turn=0,burst=0,lift=0;
    int state=0,breed=0,variant=0,identity=-1;
    bool eggs=false;int hen=0,ill=0;
    float groom=0,rest=0,grade=.8f;
    float brush=0, brushRate=1.57f, paddle=0, flexTurn=0, kick=0, cycleAngle=0;
    bool lake()const{return breed==1||(breed>=7&&breed<=11)||(breed>=22&&breed<=27);}
    void animate(float dt) {
        float rate=state==2?2.43f:(state==0?1.49f:.76f);
        float modulation=1+.125f*sinf(clock*2.67f)+.09f*cosf(clock*3.73f);
        if(lake())rate=state==2?3.9f:2.78f;
        brushRate=mix(brushRate,rate*modulation,1-expf(-dt*8));
        brush=fract(brush+dt*brushRate);
        paddle+=dt*(15.5f+15.f*smooth(lift*5.f)+1.34f*sinf(clock*.96f));
        if(paddle>tau)paddle-=tau;
        flexTurn=mix(flexTurn,turn,1-expf(-dt*6));
        kick=mix(kick,burst,1-expf(-dt*27));
        cycleAngle+=dt*(2.3f+.41f*cosf(clock*.83f)+.83f*walk);
        if(cycleAngle>tau)cycleAngle-=tau;
    }
    // Cardinal shrimp stand higher on their walking legs, with a raked head.
    float stance(float x)const{
        if(!lake())return 0;
        return (.227f-.194f*clamp(x,-1.3f,1.58f))*(1.f-.76f*smooth(lift*2.f));
    }
    V world(V p)const{
        p.y+=stance(p.x);
        float c=cosf(yaw),s=sinf(yaw);
        return pos+V{c*p.x-s*p.z,p.y,s*p.x+c*p.z}*scale;
    }
    V ground(V p)const{
        V w=world(p);
        return {p.x, clamp((bed(w.x,w.z)-.006f-pos.y+lift)/scale-stance(p.x),lake()?-1.37f:-.86f,-.26f), p.z};
    }
};
struct Coat {
    int signature=-1, count=0;
    V* data;
};
inline V mainColors[9660],otherColors[24][820];
inline Coat heroCoat{};
inline Coat ordinaryCoats[24]{};
struct Caridina {
    Mesh& m; const Animal& a;
    float t,bob,flex,flap; int lod;
    V milk=rgb(0xeee6d3),red=rgb(0xbd0c16),clear=rgb(0xa59c89);
    // Banded pigment fields follow each plate, with a ragged boundary.
    Coat* colors=nullptr;
    int pigmentIndex=0;
    V pigment(float x,float h,float angle,int segment){
        int index=pigmentIndex++;
        if(index<colors->count)return colors->data[index];
        V col=paint(x,h,angle,segment);
        colors->count=index+1;
        return colors->data[index]=col;
    }
    V paint(float x,float h,float angle,int segment){
        float u=x+.008f*sinf(64*angle+x*7)+.022f*sinf(23*angle+segment*1.75f)+.018f*sinf(9*angle+x*17)+.018f*sinf(angle*3);
        float r=0;
        float spot=.5f+.5f*sinf(71*x+1.6f*sinf(angle*4))*sinf(angle*27+sinf(x*25));
        u+=.019f*(spot-.5f);
        if(segment==0){
            r=(u<-.99f|| (u>-.825f+.048f*h && u<-.22f-.042f*h))?1.f:0.f;
            if(sq((x+.66f)/.085f)+sq((h-.93f)/.08f)<1) r=0;
        }else if((u>.24f-.055f*h+.045f*sinf(4*angle) && u<.47f+.01f*h && h>-.54f) ||
                (u>.83f-.036f*h && u<1.04f-.045f*h))r=1;
        // Colour fields for cold-water and lake species. Inherited variant moves the edges.
        float d=u+.016f*(a.variant-2);
        switch(a.breed){
        case 12:case 13:case 14:case 15:r=absVal(sinf(14*d+2*h))>.84f||spot>.87f||h>.89f?0:1;break;
        case 16:case 21:r=.97f;break;
        case 17:case 18:case 22:r=absVal(sinf(d*15+h*2))>.58f?1:.03f;break;
        case 19:r=d<-.7f||spot>.91f?0:1;break;
        case 20:r=sinf(d*8.f+a.variant*2.f)>0?1:.06f;break;
        case 23:case 24:case 25:case 26:case 27:r=spot>.84f||absVal(h-.27f)<.045f?0:1;break;
        default:r=a.breed>=36&&absVal(d)<.36f?.26f:.98f;break;
        case 1:{
            // Small, staggered white pinpoints on a deep ruby carapace.
            float row=(h+.73f)*1.76f+.052f*sinf(18*x+angle);
            float line=float(int(row+3.f));
            float col=5.35f*(x+1.2f)+.36f*line+.13f*sinf(x*12+line*4)+a.variant*.21f;
            float rad=.101f+.022f*sinf(line*16+float(int(col+4))*5);
            float d2=sq((fract(col)-.5f)/rad)+sq((fract(row)-.5f)/rad);
            r=(h<-.63f||x<-1.01f)?1.f:smooth((d2-.26f)*.9f);
            break;}
        case 10: case 11: {
            float p=(x+.98f)*4.25f+.17f*a.variant;
            float row=(h+.6f)*1.86f+.17f*sinf(13*x+a.variant);
            float spots=sq((fract(p+.43f*int(row+2))-.5f)*4.55f)+sq((fract(row)-.5f)*4.1f);
            r=1.f-smooth((1.3f-spots)*1.65f)*(a.breed==1?1.f:.79f);
            if(x<-.97f||h<-.74f)r=.82f;
            break;}
        case 3:r=1-smooth((d+.66f)*.63f);break;
        case 4:r=(d>.11f&&d<.4f)||d< -1.05f||d>.89f?0:1;break;
        case 5:r=(d>-.21f&&d<.15f)||(d>.69f&&d<.81f)?0:1;break;
        case 6:r=d> .82f&&d<.97f||d< -1.07f?0:1;break;
        case 7:r=absVal(sinf((d+.11f*h)*9.1f))>.73f?0:1;break;
        case 8:r=absVal(d-.39f+.07f*h)<.059f||absVal(d+.29f+.06f*h)<.052f?0:1;break;
        case 9:r=(absVal(sinf(d*16.f-h))>.92f||absVal(h-.34f)<.079f)?.04f:1;break;
        case 0:case 2:if(a.variant>1&&segment==0&&d>-.5f&&d<-.22f+.04f*(a.variant-1))r=1;
                if(a.variant==3&&segment>0&&d>.23f&&d<.34f)r=0;
        }
        V c=blend(milk,red,r)*(.88f+.16f*a.grade);
        c=blend(c,clear,sq(spot)*.065f+smooth((-x-1.025f)*4.f)*.56f);
        if(segment>0 && spot>.966f)c=blend(c,milk,.29f);
        if(h<-.32f)c=blend(c,clear,clamp((-h-.32f)*.61f));
        return c*(.91f+.09f*h+.032f*sinf(x*88+angle*21)*sinf(angle*37-x*28));
    }
    // Continuous head carapace and six independently hinged abdominal tergites.
    void shell(V* chain){
        const int slices=lod>1?8:lod?16:56;
        const float X[]={-1.245f,-1.18f,-1.09f,-.94f,-.77f,-.57f,-.38f,-.23f,-.145f,-.102f};
        const float Y[]={.139f,.127f,.099f,.057f,.015f,-.004f,-.013f,-.01f,.001f,.017f};
        const float H[]={.009f,.051f,.13f,.21f,.277f,.302f,.302f,.268f,.233f,.20f};
        const float W[]={.012f,.052f,.103f,.16f,.203f,.223f,.227f,.216f,.196f,.176f};
        int steps=lod>1?1:lod?2:8;
        for(int i=0;i<=9*steps;i++){
            int j=i/steps;if(j==9)j=8;float k=float(i)/steps-j;
            float x=mix(X[j],X[j+1],k),y=mix(Y[j],Y[j+1],k)+bob;
            float h=mix(H[j],H[j+1],k),w=mix(W[j],W[j+1],k);
            if(a.lake()){
                h*=.77f-.066f*smooth((x+.81f)*1.8f);w*=.73f;
                y+=.036f*smooth((-x-.69f)*2.6f);
            }else h*=1.035f;
            float slope=(H[j+1]-H[j])/(X[j+1]-X[j]),pitch=(Y[j+1]-Y[j])/(X[j+1]-X[j]);
            for(int b=0;b<slices;b++){
                float q=tau*b/slices,c=cosf(q),s=sinf(q);
                float xx=x+.042f*c*smooth((-x-.67f)*2);
                V norm=unit({-slope-pitch*c,c,s*h/w});
                
                V col=pigment(xx,c,q,0)*(i==9*steps?.70f:1.f);
                if(a.ill==2&&xx<-.86f&&sinf(q*14+xx*50)>.65f)col=white;
                if(a.hen&&xx>-.71f&&xx<-.39f&&c>.72f&&!a.eggs)col=blend(col,rgb(0xc6984a),.33f);
                m.point({xx,y+c*h,s*w},norm,col,.77f);
            }
            if(i)m.stitch(slices);
        }
        const float radius[]={.255f,.252f,.238f,.209f,.17f,.132f,.084f};
        const float width[]={.23f,.24f,.214f,.18f,.143f,.108f,.073f};
        const float length[]={.234f,.22f,.198f,.18f,.19f,.266f};
        chain[0]={-.215f,.009f+bob,0};
        float rest=-.215f;
        for(int j=0;j<6;j++){
            // The third somite acts as the hinge. Relax the arch during a swim.
            constexpr float resting[]={.25f,.21f,.04f,-.355f,-.33f,-.19f};
            constexpr float lakeRest[]={.015f,.045f,.012f,-.061f,-.084f,-.071f};
            float rot=mix(a.lake()?lakeRest[j]:resting[j]*(a.eggs?1.14f:1.f),.035f-.031f*j,smooth(a.lift*2.8f))-.067f*flex*(j+1)*(j+1)+.035f*sinf(a.cycleAngle-j*.53f);
            V dir{cosf(rot),sinf(rot),.031f*sinf(a.cycleAngle-j*.48f)-.009f*j*a.flexTurn};
            V high{-dir.y,dir.x,0};
            float section=length[j]*(a.lake()?1.155f:1.f);
            chain[j+1]=chain[j]+dir*section;
            int rows=lod>1?2:lod?4:15;
            int capBegin=m.n;
            for(int i=0;i<=rows;i++){
                float k=float(i)/rows,l=k*1.15f-.075f;
                float shape=1+.048f*sinf(k*pi)-.095f*sq(sq(2*k-1));
                float w=mix(width[j],width[j+1],k)*(a.lake()?.78f:1.f);
                float h=mix(radius[j],radius[j+1],k)*(a.lake()?.70f:1.f);
                for(int b=0;b<slices;b++){
                    float q=tau*b/slices,c=cosf(q),s=sinf(q),skirt=clamp(-c*1.5f);
                    float offset=.052f*skirt*sinf(pi*k)+.026f*(1-c)*k;
                    V p=chain[j]+dir*(section*l+offset)+high*(h*c*shape-(a.eggs?.082f:a.hen?.067f:.034f)*skirt*sinf(pi*k))+front*(w*s*shape);
                    V norm=unit(dir*(.14f-.26f*cosf(k*pi))+high*c+front*(s*h/w));
                    V col=pigment(rest+length[j]*l+offset,c,q,j+1);
                    if(i==0||i==rows)col=col*.68f;
                    if(i==rows-1)col=blend(col,milk,.054f);
                    if(c<-.2f)col=blend(col,clear,.16f*(-c));
                    if(a.ill==1&&j==1&&k<.25f)col=milk;
                    if(a.ill==3&&sinf(q*13)*cosf(k*9)>.66f)col=rgb(0x7f371f);
                    if(a.ill==4)col=blend(col,milk,.62f);
                    m.point(p,norm,col,.73f);
                }
                if(i)m.stitch(slices);
            }
            // Overlapping end caps prevent pinholes at grazing angles during a tail flick.
            for(int i=1;i<slices-1;i++){
                m.tri(capBegin,capBegin+i+1,capBegin+i);
                int end=m.n-slices;
                m.tri(end,end+i,end+i+1);
            }
            rest+=length[j];
        }
    }
    // Five tail blades, each cambered around a central ray.
    void fan(V base,V prev){
        float angle=atan2f(base.y-prev.y,base.x-prev.x)-.028f+flap*.115f;
        for(int j=-2;j<=2;j++){
            float f=j*((a.lake()?.204f:.35f)+.08f*flap+.23f*flex+.15f*smooth(a.lift*3.f)),r=angle+.048f*absVal(float(j));
            V axis{cosf(r)*cosf(f),sinf(r),sinf(f)*cosf(r)},side{-sinf(f),.11f*j,cosf(f)};
            float length=.58f-.033f*absVal(float(j));
            for(int i=0;i<=10;i++){
                float k=i*.1f,width=.012f+.079f*sinf(pi*k)*(.72f+.48f*k);
                V middle=base+axis*(k*length)+up*(.034f*sinf(pi*k)+.028f*j);
                for(int b=0;b<8;b++){
                    float q=tau*b/8,c=cosf(q),s=sinf(q);
                    V norm=unit(up*(c*4)+side*s-axis*(.16f*cosf(k*pi)));
                    V col=blend(milk,clear,absVal(s)*.72f);
                    if((j==0&&k<.43f)||(j!=0&&k>.42f&&k<.72f&&absVal(s)<.9f)) col=red;
                    if(a.lake())col=blend(red,milk,smooth((k-.72f)*4.2f)*.88f);
                    m.point(middle+side*(s*width)+up*(.015f*c),norm,col,.62f);
                }
                if(i)m.stitch(8);
            }
            if(!lod)for(int h=-3;h<=3;h++){
                V p=base+axis*(.93f*length)+side*(.01f*h)+up*(.028f*j+.005f);
                m.rod(p,p+axis*(.045f+.012f*cosf(float(h)))+side*(.006f*h),.0028f,.0004f,clear,3);
            }
        }
    }
    void feelers(float s){
        V eye{-1.041f,(a.lake()?.172f:.147f)+bob,.131f*s};
        m.rod(eye+V{.041f,-.045f,-.055f*s},eye,.047f,.034f,rgb(0x9c5d38));
        m.ell(eye,{.047f,.046f,.048f},rgb(a.breed==1?0xfb6511:0x100a09),lod?8:18,lod?5:12,1);
        if(a.breed==1)m.ell(eye+V{-.021f,.004f,.033f*s},{.023f,.023f,.018f},rgb(0x541800),7,5,1);
        if(!lod)m.ell(eye+V{-.015f,.026f,.034f*s},{.009f,.009f,.009f},white,7,4,1);
        for(int j=0;j<4;j++){
            float phase=t*(1.16f+.21f*j)+s*1.4f+j*3+.36f*sinf(t*1.71f+s)+.44f*a.kick;
            V p{-1.11f,.083f+bob-j*.02f,s*.069f};
            V q=p+V{-.13f-.025f*j,.001f+.039f*cosf(phase),.04f*s};
            m.rod(p,q,.016f,.006f,j==1?milk:blend(clear,red,.36f));
            float radius[]={1.68f,1.10f,.84f,.41f};
            if(a.lake()){radius[0]=7.15f;radius[1]=6.36f;}else{radius[0]=2.30f;radius[1]=1.68f;}
            int count=lod?10:23;V pts[24];float widths[24];
            pts[0]=q;widths[0]=.009f;
            for(int i=1;i<count;i++){
                float k=float(i)/(count-1),wave=sinf(phase-1.7f*k);
                float lift=.177f-.57f*k+.23f*wave;
                if(j==1)lift=1.30f-.64f*k+.18f*wave;
                if(j==2)lift=.46f-.22f*k+.29f*wave;
                if(j==3)lift=-.47f+.17f*wave;
                if(a.lake()&&j<2)lift=(j==0?.21f:1.00f)-.44f*k+.18f*wave;
                if(a.lake()&&j==2)lift=1.60f-.21f*k+.27f*wave;
                lift-=a.groom*.41f*(1-k);
                float angle=(.20f+.27f*sinf(phase*.69f-k)+.27f*k+.13f*j)*s+a.flexTurn*.15f*k-.18f*a.kick*k;
                V d{-cosf(angle)*cosf(lift),sinf(lift),sinf(angle)*cosf(lift)};
                pts[i]=pts[i-1]+d*(radius[j]/(count-1));
                if(j<2&&a.lake())pts[i].y=clamp(pts[i].y,-.33f,5.f);
                widths[i]=.0051f-.0036f*k+.003f*sq(1-k);
            }
            m.tube(pts,widths,count,a.lake()?rgb(0xa75d46):clear,lod?3:5,.49f,rgb(0x74796e));
        }
        for(int j=0;j<3;j++){
            float phase=t*21+j*2+s*.6f;
            V p{-.946f+j*.034f,-.031f+bob,s*.034f},q=p+V{-.063f,-.115f+.019f*sinf(phase),.042f*s};
            m.rod(p,q,.019f,.014f,clear);
            m.rod(q,q+V{-.076f,-.057f+.041f*cosf(phase),.015f*s},.013f,.0035f,milk);
        }
    }
    void legs(float s){
        for(int j=0;j<5;j++){
            float phase=a.stride+j*2.089f+(s>0?pi:0);
            float x=-.84f+j*.16f;
            V hip{x,(a.lake()?-.128f:-.165f)+bob,.109f*s},elbow,knee,foot;
            if(j<2){
                // Opposed brushes gather biofilm, close and return it to the mouth.
                float q=fract(a.brush+t*.076f*j+s*.249f+j*.368f+.046f*sinf(t*3.2f+s));
                float pick=smooth((q-.06f)*3.2f)*(1-smooth((q-.65f)*3.15f));
                float rake=(a.lake()?.193f:.088f)*sinf(q*tau);
                V mouth{-.976f,-.167f+bob,.075f*s};
                V target=a.ground({-1.085f+.095f*j+rake,0,s*(.142f+.076f*j+(a.lake()?.108f*cosf(q*tau):0))});
                foot=blend(mouth,target,pick*(1-a.rest*(a.lake()?.09f:.57f)));
                if(j==0)foot=blend(foot,V{-1.22f-.18f*pick,.07f-.21f*pick,.089f*s},a.groom);
                foot.y-=.041f*sinf(pick*pi);
                elbow=hip+V{-.028f,-.095f,.054f*s};
                knee=blend(elbow,foot,.55f)+V{-.134f+.068f*pick,-.04f+.067f*pick,.028f*s};
            }else{
                // Stance is phase-locked to linear travel. Swing clearance follows the substrate.
                float f=fract(phase/tau),swing=smooth((f-.62f)/.38f);
                float step=(f-swing-.31f)*.42f*a.walk;
                float spread=(j-3)*(a.lake()?.398f:.28f)+.148f;
                foot=a.ground({x+spread+step,0,s*(.305f+.042f*cosf(phase)*a.walk)});
                foot.y+=.108f*sinf(pi*swing)*a.walk;
                elbow=hip+V{spread*.19f,-.064f,.069f*s};
                V dir=foot-elbow;
                float reach=a.lake()?.215f:clamp(.196f-len(dir)*.26f,.034f,.145f);
                knee=blend(elbow,foot,.45f)+unit(V{spread+.031f,.126f,.19f*s})*reach;
            }
            if(a.lift>.005f){
                float fold=smooth(a.lift*3.75f);
                knee=blend(knee,hip+V{.094f,-.074f,.096f*s},fold);
                foot=blend(foot,knee+V{.181f,-.071f,.01f*s},fold);
            }
            V ankle=blend(knee,foot,.73f)+V{-.022f,.002f,.015f*s};
            V joints[]={hip,elbow,knee,ankle,foot};
            for(int i=0;i<4;i++){
                V p=joints[i],q=joints[i+1];
                float w=(.0165f-.0027f*i)*(a.lake()?(j<2?1.03f:.85f):1.f);
                if(a.lake()){
                    V color=j<2?(i>1?white:i?rgb(0xf4e1d5):rgb(0xc27861)):blend(red,rgb(0x994322),.18f*i);
                    m.rod(p,q,w*1.18f,i==3?.0048f:w*.77f,color,lod?4:7,.49f);
                    if(i<3)m.ell(q,{w,w,w},color,5,3,.54f);
                    continue;
                }
                m.rod(p,blend(p,q,.31f),w*.85f,w,(i==3||j==1||a.breed==1||a.breed>=7)?clear:blend(red,clear,.35f),lod?4:7,.61f);
                m.rod(blend(p,q,.31f),q,w,(i==3?.0045f:w*.63f),a.lake()&&j<2?white:(i<2?blend(milk,clear,.22f):clear),lod?4:7,.55f);
                if(!lod&&i<3)m.ell(q,{w*.78f,w*.81f,w*.78f},clear,6,4,.63f);
            }
            if(j<2)for(int h=-3;h<=3;h++){
                V d=unit(foot-ankle);
                m.rod(foot,foot+d*(a.lake()?.064f:.041f)+V{h*.010f,.009f,h*.007f*s},a.lake()?.009f:.0046f,.0012f,a.lake()?white:milk,4);
            }
        }
    }
    void draw(int slot){
        colors=lod?&ordinaryCoats[slot]:&heroCoat;
        colors->data=lod?otherColors[slot]:mainColors;
        int key=lod*100000+int(a.grade*100.f)*256+a.breed*8+a.variant;
        if(colors->signature!=key){colors->signature=key;colors->count=0;}
        int start=m.n;
        constexpr unsigned palette[]={0xc51318,0x9a0c14,0x101720,0x1683d3,0x111922,0x820819,0x090f1a,0xad2319,0x432625,0xaf351f,0x1c586e,0xe6728a,0x101922,0xbd1716,0xe7ac23,0x221f25,0x100809,0xad2114,0x202326,0x211f26,0xd33920,0xedf4fd,0xa0281e,0xa30921,0xc33221,0xa22418,0xf8efec,0x4e9bbc,0xc21718,0x2384be,0xefbc19,0xee7626,0x341918,0xf5efde,0x282236,0x27864a,0xa60017,0x218cd5};
        red=rgb(palette[a.breed]);
        bool lake=a.lake();
        if(lake)clear=rgb(a.breed==10?0x54bbef:a.breed==11?0xffc6bc:0xf7f4ed);
        if(a.breed==24||a.breed==26)milk=rgb(0xffce41);else if(a.breed==8)milk=rgb(0xffd347);
        else if(a.breed==3||a.breed==10)milk=rgb(0xc7f4ff);
        else if(a.breed==1)milk=rgb(0xf6ffff);
        
        bob=.012f*sinf(4*t)+.006f*sinf(a.stride*2)*a.walk;
        flex=a.kick*1.17f+.16f*clamp(a.lift)*(.5f+.5f*sinf(t*9));flap=sinf(t*4.7f)+a.kick*sinf(t*22);
        V spine[7];shell(spine);
        if(lod>1){
            // Distant animals retain six hinged segments, walking legs, stalked eyes and a fanning tail.
            for(int j=-2;j<=2;j++){
                V v=spine[6],u=v+V{.45f-.032f*absVal(float(j)),.028f*flap-.04f,j*(.104f+.014f*flap)};
                m.rod(v,u,.053f,.032f,j?blend(red,milk,.39f):red,4);
            }
            for(int k=-1;k<=1;k+=2){
                float s=float(k);
                m.ell({-1.04f,.147f+bob,.133f*s},{.054f,.054f,.054f},rgb(a.breed==1?0xff7816:0x0b0b0c),5,3,1);
                V eye{-1.09f,.044f,.143f*s};
                for(int j=0;j<2;j++){
                    V p=eye+V{-.52f,.14f+.22f*j,.094f*s};
                    m.rod(eye,p,.012f,.007f,clear,3);
                    m.rod(p,p+V{-.64f,.28f*sinf(t*2+s+j)+.14f*j,.22f*s},.007f,.002f,clear,3);
                }
                for(int j=0;j<5;j++){
                    float x=-.86f+.17f*j;
                    V joint{x+.044f,-.27f,.29f*s};
                    V foot=a.ground({x+(j-2)*.16f+.1f*a.walk*sinf(a.stride+2*j+s),0,.36f*s});
                    if(j<2)foot.y+=.23f*(.65f+.5f*sinf(a.brush*tau+j+s));
                    foot=blend(foot,joint+V{.22f,-.09f,0},smooth(a.lift*4.f));
                    m.rod({x,-.16f,.11f*s},joint,.021f,.014f,clear,3);
                    m.rod(joint,foot,.014f,.006f,clear,3);
                }
            }
        }else{
        fan(spine[6],spine[5]);
        if(a.lake()){
          V root{-1.052f,.158f+bob,0},tip{-1.751f,.573f+bob,0};
          m.rod(root,tip,.048f,.0017f,red,10,.37f);
          for(int j=0;j<10;j++){
             V p=blend(root,tip,.10f+.08f*j);
             m.rod(p,p+V{-.041f,.058f,0},.010f,.001f,blend(red,clear,.13f),4);
          }
        }else m.rod({-1.08f,.158f+bob,0},{-1.41f,.165f+bob,0},.034f,.002f,milk,8);
        if(!lod&&!a.lake())for(int j=0;j<7;j++){
            V p{-1.12f-.034f*j,.18f-.003f*j+bob,0};
            m.rod(p,p+V{-.022f,.02f,0},.006f,.001f,clear,4);
        }
        for(int k=0;k<2;k++){
            float s=k?1.f:-1.f;
            feelers(s);legs(s);
            for(int j=0;j<5;j++){
                float beat=a.paddle-j*1.18f+s*.175f;
                V p=spine[j]+V{.042f,-.136f+.018f*j,.09f*s};
                V q=p+V{.083f+.058f*sinf(beat),-.133f+.023f*cosf(beat),s*.025f};
                m.rod(p,q,.021f,.026f,a.lake()?blend(red,clear,.24f):clear,6);
                for(int l=-1;l<=1;l++)
                    m.rod(q,q+V{.044f+.065f*sinf(beat-.67f)+.021f*l,-.082f+.011f*j,.018f*l},.013f,.002f,a.lake()?blend(red,clear,.48f):clear,5);
            }
        }
        }
        if(a.eggs){
            for(int j=0;j<(lod>1?5:13);j++){
                float h=j*2.4f;
                m.ell({-.121f+(lod>1?.126f:.051f)*j,-.245f+.041f*sinf(h)+bob+.014f*sinf(a.paddle-h),.089f*cosf(h)},
                      {.074f,.085f,.065f},j%2?rgb(0x947032):rgb(0x6b5422),lod>1?5:8,lod>1?3:5,.68f);
            }
        }
        float c=cosf(a.yaw),s=sinf(a.yaw);
        for(int j=start;j<m.n;j++){
            Vertex& v=m.v[j];V d=v.normal;
            if(a.lake())d=unit({d.x+.194f*d.y,d.y,d.z});
            v.position=a.world(v.position);
            v.normal={c*d.x-s*d.z,d.y,s*d.x+c*d.z};
        }
    }
};
}
