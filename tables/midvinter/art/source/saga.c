#include "core.h"
// 1 skin 2 light 3 bone, teeth, horn 4 dark 5 iron 6 fur, black hair 7 gold 8 wood 9 moss 10 red paint 11 grey hair 12 white cloth and wax 13 stone
#ifndef WHAT
#define WHAT 0
#endif
#ifndef VIEW
#define VIEW .3f,-.05f,0
#endif
#ifndef SHOT
#define SHOT .6f,0,0
#endif
#ifndef EYES
#define EYES 2
#endif
#ifndef HD
#define HD .35f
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
static float hair(V p,float s,float k){return k*(ridge(v(p.x*s,p.y*s,p.z*s*.28f),3)-.55f);}
static float limb(V p,V a,V b,V c,float r0,float r1,float r2,float k){return U(cap(p,a,b,r0,r1),cap(p,b,c,r1,r2),k);}
static float fingers(V p,V o,V d,V side,float L,float r,float curl){d=nrm(d);side=nrm(side);V dn=nrm(cross(side,d));float q=9;for(int i=0;i<4;i++){V a=add(o,mul(side,(i-1.5f)*r*2.2f)),b=add(a,mul(d,L*.5f)),c=add(add(b,mul(d,L*(.5f-curl*.5f))),mul(dn,L*curl*.6f));q=U(q,limb(p,a,b,c,r,r*.9f,r*.55f,r*.5f),r*.4f);}return q;}
#if WHAT==0 // the troll: nose, moss, an iron collar, and a young fir on his head
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.05f)))-2.0f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float wr=.020f*(fbm(mul(p,7),4)-.45f)+.010f*ridge(mul(p,13),2);
 V h=sub(p,v(0,-.18f,.36f)),k=sx(h);float d=ell(h,v(0,.10f,.10f),v(.46f,.48f,.40f));d=U(d,ell(h,v(0,-.10f,-.20f),v(.44f,.40f,.28f)),.14f);d=U(d,cap(k,v(.06f,-.36f,.16f),v(.36f,-.20f,.17f),.10f,.09f),.08f); // brow
 d=U(d,cap(h,v(0,-.40f,.10f),v(.03f,-.84f,-.20f),.10f,.19f),.09f);d=U(d,ell(h,v(.03f,-.88f,-.27f),v(.18f,.15f,.15f)),.06f);d=U(d,ell(k,v(.15f,-.74f,-.27f),v(.09f,.12f,.08f)),.05f);d=S(d,ell(k,v(.10f,-.86f,-.38f),v(.045f,.06f,.05f)),.02f); // nose
 d=U(d,ell(k,v(.28f,-.30f,-.06f),v(.15f,.15f,.13f)),.08f);d=S(d,ell(k,v(.20f,-.43f,.065f),v(.10f,.12f,.075f)),.04f);
 {V j=sub(h,v(0,-.36f,-.40f));float l=ell(j,v(0,.05f,-.06f),v(.40f,.26f,.15f));d=U(d,l,.08f);d=S(d,ell(j,v(0,-.12f,.045f),v(.33f,.24f,.052f)),.03f);r=mn(r,ell(j,v(0,-.06f,.05f),v(.30f,.20f,.05f)),4);
  for(int i=0;i<5;i++){float x=-.24f+.12f*i;r=mn(r,cap(j,v(x,-.20f+.7f*x*x,-.02f),v(x+.01f,-.23f+.7f*x*x,.04f+.05f*hs(i,3,1)),.034f,.020f),3);}r=mn(r,cap(sx(j),v(.27f,-.13f,-.02f),v(.31f,-.21f,.20f),.045f,.010f),3);}
 r=mn(r,(d-wr)*.8f,1);r=mn(r,sph(k,v(.190f,-.360f,.060f),.066f),2);r=mn(r,sph(k,v(.176f,-.424f,.052f),.020f),4);r=mn(r,(ell(k,v(.195f,-.360f,.120f),v(.115f,.100f,.050f))-wr)*.8f,1);
 for(int s=-1;s<2;s+=2){V e=sub(h,v(.44f*s,.05f,.02f));e.x*=s;e=rY(rZ(e,-.35f),.18f);float a=ell(e,v(.24f,0,.02f),v(.32f,.075f,.16f));a=U(a,ell(e,v(.46f,.0f,.05f),v(.13f,.04f,.05f)),.05f);a=S(a,ell(e,v(.22f,-.07f,.02f),v(.22f,.06f,.09f)),.03f);r=mn(r,(a-wr*.5f)*.8f,1);if(s>0){V q=sub(e,v(.26f,-.02f,-.18f));float R=sqrtf(q.x*q.x+q.z*q.z);r=mn(r,sqrtf(powf(R-.075f,2)+q.y*q.y)-.017f,7);}}
 {float c=ell(h,v(0,.14f,.24f),v(.50f,.50f,.36f))-.10f*ridge(v(p.x*5,p.y*5,p.z*2.2f),4)-.02f*fbm(mul(p,22),2);c=S(c,ell(h,v(0,-.42f,.10f),v(.42f,.34f,.30f)),.08f);r=mn(r,(c+.05f)*.55f,9);float bk=ell(p,v(0,.34f,-.10f),v(.66f,.34f,.80f))-.12f*ridge(v(p.x*5,p.y*5,p.z*1.4f),3);r=mn(r,bk*.55f,9);}
 r=mn(r,(ell(k,v(.40f,-.20f,-.36f),v(.12f,.14f,.30f))-.08f*ridge(v(p.x*9,p.y*9,p.z*2),3)+.03f)*.6f,11);
 // the little fir
 {V t=sub(p,v(-.12f,.02f,.84f));r=mn(r,cap(t,v(0,0,-.1f),v(.02f,0,.70f),.035f,.006f),8);for(int i=0;i<5;i++){float z=.10f+.115f*i,R=.34f-.055f*i;float l=sqrtf(t.x*t.x+t.y*t.y),a=atan2f(t.y,t.x);float c=(l-R*(1-cl((t.z-z)/.24f,0,1)))*.7f+.025f*sinf(a*9+i*2);c=fmaxf(c,z-t.z+.12f*l*0);r=mn(r,(c-.03f*(ridge(mul(p,16),2)-.4f))*.55f,9);}}
 // body, collar, arms and club
 float b=ell(p,v(0,.12f,-.92f),v(.86f,.58f,.86f));b=U(b,ell(m,v(.62f,.10f,-.46f),v(.36f,.34f,.30f)),.18f);b=U(b,ell(p,v(0,-.22f,-1.0f),v(.60f,.46f,.56f)),.14f);r=mn(r,(b-wr*1.4f)*.8f,1);{float f=b-.05f-.07f*ridge(v(p.x*5,p.y*5,p.z*1.6f),4);f=fmaxf(f,p.z+.62f+.16f*sinf(p.x*7)-.15f*fabsf(p.x));r=mn(r,f*.6f,6);}
 {V A=v(-.80f,.02f,-.46f),B=v(-1.06f,-.42f,-.96f),C=v(-.74f,-.86f,-.70f);r=mn(r,(limb(p,A,B,C,.25f,.20f,.15f,.10f)-wr*1.3f)*.8f,1);r=mn(r,(fingers(p,add(C,v(.02f,-.06f,.02f)),v(.75f,-.35f,-.15f),v(0,-.1f,1),.36f,.068f,.75f)-wr*.4f)*.8f,1);r=mn(r,(ell(p,C,v(.18f,.17f,.19f))-wr)*.8f,1);
  V a2=v(-.66f,-1.02f,-1.50f),b2=v(-.50f,-.92f,.36f);float c=cap(p,a2,b2,.10f,.20f)-.05f*ridge(v(p.x*8,p.y*8,p.z*2),3);r=mn(r,(c+.02f)*.65f,8);for(int i=0;i<4;i++){float z=.02f+.10f*i,a=i*1.9f;r=mn(r,cap(p,add(b2,v(0,0,-.40f+z)),add(b2,v(.28f*cosf(a),.28f*sinf(a)-.05f,-.34f+z)),.04f,.006f),5);}}
 {V A=v(.80f,.02f,-.46f),B=v(1.04f,-.34f,-1.0f),C=v(.66f,-.78f,-1.10f);r=mn(r,(limb(p,A,B,C,.25f,.20f,.15f,.10f)-wr*1.3f)*.8f,1);r=mn(r,(fingers(p,add(C,v(-.04f,-.05f,.0f)),v(-.6f,-.6f,-.1f),v(.5f,-.5f,.6f),.42f,.070f,.45f)-wr*.4f)*.8f,1);r=mn(r,(ell(p,C,v(.17f,.18f,.17f))-wr)*.8f,1);}
 r.d*=.62f;return r;}
