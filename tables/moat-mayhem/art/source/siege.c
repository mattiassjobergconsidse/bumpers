#include "core.h"
// 1 skin 2 light 3 bone 4 dark 5 steel 6 cloth 7 gold 8 leather and wood 9 mail 10 stone 11 second cloth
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
#if WHAT==0 // the king, resting on his sword
D map(V p){D r={9,0};float bd=len(sub(p,v(0,.1f,-.3f)))-2.1f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);
 {float a=p.x*7+.8f*sinf(p.z*2.2f+p.x*2);float c=ell(p,v(0,.62f,-.75f),v(1.12f+.12f*cl(-p.z,0,2),.30f,1.65f))-.045f*sinf(a)-.02f*sinf(a*2.3f+1);r=mn(r,c*.8f,6);}
 float t=ell(p,v(0,.02f,-.30f),v(.60f,.42f,.60f));t=U(t,ell(p,v(0,.02f,-.72f),v(.46f,.36f,.30f)),.12f);t-=.03f*expf(-p.x*p.x*160)*(p.y<0);float q=fmodf(-p.z+3.12f,.19f)-.095f;if(p.z<-.62f)t+=.02f*cl(1-fabsf(q)/.02f,0,1);r=mn(r,t,5);
 {float a=p.x*16;float sk=ell(p,v(0,.0f,-1.45f),v(.62f,.45f,.72f))-.03f*sinf(a+sinf(p.z*4));r=mn(r,sk,p.x>0?6:11);r=mn(r,torus(rX(p,0),v(0,0,0),9,.01f),7);float bl=fmaxf(fabsf(p.z+.93f)-.055f,ell(p,v(0,.02f,-.93f),v(.53f,.42f,.6f)));r=mn(r,bl,8);r=mn(r,sph(p,v(0,-.40f,-.93f),.09f),7);}
 {float n=fbm(mul(p,7),3)-.4f;V c=sub(p,v(0,.10f,.17f));float R=sqrtf(c.x*c.x+c.y*c.y*1.25f);float f=sqrtf((R-.52f)*(R-.52f)+(c.z+.12f*R)*(c.z+.12f*R)*.8f)-.17f-.10f*n-.05f*ridge(v(p.x*9,p.y*9,p.z*3),3);r=mn(r,f*.7f,12);}
 for(int i=0;i<4;i++){V c=v(.72f+.07f*i,.02f,.08f-.13f*i);V w=rY(sub(m,c),.5f+.16f*i);float k=1-.10f*i;float d=ell(w,v(0,0,0),v(.36f*k,.36f*k,.24f*k));d=fmaxf(d,-(w.z-.02f));d=U(d,sqrtf(powf(sqrtf(w.x*w.x+w.y*w.y)-.355f*k,2)+powf(w.z-.02f,2))-.018f,.01f);r=mn(r,d,i==0&&w.z<.05f?7:5);}
 {V a=v(.86f,.02f,-.18f),b=v(1.02f,-.22f,-.62f),c=v(.13f,-.66f,-.60f);r=mn(r,cap(m,a,b,.17f,.15f)+mail(p),9);float f=cap(m,b,c,.17f,.115f);V e=sub(m,b);r=mn(r,f+.012f*cl(1-fabsf(fmodf(len(e),.2f)-.1f)/.012f,0,1),5);r=mn(r,sph(m,b,.185f),5);r=mn(r,ell(rZ(e,.5f),v(.12f,0,0),v(.14f,.05f,.17f)),7);
  for(int s=0;s<2;s++)for(int i=0;i<4;i++){V h=v(p.x,p.y+.68f,p.z+.50f+.17f*s+.055f*(i-1.5f)*1.0f*0-.0f);(void)h;}
  for(int i=0;i<4;i++){V o=v(.15f,-.70f,-.50f-.062f*i);r=mn(r,cap(sub(v(p.x,p.y,p.z),v(0,0,0)),o,v(-.10f,-.79f,-.49f-.062f*i),.042f,.036f),5);V o2=v(-.15f,-.70f,-.77f-.055f*i);r=mn(r,cap(p,o2,v(.10f,-.79f,-.76f-.055f*i),.040f,.034f),5);}r=mn(r,ell(m,v(.17f,-.62f,-.62f),v(.12f,.11f,.13f)),5);}
 // sword
 r=mn(r,sph(p,v(0,-.72f,-.33f),.075f),7);r=mn(r,cap(p,v(0,-.72f,-.38f),v(0,-.72f,-1.0f),.036f,.04f)+.006f*sinf(p.z*70),8);{float g=boxd(p,v(0,-.72f,-1.03f-.10f*p.x*p.x*2),v(.36f,.045f,.045f),.03f);r=mn(r,g*.8f,7);r=mn(r,sph(m,v(.36f,-.72f,-1.06f),.065f),7);r=mn(r,sph(p,v(0,-.77f,-1.03f),.045f),2);}
 {float bx=fabsf(p.x),by=fabsf(p.y+.72f);float b=fmaxf(bx*.35f+by-.036f,bx-.095f);b+=.012f*(bx<.02f);r=mn(r,fmaxf(b,p.z+1.05f)*.8f,5);}
 // helm
 V h=sub(p,v(0,-.08f,.52f));{float R=sqrtf(h.x*h.x+h.y*h.y*.86f),w=.285f+.03f*cl(-h.z,-.3f,.3f)-.06f*cl(h.z-.18f,0,1);float d=fmaxf(R-w,fabsf(h.z)-.36f);d=U(d,fmaxf(R-w,h.z-.33f),.03f)-.02f;d=fmaxf(d,fabsf(h.z)-.38f);
  float a=atan2f(h.x,-h.y);d-=.022f*(fabsf(h.x)<.028f&&h.y<0);d-=.018f*(fabsf(h.z-.06f)<.075f&&h.y<.1f);int mt=5;if(fabsf(h.x)<.030f&&h.y<0)mt=7;if(fabsf(h.z-.06f)<.077f&&h.y<.1f)mt=7;
  float sl=fmaxf(fabsf(h.z-.065f)-.022f,fabsf(fabsf(a)-.42f)-.30f);if(h.y<0){d=fmaxf(d,-fmaxf(sl*.5f,-.2f)*(sl<0?1:1)-.0f+(sl<0?.0f:-9));if(sl<0)mt=4;}
  if(h.y<0&&h.z<-.05f){float gx=fmodf(fabsf(a)*1.0f+.03f,.14f)-.07f,gz=fmodf(fabsf(h.z),.085f)-.0425f;if(fabsf(a)>.12f&&fabsf(a)<.8f&&gx*gx+gz*gz<.0002f){mt=4;d+=.01f;}}
  r=mn(r,d*.8f,mt);r=mn(r,fmaxf(R-w+.05f,fabsf(h.z)-.30f),4);V e=v(fabsf(h.x),h.y,h.z);r=mn(r,ell(e,v(.115f,-.265f,.065f),v(.055f,.03f,.017f)),2);
  // crown
  float c=fabsf(R-w-.012f)-.016f;float s=fabsf(fmodf(a+6.2832f+.3927f,.7854f)-.3927f)/.3927f;float top=.33f+.30f*powf(1-s,1.6f)+.05f*(s>.8f);c=fmaxf(c,fmaxf(h.z-top,.22f-h.z));r=mn(r,c*.55f,7);float ai=roundf(a/.7854f)*.7854f;r=mn(r,sph(h,v((w+.03f)*sinf(ai),-(w+.05f)*cosf(ai),.29f),.036f),((int)roundf(a/.7854f)&1)?2:6);r=mn(r,sph(h,v((w+.012f)*sinf(ai),-(w+.03f)*cosf(ai),.635f),.030f),7);}
 r.d*=.62f;return r;}
