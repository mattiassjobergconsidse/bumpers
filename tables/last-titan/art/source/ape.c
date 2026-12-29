#include "core.h"
// 1 bare skin 2 light 3 teeth and claws 4 dark 5 metal 6 fur 7 second fur, belly 8 wood and leather 9 glass 10 mouth, red 11 stone 12 gold
#ifndef WHAT
#define WHAT 0
#endif
#ifndef VIEW
#define VIEW .3f,-.05f,0
#endif
#ifndef SHOT
#define SHOT .6f,0,0
#endif
#ifndef SIZE
#define SIZE 1100
#endif
#ifndef KEYL
#define KEYL -.45f,-.75f,.65f
#endif
static const float vw[3]={VIEW},st[3]={SHOT};int WW=SIZE,HH=SIZE;float ZOOM=.5f,YAW,PITCH,ROLL,CX,CY;V KEY={KEYL},FILL={-.95f,-.1f,.25f},RIM={.9f,.4f,-.1f};
__attribute__((constructor)) static void setv(){YAW=vw[0];PITCH=vw[1];ROLL=vw[2];ZOOM=st[0];CX=st[1];CY=st[2];}
static float cells(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=9,b=9;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){V c=v(X+i+.15f+.7f*hs(X+i,Y+j,Z+k),Y+j+.15f+.7f*hs(X+i+31,Y+j,Z+k),Z+k+.15f+.7f*hs(X+i,Y+j+57,Z+k));float d=len(sub(p,c));if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
static float mail(V p){return .006f*sinf(p.x*95)*sinf(p.z*95+1.57f*(fmodf(floorf(p.x*30),2)));}
static float brick(float u,float z,float w,float h){float r=floorf(z/h);u+=.5f*w*fmodf(fabsf(r),2);float a=fabsf(u/w-floorf(u/w)-.5f)*w,b=fabsf(z/h-r-.5f)*h;float g=fminf(w*.5f-a,h*.5f-b);float n=hs((int)floorf(u/w),(int)r,3);return .010f*cl(1-g/.012f,0,1)-.006f*n;}
static float hide(V p,float s){return .006f*cl(cells(mul(p,s))*2.2f,0,.7f)+.008f*(fbm(mul(p,s*.5f),3)-.45f);}
static float finger(V p,V a,V b,V c,float r){return U(cap(p,a,b,r,r*.8f),cap(p,b,c,r*.8f,r*.55f),r*.4f);}
// a hand at o reaching along d with u upwards: three long fingers and a thumb, each with a claw
static D hand(D r,V p,V o,V d,V u,float k){d=nrm(d);V s=nrm(cross(d,u));u=cross(s,d);float h=ell(p,add(o,mul(d,.06f*k)),v(.085f*k,.085f*k,.085f*k));D c={9,0};
#define W(a,b,e) add(o,add(add(mul(d,(a)*k),mul(s,(b)*k)),mul(u,(e)*k)))
 for(int i=0;i<4;i++){float w=(i-1)*.085f,L=i==1?1.f:.88f;V A=W(.10f,w,.02f),B=W(.27f*L,w*1.9f,.10f),C=W(.42f*L,w*2.3f,.02f),E=W(.56f*L,w*2.4f,-.10f);if(i==3){A=W(.02f,-.06f,-.04f);B=W(.12f,-.20f,-.10f);C=W(.24f,-.23f,-.16f);E=W(.34f,-.20f,-.24f);}h=U(h,finger(p,A,B,C,.040f*k),.025f*k);h=U(h,sph(p,B,.043f*k),.015f*k);c=mn(c,cap(p,C,E,.026f*k,.003f),3);}
 r=mn(r,h-hide(p,22)*.6f,1);return mn(r,c.d,3);}
static float teeth(V h,float rx,float ry,float y0,float z,int n,float L,float up,float w,float R){float t=atan2f(h.x/rx,-(h.y-y0)/ry),r=9,s=w/n;for(int k=-1;k<=1;k++){float i=roundf(t/s)+k;if(fabsf(i)>n)continue;float u=i*s;V o=v(rx*sinf(u),y0-ry*cosf(u),z);float H=L*(.55f+.65f*hs((int)i+20,(int)(up*3)+5,1));r=fminf(r,cap(h,o,add(o,v(-.03f*sinf(u),.02f,H*up)),R,.004f));}return r;}
// a skull at the origin, face along -y
static D skull(D r,V p){V m=sx(p);float n=fbm(mul(p,6),3)-.45f;float d=ell(p,v(0,.12f,.22f),v(.50f,.62f,.52f));d=U(d,ell(p,v(0,-.28f,-.12f),v(.33f,.30f,.30f)),.12f);d=U(d,cap(m,v(.30f,-.30f,-.02f),v(.46f,.02f,-.04f),.075f,.06f),.05f);d=U(d,cap(m,v(.05f,-.50f,.17f),v(.34f,-.40f,.20f),.07f,.06f),.06f);d=S(d,ell(m,v(.18f,-.50f,.02f),v(.135f,.20f,.125f)),.04f);d=S(d,ell(p,v(0,-.60f,-.17f),v(.065f,.14f,.10f)),.03f);d=S(d,cap(m,v(.40f,-.05f,.12f),v(.42f,.1f,.0f),.08f,.05f),.06f);d+=.02f*n;d-=.02f*0;r=mn(r,d,3);{V j=rX(sub(p,v(0,.0f,-.18f)),-.16f);j=add(j,v(0,0,-.18f));float l=ell(j,v(0,-.28f,-.54f),v(.27f,.28f,.13f));l=U(l,cap(sx(j),v(.24f,-.20f,-.50f),v(.36f,.05f,-.16f),.07f,.05f),.06f);l=S(l,ell(j,v(0,-.18f,-.50f),v(.18f,.26f,.2f)),.03f);r=mn(r,l+.02f*n,3);r=mn(r,teeth(j,.21f,.26f,-.28f,-.47f,5,.10f,1,1.0f,.030f)-.006f,3);}r=mn(r,teeth(p,.21f,.26f,-.29f,-.30f,5,.10f,-1,1.0f,.032f)-.008f,3);r=mn(r,ell(p,v(0,-.1f,-.05f),v(.28f,.32f,.25f)),4);
 return r;}
static float fur(V p,float s,float a){return a*(ridge(v(p.x*s,p.y*s,p.z*s*.35f),3)-.55f);}
static D sk(D r,V p,V c,float z,float yaw,float roll){V h=mul(rY(rZ(sub(p,c),yaw),roll),1/z);D q={9,0};q=skull(q,h);return mn(r,q.d*z,q.m);}
typedef struct{float d,t;V c,z;}T;static float SM[4][72][4];static int SN[4];
static float spl(float a,float b,float c,float d,float t){return .5f*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);}
static void smooth(int k,const float(*B)[4],int n,int m){int c=0;for(int i=0;i<n-1;i++)for(int j=0;j<m;j++){float t=j/(float)m;for(int a=0;a<4;a++)SM[k][c][a]=spl(B[i?i-1:0][a],B[i][a],B[i+1][a],B[i+2<n?i+2:n-1][a],t);c++;}for(int a=0;a<4;a++)SM[k][c][a]=B[n-1][a];SN[k]=c+1;}
static T tube(V p,int k){T r={9,0};for(int i=0;i<SN[k]-1;i++){float*q=SM[k][i],*s=SM[k][i+1];V a=v(q[0],q[1],q[2]),b=v(s[0],s[1],s[2]);V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);V c=add(a,mul(ba,h));float d=len(sub(p,c))-(q[3]+(s[3]-q[3])*h);if(i==0||d<r.d){r.t=i+h;r.c=c;r.z=nrm(ba);}r.d=i?U(r.d,d,.04f):d;}return r;}
static float digit(V p,V a,V b,V c,V e,float r){float d=U(cap(p,a,b,r*1.05f,r),cap(p,b,c,r,r*.94f),r*.4f);d=U(d,cap(p,c,e,r*.94f,r*.72f),r*.4f);d=U(d,sph(p,b,r*1.12f),r*.3f);return U(d,sph(p,c,r*1.06f),r*.3f);}
// a heavy hand at o. d: where the fingers point, u: back of the hand, curl 0..1
static D paw(D r,V p,V o,V d,V u,float k,float curl,float side){d=nrm(d);V s=nrm(cross(d,u));u=cross(s,d);V q=sub(p,o);q=mul(v(dot(q,s),dot(q,d),dot(q,u)),1/k);if(len(q)>1.5f){r=mn(r,(len(q)-1.2f)*k,1);return r;}
 float h=boxd(q,v(0,.16f,0),v(.27f,.24f,.13f),.12f);float n=99;for(int i=0;i<4;i++){float x=-.21f+.14f*i,L=(i==1||i==2)?1.f:.88f,t=.05f*(i-1.5f);float a=curl*1.35f;V A=v(x,.36f,.02f),B=v(x+t,.36f+.27f*L*cosf(a),.04f-.27f*L*sinf(a)),C=v(x+t*1.6f,B.y+.22f*L*cosf(a*2.f),B.z-.22f*L*sinf(a*2.f)),E=v(x+t*1.9f,C.y+.17f*L*cosf(a*2.8f),C.z-.17f*L*sinf(a*2.8f));h=U(h,digit(q,A,B,C,E,.078f),.03f);V T=add(E,mul(nrm(sub(E,C)),.03f));T.z+=.025f;n=fminf(n,ell(q,T,v(.045f,.05f,.03f)));}
 {V A=v(-.22f*side,.06f,-.04f),B=v(-.40f*side,.22f,-.10f-.06f*curl),C=v((-.42f+.16f*curl)*side,.42f,-.16f-.08f*curl),E=v((-.40f+.30f*curl)*side,.54f,-.20f-.08f*curl);h=U(h,digit(q,A,B,C,E,.088f),.05f);n=fminf(n,ell(q,E,v(.05f,.06f,.04f)));}
 h-=.012f*(fbm(mul(q,9),3)-.45f)+.010f*cl(1-fabsf(sinf(q.y*26))*6,0,1);r=mn(r,h*k,1);return mn(r,n*k,4);}
