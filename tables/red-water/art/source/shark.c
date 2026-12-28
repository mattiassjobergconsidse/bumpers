#include "core.h"
// A shark, nose towards you. 1 back 6 belly 2 eye 3 tooth 4 throat 5 gum
#ifndef KIND
#define KIND 0
#endif
#ifndef GAPE
#define GAPE .62f
#endif
#ifndef VIEW
#define VIEW .5f,-.75f,.12f
#endif
#ifndef SHOT
#define SHOT .5f,0,.1f
#endif
#ifndef KEYL
#define KEYL {-.35f,-.35f,.95f}
#endif
static const float vw[3]={VIEW},st[3]={SHOT};
int WW=1400,HH=1400;float ZOOM=.5f,YAW,PITCH,ROLL,CX,CY;V KEY=KEYL,FILL={.7f,-.6f,-.6f},RIM={.85f,.5f,.35f};
__attribute__((constructor)) static void setv(){YAW=vw[0];PITCH=vw[1];ROLL=vw[2];ZOOM=st[0];CX=st[1];CY=st[2];}
static float rad(float y){ // radius along the body
 if(y<-.2f){float t=cl((y+1.72f)/1.52f,0,1);return .62f*powf(t,.66f)*(.93f+.07f*t);}float t=cl((y+.2f)/2.7f,0,1);return .62f*(1-t*t*(1.62f-.7f*t))+.0f;}
static float finp(V p,V a,V b,float w0,float w1,float th){ // flat fin from a to b, chord along y
 V ba=sub(b,a),pa=sub(p,a);float hr=dot(pa,ba)/dot(ba,ba),h=cl(hr,0,1);V c=add(a,mul(ba,h));float w=w0*sqrtf(1-h*h*.985f)*(1-.45f*h);c.y+=.16f*len(ba)*h*h;V q=sub(p,c);V up=nrm(ba),sd=nrm(cross(up,v(0,1,0)));float y=q.y/w,s=dot(q,sd)/(th*(1-.7f*h)),l=(hr-h)*len(ba);float k=sqrtf(y*y+s*s);return fmaxf((k-1)*th*(1-.7f*h)*.9f,fabsf(l)-.02f);}