#elif WHAT==1 // the dragon
typedef struct{float d,t;V c,z;}T;static float SM[1][64][4];static int SN[1];
static float spl(float a,float b,float c,float d,float t){return .5f*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);}
static const float B[][4]={{.55f,1.2f,-1.25f,.12f},{.35f,1.15f,-1.0f,.34f},{.10f,.85f,-.72f,.42f},{0,.35f,-.55f,.36f},{0,.15f,-.15f,.24f},{0,.32f,.25f,.19f},{0,.22f,.60f,.18f},{0,-.10f,.72f,.19f}};
__attribute__((constructor)) static void in(){int n=8,m=6,c=0;for(int i=0;i<n-1;i++)for(int j=0;j<m;j++){float t=j/(float)m;for(int a=0;a<4;a++)SM[0][c][a]=spl(B[i?i-1:0][a],B[i][a],B[i+1][a],B[i+2<n?i+2:n-1][a],t);c++;}for(int a=0;a<4;a++)SM[0][c][a]=B[n-1][a];SN[0]=c+1;}
static T tube(V p){T r={9,0};for(int i=0;i<SN[0]-1;i++){float*q=SM[0][i],*s=SM[0][i+1];V a=v(q[0],q[1],q[2]),b=v(s[0],s[1],s[2]);V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);V c=add(a,mul(ba,h));float d=len(sub(p,c))-(q[3]+(s[3]-q[3])*h);if(i==0||d<r.d){r.t=i+h;r.c=c;r.z=nrm(ba);}r.d=i?U(r.d,d,.05f):d;}return r;}
static float seg2(float px,float py,float ax,float ay,float bx,float by,float*s){float ex=bx-ax,ey=by-ay,wx=px-ax,wy=py-ay,h=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);float dx=wx-ex*h,dy=wy-ey*h;int c1=py>=ay,c2=py<by,c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))*s=-*s;return dx*dx+dy*dy;}
D map(V p){D r={9,0};float bd=len(sub(p,v(0,.3f,.1f)))-2.6f;if(bd>.3f){r.d=bd;return r;}float pl=cells(mul(p,9));T t=tube(p);V o=sub(p,t.c);V up=v(0,.6f,.8f);up=nrm(sub(up,mul(t.z,dot(up,t.z))));float u=dot(o,up)/(len(o)+1e-4f);float d=t.d;int mt=1;
 if(u<-.55f){mt=7+4*0;mt=3;float s=t.t*1.15f;s=s-floorf(s);d+=.03f*powf(1-s,3)-.015f;}else d-=.018f*cl(pl*2.4f,0,.7f);r=mn(r,d,mt);
 for(int i=-1;i<=1;i++){float k=roundf(t.t/1.7f)+i;int a=(int)(k*1.7f);if(a<1||a>=SN[0]-2)continue;float f=k*1.7f-a;float*q=SM[0][a],*s=SM[0][a+1];V c=v(q[0]+(s[0]-q[0])*f,q[1]+(s[1]-q[1])*f,q[2]+(s[2]-q[2])*f);float R=q[3];V g=nrm(sub(v(s[0],s[1],s[2]),v(q[0],q[1],q[2])));V w=v(0,.6f,.8f);w=nrm(sub(w,mul(g,dot(w,g))));r=mn(r,cap(p,add(c,mul(w,R*.85f)),add(c,add(mul(w,R+.17f),mul(g,-.10f))),.06f,.006f),3);}
 // head
 V h=rX(sub(p,v(0,-.18f,.76f)),.18f),hm=sx(h);float hc=cells(mul(h,12));float k=ell(h,v(0,.02f,.05f),v(.23f,.30f,.18f));k=U(k,ell(h,v(0,-.36f,.03f),v(.145f,.36f,.10f)),.10f);k=U(k,ell(hm,v(.075f,-.64f,.06f),v(.065f,.08f,.06f)),.05f);k=U(k,cap(hm,v(.18f,.05f,.17f),v(.07f,-.40f,.12f),.055f,.03f),.04f);k=S(k,ell(hm,v(.095f,-.70f,.075f),v(.025f,.04f,.022f)),.015f);k=S(k,ell(h,v(0,-.42f,-.09f),v(.13f,.42f,.09f)),.03f);
 V j=rX(sub(h,v(0,.06f,-.05f)),-.62f);j=add(j,v(0,.06f,-.05f));float l=ell(j,v(0,-.26f,-.10f),v(.15f,.46f,.075f));l=S(l,ell(j,v(0,-.34f,-.03f),v(.105f,.38f,.07f)),.02f);l=U(l,cap(j,v(0,-.62f,-.13f),v(0,-.72f,-.27f),.04f,.006f),.03f);k=fminf(k,l);k=U(k,cap(hm,v(.18f,.04f,-.0f),v(.15f,.0f,-.2f),.07f,.06f),.05f);r=mn(r,k-.010f*cl(hc*2.4f,0,.7f),1);
 r=mn(r,ell(rY(sub(hm,v(.165f,-.18f,.135f)),.4f),v(0,0,0),v(.03f,.06f,.034f)),2);r=mn(r,ell(h,v(0,.0f,-.07f),v(.13f,.24f,.12f)),4);r=mn(r,ell(h,v(0,-.02f,-.09f),v(.07f,.2f,.06f)),2);{V tg=sub(j,v(0,-.3f,-.05f+.10f*j.y*j.y));r=mn(r,ell(tg,v(0,0,0),v(.05f,.33f,.02f)),6);}
 r=mn(r,teeth(h,.115f,.32f,-.36f,-.035f,8,.12f,-1,1.5f,.017f),3);r=mn(r,teeth(j,.115f,.36f,-.33f,-.06f,8,.12f,1,1.5f,.017f),3);
 {float q=U(cap(hm,v(.12f,.12f,.16f),v(.20f,.42f,.36f),.065f,.05f),cap(hm,v(.20f,.42f,.36f),v(.17f,.78f,.40f),.05f,.006f),.03f);q-=.006f*sinf(len(hm)*60);r=mn(r,q,3);for(int i=0;i<3;i++){V a=v(.21f,.06f+.09f*i,.05f-.07f*i);r=mn(r,cap(hm,a,add(a,v(.12f,.22f,.02f-.05f*i)),.035f,.005f),3);}}
#ifndef NOWING
 // wings: a sheet between long fingers
 {V w=sub(sx(p),v(.24f,.75f,-.35f));w=rZ(w,.32f);float x=w.x,z=w.z,y=w.y-.10f*x*x*.35f+.03f*sinf(x*5+z*3);static const float P[][2]={{0,0},{.45f,.75f},{.62f,1.42f},{1.02f,1.10f},{1.45f,.98f},{1.32f,.58f},{1.50f,.10f},{1.05f,.05f},{.95f,-.42f},{.60f,-.12f},{.25f,-.40f}};int n=11;float s=1,dd=9;for(int i=0,j2=n-1;i<n;j2=i,i++)dd=fminf(dd,seg2(x,z,P[i][0],P[i][1],P[j2][0],P[j2][1],&s));dd=sqrtf(dd)*s;float mm=fmaxf(dd,fabsf(y)-.012f);r=mn(r,mm*.7f,6);
  V q=v(x,y,z);static const int F[4]={2,4,6,8};r=mn(r,cap(q,v(0,0,0),v(.45f,0,.75f),.07f,.05f),1);for(int i=0;i<4;i++){float ex=P[F[i]][0],ez=P[F[i]][1];float c=U(cap(q,v(.45f,0,.75f),v((.45f+ex)*.5f+.04f,0,(.75f+ez)*.5f+.08f),.036f,.028f),cap(q,v((.45f+ex)*.5f+.04f,0,(.75f+ez)*.5f+.08f),v(ex,0,ez),.028f,.008f),.02f);r=mn(r,c,1);}r=mn(r,cap(q,v(.45f,0,.75f),v(.50f,-.14f,.95f),.03f,.004f),3);}
#endif
 r.d*=.6f;return r;}
