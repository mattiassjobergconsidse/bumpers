"""Skies, fog, fire, stone, water and crowds: the painted world around the figures. Arrays are RGBA uint8."""
from scene import *
from oil import lic
R=lambda c:np.float32(rgb(c))
def ramp(t,cols,xs=None): xs=xs or np.linspace(0,1,len(cols));cs=[R(c) for c in cols];return np.dstack([np.interp(t,xs,[c[i] for c in cs]) for i in range(3)]).astype('f4')
def rgba(img): return np.dstack([np.clip(img,0,255),np.full(img.shape[:2],255)]).astype('u1')
def lay(a,img,m): m=np.clip(m,0,1)[...,None].astype('f4');a[...,:3]=(a[...,:3]*(1-m)+img[...,:3]*m).astype('u1');return a
def glow_(a,img,m=1.): # adds light
  x=a[...,:3].astype('f4')/255;y=np.clip(img[...,:3].astype('f4')/255*(m[...,None] if isinstance(m,np.ndarray) else m),0,1);a[...,:3]=((1-(1-x)*(1-y))*255).astype('u1');return a
def relief(n,k): gx=cv2.Sobel(n,cv2.CV_32F,1,0,ksize=5)/48*k;gy=cv2.Sobel(n,cv2.CV_32F,0,1,ksize=5)/48*k;return gx,gy
def clouds(h,w,cols,seed,size,lightdir=(-.6,-.8),k=26,squash=1.6):
  n=cv2.resize(big(max(8,int(h/squash)),w,size,seed),(w,h));n2=big(h,w,size*.35,seed+3);f=n*.7+n2*.3;gx,gy=relief(cv2.GaussianBlur(f,(0,0),size/28),k*size/60);s=np.clip(.45+(gx*lightdir[0]+gy*lightdir[1])*1.0,0,1);return ramp(np.clip(f*.55+s*.55-.05,0,1),cols),f
def night(h,w,p,seed,moon_=None,stars=True):
  yy=np.linspace(0,1,h)[:,None];c,f=clouds(h,w,p['sky'],seed,w/7);base=ramp(np.clip(yy*.55+.05,0,1)*np.ones((h,w)),p['sky']);a=rgba(base*.45+c*.55)
  if stars:
    r=random.Random(seed);s,x=surf(w,h)
    for _ in range(int(w*h/9000)): x.set_source_rgba(1,1,1,r.uniform(.2,.9));x.arc(r.uniform(0,w),r.uniform(0,h),r.uniform(.6,2.1),0,7);x.fill()
    b=over(a.copy(),arr(s));a=lay(a,b,np.clip(1.2-f*2,0,1))
  if moon_: a=moon(a,*moon_,p['moon'],p['halo'])
  return a
def inferno(h,w,p,seed,size=150,rise=1.,base=1.,sway=1.):
  """soft fire, 0..1 heat -> colour; also returns the heat"""
  yy,xx=np.mgrid[0:h,0:w].astype('f4');n=big(h,w,size,seed);m=big(h,w,size*.45,seed+2);u=xx+(n-.5)*size*2.2*sway;v=yy*.38+(m-.5)*size*.5
  t=1-np.abs(2*cv2.remap(big(int(h*.5)+size,w+2,size*.5,seed+4),np.clip(u,0,w-1),np.clip(v,0,h*.5),cv2.INTER_LINEAR)-1);t2=1-np.abs(2*cv2.remap(big(int(h*.5)+size,w+2,size*.22,seed+6),np.clip(u,0,w-1),np.clip(v,0,h*.5),cv2.INTER_LINEAR)-1)
  t=np.clip(t,0,1);t2=np.clip(t2,0,1);up=1-yy/h;heat=np.clip((t**2.2*.70+t2**2*.32)*1.1+base*.42-up*1.05/rise+(n-.5)*.6,0,1);return heat*(1-.22*heat)
