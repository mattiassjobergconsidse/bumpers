#include "core.h"
// Mara: angry, tired, still standing. 1 skin 3 teeth 4 mouth 5 lips 8 eyewhite 9 iris 10 pupil 11 jacket 12 shirt 13 brow
int WW=1300,HH=1500;float ZOOM=.7f,YAW=.38f,PITCH=-.04f,ROLL=.04f,CX=.02f,CY=-.42f;V KEY={-.7f,-.65f,.6f},FILL={.7f,-.7f,-.4f},RIM={.95f,.45f,.3f};
#define J .32f
D map(V p){D r={9,0};if(len(sub(p,v(0,0,-.6f)))>3.1f){r.d=len(sub(p,v(0,0,-.6f)))-2.9f;return r;}
 V m=sx(p),jp=rX(sub(p,v(0,.05f,-.2f)),-J*.42f);jp=add(jp,v(0,.05f,-.2f));V jm=sx(jp);
 float d=ell(p,v(0,.06f,.42f),v(.69f,.84f,.76f));d=U(d,ell(p,v(0,-.3f,.0f),v(.52f,.5f,.6f)),.2f);
 d=U(d,cap(m,v(.12f,-.74f,.32f),v(.4f,-.6f,.31f),.075f,.06f),.1f);d=U(d,cap(m,v(.36f,-.62f,-.06f),v(.52f,-.3f,.02f),.12f,.08f),.16f);
 d=S(d,ell(m,v(.265f,-.84f,.15f),v(.18f,.2f,.105f)),.1f);
 d=U(d,cap(p,v(0,-.75f,.24f),v(0,-.95f,-.06f),.05f,.066f),.08f);d=U(d,sph(m,v(.07f,-.85f,-.09f),.05f),.05f);d=S(d,ell(m,v(.04f,-.91f,-.145f),v(.024f,.05f,.02f)),.02f);
 d=U(d,cap(m,v(.06f,-.76f,-.24f),v(.26f,-.6f,-.3f),.12f,.1f),.12f);
 float j=ell(jp,v(0,-.42f,-.6f),v(.33f,.34f,.16f));j=U(j,sph(jp,v(0,-.7f,-.68f),.105f),.14f);j=U(j,cap(jm,v(.26f,-.46f,-.58f),v(.46f,.0f,-.22f),.1f,.12f),.13f);d=U(d,j,.12f);d=U(d,cap(m,v(.4f,-.3f,-.05f),v(.34f,-.32f,-.58f),.13f,.12f),.17f);
 float lip=U(cap(m,v(0,-.85f,-.3f),v(.16f,-.74f,-.35f),.036f,.02f),cap(jm,v(0,-.8f,-.45f),v(.15f,-.7f,-.42f),.042f,.02f),.02f);
 d=S(d,ell(p,v(0,-.66f,-.385f),v(.15f,.4f,.05f)),.03f);
 d=S(d,-(-cap(m,v(.055f,-.88f,.33f),v(.06f,-.86f,.45f),.012f,.004f)),.03f);                              // frown
 float neck=cap(p,v(0,.1f,-.4f),v(0,.22f,-1.4f),.29f,.33f);neck=U(neck,cap(m,v(.34f,.08f,-.35f),v(.07f,-.12f,-1.32f),.055f,.06f),.08f);d=U(d,neck,.12f);
 d=U(d,ell(p,v(0,.3f,-1.75f),v(.5f,.34f,.5f)),.15f);
 d=U(d,ell(m,v(.7f,.05f,.08f),v(.05f,.12f,.18f)),.05f);
 float lid=U(cap(m,v(.13f,-.735f,.19f),v(.41f,-.61f,.175f),.03f,.034f),cap(m,v(.14f,-.72f,.075f),v(.4f,-.6f,.095f),.026f,.028f),.01f);d=U(d,lid,.04f);
 if(d<.06f)d-=.008f*(fbm(mul(p,7),3)-.45f);
 r=mn(r,d,1);r=mn(r,lip,5);
 V e=v(.258f,-.6f,.13f);float ed=sph(m,e,.125f);V g=nrm(v(.0f,-1,-.0f));V gz=p.x>0?v(-.16f,-1,-.02f):v(.16f-.3f,-1,-.02f);gz=nrm(p.x>0?v(-.05f,-1,-.03f):v(.12f,-1,-.03f));(void)g;V q=nrm(sub(m,e));float a=dot(q,gz);r=mn(r,ed,a>.968f?10:a>.86f?9:8);
 for(int i=0;i<2;i++){float x=.032f+i*.06f;r=mn(r,boxd(m,v(x,-.775f+x*x*1.4f,-.335f),v(.028f,.02f,.05f),.014f),3);r=mn(r,boxd(jm,v(x*.95f,-.745f+x*x*1.4f,-.405f),v(.025f,.02f,.04f),.012f),3);}
 r=mn(r,ell(p,v(0,-.5f,-.38f),v(.2f,.2f,.1f)),4);
 r=mn(r,cap(m,v(.09f,-.83f,.315f),v(.4f,-.665f,.4f),.026f,.012f)-.01f*noise(mul(p,30)),13);
 p.z-=.27f;m.z-=.27f; // clothes
 float sh=ell(p,v(0,.27f,-2.3f),v(.74f,.47f,1.1f));sh=S(sh,ell(p,v(0,-.35f,-1.28f),v(.36f,.5f,.42f)),.03f);sh-=.02f*fbm(mul(p,4),3);r=mn(r,sh,12);
 float ja=cap(m,v(.3f,.22f,-1.38f),v(.78f,.2f,-1.6f),.17f,.24f);ja=U(ja,cap(m,v(.8f,.2f,-1.62f),v(.98f,.16f,-3.0f),.25f,.24f),.12f);ja=U(ja,ell(m,v(.3f,.25f,-2.4f),v(.62f,.45f,1.0f)),.2f);
 float open_=ell(p,v(0,-.6f,-1.75f),v(.3f+.1f*cl(p.z+1.9f,-1,1),.72f,1.6f));ja=S(ja,open_,.02f);
 {float co=boxd(rZ(rX(sub(m,v(.4f,-.17f,-1.62f)),.12f),.4f),v(0,0,0),v(.13f,.05f,.42f),.04f);ja=U(ja,co,.03f);float ne=torus(v(p.x,p.z+1.22f,p.y-.18f),v(0,0,0),.37f,.1f);ne=fmaxf(ne,-(p.y+.16f)-.0f);ja=U(ja,ne,.05f);}
 {float f=sinf(p.z*9+3*noise(mul(p,2.2f))+p.x*3);ja-=.022f*f*f+.012f*fbm(mul(p,6),3);}r=mn(r,ja,11);
 r.d*=.86f;return r;}