static float coat(V p,float s,float a){float w=noise(mul(p,2.3f));return a*(ridge(v(p.x*s+w*2,p.y*s,p.z*s*.30f+w),4)-.62f);}
#if WHAT==0 // the titan: old, scarred, with gold on his arms
#ifndef POSE
#define POSE 0
#endif
D map(V p){D r={9,0};float bd=len(v(p.x*.72f,p.y,p.z))-1.35f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);
 V H=v(0,-.34f,.42f);V h=mul(sub(p,H),1/.50f),k=sx(h);
 float d=ell(h,v(0,.18f,.26f),v(.40f,.50f,.50f));d=U(d,ell(h,v(0,.22f,.62f),v(.20f,.36f,.26f)),.18f);d=U(d,ell(k,v(.30f,.12f,-.14f),v(.24f,.34f,.38f)),.12f);d=U(d,ell(h,v(0,-.34f,-.08f),v(.30f,.27f,.22f)),.10f);d=U(d,cap(k,v(.0f,-.34f,.30f),v(.30f,-.18f,.27f),.105f,.095f),.06f);
 d=S(d,ell(k,v(.165f,-.36f,.16f),v(.105f,.09f,.065f)),.03f);d=U(d,ell(k,v(.075f,-.55f,.06f),v(.105f,.085f,.080f)),.04f);d=S(d,ell(k,v(.075f,-.62f,.045f),v(.045f,.06f,.040f)),.015f);for(int i=0;i<3;i++)d=S(d,cap(k,v(.10f,-.50f+.05f*i,.17f+.035f*i),v(.03f,-.56f+.06f*i,.13f+.04f*i),.010f,.008f),.02f);
 d=S(d,ell(h,v(0,-.50f,-.30f),v(.235f,.34f,.20f)),.04f);{V j=rX(sub(h,v(0,.05f,-.22f)),-.42f);j=add(j,v(0,.05f,-.22f));float l=ell(j,v(0,-.26f,-.30f),v(.27f,.34f,.16f));l=S(l,ell(j,v(0,-.36f,-.19f),v(.19f,.28f,.11f)),.03f);d=U(d,l,.05f);
  float bare=fminf(ell(h,v(0,-.44f,.12f),v(.36f,.34f,.30f)),ell(j,v(0,-.40f,-.30f),v(.24f,.30f,.20f)));float t=cl(-bare*9,0,1);float f=coat(h,6,.20f)*(1-t);float wr=.012f*sinf(h.z*42+6*noise(mul(h,5)))*t+.02f*(fbm(mul(h,8),3)-.45f)*t;r=mn(r,(d-f-wr)*.40f,t>.35f?1:6);
  r=mn(r,ell(j,v(0,-.30f,-.215f),v(.13f,.27f,.055f))*.5f,10);r=mn(r,teeth(j,.185f,.27f,-.33f,-.235f,7,.085f,1,1.35f,.030f)*.45f,3);for(int s=-1;s<2;s+=2)r=mn(r,cap(j,v(.135f*s,-.52f,-.25f),v(.145f*s,-.56f,-.02f),.040f,.008f)*.45f,3);}
 r=mn(r,teeth(h,.195f,.28f,-.36f,-.145f,7,.08f,-1,1.35f,.030f)*.45f,3);for(int s=-1;s<2;s+=2)r=mn(r,cap(h,v(.125f*s,-.60f,-.13f),v(.130f*s,-.63f,-.36f),.042f,.007f)*.45f,3);r=mn(r,ell(h,v(0,-.28f,-.26f),v(.22f,.26f,.20f))*.45f,4);
 r=mn(r,sph(h,v(.155f,-.335f,.165f),.066f)*.45f,2);r=mn(r,sph(h,v(.150f,-.398f,.163f),.020f)*.45f,4);r=mn(r,sph(h,v(-.155f,-.335f,.165f),.066f)*.45f,5);r=mn(r,cap(h,v(-.06f,-.44f,.40f),v(-.27f,-.36f,-.02f),.016f,.008f)*.45f,10);
 float t=ell(p,v(0,.16f,-.52f),v(.58f,.44f,.62f));t=U(t,ell(m,v(.44f,.12f,-.08f),v(.40f,.36f,.32f)),.16f);t=U(t,ell(p,v(0,.22f,.20f),v(.44f,.36f,.30f)),.12f);float pec=ell(m,v(.23f,-.16f,-.28f),v(.25f,.17f,.21f));t=U(t,pec,.06f);t=U(t,ell(p,v(0,-.12f,-.72f),v(.36f,.24f,.32f)),.08f);t=S(t,cap(p,v(0,-.34f,-.12f),v(0,-.36f,-.95f),.012f,.012f),.04f);
 float bare=ell(p,v(0,-.34f,-.50f),v(.40f,.26f,.50f));float b=cl(-bare*8,0,1);r=mn(r,(t-coat(p,4.2f,.17f)*(1-b)-.014f*(fbm(mul(p,9),3)-.45f)*b)*.45f,b>.3f?7:6);
 for(int s=-1;s<2;s+=2){V A=v(.66f*s,.10f,.02f),B,C;
#if POSE==0
  if(s<0){B=v(-1.02f,-.12f,.18f);C=v(-.96f,-.30f,.72f);}else{B=v(1.04f,-.22f,-.32f);C=v(.86f,-.80f,-.18f);}
#else
  if(s<0){B=v(-1.00f,-.10f,-.38f);C=v(-.74f,-.62f,-.34f);}else{B=v(.98f,-.10f,-.38f);C=v(.70f,-.66f,-.40f);}
#endif
  float a=U(cap(p,A,B,.27f,.215f),cap(p,B,C,.225f,.155f),.10f);a-=coat(rY(p,.4f*s),5,.17f);r=mn(r,a*.42f,6);V w=nrm(sub(C,B));V g=add(B,mul(sub(C,B),.62f));V q=sub(p,g);float ax=dot(q,w);float R=len(sub(q,mul(w,ax)));r=mn(r,(fmaxf(fabsf(R-.215f)-.018f,fabsf(ax)-.085f)-.008f*cl(sinf(atan2f(q.x,q.z)*9),0,1))*.6f,12);
#if POSE==0
  if(s<0)r=paw(r,p,add(C,mul(w,.04f)),w,v(-.2f,.9f,.1f),.42f,.85f,-1);else r=paw(r,p,add(C,mul(w,.04f)),add(w,v(-.1f,0,.45f)),v(0,.55f,.85f),.52f,.22f,1);
#else
  r=paw(r,p,add(C,mul(w,.04f)),w,v(0,.4f,.9f),.42f,.8f,s);
#endif
 }
 return r;}
