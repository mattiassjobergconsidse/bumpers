#include "core.h"
// The rivals. 1 skin 2 eyes 3 teeth 4 throat 5 light 6 belly 7 fins 8 dark parts
#ifndef WHAT
#define WHAT 0
#endif
#ifndef VIEW
#define VIEW .4f,-.05f,0
#endif
#ifndef SHOT
#define SHOT .5f,0,0
#endif
#ifndef SIZE
#define SIZE 1100
#endif
#ifndef KEYL
#define KEYL -.55f,-.6f,.75f
#endif
static const float vw[3]={VIEW},st[3]={SHOT};int WW=SIZE,HH=SIZE;float ZOOM=.5f,YAW,PITCH,ROLL,CX,CY;V KEY={KEYL},FILL={-.9f,-.2f,-.3f},RIM={.9f,.35f,.2f};
__attribute__((constructor)) static void setv(){YAW=vw[0];PITCH=vw[1];ROLL=vw[2];ZOOM=st[0];CX=st[1];CY=st[2];}
typedef struct{float d,t;V c,x,z;}T;
static T tube(V p,const float(*q)[4],int n){T r={9,0};for(int i=0;i<n-1;i++){V a=v(q[i][0],q[i][1],q[i][2]),b=v(q[i+1][0],q[i+1][1],q[i+1][2]);V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);V c=add(a,mul(ba,h));float d=len(sub(p,c))-(q[i][3]+(q[i+1][3]-q[i][3])*h);if(i==0)r.d=d,r.t=h,r.c=c,r.z=nrm(ba);else{if(d<r.d)r.t=i+h,r.c=c,r.z=nrm(ba);r.d=U(r.d,d,.05f);}}return r;}
static float spl(float a,float b,float c,float d,float t){return .5f*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);}
static float SM[8][64][4];static int SN[8];
static void smooth(int k,const float(*q)[4],int n,int m){int c=0;for(int i=0;i<n-1;i++)for(int j=0;j<m;j++){float t=j/(float)m;for(int a=0;a<4;a++)SM[k][c][a]=spl(q[i?i-1:0][a],q[i][a],q[i+1][a],q[i+2<n?i+2:n-1][a],t);c++;}for(int a=0;a<4;a++)SM[k][c][a]=q[n-1][a];SN[k]=c+1;}
static float teeth(V h,float rx,float ry,float y0,float z,int n,float L,float up,float w,float R){float t=atan2f(h.x/rx,-(h.y-y0)/ry),r=9,s=w/n;for(int k=-1;k<=1;k++){float i=roundf(t/s)+k;if(fabsf(i)>n)continue;float u=i*s;V o=v(rx*sinf(u),y0-ry*cosf(u),z);float H=L*(.6f+.6f*hs((int)i+20,(int)(up*3)+5,1));r=fminf(r,cap(h,o,add(o,v(-.03f*sinf(u),.02f,H*up)),R,.004f));}return r;}
#if WHAT==0 // eel of the storm: a coil with a head on top
static const float B[][4]={{.9f,.5f,-1.05f,.16f},{.2f,.1f,-1.08f,.25f},{-.62f,-.1f,-.85f,.29f},{-.85f,.25f,-.35f,.30f},{-.2f,.5f,-.05f,.31f},{.45f,.2f,.02f,.32f},{.55f,-.1f,.42f,.31f},{.12f,-.12f,.70f,.32f}};
__attribute__((constructor)) static void in(){smooth(0,B,8,7);}
D map(V p){D r={9,0};float bd=len(p)-1.9f;if(bd>.3f){r.d=bd;return r;}T t=tube(p,SM[0],SN[0]);V o=sub(p,t.c);float a=atan2f(o.y,o.z);float d=t.d;d+=.010f*sinf(t.t*4.4f)*1.f;int m=o.z<-.05f||o.y<-.2f&&o.z<.06f?6:1;if(m==1&&sinf(t.t*2.2f+2*noise(mul(p,3)))>.55f)m=8;r=mn(r,d,m);
 // crest along the back
 {float R=.31f;V up=v(0,.15f,1);up=nrm(sub(up,mul(t.z,dot(up,t.z))));V sd=nrm(cross(up,t.z));float u=dot(o,up),s=dot(o,sd);float e=.30f+.24f+.08f*cosf(t.t*3.2f);float en=fabsf(dot(o,t.z))-.05f;if(t.t>5&&t.t<43)r=mn(r,fmaxf(fmaxf(fabsf(s+.012f*cosf(t.t*6.4f))-.018f,fmaxf(u-e,.1f-u)),en)*.6f,7);}
 V h=rZ(sub(p,v(-.02f,-.32f,.80f)),.35f),hm=sx(h);float k=ell(h,v(0,.05f,.06f),v(.34f,.55f,.27f));k=U(k,ell(h,v(0,-.42f,.05f),v(.23f,.34f,.14f)),.1f);k=U(k,cap(hm,v(.26f,-.05f,.2f),v(.10f,-.5f,.15f),.06f,.04f),.05f);k=S(k,ell(h,v(0,-.4f,-.14f),v(.24f,.5f,.15f)),.03f);
 V j=rX(sub(h,v(0,.08f,-.03f)),-.55f);j=add(j,v(0,.08f,-.03f));float l=ell(j,v(0,-.28f,-.12f),v(.25f,.54f,.11f));l=S(l,ell(j,v(0,-.34f,-.02f),v(.19f,.46f,.10f)),.02f);k=U(k,l,.05f);k=U(k,cap(hm,v(.24f,.06f,.0f),v(.22f,.02f,-.24f),.08f,.08f),.06f);r=mn(r,k,l<.02f&&j.z<-.14f?6:1);
 r=mn(r,sph(hm,v(.215f,-.27f,.19f),.062f),2);r=mn(r,ell(h,v(0,.0f,-.08f),v(.2f,.3f,.18f)),4);r=mn(r,ell(h,v(0,-.05f,-.09f),v(.11f,.32f,.09f)),5);r=mn(r,teeth(h,.20f,.40f,-.32f,-.0f,8,.16f,-1,1.5f,.022f),3);r=mn(r,teeth(j,.20f,.45f,-.33f,-.08f,8,.17f,1,1.5f,.022f),3);
 for(int i=0;i<3;i++){V a=v(.22f+.02f*i,.18f+.1f*i,.16f-.1f*i);r=mn(r,cap(hm,a,add(a,v(.30f,.32f,.22f-.14f*i)),.05f,.006f),7);}
 r.d*=.62f;return r;}
