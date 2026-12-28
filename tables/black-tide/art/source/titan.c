#include "core.h"
// A titan from the deep, waist up. 1 shell 2 eyes 3 teeth and thorns 4 throat 5 light in the throat 6 belly 7 frill and crown 8 joints. STEEL makes the machine.
#ifndef VIEW
#define VIEW .32f,-.06f,0
#endif
#ifndef SHOT
#define SHOT .44f,0,.12f
#endif
#ifndef SIZE
#define SIZE 1400
#endif
#ifndef KEYL
#define KEYL -.55f,-.6f,.75f
#endif
static const float vw[3]={VIEW},st[3]={SHOT};int WW=SIZE,HH=SIZE;float ZOOM=.5f,YAW,PITCH,ROLL,CX,CY;V KEY={KEYL},FILL={-.9f,-.2f,-.3f},RIM={.9f,.35f,.2f};
__attribute__((constructor)) static void setv(){YAW=vw[0];PITCH=vw[1];ROLL=vw[2];ZOOM=st[0];CX=st[1];CY=st[2];}
static float cells(V p){ // distance to the border between plates
 int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=9,b=9;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){V c=v(X+i+.15f+.7f*hs(X+i,Y+j,Z+k),Y+j+.15f+.7f*hs(X+i+31,Y+j,Z+k),Z+k+.15f+.7f*hs(X+i,Y+j+57,Z+k));float d=len(sub(p,c));if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
static float thorn(V p,V a,V b,float r){return cap(p,a,b,r,.008f);}
static float claw(V p,float o,float s){ // pincer pointing up from the origin
 p=mul(p,1/s);float d=ell(p,v(0,0,.22f),v(.30f,.19f,.38f));V a=rY(sub(p,v(-.12f,0,.42f)),-.12f);
 float f=cap(a,v(0,0,0),v(-.12f,0,.36f),.17f,.12f);f=U(f,cap(a,v(-.12f,0,.36f),v(.06f,-.02f,.74f),.12f,.015f),.05f);d=U(d,f,.07f);
 V b=rY(sub(p,v(.17f,0,.38f)),.12f+o);float g=cap(b,v(0,0,0),v(.10f,0,.26f),.115f,.09f);g=U(g,cap(b,v(.10f,0,.26f),v(-.06f,-.02f,.58f),.09f,.012f),.05f);
 for(int i=0;i<4;i++){float z=.14f+.13f*i;d=fminf(d,sph(a,v(.10f-.012f*i*i,0,z),.042f-.006f*i));g=fminf(g,sph(b,v(-.075f+.004f*i*i,0,z*.82f),.036f-.005f*i));}
 return fminf(d,g)*s;}
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,.1f)))-3.0f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);
#ifdef STEEL
 float pl=0;
#else
 float pl=cells(add(mul(p,4.6f),v(3,1,2)));
#endif
 // body
 float body=ell(p,v(0,.05f,-.55f),v(.72f,.56f,.95f));body=U(body,ell(m,v(.42f,.02f,.02f),v(.44f,.42f,.36f)),.18f);
 float neck=cap(p,v(0,.05f,.05f),v(0,-.16f,.5f),.42f,.36f);body=U(body,neck,.15f);
 int bm=1;if(p.y<-.05f&&fabsf(p.x)<.36f-.12f*cl(p.z+.2f,0,1)+.03f*sinf(p.z*20)&&p.z<.3f){bm=6;float s=p.z*6.2f;s=s-floorf(s);body+=.035f*powf(1-s,3)-.02f;}
#ifdef STEEL
 else{float a=fabsf(fmodf(p.z+3,.34f)-.17f);body+=.03f*(a<.012f);float q=atan2f(p.x,-p.y);body+=.025f*(fabsf(sinf(q*4))<.03f);}
#else
 else body-=.05f*cl(pl*2.2f,0,.6f)-.02f;