#elif WHAT==1 // Lussi: she walks on the longest night
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.1f)))-1.9f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);V h=mul(sub(p,v(0,-.04f,.42f)),1/.80f),k=sx(h);
 float d=ell(h,v(0,.08f,.16f),v(.33f,.38f,.38f));d=U(d,ell(h,v(0,-.08f,-.16f),v(.215f,.25f,.29f)),.10f);d=U(d,ell(h,v(0,-.255f,-.37f),v(.075f,.07f,.065f)),.05f);d=U(d,cap(k,v(.20f,-.16f,-.02f),v(.27f,.04f,-.0f),.06f,.05f),.07f);d=S(d,ell(k,v(.125f,-.325f,.075f),v(.090f,.085f,.055f)),.045f);d=S(d,ell(k,v(.205f,-.23f,-.17f),v(.07f,.08f,.12f)),.08f);d=U(d,cap(k,v(.045f,-.305f,.135f),v(.20f,-.24f,.165f),.022f,.018f),.03f);d=U(d,cap(h,v(0,-.295f,.11f),v(0,-.385f,-.095f),.028f,.034f),.035f);d=U(d,ell(k,v(.028f,-.352f,-.105f),v(.024f,.028f,.02f)),.015f);
 r=mn(r,(d-.004f*fbm(mul(h,12),2))*.62f,1);{float l=ell(k,v(.028f,-.300f,-.205f),v(.062f,.045f,.020f));l=fminf(l,ell(h,v(0,-.298f,-.242f),v(.066f,.042f,.022f)));r=mn(r,l*.62f,10);}
 r=mn(r,sph(k,v(.120f,-.262f,.073f),.060f)*.62f,EYES);r=mn(r,sph(k,v(.118f,-.316f,.073f),.018f)*.62f,4);{float a=ell(k,v(.120f,-.272f,.098f),v(.076f,.062f,.040f));r=mn(r,a*.62f,1);}
 // hair: straight down on both sides
 {float w=.030f*sinf(p.x*3+p.z*5);V q=v(p.x+w,p.y,p.z);V qm=sx(q);float a=ell(h,v(0,.13f,.20f),v(.385f,.41f,.385f));a=S(a,ell(h,v(0,-.36f,.0f),v(.245f,.34f,.36f)),.05f);a*=.8f;float t=cap(qm,v(.27f,.06f,.42f),v(.46f,-.06f,-1.15f),.13f,.20f);t=U(t,cap(qm,v(.24f,-.04f,.24f),v(.27f,-.34f,-.80f),.07f,.10f),.06f);a=U(a,t,.10f);a-=.030f*(ridge(v(q.x*17,q.y*17,q.z*1.1f),3)-.55f);r=mn(r,a*.6f,6);}
 // the crown: lingon twigs and seven candles
 {V c=sub(h,v(0,.08f,.36f));c=rX(c,-.12f);float R=sqrtf(c.x*c.x+c.y*c.y),a=atan2f(c.y,c.x);float t=sqrtf(powf(R-.365f,2)+c.z*c.z)-.036f-.012f*sinf(a*18+c.z*60);r=mn(r,t*.6f,8);float A=roundf(a/.1745f)*.1745f;for(int j=-1;j<2;j++){float b=A+j*.1745f;V o=v(.375f*cosf(b),.375f*sinf(b),.0f);float up=(hs((int)(b*20),1,1)-.4f)*.16f;V e=add(o,v(.10f*cosf(b+.4f),.10f*sinf(b+.4f),up));V q=sub(c,mul(add(o,e),.5f));V dr=nrm(sub(e,o));float al=dot(q,dr);V pe=sub(q,mul(dr,al));float lf=len(v(al/.07f,len(pe)/.022f,0))-1;r=mn(r,lf*.018f,9);if(((int)roundf(b/.1745f))%3==0)r=mn(r,sph(c,add(o,v(.03f*cosf(b),.03f*sinf(b),-.045f)),.026f)*.7f,10);}
  for(int i=0;i<7;i++){float b=-1.5708f+(i-3)*.60f;V o=v(.355f*cosf(b),.355f*sinf(b),.02f);float H=.26f+.05f*hs(i,2,2);r=mn(r,(cap(c,o,add(o,v(0,0,H)),.034f,.031f)-.004f*sinf(c.z*50+i))*.7f,12);r=mn(r,cap(c,add(o,v(.02f,-.03f,H-.02f)),add(o,v(.02f,-.03f,H-.12f)),.012f,.017f)*.7f,12);V f=add(o,v(0,0,H+.095f));r=mn(r,U(ell(c,f,v(.028f,.028f,.060f)),cap(c,f,add(f,v(.008f,0,.11f)),.016f,.003f),.02f)*.7f,2);}}
 r=mn(r,cap(h,v(0,.03f,-.25f),v(0,.06f,-.62f),.125f,.14f)*.62f,1);
 float f=.030f*FOLD(p,11,1.2f)+.014f*FOLD(p,23,-2.f);float b=ell(p,v(0,.12f,-1.05f),v(.62f,.38f,.98f))-f;b=U(b,ell(m,v(.40f,.10f,-.30f),v(.26f,.24f,.17f)),.14f);float nk=ell(p,v(0,-.24f,-.05f),v(.24f,.26f,.22f));r=mn(r,S(b,nk,.02f)*.8f,12);r=mn(r,ell(p,v(0,.10f,-.55f),v(.40f,.27f,.46f)),1);r=mn(r,(fabsf(p.z+.78f+.05f*p.x)>.055f?9:b-.022f),10);{V q=sub(p,v(.10f,-.36f,-.80f));q=rY(q,.12f);r=mn(r,boxd(q,v(0,-.02f,-.32f),v(.07f,.015f,.34f),.01f),10);}
 for(int s=-1;s<2;s+=2){V A=v(.56f*s,.06f,-.36f),B=v(.68f*s,-.34f,-.92f),C=v(.14f*s,-.72f,-.64f);r=mn(r,(U(cap(p,A,B,.17f,.17f),cap(p,B,add(C,v(.14f*s,.12f,-.05f)),.17f,.19f),.08f)-f*.6f)*.8f,12);r=mn(r,cap(p,add(C,v(.12f*s,.11f,-.02f)),C,.055f,.05f),1);r=mn(r,(fingers(p,C,v(-.8f*s,-.25f,.2f),v(0,-.2f,1),.24f,.030f,.6f))*.8f,1);}
 {V c=v(0,-.80f,-.62f);r=mn(r,cap(p,add(c,v(0,0,-.14f)),add(c,v(0,0,.26f)),.052f,.048f),12);r=mn(r,ell(p,add(c,v(0,0,.38f)),v(.036f,.036f,.09f)),2);}
 r.d*=.62f;return r;}
