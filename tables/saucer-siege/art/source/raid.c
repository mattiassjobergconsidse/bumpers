#include "core.h"
// 1 skin 2 light 3 teeth and claws 4 dark 5 chrome 6 mouth 7 suit 8 rubber 9 glass 10 red enamel 11 paint 12 pale skin
#ifndef WHAT
#define WHAT 0
#endif
#ifndef VIEW
#define VIEW .3f,-.05f,0
#endif
#ifndef SHOT
#define SHOT .6f,0,0
#endif
#ifndef SIZE
#define SIZE 1100
#endif
#ifndef KEYL
#define KEYL -.45f,-.75f,.65f
#endif
static const float vw[3]={VIEW},st[3]={SHOT};int WW=SIZE,HH=SIZE;float ZOOM=.5f,YAW,PITCH,ROLL,CX,CY;V KEY={KEYL},FILL={-.95f,-.1f,.25f},RIM={.9f,.4f,-.1f};
__attribute__((constructor)) static void setv(){YAW=vw[0];PITCH=vw[1];ROLL=vw[2];ZOOM=st[0];CX=st[1];CY=st[2];}
static float cells(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=9,b=9;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){V c=v(X+i+.15f+.7f*hs(X+i,Y+j,Z+k),Y+j+.15f+.7f*hs(X+i+31,Y+j,Z+k),Z+k+.15f+.7f*hs(X+i,Y+j+57,Z+k));float d=len(sub(p,c));if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
static float mail(V p){return .006f*sinf(p.x*95)*sinf(p.z*95+1.57f*(fmodf(floorf(p.x*30),2)));}
static float brick(float u,float z,float w,float h){float r=floorf(z/h);u+=.5f*w*fmodf(fabsf(r),2);float a=fabsf(u/w-floorf(u/w)-.5f)*w,b=fabsf(z/h-r-.5f)*h;float g=fminf(w*.5f-a,h*.5f-b);float n=hs((int)floorf(u/w),(int)r,3);return .010f*cl(1-g/.012f,0,1)-.006f*n;}
static float hide(V p,float s){return .006f*cl(cells(mul(p,s))*2.2f,0,.7f)+.008f*(fbm(mul(p,s*.5f),3)-.45f);}
static float finger(V p,V a,V b,V c,float r){return U(cap(p,a,b,r,r*.8f),cap(p,b,c,r*.8f,r*.55f),r*.4f);}
// a hand at o reaching along d with u upwards: three long fingers and a thumb, each with a claw
static D hand(D r,V p,V o,V d,V u,float k){d=nrm(d);V s=nrm(cross(d,u));u=cross(s,d);float h=ell(p,add(o,mul(d,.06f*k)),v(.085f*k,.085f*k,.085f*k));D c={9,0};
#define W(a,b,e) add(o,add(add(mul(d,(a)*k),mul(s,(b)*k)),mul(u,(e)*k)))
 for(int i=0;i<4;i++){float w=(i-1)*.085f,L=i==1?1.f:.88f;V A=W(.10f,w,.02f),B=W(.27f*L,w*1.9f,.10f),C=W(.42f*L,w*2.3f,.02f),E=W(.56f*L,w*2.4f,-.10f);if(i==3){A=W(.02f,-.06f,-.04f);B=W(.12f,-.20f,-.10f);C=W(.24f,-.23f,-.16f);E=W(.34f,-.20f,-.24f);}h=U(h,finger(p,A,B,C,.040f*k),.025f*k);h=U(h,sph(p,B,.043f*k),.015f*k);c=mn(c,cap(p,C,E,.026f*k,.003f),3);}
 r=mn(r,h-hide(p,22)*.6f,1);return mn(r,c.d,3);}
// the head: a great ridged skull, three eyes, and a round mouth with teeth all the way in
static D face(D r,V h){V m=sx(h);float d=ell(h,v(0,.16f,.24f),v(.30f,.40f,.30f));d=U(d,ell(h,v(0,-.02f,-.02f),v(.21f,.24f,.24f)),.10f);d=U(d,cap(m,v(.24f,-.04f,.14f),v(.10f,-.20f,.20f),.055f,.05f),.05f);
 for(int i=0;i<3;i++){V q=rX(sub(h,v(0,.16f,.24f)),-.30f*i);d=U(d,sqrtf(powf(len(v(q.x/.30f,q.y/.40f,q.z/.30f))-1.0f,2)*.09f+powf(fabsf(m.x)-.07f-.085f*i,2))-.018f,.03f);}
 d=S(d,ell(m,v(.155f,-.19f,.09f),v(.085f,.07f,.055f)),.03f);d=S(d,ell(h,v(0,-.245f,.29f),v(.055f,.06f,.045f)),.02f);
 V o=sub(h,v(0,-.20f,-.12f));o=rX(o,-.10f);float R=sqrtf(o.x*o.x+o.z*o.z),a=atan2f(o.x,o.z);d=U(d,sqrtf(powf(R-.125f,2)+powf(o.y+.02f,2))-.050f-.010f*sinf(a*12),.035f);d=S(d,fmaxf(R-.105f+.35f*fabsf(o.y+.05f)*(o.y>-.05f),fabsf(o.y)-.22f),.015f);
 int pale=h.z<-.02f&&fabsf(h.x)<.2f;float n=hide(h,15);r=mn(r,d-n,noise(mul(h,7))>.60f&&!pale?11:pale?12:1);
 r=mn(r,fmaxf(R-.12f,fabsf(o.y-.12f)-.02f),6);
 for(int k=0;k<3;k++){int N=13-2*k;float s=6.2832f/N,i=roundf(a/s),u=i*s,rr=.108f-.020f*k,y=-.045f+.055f*k;V A=v(rr*sinf(u),y,rr*cosf(u)),B=v((rr-.062f)*sinf(u),y-.012f+.02f*k,(rr-.062f)*cosf(u));r=mn(r,cap(o,A,B,.0165f,.003f),3);}
 r=mn(r,ell(m,v(.150f,-.175f,.088f),v(.062f,.050f,.040f)),2);r=mn(r,ell(m,v(.146f,-.224f,.086f),v(.010f,.008f,.030f)),4);r=mn(r,sph(h,v(0,-.225f,.288f),.040f),2);r=mn(r,ell(h,v(0,-.264f,.288f),v(.007f,.006f,.022f)),4);
 r=mn(r,U(cap(m,v(.245f,-.13f,.155f),v(.075f,-.245f,.125f),.026f,.022f),cap(m,v(.23f,-.15f,.045f),v(.10f,-.225f,.045f),.020f,.016f),.01f)-n,1);
 for(int i=0;i<4;i++){V A=v(.19f,.02f,-.02f-.05f*i),B=v(.33f-.02f*i,.10f,.02f-.09f*i),C=v(.42f-.03f*i,.22f,.03f-.12f*i);r=mn(r,U(cap(m,A,B,.030f,.020f),cap(m,B,C,.020f,.004f),.01f),11);}
 return r;}
#if WHAT==0 // the invader, whole
#ifndef POSE
#define POSE 0
#endif
D map(V p){D r={9,0};float bd=len(v(p.x*.8f,p.y,p.z*.8f))-1.35f;if(bd>.3f){r.d=bd;return r;}if(p.z<-.35f)p.z=-.35f+(p.z+.35f)/1.38f;V m=sx(p);
 float t=ell(p,v(0,.02f,.24f),v(.33f,.23f,.31f));t=U(t,ell(p,v(0,.02f,-.12f),v(.22f,.17f,.24f)),.10f);t=U(t,ell(m,v(.12f,.03f,-.34f),v(.15f,.17f,.16f)),.08f);float ribs=.014f*sinf(p.z*52);float mus=S(t,cap(m,v(0,-.26f,.36f),v(0,-.24f,-.05f),.012f,.012f),.03f);r=mn(r,mus-(p.z<.08f&&p.z>-.22f?ribs*.7f:0),7);
 r=mn(r,sqrtf(powf(len(v(p.x,p.y-.02f,0))-.235f,2)*1.f+powf(p.z-.52f,2))-.038f,5); // collar
 r=mn(r,fmaxf(fabsf(p.z+.24f)-.035f,ell(p,v(0,.02f,-.24f),v(.245f,.205f,.4f))),5);r=mn(r,sph(p,v(0,-.19f,-.24f),.058f),10);
 r=mn(r,boxd(p,v(0,-.195f,.20f),v(.115f,.05f,.085f),.02f),5);for(int i=0;i<3;i++)r=mn(r,sph(p,v(-.065f+.065f*i,-.245f,.235f),.022f),i==1?2:10);r=mn(r,boxd(p,v(0,-.245f,.165f),v(.08f,.012f,.016f),.005f),4);
 for(int i=0;i<2;i++){float q=sinf((p.z+p.y)*85)*.006f;r=mn(r,U(cap(m,v(.10f,-.20f,.14f+.0f*i),v(.23f,-.22f,.02f),.028f,.028f),cap(m,v(.23f,-.22f,.02f),v(.24f,.18f,.02f),.028f,.028f),.02f)-q,8);}
 r=mn(r,cap(m,v(.10f,.27f,-.10f),v(.10f,.27f,.34f),.10f,.10f),10);
 r=mn(r,ell(m,v(.32f,.02f,.42f),v(.145f,.15f,.115f)),5); // shoulder
 for(int s=-1;s<2;s+=2){
#if POSE==0
  V A=v(.34f*s,.02f,.38f),B=s>0?v(.66f,-.16f,.22f):v(-.66f,-.05f,.30f),C=s>0?v(.66f,-.52f,.40f):v(-.74f,-.34f,.66f),d=s>0?v(-.10f,-.9f,.25f):v(.05f,-.55f,.75f);
#else
  V A=v(.34f*s,.02f,.38f),B=s>0?v(.58f,.02f,.12f):v(-.62f,-.05f,.26f),C=s>0?v(.44f,-.36f,.06f):v(-.70f,-.36f,.58f),d=s>0?v(-.05f,-1,0):v(.05f,-.6f,.7f);
#endif
  float u=cap(p,A,B,.095f,.075f);V bb=nrm(sub(B,A));u-=.009f*sinf(dot(sub(p,A),bb)*75);r=mn(r,u,7);r=mn(r,sph(p,B,.088f),5);r=mn(r,cap(p,B,C,.062f,.045f)-hide(p,20)*.7f,1);V q=add(B,mul(sub(C,B),.42f));r=mn(r,cap(p,q,add(q,mul(sub(C,B),.10f)),.078f,.070f),5);r=hand(r,p,C,d,v(0,.3f*(s>0),1),s>0?.95f:.95f);
  V H=v(.13f*s,.03f,-.40f),K=v(.20f*s,-.10f+.05f*s,-.72f),F=v(.21f*s,.06f,-1.02f);float l=cap(p,H,K,.13f,.10f);l=U(l,cap(p,K,F,.095f,.075f),.03f)-.007f*sinf(p.z*60);r=mn(r,l,7);r=mn(r,ell(p,add(K,v(0,-.06f,0)),v(.09f,.07f,.09f)),5);float bt=U(cap(p,v(.21f*s,.05f,-.90f),v(.21f*s,.05f,-1.06f),.10f,.095f),ell(p,v(.22f*s,-.08f,-1.09f),v(.10f,.20f,.08f)),.05f);bt=fmaxf(bt,-p.z-1.14f);r=mn(r,bt,10);r=mn(r,fmaxf(ell(p,v(.22f*s,-.07f,-1.12f),v(.115f,.215f,.07f)),-p.z-1.16f),4);}
#if POSE==1
 {V g=sub(p,v(.40f,-.62f,.10f));r=mn(r,cap(g,v(0,.06f,-.16f),v(0,.02f,.0f),.035f,.04f),4);r=mn(r,cap(g,v(0,.14f,.05f),v(0,-.10f,.05f),.075f,.065f),10);for(int i=0;i<3;i++)r=mn(r,ell(g,v(0,-.16f-.075f*i,.05f),v(.088f-.014f*i,.016f,.088f-.014f*i)),5);r=mn(r,cap(g,v(0,-.1f,.05f),v(0,-.42f,.05f),.022f,.016f),5);r=mn(r,sph(g,v(0,-.45f,.05f),.036f),2);r=mn(r,ell(g,v(0,.08f,.135f),v(.016f,.07f,.045f)),5);}
#endif
 {V h=mul(sub(p,v(0,-.05f,.70f)),1/.74f);D q={9,0};q=face(q,rX(h,-.06f));r=mn(r,q.d*.74f,q.m);r=mn(r,cap(p,v(0,.02f,.45f),v(0,.02f,.66f),.11f,.12f),12);}
 r.d*=.62f;return r;}
#elif WHAT==1||WHAT==2 // a saucer; 2 is the mothership
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(1.15f,1.15f,.75f),0);if(bd>.3f){r.d=bd-.1f;return r;}float R=sqrtf(p.x*p.x+p.y*p.y),a=atan2f(p.y,p.x);float up,lo;
#if WHAT==1
 up=.26f*powf(cl(1-R,0,1),.72f);lo=.20f*powf(cl(1-R,0,1),.55f);int N=24;float bow=.42f,bz=.10f;
