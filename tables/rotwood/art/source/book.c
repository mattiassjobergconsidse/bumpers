#include "core.h"
// The hymnal: bound in something that was alive, with an eye. 1 hide 2.. 8 white 9 iris 10 pupil 3 page/teeth 6 metal
int WW=1000,HH=1200;float ZOOM=.72f,YAW=.35f,PITCH=.42f,ROLL=-.1f,CX=0,CY=0;V KEY={-.6f,-.6f,.7f},FILL={.7f,-.7f,-.3f},RIM={.8f,.5f,.3f};
D map(V p){D r={9,0};if(len(p)>2.8f){r.d=len(p)-2.6f;return r;}V m=sx(p);
 float d=boxd(p,v(0,-.24f,0),v(.92f,.07f,1.2f),.06f);d=U(d,cap(p,v(-.9f,.02f,-1.15f),v(-.9f,.02f,1.15f),.27f,.27f),.06f);
 d=U(d,cap(m,v(.1f,-.36f,.42f),v(.6f,-.32f,.52f),.1f,.05f),.12f);d=U(d,ell(p,v(0,-.3f,.12f),v(.52f,.2f,.36f)),.12f);d=S(d,ell(p,v(0,-.5f,.12f),v(.36f,.22f,.17f)),.05f);
 for(int i=0;i<4;i++){float a=.5f+i*.35f;V a0=v(.2f+.12f*i,-.31f,-.32f-.06f*i),b0=v(.12f+.24f*i,-.3f,-1.0f+.1f*i);d=U(d,cap(m,a0,b0,.03f,.045f),.07f);}
 d=S(d,ell(p,v(.02f,-.42f,-.52f),v(.42f,.16f,.05f+.03f*sinf(p.x*9))),.03f);
 if(d<.09f){d-=.03f*(fbm(mul(p,3.5f),4)-.45f);d+=.016f*powf(ridge(mul(p,4),4),4)*2;}
 r=mn(r,d,1);r=mn(r,boxd(p,v(.02f,.02f,0),v(.84f,.2f,1.1f),.02f)-.012f*sinf(p.y*70)*.5f,3);r=mn(r,boxd(p,v(0,.27f,0),v(.92f,.06f,1.2f),.05f)-.02f*noise(mul(p,6)),1);
 V e=v(0,-.2f,.12f);V q=nrm(sub(p,e));float a=dot(q,nrm(v(-.12f,-1,.04f)));r=mn(r,sph(p,e,.27f),fabsf(q.x+.12f)<.055f&&a>.9f?10:a>.86f?9:8);
 for(int i=0;i<9;i++){float x=-.34f+i*.085f;r=mn(r,cap(p,v(x,-.38f,-.44f),v(x+.01f,-.4f,-.58f),.022f,.018f),6);}
 for(int i=0;i<2;i++){float z=i?.78f:-.78f;r=mn(r,boxd(p,v(.86f,-.0f,z),v(.12f,.36f,.1f),.03f),6);}
 r.d*=.8f;return r;}