def burn(a,x0,y0,x1,y1,p,seed,size=150,rise=1.,base=1.,side=.2,foot=.22):
  h,w=y1-y0,x1-x0;H,W=a.shape[:2];e=inferno(h,w,p,seed,size,rise,base);xx=np.linspace(0,1,w)[None,:];
  if side: e=e*np.clip(np.minimum(xx,1-xx)/side,0,1)
  if foot: n=big(h,w,size,seed+9);e=e*np.clip((1-np.linspace(0,1,h)[:,None])/foot-(n-.5)*.9,0,1)**.7
  c=ramp(e,p['fire'],[0,.22,.45,.66,.85,1]);Y0,X0=max(0,y0),max(0,x0);Y1,X1=min(H,y1),min(W,x1);c=c[Y0-y0:Y1-y0,X0-x0:X1-x0];e=e[Y0-y0:Y1-y0,X0-x0:X1-x0];t=a[Y0:Y1,X0:X1].copy();g=cv2.GaussianBlur(e.astype('f4'),(0,0),size*.22);t=glow_(t,np.ones(t.shape[:2]+(3,),'f4')*R(p['fire'][3]),g*.5);t=lay(t,c,np.clip(e*2.2-.25,0,1));a[Y0:Y1,X0:X1]=t;return a
def sparks(a,n,p,seed,x0,y0,x1,y1,s=3):
  h,w=a.shape[:2];sf,c=surf(w,h);r=random.Random(seed);q=[v/255 for v in rgb(p['spark'])]
  for _ in range(n): x,y,z=r.uniform(x0,x1),r.uniform(y0,y1),s*r.random()**2+.7;c.set_source_rgba(*q,.18);c.arc(x,y,z*2.8,0,7);c.fill();c.set_source_rgba(min(1,q[0]*1.1),min(1,q[1]*1.2),q[2],.95);c.arc(x,y,z,0,7);c.fill()
  return over(a,arr(sf))
def cobbles(h,w,cols,size,seed,persp=None):
  r=np.random.default_rng(seed);m=np.full((h,w),255,'u1');ny,nx=int(h/size/.86)+2,int(w/size)+2
  for j in range(ny):
    for i in range(nx): x,y=int((i+.5*(j%2)+r.uniform(-.22,.22))*size),int((j+r.uniform(-.2,.2))*size*.86);(0<=x<w and 0<=y<h) and m.__setitem__((y,x),0)
  d,l=cv2.distanceTransformWithLabels(m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);e=np.zeros((h,w),'f4');lf=l.astype('f4')
  for dx,dy in((1,0),(0,1)): e=np.maximum(e,np.abs(lf-np.roll(lf,(dy,dx),(0,1)))>0)
  g=cv2.distanceTransform((e<.5).astype('u1'),cv2.DIST_L2,5);H=np.clip(g/(size*.30),0,1);H=1-(1-H)**2.2;gx,gy=relief(cv2.GaussianBlur(H.astype('f4'),(0,0),size*.035),size*.16);t=r.random(l.max()+2).astype('f4')[l];n=big(h,w,size*.5,seed+1)
  s=np.clip(.36+(gx*.6+gy*.75)*.55+(t-.5)*.28+(n-.5)*.22,0,1)*np.clip(H*1.5,0,1);return ramp(s,['#050408',*cols],[0,.16,.48,1])
def wall(h,w,cols,bw,bh,seed):
  r=np.random.default_rng(seed);yy,xx=np.mgrid[0:h,0:w].astype('f4');wx=(big(h,w,bw*.7,seed)-.5)*bh*.25;row=np.floor((yy+wx)/bh);u=xx/bw+.5*(row%2)+wx/bw;col=np.floor(u);fx=np.minimum(u-col,1-(u-col))*bw;fy=np.minimum((yy+wx)/bh-row,1-((yy+wx)/bh-row))*bh;d=np.minimum(fx,fy);t=r.random((int(h/bh)+4,int(w/bw)+5)).astype('f4')[np.clip(row.astype(int)+1,0,None)%(int(h/bh)+4),np.clip(col.astype(int)+1,0,None)%(int(w/bw)+5)]
  H=1-(1-np.clip(d/(bh*.22),0,1))**2;gx,gy=relief(cv2.GaussianBlur(H.astype('f4'),(0,0),2),bh*.13);n=big(h,w,bh*.8,seed+2);n2=big(h,w,bh*.2,seed+3);s=np.clip(.40+(gx*.6+gy*.75)*.5+(t-.5)*.30+(n-.5)*.35+(n2-.5)*.18,0,1)*np.clip(H*1.6,.05,1);return ramp(s,['#050408',*cols],[0,.14,.48,1])
