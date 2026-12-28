#include "core.h"
// An old fishing boat, bow towards you. 1 hull 2 window 3 red below water 6 deck 7 cabin 8 rope 9 metal
int WW=1500,HH=1300;float ZOOM=.44f,YAW=-.62f,PITCH=-.12f,ROLL=-.07f,CX=.1f,CY=.62f;V KEY={-.6f,-.4f,.85f},FILL={.7f,-.7f,-.2f},RIM={.8f,.5f,.4f};
D map(V p){D r={9,0};V c0=sub(p,v(0,.3f,.6f));if(len(c0)>4.2f){r.d=len(c0)-4.0f;return r;}V m=sx(p);
 float t=(p.y+2.6f)/5.2f;float tt=cl(t,0,1);float sh=.52f+.62f*powf(1-tt,2.4f)+.12f*tt*tt;float w=.95f*powf(cl(tt*1.02f,0.0001f,1),.52f)*(1-.16f*tt*tt);float z=cl((p.z+.75f)/(sh+.75f),0,1);float ww=w*(.42f+.58f*powf(z,.55f));
 float hull=fmaxf(m.x-ww,fmaxf(p.z-sh,-(p.z+.75f)));hull=fmaxf(hull,fmaxf(-(p.y+2.6f-.42f*(1-z)),p.y-2.6f));hull*=.62f;float in=fmaxf(m.x-ww+.07f,fmaxf(-(p.z-sh+.34f),-(p.y+2.3f)));in=fmaxf(in,p.y-2.5f);hull=fmaxf(hull,-in*.6f);
 float pl=fabsf(fmodf(p.z*7+20,1)-.5f);if(hull<.05f)hull+=.012f*(pl>.46f)-.012f*noise(v(p.x*4,p.y*2,p.z*14));float ra=fabsf(p.z-sh)-.045f;ra=fmaxf(ra,fabsf(m.x-ww)-.06f);if(p.y>-2.6f&&p.y<2.6f)r=mn(r,ra*.6f,8);
 r=mn(r,hull,p.z<-.18f+.03f*sinf(p.y*9)?3:(p.z<sh-.34f+.02f&&m.x<ww-.05f?6:1));
 // wheelhouse
 float hz=.35f;float cb=boxd(p,v(0,.45f,hz+.62f),v(.6f,.72f,.78f),.05f);cb=S(cb,boxd(m,v(.22f,-.36f,hz+.95f),v(.17f,.2f,.2f),.02f),.01f);cb=S(cb,boxd(m,v(.62f,.2f,hz+.95f),v(.1f,.2f,.2f),.02f),.01f);cb=S(cb,boxd(m,v(.62f,.75f,hz+.95f),v(.1f,.2f,.2f),.02f),.01f);cb-=.012f*(fabsf(fmodf(p.x*6+20.5f,1)-.5f)<.46f)*(cb<.05f);r=mn(r,cb,7);r=mn(r,boxd(p,v(0,.45f,hz+.85f),v(.53f,.64f,.34f),.01f),2);
 r=mn(r,boxd(p,v(0,.38f,hz+1.45f),v(.74f,.92f,.06f),.04f),1);r=mn(r,boxd(p,v(0,.75f,hz+1.62f),v(.36f,.36f,.16f),.04f),7);r=mn(r,cap(p,v(.42f,1.3f,hz),v(.42f,1.3f,hz+2.2f),.09f,.08f),9);
 // mast, stays, pulpit, lamp, barrels
 r=mn(r,cap(p,v(0,.9f,hz+1.5f),v(0,1.0f,3.55f),.05f,.025f),6);r=mn(r,cap(p,v(-.5f,.97f,2.9f),v(.5f,.97f,2.9f),.025f,.025f),6);r=mn(r,cap(p,v(0,1.0f,3.4f),v(0,-2.7f,1.2f),.011f,.011f),8);r=mn(r,cap(m,v(0,1.0f,3.4f),v(.9f,.9f,.5f),.011f,.011f),8);r=mn(r,cap(p,v(0,1.0f,3.4f),v(0,2.5f,.6f),.011f,.011f),8);
 r=mn(r,boxd(p,v(0,-3.0f,1.1f),v(.11f,.75f,.025f),.01f),6);for(int i=0;i<3;i++){float y=-3.7f+i*.62f;r=mn(r,cap(m,v(.13f,y,1.1f),v(.15f,y,1.62f),.018f,.018f),9);}r=mn(r,cap(m,v(.15f,-3.72f,1.62f),v(.16f,-2.4f,1.6f),.018f,.018f),9);r=mn(r,cap(p,v(-.15f,-3.72f,1.62f),v(.15f,-3.72f,1.62f),.018f,.018f),9);
 r=mn(r,sph(p,v(0,-.42f,hz+1.62f),.11f),2);for(int i=0;i<3;i++){V b=sub(p,v(-.42f+.42f*i,1.75f+.1f*(i&1),.52f));float q=fmaxf(sqrtf(b.x*b.x+b.y*b.y)-.19f+.03f*b.z*b.z*8,fabsf(b.z)-.27f);r=mn(r,q,10);}
 for(int i=0;i<4;i++){V o=v(.98f*powf((1.1f+i*1.0f)/5.2f,.52f)*.98f+.05f,-1.5f+i*1.0f,.28f);r=mn(r,torus(v(m.y-o.y,m.x-o.x,m.z-o.z),v(0,0,0),.17f,.055f),11);}
 r.d*=.8f;return r;}