#elif WHAT==2 // crocodile of the moat
D map(V p){D r={9,0};float bd=len(p)-1.8f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float pl=cells(mul(p,8));V h=rX(p,.30f),hm=sx(h);float w=.20f+.17f*cl((h.y+.9f)/1.0f,0,1);float u=ell(h,v(0,.35f,.02f),v(.44f,.55f,.30f));u=U(u,boxd(h,v(0,-.45f,.03f),v(w,.62f,.10f),.09f),.10f);u=U(u,ell(hm,v(.11f,-1.02f,.09f),v(.11f,.10f,.09f)),.06f);u=U(u,ell(hm,v(.23f,.10f,.25f),v(.12f,.17f,.13f)),.05f);u-=.03f*cl(pl*2.2f,0,.7f)*cl((h.z+.05f)*8,0,1);
 V b=sub(hm,v(.12f,0,.27f));for(int i=0;i<5;i++){V o=v(.10f+.05f*(i%2),.35f+.16f*i,.30f-.015f*i);u=U(u,cap(hm,o,add(o,v(.01f,.06f,.11f)),.07f,.01f),.04f);}u=S(u,ell(h,v(0,-.5f,-.13f),v(w*.8f,.62f,.09f)),.03f);r=mn(r,u,1);
 V j=rX(sub(h,v(0,.22f,-.08f)),-.62f);j=add(j,v(0,.22f,-.08f));V jm=sx(j);float w2=.17f+.15f*cl((j.y+.9f)/1.0f,0,1);float l=boxd(j,v(0,-.38f,-.16f),v(w2,.66f,.075f),.06f);l=S(l,ell(j,v(0,-.40f,-.07f),v(w2*.72f,.58f,.07f)),.02f);r=mn(r,l-.012f*cl(pl*2,0,.7f),j.z<-.18f?3:1);r=mn(r,ell(j,v(0,-.30f,-.10f),v(w2*.66f,.50f,.045f)),6);
 r=mn(r,ell(h,v(0,.10f,-.12f),v(.27f,.28f,.2f)),4);{V c=v(hm.x-w*.90f,hm.y,hm.z);float s=.115f;float i=roundf(c.y/s);for(int k=-1;k<2;k++){float y=(i+k)*s;if(y<-1.0f||y>.02f)continue;float W=.20f+.17f*cl((y+.9f)/1.0f,0,1);float L=.10f+.11f*hs((int)(i+k)+30,1,1);V o=v(W*.88f,y,-.02f);r=mn(r,cap(hm,o,add(o,v(.015f,-.01f,-L)),.034f,.004f),3);float W2=.17f+.15f*cl((y+.9f)/1.0f,0,1);V o2=v(W2*.86f,y+.05f,-.12f);if(y>-.95f)r=mn(r,cap(jm,o2,add(o2,v(.01f,0,L)),.032f,.004f),3);}for(int k=-1;k<2;k++){V o=v(.055f+.08f*(k+1)*.5f,-1.07f,-.02f);r=mn(r,cap(hm,o,add(o,v(0,-.02f,-.17f)),.03f,.004f),3);}}
 r=mn(r,sph(hm,v(.29f,.05f,.30f),.075f),2);r=mn(r,ell(hm,v(.325f,.0f,.31f),v(.05f,.04f,.06f)),4);{float lid=S(sph(hm,v(.275f,.07f,.32f),.105f),sph(hm,v(.31f,.02f,.285f),.090f),.01f);r=mn(r,lid,1);}
 r.d*=.6f;return r;}
