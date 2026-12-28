#include "core.h"
// 1 skin 2 light 3 bone 4 dark 5 steel 6 cloth 7 gold 8 leather and wood 10 stone 11 feather 12 lining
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
#define FOLD(p,n,k) (sinf(atan2f((p).x,-(p).y)*(n)+(p).z*(k)))
static float seg2(float px,float py,float ax,float ay,float bx,float by,float*s){float ex=bx-ax,ey=by-ay,wx=px-ax,wy=py-ay,h=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);float dx=wx-ex*h,dy=wy-ey*h;int c1=py>=ay,c2=py<by,c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))*s=-*s;return dx*dx+dy*dy;}
#if WHAT==0 // the warden: antlers, a bird's skull for a face, and light between his hands
static float antler(V m){float d=9;static const float S[][8]={{.13f,.10f,.42f,.36f,.18f,.78f,.050f,.040f},{.36f,.18f,.78f,.44f,.10f,1.18f,.040f,.030f},{.44f,.10f,1.18f,.34f,-.02f,1.50f,.030f,.006f},{.30f,.16f,.66f,.60f,-.06f,.80f,.032f,.006f},{.42f,.14f,1.00f,.72f,.02f,1.16f,.030f,.006f},{.44f,.10f,1.18f,.62f,.10f,1.46f,.026f,.005f},{.20f,.12f,.52f,.30f,-.14f,.62f,.028f,.005f}};for(int i=0;i<7;i++){const float*q=S[i];d=U(d,cap(m,v(q[0],q[1],q[2]),v(q[3],q[4],q[5]),q[6],q[7]),.02f);}return d-.006f*sinf(m.z*50+m.x*30);}
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,.0f)))-2.2f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float f=.030f*FOLD(p,13,2.4f)+.014f*FOLD(p,29,-3.f);
 float b=ell(p,v(0,.10f,-1.0f),v(.74f,.52f,1.15f))-f*1.3f;b=U(b,ell(m,v(.46f,.06f,-.22f),v(.34f,.32f,.24f)),.16f);b-=.012f*sinf(p.z*34+4*noise(mul(p,3)))*(p.z>-.4f);
 V h=sub(p,v(0,-.02f,.24f));float o=ell(h,v(0,.12f,.02f),v(.34f,.42f,.42f))-f*.4f;o=S(o,ell(h,v(0,-.24f,-.03f),v(.24f,.40f,.32f)),.05f);b=U(b,o,.12f);r=mn(r,b*.85f,6);
 for(int s=0;s<3;s++){float z=-.20f-.10f*s;float q=ell(p,v(0,.06f,z),v(.60f+.06f*s,.44f+.02f*s,.12f))-.018f*sinf(atan2f(p.x,-p.y)*40+s*2)-.02f*cl(sinf(atan2f(p.x,-p.y)*20+s),0,1);r=mn(r,q*.7f,11);}
 r=mn(r,ell(h,v(0,.06f,0),v(.27f,.26f,.33f)),4);
 V k=rX(sub(h,v(0,-.10f,.03f)),.12f),km=sx(k);float d=ell(k,v(0,.03f,.06f),v(.17f,.21f,.18f));d=U(d,cap(k,v(0,-.12f,.02f),v(0,-.42f,-.16f),.085f,.030f),.07f);d=U(d,cap(k,v(0,-.42f,-.16f),v(0,-.50f,-.32f),.032f,.006f),.03f);d=S(d,ell(km,v(.095f,-.12f,.07f),v(.058f,.09f,.055f)),.02f);d=S(d,ell(km,v(.045f,-.30f,-.055f),v(.014f,.05f,.016f)),.01f);d+=.010f*(fbm(mul(p,9),3)-.45f);r=mn(r,d,3);r=mn(r,sph(km,v(.085f,-.085f,.07f),.032f),2);
 r=mn(r,antler(m),3);
 for(int s=-1;s<2;s+=2){V a=v(.58f*s,-.02f,-.32f),e=v(.72f*s,-.42f,-.72f),c=v(.24f*s,-.80f,-.52f);float q=U(cap(p,a,e,.20f,.19f),cap(p,e,add(c,v(.10f*s,.12f,-.02f)),.19f,.20f),.06f)-f*.7f;q=S(q,cap(p,add(c,v(.12f*s,.12f,-.02f)),add(c,v(-.10f*s,-.12f,.04f)),.13f,.15f),.02f);r=mn(r,q,6);r=mn(r,cap(p,add(c,v(.12f*s,.12f,-.02f)),c,.055f,.05f),1);for(int i=0;i<5;i++){V o2=add(c,v(.01f*s,-.02f,.055f-.028f*i));V g=add(o2,v(-.07f*s,-.07f,.05f-.03f*i)),t=add(g,v(-.05f*s,.02f,.02f-.01f*i));if(i==0){g=add(o2,v(-.02f*s,.0f,.11f));t=add(g,v(-.05f*s,-.02f,.04f));}r=mn(r,cap(p,o2,g,.021f,.017f),1);r=mn(r,cap(p,g,t,.017f,.006f),1);}}
 {V q=sub(p,v(0,-.86f,-.50f));float n=noise(add(mul(q,14),v(3,3,3)));r=mn(r,(len(q)-.085f-.03f*n)*.8f,2);}
 r=mn(r,torus(sub(p,v(0,-.40f,-.16f)),v(0,0,0),.055f,.012f),7);
 r.d*=.62f;return r;}