#endif
 r=mn(r,body,bm);
 // shoulder shells
 for(int i=0;i<3;i++){float k=1-.2f*i;V c=v(.74f+.11f*i,.04f,.30f-.21f*i);V q=rY(sub(m,c),.55f+.25f*i);float d=ell(q,v(0,0,0),v(.40f*k,.40f*k,.25f*k));d=fmaxf(d,-(q.z+.05f));d-=.012f*cl(pl*3,0,1);r=mn(r,d,1);
  for(int j=-1;j<2;j++)r=mn(r,thorn(q,v(.12f*j,-.05f*j,.18f*k),v(.2f*j+.05f,-.08f*j,.46f*k-.07f*abs(j)),.055f),3);}
 // left on the picture: a raised pincer; right: an arm that reaches forward
 {V a=v(-.92f,.02f,.05f),b=v(-1.28f,-.28f,-.28f),c=v(-1.30f,-.50f,.18f);float d=U(cap(p,a,b,.21f,.19f),cap(p,b,c,.2f,.17f),.05f);r=mn(r,d-.012f*cl(pl*3,0,1),1);r=mn(r,sph(p,b,.215f),8);V q=rY(rX(sub(p,c),.22f),-.12f);r=mn(r,claw(q,.34f,1.22f)-.012f*cl(pl*2,0,1),1);r=mn(r,sph(p,c,.18f),8);
  for(int i=0;i<3;i++){float t=.25f+.25f*i;V o=add(a,mul(sub(b,a),t));r=mn(r,thorn(p,o,add(o,v(-.22f,.1f,.24f)),.05f),3);}}
 {V a=v(.92f,.02f,.05f),b=v(1.24f,-.30f,-.35f),c=v(.98f,-.86f,-.18f);float d=U(cap(p,a,b,.21f,.18f),cap(p,b,c,.18f,.13f),.05f);r=mn(r,d-.012f*cl(pl*3,0,1),1);r=mn(r,sph(p,b,.20f),8);
  for(int i=0;i<4;i++){float t=-.75f+.42f*i;V e=add(c,v(.17f*sinf(t)+.02f,-.16f,.20f*cosf(t*.6f)+.02f)),g=add(e,v(.12f*sinf(t)-.02f,-.24f,.04f)),h=add(g,v(0,-.12f,-.18f));if(i==3){e=add(c,v(.16f,-.08f,-.10f));g=add(e,v(.02f,-.24f,-.04f));h=add(g,v(-.08f,-.14f,.05f));}
   d=U(cap(p,c,e,.11f,.075f),cap(p,e,g,.075f,.058f),.04f);r=mn(r,d,8);r=mn(r,cap(p,g,h,.056f,.006f),3);}}
 // head
 V h=rX(sub(p,v(0,-.24f,.78f)),.10f),hm=sx(h);float sk=ell(h,v(0,.06f,.14f),v(.46f,.50f,.34f));sk=U(sk,ell(h,v(0,-.36f,.10f),v(.36f,.34f,.18f)),.14f);sk=U(sk,cap(hm,v(.36f,-.22f,.24f),v(.12f,-.62f,.20f),.09f,.05f),.06f);sk=U(sk,cap(hm,v(.40f,-.1f,.06f),v(.26f,-.5f,.06f),.10f,.05f),.06f);
 float jaw=.50f;V j=rX(sub(h,v(0,.10f,-.02f)),-jaw);j=add(j,v(0,.10f,-.02f));V jm=sx(j);
 float lj=ell(j,v(0,-.24f,-.16f),v(.42f,.56f,.17f));lj=S(lj,ell(j,v(0,-.32f,-.03f),v(.33f,.50f,.15f)),.03f);lj=U(lj,thorn(j,v(0,-.72f,-.22f),v(0,-.92f,-.40f),.08f),.05f);sk=S(sk,ell(h,v(0,-.34f,-.13f),v(.31f,.46f,.16f)),.04f);
 float ck=cap(hm,v(.38f,.02f,.06f),v(.34f,-.02f,-.30f),.10f,.09f);
 float hd=U(fminf(sk,lj),ck,.07f);
#ifndef STEEL
 hd-=.03f*cl(pl*2.2f,0,.6f)-.012f;
#else
 hd+=.02f*(fabsf(h.x)<.012f)+.02f*(fabsf(h.z-.2f-.2f*h.y)<.01f);
