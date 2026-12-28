#include "core.h"
// 1 hide 2 eyes and lamps 3 teeth and horn 4 dark 5 metal 6 mouth 7 pale belly 8 rubber and wood 9 glass 10 paint 11 second paint 12 stripes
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
static float teeth(V h,float rx,float ry,float y0,float z,int n,float L,float up,float w,float R){float t=atan2f(h.x/rx,-(h.y-y0)/ry),r=9,s=w/n;for(int k=-1;k<=1;k++){float i=roundf(t/s)+k;if(fabsf(i)>n)continue;float u=i*s;V o=v(rx*sinf(u),y0-ry*cosf(u),z);float H=L*(.55f+.65f*hs((int)i+20,(int)(up*3)+5,1));r=fminf(r,cap(h,o,add(o,v(-.03f*sinf(u),.02f,H*up)),R,.004f));}return r;}
typedef struct{float d,t;V c,z;}T;static float SM[4][72][4];static int SN[4];
static float spl(float a,float b,float c,float d,float t){return .5f*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);}
static void smooth(int k,const float(*B)[4],int n,int m){int c=0;for(int i=0;i<n-1;i++)for(int j=0;j<m;j++){float t=j/(float)m;for(int a=0;a<4;a++)SM[k][c][a]=spl(B[i?i-1:0][a],B[i][a],B[i+1][a],B[i+2<n?i+2:n-1][a],t);c++;}for(int a=0;a<4;a++)SM[k][c][a]=B[n-1][a];SN[k]=c+1;}
static T tube(V p,int k){T r={9,0};for(int i=0;i<SN[k]-1;i++){float*q=SM[k][i],*s=SM[k][i+1];V a=v(q[0],q[1],q[2]),b=v(s[0],s[1],s[2]);V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);V c=add(a,mul(ba,h));float d=len(sub(p,c))-(q[3]+(s[3]-q[3])*h);if(i==0||d<r.d){r.t=i+h;r.c=c;r.z=nrm(ba);}r.d=i?U(r.d,d,.04f):d;}return r;}
static float hide(V p,float s){return .0065f*cl(cells(mul(p,s))*2.4f,0,.7f)+.006f*(fbm(mul(p,s*.6f),3)-.45f);}
static float leg(V p,V a,V b,V c,V d,float r0,float r1,float r2){float l=U(cap(p,a,b,r0,r1),cap(p,b,c,r1*.92f,r2),r1*.5f);return U(l,cap(p,c,d,r2,r2*1.05f),r2*.6f);}
static float claws(V p,V d,float w,float L){float r=9;for(int i=-1;i<2;i++){V o=add(d,v(w*.55f*i,-.02f,0));V e=add(o,v(w*.55f*i,-L,-.02f));r=fminf(r,cap(p,o,e,w*.42f,w*.30f));}return r;}
static float nails(V p,V d,float w,float L){float r=9;for(int i=-1;i<2;i++){V e=add(d,v(w*1.1f*i,-L-.02f,-.015f));r=fminf(r,cap(p,e,add(e,v(w*.15f*i,-w*1.1f,-w*.35f)),w*.24f,.004f));}return r;}
// a meat eater's head at the origin, nose along -y, jaw open by a
static D head(D r,V h,float a,float k){V hm=sx(h);float s=.10f+.0f*k;float d=ell(h,v(0,.04f,.08f),v(.27f,.34f,.27f));d=U(d,ell(h,v(0,-.42f,.04f),v(.19f,.44f,.18f)),.12f);d=U(d,ell(h,v(0,-.70f,.03f),v(.16f,.17f,.14f)),.08f);d=U(d,cap(hm,v(.19f,.10f,.27f),v(.12f,-.26f,.22f),.065f,.05f),.05f);d=U(d,cap(hm,v(.09f,-.30f,.19f),v(.06f,-.72f,.14f),.035f,.03f),.04f);d=U(d,ell(hm,v(.22f,.06f,-.02f),v(.12f,.20f,.18f)),.08f);d=S(d,ell(hm,v(.085f,-.78f,.10f),v(.028f,.035f,.022f)),.015f);d=S(d,ell(hm,v(.215f,-.12f,.02f),v(.05f,.10f,.06f)),.04f);d=S(d,ell(h,v(0,-.48f,-.12f),v(.165f,.42f,.10f)),.03f);
 V j=rX(sub(h,v(0,.10f,-.08f)),-a);j=add(j,v(0,.10f,-.08f));float l=ell(j,v(0,-.32f,-.17f),v(.18f,.52f,.105f));l=S(l,ell(j,v(0,-.42f,-.08f),v(.135f,.42f,.085f)),.02f);float c=cap(hm,v(.20f,.08f,-.02f),v(.17f,.04f,-.26f),.09f,.08f);float all=U(fminf(d,l),c,.06f)-hide(h,15);int low=j.z<-.19f;r=mn(r,all,low?7:h.z>.12f&&sinf(h.y*22+3*noise(mul(h,5)))>.35f?12:1);
 r=mn(r,ell(hm,v(.200f,-.125f,.150f),v(.038f,.052f,.044f)),2);r=mn(r,ell(hm,v(.233f,-.132f,.150f),v(.010f,.012f,.032f)),4);r=mn(r,cap(hm,v(.225f,-.05f,.215f),v(.195f,-.22f,.200f),.030f,.022f),1);
 r=mn(r,ell(h,v(0,-.02f,-.10f),v(.16f,.26f,.13f)),6);{V tg=sub(j,v(0,-.32f,-.11f+.12f*j.y*j.y));r=mn(r,ell(tg,v(0,0,0),v(.075f,.36f,.03f)),6);}
 r=mn(r,teeth(h,.150f,.40f,-.42f,-.055f,10,.115f*k,-1,1.6f,.021f),3);r=mn(r,teeth(j,.140f,.42f,-.40f,-.115f,9,.095f*k,1,1.5f,.019f),3);return r;}