#elif WHAT==1 // the raven
#ifndef OPEN
#define OPEN 1
#endif
static float feather(V q,float L,float w,float bend){ // along +x, flat in y
 float t=cl(q.x/L,0,1);float z=q.z+bend*t*t,W=w*(.55f+.45f*sinf(t*2.6f+.5f))*sqrtf(cl(1-powf(t,7),0,1));float d=fmaxf(fabsf(z)-W,fmaxf(-q.x,q.x-L));float th=.010f+.010f*cl(1-fabsf(z)/.012f,0,1)-.0004f*sinf((q.x*.8f+fabsf(z)*1.4f)*90);return fmaxf(d,fabsf(q.y)-th)*.7f;}
D map(V p){D r={9,0};float bd=len(sub(p,v(0,.1f,.1f)))-2.3f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float sc=.006f*sinf(p.z*46+9*noise(mul(p,5)));
 float b=ell(rX(p,-.35f),v(0,.10f,-.12f),v(OPEN?.27f:.34f,.36f,OPEN?.56f:.62f));b=U(b,ell(p,v(0,-.16f,.42f),v(.25f,.27f,.30f)),.16f);b=U(b,ell(p,v(0,-.26f,.68f),v(.205f,.25f,.195f)),.10f);b-=.030f*ridge(v(p.x*9,p.y*9,p.z*2.6f),3)+sc;r=mn(r,b*.85f,11);
 for(int i=0;i<5;i++){V o=v(.04f*(i-2),-.38f+.015f*i,.50f-.05f*(i%3));r=mn(r,cap(p,o,add(o,v(.05f*(i-2),-.10f,-.20f)),.045f,.006f),11);}
 {V k=sub(p,v(0,-.46f,.68f));float a=cap(k,v(0,.06f,.02f),v(0,-.36f,.0f),.105f,.050f);a=U(a,cap(k,v(0,-.36f,.0f),v(0,-.50f,-.12f),.050f,.008f),.04f);a=fmaxf(a,-.012f-k.z+.02f*k.y);r=mn(r,a,8);V j=rX(k,-.10f);float l=cap(j,v(0,.04f,-.03f),v(0,-.38f,-.035f),.075f,.022f);l=fmaxf(l,j.z+.012f);r=mn(r,l,8);r=mn(r,cap(k,v(0,.05f,-.03f),v(0,-.16f,-.06f),.03f,.008f),12);}
 r=mn(r,sph(m,v(.160f,-.385f,.745f),.034f),2);r=mn(r,sph(m,v(.182f,-.405f,.747f),.019f),4);r=mn(r,U(cap(m,v(.10f,-.47f,.785f),v(.20f,-.32f,.80f),.028f,.02f),9,.01f),11);
 for(int i=0;i<5;i++){V q=sub(p,v(.0f,.38f,-.58f));q=rX(q,-.5f);q=rY(q,1.5708f+.16f*(i-2));q.y-=.012f*fabsf(i-2.f);r=mn(r,feather(q,.72f,.075f,0),11);}
 #if OPEN
 {V w=sub(m,v(.24f,.12f,.30f));w=rZ(w,-.10f);V sh=v(0,0,0),el=v(.42f,.02f,.42f),wr=v(.92f,-.04f,.52f);r=mn(r,U(cap(w,sh,el,.13f,.09f),cap(w,el,wr,.09f,.055f),.06f)-sc*.6f,11);
  for(int i=0;i<9;i++){float t=i/8.f;V o=add(el,mul(sub(wr,el),t));float a=1.25f-1.62f*t;V q=sub(w,o);q=rY(q,a);q.y+=.014f*(i%2)+.10f*q.x*q.x*.6f;r=mn(r,feather(q,.72f+.42f*sinf(t*1.9f+.3f),.105f,-.05f),11);}
  for(int i=0;i<7;i++){float t=i/6.f;V o=add(sh,mul(sub(el,sh),t));V q=sub(w,o);q=rY(q,1.52f-.22f*t);q.y+=.014f*(i%2);r=mn(r,feather(q,.62f+.10f*t,.11f,0),11);}
  for(int i=0;i<9;i++){float t=i/8.f;V o=t<.45f?add(sh,mul(sub(el,sh),t/.45f)):add(el,mul(sub(wr,el),(t-.45f)/.55f));V q=sub(w,add(o,v(0,-.05f,0)));q=rY(q,1.5f-1.35f*cl(t-.35f,0,1));r=mn(r,feather(q,.36f,.095f,0),11);}}
 #else
 {V w=sub(m,v(.27f,.10f,.28f));for(int i=0;i<6;i++){V q=rX(sub(w,v(.03f-.012f*i,.03f*i,-.02f-.07f*i)),-.42f);q=rZ(q,1.5708f);q=rX(q,1.5708f);q=rY(sub(rZ(rX(sub(w,v(.02f*(i%2),.02f*i,-.06f*i)),-.5f),1.35f),v(0,0,0)),1.5708f);r=mn(r,feather(q,.62f+.05f*i,.10f,0),11);}r=mn(r,ell(rX(w,-.42f),v(-.01f,.05f,-.22f),v(.13f,.26f,.42f))-.02f*ridge(v(p.x*7,p.y*7,p.z*3),3),11);}
 #endif
 if(!OPEN)for(int i=0;i<3;i++){V o=v(.15f,-.12f,-.66f);r=mn(r,cap(m,v(.14f,-.02f,-.45f),o,.05f,.03f),8);r=mn(r,cap(m,o,add(o,v(.07f*(i-1),-.16f,-.04f)),.024f,.02f),8);r=mn(r,cap(m,add(o,v(.07f*(i-1),-.16f,-.04f)),add(o,v(.09f*(i-1),-.24f,-.12f)),.02f,.004f),8);}
 r.d*=.6f;return r;}