def mask(h,w,pts,soft=0): m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32(pts)],255,cv2.LINE_AA);m=m/np.float32(255);return cv2.GaussianBlur(m,(0,0),soft) if soft else m
def shade(a,m,k,off=(10,14),blur=18): s=cv2.GaussianBlur(np.roll(m,off[::-1],(0,1)),(0,0),blur);a[...,:3]=(a[...,:3]*(1-np.clip(s,0,1)[...,None]*k)).astype('u1');return a
def solid(a,m,cols,wide,seed=1,shadow=.7,img=None):
  """a raised plate: rounded edges, lit from the upper left. cols: dark, middle, light"""
  a=shade(a,m,shadow,(int(wide*.5)+3,int(wide*.7)+4),wide*.7+4);d=cv2.distanceTransform((m>.5).astype('u1'),cv2.DIST_L2,5);H=np.sqrt(np.clip(1-(1-np.clip(d/wide,0,1))**2,0,1)).astype('f4');gx,gy=relief(cv2.GaussianBlur(H,(0,0),1.5),wide*.5);n=big(*m.shape,60,seed);s=np.clip(.46+(gx*.62+gy*.78)*.75+(n-.5)*.22,0,1)
  if img is None: c=ramp(s,cols,[0,.45,1])
  else: c=img[...,:3].astype('f4')*(.35+1.3*s)[...,None]
  return lay(a,np.clip(c,0,255),m)
def edge(m,w): return np.clip(m-cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*w+1,2*w+1))),0,1)
def plate(a,pts,p,face,rim=14,seed=3,gold='gold'):
  h,w=a.shape[:2];m=mask(h,w,pts);a=solid(a,m,p['dark'],rim,seed,img=face);return solid(a,edge(m,rim),p[gold],rim*.5,seed+1,.35)
def scroll(a,x,y,w,h,p,bend=.10,seed=5,cols=None):
  """a ribbon of old gold with turned ends, centred on x,y"""
  H,W=a.shape[:2];c=cols or p['gold'];n=40;top=[(x-w/2+w*i/n,y-h/2-bend*w*(math.sin(math.pi*i/n)-.5)) for i in range(n+1)];bot=[(u,v+h) for u,v in top]
  for s in(-1,1): u,v=(top[0] if s<0 else top[-1]);a=solid(a,mask(H,W,[(u+s*-w*.05,v+h*.28),(u+s*w*.13,v+h*.36),(u+s*w*.085,v+h*.82),(u+s*w*.13,v+h*1.30),(u+s*-w*.05,v+h*1.22)]),[c[0],c[1],c[1]],h*.12,seed,.6)
  return solid(a,mask(H,W,top+bot[::-1]),c,h*.16,seed+1,.6)
def heater(cx,cy,w,h,n=24): # shield outline
  L=[(cx-w/2,cy-h*.46),(cx-w/2,cy)];o=[(cx-w/2*(1-(i/n)**2.1),cy+h*.54*(i/n)) for i in range(n+1)];return [(cx-w/2,cy-h*.46)]+o+[(2*cx-u,v) for u,v in o[::-1]]+[(cx+w/2,cy-h*.46)]
def moat(a,m,p,seed):
  h,w=a.shape[:2];n=big(h,w,80,seed);k=np.clip(1-np.abs(n-big(h,w,66,seed+5))*5,0,1)**1.6*.8;yy=big(h,w,300,seed+7);return lay(a,ramp(np.clip(yy*.62+k*.5,0,1),p['water']),m)