#else
 up=.20f*powf(cl(1-R,0,1),.5f)+.16f*cl((.62f-R)*9,0,1);lo=.16f*powf(cl(1-R,0,1),.4f)+.14f*cl((.5f-R)*8,0,1);int N=36;float bow=.34f,bz=.30f;
#endif
 float seam=.010f*cl(1-fabsf(sinf(a*N*.5f))*R*7,0,1)*(R>.45f&&R<.92f)+.012f*cl(1-fabsf(R-.72f)*70,0,1);float d=fmaxf(fmaxf(p.z-up+seam,-p.z-lo+.014f*(cosf(a*N)>.2f&&R>.30f&&R<.86f)),R-1.0f);r=mn(r,d*.62f,p.z<-.015f&&R<.86f&&R>.30f&&cosf(a*N)>.2f?11:5);
 r=mn(r,sqrtf(powf(R-.985f,2)+p.z*p.z)-.034f,5);{float s=6.2832f/(N*.5f),i=roundf(a/s)*s;r=mn(r,sph(p,v(.90f*cosf(i),.90f*sinf(i),up+.0f),.034f),2);}
#if WHAT==2
 {float s=6.2832f/28,i=roundf(a/s)*s;V q=rZ(p,-i);r=mn(r,boxd(q,v(.625f,0,.21f),v(.02f,.035f,.045f),.01f),2);}r=mn(r,sqrtf(powf(R-.60f,2)+powf(p.z-.335f,2))-.022f,10);
 {float s=6.2832f/3,i=roundf((a+.5f)/s)*s-.5f;V q=rZ(p,-i);r=mn(r,cap(q,v(.50f,0,-.22f),v(.58f,0,-.50f),.04f,.03f),5);r=mn(r,ell(q,v(.585f,0,-.52f),v(.09f,.09f,.03f)),10);}
