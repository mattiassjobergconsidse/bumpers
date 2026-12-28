"""Comic-book ink: flat bands of strong colour, brushed edges, black shadows and two hard coloured rims."""
import numpy as np,cv2
from paint import hexf,noise
def comic(b,pal,seed=1,steps=(.17,.36,.62,.86),shade=1.,line=1.):
  """pal: material -> (dark, middle, light, highlight); 'rim' warm side, 'edge' cold side, 'ink', 'glow' for material 2, 'hot' for 5."""
  h,w=b.shape[:2];key,fill,rim,ao,dep,mat,spec,face,nx,nz=[b[...,i] for i in range(10)];on=mat>0;s=h/1200
  n1=noise(h,w,46*s,seed);lum=cv2.GaussianBlur(key*(.3+.7*ao)+.26*fill*ao,(0,0),1.2*s)*(.9+.2*n1)
  ang=np.arctan2(nz,nx)*30+n1*7;yy,xx=np.mgrid[0:h,0:w].astype('f4');ang=ang+(xx+yy)*.035/s
  tooth=np.abs((ang/6.2832%1)-.5)*2;lu=lum+(tooth-.5)*.085
  sm=lambda v,t,k=26: np.clip((v-t)*k+.5,0,1)[...,None]
  a,c,e,g=[np.zeros((h,w,3),'f4') for _ in range(4)]
  for m,q in pal.items():
    if isinstance(m,int):
      k=mat==m
      for z,col in zip((a,c,e,g),q): z[k]=hexf(col)
  img=a*1.;img=img+(c-img)*sm(lu,steps[1]);img=img+(e-img)*sm(lu,steps[2]);img=img+(g-img)*sm(lu,steps[3],18)
  img=img+(1-img)*sm(spec,.55,8)*.8
  dark=np.clip(1-key*2.5,0,1);rr=rim*(.3+.7*ao);img=img+(hexf(pal['rim'])-img)*sm(rr,.34,12)*on[...,None]
  cold=np.clip(fill-.62,0,1)*np.clip(1.15-face,0,1)**1.2*3.2*(.3+.7*ao)*(.35+.65*dark);img=img+(hexf(pal['edge'])-img)*sm(cold,.42,12)*on[...,None]
  # ink
  d=np.where(on,dep,30.).astype('f4');gg=np.hypot(cv2.Sobel(d,cv2.CV_32F,1,0),cv2.Sobel(d,cv2.CV_32F,0,1));e1=np.clip((gg-.22/s)*4,0,1)
  bx,bz=cv2.GaussianBlur(nx,(0,0),1.2*s),cv2.GaussianBlur(nz,(0,0),1.2*s);cr=sum(np.hypot(cv2.Sobel(q,cv2.CV_32F,1,0),cv2.Sobel(q,cv2.CV_32F,0,1)) for q in(bx,bz))
  e2=np.clip((cr*s-.62)*1.7,0,1)*np.clip(1.35-lum,.25,1)
  me=(cv2.morphologyEx(mat,cv2.MORPH_GRADIENT,np.ones((3,3)))>0).astype('f4');r=max(1,int(round(2.2*s)));K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
  L=np.maximum(cv2.dilate(e1,K),np.maximum(e2,cv2.dilate(me,np.ones((2,2)))*.9))*line
  black=np.clip((steps[0]-lu)*16+.5,0,1)*shade*(1-np.clip(rr*3,0,1))*(1-np.clip(cold*2.4,0,1));cav=np.clip((.30-ao)*5,0,1)
  k=np.clip(np.maximum(np.maximum(L,black),cav),0,1);k=np.where((mat==2)|(mat==5),L*.8,k)[...,None];img=img*(1-k)+hexf(pal['ink'])*k
  for m,n in((2,'glow'),(5,'hot')):
    z=mat==m
    if z.any() and n in pal: q=np.clip(face*1.3,0,1)[...,None];col=hexf(pal[n]);v=col*np.minimum(1,.72+q*.5)+(1-col)*sm(q[...,0],.97,10)*.6;img=np.where(z[...,None],v*(1-k),img)
  z=(mat==2).astype('f4')
  if z.any() and 'glow' in pal: H=np.clip(cv2.GaussianBlur(cv2.dilate(z,K),(0,0),7*s)*1.3,0,.75)*(z<1);img=1-(1-img)*(1-H[...,None]*hexf(pal['glow']))
  al=cv2.GaussianBlur(on.astype('f4'),(0,0),.8);return (np.dstack([np.clip(img,0,1),al])*255).astype('u1')
