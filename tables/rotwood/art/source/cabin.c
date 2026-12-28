#include "core.h"
// 1 log 2 window 3 roof 6 door 7 porch
int WW=1500,HH=1100;float ZOOM=.5f,YAW=.42f,PITCH=.13f,ROLL=-.03f,CX=.1f,CY=.35f;V KEY={-.55f,-.5f,.85f},FILL={-.6f,-.8f,.1f},RIM={-.7f,.6f,.5f};
D map(V p){D r={9,0};if(len(p)>4.4f){r.d=len(p)-4.2f;return r;}float warp=.05f*sinf(p.z*1.4f)+.03f*sinf(p.x*2);p.x+=warp;V m=sx(p);
 float z=p.z+.9f,rr=.13f;float k=floorf(z/(2*rr));k=cl(k,0,6);float cz=k*2*rr+rr-.9f;
 V q=v(p.x,p.y,p.z-cz);float a=cap(q,v(-1.62f,-.8f,0),v(1.62f,-.8f,0),rr,rr);float b=cap(v(m.x,q.y,q.z),v(1.45f,-1.0f,0),v(1.45f,1.2f,0),rr,rr);float w=fminf(a,b);
 w=S(w,boxd(p,v(0,-.8f,-.28f),v(.33f,.4f,.64f),.01f),.01f);w=S(w,boxd(m,v(.88f,-.8f,.05f),v(.27f,.4f,.3f),.01f),.01f);w-=.03f*fbm(v(p.x*2,p.y*7,p.z*9),3);r=mn(r,w,1);
 r=mn(r,boxd(p,v(0,.2f,-.1f),v(1.4f,.74f,.85f),.01f),4);
 r=mn(r,boxd(m,v(.88f,-.66f,.05f),v(.25f,.02f,.28f),.01f),2);r=mn(r,boxd(m,v(.88f,-.72f,.05f),v(.02f,.03f,.3f),.005f),6);r=mn(r,boxd(m,v(.88f,-.72f,.08f),v(.27f,.03f,.02f),.005f),6);
 V sb=rY(sub(p,v(.92f,-.98f,.12f)),.35f);r=mn(r,boxd(sb,v(0,0,0),v(.42f,.03f,.07f),.01f),7);sb=rY(sub(p,v(-.86f,-.98f,-.02f)),-.5f);r=mn(r,boxd(sb,v(0,0,0),v(.44f,.03f,.07f),.01f),7);
 V dr=rZ(sub(p,v(-.3f,-.82f,-.28f)),-.7f);r=mn(r,boxd(dr,v(.29f,0,0),v(.29f,.035f,.62f),.01f)-.012f*(fabsf(sinf(dr.x*22))<.12f),6);r=mn(r,boxd(p,v(0,-.6f,-.28f),v(.31f,.02f,.62f),.01f),10);
 // roof in planks
 float s=.62f;for(int i=-1;i<2;i+=2){V t=rX(sub(p,v(0,.1f+i*.72f,1.28f)),i*-s*-1);float col=floorf(p.x/.24f),h=hs((int)col+9,i+3,2);float px=p.x-(col+.5f)*.24f;float miss=(h>.9f)?.6f:0;r=mn(r,boxd(v(px,t.y+.1f*(h-.5f),t.z+.03f*h+miss*0),v(0,0,0),v(.112f,1.02f-.18f*h-miss*.5f,.035f),.01f)*.8f-.008f*noise(mul(p,12)),3);}
 r=mn(r,boxd(p,v(0,.1f,1.9f),v(2.0f,.1f,.05f),.02f),3);
 V po=rX(sub(p,v(0,-1.5f,.72f)),-.2f);{float col=floorf(p.x/.24f),h=hs((int)col+9,8,2);float px=p.x-(col+.5f)*.24f;r=mn(r,boxd(v(px,po.y,po.z+.03f*h),v(0,0,0),v(.112f,.62f-.12f*h,.03f),.01f)*.8f,3);}
 r=mn(r,boxd(p,v(0,-1.5f,-.98f),v(1.75f,.6f,.07f),.02f)-.01f*(fabsf(sinf(p.x*13))<.1f),7);
 for(int i=0;i<4;i++){float x=-1.6f+i*1.07f;r=mn(r,cap(p,v(x,-2.0f,-.95f),v(x+.05f*(i%2),-1.98f,.62f),.07f,.06f),7);}
 r=mn(r,boxd(p,v(.95f,.5f,2.1f),v(.2f,.2f,.55f),.03f)-.03f*(noise(mul(p,9))>.5f),8);
 V st=sub(p,v(-.1f,-2.3f,-1.15f));r=mn(r,boxd(st,v(0,0,0),v(.45f,.18f,.06f),.01f),7);r=mn(r,boxd(st,v(0,-.3f,-.14f),v(.48f,.18f,.06f),.01f),7);
 r.d*=.7f;return r;}