#endif
 r=mn(r,sqrtf(powf(R-bow,2)+powf(p.z-(WHAT==1?.165f:.32f),2))-.030f,10);float g=ell(p,v(0,0,bz),v(bow,bow,bow*.86f));r=mn(r,fmaxf(g,-p.z+.05f),9);r=mn(r,cap(p,v(0,0,bz+bow*.8f),v(0,0,bz+bow*.8f+.16f),.012f,.008f),5);r=mn(r,sph(p,v(0,0,bz+bow*.8f+.17f),.028f),2);
 r=mn(r,ell(p,v(0,0,-lo-.01f),v(.24f,.24f,.06f)),2);r=mn(r,sqrtf(powf(R-.27f,2)+powf(p.z+(WHAT==1?.17f:.29f),2))-.03f,5);r.d*=.7f;return r;}
#elif WHAT==3 // a soldier in a gas mask, waist up
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.2f)))-1.5f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);
 float fold=.018f*sinf(p.x*9+4*noise(mul(p,3)))+.022f*(fbm(mul(p,5),3)-.4f);float t=ell(p,v(0,.05f,-.42f),v(.50f,.32f,.52f));t=U(t,ell(p,v(0,.05f,-1.0f),v(.46f,.32f,.5f)),.15f);t=U(t,ell(m,v(.46f,.05f,-.20f),v(.20f,.21f,.20f)),.10f);t=S(t,cap(p,v(.02f,-.40f,-.2f),v(.03f,-.42f,-1.2f),.012f,.012f),.02f);r=mn(r,t-fold,7);
 r=mn(r,boxd(rZ(sub(m,v(.16f,-.26f,-.10f)),.3f),v(0,0,0),v(.11f,.03f,.09f),.03f)-.01f*fbm(mul(p,8),2),7); // collar
 for(int i=0;i<2;i++)r=mn(r,boxd(m,v(.27f,-.34f+.06f*i,-.55f-.0f*i),v(.10f,.05f,.10f),.03f)-fold*.3f,11);r=mn(r,fmaxf(fabsf(m.x-.29f-.10f*(p.z+.4f))-.045f,fabsf(t-fold)-.022f),8);r=mn(r,fmaxf(fabsf(p.z+.86f)-.055f,t-fold-.03f),8);r=mn(r,boxd(p,v(0,-.33f,-.86f),v(.07f,.05f,.05f),.015f),5);
 V h=sub(p,v(0,-.06f,.22f)),k=sx(h);float f=ell(h,v(0,0,0),v(.215f,.25f,.29f));r=mn(r,f,8);r=mn(r,ell(h,v(0,-.12f,-.05f),v(.20f,.17f,.24f)),8);
 for(int i=0;i<1;i++){V q=rZ(sub(k,v(.105f,-.265f,.035f)),.30f);r=mn(r,torus(q,v(0,0,0),.078f,.020f),5);float R=sqrtf(q.x*q.x+q.z*q.z);r=mn(r,fmaxf(R-.078f,fabsf(q.y)-.012f),9);}
 {V q=rX(sub(h,v(0,-.31f,-.16f)),.45f);float R=sqrtf(q.x*q.x+q.z*q.z);r=mn(r,fmaxf(R-.095f,fabsf(q.y+.02f)-.085f)-.010f,5);r=mn(r,fmaxf(R-.075f+.0f,fabsf(q.y+.11f)-.012f),4);for(int i=-1;i<2;i++)r=mn(r,boxd(q,v(.045f*i,-.115f,0),v(.010f,.012f,.06f),.004f),5);r=mn(r,fmaxf(fabsf(R-.06f)-.008f,fabsf(q.y+.115f)-.010f),5);}
 {V q=rX(sub(h,v(0,.02f,.12f)),.10f);float e=ell(q,v(0,0,0),v(.285f,.325f,.265f));e=fmaxf(e,-q.z-.02f-.05f*q.y);e=fmaxf(e,-ell(q,v(0,0,-.02f),v(.265f,.305f,.245f)));r=mn(r,U(e,sqrtf(powf(len(v(q.x/.30f,q.y/.345f,0))-1,2)*.09f+powf(q.z+.02f+.05f*q.y,2))-.016f,.02f)-.003f*noise(mul(p,60)),11);}
 r=mn(r,fmaxf(fabsf(h.y+.02f)-.018f,fabsf(ell(h,v(0,0,0),v(.225f,.26f,.31f)))-.014f),4);
 // the big gun over the shoulder
 {V a=v(.40f,.80f,.20f),b=v(.62f,-.95f,.02f);float g=cap(p,a,b,.105f,.105f);g=fmaxf(g,-cap(p,add(b,v(0,.0f,0)),add(b,v(-.02f,-.4f,-.05f)),.080f,.080f));r=mn(r,g,11);V d=nrm(sub(b,a));for(int i=0;i<3;i++){V c=add(a,mul(d,.55f+.40f*i));r=mn(r,cap(p,c,add(c,mul(d,.05f)),.122f,.122f),5);}V c=add(a,mul(d,1.55f));r=mn(r,cap(p,c,add(c,mul(d,.16f)),.115f,.135f)-0,fabsf(dot(sub(p,c),d)-.10f)<.05f?10:5);r=mn(r,cap(p,v(.55f,-.44f,.0f),v(.55f,-.42f,-.20f),.035f,.035f),8);
  V S_=v(.50f,.04f,-.22f),E=v(.74f,-.12f,-.46f),H=v(.55f,-.42f,-.16f);r=mn(r,U(cap(p,S_,E,.15f,.115f),cap(p,E,H,.11f,.075f),.04f)-fold*.8f,7);r=mn(r,ell(p,H,v(.075f,.08f,.10f)),8);S_=v(-.50f,.04f,-.22f);E=v(-.30f,-.52f,-.40f);H=v(.50f,-.72f,-.08f);r=mn(r,U(cap(p,S_,E,.15f,.115f),cap(p,E,H,.11f,.070f),.04f)-fold*.8f,7);r=mn(r,ell(p,H,v(.10f,.08f,.08f)),8);for(int i=0;i<4;i++)r=mn(r,cap(p,add(H,v(.03f,-.06f+.045f*i,.05f)),add(H,v(.13f,-.05f+.045f*i,.12f)),.026f,.022f),8);}
 r.d*=.62f;return r;}
