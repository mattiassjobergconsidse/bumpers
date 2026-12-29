"""Print of the fifties: two flat tones, one thick brushed line, colours a little out of register. terminal() is the same figure on a green screen."""
import numpy as np,cv2
from paint import hexf,noise
from film import _lines
def advert(b,pal,ink,seed=1,steps=(.30,.80),spot=1.,edge=None):
  h,w=b.shape[:2];s=h/1100;key,fill,rim,ao,dep,mat,spec,face,nx,nz=[b[...,i] for i in range(10)];on=mat>0;D,M,H=[np.zeros((h,w,3),'f4') for _ in range(3)]
  for m,q in pal.items():
    k=mat==m
    for z,c in zip((D,M,H),q): z[k]=hexf(c)
  lu=cv2.GaussianBlur(cv2.medianBlur((np.clip(key*(.4+.6*ao)+.12*fill,0,1.6)).astype('f4'),5),(0,0),2.6*s);sm=lambda v,t,k=22:np.clip((v-t)*k+.5,0,1)[...,None]
  img=D+(M-D)*sm(lu,steps[0]);img=img+(H-img)*sm(lu,steps[1]);img=img+(1-img)*sm(cv2.GaussianBlur(spec,(0,0),1.5*s),.62)*.9*spot
  if edge: img=img+(hexf(edge)-img)*sm(cv2.GaussianBlur(rim*(.3+.7*ao),(0,0),2*s),.42)
  img=np.roll(img,(int(3*s),int(-3*s)),(0,1))*.999;L=_lines(dep,mat,nx,nz,on,s);n=noise(h,w,40*s,seed);L=cv2.GaussianBlur(cv2.dilate(L,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(max(2,int(3*s)),)*2)).astype('f4'),(0,0),.9*s);L=np.clip((L-.45+.2*(n-.5))*5+.5,0,1);bl=np.clip((.10-lu)*22+.5,0,1);k=np.maximum(L,bl)[...,None];img=img*(1-k)+hexf(ink)*k
  r=np.random.default_rng(seed).random((h,w)).astype('f4');r=cv2.GaussianBlur(r,(0,0),1.1*s+.4);r=(r-r.mean())/r.std();img=img*(1+r[...,None]*.030);out=cv2.dilate(on.astype('u1'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*int(4*s)+1,)*2));ol=(out>0)&~on;img[ol]=hexf(ink);al=cv2.GaussianBlur(out.astype('f4'),(0,0),.8)
  return (np.dstack([np.clip(img,0,1),al])*255).astype('u1')
def terminal(b,col='#4aff8a',seed=1):
  h,w=b.shape[:2];s=h/1100;key,fill,rim,ao,dep,mat,spec,face,nx,nz=[b[...,i] for i in range(10)];on=mat>0;L=_lines(dep,mat,nx,nz,on,s);L=cv2.dilate(L,np.ones((2,2)));t=cv2.GaussianBlur(key*(.4+.6*ao)+.2*fill,(0,0),2*s);yy=np.arange(h)[:,None]/(4.6*s);sc=np.clip(np.sin(yy*3.1416)*1.6+.4,0,1);v=np.clip(t*.42*sc+.05+(mat==2)*.8,0,1);v=np.maximum(v,L*.95);g=cv2.GaussianBlur(v,(0,0),7*s)*.5;v=np.clip(v+g,0,1.25);c=hexf(col);img=c*v[...,None]+(1-c)*np.clip(v-.85,0,1)[...,None]*1.6;al=cv2.GaussianBlur(cv2.dilate(on.astype('u1'),np.ones((3,3))).astype('f4'),(0,0),1);return (np.dstack([np.clip(img*.92+.02,0,1),al])*255).astype('u1')
