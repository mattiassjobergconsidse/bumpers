"""Backdrops painted in layers: planks, woods, fog, moon, splashes. All arrays are RGBA uint8."""
import sys,os,math,random,numpy as np,cv2
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import noise,hexf;from hair import surf,arr,over,strand,rgb,splat
def canvas(w,h,c): a=np.zeros((h,w,4),'u1');a[...,:3]=rgb(c);a[...,3]=255;return a
def tint(a,m,c,o=1.):
  """mixes colour c into a where mask m (0..1)"""
  m=np.clip(m*o,0,1)[...,None].astype('f4');a[...,:3]=(a[...,:3]*(1-m)+np.float32(rgb(c))*m).astype('u1');return a
def grad(h,w,stops):
  y=np.linspace(0,1,h);out=np.zeros((h,w,4),'u1');xs=[s[0] for s in stops]
  for i in range(3): out[...,i]=np.interp(y,xs,[rgb(s[1])[i] for s in stops])[:,None]
  out[...,3]=255;return out
def planks(w,h,cols,n,seed,ink='#080505',vertical=True):
  """Old floor boards. cols: dark, middle, light."""
  if not vertical: return np.rot90(planks(h,w,cols,n,seed,ink)).copy()
  r=np.random.default_rng(seed);x=np.linspace(0,n,w,endpoint=False);b=x.astype(int);off=r.random(n+2)*999
  g=noise(h//6,w,14,seed);g=cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC)
  yy=np.arange(h,dtype='f4')[:,None];wob=cv2.resize(noise(h//8,w//4,20,seed+1),(w,h),interpolation=cv2.INTER_CUBIC)
  grain=np.sin((x[None,:]-b[None,:])*46+wob*26+off[b][None,:])*.5+.5
  L=.34+.34*g+.16*grain+(r.random(n+2)[b][None,:]-.5)*.26
  st=5;q=L*st;fl=np.floor(q);L=.5*L+.5*np.clip((fl+np.clip((q-fl-.5)*3+.5,0,1))/st,0,1)
  a,c,e=[np.float32(rgb(k)) for k in cols];L=np.clip(L,0,1)[...,None];img=np.where(L<.5,a+(c-a)*L*2,c+(e-c)*(L*2-1))
  f=(x-b);gap=np.exp(-(np.minimum(f,1-f)*w/n/3.2)**2)[None,:]*np.ones((h,1),'f4')
  ends=np.zeros((h,w),'f4');s,ctx=surf(w,h);rr=random.Random(seed)
  for i in range(n):
    X=i*w/n;W=w/n;y=rr.random()*h*.3
    while y<h:
      ctx.set_source_rgba(0,0,0,.9);ctx.set_line_width(3);ctx.move_to(X,y);ctx.line_to(X+W,y+rr.uniform(-2,2));ctx.stroke()
      for q in(.2,.8): ctx.arc(X+W*q,y+14,3.4,0,7);ctx.fill();ctx.arc(X+W*q,y-14,3.4,0,7);ctx.fill()
      y+=h*(.16+rr.random()*.3)
    for _ in range(5): # cracks
      u,vv=X+W*rr.random(),rr.random()*h;l=h*.05*(1+rr.random()*2);strand(ctx,((u,vv),(u+3,vv+l*.3),(u-3,vv+l*.7),(u+rr.uniform(-5,5),vv+l)),2.2,rgb(ink),.85)
  img=img*(1-gap[...,None])+np.float32(rgb(ink))*gap[...,None];out=np.dstack([np.clip(img,0,255),np.full((h,w),255)]).astype('u1');return over(out,arr(s))
def tree(ctx,x,y,h,col,seed,w=None,lean=0,edge=None):
  r=random.Random(seed);w=w or h*.045
  def go(x,y,a,l,t,d):
    b=a+r.gauss(0,.18);x2,y2=x+l*math.cos(b),y-l*math.sin(b);k=t*.72
    nx,ny=math.sin((a+b)/2),math.cos((a+b)/2);mx,my=(x+x2)/2+r.gauss(0,l*.07),(y+y2)/2
    def shape(o,c,s):
      ctx.move_to(x-nx*t*s+o,y-ny*t*s);ctx.curve_to(mx-nx*t*s*.86+o,my-ny*t*s*.86,mx-nx*k*s+o,my-ny*k*s,x2-nx*k*s+o,y2-ny*k*s);ctx.line_to(x2+nx*k*s+o,y2+ny*k*s);ctx.curve_to(mx+nx*k*s+o,my+ny*k*s,mx+nx*t*s*.86+o,my+ny*t*s*.86,x+nx*t*s+o,y+ny*t*s);ctx.close_path();ctx.set_source_rgba(c[0]/255,c[1]/255,c[2]/255,1);ctx.fill()
    if edge and t>1.2: shape(t*.28,rgb(edge),1)
    shape(0,rgb(col),1)
    if t>1: ctx.arc(x2,y2,k*1.04,0,7);ctx.fill()
    if t<.7 or d>8: return
    n=1 if d<2 and r.random()<.6 else 2
    if n==2:
      s=r.uniform(.35,.75);go(x2,y2,b+s*r.uniform(.6,1),l*r.uniform(.66,.86),k*.68,d+1);go(x2,y2,b-s*r.uniform(.6,1),l*r.uniform(.66,.86),k*.72,d+1)
    else: go(x2,y2,b+r.gauss(0,.12),l*.86,k,d+1)
    if r.random()<.55 and t>1.5: go(mx,my,b+r.choice((-1,1))*r.uniform(.6,1.2),l*.6,k*.4,d+2)
  go(x,y,math.pi/2+lean,h*.24,w,0)
def woods(a,base,layers,seed):
  """layers: (count, height, colour, edge, fog colour, fog strength)"""
  h,w=a.shape[:2];r=random.Random(seed)
  for i,(n,hh,col,edge,fog,fs) in enumerate(layers):
    s,c=surf(w,h)
    for k in range(n): x=(k+.5+r.uniform(-.4,.4))*w/n;tree(c,x,base+r.uniform(0,h*.03)+i*h*.02,hh*r.uniform(.8,1.25),col,r.random()*1e9,lean=r.gauss(0,.07),edge=edge)
    a=over(a,arr(s))
    if fog:
      y=np.arange(h,dtype='f4')[:,None];m=np.exp(-((y-(base+h*.01))/(h*.13))**2)*(noise(h//4,w//4,90,seed+i)[:h//4,:w//4].repeat(4,0).repeat(4,1) if 0 else cv2.resize(noise(h//4,w//4,60,seed+i),(w,h)));a=tint(a,m,fog,fs)
  return a
def moon(a,x,y,r,col,halo,seed=3):
  h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-x,yy-y);a=tint(a,np.exp(-(np.maximum(0,d-r)/(r*1.1))**1.1),halo,.75);n=noise(h//3,w//3,r/5,seed);n=cv2.resize(n,(w,h));disc=np.clip(r-d,0,1.5)/1.5;a=tint(a,disc,col);return tint(a,disc*np.clip((n-.5)*3,0,1),halo,.55)
def glowing(a,x,y,rx,ry,col,o=.8): h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype('f4');return tint(a,np.exp(-((xx-x)/rx)**2-((yy-y)/ry)**2),col,o)
def smoke(a,x,y,rx,ry,col,seed,o=.8): h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype('f4');n=cv2.resize(noise(h//3,w//3,max(8,rx/7),seed),(w,h));m=np.exp(-((xx-x)/rx)**2-((yy-y)/ry)**2)*1.5;m=np.clip((m+n*1.1-1.05)*2.4,0,1);m=np.floor(m*4+.5)/4*.6+m*.4;return tint(a,m,col,o)
def put(a,fig,x,y,height,rot=0,flip=False,line=None,lw=5,shadow=.6,fade=0):
  """fig centred at x,y (pixels). line = colour of a cut-out edge."""
  H,W=a.shape[:2];f=fig[:,::-1] if flip else fig;z=height/f.shape[0];w=f.shape[1]*z;p=int(max(w,height)*.75)+lw*3+30
  M=cv2.getRotationMatrix2D((f.shape[1]/2,f.shape[0]/2),rot,z);M[0,2]+=p-f.shape[1]/2;M[1,2]+=p-f.shape[0]/2
  g=f.astype('f4');g[...,:3]*=g[...,3:]/255;src=g
  if z<.6: src=cv2.GaussianBlur(g,(0,0),.42/z)
  t=cv2.warpAffine(src,M,(2*p,2*p),flags=cv2.INTER_LINEAR);al=t[...,3]
  if fade: yy=np.linspace(-1,1,2*p)[:,None]*p/(height/2);k=np.clip((1-yy)/fade,0,1);t*=k[...,None];al=t[...,3]
  X0,Y0=int(x)-p,int(y)-p;x0,y0,x1,y1=max(0,X0),max(0,Y0),min(W,X0+2*p),min(H,Y0+2*p)
  if x1<=x0 or y1<=y0: return a
  c=lambda q:q[y0-Y0:y1-Y0,x0-X0:x1-X0];d=a[y0:y1,x0:x1,:3].astype('f4')
  if shadow: s=cv2.GaussianBlur(al,(0,0),height*.018+2);s=np.roll(s,(int(height*.02)+2,int(height*.016)+2),(0,1));d*=(1-c(s)[...,None]/255*shadow)
  if line: e=cv2.dilate(al,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*lw+1,2*lw+1)));e=cv2.GaussianBlur(e,(0,0),.8);m=c(e)[...,None]/255;d=d*(1-m)+np.float32(rgb(line))*m
  tt=c(t);d=d*(1-tt[...,3:]/255)+tt[...,:3];a[y0:y1,x0:x1,:3]=np.clip(d,0,255);return a
def grit(a,seed,o=.12): h,w=a.shape[:2];n=np.random.default_rng(seed).random((h,w)).astype('f4');n=cv2.GaussianBlur(n,(0,0),.8);n=(n-n.mean())/n.std();a[...,:3]=np.clip(a[...,:3]*(1+n[...,None]*o*.5),0,255);return a
def vignette(a,o=.6): h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.maximum(np.abs(xx/w-.5)*2,np.abs(yy/h-.5)*2);a[...,:3]=(a[...,:3]*(1-o*np.clip((d-.6)/.4,0,1)[...,None]**2)).astype('u1');return a
