"""Backdrops painted in layers: planks, woods, fog, moon, splashes. All arrays are RGBA uint8."""
import sys,os,math,random,numpy as np,cv2,cairocffi as cairo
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
def big(h,w,s,seed,q=3): return cv2.resize(noise(max(8,h//q),max(8,w//q),max(3,s/q),seed),(w,h),interpolation=cv2.INTER_CUBIC)
def water(a,y0,y1,stops,light,seed,size=60,o=.5,x0=0,x1=None):
  """Sea between two rows (top, bottom): colour by depth, and a net of light that fades downwards."""
  h,w=a.shape[:2];x1=x1 or w;H=y1-y0;W=x1-x0;b=grad(H,W,stops);n=big(H,W,size,seed);m=big(H,W,size*.8,seed+9);c=np.exp(-np.abs(n-m)*26)*.8+np.exp(-np.abs(n-.5)*30)*.35;fade=np.linspace(1,.12,H)[:,None];st=np.floor(np.clip(c,0,1)*4)/4*.6+np.clip(c,0,1)*.4;b=tint(b,st*fade,light,o);a[y0:y1,x0:x1]=b;return a
def rays(a,x,y,length,col,seed,n=9,spread=.8,o=.35):
  h,w=a.shape[:2];s,c=surf(w,h);r=random.Random(seed);q=[v/255 for v in rgb(col)]
  for i in range(n):
    t=math.pi/2+spread*(i/(n-1)-.5)+r.gauss(0,.04);d=r.uniform(.012,.05);l=length*r.uniform(.6,1);g=cairo.LinearGradient(x,y,x+l*math.cos(t),y+l*math.sin(t));g.add_color_stop_rgba(0,*q,o);g.add_color_stop_rgba(1,*q,0);c.set_source(g);k=length*.03
    c.move_to(x+(i-n/2)*k-k*.3,y);c.line_to(x+(i-n/2)*k+k*.3,y);c.line_to(x+l*math.cos(t-d),y+l*math.sin(t-d));c.line_to(x+l*math.cos(t+d),y+l*math.sin(t+d));c.close_path();c.fill()
  return over(a,arr(s))
def bubbles(a,x0,y0,x1,y1,n,col,size,seed):
  h,w=a.shape[:2];s,c=surf(w,h);r=random.Random(seed);q=[v/255 for v in rgb(col)]
  for _ in range(n):
    x,y,z=r.uniform(x0,x1),r.uniform(y0,y1),size*r.random()**2+1.2;c.set_source_rgba(*q,.16);c.arc(x,y,z,0,7);c.fill();c.set_source_rgba(*q,.8);c.set_line_width(max(.8,z*.13));c.arc(x,y,z,0,7);c.stroke();c.arc(x-z*.3,y-z*.35,z*.2,0,7);c.fill()
  return over(a,arr(s))
def swell(a,y,amp,length,cols,seed,foam='#f4fff8',ink='#03141a',rows=1):
  """Waves drawn as in an old print: cols (dark, light) per row, nearest last."""
  h,w=a.shape[:2];r=random.Random(seed)
  for i in range(rows):
    s,c=surf(w,h);dk,lt=[tuple(v/255 for v in rgb(q)) for q in cols[i%len(cols)]];base=y+i*amp*.9;ph=r.random()*9;L=length*(1+.25*i)
    f=lambda x:base-amp*(.5*math.sin(x/L*6.283+ph)+.5*abs(math.sin(x/L*3.14+ph*1.7))**.5*.9+.16*math.sin(x/L*19+ph))
    pts=[(x,f(x)) for x in range(-4,w+5,3)];c.move_to(-4,h)
    for p in pts:c.line_to(*p)
    c.line_to(w+4,h);c.close_path();g=cairo.LinearGradient(0,base-amp,0,base+amp*3);g.add_color_stop_rgba(0,*lt,1);g.add_color_stop_rgba(1,*dk,1);c.set_source(g);c.fill()
    for k in range(int(w/L*16)):
      x=r.uniform(0,w);yy=f(x)+amp*r.uniform(.15,1.6);l=L*r.uniform(.05,.16);strand(c,((x-l,yy+3),(x-l*.4,yy-amp*.12),(x+l*.4,yy-amp*.12),(x+l,yy+3)),amp*.035,rgb(foam if r.random()<.3 else cols[i%len(cols)][0]),.65)
    c.set_line_width(max(1.5,amp*.07));c.set_source_rgba(*[v/255 for v in rgb(ink)],1);[c.line_to(*p) for p in pts];c.stroke();c.set_line_width(max(1.2,amp*.06));c.set_source_rgba(*[v/255 for v in rgb(foam)],.95);[c.line_to(x,q+amp*.09) for x,q in pts];c.stroke()
    a=over(a,arr(s))
  return a
def sky(a,y1,stops,cloud,seed,o=.6):
  h,w=a.shape[:2];a[:y1]=grad(y1,w,stops);n=cv2.resize(noise(max(8,y1//2),max(8,w//10),18,seed),(w,y1),interpolation=cv2.INTER_CUBIC);m=np.clip((n-.52)*5,0,1);m=np.floor(m*3+.5)/3*.7+m*.3;m=m*np.linspace(1,.5,y1)[:,None];M=np.zeros((h,w),'f4');M[:y1]=m;return tint(a,M,cloud,o)
def town(a,x0,x1,base,size,cols,seed,ink='#050a0c',lit='#ffd070'):
  """A row of wooden houses by the water, with a church."""
  h,w=a.shape[:2];s,c=surf(w,h);r=random.Random(seed);x=x0;k=0
  R=lambda q,al=1:c.set_source_rgba(*[v/255 for v in rgb(q)],al)
  while x<x1:
    W=size*r.uniform(.5,.95);H=size*r.uniform(.45,.85);col=r.choice(cols[0]);y=base-r.uniform(0,size*.2);R(col);c.rectangle(x,y-H,W,H+size*.3);c.fill();rf=size*r.uniform(.25,.45);R(r.choice(cols[1]));c.move_to(x-size*.05,y-H);c.line_to(x+W/2,y-H-rf);c.line_to(x+W+size*.05,y-H);c.close_path();c.fill();R(ink);c.set_line_width(size*.02);c.move_to(x-size*.05,y-H);c.line_to(x+W/2,y-H-rf);c.line_to(x+W+size*.05,y-H);c.stroke();c.rectangle(x,y-H,W,H);c.stroke()
    for i in range(max(1,int(W/size*3.4))):
      for j in range(max(1,int(H/size*2.6))):
        X=x+size*.1+i*size*.27;Y=y-H+size*.1+j*size*.32;R(lit if r.random()<.45 else ink);c.rectangle(X,Y,size*.11,size*.16);c.fill()
    if k==3: # church
      X=x+W+size*.1;R(cols[0][0]);c.rectangle(X,y-size*1.1,size*.3,size*1.4);c.fill();R(cols[1][0]);c.move_to(X-size*.04,y-size*1.1);c.line_to(X+size*.15,y-size*2);c.line_to(X+size*.34,y-size*1.1);c.close_path();c.fill();R(ink);c.set_line_width(size*.02);c.rectangle(X,y-size*1.1,size*.3,size*1.4);c.stroke();x+=size*.45
    x+=W*r.uniform(.86,1.05);k+=1
  return over(a,arr(s))
