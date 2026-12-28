#include "core.h"
// Mother Maw: a bloated thing that is mostly mouth. 1 skin 2 eye 3 tooth 4 throat 5 gum 7 tongue
int WW=1300,HH=1300;float ZOOM=.74f,YAW=.2f,PITCH=.02f,ROLL=-.05f,CX=0,CY=-.05f;V KEY={-.5f,-.7f,.85f},FILL={.7f,-.6f,-.5f},RIM={.9f,.5f,.2f};
D map(V p){D r={9,0};if(len(p)>2.6f){r.d=len(p)-2.4f;return r;}V m=sx(p);
 float d=ell(p,v(0,.1f,.05f),v(1.0f,.95f,1.05f));d=U(d,ell(m,v(.62f,-.1f,-.7f),v(.5f,.5f,.42f)),.25f);d=U(d,ell(p,v(0,-.2f,-1.05f),v(.72f,.5f,.3f)),.2f);
 d=U(d,cap(m,v(.1f,-.78f,.62f),v(.55f,-.55f,.66f),.11f,.12f),.12f);
 d=S(d,ell(m,v(.32f,-.86f,.46f),v(.15f,.22f,.12f)),.08f);d=S(d,ell(v(p.x-.02f,p.y,p.z),v(0,-.9f,.76f),v(.1f,.2f,.09f)),.05f);
 for(int i=0;i<3;i++){V o=v(.72f-.1f*i,-.42f-.1f*i,.05f+.28f*i);d=U(d,sph(m,o,.13f-.02f*i),.07f);}   // boils
 float lip=torus(v(p.x*.86f,p.y+.1f*p.x*p.x,p.z),v(0,-.8f,-.3f),.6f,.11f);d=U(d,lip,.13f);
 d=S(d,ell(p,v(0,-.85f,-.3f),v(.64f,1.15f,.55f)),.05f);
 if(d<.09f){d-=.035f*(fbm(mul(p,3.3f),4)-.45f);d+=.018f*powf(ridge(mul(v(p.x,p.y,p.z*1.8f),3.6f),4),4)*2;}
 r=mn(r,d,1);r=mn(r,sph(m,v(.31f,-.68f,.45f),.11f),2);r=mn(r,sph(p,v(.02f,-.72f,.76f),.075f),2);
 r=mn(r,ell(p,v(0,.1f,-.3f),v(.7f,.4f,.6f)),4);
 for(int k=0;k<2;k++){float R=.56f-.13f*k,y=-.86f+.26f*k;r=mn(r,torus(v(p.x*.92f,p.y,p.z*1.06f),v(0,y+.03f,-.32f),R+.03f,.055f),5);
  float a=atan2f((p.z*1.06f+.32f),p.x*.92f);int n=k?19:23;float st=6.2831853f/n;for(int q=-1;q<=1;q++){float i=floorf(a/st+.5f)+q,b=i*st;int id=(int)(i+100)%n;float l=.2f+.13f*hs(id,k,5),c=cosf(b),s=sinf(b);
   V o=v(c*(R+.02f)/.92f,y,(s*(R+.02f)-.32f)/1.06f),t=v(c*(R-l)/.92f,y-.1f,(s*(R-l)-.32f)/1.06f);r=mn(r,cap(p,o,t,.05f,.01f),3);}}
 float tw=.12f*sinf(p.z*4);r=mn(r,U(cap(p,v(tw,.0f,-.5f),v(.1f+tw,-1.05f,-.58f),.15f,.13f),cap(p,v(.1f+tw,-1.05f,-.58f),v(.16f,-1.3f,-.98f),.13f,.05f),.08f)-.012f*noise(mul(p,24)),7);
 r.d*=.78f;return r;}