#elif WHAT==2 // Näcken, in the stream with his fiddle
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.1f)))-1.9f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);
 float b=ell(p,v(0,.06f,-.62f),v(.40f,.25f,.60f));b=U(b,ell(m,v(.40f,.04f,-.14f),v(.21f,.19f,.17f)),.14f);b=U(b,ell(m,v(.18f,-.10f,-.24f),v(.20f,.13f,.15f)),.07f);for(int i=0;i<4;i++)b=U(b,cap(m,v(.05f,-.17f,-.46f-.08f*i),v(.30f,-.06f,-.52f-.08f*i),.022f,.018f),.05f);b=U(b,cap(p,v(0,.04f,-.10f),v(-.06f,-.06f,.22f),.11f,.10f),.08f);
 V h=rZ(rY(sub(p,v(-.10f,-.12f,.46f)),.30f),-.25f),k=sx(h);h=mul(h,1/.86f);k=mul(k,1/.86f);float d=ell(h,v(0,.06f,.10f),v(.25f,.29f,.28f));d=U(d,ell(h,v(0,-.08f,-.13f),v(.17f,.20f,.22f)),.09f);d=U(d,cap(h,v(0,-.24f,.08f),v(0,-.36f,-.08f),.026f,.036f),.04f);d=S(d,ell(k,v(.095f,-.27f,.045f),v(.066f,.08f,.045f)),.04f);d=S(d,ell(k,v(.16f,-.20f,-.13f),v(.055f,.08f,.09f)),.05f);d=S(d,ell(h,v(0,-.28f,-.175f),v(.065f,.05f,.014f)),.012f);r=mn(r,d*.8f,1);r=mn(r,sph(k,v(.090f,-.225f,.045f),.042f)*.8f,2);
 {float a=ell(h,v(0,.09f,.14f),v(.31f,.32f,.30f));a=S(a,ell(h,v(.05f,-.36f,-.02f),v(.13f,.30f,.27f)),.05f);V q=p;q.x+=.04f*sinf(p.z*6);float t=cap(sx(add(q,v(.10f,0,0))),v(.22f,.0f,.42f),v(.30f,-.06f,-.40f),.09f,.03f);t=U(t,cap(add(q,v(.10f,0,0)),v(-.10f,-.22f,.56f),v(-.20f,-.30f,-.06f),.06f,.012f),.05f);a=U(a,t,.08f);a-=.035f*(ridge(v(p.x*15,p.y*15,p.z*1.6f),3)-.5f);r=mn(r,a*.6f,6);}
 {V A=v(.46f,.02f,-.12f),B=v(.80f,-.40f,-.42f),C=v(.62f,-.88f,-.02f);b=fminf(b,9);r=mn(r,limb(p,A,B,C,.125f,.085f,.055f,.05f),1);r=mn(r,fingers(p,C,v(-.3f,-.4f,.7f),v(.7f,-.5f,-.1f),.20f,.024f,.8f),1);
  // fiddle: from the chin out to the left hand
  V o=v(.13f,-.34f,.17f),t=add(C,v(-.04f,.02f,.10f));V x=nrm(sub(t,o)),y=nrm(cross(v(0,0,1),x)),z=cross(x,y);V q=sub(p,o);float u=dot(q,x),w=dot(q,y),e=dot(q,z);V f=v(u,w,e);float g=ell(f,v(.02f,0,0),v(.16f,.135f,.06f));g=U(g,ell(f,v(.27f,0,0),v(.13f,.105f,.055f)),.03f);g=S(g,sph(v(f.x,fabsf(f.y),0),v(.16f,.165f,0),.065f),.015f);g=fmaxf(g,fabsf(e)-.042f);r=mn(r,g*.7f,8);r=mn(r,cap(f,v(.10f,0,.055f),v(.80f,0,.045f),.018f,.016f),4);r=mn(r,cap(f,v(.80f,0,.04f),v(.90f,0,-.02f),.03f,.022f),8);for(int s=-1;s<2;s+=2)r=mn(r,cap(f,v(.10f,.05f*s,.05f),v(.20f,.045f*s,.05f),.009f,.009f),4);
  V a2=v(-.46f,.02f,-.12f),b2=v(-.78f,-.42f,-.20f),c2=v(-.40f,-.74f,.12f);r=mn(r,limb(p,a2,b2,c2,.125f,.085f,.055f,.05f),1);r=mn(r,fingers(p,c2,v(.6f,-.3f,.2f),v(.2f,-.6f,.4f),.18f,.024f,.6f),1);V b3=add(o,add(mul(x,.17f),mul(z,.075f)));V s1=add(c2,v(.05f,-.04f,.03f));V dr=nrm(sub(b3,s1));r=mn(r,cap(p,s1,add(b3,mul(dr,.55f)),.013f,.009f),8);}
 r=mn(r,b-.004f*fbm(mul(p,14),2),1);
 {float R=sqrtf(p.x*p.x+p.y*p.y);float w=p.z+.98f+.05f*sinf(R*14)*expf(-R*.8f)+.05f*(noise(v(p.x*4,p.y*6,0))-.5f);w=fmaxf(w,R-1.5f);w=fmaxf(w,-1.3f-p.z);r=mn(r,w*.7f,5);}
 for(int i=0;i<7;i++){float a=i*.9f+.3f,R=.95f+.25f*hs(i,1,1);V o=v(R*cosf(a),R*sinf(a)*.8f,-1.0f);r=mn(r,ell(p,o,v(.17f,.15f,.025f)),9);if(i%3==1)r=mn(r,ell(p,add(o,v(0,0,.05f)),v(.07f,.07f,.06f)),12);}
 r.d*=.66f;return r;}