#if WHAT==0 // the queen: head and neck
static const float N[][4]={{0,.02f,.02f,.26f},{0,.38f,-.02f,.33f},{.10f,.82f,-.35f,.42f},{.25f,1.15f,-.95f,.60f},{.3f,1.3f,-1.5f,.7f}};__attribute__((constructor)) static void in(){smooth(0,N,5,6);}
D map(V p){D r={9,0};float bd=len(sub(p,v(.05f,.2f,-.2f)))-2.2f;if(bd>.3f){r.d=bd;return r;}T t=tube(p,0);V o=sub(p,t.c);float f=o.y*-.6f-o.z*.8f;float d=t.d-hide(p,17)-.012f*sinf(t.t*5+3*noise(mul(p,3)))*(f<.1f);r=mn(r,d,f>.12f?7:sinf(t.t*2.6f+2.4f*noise(mul(p,3)))>.35f?12:1);
#ifndef GAPE
#define GAPE .52f
#endif
 {V h=rX(p,.06f);h=v(h.x*.94f,h.y*1.20f,h.z*.80f-.01f);D q={9,0};q=head(q,h,GAPE,1.15f);r=mn(r,q.d*.84f,q.m);}
 {V a=v(-.30f,.55f,-1.02f);V m=p;for(int s=-1;s<2;s+=2){V a2=v(.25f+.52f*s,.70f,-1.0f),b=v(.25f+.62f*s,.38f,-1.22f),c=v(.25f+.50f*s,.18f,-1.05f);r=mn(r,U(cap(p,a2,b,.11f,.075f),cap(p,b,c,.07f,.045f),.04f)-hide(p,14)*.6f,1);for(int i=-1;i<2;i+=2)r=mn(r,cap(p,add(c,v(.03f*i,0,0)),add(c,v(.05f*i,-.13f,-.06f)),.028f,.004f),3);}}
 r.d*=.6f;return r;}