#elif WHAT==2 // a scholar, seen from behind, with a light on a staff
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.2f)))-2.1f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float a=atan2f(p.x,-p.y);float f=.036f*sinf(a*9+p.z*1.6f+.8f*sinf(p.z*2))+.014f*sinf(a*21-p.z*2.4f);
 float w=cl((-p.z+.3f)/1.8f,0,1);float b=(len(v(p.x,p.y*1.15f,0))-(.26f+.46f*powf(w,.8f)))*.8f-f*(.6f+w);b=fmaxf(b,fmaxf(p.z-.25f,-1.75f-p.z));b=U(b,ell(m,v(.24f,.02f,.12f),v(.24f,.24f,.16f)),.12f);
 float h=ell(p,v(0,.02f,.46f),v(.235f,.27f,.29f));h=U(h,cap(p,v(0,-.06f,.62f),v(0,-.30f,.42f),.14f,.02f),.12f)-f*.35f;h=S(h,ell(p,v(0,.30f,.46f),v(.17f,.22f,.22f)),.04f);b=U(b,h,.10f);r=mn(r,b,6);r=mn(r,ell(p,v(0,.10f,.46f),v(.16f,.16f,.2f)),4);
 {float c=fabsf(fmodf(p.z+3.f,1.f)-.5f);(void)c;float q=fmaxf(b-.012f,fabsf(p.z+1.62f)-.035f);r=mn(r,q,7);}
