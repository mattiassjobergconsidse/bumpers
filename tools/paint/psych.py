"""Black-light poster: engraved lines that follow the form over a ramp from night blue through violet, pink and orange to yellow."""
import numpy as np,cv2
from paint import hexf,noise
from film import _lines
def psych(b,ramps,ink,rim,seed=1,glow='#ffe04a',engrave=1.,tone=1.):
  """ramps: material -> colours from dark to light"""
  h,w=b.shape[:2];s=h/1100;key,fill,rm,ao,dep,mat,spec,face,nx,nz=[b[...,i] for i in range(10)];on=mat>0;n=noise(h,w,70*s,seed);G=lambda a,k:cv2.GaussianBlur(a.astype('f4'),(0,0),k*s);e=lambda x:x[...,None]
  t=np.clip((G(key*(.35+.65*ao),1.8)*.92+.20*fill*ao+.10*(nz+1)*.5*ao+(n-.5)*.10)*tone,0,1.1);img=np.zeros((h,w,3),'f4')
  for m,q in ramps.items():
    k=mat==m
    if k.any(): c=np.float32([hexf(x) for x in q]);x=np.linspace(0,1,len(q));img[k]=np.dstack([np.interp(t[k],x,c[:,i]) for i in range(3)])[0]
  # engraved lines: closer and thicker in the shade, bending round the form
  bx,bz=G(nx,2.2),G(nz,2.2);yy,xx=np.mgrid[0:h,0:w].astype('f4');ph=(yy*.86+xx*.32)/(6.6*s)+(bx*7.5-bz*5.5)+n*2.4;l=np.abs((ph/6.2832*2.4)%1-.5)*2;thick=np.clip((.66-t)/.60,0,1)**1.15*.92*engrave;eng=np.clip((thick-(1-l))*7+.5,0,1)*(thick>.05);eng*=np.isin(mat,[1,6,7,8,11]);L=_lines(dep,mat,nx,nz,on,s);blk=np.clip((.07-t)*20+.5,0,1);cav=np.clip((.24-ao)*5,0,1)
  cl=np.clip(fill-.52,0,1)*np.clip(1.12-face,0,1)*3.0*(.3+.7*ao);r2=np.clip((rm*(.3+.7*ao)-.30)*8+.5,0,1);c2=np.clip((cl-.36)*7+.5,0,1);k=np.maximum(np.maximum(L,blk),np.maximum(eng*.92,cav))*(1-.85*np.maximum(r2,c2));k=np.where(mat==2,L*.6,k)
  img=img+(1-img)*e(np.clip((spec-.45)*4,0,1))*.55;img=img*(1-e(k))+hexf(ink)*e(k);img=img+(hexf(rim[0])-img)*e(c2)*.95;img=img+(hexf(rim[1])-img)*e(r2)*.95
  z=mat==2
  if z.any(): g=hexf(glow);img=np.where(e(z),g*(.8+.3*e(face))+(1-g)*e(np.clip(face-.8,0,1))*2.5,img);z1=z.astype('f4');H=np.maximum(G(z1,7),G(z1,26)*1.4)*(1-z1);img=1-(1-np.clip(img,0,1))*(1-e(np.clip(H,0,.8))*g)
  al=cv2.GaussianBlur(on.astype('f4'),(0,0),.8);return (np.dstack([np.clip(img,0,1),al])*255).astype('u1')
