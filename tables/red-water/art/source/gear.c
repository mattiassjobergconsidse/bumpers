#include "core.h"
// Things at sea. WHAT 0 cage, 1 barrel on a line, 2 buoy, 3 life ring, 4 ray, 5 eel. 1.. see palette
#ifndef WHAT
#define WHAT 0
#endif
#ifndef VIEW
#define VIEW .5f,-.25f,.08f
#endif
#ifndef SHOT
#define SHOT .7f,0,0
#endif
static const float vw[3]={VIEW},st[3]={SHOT};int WW=1100,HH=1300;float ZOOM,YAW,PITCH,ROLL,CX,CY;V KEY={-.5f,-.6f,.85f},FILL={.7f,-.6f,-.5f},RIM={.85f,.5f,.3f};
__attribute__((constructor)) static void setv(){YAW=vw[0];PITCH=vw[1];ROLL=vw[2];ZOOM=st[0];CX=st[1];CY=st[2];}
D map(V p){D r={9,0};if(len(p)>3.2f){r.d=len(p)-3.f;return r;}V m=sx(p);
#if WHAT==0
 V q=v(fabsf(p.x),fabsf(p.y),p.z);float H=1.15f;for(int s=-1;s<2;s+=2){r=mn(r,cap(q,v(.7f,0,s*H),v(.7f,.7f,s*H),.055f,.055f),9);r=mn(r,cap(q,v(0,.7f,s*H),v(.7f,.7f,s*H),.055f,.055f),9);}r=mn(r,cap(q,v(.7f,.7f,-H),v(.7f,.7f,H),.055f,.055f),9);
 float bz=(p.z>.02f&&p.z<.62f&&p.y<-.5f)?1:0;{float k=cl(roundf(q.x/.175f),0,3);float b=cap(v(q.x-k*.175f,q.y-.7f,p.z),v(0,0,-H),v(0,0,H),.024f,.024f);if(bz)b=fmaxf(b,.03f);if(!(p.y<0&&p.z>0.02f&&p.z<.64f))r=mn(r,b,9);float k2=cl(roundf(q.y/.175f),0,3);r=mn(r,cap(v(q.x-.7f,q.y-k2*.175f,p.z),v(0,0,-H),v(0,0,H),.024f,.024f),9);}
 for(int i=0;i<4;i++){float z=-.75f+i*.5f;if(i==2||i==3)z=i==2?.02f:.64f;r=mn(r,cap(v(q.x,q.y,p.z-z),v(0,.7f,0),v(.7f,.7f,0),.03f,.03f),9);r=mn(r,cap(v(q.x,q.y,p.z-z),v(.7f,0,0),v(.7f,.7f,0),.03f,.03f),9);}
 for(int i=0;i<4;i++)r=mn(r,cap(q,v(.7f,.7f,H),v(0,0,1.75f),.018f,.018f),8);r=mn(r,cap(p,v(0,0,1.75f),v(0,0,2.7f),.03f,.03f),8);r=mn(r,boxd(p,v(0,0,-H),v(.68f,.68f,.03f),.01f),9);
 // the diver inside
 float b=ell(p,v(0,.05f,-.15f),v(.3f,.22f,.5f));b=U(b,sph(p,v(0,-.02f,.5f),.2f),.06f);b=U(b,cap(m,v(.28f,0,.12f),v(.4f,-.45f,.0f),.09f,.06f),.05f);b=U(b,cap(m,v(.12f,.05f,-.5f),v(.17f,.1f,-1.05f),.13f,.09f),.06f);r=mn(r,b,1);r=mn(r,ell(p,v(0,-.17f,.53f),v(.15f,.09f,.1f)),2);r=mn(r,cap(m,v(.1f,.3f,.2f),v(.1f,.3f,-.35f),.11f,.11f),10);
#elif WHAT==1
 V b=rX(p,.35f);float R=.55f*(1-.12f*b.z*b.z);float q=fmaxf(sqrtf(b.x*b.x+b.y*b.y)-R,fabsf(b.z)-.8f);q=U(q,fmaxf(fabsf(sqrtf(b.x*b.x+b.y*b.y)-R)-.03f,fabsf(fabsf(b.z)-.32f)-.03f),.02f);r=mn(r,q-.012f*noise(mul(p,6)),10);r=mn(r,torus(v(b.x,b.z-.1f,b.y),v(0,0,0),.57f,.05f)-.012f*sinf(atan2f(b.y,b.x)*40),8);V o=v(0,-.55f,0);for(int i=0;i<9;i++){V n=v(.35f*sinf(i*.8f),-.6f-.1f*i,-.2f-.22f*i);r=mn(r,cap(p,o,n,.04f,.04f),8);o=n;}
#elif WHAT==2
 float k=sqrtf(p.x*p.x+p.y*p.y);float b=fmaxf(k-(.75f-.34f*cl((p.z+.6f)/1.0f,0,1)),fabsf(p.z+.25f)-.55f);b=U(b,torus(v(p.x,p.z+.62f,p.y),v(0,0,0),.66f,.17f),.08f);r=mn(r,b*.9f-.012f*noise(mul(p,7)),fabsf(p.z+.18f)<.17f?12:10);V q=v(fabsf(p.x),fabsf(p.y),p.z);r=mn(r,cap(q,v(.3f,.3f,.25f),v(.13f,.13f,1.25f),.03f,.03f),9);for(int i=0;i<3;i++){float w=.27f-.06f*i;r=mn(r,cap(q,v(0,w,.45f+.32f*i),v(w,w,.45f+.32f*i),.022f,.022f),9);r=mn(r,cap(q,v(w,0,.45f+.32f*i),v(w,w,.45f+.32f*i),.022f,.022f),9);}r=mn(r,fmaxf(k-.13f,fabsf(p.z-1.42f)-.16f),2);r=mn(r,ell(p,v(0,0,.62f),v(.16f,.16f,.2f)),13);
#elif WHAT==3
 float a=atan2f(p.z,p.x);r=mn(r,torus(p,v(0,0,0),.8f,.27f)-.01f*noise(mul(p,8)),fabsf(sinf(a*2+.78f))>.72f?10:12);r=mn(r,torus(p,v(0,-.02f,0),1.1f+.05f*fabsf(sinf(a*2)),.035f),8);
#elif WHAT==4
 float y=p.y;float w=1.35f*powf(cl(1-fabsf(y+.05f)/.95f,0,1),.75f);float th=.24f*powf(cl(1-m.x/(w+.01f),0,1),.7f)*cl((y+1.0f)*3,0,1);float wz=.28f*m.x*m.x*sinf(1.2f+m.x*1.4f);float d=fmaxf(fabsf(p.z-wz)-th-.012f,fmaxf(m.x-w,fabsf(y+.05f)-.95f))*.55f;d=U(d,ell(p,v(0,-.15f,.08f),v(.28f,.62f,.17f)),.12f);d-=.014f*fbm(mul(p,5),3);r=mn(r,d,noise(mul(p,7))>.62f?7:1);r=mn(r,sph(m,v(.19f,-.55f,.2f),.07f),2);V o=v(0,.75f,0);for(int i=1;i<10;i++){V n=v(.22f*sinf(i*.6f),.75f+.22f*i,.25f*sinf(i*.5f));r=mn(r,cap(p,o,n,.06f-.005f*i,.055f-.005f*i),1);o=n;}r=mn(r,cap(p,v(0,1.3f,.2f),v(.03f,1.75f,.42f),.025f,.004f),3);
#elif WHAT==6
 float k=sqrtf(p.x*p.x+p.y*p.y),R=.62f+.16f*p.z;float b=fmaxf(k-R,fabsf(p.z)-.7f);b=S(b,fmaxf(k-R+.06f,-(p.z+.55f)),.01f);b=U(b,fmaxf(fabsf(k-R)-.035f,fabsf(p.z-.68f)-.04f),.02f);b=fminf(b,fmaxf(fabsf(k-R)-.025f,fabsf(p.z+.3f)-.03f));r=mn(r,b,9);r=mn(r,fmaxf(k-R+.05f,fabsf(p.z-.42f)-.06f-.05f*noise(mul(p,6))),5);for(int i=0;i<7;i++)r=mn(r,ell(rZ(sub(p,v(.3f*cosf(i*.9f),.3f*sinf(i*.9f),.5f)),i*1.7f),v(0,0,0),v(.24f,.11f,.09f))-.02f*noise(mul(p,9)),i%3?5:6);r=mn(r,cap(m,v(.72f,0,.6f),v(.5f,0,1.25f),.022f,.022f),8);r=mn(r,cap(m,v(.5f,0,1.25f),v(0,0,1.45f),.022f,.022f),8);
 for(int i=0;i<5;i++){float a=-2.3f+i*.4f;V o=v(R*cosf(a),R*sinf(a),.62f);r=mn(r,ell(p,v(o.x,o.y,.45f-.1f*hs(i,1,1)),v(.05f,.05f,.2f+.2f*hs(i,2,2))),5);}
#elif WHAT==7
 float h=cl((p.z+.5f)/1.9f,0,1);float w=.72f*sqrtf(1-h*h*.985f)*(1-.32f*h);float cy=.62f*h*h-.05f;float y=(p.y-cy)/w;float th=.15f*(1-.75f*h);float kk=sqrtf(y*y+(p.x/th)*(p.x/th));float d=fmaxf((kk-1)*th*.8f,p.z-1.42f);d=U(d,ell(p,v(0,.12f,-.62f),v(.42f,1.15f,.42f)),.16f);d-=.012f*fbm(mul(p,5),3);for(int i=0;i<3;i++){float q=len(sub(p,v(.09f,.78f+.02f*i,.35f+.3f*i)));d=S(d,sph(sx(p),v(.0f,.62f*powf((.75f+.33f*i)/1.9f,2)+w*.93f,.25f+.33f*i),.07f),.02f);(void)q;}r=mn(r,d,1);
#else
 float d=9;V o=v(0,-1.0f,.25f);for(int i=1;i<16;i++){float t=i/15.f;V n=v(.75f*sinf(t*7.5f)*t*1.1f,-1.0f+2.6f*t,.25f-.75f*t+.35f*cosf(t*9)*t);d=U(d,cap(p,o,n,.24f*(1-t*.8f)+.02f,.24f*(1-(t+.066f)*.8f)+.02f),.05f);V u=add(n,v(0,0,.2f*(1-t*.6f)));d=U(d,cap(p,add(o,v(0,0,.18f)),u,.05f,.05f),.06f);o=n;}
 V h=sub(p,v(0,-1.15f,.3f));d=U(d,ell(h,v(0,-.12f,.1f),v(.2f,.42f,.17f)),.1f);V j=rX(h,-.5f);d=U(d,ell(j,v(0,-.14f,-.06f),v(.17f,.4f,.09f)),.08f);d=S(d,ell(h,v(0,-.32f,-.05f),v(.13f,.33f,.08f)),.03f);d-=.014f*fbm(mul(p,6),3);r=mn(r,d,noise(mul(p,8))>.58f?7:1);r=mn(r,sph(sx(h),v(.15f,-.2f,.2f),.05f),14);for(int i=0;i<6;i++){float y=-.5f+i*.09f;r=mn(r,cap(sx(h),v(.1f,y,.02f),v(.09f,y,-.1f),.018f,.003f),3);r=mn(r,cap(sx(j),v(.1f,y,-.02f),v(.09f,y,.09f),.018f,.003f),3);}
#endif
 r.d*=.8f;return r;}
