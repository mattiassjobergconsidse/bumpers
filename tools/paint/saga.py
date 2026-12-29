"""Old fairy-tale print: thin washes of watercolour that pool at the edges, on rough paper, under a brown pen line."""
import numpy as np,cv2
from paint import hexf,noise
from film import _lines
def paper(h,w,s,seed): # grain of the sheet, about 0 with a spread of 1
  r=np.random.default_rng(seed);k=max(1,int(round(s)));n=r.random((h//k+2,w//k+2)).astype('f4');n=cv2.GaussianBlur(n,(0,0),1.1);n=(n-n.mean())/n.std();return cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)
def saga(b,ramps,ink,seed=1,glow='#ffd070',warm='#f0b060',cold='#6a90a8',line=1.,tone=1.):
  """ramps: material -> colours from dark to light. warm and cold: the light of a fire from the right, and of the snow from the left"""
  h,w=b.shape[:2];s=h/1100;key,fill,rm,ao,dep,mat,spec,face,nx,nz=[b[...,i] for i in range(10)];on=mat>0;e=lambda x:x[...,None];G=lambda a,k:cv2.GaussianBlur(a.astype('f4'),(0,0),max(.3,k*s))
  n=noise(h,w,150*s,seed);n2=noise(h,w,34*s,seed+1);g=paper(h,w,1.7*s,seed+2)
  t=(G(key*(.45+.55*ao),3)*.72+.30*fill*ao+.22*ao*(nz+1)*.5+(n-.5)*.22+(n2-.5)*.08)*tone
  # three washes, each with a darker edge where the water dried
  q=t*4.2+.3;f=np.floor(q);u=q-f;pool=np.exp(-u/.10)*.5+np.exp(-(1-u)/.05)*.2;t2=np.clip(.62*t+.38*(f+np.clip((u-.10)*2.4,0,1))/4.4-pool*.055+g*.018,0,1)
  img=np.zeros((h,w,3),'f4')
  for m,c in ramps.items():
    k=mat==m
    if k.any(): c=np.float32([hexf(x) for x in c]);x=np.linspace(0,1,len(c));img[k]=np.stack([np.interp(t2[k],x,c[:,i]) for i in range(3)],1)
  r=np.clip(G(rm,2.5)*(.3+.7*ao)*1.1,0,.8);img=img+(hexf(warm)-img)*e(r);cl=np.clip(np.clip(fill-.50,0,1)*np.clip(1.15-face,0,1)*2.2*(.3+.7*ao),0,.55);img=img+(hexf(cold)-img)*e(cl);img=img+(1-img)*e(np.clip(spec-.3,0,1)*.45)
  # the pen: thin in the light, thick below
  L=_lines(dep,mat,nx,nz,on,s*.62);L=G(L,.7);L=L*np.clip(1.25-t*.75,.35,1)*line;yy,xx=np.mgrid[0:h,0:w].astype('f4');ph=(xx*.80+yy*.60)/(8.2*s)+(G(nx,3)-G(nz,3))*5+n*2;ha=np.clip((np.clip((.24-t)*3.0,0,.55)-np.abs((ph%1)-.5)*2+.02)*5+.5,0,1)*(t<.24)*.55*(mat!=2);cav=np.clip((.30-ao)*3.6,0,.9);k=np.clip(np.maximum(np.maximum(L,ha),cav),0,1);k=np.where(mat==2,L*.4,k)
  img=img*(1-e(k)*.92)+hexf(ink)*e(k)*.92
  z=mat==2
  if z.any(): c=hexf(glow);img=np.where(e(z),c*(.82+.3*e(face))+(1-c)*e(np.clip(face-.6,0,1))*1.8,img);z1=z.astype('f4');H=np.maximum(G(z1,6),G(z1,30)*1.5)*(1-z1);img=1-(1-np.clip(img,0,1))*(1-e(np.clip(H,0,.75))*c)
  al=cv2.GaussianBlur(on.astype('f4'),(0,0),.8);return (np.dstack([np.clip(img*(1+e(g)*.014),0,1),al])*255).astype('u1')
