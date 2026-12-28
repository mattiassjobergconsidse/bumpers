"""Paints the backdrops of Black Tide. usage: art2.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from scene import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
C={
'a':dict(ink='#0a0408',fire=['#3a0614','#8a1018','#d8281a','#ff6a1a','#ffb42a','#fff08a'],sky=['#5a0a2a','#b01c28','#f0481c','#ff9428','#ffd450'],sea=['#041a3a','#083a78','#1068b8','#28a8e8','#a8f0ff'],oil=['#050208','#12081c','#2a1040','#5a1c70','#d050c0'],wall=['#141c40','#24407c','#4878b8','#98c8e8'],wall2=['#3a0e28','#7a2040','#c04848','#ffa878'],lit='#ffe84a',steel=['#101428','#3a4668','#8090b8','#e0f0ff'],panel=['#06103a','#0e2a80','#2050c8','#58a0ff'],bolt='#c8ffff',boltg='#28b8ff',trim='#ffd020',smoke=['#1c0a20','#4a1830','#8a2c38'],apron=['#1c0a48','#3a1a80','#6a30c0']),
'b':dict(ink='#03010c',fire=['#12063a','#3a0a6a','#8a1498','#e8248a','#ff6ab0','#ffe0f0'],sky=['#04041c','#0c0a44','#28147a','#6a1c98','#e0389a'],sea=['#020a24','#04245a','#0858a0','#10b8d8','#a0fff0'],oil=['#010108','#060620','#0e1450','#1840a0','#30d8f0'],wall=['#080a28','#141c58','#2c3c98','#6a88e0'],wall2=['#1a0638','#3a1068','#7a20a0','#e060d0'],lit='#50ffe0',steel=['#0a0c28','#2a3068','#6a78c8','#d8e0ff'],panel=['#02081c','#062048','#0c5078','#18c8c0'],bolt='#ffffd0',boltg='#ffd830',trim='#ff3a9a',smoke=['#080620','#1a1048','#3a2078'],apron=['#04041c','#0c0a44','#28147a']),
'c':dict(ink='#070605',fire=['#141210','#2e2a26','#5a544c','#948c7e','#c8c0ae','#f4eedc'],sky=['#1a1816','#3c3832','#6e685c','#a8a090','#dcd4c0'],sea=['#0e0d0c','#2a2724','#565048','#908878','#e8e0cc'],oil=['#040404','#0e0d0c','#1e1c1a','#3a3632','#b8b09e'],wall=['#1c1a18','#403c36','#787064','#c0b8a6'],wall2=['#141210','#302c28','#5c554c','#a0988a'],lit='#f8f2e0',steel=['#161514','#48443e','#8e8678','#ece4d0'],panel=['#0a0908','#201e1b','#3e3a34','#787064'],bolt='#fffaf0',boltg='#e8e0cc',trim='#d8201a',smoke=['#141210','#302c28','#5a544c'],apron=['#0a0908','#1a1816','#302c28'])}
Z=3;X=lambda v:v*Z;Y=lambda v:(1168-v)*Z
q=lambda c:[v/255 for v in rgb(c)]
def bands(v,cols,ink,lw=2.2,soft=.05):
  """a field 0..1 in flat colours, with ink where the colours meet"""
  n=len(cols);t=np.clip(v,0,.9999)*n;i=t.astype(int);lut=np.float32([rgb(c) for c in cols]);f=t-i;j=np.minimum(i+1,n-1);m=np.clip((f-(1-soft))/soft,0,1)[...,None];a=lut[i]*(1-m)+lut[j]*m
  gx=cv2.Sobel(t.astype('f4'),cv2.CV_32F,1,0,scale=.25);gy=cv2.Sobel(t.astype('f4'),cv2.CV_32F,0,1,scale=.25);g=np.hypot(gx,gy)+1e-4;d=np.minimum(f,1-f)/g;e=np.clip(lw-d,0,1)*np.clip(g*160,0,1)*((np.round(t)>0)&(np.round(t)<n));e=e[...,None]
  a=a*(1-e)+np.float32(rgb(ink))*e;return np.dstack([a,np.full(v.shape,255)]).astype('u1')
def fire(a,x0,x1,base,H,cols,ink,seed,width=None,sway=.35,layers=None):
  """drawn flames: rows of tongues with curled tips, the brightest in front"""
  h,w=a.shape[:2];r=random.Random(seed);W=width or H*.42;L=layers or [(1.,0),(.80,1),(.60,2),(.42,3),(.25,4),(.12,5)]
  for n,(f,ci) in enumerate(L):
    s,c=surf(w,h);c.rectangle(0,0,w,base);c.clip();c.set_line_join(cairo.LINE_JOIN_ROUND);x=x0-W*r.random();k=W*(.55+.55*f);c.move_to(x,base+H*.2);c.line_to(x,base-H*f*.2);y=base-H*f*.2
    while x<x1+W:
      z=k*r.uniform(.6,1.25);t=H*f*r.uniform(.45,1.1);d=r.choice((-1,1))*z*sway*r.uniform(.5,1.4);tx,ty=x+z*.5+d,base-t;v=base-H*f*r.uniform(.08,.26)
      g=(1 if d<0 else -1)*z*r.uniform(.3,.55);c.curve_to(x-z*.22,y-(y-ty)*.42,tx+g-z*.10,ty+t*.34,tx,ty);c.curve_to(tx+g+z*.16,ty+t*.30,x+z*1.25,base-t*.34,x+z,v);x+=z;y=v
      if r.random()<.35: # a loose lick above
        X_,Y_=tx+z*r.uniform(-.2,.3),ty-H*f*.10;e=z*.16;c.new_sub_path() if 0 else None
    c.line_to(x,base+H*.2);c.close_path();c.set_source_rgba(*q(cols[ci]),1);c.fill_preserve();c.set_source_rgba(*q(ink),1);c.set_line_width(max(2.5,H*.011*(1.1-.5*n/len(L))));c.stroke()
    for _ in range(int((x1-x0)/W*1.2)): # sparks and licks
      X_=r.uniform(x0,x1);Y_=base-H*f*r.uniform(.85,1.35);e=W*r.uniform(.04,.10)*(f+.3);b=r.choice((-1,1))*e;c.move_to(X_,Y_+e*2);c.curve_to(X_-e*1.3,Y_+e,X_+b*.4,Y_-e*.4,X_+b,Y_-e*2.2);c.curve_to(X_+b*.9,Y_-e*.2,X_+e*1.4,Y_+e,X_,Y_+e*2);c.close_path();c.set_source_rgba(*q(cols[min(5,ci+1)]),1);c.fill_preserve();c.set_source_rgba(*q(ink),1);c.set_line_width(max(1.5,H*.005));c.stroke()
    a=over(a,arr(s))
  return a
def boil(h,w,cols,ink,seed,size,lo=0,hi=1,ygrad=None):
  n=big(h,w,size,seed)*.6+big(h,w,size*.4,seed+1)*.4;m=big(h,w,size*.7,seed+2);yy,xx=np.mgrid[0:h,0:w].astype('f4');mp=cv2.remap(n,xx+(m-.5)*size*1.6,yy+(n-.5)*size*1.6,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT);v=(mp-.25)/.5
  if ygrad: v=v*.5+np.linspace(ygrad[0],ygrad[1],h)[:,None]*.75-.12
  return bands(np.clip(lo+v*(hi-lo),0,1),cols,ink,2.2)
def mix(a,b,m): m=m[...,None];a[...,:3]=(a[...,:3]*(1-m)+b[...,:3]*m).astype('u1');return a
def inside(h,w,pts): m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32(pts)],255,cv2.LINE_AA);return m/255.
def cut(a,pts,img,ink,lw=9,trim=None,tw=5):
  h,w=a.shape[:2];a=mix(a,img,inside(h,w,pts));s,c=surf(w,h);c.set_line_join(cairo.LINE_JOIN_ROUND)
  for l,col in ((lw+2*tw,ink),(lw,trim or ink)) if trim else ((lw,ink),): c.set_line_width(l);c.set_source_rgba(*q(col),1);c.move_to(*pts[0]);[c.line_to(*p) for p in pts[1:]];c.close_path();c.stroke()
  return over(a,arr(s))
def ring(cx,cy,r,ry=None,n=72): return [(cx+r*math.cos(i*6.2832/n),cy+(ry or r)*math.sin(i*6.2832/n)) for i in range(n)]
def tower(c,x,y,w,h,cols,p,r,lean=0,hit=False):
  """a block seen from below, inked, with lit windows. x,y: lower left"""
  c.save();c.translate(x,y);c.transform(cairo.Matrix(1,0,lean,1,0,0));sd=w*.28;ink=q(p['ink'])
  top=[(0,-h),(w,-h)]
  if hit: n=7;top=[(w*i/n,-h+h*(.02+.16*r.random())*(1 if i%2 else .3)) for i in range(n+1)]
  def face(pts,col): c.move_to(*pts[0]);[c.line_to(*k) for k in pts[1:]];c.close_path();c.set_source_rgba(*q(col),1);c.fill_preserve();c.set_source_rgba(*ink,1);c.set_line_width(max(2,w*.035));c.stroke()
  face([(w,0),(w,top[-1][1]),(w+sd,top[-1][1]+sd*.5),(w+sd,0)],cols[0]);face([(0,0)]+top+[(w,0)],cols[1])
  nx=max(2,int(w/22));ny=max(3,int(h/26));a,b=w/nx,h/ny
  for j in range(ny):
    for i in range(nx):
      yy=-h+b*j+b*.25
      if yy<max(k[1] for k in top)+4 and hit: continue
      z=r.random();c.set_source_rgba(*q(p['lit'] if z<.38 else cols[3] if z<.5 else p['ink']),1);c.rectangle(i*a+a*.22,yy,a*.56,b*.5);c.fill()
    c.set_source_rgba(*q(cols[0]),1);c.rectangle(w+sd*.2,-h+sd*.5+b*j+b*.3,sd*.6,b*.35);c.fill()
  c.set_source_rgba(*q(cols[2]),1);c.set_line_width(max(1.5,w*.03));c.move_to(w*.03,-3);c.line_to(w*.03,top[0][1]+6);c.stroke()
  if not hit and r.random()<.6: c.set_source_rgba(*ink,1);c.set_line_width(max(2,w*.04));c.move_to(w*.5,-h);c.line_to(w*.5,-h*1.16);c.move_to(w*.3,-h);c.line_to(w*.5,-h*1.12);c.line_to(w*.7,-h);c.stroke()
  c.restore()
def city(a,x0,x1,base,size,p,seed,burn=.35,both=True):
  h,w=a.shape[:2];r=random.Random(seed)
  for row in (1,0) if both else (0,):
    s,c=surf(w,h);x=x0-r.random()*size*.2;k=.75 if row else 1
    while x<x1:
      W=size*r.uniform(.28,.5)*k;H=size*r.uniform(.6,1.35)*(1.25 if row else 1);tower(c,x,base-row*size*.12,W,H,p['wall2'] if (r.random()<.4)!=bool(row) else p['wall'],p,r,r.uniform(-.04,.04),r.random()<burn);x+=W*r.uniform(1.12,1.45)
    a=over(a,arr(s))
  return a
def bolt(a,pts,p,w,seed,forks=3):
  h,W=a.shape[:2];r=random.Random(seed);s,c=surf(W,h);c.set_line_join(cairo.LINE_JOIN_MITER)
  def path(p0,p1,j,n):
    o=[p0]
    for i in range(1,n): t=i/n;d=math.hypot(p1[0]-p0[0],p1[1]-p0[1]);o.append((p0[0]+(p1[0]-p0[0])*t+r.uniform(-1,1)*d*j,p0[1]+(p1[1]-p0[1])*t+r.uniform(-1,1)*d*j))
    return o+[p1]
  L=[(path(pts[0],pts[1],.09,8),w)]
  for _ in range(forks): b=r.choice(L[0][0][2:-1]);t=math.atan2(pts[1][1]-pts[0][1],pts[1][0]-pts[0][0])+r.choice((-1,1))*r.uniform(.5,1);d=math.dist(*pts)*r.uniform(.15,.35);L.append((path(b,(b[0]+d*math.cos(t),b[1]+d*math.sin(t)),.12,5),w*.5))
  for k,col in((4,p['ink']),(2.8,p['boltg']),(1,p['bolt'])):
    for o,z in L: c.set_line_width(z*k+(4 if k==4 else 0));c.set_source_rgba(*q(col),1);c.move_to(*o[0]);[c.line_to(*v) for v in o[1:]];c.stroke()
  return over(a,arr(s))
def shape(c,pts,col,p,lw=3):
  c.move_to(*pts[0]);[c.line_to(*v) for v in pts[1:]];c.close_path();c.set_source_rgba(*q(col),1);c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(lw);c.stroke()
def draw(a,f,x,y,size,rot,p,flip=False):
  h,w=a.shape[:2];s,c=surf(w,h);c.set_line_join(cairo.LINE_JOIN_ROUND);c.translate(x,y);c.rotate(rot);c.scale(-size if flip else size,size);f(c,p);return over(a,arr(s))
def jet(c,p):
  s=p['steel'];g=p['fire'];shape(c,[(-.55,-.02),(-1.5,-.10),(-1.1,0),(-1.7,.05),(-1.0,.06),(-.55,.07)],g[5],p,.03);shape(c,[(-.56,0),(-1.05,-.05),(-.9,.02),(-1.15,.04),(-.56,.06)],g[3],p,.02)
  shape(c,[(-.15,-.05),(-.42,-.46),(-.22,-.46),(.22,-.05)],s[1],p,.03);shape(c,[(.62,0),(.35,-.10),(-.5,-.10),(-.56,.02),(-.5,.12),(.3,.12)],s[2],p,.03);shape(c,[(-.5,-.09),(-.68,-.36),(-.52,-.36),(-.26,-.10)],s[1],p,.03);shape(c,[(.05,.05),(-.45,.55),(-.2,.55),(.3,.06)],s[3],p,.03);shape(c,[(.34,-.10),(.2,-.18),(.02,-.10)],p['boltg'],p,.025);shape(c,[(.62,0),(.42,-.07),(.42,.08)],p['trim'],p,.025);shape(c,[(-.05,.24),(.25,.24),(.32,.28),(.25,.32),(-.05,.32)],p['trim'],p,.02)
def tank(c,p):
  s=p['steel'];shape(c,[(-.95,.05),(.8,.05),(1.0,.22),(.75,.46),(-.8,.46),(-1.0,.25)],s[0],p,.04)
  for i in range(6): c.arc(-.68+i*.27,.28,.105,0,7);c.set_source_rgba(*q(s[2]),1);c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(.03);c.stroke()
  shape(c,[(-.95,.05),(-.8,-.16),(.6,-.16),(.95,.06)],s[1],p,.04);shape(c,[(-.45,-.16),(-.35,-.44),(.2,-.46),(.42,-.16)],s[2],p,.04);shape(c,[(.3,-.36),(1.35,-.56),(1.37,-.48),(.36,-.25)],s[3],p,.035);shape(c,[(1.36,-.6),(1.75,-.78),(1.62,-.58),(1.95,-.56),(1.6,-.48),(1.72,-.32),(1.36,-.45)],p['fire'][5],p,.03)
def sub_(c,p):
  s=p['steel'];shape(c,[(-1.2,0),(-1.35,-.22),(-1.18,-.22),(-1.0,-.1),(-.9,-.16),(.9,-.16),(1.15,-.06),(1.2,.05),(1.1,.18),(.85,.24),(-.85,.22)],s[1],p,.04);shape(c,[(-.8,.08),(1.15,.08),(1.05,.19),(.85,.24),(-.85,.22)],s[0],p,.02);shape(c,[(-.15,-.16),(-.08,-.42),(.32,-.42),(.42,-.16)],s[2],p,.04);shape(c,[(.08,-.42),(.08,-.62),(.24,-.62),(.24,-.57),(.13,-.57),(.13,-.42)],s[3],p,.02)
  for i in range(4): c.arc(-.55+i*.42,-.02,.05,0,7);c.set_source_rgba(*q(p['lit']),1);c.fill()
def train(c,p):
  for i in range(3):
    x=-1.45+i*1.0;shape(c,[(x,-.22),(x+.94,-.22),(x+(1.02 if i==2 else .94),.12 if i==2 else .2),(x+.94,.2),(x,.2)],p['wall2'][2],p,.03);shape(c,[(x,.06),(x+.96,.06),(x+.94,.2),(x,.2)],p['trim'],p,.015)
    for j in range(4): c.rectangle(x+.07+j*.22,-.15,.15,.16);c.set_source_rgba(*q(p['lit']),1);c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(.02);c.stroke()
def waves(a,y,amp,L,p,seed,rows=3,key='sea'):
  z=p[key];return swell(a,y,amp,L,[(z[1],z[3]),(z[1],z[2]),(z[0],z[1])],seed,z[4],p['ink'],rows)
def burst(a,x,y,r,p,seed,n=15):
  h,w=a.shape[:2];s,c=surf(w,h);R=random.Random(seed)
  for k,col in((1.12,p['ink']),(1,p['fire'][2]),(.78,p['fire'][3]),(.55,p['fire'][4]),(.32,p['fire'][5])):
    R.seed(seed);pts=[]
    for i in range(n*2): t=i*math.pi/n;d=r*k*(R.uniform(.8,1.15) if i%2==0 else R.uniform(.45,.62));pts.append((x+d*math.cos(t),y+d*math.sin(t)))
    c.move_to(*pts[0]);[c.line_to(*v) for v in pts[1:]];c.close_path();c.set_source_rgba(*q(col),1);c.fill()
  return over(a,arr(s))
def beam(a,p0,p1,w0,w1,p,seed):
  h,w=a.shape[:2];s,c=surf(w,h);t=math.atan2(p1[1]-p0[1],p1[0]-p0[0]);nx,ny=-math.sin(t),math.cos(t);R=random.Random(seed)
  for k,col in((1.9,p['ink']),(1.6,p['boltg']),(1,p['bolt']),(.4,'#ffffff')):
    R.seed(seed);n=14;u=[];d=[]
    for i in range(n+1): f=i/n;z=(w0+(w1-w0)*f)*k*(1+R.uniform(-.18,.25)*(k>1));X_,Y_=p0[0]+(p1[0]-p0[0])*f,p0[1]+(p1[1]-p0[1])*f;u.append((X_+nx*z,Y_+ny*z));d.append((X_-nx*z,Y_-ny*z))
    c.move_to(*u[0]);[c.line_to(*v) for v in u[1:]+d[::-1]];c.close_path();c.set_source_rgba(*q(col),1);c.fill()
  return over(a,arr(s))
def paint(k):
  p=C[k];F=lambda n:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png',-1),cv2.COLOR_BGRA2RGBA);IN=p['ink']
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,lw=7: put(a,F(n),x,y,h,rot,flip,IN,lw,.55,fade)
  # ---------------- playfield
  h,w=1168*Z,514*Z;a=boil(h,w,p['sky'],IN,5,330,0,1,(.25,1.1))
  a=fire(a,0,X(474),Y(903),X(170),p['fire'],IN,10,X(60))
  a=city(a,X(150),X(420),Y(905),X(150),p,21,.25);a=city(a,X(-20),X(150),Y(985),X(120),p,23,.3)
  a=fire(a,0,X(474),Y(560),X(250),p['fire'],IN,11,X(82))
  # the sea in the lower half, black oil at the very bottom
  t=boil(X(580),w,p['sea'][:4],IN,13,230,0,.9);a[h-X(560):h]=t[:X(560)];a=waves(a,Y(560),X(13),X(150),p,3,2);s=waves(a.copy(),Y(470),X(12),X(120),p,4,2);a=s
  t=boil(X(560),w,p['sea'][:4],IN,17,200,0,.85);a[Y(425):Y(425)+X(200)]=t[:X(200)];a=waves(a,Y(424),X(11),X(100),p,5,1);a[Y(395):Y(180)]=boil(Y(180)-Y(395),w,p['sea'][:4],IN,18,210,0,.85)
  # avenue with tanks on the right, water at the quay on the left
  a=cut(a,[(X(6),Y(860)),(X(62),Y(720)),(X(112),Y(748)),(X(64),Y(890)),(X(58),Y(1000)),(X(6),Y(1000))],boil(h,w,p['sea'],IN,14,90,.1,.95),IN,6)
  R=boil(h,w,[p['steel'][0],p['smoke'][0],p['smoke'][1]],IN,15,200)
  for pts in([(326,800),(386,806),(432,970),(420,1040),(330,1000)],[(280,700),(326,700),(326,960),(280,960)],[(110,775),(168,775),(160,930),(84,930)]): a=cut(a,[(X(u),Y(v)) for u,v in pts],R,IN,6)
  s,c=surf(w,h);c.set_source_rgba(*q(p['trim']),1);c.set_line_width(X(3));c.set_dash([X(13),X(10)])
  for l in([(303,705),(303,950)],[(357,806),(378,960)],[(141,780),(122,925)]): c.move_to(X(l[0][0]),Y(l[0][1]));c.line_to(X(l[1][0]),Y(l[1][1]));c.stroke()
  a=over(a,arr(s))
  # the block that the damage lamps belong to
  s,c=surf(w,h);r=random.Random(4);tower(c,X(190),Y(690),X(88),X(106),p['wall'],p,r);a=over(a,arr(s))
  s,c=surf(w,h);shape(c,[(X(199),Y(784)),(X(271),Y(784)),(X(271),Y(695)),(X(199),Y(695))],p['steel'][0],p,X(2));a=over(a,arr(s))
  a=burst(a,X(195),Y(800),X(26),p,3);a=burst(a,X(286),Y(676),X(22),p,5)
  a=P(a,'worm',118,0,0) if 0 else a
  a=P(a,'worm',X(122),Y(654),X(170),0,True,.5);a=P(a,'kraken',X(420),Y(405),X(170),8,True,.25);a=P(a,'tusk',X(304),Y(645),X(122),0,False,.4)
  # whirlpool
  yy,xx=np.mgrid[0:X(140),0:X(140)].astype('f4');dx,dy=xx-X(70),yy-X(70);d=np.hypot(dx,dy);v=.5+.5*np.sin(np.arctan2(dy,dx)*3+np.log(d+8)*9);z=bands(np.clip(v*(.35+.65*np.clip(d/X(46),0,1)),0,1),p['sea'],IN,2.2);x0,y0=X(414-70),Y(488+70);x1=min(w,x0+X(140));t=a[y0:y0+X(140),x0:x1];a[y0:y0+X(140),x0:x1]=mix(t.copy(),z[:,:x1-x0],np.clip(X(48)+np.sin(np.arctan2(dy,dx)*7)*X(3)-d,0,1.5)[:,:x1-x0]/1.5)
  # the monster monitor: a sonar console
  cx,cy=X(238),Y(532);O=[(X(u),Y(v)) for u,v in([(150,548),(166,590),(206,606),(270,606),(310,590),(326,548),(316,490),(280,452),(196,452),(160,490)])];g=bands(np.clip(1-np.hypot(*(np.mgrid[0:h,0:w].astype('f4')-np.float32([cy,cx])[:,None,None]))/X(110),0,1),p['panel'],IN,0);a=cut(a,O,g,IN,X(3),p['trim'],X(1.8))
  s,c=surf(w,h);c.set_source_rgba(*q(p['panel'][3]),.55);c.set_line_width(X(.8))
  for i in range(1,5): c.arc(cx,cy+X(4),X(18*i),0,7);c.save();c.restore()
  c.new_path()
  for i in range(1,5): c.new_sub_path();c.arc(cx,cy+X(2),X(17*i),0,7)
  for i in range(12): t=i*math.pi/6;c.move_to(cx,cy);c.line_to(cx+X(70)*math.cos(t),cy+X(70)*math.sin(t))
  c.stroke();c.move_to(cx,cy);c.arc(cx,cy,X(70),-1.1,-.6);c.close_path();c.set_source_rgba(*q(p['panel'][3]),.4);c.fill();a=over(a,arr(s))
  a=P(a,'eel',X(98),Y(478),X(170),-8,False,.2);a=P(a,'machine',X(338),Y(400),X(220),4,False,.6)
  a=P(a,'titan',X(214),Y(272),X(420),-3,False,.9,9);a=beam(a,(X(212),Y(292)),(X(322),Y(420)),X(3),X(9),p,3);a=burst(a,X(326),Y(424),X(27),p,9)
  # tide against the titan
  t=a.copy();t[Y(165):h]=boil(h-Y(165),w,p['oil'][:4],IN,6,170);t=waves(t,Y(168),X(13),X(105),p,8,3,'oil');n=waves(a.copy(),Y(168),X(13),X(105),p,8,1,'oil');a[:]=t if 0 else np.where((np.arange(h)[:,None,None]>Y(128)),waves(boil(h,w,p['oil'][:4],IN,6,170),Y(142),X(12),X(120),p,9,3,'oil'),n)
  a=P(a,'face',X(232),Y(96),X(150),0) if 0 else a
  for x,y,z,t,fx in((58,430,17,-.5,False),(404,300,17,-2.6,False),(36,560,14,-.6,False),(150,985,15,-.3,False),(400,700,13,.3,True)): a=draw(a,jet,X(x),Y(y),X(z),t if not fx else .3,p,fx)
  for x,y,z,fx in((444,205,22,True),(52,196,22,False),(305,716,11,False)): a=draw(a,tank,X(x),Y(y),X(z),0,p,fx)
  a=draw(a,sub_,X(448),Y(560),X(17),-.2,p,True);a=draw(a,train,X(119),Y(836),X(24),-1.42,p);a=draw(a,sub_,X(34),Y(770),X(17),-1.2,p)
  a=bolt(a,((X(330),Y(790)),(X(262),Y(850))),p,X(1.6),5);a=bolt(a,((X(470),Y(470)),(X(436),Y(330))),p,X(1.6),8);a=bolt(a,((X(10),Y(470)),(X(24),Y(380))),p,X(1.5),9)
  lane=boil(X(1168),X(40),[p['steel'][0],p['smoke'][0],p['smoke'][1]],IN,31,90);a[:,X(474):X(514)]=lane[:, :X(40)];s,c=surf(w,h);c.set_source_rgba(*q(IN),1);c.set_line_width(X(2.5));c.move_to(X(474),0);c.line_to(X(474),h);c.stroke()
  for i in range(18): shape(c,[(X(484),Y(70+i*52)),(X(504),Y(70+i*52)),(X(504),Y(84+i*52)),(X(494),Y(96+i*52)),(X(484),Y(84+i*52))],p['trim'] if i%2 else p['fire'][3],p,X(1.2))
  a=over(a,arr(s));cv2.imwrite(f'{OUT}/playfield-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  # ---------------- back glass
  h,w=1120,2000;a=boil(h,w,p['sky'],IN,41,330,0,1,(.2,1.15));a=city(a,-20,w,880,430,p,43,.4);a=fire(a,0,w,950,560,p['fire'],IN,44,190)
  a=waves(a,930,34,520,p,46,3)
  a=put(a,F('worm'),1130,560,560,6,True,IN,9,.5,.5);a=put(a,F('kraken'),1890,860,520,-10,False,IN,9,.5,.3);a=put(a,F('eel'),760,760,460,0,False,IN,8,.5,.2);a=put(a,F('tusk'),1330,780,400,0,False,IN,8,.5,.5)
  a=put(a,F('machine'),1590,680,1080,0,False,IN,11,.5,.35);a=put(a,F('titan'),400,640,1330,0,False,IN,13,.6,.35);a=beam(a,(398,548),(1490,690),15,50,p,4);a=burst(a,1530,695,150,p,7,17)
  a=waves(a,1030,26,420,p,47,2,'oil')
  for x,y,z,t,fx in((900,150,70,-.25,True),(1790,190,62,-.2,False),(1130,250,46,.15,True)): a=draw(a,jet,x,y,z,t,p,fx)
  a=draw(a,tank,980,985,58,0,p);a=draw(a,tank,1180,1010,50,0,p);a=draw(a,sub_,1640,1050,70,-.05,p,True);a=bolt(a,((1990,20),(1760,420)),p,6,3)
  cv2.imwrite(f'{OUT}/back-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  # ---------------- side boards, apron, ramps, plastics, cap
  h,w=270,3504;a=boil(h,w,p['sky'],IN,51,150,.1,1,(.2,1));a=fire(a,0,w,h,250,p['fire'],IN,51,110);a=city(a,0,w,h+10,130,p,52,.4,False)
  for i in range(7): a=draw(a,jet,300+i*480,60+40*(i%3),44,-.1,p,bool(i%2))
  cv2.imwrite(f'{OUT}/side-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  h,w=336,2844;a=boil(h,w,p['apron'],IN,61,150);a=city(a,900,1950,h+30,190,p,62,.4);a=put(a,F('face'),1010,150,520,0,False,IN,8,.6,.5);a=put(a,F('machine'),1840,170,470,0,True,IN,8,.6,.5)
  cv2.imwrite(f'{OUT}/apron-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  h,w=1260,600;a=canvas(w,h,p['steel'][1])
  for i in range(2):
    s,c=surf(w,h);x=i*300;t=boil(h,300,[p['steel'][0],p['steel'][1],p['panel'][1]] if i==0 else [p['wall2'][0],p['wall2'][1],p['wall'][1]],IN,70+i,160);a[:,x:x+300]=t[:h,:300]
    c.set_line_width(7)
    if i==0:
      for r in(80,215): c.set_source_rgba(*q(p['steel'][3]),1);c.move_to(x+r,0);c.line_to(x+r,h);c.stroke()
      for y in range(20,h,56): c.set_source_rgba(*q(IN),1);c.rectangle(x+46,y,204,16);c.fill();c.set_source_rgba(*q(p['wall2'][2]),1);c.rectangle(x+49,y+2,198,10);c.fill()
      for r in(80,215): c.set_source_rgba(*q(IN),1);c.set_line_width(16);c.move_to(x+r,0);c.line_to(x+r,h);c.stroke();c.set_source_rgba(*q(p['steel'][3]),1);c.set_line_width(8);c.move_to(x+r,0);c.line_to(x+r,h);c.stroke()
    else:
      for r in(14,286):
        for y in range(-60,h,120): c.set_source_rgba(*q(IN),1);c.set_line_width(15);c.move_to(x+r,y);c.line_to(x+150,y+60);c.line_to(x+r,y+120);c.stroke();c.set_source_rgba(*q(p['steel'][2]),1);c.set_line_width(8);c.move_to(x+r,y);c.line_to(x+150,y+60);c.line_to(x+r,y+120);c.stroke()
      c.set_source_rgba(*q(p['trim']),1);c.set_dash([50,36]);c.set_line_width(10);c.move_to(x+150,0);c.line_to(x+150,h);c.stroke()
    a=over(a,arr(s))
  cv2.imwrite(f'{OUT}/ramps-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  h,w=1168*Z,514*Z;a=boil(h,w,p['sky'],IN,81,220,.1,1);a=fire(a,X(320),w,Y(700),X(120),p['fire'],IN,81,X(48));a=fire(a,X(130),X(290),Y(880),X(170),p['fire'],IN,82,X(48));a=fire(a,0,X(80),Y(500),X(330),p['fire'],IN,83,X(40));a=fire(a,X(400),X(440),Y(550),X(120),p['fire'],IN,84,X(30));a=city(a,X(-10),X(70),Y(505),X(120),p,82,.4);a=city(a,X(330),X(480),Y(690),X(110),p,83,.3);a=city(a,X(150),X(270),Y(870),X(150),p,84,.2);a=city(a,X(400),X(440),Y(550),X(90),p,86,.2,False)
  a=fire(a,0,w,Y(1000),X(120),p['fire'],IN,86,X(44));a=put(a,F('machine'),X(38),Y(1080),X(150),0,False,IN,7,.5);a=put(a,F('kraken'),X(452),Y(1090),X(140),0,False,IN,7,.5);a[Y(400):]=boil(h-Y(400),w,p['sea'][:4],IN,85,150);a=waves(a,Y(384),X(8),X(80),p,85,3);a=draw(a,jet,X(104),Y(345),X(20),-.9,p);a=draw(a,jet,X(364),Y(345),X(20),-2.2,p);a=draw(a,jet,X(34),Y(650),X(20),-1.2,p)
  cv2.imwrite(f'{OUT}/plastics-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  h=w=480;yy,xx=np.mgrid[0:h,0:w].astype('f4');dx,dy=xx-240,yy-240;d=np.hypot(dx,dy);v=.5+.5*np.sin(np.arctan2(dy,dx)*4+np.log(d+12)*8);a=bands(np.clip(v*(.3+.7*np.clip(d/200,0,1)),0,1),p['sea'],IN,2.4);a=cut(a,ring(240,240,64),bands(np.clip(1-d/80,0,1),p['fire'][1:],IN,2),IN,9)
  cv2.imwrite(f'{OUT}/cap-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92]);print(k,flush=True)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