#elif WHAT==3 // the witch with her lamp
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.3f)))-1.9f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float f=.03f*sinf(atan2f(p.x,-p.y)*11+p.z*2.2f)+.015f*sinf(atan2f(p.x,-p.y)*23-p.z*3);float b=ell(p,v(0,.12f,-.95f),v(.80f,.55f,1.15f))-f*1.3f;b=U(b,ell(m,v(.42f,.05f,-.28f),v(.30f,.30f,.26f)),.15f);
 V h=rX(sub(p,v(0,-.10f,.34f)),-.12f);float o=ell(h,v(0,.10f,.06f),v(.40f,.46f,.48f));o=U(o,cap(h,v(0,.22f,.42f),v(.04f,.62f,.62f),.18f,.02f),.12f);o-=f*.5f;float in=ell(h,v(0,-.22f,-.02f),v(.26f,.42f,.36f));o=S(o,in,.05f);b=U(b,o,.10f);b=S(b,ell(h,v(0,-.24f,-.04f),v(.25f,.34f,.33f)),.04f);r=mn(r,b*.85f,8);
 r=mn(r,ell(h,v(0,.10f,0),v(.30f,.25f,.38f)),4);{float k=ell(h,v(0,-.02f,.02f),v(.17f,.20f,.25f));k=U(k,cap(h,v(0,-.20f,.06f),v(0,-.33f,-.07f),.035f,.032f),.05f);k=U(k,ell(h,v(0,-.16f,-.22f),v(.07f,.10f,.07f)),.06f);k=S(k,ell(sx(h),v(.085f,-.21f,.055f),v(.055f,.05f,.04f)),.03f);k=S(k,ell(h,v(0,-.22f,-.125f),v(.085f,.05f,.010f)),.02f);k+=.012f*sinf(h.z*60+4*fabsf(h.x))*cl(1-fabsf(h.z-.18f)*9,0,1)+.02f*(fbm(mul(p,9),3)-.45f);r=mn(r,k,1);r=mn(r,sph(sx(h),v(.085f,-.165f,.055f),.034f),2);}
 for(int i=0;i<5;i++){float a=.75f+.22f*i;V s=v(.22f*sinf(a)*1.2f,-.18f,-.02f-.05f*i);r=mn(r,cap(sx(h),s,add(s,v(.03f*sinf(i*2.f),-.10f,-.42f-.05f*i)),.028f,.006f),3);}
 {V a=v(.55f,-.05f,-.42f),b2=v(.80f,-.45f,-.62f),c=v(.62f,-.86f,-.22f);float s=U(cap(p,a,b2,.21f,.20f),cap(p,b2,add(c,v(0,.12f,-.06f)),.20f,.17f),.06f)-f*.6f;s=S(s,cap(p,add(c,v(0,.1f,-.05f)),add(c,v(0,-.3f,.1f)),.11f,.12f),.02f);r=mn(r,s,8);r=mn(r,cap(p,add(c,v(.03f,.16f,-.08f)),c,.055f,.05f),1);for(int i=0;i<4;i++){V o2=add(c,v(-.045f+.03f*i,-.04f,.02f));V e=add(o2,v(-.02f+.012f*i,-.09f,.07f)),g=add(e,v(0,-.05f,-.09f));r=mn(r,cap(p,o2,e,.022f,.02f),1);r=mn(r,cap(p,e,g,.02f,.012f),1);}
  V L=sub(p,add(c,v(-.02f,-.12f,-.46f)));r=mn(r,torus(L,v(0,0,.34f),.09f,.012f),5);float cg=fmaxf(sqrtf(L.x*L.x+L.y*L.y)-.17f,fabsf(L.z)-.21f);float an=atan2f(L.y,L.x);float bars=fabsf(fmodf(an+6.2832f,.7854f)-.3927f);r=mn(r,fmaxf(sqrtf(L.x*L.x+L.y*L.y)-.15f,fabsf(L.z+.0f)-.17f),2);r=mn(r,fmaxf(fabsf(sqrtf(L.x*L.x+L.y*L.y)-.17f)-.014f,fmaxf(fabsf(L.z)-.20f,.02f-bars*.17f<0?.0f+bars*.17f-.035f:-1)),5);r=mn(r,fmaxf(sqrtf(L.x*L.x+L.y*L.y)-.20f,fabsf(fabsf(L.z)-.20f)-.025f),5);r=mn(r,cap(L,v(0,0,.20f),v(0,0,.33f),.13f,.03f),5);}
 {V a=v(-.55f,-.05f,-.42f),b2=v(-.70f,-.42f,-.80f),c=v(-.25f,-.66f,-.62f);float s=U(cap(p,a,b2,.21f,.20f),cap(p,b2,add(c,v(-.08f,.08f,-.02f)),.20f,.16f),.06f)-f*.6f;r=mn(r,s,8);r=mn(r,cap(p,add(c,v(-.1f,.1f,-.03f)),c,.05f,.05f),1);for(int i=0;i<4;i++){V o2=add(c,v(.02f,-.03f,.05f-.035f*i));V e=add(o2,v(.12f,-.05f,.03f-.01f*i)),g=add(e,v(.09f,.02f,-.03f));r=mn(r,cap(p,o2,e,.022f,.02f),1);r=mn(r,cap(p,e,g,.02f,.010f),1);}}
 r.d*=.62f;return r;}