#endif
 r=mn(r,hd,j.z<-.20f&&p.y<-.3f&&lj<sk?6:1);
 for(int i=0;i<3;i++){V c=v(.165f+.12f*i,-.585f+.165f*i,.245f+.05f*i);V e=rY(sub(hm,c),.55f);float k=1-.14f*i;r=mn(r,S(sph(hm,c,.0f)+.0f-.01f,9,.01f),8);r=mn(r,ell(e,v(0,0,0),v(.095f*k,.08f,.052f*k)),2);r=mn(r,ell(e,v(.0f,.02f,-.02f),v(.12f*k,.066f,.07f*k)),8);}
 {float b=cap(hm,v(.02f,-.60f,.27f),v(.17f,-.58f,.375f),.05f,.055f);b=U(b,cap(hm,v(.17f,-.58f,.375f),v(.44f,-.22f,.50f),.06f,.05f),.03f);b-=.02f*cl(pl*2.2f,0,.6f);r=mn(r,b,1);for(int i=0;i<3;i++){V o=v(.19f+.10f*i,-.56f+.14f*i,.41f+.04f*i);r=mn(r,cap(hm,o,add(o,v(.05f,-.03f,.13f)),.034f,.004f),3);}}
 r=mn(r,ell(h,v(0,.02f,-.10f),v(.29f,.34f,.24f)),4);r=mn(r,ell(h,v(0,-.02f,-.10f),v(.17f,.38f,.13f)),5);
 // needle teeth
 {float t=atan2f(h.x/.31f,-(h.y+.24f)/.42f);int n=8;float s=1.55f/n;for(int k=-1;k<=1;k++){float i=roundf(t/s)+k;if(fabsf(i)>n)continue;float u=i*s;V o=v(.31f*sinf(u),-.24f-.42f*cosf(u),.0f);float H=.13f+.15f*hs((int)i+20,3,1)-.03f*fabsf(u);r=mn(r,cap(h,o,add(o,v(-.03f*sinf(u),.02f,-H)),.030f,.004f),3);}}
 {float t=atan2f(j.x/.36f,-(j.y+.24f)/.50f);int n=8;float s=1.5f/n;for(int k=-1;k<=1;k++){float i=roundf(t/s)+k;if(fabsf(i)>n)continue;float u=i*s;V o=v(.365f*sinf(u),-.24f-.50f*cosf(u),-.10f);float H=.15f+.2f*hs((int)i+20,7,1)-.05f*fabsf(u);r=mn(r,cap(j,o,add(o,v(-.03f*sinf(u),.04f,H)),.033f,.004f),3);}}
 // crown and gill frills
 for(int i=0;i<4;i++){float a=.0f+.30f*i;V o=v(.02f+.13f*i,.06f+.03f*i,.44f-.045f*i),e=add(o,v(.10f+.42f*sinf(a)*.7f,.22f,.62f*cosf(a)-.05f*i));V md=add(mul(add(o,e),.5f),v(.05f,.07f,-.02f));float d=U(cap(hm,o,md,.07f,.05f),cap(hm,md,e,.05f,.006f),.03f);V br=add(md,v(.13f,.02f,.16f));d=U(d,cap(hm,md,br,.032f,.005f),.02f);r=mn(r,d,7);}
 {V q=sub(hm,v(.40f,.10f,.02f));float a=atan2f(q.z,q.x),R=sqrtf(q.x*q.x+q.z*q.z);float L=.50f+.10f*cosf(a*9);if(a>-1.35f&&a<1.0f){float d=fmaxf(fabsf(q.y-.35f*R+.018f*cosf(a*9))-.016f,R-L)*.55f;r=mn(r,d,7);}else r.d=fminf(r.d,fmaxf(.03f,.5f*(fabsf(q.y-.2f))));}
#ifdef STEEL
 {V q=p;q.x=fabsf(p.x);float s=9;for(int i=0;i<5;i++)s=fminf(s,sph(q,v(.50f,-.42f-.02f*i,-.05f-.18f*i),.030f));r=mn(r,s,8);r=mn(r,S(cap(p,v(0,-.42f,-.10f),v(0,-.62f,-.12f),.17f,.17f),cap(p,v(0,-.6f,-.12f),v(0,-.8f,-.14f),.13f,.13f),.01f),8);r=mn(r,sph(p,v(0,-.50f,-.11f),.13f),5);}
#endif
 r.d*=.60f;return r;}