#elif WHAT==3 // the wolf, whole, on the prowl
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(1.7f,.7f,1.0f),0);if(bd>.4f){r.d=bd;return r;} // walks towards -x
 float f=.085f*(ridge(v(p.x*4.0f+p.z*3,p.y*9,p.z*8),4)-.52f);V m=p;m.y=fabsf(p.y);
 float b=ell(p,v(-.38f,0,.12f),v(.46f,.25f,.35f));b=U(b,ell(p,v(.22f,0,.16f),v(.62f,.21f,.26f)),.15f);b=U(b,ell(p,v(.62f,0,.12f),v(.32f,.22f,.30f)),.12f);b=U(b,cap(p,v(-.60f,0,.22f),v(-.98f,-.04f,.28f),.31f,.24f),.14f);
 V h=rY(rZ(sub(p,v(-1.10f,-.06f,.32f)),HD),-.18f);V k=h;k.y=fabsf(h.y);float hd=ell(h,v(0,0,0),v(.24f,.20f,.19f));hd=U(hd,cap(h,v(-.14f,0,-.03f),v(-.50f,0,-.09f),.110f,.058f),.07f);hd=U(hd,cap(k,v(-.10f,.06f,.08f),v(-.22f,.05f,.02f),.05f,.04f),.05f);hd=S(hd,cap(h,v(-.20f,0,-.125f),v(-.56f,0,-.135f),.030f,.030f),.02f);b=U(b,hd,.10f);float jaw=cap(h,v(-.10f,0,-.15f),v(-.38f,0,-.235f),.075f,.045f);b=U(b,jaw,.04f);
 for(int s=0;s<2;s++){V e=sub(k,v(.06f,.12f,.14f));float ea=cap(e,v(0,0,0),v(.10f,.05f,.24f),.075f,.008f);b=U(b,ea,.03f);}
 // legs: a step
 static const float L[4][9]={{-.50f,-.05f,-.62f,-.42f,-.78f,-.86f,-.17f,0,0},{-.42f,-.05f,-.30f,-.40f,-.14f,-.84f,.17f,0,0},{.70f,-.02f,.56f,-.38f,.80f,-.86f,-.15f,.12f,-.58f},{.74f,-.02f,.86f,-.38f,1.18f,-.80f,.15f,.12f,-.58f}};
 for(int i=0;i<4;i++){const float*q=L[i];V a=v(q[0],q[6],q[1]),b0=v(q[2],q[6],q[3]),c=v(q[4],q[6],q[5]);float l;if(i<2)l=limb(p,a,b0,c,.17f,.070f,.040f,.06f);else{V k2=v(q[2]+.30f,q[6],q[3]-.10f);l=U(cap(p,a,b0,.22f,.11f),cap(p,b0,k2,.10f,.062f),.05f);l=U(l,cap(p,k2,c,.060f,.050f),.03f);}l=U(l,ell(p,add(c,v(-.07f,0,-.02f)),v(.095f,.058f,.036f)),.03f);b=U(b,l,.06f);}
 b=U(b,limb(p,v(.88f,0,.22f),v(1.20f,.02f,.02f),v(1.42f,.05f,-.38f),.10f,.13f,.03f,.08f),.08f);
 float sn=cl((-.16f-h.x)*8,0,1)*(p.x<-.9f);r=mn(r,(b-f*(1-.8f*sn))*.62f,p.z+.2f*sinf(p.x*3)<-.10f-.1f*noise(mul(p,5))||sn>.6f?11:6);
 r=mn(r,sph(k,v(-.165f,.088f,.062f),.034f)*.62f,2);r=mn(r,sph(h,v(-.565f,0,-.055f),.040f)*.62f,4);r=mn(r,cap(h,v(-.14f,0,-.15f),v(-.42f,0,-.155f),.050f,.030f)*.62f,4);for(int i=0;i<5;i++){float x=-.24f-.055f*i;V o=v(x,.050f-.004f*i,-.110f);r=mn(r,cap(k,o,add(o,v(0,0,-.055f-.03f*(i==3))),.014f,.003f)*.62f,3);o.z=-.185f;r=mn(r,cap(k,o,add(o,v(0,0,.045f+.03f*(i==4))),.012f,.003f)*.62f,3);}
 r.d*=.66f;return r;}
#elif WHAT==4 // the church grim: the first to be buried there was a ram
D map(V p){D r={9,0};float bd=len(sub(p,v(0,.05f,-.05f)))-1.9f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);V h=rX(sub(p,v(0,-.16f,.36f)),.18f),k=sx(h);
 float d=ell(h,v(0,.10f,.14f),v(.27f,.32f,.28f));d=U(d,cap(h,v(0,-.06f,.10f),v(0,-.40f,-.42f),.22f,.115f),.10f);d=U(d,cap(k,v(.12f,-.12f,.16f),v(.23f,.0f,.13f),.08f,.07f),.05f);d=S(d,ell(k,v(.185f,-.15f,.03f),v(.065f,.09f,.065f)),.03f);d=S(d,cap(k,v(.05f,-.51f,-.40f),v(.085f,-.46f,-.33f),.028f,.016f),.015f);d=S(d,cap(k,v(0,-.52f,-.49f),v(.10f,-.38f,-.44f),.014f,.010f),.015f);float bone=cl((h.z+.36f+.4f*noise(mul(p,3)))*4,0,1);(void)bone;float sk=noise(add(mul(p,2.6f),v(5,1,9)));r=mn(r,(d-.03f*(ridge(v(p.x*9,p.y*9,p.z*4),3)-.5f)*(sk>.52f?.15f:1))*.7f,sk>.52f&&h.y<.05f?3:6);r=mn(r,sph(k,v(.178f,-.135f,.03f),.055f)*.7f,2);
 // horns: a spiral on each side
 {float q=9;V a=v(.13f,.02f,.32f);for(int i=1;i<=26;i++){float t=i/26.f,g=1.75f-t*7.6f,R=.40f-.25f*t;V b=v(.20f+.06f*t+.20f*sinf(t*2.2f),.16f-R*cosf(g)*.80f,.10f+R*sinf(g)*1.12f);b.x+=.16f*t;float w=.135f*(1-.9f*t)+.008f;q=fminf(q,cap(k,a,b,w+.004f,w));a=b;}q-=.012f*sinf(atan2f(k.z-.12f,k.y-.14f)*34);r=mn(r,q*.6f,3);}
 {V e=rY(sub(k,v(.24f,.12f,.08f)),.5f);r=mn(r,(ell(e,v(.16f,0,0),v(.20f,.05f,.075f))-.02f*ridge(mul(p,9),2))*.7f,6);}
 float w=.16f*(ridge(v(p.x*5,p.y*5,p.z*2.2f),4)-.50f)+.03f*cl(cells(mul(p,9)),0,.6f);float b=ell(p,v(0,.36f,-.55f),v(.56f,.66f,.72f));b=U(b,cap(p,v(0,.12f,.22f),v(0,.02f,-.50f),.25f,.36f),.14f);r=mn(r,(b-w)*.55f,6);r=mn(r,(ell(p,v(0,-.42f,-.42f),v(.10f,.10f,.30f))-.06f*ridge(v(p.x*9,p.y*9,p.z*2),3))*.6f,11);
 for(int s=-1;s<2;s+=2)r=mn(r,limb(p,v(.32f*s,-.10f,-.85f),v(.33f*s,-.30f,-1.25f),v(.32f*s,-.16f,-1.6f),.17f,.10f,.08f,.05f)-w*.2f,6);
 {V c=sub(p,v(0,-.44f,-.30f));float R=len(v(c.x,0,c.z+.12f));(void)R;r=mn(r,cap(c,v(0,-.04f,-.18f),v(0,-.05f,-.42f),.010f,.010f),5);V q=sub(c,v(0,-.06f,-.52f));float l=ell(q,v(0,0,0),v(.095f,.095f,.11f));l=fmaxf(l,-.07f-q.z);r=mn(r,l,7);r=mn(r,sph(q,v(0,0,-.085f),.032f),5);}
 r.d*=.62f;return r;}
