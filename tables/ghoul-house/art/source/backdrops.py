"""Paints the backdrops of Ghoul House. usage: art7.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from world import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
C={
'a':dict(ink='#08040f',sky=['#0c0424','#2c0c5a','#6a2ab0','#c88af0'],night=['#0c0424','#2a0c54','#5a2498'],turq=['#043448','#0c8aa8','#2ad0e0','#d8fffc'],mag=['#3a0430','#8a1060','#d02a8a','#ff8ac8'],stone=['#04142c','#0c4a7a','#2a8ac0','#a0e8ff'],wood=('#2c0c10','#8a4a2c','#e0a068'),green=('#0c2c08','#5ab01c','#d0ff5a'),red=('#38040c','#d01830','#ff8a7a'),yel=('#7a4a04','#ffc81c','#fff4a0'),case=('#04283a','#18a0a8','#a0f8f0'),vio=('#1c0c44','#6a3ab8','#c8a0ff'),web='#b89af0',tint=['#2ad0e0','#d02a8a','#7a4ae0','#5ad03a','#ff8a2a'],lit='#ffe85a',film='#0a0a10',glow='#e8ff5a'),
'b':dict(ink='#030303',sky=['#060606','#1c1c1e','#4a4a4e','#a8a8ac'],night=['#060606','#1a1a1c','#3c3c40'],turq=['#1c1c1e','#6a6a6e','#b8b8bc','#ffffff'],mag=['#0c0c0c','#2c2c2e','#5a5a5e','#a0a0a4'],stone=['#0a0a0a','#2c2c2e','#6a6a6e','#c0c0c4'],wood=('#101010','#4a4a4c','#a8a8ac'),green=('#101010','#6a6a6e','#e0e0e4'),red=('#2c0404','#c01018','#ff6a6a'),yel=('#2c2c2c','#b8b8bc','#ffffff'),case=('#141414','#7a7a80','#e8e8ec'),vio=('#101012','#48484c','#b0b0b4'),web='#8a8a90',tint=['#d8d8dc','#d8d8dc','#c0c0c4','#e0e0e4','#d8d8dc'],lit='#ffffff',film='#050505',glow='#ffffff'),
'c':dict(ink='#060a08',sky=['#04100c','#0c2c2c','#1c5a4a','#8ad0a0'],night=['#04100c','#0a2a28','#1c5048'],turq=['#4a1404','#d0500c','#ffa02a','#fff0b0'],mag=['#1c0830','#4a1470','#8a3ac0','#d8a0ff'],stone=['#04180c','#145a34','#3aa060','#b0f8b8'],wood=('#1c0c08','#6a3418','#d08a48'),green=('#0c2c08','#6ac81c','#e0ff6a'),red=('#38040c','#d01830','#ff8a7a'),yel=('#7a3404','#ffb01c','#fff0a0'),case=('#1c0830','#7a34a8','#e0a8ff'),vio=('#0c2c28','#2a8a78','#a0f0d8'),web='#7ad0a0',tint=['#ffa02a','#8a3ac0','#5ad03a','#3ac0a0','#ff5a3a'],lit='#ffe85a',film='#080a08',glow='#ffe85a')}
Z=3;X=lambda v:int(v*Z);Y=lambda v:int((1168-v)*Z)
q=lambda c:[v/255 for v in rgb(c)]
def rr(c,x,y,w,h,r): c.new_sub_path();[c.arc(*v) for v in((x+w-r,y+r,r,-1.5708,0),(x+w-r,y+h-r,r,0,1.5708),(x+r,y+h-r,r,1.5708,3.1416),(x+r,y+r,r,3.1416,4.7124))];c.close_path()
def burst(h,w,cx,cy,n,cols,ink,turn=0,lw=0):
  s,c=surf(w,h);L=math.hypot(w,h)*1.2;k=len(cols)
  for i in range(n):
    a0,a1=turn+6.2832*i/n,turn+6.2832*(i+1)/n;g=cairo.RadialGradient(cx,cy,0,cx,cy,L*.5);col=q(cols[i%k]);g.add_color_stop_rgba(0,*[min(1,v*1.3+.15) for v in col],1);g.add_color_stop_rgba(1,*[v*.45 for v in col],1);c.move_to(cx,cy);c.line_to(cx+L*math.cos(a0),cy+L*math.sin(a0));c.line_to(cx+L*math.cos(a1+.003),cy+L*math.sin(a1+.003));c.close_path();c.set_source(g);c.fill()
  return arr(s)
def swirl(h,w,cx,cy,cols,arms=9,twist=.012):
  """a hypnotic whirl"""
  yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-cx,yy-cy);a=np.arctan2(yy-cy,xx-cx)*arms+d*twist*arms/3;k=np.clip(np.sin(a)*6+.5,0,1);f=np.clip(1.15-d/max(h,w)*1.1,.35,1.15)[...,None];return rgba((R(cols[0])*(1-k[...,None])+R(cols[1])*k[...,None])*f)
def web(a,cx,cy,r,t0,t1,p,seed,o=.8,n=8):
  h,w=a.shape[:2];s,c=surf(w,h);g=random.Random(seed);c.set_source_rgba(*q(p['web']),o);A=[t0+(t1-t0)*i/(n-1)+g.gauss(0,.03) for i in range(n)];L=[r*g.uniform(.85,1.1) for _ in A];c.set_line_width(max(1.6,r*.006))
  for t,l in zip(A,L): c.move_to(cx,cy);c.line_to(cx+l*math.cos(t),cy+l*math.sin(t));c.stroke()
  c.set_line_width(max(1.3,r*.0045))
  for k in range(1,9):
    f=(k/8.6)**1.15
    for i in range(n-1):
      x0,y0,x1,y1=cx+L[i]*f*math.cos(A[i]),cy+L[i]*f*math.sin(A[i]),cx+L[i+1]*f*math.cos(A[i+1]),cy+L[i+1]*f*math.sin(A[i+1]);mx,my=cx+(((x0+x1)/2)-cx)*.86,cy+(((y0+y1)/2)-cy)*.86;c.move_to(x0,y0);c.curve_to((x0+2*mx)/3,(y0+2*my)/3,(x1+2*mx)/3,(y1+2*my)/3,x1,y1)
    c.stroke()
  return over(a,arr(s))
def bat(a,x,y,s_,p,rot=0,col='ink'):
  h,w=a.shape[:2];s,c=surf(w,h);c.translate(x,y);c.rotate(rot);c.scale(s_,s_);c.set_source_rgba(*q(p[col]),1);c.move_to(0,-.10)
  for k in(1,-1):
    c.move_to(0,-.12);c.line_to(k*.05,-.26);c.line_to(k*.09,-.10);c.curve_to(k*.3,-.12,k*.4,-.4,k*.55,-.42);c.curve_to(k*.75,-.38,k*.9,-.15,k*1.0,.08);c.curve_to(k*.86,.0,k*.74,.0,k*.66,.14);c.curve_to(k*.56,.03,k*.44,.04,k*.36,.18);c.curve_to(k*.27,.08,k*.14,.08,0,.26);c.close_path();c.fill()
  return over(a,arr(s))
def box(a,x,y,w_,h_,cols,p,rim=8,rad=12,seed=1):
  """an inked box with a shiny edge"""
  h,w=a.shape[:2]
  for k,cc in((rim*.8,None),(0,cols)):
    s,c=surf(w,h);rr(c,x-k,y-k,w_+2*k,h_+2*k,rad+k);c.set_source_rgba(1,1,1,1);c.fill();m=arr(s)[...,3]/np.float32(255)
    a=lay(a,np.ones((h,w,3),'f4')*R(p['ink']),m) if cc is None else solid(a,m,cc,rim,seed,.0)
  return a
def strip(a,pts,W,p,fill=None,step=None):
  """a film strip along a line, with holes in both edges"""
  h,w=a.shape[:2];s,c=surf(w,h);step=step or W*.24;pth=lambda:[c.line_to(*v) for v in pts]
  for lw,cc in((W+8,p['web']),(W,p['film'])): c.set_line_width(lw);c.set_line_join(cairo.LINE_JOIN_ROUND);pth();c.set_source_rgba(*q(cc),1);c.stroke()
  if fill: c.set_line_width(W*.66);pth();c.set_source_rgba(*q(fill),1);c.stroke()
  D=0;c.set_source_rgba(*q('#f0f0f4'),.92)
  for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
    l=math.hypot(x1-x0,y1-y0);t=math.atan2(y1-y0,x1-x0);d=step*.5
    while d<l:
      for k in(-1,1): c.save();c.translate(x0+(x1-x0)*d/l-math.sin(t)*k*W*.415,y0+(y1-y0)*d/l+math.cos(t)*k*W*.415);c.rotate(t);rr(c,-step*.24,-W*.040,step*.48,W*.080,W*.02);c.fill();c.restore()
      d+=step
  return over(a,arr(s))
def frame(F,name,w,h,tint,seed,z=1.25,dx=0,dy=0,flip=False,p=None):
  """one picture of an old film in one ink"""
  n=big(h,w,max(12,w*.4),seed);yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot((xx-w/2)/w,(yy-h*.42)/h);g=np.clip(.50-d*.55+(n-.5)*.35,.03,1)*255;a=rgba(np.dstack([g]*3));a=put(a,F(name),w/2+dx*w,h/2+dy*h,h*z,0,flip,None,0,.5);t=a[...,0].astype('f4')/255;r=np.random.default_rng(seed).normal(0,.045,(h,w)).astype('f4');t=np.clip(t+r,0,1)
  s,c=surf(w,h);q_=random.Random(seed)
  for _ in range(5): x=q_.uniform(0,w);c.set_line_width(q_.uniform(.6,1.8));c.move_to(x,0);c.line_to(x+q_.gauss(0,3),h);c.set_source_rgba(1,1,1,q_.uniform(.1,.35));c.stroke()
  t=np.clip(t+arr(s)[...,3]/600.,0,1);return ramp(t,['#040308',tint,'#ffffff'],[0,.62,1])
def paste(a,img,x,y,rot=0):
  h,w=img.shape[:2];return put(a,rgba(img),x,y,h,rot,False,None,0,0)
def goo(a,y,H,cols,p,seed,up=False,eyes=6):
  """slime hanging from an edge"""
  h,w=a.shape[:2];r=random.Random(seed);s,c=surf(w,h);c.set_source_rgba(1,1,1,1);c.move_to(-20,-20 if not up else h+20);x=-20;c.line_to(x,y)
  while x<w+40:
    W=H*r.uniform(.22,.5);L=H*r.uniform(.25,1)*(-1 if up else 1);c.curve_to(x+W*.15,y,x+W*.05,y+L,x+W*.5,y+L);c.curve_to(x+W*.95,y+L,x+W*.85,y,x+W,y);G=H*r.uniform(.05,.3);c.curve_to(x+W+G*.3,y-H*.06*(-1 if up else 1),x+W+G*.7,y-H*.06*(-1 if up else 1),x+W+G,y);x+=W+G
  c.line_to(w+40,-20 if not up else h+20);c.close_path();c.fill();m=arr(s)[...,3]/np.float32(255);a=lay(a,np.ones((h,w,3),'f4')*R(p['ink']),cv2.dilate(m,np.ones((11,11))));return solid(a,m,cols,H*.10,seed,0)
def moonlit(h,w,p,seed,mx,my,mr):
  a=rgba(clouds(h,w,p['sky'],seed,w*.16,squash=2.6)[0]);yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-mx,yy-my);n=big(h,w,mr*.35,seed+5);a=glowing(a,mx,my,mr*2.4,mr*2.4,p['sky'][3],.6);return lay(a,ramp(np.clip(1.05-d/mr*.35+(n-.5)*.5,0,1),[p['sky'][2],p['sky'][3],'#ffffff']),np.clip((mr-d)/2,0,1))
def paint(k):
  p=C[k];S='s' if k=='b' else k
  def F(n): return cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{S}.png',-1),cv2.COLOR_BGRA2RGBA)
  def G(n): return cv2.cvtColor(cv2.imread(f'{CAST}/{n}-s.png',-1),cv2.COLOR_BGRA2RGBA)
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,sh=.6,line=None: put(a,F(n),x,y,h,rot,flip,line,4,sh,fade)
  J=lambda n,a:cv2.imwrite(f'{OUT}/{n}-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92]);flat=lambda c,h,w:np.ones((h,w,3),'f4')*R(c)
  # ---------------- playfield
  h,w=1168*Z,514*Z;yy,xx=np.mgrid[0:h,0:w].astype('f4');cx,cy=X(211),Y(632)
  a=burst(h,w,cx,cy,40,[p['turq'][1],p['turq'][2]],p['ink'],.05).copy();a=glowing(a,cx,cy,X(120),X(120),p['turq'][3],.85);n=big(h,w,X(60),3)
  nt=clouds(h,w,p['night'],4,X(80))[0];m=np.clip((yy-Y(560)+(n-.5)*X(60)-np.abs(xx-cx)*-.0)/X(9),0,1);a=lay(a,nt,m);m=np.clip((Y(905)-yy)/X(26)+(n-.5)*3,0,1);a=lay(a,moonlit(h,w,p,5,X(420),Y(1090),X(34)),m)
  # green stones in front of the crypt
  cb=cobbles(h,w,p['stone'][1:],X(20),6)[...,:3];m=np.clip(((xx-X(322)-np.abs(yy-Y(690))*.10)/X(9)+(n-.5)*3),0,1)*np.clip((yy-Y(880))/X(12),0,1)*np.clip((Y(520)-yy)/X(14)+(n-.5)*3,0,1);a=lay(a,cb,m);a=glowing(a,X(372),Y(770),X(46),X(60),p['green'][2],.55)
  # the floor below: a carpet in the wrong colour
  sw=swirl(h,w,X(228),Y(250),(p['mag'][0],p['mag'][1]),13,.010);m=np.clip((yy-Y(398)+np.abs(xx-X(228))*.14+(n-.5)*X(30))/X(5),0,1);a=lay(a,sw,m);a=glowing(a,X(228),Y(240),X(150),X(130),p['mag'][2],.5)
  for u,v,r_,t0,t1,i in((6,470,120,-.9,1.0,1),(470,430,120,2.2,4.1,2),(4,400,90,-1.3,.7,3),(300,455,70,-3.0,.4,4),(200,1160,100,.2,2.9,5),(474,905,90,1.9,4.2,6)): a=web(a,X(u),Y(v),X(r_),t0,t1,p,i,.75)
  for pts,W in(([(65,738),(110,588)],31),([(125,752),(166,574)],31),([(158,850),(192,722)],31),([(222,838),(236,676)],31),([(292,736),(246,600)],31),([(328,634),(293,520)],31),([(413,712),(366,570)],31)): a=strip(a,[(X(u),Y(v)) for u,v in pts],X(W),p)
  a=burst_star(a,cx,cy,X(26),X(44),18,p)
  # the machine in the middle
  a=box(a,X(196),Y(566),X(50),X(148),p['case'],p,10,24,7);s,c=surf(w,h);rr(c,X(204),Y(558),X(34),X(134),30);c.set_source_rgba(*q(p['ink']),1);c.fill();a=over(a,arr(s));mm=np.zeros((h,w),'f4');mm[Y(556):Y(426),X(206):X(236)]=1;a=lay(a,clouds(h,w,[p['green'][0],p['green'][1],p['green'][2]],9,X(26))[0],cv2.GaussianBlur(mm,(0,0),3)*.9)
  for i in range(3): a=box(a,X(186+4*i),Y(596-9*i),X(70-8*i),X(12),p['yel'] if i!=1 else p['red'],p,5,8,i)
  for i,yv in enumerate((436.6,462,486.4,514.8,543.1)): a=box(a,X(180),Y(yv+7),X(15),X(14),p['yel'],p,4,14,i)
  a=box(a,X(148),Y(404),X(154),X(66),p['case'],p,12,18,11);a=box(a,X(160),Y(386),X(130),X(35),(p['ink'],p['film'],p['ink']),p,3,14,12);a=box(a,X(148),Y(330),X(158),X(76),p['wood'],p,12,16,13);a=box(a,X(160),Y(318),X(134),X(35),(p['ink'],p['film'],p['ink']),p,3,16,14)
  for i in range(4): mm=frame(G,('madame','wolf','count','zombie')[i],X(31),X(34),p['tint'][0],20+i,1.5,0,.12);a[Y(317.5):Y(317.5)+mm.shape[0],X(163+32*i):X(163+32*i)+mm.shape[1],:3]=np.clip(mm*.75,0,255)
  # guitar meter
  for (u,v),(u2,v2) in(((277,436),(277,462)),((277,462),(287,480)),((287,480),(310,489)),((310,489),(347,497))): 
    s,c=surf(w,h);c.set_line_cap(cairo.LINE_CAP_ROUND)
    for lw,cc in((26,p['ink']),(21,p['green'][1])): c.set_line_width(X(lw));c.move_to(X(u),Y(v));c.line_to(X(u2),Y(v2));c.set_source_rgba(*q(cc),1);c.stroke()
    a=over(a,arr(s))
  a=burst_star(a,X(347.8),Y(497.2),X(24),X(36),14,p,'red');a=burst_star(a,X(122.1),Y(396.5),X(14),X(23),12,p,'yel');a=burst_star(a,X(330.2),Y(396.5),X(14),X(23),12,p,'yel')
  a=box(a,X(84),Y(568),X(27),X(86),p['case'],p,8,36,15)
  for i,(u,v) in enumerate(((130.9,556.8),(135.8,535.3),(134.8,514.8),(129.9,492.3),(119.2,470.8))): a=box(a,X(u-11),Y(v+10),X(174-u+11),X(20),[p['red'],p['green'],p['yel'],p['case'],p['vio']][i],p,4,10,30+i)
  # the last strip runs down to the drain
  a=strip(a,[(X(226),Y(262)),(X(226),Y(-10))],X(66),p)
  for i,(nn,t) in enumerate((('skull',1),('palm',0),('mansion',2),('ooze',3),('count',4))):
    fr=frame(G,nn,X(44),X(46),p['tint'][t],40+i,1.05,0,0);y0=Y(250-51*i);a[max(0,y0):y0+fr.shape[0],X(204):X(204)+fr.shape[1],:3]=np.clip(fr,0,255)[:max(0,h-y0)]
  a=P(a,'madame',X(47),Y(196),X(150),-3,False,0);a=P(a,'zombie',X(420),Y(190),X(140),3,True,0);a=P(a,'ooze',X(116),Y(228),X(74),-8);a=P(a,'brain',X(342),Y(230),X(72),6)
  for u,v,z,r_ in((272,800,26,-.2),(196,668,20,.2),(258,560,22,.3),(70,460,24,-.3),(118,900,24,.2),(420,1010,26,-.2)): a=bat(a,X(u),Y(v),X(z*.5),p,r_)
  for u in(27,424): a=strip(a,[(X(u),Y(398)),(X(u),Y(262))],X(27),p)
  for u in(66,389): a=strip(a,[(X(u),Y(402)),(X(u),Y(262))],X(26),p)
  a=P(a,'gargoyle',X(404),Y(640),X(44),0,True) if 0 else a
  # plunger lane
  ln=planks(X(40),h,[p['wood'][0],p['wood'][1]],3,33) if 0 else None;a[:,X(474):]=canvas(w-X(474),h,p['film']);a=strip(a,[(X(494),h),(X(494),0)],X(38),p,p['vio'][0],X(9))
  names=['wolf','skull','brain','palm','count','ooze','zombie','madame','gargoyle']
  for i in range(26): fr=frame(G,names[i%9],X(24),X(38),p['tint'][i%5],60+i,1.1);y0=h-X(44)*(i+1);y1=y0+fr.shape[0];a[max(0,y0):y1,X(482):X(482)+fr.shape[1],:3]=np.clip(fr,0,255)[max(0,-y0):] if y1>0 else a[max(0,y0):max(0,y1),X(482):X(482)+fr.shape[1],:3]
  J('playfield',finish(a,35,.01))
  # ---------------- back glass
  h,w=1120,2000;a=moonlit(h,w,p,41,1310,360,300);a=web(a,0,0,560,0,1.57,p,1,.7,9);a=web(a,2000,0,560,1.57,3.14,p,2,.7,9)
  s,c=surf(w,h);c.set_source_rgba(*q(p['ink']),1);c.move_to(-10,900);c.curve_to(500,760,900,840,1300,760);c.curve_to(1600,700,1800,820,2010,860);c.line_to(2010,1130);c.line_to(-10,1130);c.fill();a=over(a,arr(s))
  for x,H_,sd in((60,820,3),(1930,860,4),(700,360,5)): 
    s,c=surf(w,h);tree(c,x,930,H_,p['ink'],sd);a=over(a,arr(s))
  a=put(a,F('mansion'),1330,610,760,0,False,None,0,.3);a=fog(a,900,60,p['turq'][2],46,.45)
  a=put(a,F('ooze'),1010,960,430,0,False,None,0,.5);a=put(a,F('count'),1790,790,760,0,True,None,0,.6);a=put(a,F('zombie'),880,820,640,0,True,None,0,.6);a=put(a,F('wolf'),1500,900,620,0,False,None,0,.6);a=put(a,F('gargoyle'),1130,850,0*1+330,0,False,None,0,.5) if 0 else a
  a=put(a,F('madame'),400,760,920,0,True,None,0,.6);a=wisp(a,[(870,470),(910,380),(840,290),(900,190),(860,90)],46,p['sky'][3],47,.7)
  for x,y,z,r_ in((760,330,60,.2),(1000,240,44,-.2),(1600,200,56,.1),(1700,360,36,-.3),(1130,130,36,.3)): a=bat(a,x,y,z,p,r_)
  a=strip(a,[(-20,1090),(2020,1090)],74,p,p['vio'][0]);J('back',vignette(finish(a,49,.01),.35))
  # ---------------- side: a strip of posters; apron; ramps; plastics; cap
  h,w=270,3504;a=canvas(w,h,p['film']);NN=['madame','wolf','brain','count','ooze','zombie','palm','skull','mansion','gargoyle']
  for i in range(12): fr=frame(G,NN[i%10],272,210,p['tint'][i%5],100+i,1.5 if NN[i%10] in('madame','wolf','count','zombie') else 1.05,.12 if i%2 else -.1,.12);a[30:240,i*292+10:i*292+282,:3]=np.clip(fr,0,255)
  s,c=surf(w,h);c.set_source_rgba(*q('#f0f0f4'),.9)
  for i in range(110):
    for y in(8,250): rr(c,i*32+6,y,18,12,3);c.fill()
  a=over(a,arr(s));a=goo(a,6,60,p['red'],p,50);J('side',finish(a,56,.01))
  h,w=336,2844;a=swirl(h,w,w//2,h//2,(p['night'][0],p['vio'][1]),15,.010);a=web(a,0,h,420,-1.57,0,p,3,.7);a=web(a,w,h,420,3.14,4.71,p,4,.7);a=put(a,F('palm'),990,190,330,-10,False,None,0,.5);a=put(a,F('palm'),1850,190,330,10,True,None,0,.5);J('apron',finish(a,63,.01))
  h,w=1260,900;a=canvas(w,h,p['film'])
  for i in(0,2):
    a=strip(a,[(i*300+150,h),(i*300+150,0)],292,p,p['film'],52)
    for j in range(6): fr=frame(G,(['count','brain','wolf','skull','zombie','ooze'],[],['palm','madame','gargoyle','mansion','skull','count'])[i][j],186,186,p['tint'][0] if i==0 else p['tint'][1],70+i*7+j,1.35,0,.08);a[14+j*208:200+j*208,i*300+57:i*300+243,:3]=np.clip(fr,0,255)
  w_=planks(300,h,list(p['vio']),15,74,vertical=False)[:h,:300,:3];a[:,300:600,:3]=w_;s,c=surf(w,h)
  for j in range(4):
    y=180+j*290
    for u in(-1,1): c.move_to(450+u*20,y+8);c.curve_to(450+u*50,y-26,450+u*80,y-22,450+u*96,y-14);c.curve_to(450+u*80,y+22,450+u*44,y+26,450+u*20,y+8);c.set_source_rgba(*q(p['red'][1]),1);c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(5);c.stroke();c.arc(450+u*58,y+1,7,0,7);c.fill()
  a=over(a,arr(s));J('ramps',finish(a,78,.01))
  h,w=1168*Z,514*Z;a=swirl(h,w,X(249),Y(640),(p['vio'][0],p['mag'][1]),15,.008);a=web(a,X(2),Y(1166),X(140),0,1.57,p,5,.8);a=web(a,X(512),Y(1166),X(140),1.57,3.14,p,6,.8);a=P(a,'count',X(36),Y(560),X(130),0);a=P(a,'skull',X(34),Y(690),X(60),0,True) ;a=P(a,'palm',X(446),Y(530),X(170),0);a=P(a,'wolf',X(40),Y(1110),X(90),0) if 0 else a;a=P(a,'skull',X(30),Y(1134),X(44));a=P(a,'skull',X(486),Y(1134),X(44),0,True);J('plastics',finish(a,88,.01))
  h=w=480;yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-240,yy-240);a=swirl(h,w,240,240,(p['red'][1],p['yel'][1]) if k!='b' else ('#c01018','#e8e8ec'),8,.02);a=lay(a,flat(p['ink'],h,w),np.clip((152-d)/2,0,1));a=lay(a,ramp(np.clip(1-d/150,0,1),[p['vio'][0],p['vio'][1]]),np.clip((144-d)/2,0,1));a=put(a,F('skull'),240,236,290,0,False,None,0,.5);J('cap',a);print(k,flush=True)
def burst_star(a,x,y,r0,r1,n,p,col='yel',turn=.1,seed=1):
  r=random.Random(seed);h,w=a.shape[:2];P_=[]
  for i in range(2*n): t=turn+math.pi*i/n;R_=(r1*(1-.14*r.random()) if i%2==0 else r0);P_.append((x+R_*math.cos(t),y+R_*math.sin(t)))
  m=mask(h,w,P_);a=lay(a,np.ones(a.shape[:2]+(3,),'f4')*R(p['ink']),cv2.dilate(m,np.ones((11,11))));yy,xx=np.mgrid[0:h,0:w].astype('f4');return lay(a,ramp(np.clip(1.1-np.hypot(xx-x,yy-y)/r1,0,1),p[col]),m)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