def mob(a,x0,x1,y,s,p,seed,torch=.4):
  """a dark crowd with forks and torches"""
  h,w=a.shape[:2];r=random.Random(seed);sf,c=surf(w,h);k=[v/255 for v in rgb(p['dark'][0])];T=[]
  c.set_line_cap(cairo.LINE_CAP_ROUND);x=x0
  while x<x1:
    z=s*r.uniform(.8,1.15);Y0=y-r.uniform(0,s*.3);c.set_source_rgba(*k,1);c.arc(x,Y0-z*.62,z*.13,0,7);c.fill();c.move_to(x-z*.24,Y0+z*.4);c.curve_to(x-z*.26,Y0-z*.4,x-z*.1,Y0-z*.52,x,Y0-z*.52);c.curve_to(x+z*.1,Y0-z*.52,x+z*.26,Y0-z*.4,x+z*.24,Y0+z*.4);c.close_path();c.fill()
    if r.random()<.3: c.move_to(x-z*.24,Y0-z*.66);c.line_to(x+z*.24,Y0-z*.66);c.line_to(x,Y0-z*.86);c.close_path();c.fill()
    t=r.uniform(-.3,.3);X_,Y_=x+z*.22,Y0-z*.25;c.set_line_width(z*.055);c.move_to(X_,Y_+z*.5);c.line_to(X_+t*z*.6,Y_-z*.95);c.stroke();c.move_to(x+z*.1,Y0-z*.35);c.line_to(X_+t*z*.12,Y_-z*.25);c.set_line_width(z*.11);c.stroke();X_+=t*z*.6;Y_-=z*.95
    if r.random()<torch: T.append((X_,Y_,z))
    else:
      c.set_line_width(z*.035)
      for i in(-1,0,1): c.move_to(X_+i*z*.07,Y_);c.line_to(X_+i*z*.07,Y_-z*.24);c.stroke()
      c.move_to(X_-z*.07,Y_);c.line_to(X_+z*.07,Y_);c.stroke()
    x+=z*r.uniform(.28,.5)
  b=arr(sf);yy=np.arange(h)[:,None];b=b.astype('f4')*np.clip((y+s*.42-yy)/(s*.35),0,1)[...,None];a=over(a,b.astype('u1'))
  for X_,Y_,z in T: a=burn(a,int(X_-z*.34),int(Y_-z*.70),int(X_+z*.34),int(Y_+z*.20),p,int(X_)%97,max(12,int(z*.22)),1.2,1.5,.5,.3)
  return a
def lightning(a,p0,p1,p,w,seed):
  h,W=a.shape[:2];r=random.Random(seed);s,c=surf(W,h);L=[]
  def go(q0,q1,w,d):
    n=9;o=[q0];D=math.dist(q0,q1)
    for i in range(1,n): t=i/n;o.append((q0[0]+(q1[0]-q0[0])*t+r.gauss(0,D*.045),q0[1]+(q1[1]-q0[1])*t+r.gauss(0,D*.03)))
    o.append(q1);L.append((o,w))
    if d<2:
      for _ in range(3): b=r.choice(o[2:-2]);t=math.atan2(q1[1]-q0[1],q1[0]-q0[0])+r.choice((-1,1))*r.uniform(.4,.9);go(b,(b[0]+D*.3*math.cos(t),b[1]+D*.3*math.sin(t)),w*.5,d+1)
  go(p0,p1,w,0)
  for k,al in((1,1),):
    for o,z in L: c.set_source_rgba(1,1,1,1);c.set_line_width(z);c.move_to(*o[0]);[c.line_to(*v) for v in o[1:]];c.stroke()
  m=arr(s)[...,3].astype('f4')/255;g=np.clip(cv2.GaussianBlur(m,(0,0),w*1.5)*1.5+cv2.GaussianBlur(m,(0,0),w*6)*1.6,0,1);a=glow_(a,np.ones(a.shape[:2]+(3,),'f4')*R(p['halo']),g);return lay(a,np.ones(a.shape[:2]+(3,),'f4')*255,m)