#elif WHAT==5 // the mare, on somebody's chest
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.2f)))-1.8f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);
 float b=cap(p,v(0,.22f,-.62f),v(0,.10f,-.10f),.27f,.25f);b=U(b,ell(m,v(.26f,.04f,.02f),v(.17f,.16f,.13f)),.10f);for(int i=0;i<4;i++)b=U(b,cap(m,v(.03f,-.16f+.03f*i,-.16f-.09f*i),v(.23f,-.03f+.03f*i,-.19f-.09f*i),.020f,.016f),.045f);
 V h=rX(sub(p,v(0,-.30f,.26f)),-.05f);h=rY(h,.22f);V k=sx(h);float d=ell(h,v(0,.06f,.08f),v(.24f,.29f,.26f));d=U(d,ell(h,v(0,-.09f,-.13f),v(.15f,.18f,.20f)),.08f);d=S(d,ell(k,v(.095f,-.235f,.035f),v(.075f,.08f,.060f)),.03f);d=S(d,ell(h,v(0,-.255f,-.185f),v(.075f,.10f,.060f)),.02f);d=U(d,cap(h,v(0,-.22f,.05f),v(0,-.29f,-.06f),.018f,.024f),.03f);b=U(b,cap(p,v(0,-.02f,.06f),v(0,-.20f,.18f),.11f,.09f),.06f);r=mn(r,d*.8f,1);r=mn(r,sph(k,v(.092f,-.205f,.035f),.046f)*.8f,2);r=mn(r,teeth(h,.070f,.10f,-.14f,-.150f,4,.045f,-1,.9f,.012f)*.8f,3);r=mn(r,ell(h,v(0,-.17f,-.18f),v(.06f,.07f,.06f)),4);
 {V q=p;q.x+=.06f*sinf(p.z*5+1);float a=ell(h,v(0,.10f,.13f),v(.31f,.33f,.28f));a=S(a,ell(h,v(0,-.34f,-.02f),v(.17f,.30f,.27f)),.05f);float t=cap(sx(q),v(.22f,-.16f,.28f),v(.42f,-.34f,-.95f),.10f,.05f);t=U(t,cap(q,v(0,.14f,.30f),v(0,.52f,-.9f),.24f,.22f),.1f);a=U(a,t,.08f)-.05f*(ridge(v(p.x*13,p.y*13,p.z*1.3f),3)-.5f);r=mn(r,a*.55f,6);}
 b=fminf(b,9);for(int s=-1;s<2;s+=2){V K=v(.52f*s,-.52f,-.40f),A=v(.18f*s,.20f,-.72f),F=v(.40f*s,-.36f,-1.02f);b=U(b,limb(p,A,K,F,.14f,.085f,.05f,.05f),.05f);b=fminf(b,ell(p,add(F,v(.02f*s,-.12f,-.02f)),v(.075f,.17f,.045f)));V S0=v(.30f*s,.02f,.02f),E=v(.66f*s,-.30f,-.26f),H=v(.24f*s,-.86f,-.84f);b=U(b,limb(p,S0,E,H,.085f,.058f,.040f,.04f),.05f);b=fminf(b,fingers(p,H,v(-.35f*s,-.8f,-.35f),v(1,.1f,0),.36f,.024f,.35f));}
 r=mn(r,b-.006f*fbm(mul(p,13),2),1);
 {float w=ell(p,v(0,-.10f,-1.32f),v(1.45f,.78f,.32f));w=U(w,ell(p,v(-.95f,-.1f,-1.12f),v(.36f,.40f,.20f)),.2f);w-=.05f*(ridge(v(p.x*2.2f+p.y,p.y*3,p.z*3),3)-.5f)+.02f*sinf(p.x*9+4*p.y);r=mn(r,w*.7f,12);}
 r.d*=.64f;return r;}