#elif WHAT==4 // foot soldier
D map(V p){D r={9,0};float bd=len(sub(p,v(0,0,-.3f)))-2.2f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float t=ell(p,v(0,.05f,-.50f),v(.50f,.34f,.62f));t=U(t,ell(m,v(.36f,.05f,-.12f),v(.24f,.24f,.2f)),.1f);float q=fabsf(fmodf(fabsf(p.x)+.045f,.11f)-.055f);t+=.02f*cl(1-q/.012f,0,1)-.01f;r=mn(r,t,p.x>0?6:11);{float s=ell(p,v(0,.03f,-1.35f),v(.55f,.38f,.62f))-.03f*sinf(p.x*18);r=mn(r,s,p.x>0?11:6);}r=mn(r,fmaxf(fabsf(p.z+.88f)-.05f,ell(p,v(0,.05f,-.88f),v(.47f,.36f,.6f))),8);
 float c=ell(p,v(0,.02f,.22f),v(.25f,.27f,.30f));c=U(c,ell(p,v(0,.04f,-.02f),v(.42f,.32f,.13f)),.1f);c=S(c,ell(p,v(0,-.26f,.20f),v(.14f,.14f,.17f)),.03f);r=mn(r,c+mail(p),9);{float f=ell(p,v(0,-.03f,.20f),v(.15f,.19f,.20f));f=U(f,cap(p,v(0,-.20f,.24f),v(0,-.27f,.17f),.028f,.035f),.03f);f=S(f,ell(m,v(.06f,-.21f,.25f),v(.04f,.04f,.025f)),.02f);f=S(f,ell(p,v(0,-.21f,.095f),v(.06f,.04f,.010f)),.015f);r=mn(r,f,1);r=mn(r,sph(m,v(.06f,-.175f,.25f),.024f),2);}
 {float R=sqrtf(p.x*p.x+(p.y-.0f)*(p.y-.0f));float a=ell(p,v(0,.0f,.36f),v(.24f,.26f,.24f));a=fmaxf(a,.34f-p.z);a=U(a,fmaxf(R-.42f,fabsf(p.z-.36f+.16f*(R-.2f))-.018f),.04f);a-=.02f*(fabsf(p.x)<.02f&&p.z>.36f);r=mn(r,a*.85f,5);}
 {V a=v(-.48f,.02f,-.18f),b=v(-.72f,-.18f,-.55f),c2=v(-.66f,-.52f,-.32f);r=mn(r,U(cap(p,a,b,.15f,.13f),cap(p,b,c2,.13f,.09f),.04f)+mail(p),9);r=mn(r,ell(p,c2,v(.10f,.10f,.11f)),8);float w=cap(p,v(-.66f,-.56f,-2.2f),v(-.66f,-.56f,1.05f),.032f,.030f);r=mn(r,w,8);V k=sub(p,v(-.66f,-.56f,1.22f));float bl=fmaxf(fabsf(k.x)*1.0f+fabsf(k.z)*.42f-.12f,fabsf(k.y)*2+fabsf(k.x)*.4f-.05f);r=mn(r,bl*.75f,5);r=mn(r,cap(p,v(-.66f,-.56f,.95f),v(-.66f,-.56f,1.1f),.05f,.045f),7);V x=sub(p,v(-.62f,-.56f,1.0f));}
 {V s=rZ(sub(p,v(.42f,-.62f,-.62f)),-.35f);float w=.40f*sqrtf(cl(1-powf(cl(-(s.z+.05f)/.72f,0,1),2.2f),0,1));float e=fmaxf(fabsf(s.x)-w,fmaxf(s.z-.46f,-s.z-.80f));float y=s.y+.22f*s.x*s.x*1.4f*-1+.03f;float d=fmaxf(e,fabsf(y)-.03f);int mt=(s.x>0)!=(s.z>-.05f)?6:11;if(e>-.045f)mt=5;if(fabsf(s.x)<.035f||fabsf(s.z+.05f)<.035f)mt=7;r=mn(r,d*.7f,mt);r=mn(r,ell(s,v(0,-.02f,-.05f),v(.11f,.10f,.11f)),5);}
 r.d*=.62f;return r;}