#elif WHAT==1 // a biplane
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(1.35f,1.0f,.5f),0);if(bd>.3f){r.d=bd-.1f;return r;}V m=sx(p);float bw=.155f-.10f*cl((p.y+.1f)/.95f,0,1);float b=fmaxf(len(v(p.x,0,p.z*.92f))-bw,fabsf(p.y-.10f)-.80f)-.02f;r=mn(r,b*.8f,fabsf(p.y-.42f)<.05f?10:p.y<-.42f?5:8);r=mn(r,fmaxf(len(v(p.x,0,p.z))-.185f,fabsf(p.y+.66f)-.09f)-.02f,12);for(int i=0;i<7;i++){float a=i*.8976f;r=mn(r,cap(p,v(.10f*sinf(a),-.70f,.10f*cosf(a)),v(.19f*sinf(a),-.70f,.19f*cosf(a)),.036f,.036f),4);}
 for(int i=0;i<2;i++){float z=i?.27f:-.12f,W=i?1.22f:1.05f,y=i?-.36f:-.26f;V q=sub(p,v(0,y,z+.03f*fabsf(p.x)));float w=boxd(q,v(0,0,0),v(W,.17f,.018f),.017f);w=fmaxf(w,len(v(cl(fabsf(q.x)-W+.17f,0,9),q.y,0))-.17f);w-=.006f*cl(cosf(q.x*42),0,1)*0;float R=len(v(fabsf(q.x)-.86f,q.y,0));r=mn(r,w,R<.045f?12:R<.12f?10:fabsf(fabsf(q.x)-W+.20f)<0?10:8);}
 for(int i=0;i<2;i++){float x=.52f+.42f*i;r=mn(r,cap(m,v(x,-.20f,-.10f),v(x,-.28f,.30f),.014f,.014f),4);r=mn(r,cap(m,v(x,-.36f,-.10f),v(x,-.46f,.30f),.014f,.014f),4);}r=mn(r,cap(m,v(.14f,-.30f,.10f),v(.20f,-.38f,.28f),.016f,.016f),4);r=mn(r,cap(m,v(.52f,-.28f,-.09f),v(.94f,-.36f,.30f),.005f,.005f),4);r=mn(r,cap(m,v(.52f,-.36f,.29f),v(.94f,-.28f,-.08f),.005f,.005f),4);
 r=mn(r,boxd(p,v(0,.84f,.02f),v(.40f,.12f,.012f),.012f),10);r=mn(r,boxd(p,v(0,.86f,.15f),v(.012f,.13f,.16f),.012f),12);r=mn(r,sph(p,v(0,-.02f,.17f),.085f),8);r=mn(r,ell(p,v(0,-.09f,.185f),v(.07f,.03f,.028f)),9);r=mn(r,cap(m,v(.07f,-.45f,.17f),v(.07f,-.20f,.17f),.018f,.018f),4);
 r=mn(r,fmaxf(len(v(p.x,0,p.z))-.46f,fabsf(p.y+.80f)-.004f)+.06f*(fabsf(sinf(atan2f(p.x,p.z)+.5f))>.16f),12);r=mn(r,sph(p,v(0,-.80f,0),.045f),5);r=mn(r,cap(m,v(.10f,-.40f,-.14f),v(.26f,-.44f,-.36f),.014f,.014f),4);V q=sub(m,v(.26f,-.44f,-.36f));r=mn(r,fmaxf(len(v(0,q.y,q.z))-.10f,fabsf(q.x)-.03f)-.012f,4);r.d*=.8f;return r;}
