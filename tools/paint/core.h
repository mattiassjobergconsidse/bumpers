// Sculpting with distance functions. Buffers out: key light, fill, rim, ambient, depth, material, normal.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}V;
#define v(a,b,c) ((V){(a),(b),(c)})
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);} static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(V a){return sqrtf(dot(a,a));} static inline V nrm(V a){return mul(a,1/(len(a)+1e-9f));}
static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline V sx(V p){p.x=fabsf(p.x);return p;} // mirror
static inline V rX(V p,float a){float c=cosf(a),s=sinf(a);return v(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
static inline V rY(V p,float a){float c=cosf(a),s=sinf(a);return v(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
static inline V rZ(V p,float a){float c=cosf(a),s=sinf(a);return v(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
static inline float U(float a,float b,float k){float h=cl(.5f+.5f*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h);} // smooth union
static inline float S(float a,float b,float k){float h=cl(.5f-.5f*(a+b)/k,0,1);return a+(-b-a)*h+k*h*(1-h);} // a minus b
static inline float sph(V p,V c,float r){return len(sub(p,c))-r;}
static inline float ell(V p,V c,V r){p=sub(p,c);V q=v(p.x/r.x,p.y/r.y,p.z/r.z),w=v(q.x/r.x,q.y/r.y,q.z/r.z);float k=len(q);return k*(k-1)/(len(w)+1e-6f);}
static inline float cap(V p,V a,V b,float r0,float r1){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-(r0+(r1-r0)*h);}
static inline float boxd(V p,V c,V b,float r){p=sub(p,c);V q=v(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);V m=v(fmaxf(q.x,0),fmaxf(q.y,0),fmaxf(q.z,0));return len(m)+fminf(fmaxf(q.x,fmaxf(q.y,q.z)),0)-r;}
static inline float torus(V p,V c,float R,float r){p=sub(p,c);float q=sqrtf(p.x*p.x+p.z*p.z)-R;return sqrtf(q*q+p.y*p.y)-r;} // ring in xz, faces y
static inline float hs(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffff)/65535.f;}
static float noise(V p){int i=floorf(p.x),j=floorf(p.y),k=floorf(p.z);float x=p.x-i,y=p.y-j,z=p.z-k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
#define L(a,b,t) ((a)+((b)-(a))*(t))
 return L(L(L(hs(i,j,k),hs(i+1,j,k),x),L(hs(i,j+1,k),hs(i+1,j+1,k),x),y),L(L(hs(i,j,k+1),hs(i+1,j,k+1),x),L(hs(i,j+1,k+1),hs(i+1,j+1,k+1),x),y),z);}
static float fbm(V p,int n){float a=.5f,s=0;while(n--){s+=a*noise(p);p=mul(p,2.03f);a*=.5f;}return s;}
static float ridge(V p,int n){float a=.5f,s=0;while(n--){s+=a*(1-fabsf(2*noise(p)-1));p=mul(p,2.1f);a*=.5f;}return s;}
typedef struct{float d;int m;}D;
static inline D mn(D a,float d,int m){if(d<a.d){a.d=d;a.m=m;}return a;}
D map(V p); // from the scene
extern float ZOOM,YAW,PITCH,ROLL,CX,CY; extern V KEY,FILL,RIM; extern int WW,HH;
static float *out;
static V turn(V p){return rZ(rX(rY(p,0),0),0);}
static V cam(V p){p=rX(p,PITCH);p=rZ(p,YAW);return p;}
static void *work(void*a){int t=(long)a;V o,dx=cam(rY(v(1,0,0),ROLL)),up=cam(rY(v(0,0,1),ROLL)),dir=cam(v(0,1,0));(void)turn;
 V K=nrm(cam(KEY)),F=nrm(cam(FILL)),R=nrm(cam(RIM));
 for(int y=t;y<HH;y+=2)for(int x=0;x<WW;x++){float u=(x-WW*.5f)/(HH*.5f)/ZOOM+CX,w=-(y-HH*.5f)/(HH*.5f)/ZOOM+CY;
  o=add(add(mul(dx,u),mul(up,w)),mul(dir,-6));V rd=nrm(add(dir,add(mul(dx,(u-CX)*.12f),mul(up,(w-CY)*.12f))));float s=0;D h={9,0};int i;
  for(i=0;i<220&&s<13;i++){h=map(add(o,mul(rd,s)));if(h.d<.0012f)break;s+=h.d*.62f;}
  float*q=out+(y*WW+x)*10;if(s>=13||h.d>.02f){q[5]=0;q[4]=99;continue;}
  V p=add(o,mul(rd,s));float e=.0022f;V n=nrm(v(map(v(p.x+e,p.y,p.z)).d-map(v(p.x-e,p.y,p.z)).d,map(v(p.x,p.y+e,p.z)).d-map(v(p.x,p.y-e,p.z)).d,map(v(p.x,p.y,p.z+e)).d-map(v(p.x,p.y,p.z-e)).d));
  float sh=1,z=.03f;for(int j=0;j<40&&z<3;j++){float d=map(add(p,mul(K,z))).d;sh=fminf(sh,9*d/z);if(sh<.01f)break;z+=cl(d,.015f,.12f);}sh=cl(sh,0,1);
  float ao=0,k=1;for(int j=1;j<=6;j++){float r=.035f*j*j*.6f+.02f;ao+=(r-map(add(p,mul(n,r))).d)*k;k*=.72f;}ao=cl(1-1.5f*ao,0,1);
  float wrap=cl((dot(n,K)+.18f)/1.18f,0,1);q[0]=wrap*sh;q[1]=cl(dot(n,F)*.6f+.4f,0,1);float fr=1-cl(-dot(n,rd),0,1);q[2]=cl(dot(n,R),0,1)*powf(fr,1.6f)*2.2f;q[3]=ao;q[4]=s;q[5]=h.m;
  V hv=nrm(sub(K,rd));q[6]=powf(cl(dot(n,hv),0,1),38)*sh;q[7]=-dot(n,rd);q[8]=dot(n,dx);q[9]=dot(n,up);}
 return 0;}
// Three ways to run it: <out> paints light; "grid" <out> N x0 y0 z0 x1 y1 z1 samples the shape; "at" <points> <out> gives material and shade.
static float gB[6];static int gN[3];static void*gw(void*a){int t=(long)a;for(int k=t;k<gN[2];k+=2)for(int j=0;j<gN[1];j++)for(int i=0;i<gN[0];i++){V p=v(gB[0]+(gB[3]-gB[0])*i/(gN[0]-1),gB[1]+(gB[4]-gB[1])*j/(gN[1]-1),gB[2]+(gB[5]-gB[2])*k/(gN[2]-1));out[((size_t)k*gN[1]+j)*gN[0]+i]=map(p).d;}return 0;}
int main(int c,char**a){
 if(c>2&&!strcmp(a[1],"grid")){for(int i=0;i<6;i++)gB[i]=atof(a[4+i]);float L=0;for(int i=0;i<3;i++)L=fmaxf(L,gB[3+i]-gB[i]);int N=atoi(a[3]);for(int i=0;i<3;i++)gN[i]=(int)(N*(gB[3+i]-gB[i])/L)+2;out=calloc((size_t)gN[0]*gN[1]*gN[2],4);pthread_t t[2];for(long i=0;i<2;i++)pthread_create(&t[i],0,gw,(void*)i);for(int i=0;i<2;i++)pthread_join(t[i],0);FILE*f=fopen(a[2],"wb");fwrite(gN,4,3,f);fwrite(out,4,(size_t)gN[0]*gN[1]*gN[2],f);fclose(f);return 0;}
 if(c>3&&!strcmp(a[1],"at")){FILE*f=fopen(a[2],"rb"),*g=fopen(a[3],"wb");float q[6];while(fread(q,4,6,f)==6){V p=v(q[0],q[1],q[2]),n=nrm(v(q[3],q[4],q[5]));float ao=0,k=1;for(int j=1;j<=6;j++){float r=.02f*j*j+.02f;ao+=(r-map(add(p,mul(n,r))).d)*k;k*=.72f;}float o[2]={(float)map(p).m,cl(1-1.3f*ao,0,1)};fwrite(o,4,2,g);}fclose(g);return 0;}
out=calloc(WW*HH*10,4);pthread_t t[2];for(long i=0;i<2;i++)pthread_create(&t[i],0,work,(void*)i);for(int i=0;i<2;i++)pthread_join(t[i],0);
 FILE*f=fopen(a[1],"wb");fwrite(&WW,4,1,f);fwrite(&HH,4,1,f);fwrite(out,4,(size_t)WW*HH*10,f);fclose(f);return 0;}
