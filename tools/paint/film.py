"""Two ways to print a figure: still() is a frame of an old black-and-white film, neon() is ink with two coloured lamps."""
import numpy as np,cv2
from paint import hexf,noise
def _parts(b,s): return [b[...,i] for i in range(10)]
def _lines(dep,mat,nx,nz,on,s):
  d=np.where(on,dep,30.).astype('f4');gg=np.hypot(cv2.Sobel(d,cv2.CV_32F,1,0),cv2.Sobel(d,cv2.CV_32F,0,1));e=np.clip((gg*s-.18)*4,0,1);bx,bz=[cv2.GaussianBlur(q,(0,0),1.1*s) for q in(nx,nz)];cr=sum(np.hypot(cv2.Sobel(q,cv2.CV_32F,1,0),cv2.Sobel(q,cv2.CV_32F,0,1)) for q in(bx,bz));r=max(1,int(round(2*s)));K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1));m=(cv2.morphologyEx(mat,cv2.MORPH_GRADIENT,np.ones((3,3)))>0).astype('f4');return np.clip(np.maximum(np.maximum(cv2.dilate(e.astype('f4'),K),np.clip((cr*s-.6)*1.5,0,.9)),m*.85),0,1)
def tones(b,pal,seed=1):
  """grey picture 0..1 with hard film light. pal: material -> grey"""
  h,w=b.shape[:2];s=h/1100;key,fill,rim,ao,dep,mat,spec,face,nx,nz=_parts(b,s);on=mat>0;A=np.zeros((h,w),'f4')
  for m,v in pal.items(): A[mat==m]=v
  key=cv2.GaussianBlur(key,(0,0),1.1*s);t=A*(1.25*key+.16*ao+.30*np.clip(fill-.5,0,1)*ao)+rim*(.3+.7*ao)*.62*(.4+.6*A)+np.clip(spec,0,1)*.45;t=t/(1+np.maximum(t-.7,0)*.6)
  z=(mat==2).astype('f4');t=np.where(mat==2,.75+.35*np.clip(face,0,1),t);t=np.maximum(t,cv2.GaussianBlur(z,(0,0),12*s)*.8);return np.clip(t*1.12-.04,0,1),on,_lines(dep,mat,nx,nz,on,s)
def still(b,pal,seed=1,dots=0):
  h,w=b.shape[:2];s=h/1100;t,on,L=tones(b,pal,seed);r=np.random.default_rng(seed).random((h//2+1,w//2+1)).astype('f4');r=cv2.resize(cv2.GaussianBlur(r,(0,0),.8),(w,h));r=(r-r.mean())/r.std();t=t*(1-L*.55);t=np.clip(t+r*.05,0,1)
  if dots:
    yy,xx=np.mgrid[0:h,0:w].astype('f4');u,v=(xx+yy)*.7071/dots,(xx-yy)*.7071/dots;c=(np.cos(6.2832*u)+np.cos(6.2832*v))*.25+.5;t=t*.45+.55*np.clip((t-c)*5+.5,0,1)
  al=cv2.GaussianBlur(on.astype('f4'),(0,0),.8);return (np.dstack([t,t,t,al])*255).astype('u1')
def neon(b,pal,left,right,ink,seed=1,hatch=1.,glow='#e8ff5a'):
  """pal: material -> (dark, middle, light)"""
  h,w=b.shape[:2];s=h/1100;key,fill,rim,ao,dep,mat,spec,face,nx,nz=_parts(b,s);on=mat>0;n=noise(h,w,60*s,seed);D,M,H=[np.zeros((h,w,3),'f4') for _ in range(3)]
  for m,q in pal.items():
    k=mat==m
    for z,c in zip((D,M,H),q): z[k]=hexf(c)
  lu=cv2.GaussianBlur(key*(.35+.65*ao)+.22*fill*ao,(0,0),1.5*s);yy,xx=np.mgrid[0:h,0:w].astype('f4');a=np.arctan2(nz,nx);ph=(xx*np.cos(.9)+yy*np.sin(.9))/(7.5*s)+a*3+n*3;hh=np.abs((ph/6.2832*2.2)%1-.5)*2;e=lambda x:x[...,None]
  sm=lambda v,t,k:np.clip((v-t)*k+.5,0,1);img=D+(M-D)*e(sm(lu,.34,7));img=img+(H-img)*e(sm(lu,.74,5));img=img+(1-img)*e(sm(spec,.5,6))*.7
  cl=np.clip(fill-.5,0,1)*np.clip(1.1-face,0,1)*3.2*(.3+.7*ao);img=img+(hexf(left)-img)*e(sm(cl,.38,7));img=img+(hexf(right)-img)*e(sm(rim*(.3+.7*ao),.30,8))
  L=_lines(dep,mat,nx,nz,on,s);bl=np.clip(sm(-lu,-.13,14)*(1-np.clip(cl*2,0,1))*(1-np.clip(rim*2.5,0,1)),0,1);hs=sm(hh,1.15-np.clip((.36-lu)/.26,0,1)*.9,7)*(lu<.36)*hatch*(1-np.clip(cl*2,0,1))*(1-np.clip(rim*3,0,1));cav=np.clip((.26-ao)*5,0,1);k=np.maximum(np.maximum(L,bl*.9),np.maximum(hs*.85,cav));k=np.where(mat==2,L*.6,k);img=img*(1-e(k))+hexf(ink)*e(k)
  z=mat==2
  if z.any(): g=hexf(glow);img=np.where(e(z),g*(.75+.4*e(face))+(1-g)*e(np.clip(face-.75,0,1))*2,img);z1=z.astype('f4');H_=np.maximum(cv2.GaussianBlur(z1,(0,0),6*s),cv2.GaussianBlur(z1,(0,0),24*s)*1.3)*(1-z1);img=1-(1-np.clip(img,0,1))*(1-e(np.clip(H_,0,.8))*g)
  al=cv2.GaussianBlur(on.astype('f4'),(0,0),.8);return (np.dstack([np.clip(img,0,1),al])*255).astype('u1')