#elif WHAT==6 // the rider and his horse with eight legs
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(1.8f,.8f,1.5f),0);if(bd>.4f){r.d=bd;return r;} // gallops towards -x
 V o=p;float b=ell(p,v(-.34f,0,-.10f),v(.44f,.27f,.33f));b=U(b,ell(p,v(.18f,0,-.12f),v(.62f,.25f,.28f)),.16f);b=U(b,ell(p,v(.62f,0,-.06f),v(.36f,.27f,.33f)),.12f);b=U(b,cap(p,v(-.54f,0,.02f),v(-1.02f,0,.48f),.25f,.13f),.12f);
 V h=sub(p,v(-1.08f,0,.52f));h=rY(h,.55f);V k=v(h.x,fabsf(h.y),h.z);float hd=cap(h,v(.04f,0,.02f),v(-.42f,0,-.02f),.135f,.075f);hd=U(hd,ell(h,v(-.42f,0,-.03f),v(.085f,.075f,.085f)),.04f);hd=S(hd,cap(h,v(-.36f,0,-.085f),v(-.56f,0,-.075f),.016f,.016f),.01f);b=U(b,hd,.08f);b=U(b,cap(k,v(.08f,.07f,.10f),v(.10f,.09f,.27f),.045f,.006f),.02f);
 static const float F[4][6]={{-.86f,-.34f,-1.18f,-.52f,-1.36f,-.82f},{-.76f,-.46f,-.98f,-.76f,-1.22f,-1.02f},{-.62f,-.52f,-.62f,-.84f,-.86f,-1.12f},{-.44f,-.54f,-.24f,-.80f,-.42f,-1.08f}},H[4][6]={{.98f,-.44f,1.30f,-.46f,1.62f,-.66f},{.82f,-.52f,1.18f,-.72f,1.44f,-.98f},{.60f,-.56f,.92f,-.82f,1.04f,-1.14f},{.40f,-.54f,.62f,-.86f,.60f,-1.18f}};
 for(int i=0;i<4;i++){float y=(i%2?-.17f:.13f)+(i>1?-.05f:0);V a=v(-.44f,y,-.18f);const float*q=F[i];float l=limb(p,a,v(q[0],y,q[1]),v(q[2],y,q[3]),.14f,.072f,.045f,.05f);l=U(l,cap(p,v(q[2],y,q[3]),v(q[4],y,q[5]),.044f,.036f),.02f);l=U(l,cap(p,v(q[4],y,q[5]),v(q[4]-.05f,y,q[5]-.06f),.05f,.062f),.02f);b=U(b,l,.05f);q=H[i];a=v(.70f,y,-.16f);l=limb(p,a,v(q[0],y,q[1]),v(q[2],y,q[3]),.18f,.075f,.045f,.05f);l=U(l,cap(p,v(q[2],y,q[3]),v(q[4],y,q[5]),.044f,.036f),.02f);l=U(l,cap(p,v(q[4],y,q[5]),v(q[4]+.05f,y,q[5]-.06f),.05f,.062f),.02f);b=U(b,l,.05f);}
 r=mn(r,b-.008f*fbm(mul(p,10),3),11);r=mn(r,sph(k,v(-.10f,.115f,.05f),.030f),2);r=mn(r,sph(k,v(-.46f,.05f,-.01f),.018f),4);
 {float q=9;for(int i=0;i<9;i++){float t=i/8.f;V a=v(-1.0f+.46f*t,0,.72f-.50f*t);V c=add(a,v(.36f+.1f*hs(i,1,1),.05f*(i%3-1),.10f-.14f*hs(i,2,1)));q=U(q,limb(p,a,add(mul(add(a,c),.5f),v(0,0,.05f)),c,.055f,.045f,.006f,.02f),.03f);}for(int i=0;i<6;i++){V a=v(.92f,0,.10f),c=v(1.70f,.06f*(i%3-1),.22f-.13f*i);q=U(q,limb(p,a,add(mul(add(a,c),.5f),v(0,0,.12f)),c,.06f,.06f,.008f,.02f),.03f);}r=mn(r,q*.8f,12);}
 // the rider
 V s=v(.10f,0,.26f);float t=cap(p,v(.12f,0,.20f),v(-.02f,0,.74f),.20f,.22f);t=U(t,ell(p,v(-.03f,0,.76f),v(.20f,.32f,.15f)),.08f);for(int g=-1;g<2;g+=2)t=U(t,limb(p,v(.10f,.12f*g,.18f),v(-.24f,.30f*g,.02f),v(-.06f,.31f*g,-.40f),.13f,.10f,.07f,.05f),.05f);r=mn(r,t-.015f*sinf(p.z*20),6);(void)s;(void)o;
 {float u=cl((p.x-.02f)/1.2f,0,1);V q=p;q.z+=.10f*sinf(p.x*7+1)*u+.05f*sinf(p.y*9);float w=.24f+.24f*u;float c=fmaxf(fabsf(q.y)-w,fmaxf(fabsf(q.z-.66f+.62f*u*0+.30f*u)-.30f-.18f*u,fmaxf(-.02f-p.x,p.x-1.28f+.10f*sinf(p.z*14))));float sheet=fabsf(q.y+.10f*sinf(p.z*8+p.x*5))-.035f;c=fmaxf(c,sheet);r=mn(r,c*.45f,6);}
 V e=sub(p,v(-.08f,0,1.02f));r=mn(r,ell(e,v(0,0,0),v(.13f,.12f,.15f)),1);r=mn(r,ell(e,v(.05f,0,.03f),v(.15f,.145f,.17f)),6);{float R=sqrtf(e.x*e.x+e.y*e.y);float br=fmaxf(R-.27f,fabsf(e.z-.07f+.10f*e.x)-.016f);br=fminf(br,(R-.14f*(1-cl((e.z-.07f)/.24f,0,1)*.6f))*.9f>fmaxf(.07f-e.z,e.z-.26f)?(R-.14f*(1-cl((e.z-.07f)/.24f,0,1)*.6f))*.9f:fmaxf(.07f-e.z,e.z-.26f));r=mn(r,br*.8f,4);}
 r=mn(r,limb(e,v(-.09f,0,-.08f),v(-.17f,0,-.20f),v(-.06f,.02f,-.44f),.075f,.07f,.01f,.04f)-.02f*ridge(v(p.x*20,p.y*20,p.z*3),2),12);r=mn(r,sph(e,v(-.115f,-.05f,.0f),.024f),2);
 {V a=v(.02f,-.28f,.80f),b2=v(-.10f,-.44f,.56f),c=v(-.40f,-.42f,.74f);r=mn(r,limb(p,a,b2,c,.10f,.08f,.05f,.04f),6);r=mn(r,sph(p,c,.062f),1);V d=nrm(v(-1,0,-.10f));r=mn(r,cap(p,add(c,mul(d,-.80f)),add(c,mul(d,.95f)),.018f,.018f),8);V t2=sub(p,add(c,mul(d,1.02f)));float al=dot(t2,d);V pe=sub(t2,mul(d,al));r=mn(r,fmaxf(len(v(pe.x*0+pe.z,pe.y*2.6f,0))-.055f*(1-cl((al+.05f)/.24f,0,1)),fabsf(al-.07f)-.13f)*.6f,5);}
 r.d*=.62f;return r;}
