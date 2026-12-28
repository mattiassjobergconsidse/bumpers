#include "core.h"
// a possessed head. Materials: 1 skin 2 eye 3 tooth 4 mouth 5 gum/gore
#ifndef JAW
#define JAW .8f
#endif
#ifndef TURN
#define TURN .42f
#endif
#ifndef LEAN
#define LEAN .12f
#endif
#ifndef SEED
#define SEED 0.f
#endif
int WW=1000,HH=1200;float ZOOM=.86f,YAW=TURN,PITCH=-.1f,ROLL=LEAN,CX=0,CY=-.2f;V KEY={-.5f,-.75f,.75f},FILL={.7f,-.6f,-.5f},RIM={.9f,.55f,.25f};
D map(V p){D r={9,0};if(len(p)>2.6f){r.d=len(p)-2.4f;return r;}
 V m=sx(p),jp=rX(sub(p,v(0,.05f,-.2f)),-JAW*.42f);jp=add(jp,v(0,.05f,-.2f));V jm=sx(jp);
 float d=ell(p,v(0,.06f,.42f),v(.74f,.9f,.78f));
 d=U(d,ell(p,v(0,-.32f,.02f),v(.5f,.5f,.6f)),.2f);
 d=U(d,cap(m,v(.1f,-.78f,.33f),v(.46f,-.6f,.3f),.12f,.1f),.09f);            // brow
 d=U(d,cap(m,v(.36f,-.68f,-.08f),v(.6f,-.22f,.02f),.13f,.1f),.13f);          // cheekbone
 d=S(d,ell(m,v(.68f,-.42f,.42f),v(.13f,.3f,.26f)),.15f);                     // temple
 d=S(d,ell(m,v(.275f,-.84f,.13f),v(.205f,.27f,.15f)),.07f);                   // socket
 d=U(d,cap(p,v(0,-.76f,.24f),v(0,-.98f,-.1f),.055f,.095f),.08f);             // nose
 d=U(d,sph(m,v(.085f,-.89f,-.13f),.065f),.05f); d=S(d,ell(m,v(.05f,-.97f,-.19f),v(.032f,.07f,.045f)),.02f);
 d=U(d,cap(m,v(.1f,-.78f,-.24f),v(.3f,-.62f,-.33f),.12f,.1f),.1f);           // upper jaw
 float j=ell(jp,v(0,-.44f,-.66f),v(.36f,.36f,.17f));j=U(j,sph(jp,v(0,-.76f,-.74f),.13f),.14f);j=U(j,cap(jm,v(.3f,-.5f,-.62f),v(.52f,.0f,-.2f),.12f,.13f),.12f);
 float cheek=cap(m,v(.42f,-.3f,-.05f),v(.36f,-.32f,-.6f-JAW*.12f),.13f,.12f);d=U(d,j,.1f);d=U(d,cheek,.15f);
 d=S(d,ell(m,v(.56f,-.5f,-.36f),v(.13f,.24f,.2f)),.14f);                      // hollow cheek
 float mo=ell(p,v(0,-.62f,-.44f-JAW*.1f),v(.25f,.52f,.07f+JAW*.2f));d=S(d,mo,.05f);
 float neck=cap(p,v(0,.12f,-.4f),v(0,.2f,-1.35f),.34f,.4f);neck=U(neck,cap(m,v(.36f,.1f,-.3f),v(.1f,-.16f,-1.4f),.07f,.08f),.09f);d=U(d,neck,.14f);
 d=U(d,ell(m,v(.76f,.05f,.1f),v(.06f,.13f,.2f)),.05f);
 // heavy lids over the eyes
 d=U(d,cap(m,v(.12f,-.74f,.235f),v(.42f,-.62f,.225f),.05f,.055f),.05f); d=U(d,cap(m,v(.13f,-.72f,.02f),v(.42f,-.6f,.03f),.035f,.045f),.05f);
 if(d<.09f){V q=add(mul(p,3.2f),v(SEED,SEED*.7f,0));
  d-=.028f*(fbm(q,4)-.45f);d+=.016f*powf(ridge(add(mul(v(p.x,p.y,p.z*2.2f),3.4f),v(SEED,0,3)),3),4)*2;
  float lines=sinf(p.z*42+3*noise(mul(p,4)))*.0085f*expf(-powf((p.z-.62f)/.17f,2))*(p.y<-.3f);d+=lines;
  float fold=fabsf(m.x-.2f-(-.16f-p.z)*.55f);d+=.03f*expf(-fold*fold*420)*(p.z<-.1f&&p.z>-.7f&&p.y<-.4f);}
 r=mn(r,d,1);
 r=mn(r,sph(m,v(.262f,-.6f,.12f),.125f),2);
 float g=ell(p,v(0,-.56f,-.24f),v(.27f,.24f,.085f));g=U(g,ell(jp,v(0,-.52f,-.58f),v(.26f,.24f,.075f)),.02f);r=mn(r,g,5);
 r=mn(r,ell(p,v(0,-.28f,-.5f),v(.3f,.2f,.36f)),4);
 r=mn(r,U(ell(jp,v(0,-.5f,-.52f),v(.12f,.3f,.05f)),9,.01f),4);
 for(int i=0;i<4;i++){float a=.045f+i*.075f,x=a,y=-.775f+a*a*1.05f;float l=.12f+.05f*hs(i,(int)SEED,1)+(i==2)*.06f;V c=v(x,y,-.27f);
  r=mn(r,cap(m,c,v(x*.98f,y-.015f,-.27f-l),.047f,.012f),3);
  float y2=-.74f+a*a*1.1f,l2=.1f+.05f*hs(i,(int)SEED,2);if(!(i==1&&p.x>0))r=mn(r,cap(jm,v(x*.93f,y2,-.56f),v(x*.93f,y2-.02f,-.56f+l2),.042f,.012f),3);}
 r.d*=.86f;return r;}
