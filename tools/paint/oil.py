"""Airbrush and oil: no outlines. Coloured lights mix on the figure, metal mirrors sky and fire, and brush strokes follow the form."""
import numpy as np,cv2
from paint import hexf,noise
def lic(h,w,ang,seed,L=14,size=1.6):
  """noise smeared along a direction field: brush strokes"""
  r=np.random.default_rng(seed).random((h,w)).astype('f4');r=cv2.GaussianBlur(r,(0,0),size);yy,xx=np.mgrid[0:h,0:w].astype('f4');dx,dy=np.cos(ang).astype('f4'),np.sin(ang).astype('f4');o=r.copy()
  for s in(1,-1):
    x,y=xx.copy(),yy.copy()
    for _ in range(L//2): x+=s*1.7*dx;y+=s*1.7*dy;o+=cv2.remap(r,x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
  o=(o-o.mean())/(o.std()+1e-6);return np.clip(o,-2.5,2.5)
LIGHT=dict(key='#fff0d8',keys=1.15,cold='#3a68d8',colds=.75,warm='#ff7a1c',warms=1.5,amb='#3a2a5a',ambs=.55,sky='#5a90f0',high='#e8f4ff',ground='#ff8a28',dark='#0c0a1c')
def oil(b,pal,light=None,seed=1,stroke=.07,glow=None):
  """pal: material -> albedo, or (albedo, 'metal'|'gloss'|'dull'); 2 shines by itself."""
  q={**LIGHT,**(light or {})};h,w=b.shape[:2];key,fill,rim,ao,dep,mat,spec,face,nx,nz=[b[...,i] for i in range(10)];on=mat>0;s=h/1100
  g=lambda a,k:cv2.GaussianBlur(a,(0,0),k*s);C={k:hexf(v) for k,v in q.items() if isinstance(v,str)}
  key=g(key,1.0);n=noise(h,w,70*s,seed);A=np.zeros((h,w,3),'f4');metal=np.zeros((h,w),'f4');gl=np.full((h,w),.25,'f4')
  for m,v in pal.items():
    if not isinstance(m,int): continue
    c,kind=v if isinstance(v,tuple) else (v,'dull');k=mat==m;A[k]=hexf(c);metal[k]=1. if kind=='metal' else 0;gl[k]={'metal':1.,'gloss':.7,'dull':.12}[kind]
  A=A**1.15*(1+(n[...,None]-.5)*.28)
  e=lambda x:x[...,None]
  cold=np.clip(fill-.45,0,1)*1.6;lit=e(key)*C['key']*q['keys']+e(cold*(.3+.7*ao))*C['cold']*q['colds']+e(ao)*C['amb']*q['ambs']
  img=A*lit
  # chrome: the sky above, a dark line, the fire below
  t=np.clip(nz*.5+.5+(n-.5)*.10,0,1);xs=[0,.30,.46,.52,.62,.80,1];cs=[C['ground']*.55,C['ground'],C['dark']*1.6,C['dark'],C['sky']*.7,C['sky'],C['high']]
  env=np.dstack([np.interp(t,xs,[c[i] for c in cs]) for i in range(3)]).astype('f4');env=env*(.30+.70*e(ao))*(.45+.75*e(key))
  M=e(metal);tone=A/np.maximum(A.max(-1,keepdims=True),.05);img=img*(1-M)+(env*tone*1.05+A*lit*.35)*M
  img+=e(np.clip(rim,0,1.4)*(.25+.75*ao)*(.35+.65*np.maximum(metal,gl)))*C['warm']*q['warms']*(.55+.45*A)
  edge=np.clip(1-face,0,1)**2.2*np.clip(fill-.35,0,1)*2.2*(.3+.7*ao);img+=e(edge)*C['cold']*q['colds']*.9
  img+=e(np.clip(spec,0,1)**.8*gl*1.1)*(.6*C['high']+.4)
  img*=e(.35+.65*np.clip(ao*1.5,0,1))
  if 'line' in q: # a fine drawn line, as in a field guide
    d=np.where(on,dep,30.).astype('f4');gg=np.hypot(cv2.Sobel(d,cv2.CV_32F,1,0),cv2.Sobel(d,cv2.CV_32F,0,1));e1=np.clip((gg*s-.16)*4,0,1);bx,bz=g(nx,.8),g(nz,.8);cr=sum(np.hypot(cv2.Sobel(v,cv2.CV_32F,1,0),cv2.Sobel(v,cv2.CV_32F,0,1)) for v in(bx,bz));e2=np.clip((cr*s-.62)*1.1,0,.6);me=(cv2.morphologyEx(mat,cv2.MORPH_GRADIENT,np.ones((3,3)))>0)*.7;L=np.maximum(np.maximum(cv2.dilate(e1.astype('f4'),np.ones((2,2))),e2),me).astype('f4');L=cv2.GaussianBlur(L,(0,0),.6)*.85;img=img*(1-e(L))+hexf(q['line'])*e(L)
  ang=np.arctan2(g(nx,2.5),g(nz,2.5))+n*.7;st=lic(h,w,ang,seed+5,int(18*s)+4,1.5*s);img*=1+e(st)*stroke;img=img/(1+np.maximum(img-.75,0)*.55)
  z=mat==2;gc=hexf(glow or pal.get('glow','#ffb43a'))
  if z.any():
    f=np.clip(face*1.1,0,1);v=gc*(.75+.5*e(f))+(1-gc)*e(np.clip(f-.72,0,1))*2.2;img=np.where(e(z),v,img);z1=z.astype('f4');H=np.maximum(g(z1,5)*1.1,np.maximum(g(z1,16)*1.0,g(z1,40)*.7));img=1-(1-np.clip(img,0,1))*(1-np.clip(e(H)*(1-z1[...,None]),0,.8)*gc)
  al=cv2.GaussianBlur(cv2.erode(on.astype('f4'),np.ones((3,3))),(0,0),.9);return (np.dstack([np.clip(img,0,1),al])*255).astype('u1')