#elif WHAT==7 // the forest woman, turning round
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.2f)))-1.9f;if(bd>.3f){r.d=bd;return r;}V m=sx(p); // her back is towards us
 float a=atan2f(p.x,-p.y);float b=ell(p,v(0,0,-.34f),v(.30f,.21f,.46f));b=U(b,ell(m,v(.30f,.02f,-.0f),v(.16f,.15f,.12f)),.12f);b=U(b,ell(p,v(0,.0f,-.80f),v(.33f,.27f,.30f)),.16f);
 float hollow=ell(p,v(.02f,-.20f,-.36f),v(.16f,.20f,.34f));float bark=.030f*(ridge(v(p.x*9+noise(mul(p,3)),p.y*9,p.z*1.6f),3)-.5f);b-=bark*cl(1.2f-fabsf(p.x)*2.2f,0,1);float rim=fabsf(hollow)-.035f;b=U(b,fmaxf(rim,b-.05f),.03f);b=S(b,hollow,.02f);r=mn(r,b*.75f,hollow<.10f?8:1);r=mn(r,ell(p,v(.02f,-.02f,-.36f),v(.13f,.10f,.30f)),4);r=mn(r,sph(p,v(.04f,-.08f,-.28f),.016f),2);r=mn(r,sph(p,v(-.03f,-.09f,-.46f),.012f),2);
 {float w=cl((-p.z-.70f)/1.0f,0,1);float f=.05f*sinf(a*8+p.z*2)+.02f*sinf(a*19);float s=len(v(p.x,p.y*1.1f,0))-(.30f+.34f*w)-f*(.3f+w);s=fmaxf(s,p.z+.74f+.05f*sinf(a*3));r=mn(r,fmaxf(s,-1.75f-p.z)*.75f,9);}
 V h=rZ(sub(p,v(.02f,-.02f,.42f)),-1.30f);h=mul(h,1/.84f);V k=sx(h);float d=ell(h,v(0,.06f,.10f),v(.26f,.30f,.29f));d=U(d,ell(h,v(0,-.08f,-.13f),v(.17f,.20f,.22f)),.09f);d=U(d,cap(h,v(0,-.24f,.08f),v(0,-.335f,-.075f),.022f,.028f),.035f);d=S(d,ell(k,v(.095f,-.275f,.045f),v(.066f,.07f,.040f)),.035f);d=U(d,ell(k,v(.02f,-.27f,-.185f),v(.045f,.035f,.016f)),.012f);r=mn(r,d*.7f,1);r=mn(r,sph(k,v(.090f,-.225f,.045f),.040f)*.7f,2);r=mn(r,cap(p,v(.01f,.0f,.02f),v(.02f,.0f,.30f),.085f,.080f),1);
 {V q=p;q.x+=.06f*sinf(p.z*4+1);float g=ell(h,v(0,.10f,.13f),v(.295f,.30f,.30f));g=S(g,ell(h,v(0,-.36f,-.04f),v(.19f,.32f,.27f)),.04f);float t=U(cap(q,v(-.14f,-.02f,.44f),v(-.40f,-.10f,.05f),.17f,.13f),cap(q,v(-.40f,-.10f,.05f),v(-.44f,-.20f,-.98f),.13f,.03f),.12f);t=U(t,cap(q,v(-.22f,-.10f,.30f),v(-.27f,-.24f,-.62f),.07f,.015f),.05f);t=U(t,cap(q,v(-.46f,.0f,-.1f),v(-.62f,-.10f,-.80f),.07f,.012f),.05f);g=U(g,t,.12f)-.055f*(ridge(v(q.x*13,q.y*13,p.z*1.1f),3)-.5f);r=mn(r,g*.55f,14);}
 for(int s=-1;s<2;s+=2){V A=v(.38f*s,.0f,-.0f),B=v((s>0?.70f:.62f)*s,s>0?-.10f:.0f,s>0?-.40f:-.42f),C=v((s>0?.96f:.46f)*s,s>0?-.34f:-.26f,s>0?-.10f:-.80f);r=mn(r,limb(p,A,B,C,.095f,.065f,.040f,.05f),1);r=mn(r,fingers(p,C,s>0?v(.5f,-.3f,.6f):v(.2f,-.2f,-.8f),s>0?v(.6f,.2f,-.5f):v(1,0,0),.20f,.020f,.3f),1);}
 {float q=9;V o=v(0,-.26f,-.78f);for(int i=1;i<=14;i++){float t=i/14.f;V c=v(.62f*sinf(t*2.6f),-.30f-.22f*t,-.78f-.62f*t+.55f*t*t*t);q=U(q,cap(p,o,c,.040f-.016f*t,.040f-.016f*t),.02f);o=c;}r=mn(r,q,1);r=mn(r,(ell(p,add(o,v(.02f,0,-.02f)),v(.075f,.07f,.13f))-.03f*ridge(v(p.x*20,p.y*20,p.z*4),2))*.7f,14);}
 r.d*=.64f;return r;}
#elif WHAT==8 // a rune stone
static float strip(float x,float z,float*al){static const float S[][2]={{-0.020f,-0.620f},{-0.122f,-0.647f},{-0.215f,-0.638f},{-0.299f,-0.601f},{-0.370f,-0.541f},{-0.427f,-0.465f},{-0.468f,-0.380f},{-0.493f,-0.291f},{-0.505f,-0.198f},{-0.508f,-0.104f},{-0.504f,-0.009f},{-0.497f,0.085f},{-0.489f,0.179f},{-0.476f,0.272f},{-0.455f,0.362f},{-0.424f,0.450f},{-0.381f,0.534f},{-0.325f,0.612f},{-0.258f,0.678f},{-0.179f,0.731f},{-0.090f,0.765f},{0.004f,0.779f},{0.099f,0.771f},{0.188f,0.740f},{0.267f,0.689f},{0.334f,0.621f},{0.389f,0.542f},{0.427f,0.455f},{0.453f,0.365f},{0.468f,0.272f},{0.476f,0.179f},{0.481f,0.086f},{0.483f,-0.005f},{0.481f,-0.095f},{0.469f,-0.186f},{0.444f,-0.280f},{0.402f,-0.377f},{0.342f,-0.466f},{0.269f,-0.517f},{0.187f,-0.502f},{0.116f,-0.430f},{0.085f,-0.339f},{0.096f,-0.246f},{0.137f,-0.155f},{0.195f,-0.074f},{0.254f,0.002f},{0.295f,0.081f},{0.302f,0.171f},{0.274f,0.263f},{0.216f,0.345f},{0.135f,0.403f},{0.041f,0.428f},{-0.051f,0.416f},{-0.131f,0.367f},{-0.191f,0.290f},{-0.226f,0.198f},{-0.230f,0.100f},{-0.205f,0.008f},{-0.149f,-0.071f},{-0.070f,-0.133f},{0.007f,-0.187f},{0.053f,-0.245f},{0.040f,-0.319f},{-0.060f,-0.420f}};float d=9;for(int i=0;i<63;i++){V a=v(S[i][0],0,S[i][1]),b=v(S[i+1][0],0,S[i+1][1]),q=sub(v(x,0,z),a),e=sub(b,a);float h=cl(dot(q,e)/dot(e,e),0,1),k=len(sub(q,mul(e,h)));if(k<d){d=k;*al=i+h;*(al+1)=(q.x*e.z-q.z*e.x)/len(e);}}return d;}
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0),v(1.1f,.6f,1.4f),0);if(bd>.3f){r.d=bd;return r;}float w=.66f-.10f*p.z*p.z-.05f*p.z+.04f*noise(mul(p,3));float s=fmaxf(fabsf(p.x+.03f*p.z)-w,fmaxf(fabsf(p.y)-.17f,p.z-1.02f+.35f*p.x*p.x+.1f*p.x));s=fmaxf(s,-1.05f-p.z);s=U(s,ell(p,v(0,0,0),v(.6f,.17f,.98f)),.10f)-.03f-.05f*(fbm(mul(p,3.5f),4)-.45f)-.02f*ridge(mul(p,9),2);
 float al[2];float t=strip(p.x,p.z,al);float band=fabsf(t-.075f)-.016f;float gr=.03f*cl(1-fmaxf(band,0)/.012f,0,1);
 {float best=9;float u=al[0]*1.05f,ci=floorf(u),cf=(u-ci-.5f)*.052f,y=al[1];float k=hs((int)ci,5,2);best=fabsf(cf+.012f);float br=k<.3f?fabsf(cf-.4f*y-.004f):k<.6f?fmaxf(fabsf(cf-.7f*(y-.03f)),-(cf+.012f)):k<.8f?fabsf(cf-.016f):fmaxf(fabsf(fabsf(y-.012f)*.9f+cf-.018f),-(cf+.012f));best=fminf(best,br);if(t>.052f)best=9;gr=fmaxf(gr,.028f*cl(1-fmaxf(best-.007f,0)/.008f,0,1));if(p.y<0&&(best<.012f||band<.004f)){r=mn(r,(s+gr)*.55f,10);}else r=mn(r,(s+(p.y<0?gr:0))*.55f,13);}
 if(p.y<-.05f){V e=v(-.10f,-.19f,-.54f);r=mn(r,sph(p,e,.03f),13);}
 r=mn(r,(ell(p,v(0,0,-1.12f),v(1.0f,.62f,.28f))-.10f*ridge(mul(p,4),3))*.6f,12);r=mn(r,(ell(p,v(.34f,.0f,.86f),v(.40f,.24f,.10f))-.05f*ridge(mul(p,8),3))*.55f,9);
 r.d*=.75f;return r;}