#elif WHAT==5 // skull
D map(V p){D r={9,0};float bd=len(p)-1.3f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float n=fbm(mul(p,6),3)-.45f;float d=ell(p,v(0,.12f,.22f),v(.50f,.62f,.52f));d=U(d,ell(p,v(0,-.28f,-.12f),v(.33f,.30f,.30f)),.12f);d=U(d,cap(m,v(.30f,-.30f,-.02f),v(.46f,.02f,-.04f),.075f,.06f),.05f);d=U(d,cap(m,v(.05f,-.50f,.17f),v(.34f,-.40f,.20f),.07f,.06f),.06f);d=S(d,ell(m,v(.18f,-.50f,.02f),v(.135f,.20f,.125f)),.04f);d=S(d,ell(p,v(0,-.60f,-.17f),v(.065f,.14f,.10f)),.03f);d=S(d,cap(m,v(.40f,-.05f,.12f),v(.42f,.1f,.0f),.08f,.05f),.06f);d+=.02f*n;d-=.02f*0;r=mn(r,d,3);{V j=rX(sub(p,v(0,.0f,-.18f)),-.16f);j=add(j,v(0,0,-.18f));float l=ell(j,v(0,-.28f,-.54f),v(.27f,.28f,.13f));l=U(l,cap(sx(j),v(.24f,-.20f,-.50f),v(.36f,.05f,-.16f),.07f,.05f),.06f);l=S(l,ell(j,v(0,-.18f,-.50f),v(.18f,.26f,.2f)),.03f);r=mn(r,l+.02f*n,3);r=mn(r,teeth(j,.21f,.26f,-.28f,-.47f,5,.10f,1,1.0f,.030f)-.006f,3);}r=mn(r,teeth(p,.21f,.26f,-.29f,-.30f,5,.10f,-1,1.0f,.032f)-.008f,3);r=mn(r,ell(p,v(0,-.1f,-.05f),v(.28f,.32f,.25f)),4);
#ifdef LIT
 r=mn(r,sph(m,v(.18f,-.36f,.02f),.05f),2);
#endif
 r.d*=.65f;return r;}