#elif WHAT==1 // a hunter of the pack, whole
static const float N[][4]={{0,-.98f,.62f,.085f},{0,-.80f,.52f,.10f},{0,-.55f,.26f,.13f},{0,-.18f,.10f,.235f},{0,.22f,.10f,.225f},{0,.62f,.16f,.12f},{.10f,1.10f,.24f,.060f},{.30f,1.75f,.42f,.012f}};__attribute__((constructor)) static void in(){smooth(0,N,8,5);}
D map(V p){D r={9,0};float bd=len(sub(p,v(0,.2f,-.1f)))-1.9f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);T t=tube(p,0);V o=sub(p,t.c);float d=t.d-hide(p,20)*.7f;int st=sinf(p.y*17+2*noise(mul(p,4)))>.25f&&o.z>.0f;r=mn(r,d,o.z<-.06f?7:st?12:1);
 for(int s=-1;s<2;s+=2){float k=s>0?.18f:-.10f;V a=v(.13f*s,.20f,.06f),b=v(.21f*s,-.06f+k,-.24f),c=v(.20f*s,.22f+k,-.56f),e=v(.20f*s,.06f+k,-.86f);float l=leg(p,a,b,c,e,.17f,.085f,.042f);r=mn(r,l-hide(p,20)*.6f,p.z>-.2f&&st?12:1);r=mn(r,claws(p,e,.05f,.13f),1);r=mn(r,nails(p,e,.05f,.13f),3);{V q=add(e,v(-.045f*s,-.03f,.05f));r=mn(r,U(cap(p,q,add(q,v(0,-.08f,.09f)),.026f,.018f),cap(p,add(q,v(0,-.08f,.09f)),add(q,v(0,-.14f,.0f)),.018f,.003f),.01f),3);}
  V f=v(.15f*s,-.34f,.06f),g=v(.20f*s,-.42f,-.16f),h=v(.17f*s,-.62f,-.08f);r=mn(r,U(cap(p,f,g,.055f,.036f),cap(p,g,h,.034f,.024f),.02f),1);for(int i=-1;i<2;i++)r=mn(r,cap(p,h,add(h,v(.03f*i,-.10f,-.05f)),.016f,.003f),3);}
 {V h=mul(sub(p,v(0,-1.0f,.66f)),1/.44f);D q={9,0};q=head(q,rX(h,.10f),.42f,.8f);r=mn(r,q.d*.44f,q.m);}
 r.d*=.6f;return r;}
