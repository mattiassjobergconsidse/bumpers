"""Turns the light of a sculpted figure into ink and airbrush. grade(buffer, palette) -> RGBA (uint8)."""
import numpy as np,cv2,subprocess,os,sys
P=os.path.dirname(os.path.abspath(__file__))
def render(name,tag=None,**defs):
  tag=tag or name;o=f'/tmp/{tag}.buf';src=next(f'{d}/{name}.c' for d in(os.path.dirname(os.path.abspath(sys.argv[0])),P) if os.path.exists(f'{d}/{name}.c'))
  subprocess.run(['gcc','-O3','-march=native','-ffast-math','-w','-I'+P,*[f'-D{k}={v}' for k,v in defs.items()],src,'-o',f'/tmp/{tag}.x','-lm','-lpthread'],check=True)
  subprocess.run([f'/tmp/{tag}.x',o],check=True);return load(o)
def load(o):
  f=open(o,'rb');w,h=np.fromfile(f,'i4',2);return np.fromfile(f,'f4').reshape(h,w,10)
def hexf(c): c=c.lstrip('#');c=c if len(c)>3 else ''.join(q*2 for q in c);return np.float32([int(c[i:i+2],16)/255 for i in(0,2,4)])
def noise(h,w,s,seed):
  r=np.random.default_rng(seed);n=np.zeros((h,w),'f4');a=1.
  for k in range(4): q=r.random((max(2,int(h/s))+2,max(2,int(w/s))+2)).astype('f4');n+=a*cv2.resize(q,(w,h),interpolation=cv2.INTER_CUBIC);a*=.5;s=max(2,s/2)
  return (n-n.min())/(np.ptp(n)+1e-6)
def grade(b,pal,ink=1.,hatch=1.,seed=1,glow='#fff2b0'):
  """pal: material -> (shadow, middle, light); 'key','fill','rim' colours of the lights."""
  h,w=b.shape[:2];key,fill,rim,ao,dep,mat,spec,face=[b[...,i] for i in range(8)];on=mat>0
  n1=noise(h,w,60,seed);n2=noise(h,w,9,seed+1)
  lum=key*(.35+.65*ao)+.13*fill*ao;lum=lum*(.86+.28*n1)+(n2-.5)*.10
  # airbrush with a few steps, so that it reads as painted
  st=6;q=lum*st;fl=np.floor(q);t=np.clip((q-fl-.5)*3.2+.5,0,1);lum2=np.clip((fl+t)/st,0,1);lum=.45*lum+.55*lum2
  img=np.zeros((h,w,3),'f4')
  for m,(a,c,e) in ((k,v) for k,v in pal.items() if isinstance(k,int)):
    k=mat==m;L=lum[k][:,None];A,B,C=hexf(a),hexf(c),hexf(e)
    img[k]=np.where(L<.42,A+(B-A)*(L/.42),B+(C-B)*np.clip((L-.42)/.48,0,1))
  img+=np.clip(spec*.75,0,1)[...,None]*hexf(pal['key'])*on[...,None]*pal.get('gloss',.8)
  img+=(np.clip(rim,0,1.2)*(.35+.65*ao))[...,None]*hexf(pal['rim'])*on[...,None]*.95
  img+=((np.clip(fill-.55,0,1)*ao*np.clip(1-key*1.6,0,1)))[...,None]*hexf(pal['fill'])*on[...,None]*.75
  # ink: outlines, creases, and hatching in the dark
  d=np.where(on,dep,30.).astype('f4');gx=cv2.Sobel(d,cv2.CV_32F,1,0,ksize=3);gy=cv2.Sobel(d,cv2.CV_32F,0,1,ksize=3);e1=np.clip((np.hypot(gx,gy)-.28)*3,0,1)
  nx=cv2.GaussianBlur(b[...,8],(0,0),1.1);nz=cv2.GaussianBlur(b[...,9],(0,0),1.1)
  e2=np.hypot(cv2.Sobel(nx,cv2.CV_32F,1,0),cv2.Sobel(nx,cv2.CV_32F,0,1))+np.hypot(cv2.Sobel(nz,cv2.CV_32F,1,0),cv2.Sobel(nz,cv2.CV_32F,0,1));e2=np.clip((e2-1.15)*1.1,0,1)*np.clip(1.25-lum*1.3,0,1)
  me=(cv2.morphologyEx(mat,cv2.MORPH_GRADIENT,np.ones((3,3)))>0).astype('f4')
  L=np.maximum(cv2.dilate(e1,np.ones((3,3))),np.maximum(e2*.85,me*.8))
  cav=np.clip((.42-ao)*2.4,0,1)
  yy,xx=np.mgrid[0:h,0:w].astype('f4');s=h/1200;ang=b[...,8]*1.4;ph=(xx*.72+yy*.70+ang*26*s+n1*22*s)/(6.6*s)
  hw=np.clip((.30-lum)*2.6,0,.62);ha=((np.abs((ph%1)-.5)*2)<hw)*hatch*.62*on
  k=np.clip(np.maximum(np.maximum(L,cav),cv2.GaussianBlur(ha.astype('f4'),(0,0),.7)),0,1)*ink
  k=np.where(mat==2,np.minimum(k,L*.7),k)
  img=img*(1-k[...,None])+hexf(pal['ink'])*k[...,None]
  eye=mat==2
  if eye.any() and glow:
    ev=(np.clip(face*1.25,0,1)**1.3)[...,None]*hexf(glow);img=np.where(eye[...,None],ev*(1-k[...,None]*.6),img)
  al=cv2.GaussianBlur(on.astype('f4'),(0,0),.8);u=np.clip(img,0,1)
  return (np.dstack([u,al])*255).astype('u1')
def half(a): # smooth: made at double size
  f=a.astype('f4');al=f[...,3:]/255;f[...,:3]*=al;s=cv2.resize(f,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);z=s[...,3:]/255;s[...,:3]/=np.maximum(z,1e-4);return np.clip(s,0,255).astype('u1')
def save(a,f): cv2.imwrite(f,cv2.cvtColor(a,cv2.COLOR_RGBA2BGRA))
def EYE(i='#3a8a6a',l='#a0f0c0',d='#1a3a30'): return {8:('#5a4a44','#d8ccb8','#fffaf0'),9:(d,i,l),10:('#020202','#080808','#202020')}
GRIM={1:('#1c2430','#6f8a6a','#e6e2a8'),2:('#000','#fff','#fff'),3:('#3a2a1c','#b89a5a','#f6ecc0'),4:('#0a0204','#3a0608','#7a1210'),5:('#200406','#6a0e10','#c03020'),'key':'#fff0c0','fill':'#2a7a86','rim':'#ff4a1c','ink':'#0a0608'}
if __name__=='__main__':
  b=render('hollow');a=half(grade(b,GRIM));bg=np.full(a.shape[:2]+(3,),(18,30,36),'u1');al=a[...,3:]/255.;cv2.imwrite('/tmp/h.png',cv2.cvtColor((a[...,:3]*al+bg*(1-al)).astype('u1'),cv2.COLOR_RGB2BGR))