#ifndef NOSTAFF
 {V x=v(.62f,-.10f,-1.75f),y=v(.58f,-.16f,.95f);r=mn(r,cap(p,x,y,.026f,.030f)+.006f*sinf(p.z*20),8);r=mn(r,sph(p,add(y,v(0,0,.14f)),.085f),2);for(int i=0;i<4;i++){float t=i*1.5708f;V o=add(y,v(.02f*cosf(t),.02f*sinf(t),0));V g=add(y,v(.12f*cosf(t),.12f*sinf(t),.13f));r=mn(r,cap(p,o,g,.018f,.014f),8);r=mn(r,cap(p,g,add(y,v(.05f*cosf(t),.05f*sinf(t),.30f)),.014f,.005f),8);}
  V s=v(.30f,.0f,.05f),e=v(.50f,-.10f,-.25f),h2=v(.60f,-.15f,.02f);r=mn(r,U(cap(p,s,e,.13f,.12f),cap(p,e,h2,.12f,.10f),.05f)-f*.4f,6);r=mn(r,sph(p,h2,.055f),1);}
#endif
 r.d*=.65f;return r;}
#elif WHAT==3 // the cauldron
D map(V p){D r={9,0};float bd=len(p)-1.7f;if(bd>.3f){r.d=bd;return r;}float R=sqrtf(p.x*p.x+p.y*p.y),a=atan2f(p.y,p.x);float o=ell(p,v(0,0,-.15f),v(.78f,.78f,.68f));o=fmaxf(o,p.z-.36f);o=fmaxf(o,-ell(p,v(0,0,-.13f),v(.70f,.70f,.60f)));o=U(o,sqrtf((R-.66f)*(R-.66f)+(p.z-.36f)*(p.z-.36f))-.075f,.05f);o-=.010f*fbm(mul(p,9),3);o-=.03f*expf(-powf((p.z+.10f)/.035f,2));r=mn(r,o,5);{float k=roundf(a/.5236f)*.5236f;V q=rZ(p,-k);r=mn(r,fmaxf(sph(q,v(.795f,0,.05f),.045f),-9),7);}
 {float w=p.z-.24f-.035f*sinf(R*22)-.03f*noise(mul(p,6));r=mn(r,fmaxf(fmaxf(w,R-.66f),.10f-p.z)*.7f,2);for(int i=0;i<9;i++){float t=i*2.4f,q=.10f+.055f*i;r=mn(r,sph(p,v(q*cosf(t),q*sinf(t),.28f),.05f+.035f*hs(i,1,2)),2);}}
 for(int i=0;i<3;i++){float t=.5f+i*2.0944f;r=mn(r,cap(p,v(.45f*cosf(t),.45f*sinf(t),-.65f),v(.56f*cosf(t),.56f*sinf(t),-1.0f),.09f,.06f),5);}{V m=sx(p);V q=sub(m,v(.84f,0,.16f));float d=sqrtf(powf(sqrtf(q.x*q.x+q.z*q.z)-.14f,2)+q.y*q.y)-.028f;r=mn(r,d,5);}
 r.d*=.7f;return r;}