#elif WHAT==2 // three horns
static const float N[][4]={{0,1.65f,-.45f,.02f},{0,1.25f,-.25f,.13f},{0,.90f,-.05f,.34f},{0,.45f,.05f,.50f},{0,-.02f,-.05f,.42f},{0,-.35f,-.12f,.30f}};__attribute__((constructor)) static void in(){smooth(0,N,6,5);}
D map(V p){D r={9,0};float bd=len(sub(p,v(0,.1f,-.1f)))-2.0f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);T t=tube(p,0);V o=sub(p,t.c);float d=t.d-hide(p,10);r=mn(r,d,o.z<-.18f?7:sinf(p.y*9+3*noise(mul(p,2.5f)))>.5f&&o.z>.1f?12:1);
 for(int s=-1;s<2;s+=2)for(int i=0;i<2;i++){float y=i?.75f:-.02f;V a=v(.28f*s,y,-.12f),b=v(.36f*s,y+(i?-.08f:.05f),-.50f),c=v(.34f*s,y+(i?.03f:-.02f),-.95f);r=mn(r,U(cap(p,a,b,.21f,.14f),cap(p,b,c,.14f,.125f),.06f)-hide(p,10),1);for(int k=-1;k<2;k++)r=mn(r,ell(p,add(c,v(.075f*k,-.10f,-.03f)),v(.045f,.05f,.05f)),3);}
 V h=rX(sub(p,v(0,-.62f,-.05f)),.10f),hm=sx(h);float k=ell(h,v(0,.0f,.02f),v(.25f,.32f,.26f));k=U(k,ell(h,v(0,-.38f,-.10f),v(.13f,.27f,.18f)),.1f);k=U(k,cap(h,v(0,-.58f,-.05f),v(0,-.70f,-.24f),.075f,.02f),.05f);k=U(k,ell(hm,v(.22f,.05f,-.10f),v(.12f,.14f,.10f)),.07f);k=S(k,fmaxf(fabsf(h.z+.20f+.06f*h.y)-.010f,h.y+.12f),.015f);r=mn(r,k-hide(h,13),h.y<-.52f?3:1);
 {V f=rX(sub(h,v(0,.20f,.22f)),-.62f);float R=sqrtf(f.x*f.x+f.z*f.z),a=atan2f(f.x,f.z);float e=.52f+.028f*cosf(a*17);float s=fmaxf(R-e,fabsf(f.y+.25f*R*R-.05f)-.035f)-.0f;s=fmaxf(s,-f.z-.30f);r=mn(r,(s-hide(f,11)*.8f)*.7f,R>.36f&&R<.46f?12:R<.30f&&fabsf(fabsf(f.x)-.18f)<.10f?12:1);}
 r=mn(r,U(cap(hm,v(.12f,-.08f,.20f),v(.20f,-.34f,.50f),.065f,.045f),cap(hm,v(.20f,-.34f,.50f),v(.21f,-.68f,.66f),.045f,.006f),.03f),3);r=mn(r,cap(h,v(0,-.45f,.05f),v(0,-.56f,.24f),.055f,.008f),3);r=mn(r,sph(hm,v(.205f,-.13f,.09f),.036f),2);r=mn(r,sph(hm,v(.228f,-.145f,.092f),.018f),4);
 r.d*=.6f;return r;}
#elif WHAT==3 // the longneck
static const float N[][4]={{0,-1.28f,1.35f,.07f},{0,-1.12f,1.42f,.085f},{0,-.92f,1.22f,.085f},{0,-.72f,.72f,.11f},{0,-.40f,.18f,.20f},{0,.05f,-.08f,.38f},{0,.50f,-.10f,.40f},{0,.95f,-.05f,.22f},{.05f,1.45f,-.05f,.10f},{.25f,2.05f,.05f,.012f}};__attribute__((constructor)) static void in(){smooth(0,N,10,4);}
D map(V p){D r={9,0};float bd=len(sub(p,v(0,.3f,.2f)))-2.2f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);T t=tube(p,0);V o=sub(p,t.c);float d=t.d-hide(p,11)*.7f;r=mn(r,d,o.z<-.12f||(t.t<16&&o.y<-.05f)?7:sinf(t.t*2.2f+2*noise(mul(p,3)))>.45f?12:1);for(int s=-1;s<2;s+=2)for(int i=0;i<2;i++){float y=i?.68f:.02f;V a=v(.20f*s,y,-.20f),b=v(.25f*s,y+.03f,-.62f),c=v(.25f*s,y,-1.05f);r=mn(r,U(cap(p,a,b,.16f,.11f),cap(p,b,c,.11f,.10f),.05f)-hide(p,11)*.7f,1);}
 V h=sub(p,v(0,-1.32f,1.36f)),hm=sx(h);float k=ell(h,v(0,.04f,.03f),v(.095f,.13f,.09f));k=U(k,ell(h,v(0,-.13f,-.03f),v(.075f,.13f,.055f)),.05f);r=mn(r,k,1);r=mn(r,sph(hm,v(.082f,.0f,.045f),.018f),2);r.d*=.6f;return r;}