#elif WHAT==4 // a big sedan with fins, wheels in the air
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(.6f,1.25f,.5f),0);if(bd>.3f){r.d=bd-.1f;return r;}V m=sx(p);float w=.46f;float b=boxd(p,v(0,0,-.10f),v(w,1.12f,.155f),.08f);b=U(b,boxd(m,v(.40f,.72f,.05f),v(.05f,.42f,.05f+.10f*cl(p.y-.4f,0,.8f)),.03f),.04f);b=U(b,boxd(m,v(.30f,-.75f,.05f),v(.14f,.32f,.04f),.05f),.05f);r=mn(r,b,fabsf(p.z+.10f+.05f*sinf(p.y*2))<.03f?5:p.z<-.10f?11:10);
 float c=boxd(p,v(0,.12f,.22f),v(.39f-.12f*cl(p.z-.1f,0,1),.52f-.35f*cl(p.z-.1f,0,1),.17f),.08f);r=mn(r,c,9);r=mn(r,boxd(p,v(0,.14f,.385f),v(.33f,.38f,.022f),.02f),11);r=mn(r,boxd(m,v(.345f,.12f,.24f),v(.018f,.025f,.15f),.008f),5);
 for(int i=0;i<2;i++){V q=sub(m,v(.42f,-.68f+1.38f*i,-.25f));float R=sqrtf(q.y*q.y+q.z*q.z);r=mn(r,fmaxf(R-.185f,fabsf(q.x)-.07f)-.015f,8);r=mn(r,fmaxf(fabsf(R-.135f)-.018f,fabsf(q.x-.02f)-.075f),12);r=mn(r,ell(q,v(.07f,0,0),v(.03f,.10f,.10f)),5);}
 for(int e=-1;e<2;e+=2){r=mn(r,boxd(p,v(0,1.15f*e,-.20f),v(.48f,.05f,.055f),.045f),5);}r=mn(r,boxd(p,v(0,-1.12f,-.05f),v(.24f,.03f,.07f),.02f)-.008f*sinf(p.x*70),5);for(int i=0;i<2;i++)r=mn(r,sph(m,v(.31f+.0f*i,-1.10f,.0f),.075f),2);r=mn(r,cap(m,v(.40f,1.12f,.12f),v(.40f,1.22f,.12f),.045f,.01f),2);r.d*=.7f;return r;}
