"""Hair and other brush strokes, painted over a figure."""
import cairocffi as cairo,numpy as np,math,random
def surf(w,h): s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h);return s,cairo.Context(s)
def arr(s):
  a=np.frombuffer(bytes(s.get_data()),'u1').reshape(s.get_height(),s.get_width(),4).astype('f4');al=a[...,3:]/255;rgb=a[...,2::-1]/np.maximum(al,1e-3);return np.dstack([np.clip(rgb,0,255),a[...,3:]]).astype('u1')
def over(a,b):
  """b on top of a; RGBA uint8"""
  A,B=a.astype('f4'),b.astype('f4');x=A[...,3:]/255;y=B[...,3:]/255;o=y+x*(1-y);c=(B[...,:3]*y+A[...,:3]*x*(1-y))/np.maximum(o,1e-4);return np.dstack([c,o*255]).clip(0,255).astype('u1')
def bez(p,t): a,b,c,d=p;u=1-t;return tuple(u**3*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t**3*d[i] for i in(0,1))
def strand(c,p,w,col,al=1.,n=18):
  L,R=[],[]
  for i in range(n+1):
    t=i/n;x,y=bez(p,t);x2,y2=bez(p,min(1,t+.02));x1,y1=bez(p,max(0,t-.02));dx,dy=x2-x1,y2-y1;l=math.hypot(dx,dy)+1e-6;k=w*(math.sin(math.pi*min(1,t*.9+.12))**.7)*(1-t*.75);L.append((x-dy/l*k,y+dx/l*k));R.append((x+dy/l*k,y-dx/l*k))
  c.move_to(*L[0]);[c.line_to(*q) for q in L[1:]+R[::-1]];c.close_path();c.set_source_rgba(col[0]/255,col[1]/255,col[2]/255,al);c.fill()
def rgb(h): h=h.lstrip('#');return tuple(int(h[i:i+2],16) for i in(0,2,4))
def mop(w,h,roots,cols,seed,n=160,width=5,wild=1.):
  """roots: list of (x,y, tip x, tip y, bend x). Strands between neighbours."""
  s,c=surf(w,h);r=random.Random(seed);dark,mid,light,rim=[rgb(q) for q in cols]
  for layer,(num,col,wd,al) in enumerate(((n,dark,width*1.7,1),(n,mid,width,1),(n//2,light,width*.5,.9),(n//12,rim,width*.35,.75))):
    for _ in range(num):
      u=r.random()*(len(roots)-1);i=int(u);f=u-i;a,b=roots[i],roots[i+1];q=[a[k]+(b[k]-a[k])*f for k in range(5)];j=lambda k:r.gauss(0,k*wild)
      x0,y0,x1,y1,bx=q;x0+=j(7);y0+=j(6);x1+=j(20);y1+=j(34)
      strand(c,((x0,y0),(x0+(bx)*.7+j(10),y0+(y1-y0)*.22),(x1+bx*.5+j(16),y0+(y1-y0)*.62),(x1,y1)),wd*(.6+r.random()*.8),col,al)
  return arr(s)
def splat(w,h,x,y,size,col,seed,n=40,drip=0):
  s,c=surf(w,h);r=random.Random(seed);q=[v/255 for v in rgb(col)]
  def dot(a,b,z): c.save();c.translate(a,b);c.rotate(r.random()*6);c.scale(z,z*(.6+r.random()*.5));c.arc(0,0,1,0,6.3);c.restore();c.fill()
  c.set_source_rgba(*q,1)
  for _ in range(9): dot(x+r.gauss(0,size*.16),y+r.gauss(0,size*.16),size*(.12+r.random()*.2))
  for _ in range(n):
    a=r.random()*6.283;d=size*(.35+r.random()**2*1.1);z=size*.075*r.random()**1.6*(1.4-d/size/1.5)+.7;dot(x+d*math.cos(a),y+d*math.sin(a),max(.6,z))
    if r.random()<.35: strand(c,((x,y),(x+d*.3*math.cos(a),y+d*.3*math.sin(a)),(x+d*.7*math.cos(a),y+d*.7*math.sin(a)),(x+d*math.cos(a),y+d*math.sin(a))),size*.02,rgb(col))
  for i in range(drip): a=x+r.gauss(0,size*.35);l=size*(.6+r.random()*1.3);strand(c,((a,y),(a+1,y+l*.3),(a-1,y+l*.7),(a,y+l)),size*.035,rgb(col));dot(a,y+l,size*.04)
  return arr(s)