#elif WHAT==4 // on wings of skin
static float seg2(float px,float py,float ax,float ay,float bx,float by,float*s){float ex=bx-ax,ey=by-ay,wx=px-ax,wy=py-ay,h=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);float dx=wx-ex*h,dy=wy-ey*h;int c1=py>=ay,c2=py<by,c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))*s=-*s;return dx*dx+dy*dy;}
D map(V p){D r={9,0};float bd=len(p)-2.2f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float b=ell(p,v(0,.10f,0),v(.17f,.38f,.15f));b=U(b,cap(p,v(0,-.2f,.04f),v(0,-.42f,.22f),.09f,.075f),.06f);r=mn(r,b-hide(p,18)*.6f,p.z<-.03f?7:1);V h=sub(p,v(0,-.50f,.27f)),hm=sx(h);float k=ell(h,v(0,0,0),v(.095f,.15f,.09f));k=U(k,cap(h,v(0,-.08f,.02f),v(0,-.62f,-.05f),.062f,.010f),.04f);k=U(k,cap(h,v(0,.05f,.05f),v(0,.48f,.24f),.05f,.010f),.04f);r=mn(r,k,h.y<-.2f?3:h.y>.14f?12:1);V j=rX(h,-.20f);r=mn(r,cap(j,v(0,-.05f,-.05f),v(0,-.52f,-.07f),.045f,.010f),3);r=mn(r,sph(hm,v(.082f,-.03f,.03f),.022f),2);
 {float x=m.x,y=p.y,z=p.z-.14f*sinf(cl(m.x*1.4f,0,2.2f))+.03f*x*x;static const float P[][2]={{.05f,-.18f},{.35f,-.34f},{.72f,-.40f},{1.75f,.20f},{1.15f,.18f},{.75f,.30f},{.45f,.46f},{.12f,.50f}};int n=8;float s=1,dd=9;for(int i=0,q=n-1;i<n;q=i,i++)dd=fminf(dd,seg2(x,y,P[i][0],P[i][1],P[q][0],P[q][1],&s));dd=sqrtf(dd)*s;r=mn(r,fmaxf(dd,fabsf(z)-.010f-.004f*sinf(y*40+x*20))*.7f,sinf(x*14+y*5)>.6f?12:1);V q=v(x,y,z);r=mn(r,U(cap(q,v(.08f,-.12f,0),v(.35f,-.33f,0),.06f,.045f),U(cap(q,v(.35f,-.33f,0),v(.72f,-.39f,0),.045f,.036f),cap(q,v(.72f,-.39f,0),v(1.74f,.19f,0),.034f,.006f),.02f),.02f),1);for(int i=0;i<3;i++)r=mn(r,cap(q,v(.70f+.03f*i,-.40f,0),v(.70f+.05f*i,-.52f,.02f),.016f,.004f),3);}
 for(int s=-1;s<2;s+=2)r=mn(r,cap(p,v(.07f*s,.42f,-.02f),v(.10f*s,.78f,-.08f),.035f,.015f),1);r.d*=.6f;return r;}
