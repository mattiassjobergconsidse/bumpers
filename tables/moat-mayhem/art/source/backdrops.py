"""Paints the backdrops of Moat Mayhem. usage: art3.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from scene import *
from oil import lic
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
C={
'a':dict(sky=['#04061c','#0c1850','#1c3a9a','#3a78d8'],fire=['#14040c','#5a0c0c','#c8300a','#ff8a14','#ffd84a','#fffae0'],moon='#dcecff',halo='#4a8af0',stone=('#1a1430','#5a4a7a','#a89ac0'),wood=('#1c0c0a','#6a3a1c','#c07a3a'),water=['#04101c','#0a3a5a','#1c7a9a','#7ad8f0'],cobble=('#1c1830','#5a5478','#a8a4c8'),gold=('#7a3a08','#ffb52a','#fff4b8'),red=('#3a040a','#b0141c','#ff5a3a'),dark=('#06060c','#1c1c2c','#5a5a78'),grass=('#140812','#46202c','#9a4a30'),spark='#ffd070'),
'b':dict(sky=['#1c3a5a','#4a7a9a','#9ac0d4','#e4f0f4'],fire=['#2a2a3a','#5a3a3a','#c86a2a','#ffb050','#ffe49a','#fffdf0'],moon='#ffffff',halo='#d8ecf8',stone=('#3a4a5c','#8a9cac','#e4ecf0'),wood=('#2a2220','#7a6656','#c8bcae'),water=['#1c4a5c','#4a90a4','#a4d4dc','#f4ffff'],cobble=('#4a5a68','#9caab4','#f0f6f8'),gold=('#5a4010','#d8a030','#fff0b0'),red=('#2a0a18','#9a1428','#f0605a'),dark=('#14202c','#34485a','#8aa0b0'),grass=('#5a6e7a','#c0d0d8','#ffffff'),spark='#ffffff'),
'c':dict(sky=['#0a0208','#2a0614','#6a0e1c','#b82a1c'],fire=['#080204','#3a0408','#a00c0c','#ff4a10','#ffb03a','#fff0c0'],moon='#ff8a5a',halo='#d82a1a',stone=('#100a10','#3c2c34','#8a6a68'),wood=('#0c0606','#3c2018','#8a4a30'),water=['#0c0206','#3a0610','#7a101a','#ff5a3a'],cobble=('#120c10','#3a3036','#8a7472'),gold=('#5a2806','#d8902a','#ffeaa0'),red=('#22040a','#8a0c14','#f03020'),dark=('#040306','#14101a','#4a3c48'),grass=('#080606','#241a14','#5a3a24'),spark='#ff9a4a')}
Z=3;X=lambda v:int(v*Z);Y=lambda v:int((1168-v)*Z)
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
def paint(k):
  p=C[k];F=lambda n:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png',-1),cv2.COLOR_BGRA2RGBA)
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,sh=.7: put(a,F(n),x,y,h,rot,flip,None,0,sh,fade)
  J=lambda n,a:cv2.imwrite(f'{OUT}/{n}-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  # ---------------- playfield
  h,w=1168*Z,514*Z;a=night(h,w,p,5);fy,fx=np.mgrid[0:h,0:w].astype('f4')
  gr,_=clouds(h,w,[p['grass'][0],p['grass'][1],p['grass'][2]],8,X(40),k=40);n=big(h,w,X(60),9);a=lay(a,gr,np.clip((fy-Y(1010)+(n-.5)*X(120))/X(40),0,1)*.85)
  a=burn(a,-X(40),Y(1150),X(210),Y(780),p,11,X(46),1.1,1.0);a=town(a,X(2),X(150),Y(905),X(46),([p['wood'][0],p['wood'][1]],[p['dark'][0],p['dark'][1]]),4,p['dark'][0],p['fire'][4]);a=burn(a,-X(20),Y(960),X(170),Y(850),p,12,X(26),1.0,.95)
  a=burn(a,X(300),Y(1160),X(560),Y(760),p,13,X(52),1.05,1.0)
  # the moat round the castle and the road across it
  c=[(X(150),Y(860)),(X(206),Y(836)),(X(300),Y(838)),(X(352),Y(868)),(X(380),Y(790)),(X(340),Y(728)),(X(240),Y(704)),(X(140),Y(728)),(X(104),Y(796))];m=mask(h,w,c,X(3));a=shade(a,m,.6,(0,0),X(10));a=moat(a,np.clip(m*1.6-.3,0,1),p,15)
  cs=cobbles(h,w,p['cobble'],X(17),16);road=[(X(212),Y(700)),(X(268),Y(700)),(X(300),Y(620)),(X(352),Y(520)),(X(372),Y(380)),(X(352),Y(60)),(X(112),Y(60)),(X(94),Y(380)),(X(112),Y(520)),(X(176),Y(620))];m=mask(h,w,road,X(9));m=np.clip(m*1.5-.25+(big(h,w,X(16),17)-.5)*.5*(m>.02)*(m<.98),0,1);a=lay(a,cs,m)
  pl=planks(X(60),X(240),(p['wood'][0],p['wood'][1],p['wood'][2]),9,18,vertical=False);t=a[Y(900):Y(900)+X(240),X(210):X(270)];a[Y(900):Y(900)+X(240),X(210):X(270)]=lay(t.copy(),pl,np.ones(t.shape[:2],'f4'))
  for u in(208,272): a=solid(a,mask(h,w,[(X(u-3),Y(905)),(X(u+3),Y(905)),(X(u+3),Y(690)),(X(u-3),Y(690))]),p['wood'],X(3),19)
  # stone floors of the lanes
  st=wall(h,w,p['stone'],X(24),X(12),20)
  for q in([(118,775),(170,775),(158,935),(106,935)],[(320,775),(372,775),(384,935),(330,935)],[(8,704),(84,686),(116,774),(74,900),(58,990),(8,990)],[(416,590),(376,772),(404,850),(434,890),(438,985),(472,985),(472,800),(440,680)]): a=lay(a,st,mask(h,w,[(X(u),Y(v)) for u,v in q],X(2))*.94)
  a=P(a,'croc',X(168),Y(760),X(92),4,False,0);a=P(a,'croc',X(318),Y(762),X(92),-4,True,0)
  a=burn(a,X(300),Y(800),X(480),Y(590),p,21,X(34),.8,.8);a=P(a,'dragon',X(392),Y(640),X(250),0,False,.35);a=P(a,'engine',X(92),Y(610),X(132),0,True)
  a=mob(a,X(4),X(150),Y(505),X(34),p,22,.35)
  # the shield with the castles that must fall
  cx,cy=X(240),Y(476);sh=heater(cx,cy,X(172),X(262));q=np.zeros((h,w,3),'f4');r1,r2=ramp(np.clip(big(h,w,X(30),23)*.7+.2,0,1),p['red']),ramp(np.clip(big(h,w,X(30),24)*.7+.2,0,1),p['dark']);sel=((fx>cx)!=(fy>cy-X(4)))[...,None];q=np.where(sel,r1,r2);a=plate(a,sh,p,q,X(7),25,'gold');a=solid(a,edge(mask(h,w,heater(cx,cy,X(150),X(232))),X(2)),p['gold'],X(1.2),26,.3)
  a=scroll(a,cx,Y(624),X(196),X(23),p,.05,27)
  a=P(a,'king',X(232),Y(262),X(330),0,False,.35)
  a=P(a,'witch',X(368),Y(470),X(186),0,False,.3);a=P(a,'soldier',X(112),Y(436),X(196),0,False,.3)
  for u,v,s,fl in((34,226,64,False),(430,226,64,True)): a=burn(a,X(u-44),Y(v+66),X(u+44),Y(v-22),p,28+u,X(20),1.0,1.1,.25);a=P(a,'skull',X(u),Y(v),X(s),-6 if fl else 6,fl)
  for u in(22,56,409,449): # lane banners
    b=mask(h,w,[(X(u-12),Y(392)),(X(u+12),Y(392)),(X(u+12),Y(292)),(X(u),Y(280)),(X(u-12),Y(292))]);a=solid(a,b,p['red'] if u in(22,409) else p['dark'],X(3),29);a=solid(a,edge(b,X(1.6)),p['gold'],X(.9),30,.2)
  a=mob(a,X(20),X(450),Y(66),X(40),p,31,.3)
  lane=wall(h,X(40),p['stone'],X(26),X(13),33);a[:,X(474):X(514),:3]=np.clip(lane,0,255)
  for i in range(17):
    y0=70+i*54;b=mask(h,w,[(X(480),Y(y0)),(X(508),Y(y0)),(X(508),Y(y0+7)),(X(480),Y(y0+7))]) if 0 else None
  s,c_=surf(w,h)
  for u in(481,507): c_.set_line_width(X(3.4));c_.set_source_rgba(*[v/255 for v in rgb(p['wood'][0])],1);c_.move_to(X(u),0);c_.line_to(X(u),h);c_.stroke();c_.set_line_width(X(1.8));c_.set_source_rgba(*[v/255 for v in rgb(p['wood'][2])],1);c_.move_to(X(u)-2,0);c_.line_to(X(u)-2,h);c_.stroke()
  for i in range(52): v=Y(40+i*21);c_.set_line_width(X(3.6));c_.set_source_rgba(*[q/255 for q in rgb(p['wood'][0])],1);c_.move_to(X(479),v);c_.line_to(X(509),v+4);c_.stroke();c_.set_line_width(X(1.8));c_.set_source_rgba(*[q/255 for q in rgb(p['wood'][1])],1);c_.move_to(X(479),v-2);c_.line_to(X(509),v+2);c_.stroke()
  a=over(a,arr(s));a=sparks(a,150,p,34,0,Y(1150),X(474),Y(560),2.2);J('playfield',finish(a,35))
  # ---------------- back glass
  h,w=1120,2000;a=night(h,w,p,41,(270,230,112));a=burn(a,300,-60,1800,800,p,42,190,1.15,1.05,.25)
  a=P(a,'castle',1010,470,1500,0,False,0,.5);a=burn(a,760,60,1300,330,p,43,80,.8,.7,.35);a=burn(a,200,600,1850,1010,p,44,110,.8,1.0,.2)
  rd=cobbles(h,w,p['cobble'],70,40);a=lay(a,rd,np.clip(mask(h,w,[(760,900),(1190,900),(1700,1125),(300,1125)],26)*1.4-.2,0,1));a=lay(a,clouds(h,w,p['grass'],39,120,k=40)[0],np.clip((np.mgrid[0:h,0:w][0]-960)/60,0,1)*(1-mask(h,w,[(760,900),(1190,900),(1700,1125),(300,1125)],26)))
  a=mob(a,-20,2020,940,120,p,45,.35)
  a=P(a,'dragon',1700,520,1180,0,False,.5);e=np.zeros((h,w),'f4')
  f=np.maximum(inferno(620,420,p,46,60,2.2,1.6),0);
  xs=np.abs(np.linspace(-1,1,420))[None,:];far=np.linspace(1,0,620)[:,None];f=cv2.rotate((f*np.clip((.06+.80*far-xs)/(.05+.45*far),0,1)*np.clip((1-far)*3,0,1)).astype('f4'),cv2.ROTATE_90_COUNTERCLOCKWISE);fh,fw=f.shape;x1,y1=1395,300;t=a[y1-fh//2:y1-fh//2+fh,x1-fw:x1] if y1-fh//2>=0 else None
  if t is not None and t.shape[:2]==f.shape: t=glow_(t.copy(),np.ones(f.shape+(3,),'f4')*R(p['fire'][3]),cv2.GaussianBlur(f,(0,0),40)*.7);a[y1-fh//2:y1-fh//2+fh,x1-fw:x1]=lay(t,ramp(f,p['fire'],[0,.22,.45,.66,.85,1]),np.clip(f*2.2-.25,0,1))
  a=P(a,'engine',215,760,560,0,True);a=P(a,'soldier',470,850,640,0,False,.4);a=P(a,'witch',1530,880,640,0,False,.3)
  a=P(a,'king',960,800,1130,0,False,.2);a=lightning(a,(640,0),(470,330),p,5,47);a=sparks(a,220,p,48,300,60,1900,900,3.4);J('back',vignette(finish(a,49),.45))
  # ---------------- side, apron, ramps, plastics, cap
  h,w=270,3504;a=night(h,w,p,51,None);a=burn(a,0,-30,w,h+40,p,52,90,1.0,.95,.05);x=0
  for i,(n,s,y,fl) in enumerate([('engine',240,150,False),('castle',330,135,False),('dragon',320,120,True),('soldier',300,170,False),('castle',330,135,True),('engine',240,150,True),('dragon',320,120,False),('soldier',300,170,True)]): a=P(a,n,220+i*438,y,s,0,fl,.3)
  a=mob(a,0,w,h+6,56,p,53,.3);J('side',finish(a,54))
  h,w=336,2844;a=rgba(wall(h,w,p['stone'],120,58,61)*.62);a=burn(a,900,60,1950,420,p,62,90,1.0,.9,.2);a=P(a,'skull',1010,190,250,8,False);a=P(a,'skull',1840,190,250,-8,True);J('apron',finish(a,63))
  h,w=1260,600;a=canvas(w,h,p['wood'][1]);a[:,:300]=planks(300,h,p['wood'],5,71)[:h,:300];q=cobbles(h,300,p['red'],64,72);a[:,300:,:3]=q
  for x0,cc in((0,p['wood']),(300,p['dark'])):
    for u in(10,290): a=solid(a,mask(h,w,[(x0+u-10,0),(x0+u+10,0),(x0+u+10,h),(x0+u-10,h)]),cc,8,73)
  J('ramps',finish(a,74))
  h,w=1168*Z,514*Z;a=rgba(wall(h,w,p['stone'],X(26),X(13),81));a=burn(a,-X(30),Y(960),X(110),Y(660),p,82,X(34),1.0,.95);a=burn(a,X(400),Y(800),X(520),Y(450),p,83,X(34),1.05,.95);a=burn(a,-X(20),Y(1180),X(170),Y(990),p,84,X(34),1.,.9);a=burn(a,X(350),Y(1180),w+X(20),Y(990),p,85,X(34),1.,.9);a=burn(a,X(60),Y(410),X(150),Y(250),p,86,X(22),1.,1.);a=burn(a,X(320),Y(410),X(410),Y(250),p,87,X(22),1.,1.)
  a=P(a,'castle',X(42),Y(800),X(170),0,False,.3);a=P(a,'soldier',X(450),Y(560),X(190),0,True,.3);a=P(a,'soldier',X(456),Y(690),X(150),0,True,.3);a=P(a,'skull',X(42),Y(1110),X(76),0,False);a=P(a,'skull',X(474),Y(1110),X(76),0,True);a=P(a,'skull',X(94),Y(332),X(38));a=P(a,'skull',X(372),Y(332),X(38),0,True);J('plastics',finish(a,88))
  h=w=480;a=rgba(wall(h,w,p['stone'],70,36,91));a=burn(a,40,40,440,440,p,92,60,1.,1.1,.2);a=P(a,'skull',240,236,250);J('cap',a);print(k,flush=True)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