#elif WHAT==2 // the serpent
static const float N[][4]={{0,-.62f,.72f,.17f},{.02f,-.38f,.80f,.19f},{.10f,-.02f,.66f,.20f},{.20f,.22f,.30f,.225f},{.10f,.18f,-.12f,.25f},{-.32f,-.05f,-.42f,.27f},{-.55f,.10f,-.72f,.28f},{-.20f,.42f,-.92f,.28f},{.42f,.36f,-.92f,.27f},{.74f,-.02f,-.86f,.23f},{.50f,-.42f,-.88f,.17f},{.02f,-.52f,-.96f,.10f},{-.40f,-.50f,-.98f,.03f}};__attribute__((constructor)) static void in(){smooth(0,N,13,6);}
D map(V p){D r={9,0};float bd=len(sub(p,v(.05f,.0f,-.05f)))-1.6f;if(bd>.3f){r.d=bd;return r;}T t=tube(p,0);V o=sub(p,t.c);float belly=o.y*-.75f-o.z*.35f;float sc=.012f*cl(cells(mul(p,13))*2.4f,0,.7f);float d=t.d-(belly>.10f?.014f*sinf(t.t*9):sc);r=mn(r,d*.8f,belly>.10f?7:sinf(t.t*1.7f)>.45f?10:1);
 V h=mul(sub(p,v(0,-.72f,.74f)),1/.52f),k=sx(h);float u=ell(h,v(0,.10f,.12f),v(.34f,.42f,.22f));u=U(u,ell(h,v(0,-.36f,.10f),v(.25f,.36f,.14f)),.12f);u=U(u,cap(k,v(.26f,.0f,.26f),v(.13f,-.42f,.20f),.07f,.045f),.04f);u=S(u,ell(h,v(0,-.34f,-.06f),v(.22f,.40f,.12f)),.03f);u=S(u,ell(k,v(.08f,-.66f,.17f),v(.03f,.04f,.025f)),.01f);r=mn(r,(u-.010f*cl(cells(mul(h,9))*2.4f,0,.7f))*.42f,1);
 V j=rX(sub(h,v(0,.10f,-.04f)),-.55f);j=add(j,v(0,.10f,-.04f));float l=ell(j,v(0,-.26f,-.10f),v(.25f,.46f,.10f));l=S(l,ell(j,v(0,-.34f,-.01f),v(.18f,.36f,.08f)),.03f);r=mn(r,l*.42f,7);r=mn(r,ell(h,v(0,-.12f,-.05f),v(.20f,.26f,.16f))*.42f,4);r=mn(r,teeth(h,.20f,.36f,-.34f,.02f,8,.10f,-1,1.5f,.020f)*.42f,3);r=mn(r,teeth(j,.18f,.36f,-.32f,-.06f,7,.08f,1,1.5f,.018f)*.42f,3);for(int s=-1;s<2;s+=2)r=mn(r,U(cap(h,v(.12f*s,-.58f,.04f),v(.13f*s,-.64f,-.14f),.036f,.026f),cap(h,v(.13f*s,-.64f,-.14f),v(.12f*s,-.58f,-.32f),.026f,.004f),.02f)*.42f,3);
 {V a=v(0,-.30f,-.14f),b=v(0,-.86f,-.22f);r=mn(r,cap(h,a,b,.030f,.020f)*.42f,10);for(int s=-1;s<2;s+=2)r=mn(r,cap(h,b,v(.10f*s,-1.04f,-.16f),.016f,.004f)*.42f,10);}
 r=mn(r,sph(k,v(.225f,-.20f,.19f),.072f)*.42f,2);r=mn(r,ell(k,v(.255f,-.262f,.19f),v(.012f,.02f,.050f))*.42f,4);
 for(int i=0;i<7;i++){float a=(i-3)*.42f;V A=v(.18f*sinf(a),.22f,.16f+.10f*cosf(a)),B=v(.70f*sinf(a),.52f,.22f+.62f*cosf(a));r=mn(r,cap(h,A,B,.05f,.010f)*.42f,12);}
 {float R=len(v(h.x,0,h.z-.18f)),a=atan2f(h.x,h.z-.18f);float s=fmaxf(R-.56f-.05f*cosf(a*15),fabsf(h.y-.30f-.42f*R)-.012f);s=fmaxf(s,-h.z+.0f-.1f);r=mn(r,s*.35f,10);}
 r.d*=.8f;return r;}