def finish(a,seed,o=.035): h,w=a.shape[:2];n=lic(h//2,w//2,big(h//2,w//2,90,seed)*5,seed,12,1.4);n=cv2.resize(n,(w,h));a[...,:3]=np.clip(a[...,:3]*(1+n[...,None]*o),0,255);return a
def fog(a,y,thick,col,seed,o=.7,size=None):
  """a bank of mist across the picture"""
  h,w=a.shape[:2];S=size or w/4;yy=np.arange(h,dtype='f4')[:,None];n=cv2.resize(big(max(8,h//5),w,S*.5,seed),(w,h));m=np.exp(-((yy-y-(n-.5)*thick*1.2)/thick)**2)*np.clip(n*1.5-.15,0,1);return lay(a,np.ones(a.shape[:2]+(3,),'f4')*R(col),m*o)
def wisp(a,pts,width,col,seed,o=.8,strands=16):
  """threads of light that follow a curve"""
  h,w=a.shape[:2];r=random.Random(seed);s,c=surf(w,h);q=[v/255 for v in rgb(col)]
  for i in range(strands):
    k=(i/(strands-1)-.5);d=[(x+r.gauss(0,width*.25)+k*width*math.sin(j*1.3+seed),y+k*width*math.cos(j*1.1)+r.gauss(0,width*.2)) for j,(x,y) in enumerate(pts)];c.set_source_rgba(*q,r.uniform(.25,.9));c.set_line_width(max(.8,width*r.uniform(.008,.035)));c.move_to(*d[0])
    for j in range(1,len(d)-1): m=((d[j][0]+d[j+1][0])/2,(d[j][1]+d[j+1][1])/2);p0=c.get_current_point();c.curve_to(p0[0]+(d[j][0]-p0[0])*.67,p0[1]+(d[j][1]-p0[1])*.67,m[0]+(d[j][0]-m[0])*.67,m[1]+(d[j][1]-m[1])*.67,*m)
    c.line_to(*d[-1]);c.stroke()
  t=arr(s).astype('f4')/255;m=t[...,3];g=cv2.GaussianBlur(m,(0,0),width*.10)*.8+cv2.GaussianBlur(m,(0,0),width*.35)*1.3;return glow_(a,np.ones(a.shape[:2]+(3,),'f4')*R(col),np.clip(m*.9+g,0,1)*o)
def bloom(a,o=.5,cut=150,size=30): x=a[...,:3].astype('f4');b=cv2.GaussianBlur(np.clip(x-cut,0,255)*255/(255-cut),(0,0),size);return glow_(a,b,o)
def candle(a,x,y,h_,p,seed,flame='spark'):
  h,w=a.shape[:2];r=h_*.16;m=mask(h,w,[(x-r,y),(x-r*.9,y-h_),(x+r*.9,y-h_),(x+r*1.1,y)]);x0,x1,y0,y1=[int(v) for v in(max(0,x-h_*2),min(w,x+h_*2),max(0,y-h_*3),min(h,y+h_*.5))];t=a[y0:y1,x0:x1].copy();t=solid(t,m[y0:y1,x0:x1],p['wax'],r*.9,seed,.5);Y,X_=np.mgrid[y0:y1,x0:x1].astype('f4');fy=y-h_*1.28;f=np.exp(-((X_-x)/(r*.42+.12*np.maximum(0,Y-fy)))**2-((Y-fy)/(h_*.20))**2);g=np.exp(-np.hypot(X_-x,Y-fy)/(h_*.55));t=glow_(t,np.ones(t.shape[:2]+(3,),'f4')*R(p[flame]),np.clip(g*.85,0,1));t=lay(t,np.ones(t.shape[:2]+(3,),'f4')*R('#fff4d0'),np.clip(f*1.5,0,1));a[y0:y1,x0:x1]=t;return a
def duotone(h,w,left,right,seed,k=.5):
  """clouds that go from cold on the left to warm on the right"""
  a,_=clouds(h,w,left,seed,w/3.2,k=20);b,_=clouds(h,w,right,seed+1,w/3.2,k=20);x=np.linspace(0,1,w)[None,:]+(big(h,w,w/3,seed+2)-.5)*.5;m=np.clip((x-k)*3+.5,0,1)[...,None];return rgba(a*(1-m)+b*m)