#elif WHAT==1 // the pit worm: a round mouth on an armoured neck
static const float B[][4]={{.75f,.7f,-1.45f,.62f},{.75f,.75f,-.95f,.60f},{.55f,.6f,-.35f,.57f},{.2f,.25f,.05f,.54f},{0,-.35f,.22f,.50f}};
__attribute__((constructor)) static void in(){smooth(0,B,5,7);}
D map(V p){D r={9,0};float bd=len(p)-2.2f;if(bd>.3f){r.d=bd;return r;}T t=tube(p,SM[0],SN[0]);float s=t.t*.42f;s=s-floorf(s);V o=sub(p,t.c);float d=t.d-.05f*powf(s,2)+.02f+.012f*(fbm(mul(p,6),3)-.5f);
 V h=rX(sub(p,v(0,-.62f,.38f)),-.38f);float R=sqrtf(h.x*h.x+h.z*h.z),a=atan2f(h.z,h.x);d=S(d,ell(h,v(0,-.05f,0),v(.43f,.75f,.43f)),.04f);d=U(d,sqrtf((R-.47f)*(R-.47f)+(h.y+.02f)*(h.y+.02f))-.085f-.02f*cosf(a*10),.05f);r=mn(r,d,(o.z<-.1f&&fabsf(o.x)<.3f)?6:1);
 for(int q=0;q<4;q++){float y=-.10f+.17f*q,Q=.42f-.055f*q;int n=20-3*q;float w=6.2832f/n,i=roundf(a/w-q*.5f)+q*.5f;for(int k=-1;k<2;k++){float u=(i+k)*w;V c=v(Q*cosf(u),y,Q*sinf(u)),e=v((Q-.17f+.02f*q)*cosf(u),y-.05f,(Q-.17f+.02f*q)*sinf(u));r=mn(r,cap(h,c,e,.036f,.005f),3);}}
 r=mn(r,fmaxf(R-.40f,fabsf(h.y-.62f)-.2f),4);r=mn(r,sph(h,v(0,.42f,0),.17f),5);
 for(int i=0;i<8;i++){float u=.39f+i*.7854f;V c=v(.52f*cosf(u),.10f,.52f*sinf(u));r=mn(r,cap(h,c,add(c,v(.36f*cosf(u),-.30f,.36f*sinf(u))),.07f,.008f),7);r=mn(r,sph(h,v(.56f*cosf(u+.39f),.07f,.56f*sinf(u+.39f)),.045f),2);}
 r.d*=.6f;return r;}
