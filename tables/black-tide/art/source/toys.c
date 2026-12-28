#include "core.h"
// Small machines for the table. 1 body 2 lamp 3 stripe 4 dark 5 fire
#ifndef WHAT
#define WHAT 0
#endif
int WW=700,HH=700;float ZOOM=.6f,YAW=.7f,PITCH=-.5f,ROLL,CX,CY;V KEY={-.5f,-.6f,.8f},FILL={.7f,-.6f,-.3f},RIM={.8f,.5f,.3f};
D map(V p){D r={9,0};float bd=len(p)-1.8f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);
#if WHAT==0
 float f=cap(p,v(0,-.95f,-.02f),v(0,.7f,.02f),.045f,.17f);f=U(f,ell(p,v(0,.3f,0),v(.22f,.65f,.17f)),.08f);r=mn(r,f,1);r=mn(r,ell(p,v(0,-.28f,.15f),v(.09f,.26f,.09f)),2);
 {V q=sub(m,v(0,.05f,-.02f));float e=fmaxf(fabsf(q.z)-.025f,fmaxf(q.y-.42f,fmaxf(-q.y-.12f+q.x*.75f,q.x-.72f)));r=mn(r,e*.75f,q.x>.52f?3:1);}
 {V q=sub(m,v(0,.62f,0));float e=fmaxf(fabsf(q.z)-.02f,fmaxf(q.y-.24f,fmaxf(-q.y-.1f+q.x*.8f,q.x-.34f)));r=mn(r,e*.75f,1);}{V q=sub(m,v(.12f,.55f,.08f));q=rY(q,-.25f);float e=fmaxf(fabsf(q.x)-.018f,fmaxf(q.y-.3f,fmaxf(-q.y-.06f+q.z*.7f,q.z-.4f)));r=mn(r,e*.75f,3);}
 r=mn(r,ell(m,v(.08f,.86f,0),v(.07f,.22f,.07f)),5);
#else
 r=mn(r,boxd(p,v(0,0,-.12f),v(.44f,.80f,.14f),.05f),1);float e=boxd(m,v(.52f,0,-.24f),v(.13f,.92f,.17f),.15f);float s=p.y*9;s=fabsf(s-floorf(s)-.5f);r=mn(r,e+.02f*(s<.12f),4);for(int i=0;i<5;i++){V q=sub(m,v(.65f,-.66f+.33f*i,-.26f));r=mn(r,fmaxf(sqrtf(q.y*q.y+q.z*q.z)-.12f,fabsf(q.x)-.03f),1);}
 r=mn(r,U(ell(p,v(0,.12f,.12f),v(.38f,.46f,.22f)),boxd(p,v(0,.12f,.1f),v(.30f,.38f,.1f),.05f),.05f),1);r=mn(r,cap(p,v(0,-.2f,.16f),v(0,-1.3f,.30f),.055f,.045f),4);r=mn(r,cap(p,v(0,-1.18f,.285f),v(0,-1.34f,.305f),.075f,.075f),3);r=mn(r,sph(p,v(.14f,.22f,.33f),.09f),3);r=mn(r,sph(m,v(.34f,-.82f,-.08f),.05f),2);
#endif
 r.d*=.7f;return r;}
