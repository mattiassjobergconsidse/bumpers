#include "core.h"
// Double-barrelled, sawn off, muzzle towards you. 1 steel 3 brass 4 bore 7 wood 11 shell
int WW=1500,HH=900;float ZOOM=.62f,YAW=.62f,PITCH=.22f,ROLL=.1f,CX=.25f,CY=-.05f;V KEY={-.6f,-.5f,.9f},FILL={.6f,-.8f,-.3f},RIM={.8f,.5f,.4f};
D map(V p){D r={9,0};if(len(p)>4.4f){r.d=len(p)-4.2f;return r;}V m=sx(p);
 float b=cap(m,v(.235f,-1.9f,.2f),v(.235f,.7f,.2f),.225f,.25f);float cut=-(p.y+1.88f);b=fmaxf(b,cut);b=S(b,cap(m,v(.235f,-3,.2f),v(.235f,-1.0f,.2f),.165f,.165f),.012f);b=U(b,torus(m,v(.235f,-1.86f,.2f),.21f,.03f),.02f);
 b=U(b,boxd(p,v(0,-.6f,.4f),v(.05f,1.25f,.035f),.02f),.03f);b-=.004f*noise(mul(p,20));r=mn(r,b,1);r=mn(r,sph(p,v(0,-1.78f,.46f),.045f),3);r=mn(r,cap(m,v(.235f,-1.0f,.2f),v(.235f,.2f,.2f),.16f,.16f),4);
 float f=boxd(p,v(0,-.35f,-.05f),v(.33f,.62f,.16f),.12f)-.02f*fbm(v(p.x*9,p.y*1.6f,p.z*9),3);f=U(f,9,.1f);r=mn(r,f,7);
 float rc=boxd(p,v(0,.95f,.1f),v(.34f,.36f,.3f),.1f);r=mn(r,rc,1);
 float g=cap(p,v(0,1.2f,.05f),v(0,2.2f,-.5f),.2f,.24f);g=U(g,cap(p,v(0,2.2f,-.5f),v(0,2.7f,-.62f),.24f,.2f),.1f);g-=.02f*fbm(v(p.x*9,p.y*1.6f,p.z*9),3);r=mn(r,g,7);
 for(int i=0;i<2;i++){V h=rX(sub(p,v(-.12f+.24f*i,1.05f,.42f)),.5f);r=mn(r,cap(h,v(0,0,0),v(0,.12f,.22f),.05f,.035f),1);r=mn(r,cap(p,v(-.05f+.1f*i,.95f+.2f*i,-.2f),v(-.04f+.1f*i,.86f+.2f*i,-.42f),.03f,.02f),1);}
 V t=v(p.y-1.05f,p.x,p.z+.3f);r=mn(r,torus(t,v(0,0,0),.27f,.028f),1);
 for(int i=0;i<3;i++){V q=rZ(rX(sub(p,v(-1.35f+.5f*i,-1.2f-.35f*(i%2),-.62f)),1.35f-.2f*i),i*1.1f);float c=cap(q,v(0,0,-.22f),v(0,0,.3f),.13f,.13f);c=fmaxf(c,fabsf(q.z-.04f)-.32f);r=mn(r,c,11);float br=fmaxf(cap(q,v(0,0,-.5f),v(0,0,.0f),.142f,.142f),fabsf(q.z+.24f)-.09f);r=mn(r,br,3);}
 r.d*=.85f;return r;}