#elif WHAT==3 // the spider in the pit
D map(V p){D r={9,0};float bd=boxd(p,v(0,.1f,.1f),v(1.5f,1.35f,.7f),0);if(bd>.3f){r.d=bd-.1f;return r;}V m=sx(p);float f=.05f*(ridge(mul(p,11),3)-.6f);float d=ell(p,v(0,.52f,.22f),v(.42f,.50f,.36f));r=mn(r,(d-f)*.6f,p.z>.40f&&fabsf(p.x)<.10f+.10f*cl(sinf(p.y*14),0,1)?10:6);r=mn(r,(U(ell(p,v(0,-.10f,.12f),v(.28f,.30f,.18f)),cap(p,v(0,.0f,.12f),v(0,.3f,.18f),.10f,.12f),.06f)-f*.5f)*.6f,6);
 for(int s=-1;s<2;s+=2){r=mn(r,cap(p,v(.10f*s,-.34f,.06f),v(.14f*s,-.46f,-.06f),.075f,.06f)-f*.3f,6);r=mn(r,U(cap(p,v(.14f*s,-.46f,-.06f),v(.10f*s,-.56f,-.18f),.045f,.03f),cap(p,v(.10f*s,-.56f,-.18f),v(.04f*s,-.52f,-.30f),.03f,.004f),.02f),4);r=mn(r,U(cap(p,v(.22f*s,-.30f,.05f),v(.36f*s,-.62f,.12f),.04f,.034f),cap(p,v(.36f*s,-.62f,.12f),v(.26f*s,-.80f,-.08f),.034f,.02f),.02f)-f*.3f,6);}
 for(int i=0;i<2;i++){r=mn(r,sph(m,v(.065f+.0f*i,-.385f+.05f*i,.17f+.09f*i),.050f-.008f*i),2);r=mn(r,sph(m,v(.165f,-.33f+.04f*i,.16f+.08f*i),.036f-.004f*i),2);}
 for(int i=0;i<4;i++){float a=1.05f-.62f*i;V A=v(.20f,-.12f+.07f*i,.12f),B=v(.20f+.52f*cosf(a*.9f),-.12f-.55f*sinf(a),.58f-.03f*i),C=v(.30f+.98f*cosf(a*.8f),-.10f-1.05f*sinf(a),.14f),E=v(.32f+1.10f*cosf(a*.8f),-.10f-1.20f*sinf(a),-.42f);float l=cap(m,A,B,.062f,.050f);l=U(l,cap(m,B,C,.050f,.036f),.03f);l=U(l,cap(m,C,E,.034f,.008f),.02f);V ax=nrm(sub(C,B));float q=dot(sub(m,B),ax);r=mn(r,(l-f*.5f)*.65f,sinf(q*17)>.55f&&q>0?12:6);}
 r.d*=.8f;return r;}