#elif WHAT==6 // the castle
static float tw(V p,V c,float R,float z1,int*mt){V q=sub(p,c);float a=atan2f(q.y,q.x),l=sqrtf(q.x*q.x+q.y*q.y);float r0=R*(1+.10f*cl(-(q.z+.6f)*1.2f,0,1));float d=fmaxf(l-r0+brick(a*R,q.z,.105f,.052f),q.z-z1);float t=fmaxf(l-R*1.17f+brick(a*R,q.z,.09f,.045f),fabsf(q.z-z1-.02f)-.055f);float n=roundf(6.2832f*R/.12f);float s=fabsf(a*n/6.2832f-floorf(a*n/6.2832f)-.5f);float me=fmaxf(fabsf(l-R*1.10f)-.030f,fmaxf(fabsf(q.z-z1-.11f)-.055f,(s-.27f)*6.2832f*R/n));d=fminf(d,fminf(t,me));return d;}
D map(V p){D r={9,0};float bd=boxd(p,v(0,0,0.2f),v(1.6f,1.1f,1.9f),0);if(bd>.4f){r.d=bd-.2f;return r;}V m=sx(p);int k=0;r=mn(r,tw(p,v(-.46f,-.30f,-.2f),.235f,.62f,&k),10);r=mn(r,tw(p,v(.46f,-.30f,-.2f),.235f,.62f,&k),10);r=mn(r,tw(m,v(1.10f,.05f,-.2f),.20f,.38f,&k),10);r=mn(r,tw(p,v(.10f,.42f,-.0f),.30f,.95f,&k),10);
 float wl=boxd(p,v(0,-.10f,-.55f),v(1.1f,.12f,.75f),.0f)+brick(p.x,p.z,.105f,.052f);{float s=fabsf(p.x/.13f-floorf(p.x/.13f)-.5f);wl=fminf(wl,fmaxf(boxd(p,v(0,-.19f,.245f),v(1.1f,.03f,.05f),0),(s-.27f)*.13f));}float ga=fmaxf(fabsf(p.x)-.20f,p.z+.62f);ga=fminf(ga,len(v(p.x,0,p.z+.62f))-.20f);wl=fmaxf(wl,-fmaxf(ga,-(p.y+.5f)));r=mn(r,wl,10);r=mn(r,fmaxf(fabsf(ga)-.03f,fabsf(p.y+.235f)-.03f)-.0f,10);
 {float gx=fabsf(p.x/.065f-roundf(p.x/.065f))*.065f,gz=fabsf(p.z/.075f-roundf(p.z/.075f))*.075f;float g=fminf(gx-.011f,gz-.009f);r=mn(r,fmaxf(fmaxf(g,ga),fabsf(p.y+.16f)-.014f),5);r=mn(r,fmaxf(ga,fabsf(p.y-.0f)-.02f),2);}
 {float gr=fmaxf(fabsf(p.x)-.23f,fmaxf(fabsf(p.z+1.22f+.12f*(p.y+.2f)*-1)-.02f,fabsf(p.y+.62f)-.42f));gr+=.012f*cl(1-fabsf(p.x/.075f-roundf(p.x/.075f))*.075f/.008f,0,1);r=mn(r,gr*.8f,8);r=mn(r,cap(m,v(.20f,-.98f,-1.12f),v(.17f,-.22f,-.32f),.012f,.012f),5);}
 // roofs, slits, banner, skulls
 {V q=sub(p,v(.10f,.42f,1.17f));float l=sqrtf(q.x*q.x+q.y*q.y);float c=fmaxf((l-.30f*(1-q.z/.55f))*.8f,-q.z);c-=.008f*sinf(q.z*55);r=mn(r,c,6);r=mn(r,cap(p,v(.10f,.42f,1.65f),v(.10f,.42f,1.95f),.010f,.008f),5);}
 {V q=sub(m,v(1.10f,.05f,.40f));float l=sqrtf(q.x*q.x+q.y*q.y);float c=fmaxf((l-.24f*(1-q.z/.50f))*.8f,-q.z);c-=.008f*sinf(q.z*55);r=mn(r,c,6);}
 {V q=sub(m,v(.46f,-.545f,.05f));float s=fmaxf(fabsf(q.x)-.022f,fabsf(q.z)-.10f);r=mn(r,fmaxf(s,fabsf(q.y)-.015f),2);q=sub(m,v(1.10f,-.155f,-.05f));s=fmaxf(fabsf(q.x)-.018f,fabsf(q.z)-.08f);r=mn(r,fmaxf(s,fabsf(q.y)-.015f),2);q=sub(p,v(.10f,.115f,.72f));q.x=fabsf(q.x)-.10f;s=fmaxf(fabsf(q.x)-.026f,fabsf(q.z)-.08f);r=mn(r,fmaxf(s,fabsf(q.y)-.015f),2);}
 {V q=sub(p,v(0,-.25f,-.10f));float e=fmaxf(fabsf(q.x)-.12f,fmaxf(q.z-.20f,-q.z-.20f+.5f*fabsf(q.x)));r=mn(r,fmaxf(e,fabsf(q.y+.01f*sinf(q.x*40))-.012f),q.x>0?6:11);}
 if(r.d<-1.27f-p.z)r.d=-1.27f-p.z;
 r.d*=.7f;return r;}
