"""Paints the backdrops of Ash County. usage: art8.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from world import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
A_=dict(ink='#101c3c',cream=('#d8c490','#f4e6bc'),yel=('#d89a18','#f8c82a'),sky=('#f0b428','#f8d460'),navy=('#13244e','#24488c'),teal=('#1c645e','#3a9a90'),red=('#8a1c14','#d0382a'),rust=('#7a3c1c','#b8642c'),sand=('#c89858','#e8c484'),grey=('#5a6470','#98a4a8'),green=('#4a5a30','#8a9a58'),cloud=('#e08a3a','#f8e0a0'),steel=('#33485a','#7a94a0','#d8e8e8'),wear='#6a3414',dirt='#3a2414',lit='#fff0a0')
C_=dict(ink='#1c0c08',cream=('#b08050','#d8b078'),yel=('#b0601c','#e89a30'),sky=('#8a2c10','#d8601c'),navy=('#2c1410','#5a2c20'),teal=('#4a4030','#7a6a48'),red=('#5a0c08','#a8241a'),rust=('#4a200e','#8a4420'),sand=('#8a5028','#c0803c'),grey=('#3c302c','#7a645a'),green=('#40381c','#7a6c34'),cloud=('#a83c10','#ffc860'),steel=('#2c201c','#7a6050','#e0c8b0'),wear='#2c140a',dirt='#140804',lit='#ffd060')
Z=3;X=lambda v:int(v*Z);Y=lambda v:int((1168-v)*Z)
q=lambda c:[v/255 for v in rgb(c)]
def rr(c,x,y,w,h,r): c.new_sub_path();[c.arc(*v) for v in((x+w-r,y+r,r,-1.5708,0),(x+w-r,y+h-r,r,0,1.5708),(x+r,y+h-r,r,1.5708,3.1416),(x+r,y+r,r,3.1416,4.7124))];c.close_path()
def draw(h,w,f): s,c=surf(w,h);c.set_source_rgba(1,1,1,1);f(c);return arr(s)[...,3]
def flat(a,m,col,p,lw=5,sh=(10,12)):
  """a printed shape: outline, middle colour, and a shadow side"""
  ys,xs=np.where(m>8)
  if not len(ys): return a
  g=lw*2+4;y0,y1,x0,x1=max(0,ys.min()-g),min(a.shape[0],ys.max()+g),max(0,xs.min()-g),min(a.shape[1],xs.max()+g);M=m[y0:y1,x0:x1];t=a[y0:y1,x0:x1].copy();one=np.ones(M.shape+(3,),'f4')
  if lw: t=lay(t,one*R(p['ink']),cv2.dilate(M,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*lw+1,2*lw+1)))/np.float32(255))
  t=lay(t,one*R(col[1]),M/np.float32(255));dx,dy=sh
  if dx or dy: s=np.minimum(M,255-np.roll(M,(-dy,-dx),(0,1)));s=cv2.GaussianBlur(s,(0,0),1);t=lay(t,one*R(col[0]),s/np.float32(255))
  a[y0:y1,x0:x1]=t;return a
def rays_(h,w,cx,cy,n,cols,turn=0):
  s,c=surf(w,h);L=math.hypot(w,h)*1.2;c.set_source_rgba(*q(cols[1]),1);c.paint();c.set_source_rgba(*q(cols[0]),1)
  for i in range(n): a0,a1=turn+6.2832*i/n,turn+6.2832*(i+.5)/n;c.move_to(cx,cy);c.line_to(cx+L*math.cos(a0),cy+L*math.sin(a0));c.line_to(cx+L*math.cos(a1),cy+L*math.sin(a1));c.close_path();c.fill()
  return arr(s).copy()
def mushroom(a,x,y,H,p,seed=1,col='cloud'):
  h,w=a.shape[:2];r=random.Random(seed);lw=max(3,int(H*.010))
  def ball(u,v,k,cc,sh): return flat(a,draw(h,w,lambda c:(c.arc(x+u*H,y+v*H,k*H,0,7),c.fill())),p[cc] if isinstance(cc,str) else cc,p,lw,sh)
  s1=(int(H*.03),int(H*.035));St=lambda c:(c.move_to(x-.17*H,y),c.curve_to(x-.06*H,y-.12*H,x-.07*H,y-.35*H,x-.10*H,y-.62*H),c.line_to(x+.10*H,y-.62*H),c.curve_to(x+.07*H,y-.35*H,x+.06*H,y-.12*H,x+.17*H,y),c.close_path(),c.fill())
  for i in range(9): u=-.36+.09*i;a=ball(u,-.02-.03*r.random(),.07+.03*r.random(),'sand',s1)
  a=flat(a,draw(h,w,St),p[col],p,lw,(int(H*.05),0));a=flat(a,draw(h,w,lambda c:(c.save(),c.translate(x,y-.40*H),c.scale(.17*H,.035*H),c.arc(0,0,1,0,7),c.restore(),c.fill())),p['yel'],p,lw,(0,int(H*.015)))
  for i in range(8): u=-.30+.6*i/7;a=ball(u,-.60+.10*(u*u)*4*.5,.085,'red',s1)
  for u,v,k in((-.27,-.72,.115),(.27,-.72,.115),(-.16,-.82,.135),(.16,-.82,.135),(0,-.88,.145),(-.08,-.70,.12),(.10,-.70,.12)): a=ball(u,v,k,col,s1)
  return a
def ruins(a,x0,x1,base,H,p,seed,col='navy',lw=4,lit=.12):
  """what is left of the town"""
  h,w=a.shape[:2];r=random.Random(seed);x=x0
  while x<x1:
    W=H*r.uniform(.22,.45);T=H*r.uniform(.35,1);kind=r.random();n=r.randint(4,7);top=[(x+W*i/n,base-T*(1-.32*r.random())) for i in range(n+1)]
    P_=[(x,base)]+[v for i,(u,t) in enumerate(top) for v in((u,t),(u+W/n*.7,t+H*.02))][:-1]+[(x+W,top[-1][1]),(x+W,base)];m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32(P_)],255,cv2.LINE_AA);a=flat(a,m,p[col],p,lw,(int(W*.25),0));s,c=surf(w,h);z=H*.045;yy=base-T*.62
    while yy<base-z:
      u=x+z*.7
      while u<x+W-z*1.2:
        if r.random()<.72: c.set_source_rgba(*q(p['lit'] if r.random()<lit else p['ink']),1);c.rectangle(u,yy,z*.7,z);c.fill()
        u+=z*1.35
      yy+=z*1.7
    if kind<.35: c.set_source_rgba(*q(p['ink']),1);c.set_line_width(max(1.5,H*.008));[(c.move_to(x+W*t,base-T*.75),c.line_to(x+W*t+H*.03*r.uniform(-1,1),base-T*1.12),c.stroke()) for t in(.2,.5,.8)]
    a=over(a,arr(s));x+=W*r.uniform(.8,1.35)
  return a
def poles(a,pts,H,p):
  h,w=a.shape[:2];s,c=surf(w,h);c.set_source_rgba(*q(p['ink']),1)
  for x,y,k,t in pts:
    c.save();c.translate(x,y);c.rotate(t);L=H*k;c.set_line_width(L*.045);c.move_to(0,0);c.line_to(0,-L);c.stroke();c.set_line_width(L*.030)
    for v,z in((.92,.24),(.80,.17)): c.move_to(-L*z,-L*v);c.line_to(L*z,-L*v);c.stroke();[(c.rectangle(L*z*u-L*.012,-L*v-L*.04,L*.024,L*.04),c.fill()) for u in(-.9,-.45,.45,.9)]
    c.restore()
  for (x0,y0,k0,t0),(x1,y1,k1,t1) in zip(pts,pts[1:]):
    for u in(-.2,.2): ax,ay,bx,by=x0+u*H*k0,y0-.95*H*k0,x1+u*H*k1,y1-.95*H*k1;c.move_to(ax,ay);c.curve_to(ax+(bx-ax)*.35,(ay+by)/2+H*.16,ax+(bx-ax)*.65,(ay+by)/2+H*.16,bx,by);c.set_line_width(max(1.3,H*.007));c.stroke()
  return over(a,arr(s))
def cap_(a,x,y,r,p,col='red',inner='cream',teeth=21,lw=5):
  h,w=a.shape[:2];P_=[(x+r*(1+.075*math.cos(teeth*t))*math.cos(t),y+r*(1+.075*math.cos(teeth*t))*math.sin(t)) for t in np.linspace(0,6.2832,teeth*8,False)];m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32(P_)],255,cv2.LINE_AA);a=flat(a,m,p[col],p,lw,(int(r*.12),int(r*.14)));return flat(a,draw(h,w,lambda c:(c.arc(x,y,r*.74,0,7),c.fill())),p[inner],p,max(2,lw-2),(0,0)) if inner else a
def card(a,x,y,w_,h_,p,col='cream',rad=20,lw=6,tilt=0,edge_=None):
  h,w=a.shape[:2]
  def f(k):
    def g(c): c.translate(x+w_/2,y+h_/2);c.rotate(tilt);rr(c,-w_/2+k,-h_/2+k,w_-2*k,h_-2*k,max(2,rad-k));c.fill()
    return g
  a=shade(a,draw(h,w,f(0))/np.float32(255),.45,(10,12),7);a=flat(a,draw(h,w,f(0)),p[edge_ or col],p,lw,(0,0))
  if edge_: a=flat(a,draw(h,w,f(max(8,int(rad*.45)))),p[col],p,2,(0,0))
  return a
def road(a,pts,W,p,col='grey',dash='cream',edge_='yel'):
  h,w=a.shape[:2];f=lambda lw:draw(h,w,lambda c:(c.set_line_width(lw),c.set_line_join(cairo.LINE_JOIN_ROUND),[c.line_to(*v) for v in pts],c.stroke()));a=flat(a,f(W),p[edge_],p,5,(0,0));a=flat(a,f(W*.80),p[col],p,2,(0,0));return a
def sun(a,x,y,r0,r1,n,p,col,lw=5,turn=0):
  h,w=a.shape[:2];P_=[(x+(r1 if i%2==0 else r0)*math.cos(turn+math.pi*i/n),y+(r1 if i%2==0 else r0)*math.sin(turn+math.pi*i/n)) for i in range(2*n)];m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32(P_)],255,cv2.LINE_AA);return flat(a,m,p[col],p,lw,(0,0))
def hazard(a,x,y,w_,h_,p,step=40):
  h,w=a.shape[:2];s,c=surf(w,h);c.rectangle(x,y,w_,h_);c.clip();c.set_source_rgba(*q(p['yel'][1]),1);c.paint();c.set_source_rgba(*q(p['ink']),1);k=-h_
  while k<w_+h_: [c.line_to(*v) for v in((x+k,y+h_),(x+k+h_,y),(x+k+h_+step/2,y),(x+k+step/2,y+h_))];c.close_path();c.fill();k+=step
  return over(a,arr(s))
def bricks_metal(h,w,p,seed,sheet=300):
  """dented sheets with rivets"""
  s=clouds(h,w,p['steel'],seed,90,k=16)[0];a=rgba(s);r=random.Random(seed);sf,c=surf(w,h);x=0
  for x in range(0,w,sheet):
    for y in range((x//sheet%2)*sheet//2-sheet,h,sheet):
      c.set_source_rgba(*q(p['ink']),.85);c.set_line_width(4);c.rectangle(x,y,sheet,sheet);c.stroke()
      for i in range(8):
        for u,v in((x+14+i*(sheet-28)/7,y+14),(x+14,y+14+i*(sheet-28)/7)): c.arc(u,v,4.5,0,7);c.set_source_rgba(*q(p['ink']),.9);c.fill();c.arc(u-1,v-1.4,2.6,0,7);c.set_source_rgba(*q(p['steel'][2]),1);c.fill()
  return over(a,arr(sf))
def wear(a,p,seed,k=1.,stain=1.):
  """rust, scratches and rain: the print has been outside for a long time"""
  h,w=a.shape[:2];n=big(h,w,150,seed)*.55+big(h,w,42,seed+1)*.30+big(h,w,11,seed+2)*.15;m=np.clip((n-(.690-.02*k))*26,0,1);ed=np.clip((n-(.665-.02*k))*26,0,1)-m;rs=ramp(np.clip(big(h,w,9,seed+3)*.9+.05,0,1),[p['dirt'],p['wear'],'#b06a34']);a=lay(a,rs,m*.92);a=lay(a,np.ones((h,w,3),'f4')*255,ed*.28)
  st=big(h,w,260,seed+4);a[...,:3]=np.clip(a[...,:3]*(1-.22*stain*np.clip((st-.45)*3,0,1)[...,None]*np.float32([.8,1,1.35])),0,255)
  s,c=surf(w,h);r=random.Random(seed)
  for _ in range(int(h*w/60000*k)): x,y,t,l=r.uniform(0,w),r.uniform(0,h),r.uniform(-.6,.6)+1.2,r.uniform(20,160);c.set_line_width(r.uniform(.6,1.9));c.move_to(x,y);c.line_to(x+l*math.cos(t),y+l*math.sin(t));c.set_source_rgba(1,.97,.85,r.uniform(.12,.5));c.stroke()
  g=np.random.default_rng(seed).normal(0,1,(h//2+1,w//2+1)).astype('f4');g=cv2.resize(g,(w,h));a=over(a,arr(s));a[...,:3]=np.clip(a[...,:3]*(1+g[...,None]*.022),0,255);return a
def crt(a):
  """the same picture on a green screen"""
  g=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2GRAY).astype('f4')/255;h,w=g.shape;b=cv2.GaussianBlur(g,(0,0),1.6);e=np.clip(np.hypot(cv2.Sobel(b,cv2.CV_32F,1,0),cv2.Sobel(b,cv2.CV_32F,0,1))*1.5-.22,0,1);sc=(np.sin(np.arange(h)[:,None]*2*np.pi/7)*.5+.5)*.65+.35;v=np.maximum(e*.95,cv2.GaussianBlur(g,(0,0),3)**1.5*.30*sc);v=v+cv2.GaussianBlur(v.astype('f4'),(0,0),9)*.55;v=np.clip(v,0,1.4);c=np.float32([74,255,138])/255;o=c*v[...,None]+(1-c)*np.clip(v-.9,0,1)[...,None]*1.2+np.float32([.008,.035,.02]);return rgba(np.clip(o,0,1)*255)
def paint(k):
  p=C_ if k=='c' else A_;S='c' if k=='c' else 'a';F=lambda n:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{S if os.path.exists(f"{CAST}/{n}-{S}.png") else "a"}.png',-1),cv2.COLOR_BGRA2RGBA)
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,sh=.45: put(a,F(n),x,y,h,rot,flip,None,0,sh,fade)
  def J(n,a,seed,wk=1.):
    a=crt(a) if k=='b' else wear(a,p,seed,wk);cv2.imwrite(f'{OUT}/{n}-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  # ---------------- playfield
  h,w=1168*Z,514*Z;a=rays_(h,w,X(254),Y(800),44,p['sky']);yy,xx=np.mgrid[0:h,0:w].astype('f4')
  a=mushroom(a,X(300),Y(800),X(250),p,3);a=ruins(a,-X(6),w,Y(770),X(120),p,5,'rust',5);a=ruins(a,-X(20),w,Y(700),X(95),p,6,'navy',5)
  hill=draw(h,w,lambda c:(c.move_to(0,Y(712)),c.curve_to(X(120),Y(745),X(200),Y(690),X(300),Y(712)),c.curve_to(X(380),Y(735),X(440),Y(690),w,Y(720)),c.line_to(w,h),c.line_to(0,h),c.fill()));a=flat(a,hill,p['sand'],p,7,(0,0))
  s,c=surf(w,h);r=random.Random(9);c.set_line_width(3)
  for _ in range(90): # cracked ground
    x,y=r.uniform(0,w),r.uniform(Y(700),Y(420));c.move_to(x,y)
    for _ in range(4): x+=r.uniform(-26,26);y+=r.uniform(4,26);c.line_to(x,y)
    c.set_source_rgba(*q(p['sand'][0]),1);c.stroke()
  a=over(a,arr(s));a=poles(a,[(X(12),Y(640),1.0,-.10),(X(150),Y(690),.62,.06),(X(300),Y(700),.42,-.05)],X(150),p) if 0 else a
  low=draw(h,w,lambda c:(c.move_to(0,Y(430)),c.curve_to(X(140),Y(452),X(330),Y(400),w,Y(436)),c.line_to(w,h),c.line_to(0,h),c.fill()));a=flat(a,low,p['navy'],p,7,(0,0));rn=rays_(h,w,X(258),Y(150),36,(p['navy'][0],p['navy'][1]),.04);a=lay(a,rn,(low/255.)*np.clip((yy-Y(424))/6,0,1))
  for pts,W in(([(126,842),(132,800),(150,752)],30),([(174,842),(196,704)],30),([(208,918),(222,762)],28),([(258,906),(252,824)],28),([(434,744),(400,612)],30),([(413,620),(413,516)],26)): a=road(a,[(X(u),Y(v)) for u,v in pts],X(W),p)
  a=sun(a,X(283),Y(836),X(26),X(38),16,p,'yel') if 0 else a
  # the shelter: a riveted ring with a warning edge
  hole=[(250,614),(316,614),(334,588),(336,548),(356,505),(348,462),(318,430),(283,420),(248,430),(218,462),(210,505),(230,548),(232,588)];big_=lambda k:np.int32([[X(283+(u-283)*k),Y(518+(v-518)*k)] for u,v in hole])
  m=np.zeros((h,w),'u1');cv2.fillPoly(m,[big_(1.30)],255,cv2.LINE_AA);a=shade(a,m/np.float32(255),.5,(14,16),10);a=flat(a,m,p['teal'],p,7,(0,0));m2=np.zeros((h,w),'u1');cv2.fillPoly(m2,[big_(1.18)],255,cv2.LINE_AA);hz=hazard(np.zeros_like(a)+255,0,0,w,h,p,X(16));a=flat(a,m2,p['yel'],p,4,(0,0));a=lay(a,hz,m2/255.);m3=np.zeros((h,w),'u1');cv2.fillPoly(m3,[big_(1.05)],255,cv2.LINE_AA);a=flat(a,m3,(p['ink'],p['ink']),p,3,(0,0))
  s,c=surf(w,h)
  for i in range(len(hole)):
    (u0,v0),(u1,v1)=hole[i],hole[(i+1)%len(hole)]
    for t in(.25,.75): u,v=283+(u0+(u1-u0)*t-283)*1.24,518+(v0+(v1-v0)*t-518)*1.24;c.arc(X(u),Y(v),X(2),0,7);c.set_source_rgba(*q(p['ink']),1);c.fill();c.arc(X(u)-2,Y(v)-2,X(1.1),0,7);c.set_source_rgba(*q(p['cream'][1]),1);c.fill()
  a=over(a,arr(s))
  # cards with lamps
  a=card(a,X(170),Y(642),X(52),X(108),p,'cream',26,6,0,'navy');a=card(a,X(345),Y(642),X(53),X(108),p,'cream',26,6,0,'navy');a=card(a,X(236),Y(674),X(94),X(40),p,'yel',30,6);a=card(a,X(226),Y(407),X(114),X(47),p,'cream',26,6,0,'teal');a=card(a,X(199),Y(410),X(21),X(86),p,'teal',18,6);a=card(a,X(204),Y(417),X(11),X(8),p,'steel',8,4) 
  a=card(a,X(314),Y(760),X(36),X(92),p,'cream',24,6,0,'teal');a=card(a,X(340),Y(716),X(72),X(74),p,'red',34,6);a=sun(a,X(266),Y(694),X(14),X(20),14,p,'yel');a=cap_(a,X(176),Y(365),X(19),p);a=cap_(a,X(405),Y(392),X(19),p)
  # friends in a diamond, and a bottle cap between the flippers
  m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32([[X(258),Y(286)],[X(312),Y(231)],[X(258),Y(176)],[X(204),Y(231)]])],255,cv2.LINE_AA);a=flat(a,m,p['yel'],p,8,(0,0));m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32([[X(258),Y(276)],[X(302),Y(231)],[X(258),Y(186)],[X(214),Y(231)]])],255,cv2.LINE_AA);a=flat(a,m,p['teal'],p,4,(0,0));a=cap_(a,X(258),Y(150),X(31),p,'red','cream',25,7)
  # posters beside the drain
  for s_ in(0,1):
    zx=lambda u:X(u) if not s_ else X(474-u);q_=[(zx(4),Y(248)),(zx(150),Y(118)),(zx(176),Y(4)),(zx(4),Y(4))];m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32(q_)],255,cv2.LINE_AA);a=flat(a,m,p['yel' if s_ else 'teal'],p,8,(0,0));ry=rays_(h,w,zx(66),Y(110),26,p['sky'] if s_ else p['teal']);a=lay(a,ry,cv2.erode(m,np.ones((9,9)))/255.)
  a=P(a,'wife',X(62),Y(126),X(150),0);a=P(a,'seller',X(408),Y(126),X(150),0,True)
  a=P(a,'tex',X(420),Y(300),X(70),6,True) if 0 else a;a=P(a,'roach',X(62),Y(800),X(64),-20);a=P(a,'roach',X(330),Y(850),X(50),30);a=P(a,'roach',X(420),Y(470),X(50),12,True);a=P(a,'bomb',X(300),Y(330),X(66),20);a=P(a,'bottle',X(232),Y(296) if 0 else Y(322),X(52),-24)
  # plunger lane: hazard and sheet metal
  mt=bricks_metal(h,X(40),p,33,X(40));a[:,X(474):X(514)]=mt[:,:X(514)-X(474)];a=hazard(a,X(474),0,X(5),h,p,X(12));a=hazard(a,X(509),0,X(5),h,p,X(12));J('playfield',a,35)
  # ---------------- back glass: a billboard
  h,w=1120,2000;a=rays_(h,w,1000,640,52,p['sky']);a=mushroom(a,1010,930,900,p,2);a=ruins(a,-30,2030,960,330,p,43,'rust',7);a=ruins(a,-60,2060,1040,230,p,44,'navy',7);hl=draw(h,w,lambda c:(c.move_to(0,960),c.curve_to(500,900,900,1010,1300,950),c.curve_to(1600,910,1800,960,2000,930),c.line_to(2000,1120),c.line_to(0,1120),c.fill()));a=flat(a,hl,p['sand'],p,9,(0,0))
  a=poles(a,[(640,990,1.,-.08),(860,985,.72,.05),(1040,980,.5,-.06)],420,p);a=put(a,F('bertha'),1190,900,420,0,False,None,0,.45);a=put(a,F('roach'),760,1030,170,-10,False,None,0,.45);a=put(a,F('lazarus'),1890,810,640,0,True,None,0,.45);a=put(a,F('suit'),1560,790,800,0,False,None,0,.5);a=put(a,F('seller'),330,740,960,0,True,None,0,.5);a=put(a,F('wife'),720,860,0*1+600,0,False,None,0,.5);a=put(a,F('bomb'),1180,230,300,25,False,None,0,.4)
  a=hazard(a,0,1070,w,50,p,90);J('back',a,71,.7)
  # ---------------- side, apron, ramps, plastics, cap
  h,w=270,3504;a=rays_(h,w,w//2,h+160,120,p['sky'],.01);a=mushroom(a,1750,262,250,p,3);a=mushroom(a,620,262,170,p,4);a=mushroom(a,2900,262,170,p,5);a=ruins(a,-20,w,262,150,p,53,'navy',4);a=hazard(a,0,244,w,26,p,50)
  for n_,x,z,fl in(('seller',230,280,False),('bertha',1080,210,False),('suit',1400,270,False),('wife',2120,280,True),('lazarus',2480,270,False),('tex',850,170,True),('seller',3260,280,True)): a=put(a,F(n_),x,150,z,0,fl,None,0,.4)
  J('side',a,56,.8)
  h,w=336,2844;a=bricks_metal(h,w,p,61,300);a=hazard(a,0,0,w,26,p,60);a=put(a,F('bottle'),985,180,300,-8,False,None,0,.5);a=put(a,F('bomb'),1860,180,300,6,False,None,0,.5);a=card(a,1080,46,690,250,p,'navy',60,8,0,'yel');J('apron',a,63,1.)
  h,w=1260,1200;a=canvas(w,h,p['navy'][1])
  for i,(c0,c1) in enumerate((('grey','yel'),('navy','yel'),('steel','teal'),('rust','cream'))):
    x0=i*300;t=bricks_metal(h,300,p,70+i,150) if c0=='steel' else rgba(np.ones((h,300,3),'f4')*R(p[c0][1]));a[:,x0:x0+300]=t
    if i==0:
      for j in range(18): a=flat(a,draw(h,w,lambda c:(c.rectangle(x0+26,j*70+8,248,46),c.fill())),p['steel'][:2],p,4,(0,14))
    elif i==1:
      for j in range(6): a=flat(a,draw(h,w,lambda c:([c.line_to(*v) for v in((x0+70,j*210+140),(x0+150,j*210+60),(x0+230,j*210+140),(x0+230,j*210+190),(x0+150,j*210+110),(x0+70,j*210+190))],c.close_path(),c.fill())),p['yel'],p,6,(0,0))
    elif i==3:
      for j in range(9): a=flat(a,draw(h,w,lambda c:(c.rectangle(x0+142,j*150+20,16,80),c.fill())),p['cream'],p,3,(0,0))
    for u in(0,276): a=hazard(a,x0+u,0,24,h,p,48) if i in(0,2) else flat(a,draw(h,w,lambda c:(c.rectangle(x0+u,0,24,h),c.fill())),p[c1],p,4,(0,0))
  J('ramps',a,78)
  h,w=1168*Z,514*Z;a=rays_(h,w,X(257),Y(640),60,p['sky']);m=draw(h,w,lambda c:(c.rectangle(0,0,w,Y(1000)),c.fill()));a=lay(a,rays_(h,w,X(257),Y(1168),40,p['teal']),m/255.)
  a=P(a,'lazarus',X(44),Y(520),X(140));a=P(a,'suit',X(38),Y(660),X(110));a=P(a,'bottle',X(458),Y(520),X(74),8);a=P(a,'bomb',X(462),Y(600),X(76),-6);a=P(a,'tex',X(458),Y(690),X(54));a=P(a,'roach',X(34),Y(1130),X(60),-30);a=P(a,'roach',X(480),Y(1130),X(60),30,True);J('plastics',a,88)
  h=w=480;a=canvas(w,h,p['red'][1]);a=cap_(a,240,240,214,p,'red','yel',25,8);a=sun(a,240,240,58,150,12,p,'red',6);a=flat(a,draw(h,w,lambda c:(c.arc(240,240,62,0,7),c.fill())),p['cream'],p,6,(0,0));J('cap',a,90);print(k,flush=True)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