#elif WHAT==4 // the idol: his face in stone
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(.9f,.7f,1.25f),0);if(bd>.3f){r.d=bd-.1f;return r;}V m=sx(p);float n=.02f*(fbm(mul(p,7),4)-.45f);float d=boxd(p,v(0,.10f,.0f),v(.62f,.42f,.92f),.12f);d=U(d,boxd(m,v(.30f,-.32f,.38f),v(.32f,.14f,.10f),.05f),.04f);d=S(d,boxd(rY(sub(m,v(.28f,-.40f,.16f)),.18f),v(0,0,0),v(.17f,.14f,.10f),.03f),.02f);d=U(d,boxd(p,v(0,-.40f,.02f),v(.13f,.10f,.26f),.05f),.03f);d=U(d,boxd(m,v(.13f,-.44f,-.16f),v(.12f,.10f,.07f),.04f),.03f);d=U(d,boxd(p,v(0,-.36f,-.52f),v(.46f,.14f,.30f),.08f),.04f);d=S(d,boxd(p,v(0,-.50f,-.52f),v(.36f,.18f,.17f),.05f),.02f);for(int i=0;i<3;i++)d=S(d,torus(sub(m,v(.28f,-.44f,.16f)),v(0,0,0),.26f+.07f*i,.012f),.015f);d=U(d,boxd(p,v(0,.08f,1.0f),v(.74f,.46f,.09f),.03f),.02f);for(int i=0;i<4;i++)d=U(d,boxd(p,v(0,.08f,1.12f+.05f*i),v(.52f-.13f*i,.34f-.06f*i,.05f),.02f),.01f);d=U(d,ell(m,v(.66f,.0f,.10f),v(.12f,.18f,.26f)),.04f);r=mn(r,d-n,11);r=mn(r,boxd(rY(sub(m,v(.28f,-.34f,.16f)),.18f),v(0,0,0),v(.13f,.07f,.065f),.03f),2);r=mn(r,boxd(p,v(0,-.34f,-.52f),v(.36f,.05f,.17f),.02f),4);for(int i=-3;i<4;i++)if(abs(i)!=0||1){float L=abs(i)==2?.16f:.08f;r=mn(r,boxd(p,v(.095f*i,-.44f,-.36f-L*.5f),v(.038f,.04f,L*.6f),.015f),3);r=mn(r,boxd(p,v(.095f*i,-.44f,-.69f+.04f),v(.038f,.04f,.05f),.015f),3);}for(int i=-2;i<3;i++)r=mn(r,boxd(p,v(.26f*i,-.39f,1.0f),v(.07f,.02f,.05f),.01f),12);r=mn(r,sph(p,v(0,-.43f,.66f),.075f),10);r=mn(r,fmaxf(fabsf(len(v(p.x,0,p.z-.66f))-.12f)-.02f,fabsf(p.y+.40f)-.04f),12);r.d*=.8f;return r;}
#else // the film camera
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,-.2f),v(.8f,.9f,1.2f),0);if(bd>.3f){r.d=bd-.1f;return r;}float b=boxd(p,v(0,.05f,.10f),v(.16f,.34f,.24f),.03f);r=mn(r,b,8);r=mn(r,fmaxf(fabsf(fabsf(p.y-.05f)-.30f)-.02f,b-.012f),12);for(int i=0;i<2;i++){V q=sub(p,v(0,-.16f+.42f*i,.58f-.03f*i));float R=len(v(0,q.y,q.z));r=mn(r,fmaxf(R-.235f,fabsf(q.x)-.07f)-.012f,4);r=mn(r,sqrtf(powf(R-.225f,2)+powf(fabsf(q.x)-.08f,2))-.016f,12);r=mn(r,fmaxf(R-.055f,fabsf(q.x)-.10f),5);float a=atan2f(q.y,q.z);r=mn(r,fmaxf(fmaxf(fabsf(R-.13f)-.045f,fabsf(q.x)-.085f),-(fabsf(sinf(a*2.5f))-.55f)*.1f),5);}
 float R=len(v(p.x,0,p.z-.16f));r=mn(r,fmaxf(R-.085f,fabsf(p.y+.38f)-.12f)-.01f,5);r=mn(r,fmaxf(R-.075f,fabsf(p.y+.505f)-.01f),9);{V q=sub(p,v(0,-.56f,.16f));float s=.13f+.55f*(-q.y+.0f);r=mn(r,(fmaxf(fabsf(fmaxf(fabsf(q.x)*.8f,fabsf(q.z))-s*.8f)-.012f,fabsf(q.y+.06f)-.07f))*.7f,4);}r=mn(r,cap(p,v(.18f,.12f,.08f),v(.30f,.12f,.08f),.02f,.02f),5);r=mn(r,cap(p,v(.30f,.12f,.08f),v(.30f,.0f,-.04f),.016f,.016f),5);r=mn(r,sph(p,v(.33f,-.01f,-.05f),.036f),10);r=mn(r,boxd(p,v(0,.05f,-.18f),v(.15f,.18f,.035f),.01f),12);for(int i=0;i<3;i++){float a=2.094f*i+.4f;r=mn(r,cap(p,v(.06f*sinf(a),.05f+.06f*cosf(a),-.20f),v(.50f*sinf(a),.05f+.50f*cosf(a),-1.25f),.036f,.026f),8);r=mn(r,cap(p,v(.32f*sinf(a),.05f+.32f*cosf(a),-.80f),v(.36f*sinf(a),.05f+.36f*cosf(a),-.90f),.044f,.044f),12);}r.d*=.8f;return r;}
#endif