D map(V p){D r={9,0};if(len(sub(p,v(0,.5f,0)))>3.6f){r.d=len(sub(p,v(0,.5f,0)))-3.4f;return r;}
 float bend=.10f*sinf(p.y*1.1f-.4f)*cl(p.y+.6f,0,3);p.x-=bend;V m=sx(p);
 float R=rad(p.y),zc=.05f-.10f*cl(-p.y-1.f,0,1);V q=v(p.x*1.06f,0,(p.z-zc)*(p.z>zc?.94f:1.06f));
 float d=(sqrtf(q.x*q.x+q.z*q.z)-R)*.72f;if(p.y<-1.72f)d=fmaxf(d,len(sub(p,v(0,-1.72f,zc)))-.02f);if(p.y>2.5f)d=fmaxf(d,p.y-2.52f);
 d=U(d,ell(p,v(0,-1.2f,.17f),v(.3f,.6f,.2f)),.12f);
#if KIND==1
 d=U(d,ell(p,v(0,-1.42f,.1f),v(1.0f,.2f,.11f)),.12f);
#endif
 // mouth
 float a=GAPE;V j=rX(sub(p,v(0,-.42f,-.12f)),-a);j=add(j,v(0,-.42f,-.12f));V jm=sx(j);
 float hole=ell(p,v(0,-.98f,-.3f-.16f*a),v(.37f,.52f,.16f+.33f*a));d=S(d,hole,.05f);
 float lj=ell(j,v(0,-.78f,-.4f),v(.43f,.62f,.17f));lj=S(lj,ell(j,v(0,-.82f,-.22f),v(.34f,.55f,.19f)),.03f);lj=S(lj,j.y+.12f<0?9:-(j.y+.12f),.05f);d=U(d,lj,.07f);
 float ck=cap(m,v(.41f,-.42f,-.02f),v(.36f,-.5f,-.36f-.2f*a),.1f,.09f);d=U(d,ck,.12f);
 for(int i=0;i<5;i++){float y=-.12f+i*.105f;float g=boxd(rX(sub(m,v(rad(y)*.96f,y,-.04f)),.22f),v(0,0,0),v(.09f,.009f,.24f-.02f*i),.008f);d=S(d,g,.025f);}
 if(d<.09f){float n=fbm(mul(p,5),4)-.45f;d-=.012f*n;
#if KIND==3
  for(int i=0;i<7;i++){float s=p.y+1.1f-.42f*i+.5f*(p.z-.2f)*(i%2?1:-1);d+=.03f*expf(-s*s*2600)*(noise(mul(p,3))>.42f);}
#endif
  float w=fabsf(p.y+1.0f+.6f*(p.z+.1f));d+=.006f*sinf(p.z*60+4*noise(mul(p,3)))*expf(-powf((p.y+.62f)/.16f,2))*(p.z<.1f);}
 float line=-.02f+.05f*sinf(p.y*5)+.10f*(noise(mul(p,4))-.5f)+.1f*(p.y<-1.05f);int col=p.z>line?1:6;
#if KIND==2
 if(col==1&&sinf(p.y*13+3*noise(mul(p,3)))>.35f&&p.z<.42f&&p.y>-.6f)col=7;
#endif
 r=mn(r,d,col);
 float f=finp(p,v(0,.12f,.42f),v(0,.62f,1.18f),.42f,.05f,.055f);f=U(f,finp(p,v(0,1.5f,.26f),v(0,1.7f,.42f),.12f,.03f,.03f),.02f);r=mn(r,U(d+.03f,f,.06f)>f?f:f,1);
 V pf=v(m.x,m.y,m.z);r=mn(r,finp(pf,v(.4f,.0f,-.22f),v(1.45f,.62f,-.52f),.34f,.06f,.055f),p.z>-.45f&&0?1:1);r=mn(r,finp(pf,v(.2f,1.35f,-.2f),v(.5f,1.62f,-.36f),.14f,.04f,.03f),6);
 r=mn(r,finp(p,v(0,2.35f,.05f),v(0,3.0f,1.02f),.3f,.06f,.05f),1);r=mn(r,finp(p,v(0,2.35f,.02f),v(0,2.78f,-.62f),.24f,.05f,.05f),1);
#if KIND==1
 r=mn(r,sph(m,v(1.02f,-1.44f,.1f),.06f),2);
#else
 r=mn(r,sph(m,v(rad(-1.08f)*.9f+.005f,-1.08f,.2f),.07f),2);
#endif
 // gums and teeth, on two arcs
 float up=9;{V g=sub(p,v(0,-.62f,-.17f));float t=atan2f(g.x/.36f,-g.y/.64f);float ex=.345f*sinf(t),ey=-.62f*cosf(t);float e=sqrtf((g.x-ex)*(g.x-ex)+(g.y-ey)*(g.y-ey)+g.z*g.z)-.05f;if(fabsf(t)<1.75f)up=e;r=mn(r,up,5);
  int n=11;float s=1.6f/n;for(int k=-1;k<=1;k++){float i=roundf(t/s)+k;if(fabsf(i)>n)continue;float u=i*s;V o=v(.345f*sinf(u),-.62f-.62f*cosf(u),-.17f);float h=.135f+.03f*hs((int)i+20,3,1)-.04f*fabsf(u)/1.6f;V tip=add(o,v(-.03f*sinf(u),.035f*cosf(u),-h-.03f));V tq=sub(p,o);float hh=cl(-(tq.z)/(h+.03f),0,1);V ax=nrm(v(.345f*cosf(u),.62f*sinf(u),0));float w=.058f*(1-hh)+.004f;V c=add(o,mul(sub(tip,o),hh));V d2=sub(p,c);float al=dot(d2,ax),ot=len(sub(d2,mul(ax,al)));r=mn(r,fmaxf(fabsf(al)-w,ot-.016f*(1.3f-hh)),3);}}
 {V g=sub(j,v(0,-.62f,-.3f));float t=atan2f(g.x/.33f,-g.y/.6f);float ex=.32f*sinf(t),ey=-.6f*cosf(t);float e=sqrtf((g.x-ex)*(g.x-ex)+(g.y-ey)*(g.y-ey)+g.z*g.z)-.05f;if(fabsf(t)<1.7f)r=mn(r,e,5);
  int n=10;float s=1.55f/n;for(int k=-1;k<=1;k++){float i=roundf(t/s)+k;if(fabsf(i)>n)continue;float u=i*s;V o=v(.32f*sinf(u),-.62f-.6f*cosf(u),-.3f);float h=.13f+.03f*hs((int)i+20,7,1)-.04f*fabsf(u)/1.6f;V tq=sub(j,o);float hh=cl(tq.z/(h+.03f),0,1);V c=add(o,mul(v(-.03f*sinf(u),.04f*cosf(u),h+.03f),hh));V ax=nrm(v(.32f*cosf(u),.6f*sinf(u),0));V d2=sub(j,c);float al=dot(d2,ax),ot=len(sub(d2,mul(ax,al)));float w=.046f*(1-hh)+.004f;r=mn(r,fmaxf(fabsf(al)-w,ot-.015f*(1.3f-hh)),3);}}
 r=mn(r,ell(p,v(0,-.3f,-.3f),v(.36f,.36f,.3f)),4);r=mn(r,ell(j,v(0,-.8f,-.36f),v(.24f,.48f,.07f)),5);
 r.d*=.62f;return r;}