#elif WHAT==2 // kraken
static const float A[6][6][4]={{{.2f,.1f,-.3f,.20f},{.7f,-.2f,-.75f,.18f},{1.15f,-.1f,-.45f,.13f},{1.2f,-.1f,.1f,.10f},{.95f,-.15f,.45f,.06f},{.75f,-.2f,.3f,.02f}},{{-.2f,.1f,-.3f,.20f},{-.7f,-.2f,-.8f,.18f},{-1.2f,-.1f,-.5f,.13f},{-1.15f,-.1f,.15f,.10f},{-.8f,-.2f,.35f,.06f},{-.7f,-.25f,.12f,.02f}},{{.1f,-.1f,-.35f,.20f},{.35f,-.45f,-.8f,.17f},{.75f,-.5f,-1.1f,.12f},{1.15f,-.4f,-1.0f,.08f},{1.25f,-.35f,-.75f,.05f},{1.1f,-.35f,-.65f,.02f}},{{-.1f,-.1f,-.35f,.20f},{-.3f,-.5f,-.8f,.17f},{-.7f,-.55f,-1.15f,.12f},{-1.1f,-.45f,-1.05f,.08f},{-1.25f,-.4f,-.8f,.05f},{-1.1f,-.4f,-.7f,.02f}},{{0,-.1f,-.4f,.19f},{.05f,-.55f,-.85f,.16f},{-.05f,-.7f,-1.15f,.11f},{.15f,-.75f,-1.3f,.07f},{.3f,-.75f,-1.2f,.04f},{.25f,-.75f,-1.1f,.02f}},{{.15f,.2f,-.2f,.18f},{.75f,.35f,-.35f,.15f},{1.0f,.35f,.2f,.11f},{.8f,.3f,.65f,.08f},{1.0f,.3f,.95f,.05f},{1.2f,.3f,.85f,.02f}}};
__attribute__((constructor)) static void in(){for(int i=0;i<6;i++)smooth(i,A[i],6,5);}
D map(V p){D r={9,0};float bd=len(p)-1.9f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float d=ell(rX(p,.25f),v(0,.25f,.55f),v(.50f,.46f,.80f))-.05f*ridge(mul(p,3),3)+.025f;d=U(d,ell(p,v(0,-.05f,-.05f),v(.44f,.40f,.36f)),.15f);d=U(d,cap(m,v(.40f,-.16f,.08f),v(.12f,-.42f,.02f),.09f,.05f),.06f);d+=.03f*(fbm(mul(p,4),4)-.5f);r=mn(r,d,sinf(p.z*9+4*noise(mul(p,3)))>.5f?8:1);
 {V e=rY(sub(m,v(.26f,-.36f,-.05f)),.5f);r=mn(r,ell(e,v(0,0,0),v(.13f,.09f,.062f)),2);r=mn(r,ell(e,v(0,-.085f,0),v(.018f,.03f,.06f)),4);V w=sub(m,v(0,0,0));r=mn(r,cap(w,v(.46f,-.26f,.12f),v(.06f,-.50f,-.05f),.085f,.07f),1);for(int i=0;i<4;i++)r=mn(r,cap(w,v(.42f-.1f*i,-.30f-.05f*i,.16f-.04f*i),v(.52f-.1f*i,-.42f-.05f*i,.36f-.04f*i),.05f,.005f),3);}{V f=rY(sub(m,v(.34f,.42f,.95f)),.75f);float q=fmaxf(fabsf(f.y)-.022f-.006f*sinf(f.x*40),fmaxf(fabsf(f.z)*1.1f+fabsf(f.x)*.52f-.24f,-.3f));r=mn(r,q*.7f,7);}
 for(int i=0;i<6;i++){T t=tube(p,SM[i],SN[i]);V o=sub(p,t.c);int k=o.y<-.25f*0-.02f&&o.z<.3f&&fabsf(o.y)>fabsf(o.x)*.6f?6:1;float R=len(o);float e=t.d;if(k==6){float s=t.t*1.2f;s=s-floorf(s)-.5f;e-=.03f*expf(-s*s*30)*cl(R*6,0,1);}else e-=.006f*sinf(t.t*8);r=mn(r,e,k);}
 {V b=sub(p,v(0,-.48f,-.36f));float k=ell(b,v(0,0,.06f),v(.12f,.2f,.12f));k=U(k,cap(b,v(0,-.12f,.08f),v(0,-.22f,-.1f),.06f,.01f),.03f);r=mn(r,k,3);}
 r.d*=.6f;return r;}