#elif WHAT==5 // the park's jeep
D map(V p){D r={9,0};float bd=len(p)-1.7f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float b=boxd(p,v(0,0,-.12f),v(.44f,.92f,.17f),.05f);b=U(b,boxd(p,v(0,-.58f,.06f),v(.38f,.34f,.05f),.04f),.03f);int st=fabsf(p.z+.17f)<.07f?(sinf((p.y+p.x+p.z)*30)>0?4:11):10;r=mn(r,b,st);float c=boxd(p,v(0,.26f,.26f),v(.40f,.60f,.23f),.06f);c=fmaxf(c,-(p.y+.34f-.45f*(p.z-.05f)));r=mn(r,c,10);
 {float w=boxd(v(m.x,p.y,p.z),v(.40f,.12f,.27f),v(.03f,.19f,.12f),.02f);w=fminf(w,boxd(m,v(.40f,.58f,.27f),v(.03f,.20f,.12f),.02f));r=mn(r,w,9);V q=rX(sub(p,v(0,-.255f,.28f)),-.42f);r=mn(r,boxd(q,v(0,0,0),v(.34f,.025f,.14f),.02f),9);}
 for(int i=0;i<2;i++){V w=sub(m,v(.44f,-.56f+1.14f*i,-.32f));float R=sqrtf(w.y*w.y+w.z*w.z),a=atan2f(w.z,w.y);r=mn(r,fmaxf(R-.215f+.010f*(sinf(a*22)>0),fabsf(w.x)-.10f)-.01f,8);r=mn(r,fmaxf(R-.11f,fabsf(w.x)-.115f)-.005f,5);r=mn(r,fmaxf(fabsf(R-.27f)-.03f,fmaxf(fabsf(w.x)-.10f,-w.z-.02f)),4);}
 r=mn(r,fmaxf(len(v(m.x-.27f,0,p.z+.04f))-.075f,fabsf(p.y+.93f)-.03f),2);r=mn(r,boxd(p,v(0,-.97f,-.24f),v(.46f,.05f,.05f),.02f),5);for(int i=0;i<4;i++)r=mn(r,sph(p,v(-.24f+.16f*i,-.12f,.56f),.06f),2);r=mn(r,boxd(p,v(0,-.10f,.52f),v(.34f,.03f,.02f),.01f),5);for(int i=0;i<5;i++)r=mn(r,boxd(p,v(-.12f+.06f*i,-.93f,-.05f),v(.012f,.02f,.07f),.005f),4);r=mn(r,fmaxf(fabsf(len(v(p.x,0,p.z-.02f))-.20f)-.065f,fabsf(p.y-.98f)-.06f),8);r.d*=.75f;return r;}
#else // the watchtower
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(.9f,.9f,1.6f),0);if(bd>.4f){r.d=bd-.2f;return r;}V m=v(fabsf(p.x),fabsf(p.y),p.z);r=mn(r,cap(m,v(.58f,.58f,-1.5f),v(.40f,.40f,.35f),.055f,.05f),8);for(int i=0;i<3;i++){float z0=-1.45f+.6f*i,z1=z0+.6f,a=.575f-.058f*i,b=.575f-.058f*(i+1);for(int s=0;s<2;s++){V q=s?v(p.y,p.x,p.z):p;q.y=fabsf(q.y);r=mn(r,cap(q,v(-a,a,z0),v(b,b,z1),.026f,.026f),8);r=mn(r,cap(q,v(a,a,z0),v(-b,b,z1),.026f,.026f),8);r=mn(r,cap(q,v(-b,b,z1),v(b,b,z1),.03f,.03f),8);}}
 r=mn(r,boxd(p,v(0,0,.36f),v(.58f,.58f,.035f),.01f),8);float c=boxd(p,v(0,0,.58f),v(.46f,.46f,.20f),.02f)-.006f*(fabsf(fmodf(p.x+p.y+5,.10f)-.05f)<.012f);r=mn(r,c,fabsf(p.z-.46f)<.05f?(sinf((p.x+p.y+p.z)*34)>0?4:11):10);r=mn(r,boxd(m,v(.44f,.44f,.92f),v(.03f,.03f,.18f),.01f),8);r=mn(r,boxd(p,v(0,0,.92f),v(.42f,.42f,.13f),0),9);{float k=1.12f-p.z;float f=fmaxf((fmaxf(m.x,m.y)*.62f+p.z*.78f-1.26f)*.9f,1.08f-p.z);(void)k;f-=.008f*sinf((m.x>m.y?p.y:p.x)*50);r=mn(r,f,11+0);}r=mn(r,cap(p,v(0,0,1.5f),v(0,0,1.85f),.015f,.008f),5);r=mn(r,sph(p,v(.0f,-.62f,1.02f),.08f),2);r.d*=.75f;return r;}
#endif