#elif WHAT==4 // the school on the moor
static float gwin(V q,float w,float h){ /* pointed window */ float a=fmaxf(fabsf(q.x)-w,fmaxf(q.z-h,-q.z-h));float t=fmaxf(len(v(fabsf(q.x)+w*.9f,0,q.z-h))-w*1.95f,h-q.z);return fmaxf(fminf(a,t),fabsf(q.y)-.012f);}
static void spire(D*r,V p,float x,float y,float R,float top,float roof,int n){V q=sub(p,v(x,y,0));float l=sqrtf(q.x*q.x+q.y*q.y),a=atan2f(q.y,q.x);float d=fmaxf(l-R+brick(a*R,q.z,.07f,.034f),q.z-top);d=fminf(d,fmaxf(l-R*1.22f,fabsf(q.z-top+.02f)-.035f));*r=mn(*r,d,10);float z=q.z-top;float t=z/roof;float cone=(l-R*1.24f*(1-t)*(1-.25f*sinf(cl(t,0,1)*3.14f)))*.8f;cone-=.006f*sinf(z*80);cone=fmaxf(cone,-z);*r=mn(*r,cone,6);*r=mn(*r,cap(q,v(0,0,top+roof*.96f),v(0,0,top+roof+.14f),.010f,.004f),7);
 for(int i=0;i<n;i++){float wz=top-.16f-.30f*i;V w=q;w.y+=R*.985f;w.z-=wz;*r=mn(*r,gwin(w,R*.16f,.055f),2);w=rZ(q,.95f);w.y+=R*.985f;w.z-=wz-.14f;*r=mn(*r,gwin(w,R*.13f,.045f),2);}}
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,.2f),v(1.7f,1.1f,1.9f),0);if(bd>.4f){r.d=bd-.2f;return r;}
 spire(&r,p,0,.25f,.21f,1.10f,.78f,5);spire(&r,p,-.34f,.10f,.13f,.70f,.55f,4);spire(&r,p,.40f,.12f,.15f,.52f,.60f,4);spire(&r,p,-.80f,.0f,.17f,.30f,.58f,3);spire(&r,p,.86f,.04f,.14f,.62f,.52f,4);spire(&r,p,-1.24f,.05f,.12f,.02f,.42f,2);spire(&r,p,1.26f,.02f,.13f,-.02f,.44f,2);spire(&r,p,.16f,-.26f,.09f,.34f,.42f,2);spire(&r,p,-.18f,-.26f,.09f,.34f,.42f,2);spire(&r,p,-.56f,.30f,.10f,.86f,.45f,3);spire(&r,p,.64f,.32f,.09f,.92f,.42f,3);
 {float w=boxd(p,v(0,.05f,-.65f),v(1.24f,.20f,.62f),0)+brick(p.x,p.z,.07f,.034f);r=mn(r,w,10);V q=sub(p,v(0,-.02f,-.02f));float g=fmaxf((fabsf(q.x)*.78f+q.z-.42f)*.75f,fmaxf(-q.z,fabsf(q.y)-.24f));r=mn(r,g,6);float n=boxd(p,v(0,-.05f,-.60f),v(.27f,.28f,.60f),0)+brick(p.x,p.z,.07f,.034f);r=mn(r,n,10);V e=sub(p,v(0,-.05f,0));float ga=fmaxf((fabsf(e.x)*.8f+e.z*.55f-.24f)*.8f,fmaxf(-e.z,fabsf(e.y)-.28f));r=mn(r,ga,10);
  V c=sub(p,v(0,-.335f,-.08f));float R=sqrtf(c.x*c.x+c.z*c.z),a=atan2f(c.z,c.x);float ro=fmaxf(R-.13f,fabsf(c.y)-.012f);ro=fmaxf(ro,.010f-fabsf(sinf(a*4))*R*.5f);r=mn(r,ro,2);r=mn(r,sqrtf((R-.14f)*(R-.14f)+c.y*c.y)-.016f,10);for(int i=-1;i<2;i++){V w2=sub(p,v(.15f*i,-.335f,-.52f));r=mn(r,gwin(w2,.045f,.15f),2);}for(int i=0;i<5;i++)for(int s=-1;s<2;s+=2){V w2=sub(p,v(s*(.42f+.17f*i),-.155f,-.38f));r=mn(r,gwin(w2,.036f,.11f),2);w2.z+=.42f;r=mn(r,gwin(w2,.030f,.07f),2);w2=sub(p,v(s*(.34f+.17f*i),-.16f,-.6f));r=mn(r,fmaxf(boxd(w2,v(0,0,0),v(.018f,.06f,.55f),0),-9),10);}}
 {float g=p.z+1.12f+.25f*fbm(mul(p,2.2f),4)+.25f*(fabsf(p.x)>1.1f?fabsf(p.x)-1.1f:0)+.35f*cl(-p.y-.3f,0,1);r=mn(r,g*.6f,8);}
 if(r.d<-1.6f-p.z)r.d=-1.6f-p.z;r.d*=.7f;return r;}
