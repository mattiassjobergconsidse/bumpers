#include "core.h"
// a severed hand that crawls. 1 skin 2 nail(3) 5 gore 6 bone
int WW=1100,HH=1100;float ZOOM=.8f,YAW=.25f,PITCH=-.62f,ROLL=0,CX=.02f,CY=.12f;V KEY={-.5f,-.6f,.9f},FILL={.7f,-.6f,-.4f},RIM={.8f,.6f,.1f};
static float fin(V p,V a,V b,V c,V e,float r,float*nail){float d=cap(p,a,b,r*1.12f,r);d=U(d,cap(p,b,c,r,r*.86f),.03f);d=U(d,cap(p,c,e,r*.86f,r*.66f),.03f);d=U(d,sph(p,b,r*1.16f),.05f);d=U(d,sph(p,c,r*1.0f),.04f);
 V q=add(e,mul(nrm(sub(e,c)),r*.45f));q.z+=r*.25f;float n=ell(p,q,v(r*.6f,r*.9f,r*.4f));if(n<*nail)*nail=n;return d;}
D map(V p){D r={9,0};if(len(p)>2.7f){r.d=len(p)-2.5f;return r;}float n=9;
 float d=ell(p,v(0,.1f,.32f),v(.42f,.52f,.2f));d=U(d,cap(p,v(0,.3f,.3f),v(.02f,1.15f,.12f),.25f,.22f),.2f);
 d=U(d,fin(p,v(-.32f,-.3f,.38f),v(-.46f,-.78f,.62f),v(-.55f,-1.12f,.34f),v(-.56f,-1.2f,.02f),.105f,&n),.08f);
 d=U(d,fin(p,v(-.11f,-.38f,.42f),v(-.14f,-.94f,.74f),v(-.18f,-1.36f,.42f),v(-.18f,-1.46f,.04f),.112f,&n),.08f);
 d=U(d,fin(p,v(.12f,-.36f,.4f),v(.18f,-.88f,.7f),v(.24f,-1.28f,.4f),v(.26f,-1.36f,.04f),.108f,&n),.08f);
 d=U(d,fin(p,v(.32f,-.24f,.34f),v(.46f,-.62f,.56f),v(.56f,-.92f,.34f),v(.6f,-1.0f,.04f),.09f,&n),.08f);
 d=U(d,fin(p,v(-.32f,.3f,.26f),v(-.68f,.02f,.34f),v(-.84f,-.3f,.2f),v(-.86f,-.44f,.04f),.125f,&n),.12f);
 for(int i=0;i<4;i++){float x=-.27f+i*.18f;d=U(d,cap(p,v(x*.4f,.45f,.47f),v(x*1.12f,-.3f,.52f),.012f,.028f),.05f);}          // tendons
 if(d<.08f){d-=.02f*(fbm(mul(p,5),4)-.45f);d+=.01f*powf(ridge(mul(v(p.x*2,p.y,p.z),4),3),4)*2;}
 float cut=p.y-.98f+.07f*noise(mul(p,7));float g=fmaxf(d-.004f,-(p.y-.9f-.09f*noise(mul(p,8))));
 d=S(d,-cut,.02f);if(p.y>.84f)d+=0;
 r=mn(r,d,1);r=mn(r,n,3);
 float w=ell(p,v(.02f,1.0f,.14f),v(.2f,.09f,.19f))-.03f*fbm(mul(p,9),3);r=mn(r,w,5);
 r=mn(r,cap(p,v(-.05f,.8f,.16f),v(-.05f,1.2f,.14f),.05f,.055f),6);r=mn(r,cap(p,v(.09f,.8f,.13f),v(.09f,1.16f,.1f),.04f,.045f),6);
 float rag=9;for(int i=0;i<7;i++){float a=i*.9f;V o=v(.02f+.2f*cosf(a),1.0f,.13f+.19f*sinf(a));rag=fminf(rag,cap(p,o,add(o,v(.03f*cosf(a*3),.16f+.1f*hs(i,2,3),-.05f)),.03f,.008f));}r=mn(r,rag,5);
 r.d*=.85f;return r;}