#else // the siege engine
D map(V p){D r={9,0};float bd=len(p)-2.0f;if(bd>.3f){r.d=bd;return r;}V m=sx(p);float g=.004f*sinf(p.y*40+6*noise(mul(p,4)));
 r=mn(r,boxd(m,v(.36f,0,-.80f),v(.07f,.95f,.07f),.015f)+g,8);r=mn(r,boxd(p,v(0,-.75f,-.80f),v(.40f,.06f,.06f),.015f)+g,8);r=mn(r,boxd(p,v(0,.75f,-.80f),v(.40f,.06f,.06f),.015f)+g,8);r=mn(r,cap(m,v(.36f,-.60f,-.75f),v(.30f,0,.30f),.055f,.05f)+g,8);r=mn(r,cap(m,v(.36f,.60f,-.75f),v(.30f,0,.30f),.055f,.05f)+g,8);r=mn(r,cap(p,v(-.42f,0,.30f),v(.42f,0,.30f),.045f,.045f),5);
 {V a=v(0,-.62f,-.20f),b=v(0,1.05f,1.20f);r=mn(r,cap(p,a,b,.085f,.045f)+g,8);for(int i=0;i<4;i++){V c=add(a,mul(sub(b,a),.12f+.25f*i));r=mn(r,sph(p,c,.10f-.012f*i),5);}V c=add(b,v(0,.05f,.02f));float k=ell(p,c,v(.20f,.20f,.13f));k=S(k,ell(p,add(c,v(0,-.02f,.08f)),v(.16f,.16f,.12f)),.02f);r=mn(r,k,8);r=mn(r,sph(p,add(c,v(0,0,.12f)),.17f)-.03f*fbm(mul(p,7),3),2);}
 r=mn(r,boxd(p,v(0,-.66f,-.42f),v(.25f,.22f,.22f),.03f)-.05f*fbm(mul(p,6),3)+.02f,10);for(int i=0;i<2;i++){V w=sub(m,v(.50f,-.62f+1.24f*i,-.86f));float R=sqrtf(w.y*w.y+w.z*w.z);float a=atan2f(w.z,w.y);float s=fabsf(fmodf(a+6.2832f,.7854f)-.3927f);float d=fmaxf(fabsf(R-.24f)-.045f,fabsf(w.x)-.045f);d=fminf(d,fmaxf(fmaxf(s*R-.025f,R-.24f),fabsf(w.x)-.025f));r=mn(r,d,8);r=mn(r,fmaxf(R-.07f,fabsf(w.x)-.07f),5);r=mn(r,fmaxf(fabsf(R-.285f)-.010f,fabsf(w.x)-.05f),5);}
 r.d*=.7f;return r;}
#endif