#elif WHAT==5 // a wraith
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.2f)))-2.1f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);p.x+=.18f*sinf(p.z*1.9f+.4f)*cl(-p.z,0,2);m=sx(p);float a=atan2f(p.x,-p.y);float f=.05f*sinf(a*7+p.z*3+2*noise(mul(p,2)))+.025f*ridge(v(p.x*5,p.y*5,p.z*1.4f),3);float w=cl(-p.z/1.7f,0,1);float b=len(v(p.x,p.y*1.2f,0))-(.24f+.30f*sinf(w*2.6f)*1.1f-.18f*w)-f;b=fmaxf(b,fmaxf(p.z-.12f,-1.6f-p.z-.35f*noise(v(p.x*7,p.y*7,2))));b=U(b,ell(m,v(.22f,.0f,.05f),v(.22f,.20f,.13f)),.1f);
 float h=ell(p,v(0,-.02f,.42f),v(.19f,.22f,.26f));float hair=ell(p,v(0,.10f,.38f),v(.27f,.24f,.36f))-.05f*ridge(v(p.x*9,p.y*9,p.z*2),3);hair=S(hair,ell(p,v(0,-.24f,.36f),v(.17f,.30f,.27f)),.03f);h=S(h,ell(m,v(.075f,-.21f,.45f),v(.052f,.09f,.050f)),.02f);h=S(h,ell(p,v(0,-.215f,.245f),v(.040f,.10f,.095f)),.02f);h=U(h,cap(p,v(0,-.21f,.44f),v(0,-.255f,.35f),.02f,.026f),.03f);h=fminf(h,hair);b=U(b,h,.05f);r=mn(r,b*.8f,1);{V s=v(.30f,-.02f,-.02f),e=v(.52f,-.38f,-.30f),h2=v(.42f,-.82f,-.02f);r=mn(r,U(cap(m,s,e,.12f,.09f),cap(m,e,h2,.09f,.04f),.05f)-f*.35f,1);for(int i=0;i<4;i++){V o=add(h2,v(-.045f+.03f*i,0,.01f));V g=add(o,v(-.02f+.014f*i,-.11f,.04f)),t=add(g,v(0,-.07f,-.06f));r=mn(r,cap(m,o,g,.018f,.014f),1);r=mn(r,cap(m,g,t,.014f,.004f),1);}}
 r.d*=.6f;return r;}
#else // an open book with light between the pages
D map(V p){D r={9,0};float bd=len(p)-1.5f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float c=.10f+.20f*sinf(cl(m.x/.95f,0,1)*2.4f);float q=fmaxf(fabsf(m.y)-.62f,m.x-.95f);float pg=fmaxf(q,fabsf(p.z-c*.5f-.02f)-c*.5f)-.003f*sinf(p.z*160)*(m.x>.9f||m.y>.58f);r=mn(r,pg*.7f,3);float cv=fmaxf(fmaxf(fabsf(m.y)-.70f,m.x-1.03f),fabsf(p.z+.02f-.05f*m.x*m.x)-.03f);r=mn(r,cv*.8f,8);r=mn(r,fmaxf(fmaxf(fabsf(m.x-.85f)+fabsf(fabsf(m.y)-.55f)-.18f,cv-.012f),p.z-.01f),7);
 {float ln=fabsf(fmodf(p.y+3,.10f)-.05f)-.012f;float t=fmaxf(fmaxf(ln,fabsf(m.x-.48f)-.30f),fabsf(m.y)-.48f);t=fmaxf(t,fabsf(p.z-c-.025f)-.006f);r=mn(r,t*.7f,p.x>0&&fabsf(p.y)<.28f&&0?2:4);V s=sub(p,v(-.48f,0,.30f));float R=sqrtf(s.x*s.x+s.y*s.y);(void)R;}
 r=mn(r,cap(p,v(0,-.70f,.03f),v(.03f,-.95f,-.05f),.025f,.012f),6);r.d*=.7f;return r;}
#endif