#else // ice tusk: a heavy head with four tusks and a mane of ice
D map(V p){D r={9,0};float bd=len(p)-1.9f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float n=fbm(mul(p,5),4)-.5f;float d=ell(p,v(0,.55f,-.35f),v(1.0f,.8f,.95f));d=U(d,ell(p,v(0,-.05f,.35f),v(.56f,.55f,.50f)),.18f);d=U(d,ell(m,v(.22f,-.52f,.12f),v(.27f,.26f,.22f)),.08f);d=U(d,cap(m,v(.42f,-.32f,.58f),v(.10f,-.52f,.45f),.10f,.06f),.06f);d-=.03f*ridge(mul(p,2.6f),3)-.015f;d+=.02f*n;r=mn(r,d,m.y<-.45f&&p.z<.30f&&p.z>-.1f?6:1);
 {V j=rX(sub(p,v(0,-.15f,-.1f)),-.35f);float l=ell(j,v(0,-.36f,-.32f),v(.36f,.46f,.17f));l=S(l,ell(j,v(0,-.44f,-.2f),v(.27f,.38f,.14f)),.03f);r=mn(r,l,1);r=mn(r,teeth(j,.30f,.40f,-.36f,-.25f,7,.17f,1,1.4f,.035f),3);}r=mn(r,ell(p,v(0,-.42f,-.16f),v(.33f,.3f,.24f)),4);r=mn(r,ell(p,v(0,-.44f,-.2f),v(.2f,.33f,.1f)),5);r=mn(r,teeth(p,.28f,.38f,-.36f,-.02f,7,.16f,-1,1.4f,.032f),3);{float b=cap(m,v(.52f,-.30f,.64f),v(.06f,-.66f,.44f),.13f,.10f)-.03f*ridge(mul(p,5),2);r=mn(r,b,1);}
 r=mn(r,sph(m,v(.27f,-.56f,.40f),.062f),2);r=mn(r,ell(p,v(0,-.76f,.28f),v(.13f,.08f,.07f)),8);
 for(int i=0;i<2;i++){V a=v(.17f+.2f*i,-.66f+.12f*i,-.02f),b=add(a,v(.10f+.16f*i,-.18f,-.55f+.1f*i)),c=add(b,v(.02f+.1f*i,-.34f,-.34f+.32f*i));float t=U(cap(m,a,b,.095f-.01f*i,.075f),cap(m,b,c,.075f,.008f),.03f);r=mn(r,t,3);}
 for(int i=0;i<9;i++){float a=-.25f+.26f*i;V o=v(.50f*sinf(a*1.0f+.1f)+.1f,.12f,.35f+.52f*cosf(a)),e=add(o,v(.42f*sinf(a+.1f),.12f+.1f*(i%2),.46f*cosf(a)+.04f));r=mn(r,cap(m,o,e,.11f,.01f),7);V e2=add(o,v(.5f*sinf(a+.2f),.45f,.4f*cosf(a)));r=mn(r,cap(m,add(o,v(0,.15f,0)),e2,.12f,.01f),7);}
 
 r.d*=.6f;return r;}
#endif