#elif WHAT==10 // the bonfire
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.1f)))-1.6f;if(bd>.3f){r.d=bd;return r;}for(int i=0;i<9;i++){float a=i*.698f+.2f*(i%2);V o=v(.62f*cosf(a),.62f*sinf(a),-.92f),t=v(-.10f*cosf(a),-.10f*sinf(a),-.10f+.12f*(i%3));r=mn(r,cap(p,o,t,.085f,.06f)-.015f*ridge(v(p.x*9,p.y*9,p.z*3),2),8);}
 float q=9;for(int i=0;i<8;i++){float a=i*.785f+.4f,R=i?.24f:0,H=i?.35f+.45f*hs(i,2,3):1.05f;V o=v(R*cosf(a),R*sinf(a),-.55f),m2=v(R*.9f*cosf(a+.5f),R*.9f*sinf(a+.5f),-.55f+H*.5f),t=v(R*.55f*cosf(a+1.f),R*.55f*sinf(a+1.f),-.55f+H*1.25f);q=U(q,limb(p,o,m2,t,.20f,.13f,.008f,.05f),.06f);}q-=.03f*ridge(v(p.x*6,p.y*6,p.z*2),2);r=mn(r,q*.75f,2);
 for(int i=0;i<11;i++){float a=i*.571f;r=mn(r,ell(p,v(.86f*cosf(a),.86f*sinf(a),-.95f),v(.17f,.15f,.12f))-.03f*noise(mul(p,8)),13);}r.d*=.7f;return r;}
#elif WHAT==9 // a stave church
static float shing(V q){float z=q.z*17+.0f;float r2=floorf(z);float u=(q.x+q.y)*17+.5f*fmodf(fabsf(r2),2);return .010f*(z-r2)-.008f*(fabsf(u-floorf(u)-.5f)>.42f);}
static float roof(V q,float w,float h,float l,float th){V m=sx(q);float c=.10f*sinf(cl(m.x/w,0,1)*3.14f);float d=(m.x*h+(q.z+c*0)*w-h*w)/sqrtf(h*h+w*w)+c*.5f;float s=fmaxf(d,-d-th);return fmaxf(s,fmaxf(fabsf(q.y)-l,-q.z-.06f));}
static float drag(V q){return cap(q,v(0,0,0),v(0,-.10f,.10f),.022f,.018f)<cap(q,v(0,-.10f,.10f),v(0,-.17f,.05f),.020f,.008f)?cap(q,v(0,0,0),v(0,-.10f,.10f),.022f,.018f):cap(q,v(0,-.10f,.10f),v(0,-.17f,.05f),.020f,.008f);}
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,.1f),v(1.0f,1.0f,1.5f),0);if(bd>.3f){r.d=bd;return r;}
 static const float T[4][5]={{.62f,-.80f,.30f,.34f,.74f},{.42f,-.36f,.34f,.36f,.52f},{.25f,.10f,.26f,.34f,.32f},{.12f,.52f,.20f,.62f,.13f}};
 for(int i=0;i<4;i++){const float*q=T[i];float w=q[0];float b=boxd(p,v(0,0,q[1]+q[2]*.5f-.02f),v(w*.86f,w*(i?.86f:1.05f),q[2]*.5f+.06f),0)+.012f*(fabsf(sinf((p.x+p.y)*44))>.93f);r=mn(r,b,8);V o=sub(p,v(0,0,q[1]+q[2]));if(i<3){r=mn(r,(roof(o,w*1.18f,q[3],w*(i?1.0f:1.22f),.05f)-shing(p))*.7f,6);V o2=v(o.y,o.x,o.z);r=mn(r,(roof(o2,w*1.18f,q[3],w*1.0f,.05f)-shing(p))*.7f,6);for(int s=-1;s<2;s+=2){V e=sub(o,v(0,w*(i?1.0f:1.22f)*s,q[3]));e.y*=s;e.y=-e.y;r=mn(r,drag(v(e.x,e.y+.0f,e.z)),7);V e2=sub(o2,v(0,w*1.0f*s,q[3]));e2.y*=-s;r=mn(r,drag(e2),7);}}
  else{float l=fmaxf(fabsf(p.x),fabsf(p.y));float t=cl(o.z/q[3],0,1);float c=fmaxf((l-w*1.25f*(1-t))*.8f,-o.z);r=mn(r,(c-shing(p))*.7f,6);r=mn(r,cap(o,v(0,0,q[3]-.05f),v(0,0,q[3]+.20f),.012f,.008f),7);r=mn(r,boxd(o,v(0,0,q[3]+.11f),v(.05f,.008f,.008f),0),7);}
  // snow lies on the roofs
  if(i<3){V o3=sub(o,v(0,0,.075f));float s=fminf(roof(o3,w*1.10f,q[3]*.97f,w*(i?.92f:1.12f),.05f),roof(v(o3.y,o3.x,o3.z),w*1.10f,q[3]*.97f,w*.92f,.05f));s+=.05f*(noise(mul(p,6))-.35f)+.03f*(o.z<.10f);r=mn(r,s*.6f,12);}
  for(int s=-1;s<2;s++){V q2=sub(p,v(w*.42f*s,-w*(i?.86f:1.05f)-.012f,q[1]+q[2]*.55f));if(i<3&&(i||s)){float a=fmaxf(len(v(q2.x,0,fmaxf(q2.z,0)))-.045f,fmaxf(fabsf(q2.y)-.012f,-q2.z-.07f));r=mn(r,a,2);}}}
 {V d=sub(p,v(0,-.665f,-.66f));float a=fmaxf(len(v(d.x,0,fmaxf(d.z,0)))-.11f,fmaxf(fabsf(d.y)-.02f,-d.z-.17f));r=mn(r,a,2);r=mn(r,fmaxf(a-.035f,-.004f-d.y*0-(a+.002f)),7);}
 r=mn(r,(ell(p,v(0,0,-1.12f),v(1.12f,1.12f,.30f))-.08f*noise(mul(p,4)))*.8f,12);
 r.d*=.66f;return r;}
#endif