#else // a rocket, fired upwards
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(.5f,.5f,1.4f),0);if(bd>.3f){r.d=bd-.1f;return r;}float R=sqrtf(p.x*p.x+p.y*p.y),z=p.z;float w=.26f*sqrtf(cl(1-powf(fabsf(z-.0f)/1.18f,2.2f),0.0f,1));w=z<-.85f?.17f:w;float d=fmaxf(R-w,fabsf(z+.0f)-1.17f);d=fmaxf(d,-z-.98f);r=mn(r,d*.7f,z>.70f?10:fabsf(z-.32f)<.10f?((sinf(atan2f(p.y,p.x)*6)>0)?4:11):5);r=mn(r,fmaxf(fabsf(R-w)-.014f,fabsf(z+.42f)-.02f),5);r=mn(r,fmaxf(fabsf(R-w)-.014f,fabsf(z-.66f)-.02f),4);for(int i=0;i<3;i++){V q=rZ(p,2.094f*i+.5f);float f=boxd(q,v(.33f,0,-.95f),v(.17f,.016f,.34f),.01f);f=fmaxf(f,(q.x*.8f+q.z+.40f)*.75f);f=fmaxf(f,-(q.x*.7f+q.z+1.62f)*-1.f*0-(q.z+1.30f));r=mn(r,f,10);}r=mn(r,fmaxf(R-.11f-.12f*(-z-1.0f),fabsf(z+1.05f)-.09f),4);r=mn(r,torus(rX(sub(p,v(0,-.27f,.02f)),0),v(0,0,0),.07f,.015f),4);r.d*=.8f;return r;}
#endif
