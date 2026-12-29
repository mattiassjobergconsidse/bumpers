"""Paints the backdrops of Midvinter. usage: art11.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from world import *
from saga import paper
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
C={
'a':dict(ink='#1a1614',sky=['#0e1626','#1c2c44','#34506a','#6a8898','#b8bca8'],low='#d8b888',aur=['#3a8a7a','#7ac0a0','#d0e8c0'],snow=['#40566e','#7c94a8','#c0ccd0','#f0ece0'],fir=[('#5a7284','#7c94a2','#b8c4c8'),('#2c4250','#48626a','#a0b0b4'),('#121e20','#26382e','#8a9c98')],bark=['#141210','#3a3028','#7a6a54'],rock=['#161a20','#3c444c','#767c7c','#c0beb0'],ice=['#16283c','#2e5470','#6c9cae','#d8e8e4'],gold=('#5a3a10','#b8842c','#f0d078'),red=('#3a0c0c','#8c1c18','#d05a3c'),band=('#2a0a0a','#7c1a16','#c04a34'),fire=['#1a0806','#6a1a0a','#d0561a','#f0a03a','#fce08a','#fff8e0'],spark='#ffc46a',moon='#f0e8d0',halo='#a8bcc0',dark=('#0e1014','#1e242c','#4a525a'),cream='#ece0c4',light='#ffcf7a',wax=['#6a6450','#d8ccaa','#fff8e4']),
'b':dict(ink='#08181c',sky=['#050c1c','#0a1c38','#123c58','#1c6a70','#5ab890'],low='#8ae0a8',aur=['#2ac080','#7af0a8','#e8ffd0'],snow=['#1c4258','#3c7488','#8cc8c0','#e8fcec'],fir=[('#2a5a68','#408088','#90d0c0'),('#103840','#1c5a58','#6ab8a4'),('#041418','#0c2c2c','#4a9080')],bark=['#06100f','#16302e','#4a7468'],rock=['#08141c','#1c3844','#4c7a7c','#a0d0bc'],ice=['#081a34','#14466a','#3c96a4','#c0f4e0'],gold=('#1c4430','#5aa868','#c8f8a0'),red=('#240c38','#6a2c90','#b878d0'),band=('#160c30','#4a2478','#9058b8'),fire=['#06140c','#0c4a2c','#2aa050','#8ae068','#e0ffa0','#ffffee'],spark='#b8ffa0',moon='#e8fff0',halo='#6ac0b0',dark=('#040c12','#0c2028','#2c5058'),cream='#dcf4e0',light='#c8ffa0',wax=['#3a6458','#b0dcc0','#f4fff0']),
'c':dict(ink='#1c0a08',sky=['#3a1420','#7a2c2c','#c8603c','#f0a458','#fce0a0'],low='#fff0c0',aur=['#f08a4a','#ffc070','#fff0c0'],snow=['#7a4a4c','#b87c68','#f0c498','#fff4dc'],fir=[('#a86850','#cc8c68','#f8cc98'),('#5c2c28','#844438','#e0a070'),('#200c0a','#44201a','#b87850')],bark=['#180806','#4a2218','#a05c38'],rock=['#240e10','#5e302c','#a86c54','#f0c090'],ice=['#4a2430','#8a4c50','#e0987c','#fff0d0'],gold=('#6a3a08','#d89820','#ffe890'),red=('#4a0808','#a81c14','#f06838'),band=('#3a0a08','#8e1a12','#dc5030'),fire=['#280a04','#8a200a','#e8601c','#ffb03a','#fff090','#ffffe8'],spark='#ffe08a',moon='#fff4d0',halo='#ffd080',dark=('#160605','#34120f','#6e3428'),cream='#fcecc8',light='#ffe48a',wax=['#7a5a3a','#ecd0a0','#fff8e0'])}
Z=3;X=lambda v:int(v*Z);Y=lambda v:int((1168-v)*Z)
q=lambda c:[v/255 for v in rgb(c)]
def wash(h,w,cols,seed,size,yy=None,k=.35):
  """a graded wash that has run a little"""
  n=big(h,w,size,seed);m=big(h,w,size*.3,seed+1);y=np.linspace(0,1,h)[:,None] if yy is None else yy;t=np.clip(y+(n-.5)*k+(m-.5)*k*.25,0,1);u=(t*5+n)%1;return ramp(np.clip(t-.030*np.exp(-u/.05),0,1),cols)
def stroke(c,pts,w0,w1,col,o=1.):
  c.set_source_rgba(*q(col),o);n=len(pts)
  for i in range(n-1): c.set_line_width(w0+(w1-w0)*i/max(1,n-2));c.move_to(*pts[i]);c.line_to(*pts[i+1]);c.stroke()
def fir(c,x,base,h,col,ink,r,snow=.8,pen=1.):
  """a spruce with hanging branches and snow on them"""
  dk,md,lt=col;W=h*r.uniform(.17,.23);c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_join(cairo.LINE_JOIN_ROUND);c.set_source_rgba(*q(dk),1);c.move_to(x-h*.012,base);c.line_to(x,base-h);c.line_to(x+h*.012,base);c.close_path();c.fill();n=int(9+h/90);n=min(n,17)
  for i in range(n-1,-1,-1):
    t=(i+.4)/n;y=base-h*.05-h*.93*(1-t)*1.0;y=base-h+h*.93*t;ww=W*(.10+.90*t**.85)*r.uniform(.82,1.12);dr=h/n*1.55
    for s in(-1,1):
      e=x+s*ww*r.uniform(.85,1.1);P=[(x,y-dr*.45),(x+s*ww*.5,y-dr*.05),(e,y+dr*.42)];c.move_to(*P[0]);c.curve_to(x+s*ww*.35,y-dr*.25,x+s*ww*.7,y+dr*.05,*P[2]);k=6
      for j in range(k): u=1-(j+1)/k;X_=x+s*ww*u;yb=y+dr*(.46+.22*u);c.line_to(X_+s*ww*.06,yb+dr*r.uniform(.10,.34));c.line_to(X_,yb-dr*.04)
      c.close_path();g=cairo.LinearGradient(0,y-dr*.4,0,y+dr*.7);g.add_color_stop_rgba(0,*q(md),1);g.add_color_stop_rgba(1,*q(dk),1);c.set_source(g);c.fill_preserve();c.set_source_rgba(*q(ink),.55*pen);c.set_line_width(max(.7,h*.0022));c.stroke()
      if r.random()<snow: c.move_to(x+s*ww*.05,y-dr*.36);c.curve_to(x+s*ww*.35,y-dr*.30,x+s*ww*.7,y-dr*.02,e-s*ww*.05,y+dr*.34);c.curve_to(x+s*ww*.66,y+dr*.18,x+s*ww*.40,y-dr*.02,x+s*ww*.05,y-dr*.12);c.close_path();c.set_source_rgba(*q(lt),.92);c.fill()
def forest(a,rows,p,seed,x0=0,x1=None):
  """rows: (base, height, number, tone 0..2, mist)"""
  h,w=a.shape[:2];x1=x1 or w;r=random.Random(seed)
  for i,(b,H,n,k,mist) in enumerate(rows):
    s,c=surf(w,h);L=sorted([(b+r.uniform(-.04,.05)*H,x0+(j+r.uniform(.05,.95))*(x1-x0)/n) for j in range(n)])
    for y,x in L: fir(c,x,y,H*r.uniform(.62,1.12),p['fir'][k],p['ink'],r,.45+.2*(2-k),.3+.35*k)
    a=over(a,arr(s))
    if mist: a=fog(a,b-H*.02,H*.16,p['snow'][2],seed+i*3,mist,w/3)
  return a
def trunk(a,x,base,W,p,seed,top=0,lean=0,moss=True):
  """an old pine: plates of bark, dead twigs, lichen"""
  h,w=a.shape[:2];r=random.Random(seed);T=x+lean;P=[(T-W*.36,top),(T+W*.36,top),(x+W*.46,base-W*1.6),(x+W*.62,base-W*.4),(x+W*1.15,base+W*.10),(x-W*1.15,base+W*.10),(x-W*.62,base-W*.4),(x-W*.46,base-W*1.6)];m=mask(h,w,P);yy,xx=np.mgrid[0:h,0:w].astype('f4');n=big(h,w,W*.5,seed);u=(xx-x-lean*(base-yy)/max(1,base-top))/(W*.13)+n*3;pl=np.abs((u%1)-.5)*2;cr=np.abs(((yy/(W*.42)+np.floor(u)*.37+n*1.4)%1)-.5)*2;H=np.clip(np.minimum(1-pl,cr)*3,0,1);side=np.clip(.5-(xx-x-lean*(base-yy)/max(1,base-top))/(W*.95),0,1);t=np.clip(.08+.55*side*H+.18*n+.10*side,0,1);a=shade(a,m,.5,(6,10),W*.2);a=lay(a,ramp(t,p['bark']),m);s,c=surf(w,h);c.set_line_cap(cairo.LINE_CAP_ROUND)
  for _ in range(7):
    y=r.uniform(top+W*.3,base-W*2);d=r.choice((-1,1));L=W*r.uniform(.5,1.5);x0=x+lean*(base-y)/max(1,base-top)+d*W*.34;pts=[(x0,y),(x0+d*L*.4,y+L*.10),(x0+d*L*.7,y-L*.02),(x0+d*L,y+L*.20)];stroke(c,pts,W*.075,W*.02,p['bark'][0]);stroke(c,[(u_+0,v_-W*.02) for u_,v_ in pts],W*.02,W*.008,p['bark'][2],.7)
    if moss:
      for j in range(5): f=r.random();X_=x0+d*L*f;yb=y+L*.08;c.set_source_rgba(*q(p['fir'][1][2]),.55);c.set_line_width(W*.012);c.move_to(X_,yb);c.curve_to(X_+W*.03,yb+W*.10,X_-W*.03,yb+W*.2,X_+r.uniform(-.04,.04)*W,yb+W*r.uniform(.15,.4));c.stroke()
  a=over(a,arr(s));sn=mask(h,w,[(x-W*1.4,base+W*.2),(x-W*.5,base-W*.12),(x+W*.1,base-W*.02),(x+W*.7,base-W*.10),(x+W*1.5,base+W*.2)],W*.05);return lay(a,np.ones((h,w,3),'f4')*R(p['snow'][3]),sn*.95)
def ground(h,w,p,seed,size,dim=1.):
  """snow at night: long drifts, blue hollows and a little sparkle"""
  n=cv2.resize(big(max(8,int(h*1.9)),w,size*1.7,seed),(w,h));m=cv2.resize(big(max(8,int(h*1.6)),w,size*.45,seed+1),(w,h));f=n*.75+m*.25;gy=np.gradient(cv2.GaussianBlur(f.astype('f4'),(0,0),size/22),axis=0)*size;t=np.clip((.47-gy*.30+(n-.5)*.22)*dim,0,1);u=(t*5)%1;t=np.clip(t-.035*np.exp(-u/.08),0,1);a=ramp(t,p['snow']);r=np.random.default_rng(seed).random((h,w));return np.where((r>.9994)[...,None],255,a).astype('f4')
def aurora(a,pts,H,p,seed,o=.85):
  """curtains of light: each hangs from a bent line"""
  h,w=a.shape[:2];t=np.linspace(0,1,w);xs=[v[0] for v in pts];n=big(4,w,w/9,seed)[1];n2=big(4,w,w/60,seed+1)[1];base=np.interp(np.arange(w),xs,[v[1] for v in pts])+(n-.5)*H*.8;str_=np.clip(.25+1.1*n+.8*(n2-.5),0,1.2);yy=np.arange(h)[:,None];d=(base[None,:]-yy)/H;k=np.where(d<0,np.exp(d*22),np.exp(-d*1.9))*str_[None,:];k*=.72+.28*np.sin(np.arange(w)[None,:]*.045*3000/w+n[None,:]*40);c=ramp(np.clip(.95-d,0,1)*np.ones((h,w)),p['aur']);return glow_(a,c,np.clip(k*o,0,1).astype('f4'))
def runes(c,x,y,h_,n,col,ink,seed,turn=0,step=.62,o=1.):
  """a line of our own rune-like marks: one or two staves with twigs"""
  r=random.Random(seed);c.save();c.translate(x,y);c.rotate(turn);c.set_line_cap(cairo.LINE_CAP_BUTT);T=[[(0,0,0,1)],[(0,0,0,1),(0,.2,.4,.45)],[(0,0,0,1),(0,.55,.4,.25)],[(0,0,0,1),(0,.05,.4,.3),(.4,.3,0,.55)],[(0,0,0,1),(-.25,.3,.25,.6)],[(0,0,0,1),(0,.0,.4,.25),(0,.3,.4,.55)],[(0,0,0,1),(.42,0,.42,1),(0,.3,.42,.65)],[(0,0,0,1),(0,.35,-.3,0),(0,.35,.3,0)],[(0,1,0,.0),(0,.0,.4,.3),(.4,.3,.4,1)],[(.4,0,0,.5),(0,.5,.4,1)],[(0,0,0,1),(0,.1,.35,.35),(.35,.35,0,.6),(0,.6,.4,1)],[(0,0,0,1),(0,.0,.3,.3)]]
  for w_,cl in((.20,ink),(.115,col)):
    r.seed(seed);c.set_line_width(h_*w_);c.set_source_rgba(*q(cl),o)
    for i in range(n):
      for a0,b0,a1,b1 in r.choice(T): c.move_to((i*step+a0)*h_,(b0-.5)*h_);c.line_to((i*step+a1)*h_,(b1-.5)*h_);c.stroke()
  c.restore()
def band(a,x,y,w_,h_,p,seed,col='band',vertical=False,mark=None):
  """a painted ribbon with marks, like the ones on the stones"""
  h,w=a.shape[:2];s,c=surf(w,h);dk,md,lt=p[col];c.rectangle(x,y,w_,h_);c.set_source_rgba(*q(md),1);c.fill()
  L,T=(h_,w_) if vertical else (w_,h_)
  for k,cl,lw in((.09,p['ink'],.07),(.17,p['gold'][1],.045)):
    for f in(k,1-k):
      c.set_source_rgba(*q(cl),1);c.set_line_width(T*lw)
      if vertical: c.move_to(x+T*f,y);c.line_to(x+T*f,y+L)
      else: c.move_to(x,y+T*f);c.line_to(x+L,y+T*f)
      c.stroke()
  H=T*.44;n=int(L/(H*.68));
  if vertical: runes(c,x+T/2,y+H*.4,H,n,mark or p['cream'],dk,seed,math.pi/2,.68)
  else: runes(c,x+H*.4,y+T/2,H,n,mark or p['cream'],dk,seed,0,.68)
  b=arr(s);g=big(h,w,T*1.2,seed+5);b[...,:3]=np.clip(b[...,:3]*(.80+.36*g[...,None]),0,255);a=shade(a,b[...,3]/np.float32(255),.45,(3,5),7);return over(a,b)
def shape(h,w,f): s,c=surf(w,h);c.set_source_rgba(1,1,1,1);f(c);return arr(s)[...,3]/np.float32(255)
def inked(a,m,img,p,lw=3,sh=.45):
  a=shade(a,m,sh,(5,8),9);a=lay(a,np.ones(a.shape[:2]+(3,),'f4')*R(p['ink']),cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*lw+1,2*lw+1)))*.9);return lay(a,img,m)
def wheel(a,x,y,r,p,seed):
  """the year as a wheel: sun in the middle, a ring of marks, six places"""
  h,w=a.shape[:2];s,c=surf(w,h);D=lambda rr,cl,o=1:(c.arc(x,y,rr,0,7),c.set_source_rgba(*q(cl),o),c.fill())
  D(r*1.02,p['ink']);D(r,p['band'][1]);D(r*.985,p['gold'][1]);D(r*.965,p['band'][1])
  n=46;
  for i in range(n): t=6.2832*i/n;runes(c,x+r*.885*math.cos(t),y+r*.885*math.sin(t),r*.115,1,p['cream'],p['band'][0],seed+i,t+1.5708)
  D(r*.805,p['gold'][1]);D(r*.785,p['ink']);b=arr(s);a=shade(a,b[...,3]/np.float32(255),.5,(8,12),18);a=over(a,b)
  yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-x,yy-y);f=wash(h,w,p['sky'],seed,r*.7,np.clip(1-d/(r*.8),0,1)*.75,.3);a=lay(a,f,np.clip((r*.77-d)/2,0,1));a=glowing(a,x,y,r*.42,r*.42,p['light'],.55);s,c=surf(w,h)
  for i in range(24):
    t=6.2832*i/24;L=r*(.46 if i%2 else .56);z=.085;c.move_to(x+r*.29*math.cos(t-z),y+r*.29*math.sin(t-z));c.line_to(x+L*math.cos(t),y+L*math.sin(t));c.line_to(x+r*.29*math.cos(t+z),y+r*.29*math.sin(t+z));c.close_path();c.set_source_rgba(*q(p['gold'][2 if i%2 else 1]),1);c.fill_preserve();c.set_source_rgba(*q(p['ink']),.8);c.set_line_width(max(1.4,r*.008));c.stroke()
  D(r*.30,p['ink']);D(r*.285,p['gold'][1]);D(r*.25,p['red'][1]);return over(a,arr(s))
def snowfall(a,n,p,seed,big_=3.2):
  h,w=a.shape[:2];s,c=surf(w,h);r=random.Random(seed)
  for _ in range(n): z=big_*r.random()**3+.8;c.set_source_rgba(1,1,1,r.uniform(.25,.8));c.arc(r.uniform(0,w),r.uniform(0,h),z,0,7);c.fill()
  return over(a,arr(s))
def stars(a,n,seed,y1):
  h,w=a.shape[:2];r=random.Random(seed);s,c=surf(w,h)
  for _ in range(n): c.set_source_rgba(1,1,.94,r.uniform(.3,.95));c.arc(r.uniform(0,w),r.uniform(0,y1)*r.random()**.3,r.random()**4*3+.8,0,7);c.fill()
  return over(a,arr(s))
def sheet(a,seed,s=1.7,o=.028): # everything lies on the same rough paper
  h,w=a.shape[:2];g=paper(h,w,s,seed);n=big(h,w,max(60,w/12),seed+1);a[...,:3]=np.clip(a[...,:3]*(1+g[...,None]*o)*(.95+.10*n[...,None]),0,255);return a
def ice(h,w,p,seed,size):
  n=big(h,w,size,seed);a=rgba(ramp(np.clip(n*.8+.05,0,1),p['ice']));s,c=surf(w,h);r=random.Random(seed)
  for _ in range(int(w*h/(size*size)*1.3)+4):
    x,y,t=r.uniform(0,w),r.uniform(0,h),r.uniform(0,6.28);pts=[(x,y)]
    for i in range(7): t+=r.gauss(0,.45);x+=size*.22*math.cos(t);y+=size*.22*math.sin(t);pts.append((x,y))
    stroke(c,pts,size*.022,size*.004,p['ice'][3],.75)
  return over(a,arr(s))
def mountain(a,pts,p,seed,size,snow=True):
  """bare rock with snow in the gullies, which run downhill"""
  h,w=a.shape[:2];m=mask(h,w,pts);f=cv2.resize(big(max(8,int(h/2.4)),w,size*.55,seed),(w,h));f2=big(h,w,size*.16,seed+1);n=big(h,w,size,seed+2);k=f*.72+f2*.28;gx=np.gradient(cv2.GaussianBlur(k.astype('f4'),(0,0),size/60+1),axis=1)*size;t=np.clip(.40-gx*.42+(n-.5)*.35,0,1);img=ramp(t,p['rock'])
  if snow: sn=np.clip((k-.50-gx*.10)*7,0,1)*np.clip(1.1-t*.5,0,1);c=ramp(np.clip(.55-gx*.22,0,1),p['snow']);img=img*(1-sn[...,None]*.9)+c*sn[...,None]*.9
  return inked(a,m,img,p,3)
def paint(k):
  p=C[k];F=lambda n:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png' if os.path.exists(f'{CAST}/{n}-{k}.png') else f'{CAST}/{n}-a.png',-1),cv2.COLOR_BGRA2RGBA)
  J=lambda n,a:cv2.imwrite(f'{OUT}/{n}-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  cut=lambda f,b,e=.05:(lambda g:(g.__setitem__((slice(int(g.shape[0]*b),None),slice(None),3),0),g)[1])(f.copy())
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,sh=.45: put(a,F(n),x,y,h,rot,flip,None,0,sh,fade)
  # ---------------- playfield: the sky at the back, the mountain, the forest, and the clearing with the wheel of the year
  h,w=1168*Z,514*Z;yy,xx=np.mgrid[0:h,0:w].astype('f4');a=rgba(wash(h,w,p['sky'],3,X(120),np.clip((yy-Y(1168))/X(420),0,1)*.95,.30));a=stars(a,420,4,Y(900));a=aurora(a,[(0,Y(1010)),(X(130),Y(1060)),(X(300),Y(960)),(X(474),Y(1040))],X(120),p,5,.95);a=aurora(a,[(0,Y(930)),(X(200),Y(990)),(X(474),Y(900))],X(80),p,7,.7)
  a=glowing(a,X(300),Y(800),X(230),X(70),p['low'],.55)
  a=mountain(a,[(X(-5),Y(700)),(X(-5),Y(880)),(X(40),Y(925)),(X(70),Y(905)),(X(110),Y(960)),(X(150),Y(1000)),(X(196),Y(955)),(X(222),Y(975)),(X(262),Y(900)),(X(300),Y(870)),(X(350),Y(905)),(X(400),Y(850)),(X(480),Y(890)),(X(480),Y(700))],p,9,X(60));a=fog(a,Y(790),X(40),p['snow'][2],12,.85,X(200))
  g=rgba(ground(h,w,p,14,X(95)));n=big(h,w,X(70),15);a=lay(a,g,np.clip((yy-Y(742)+(n-.5)*X(50))/X(4),0,1))
  a=forest(a,[(Y(770),X(120),17,0,.5),(Y(735),X(135),13,1,.35)],p,16,0,X(474))
  # the way into the mountain, and the hill with the church
  a=mountain(a,[(X(150),Y(742)),(X(158),Y(830)),(X(176),Y(888)),(X(206),Y(912)),(X(238),Y(890)),(X(252),Y(836)),(X(262),Y(748)),(X(236),Y(738)),(X(180),Y(736))],p,19,X(30));m=shape(h,w,lambda c:(c.move_to(X(176),Y(748)),c.curve_to(X(170),Y(850),X(186),Y(886),X(207),Y(886)),c.curve_to(X(230),Y(886),X(246),Y(850),X(240),Y(748)),c.close_path(),c.fill()));a=inked(a,m,np.ones((h,w,3),'f4')*R(p['dark'][0]),p,5);a=glowing(a,X(208),Y(800),X(24),X(46),p['light'],.45)
  a=put(a,cut(F('church'),.80),X(335),Y(822),X(165),0,False,None,0,.2);a=fog(a,Y(742),X(12),p['snow'][3],13,.8,X(120));a=P(a,'grim',X(296),Y(668),X(100),0,True,.12)
  # the lake
  m=shape(h,w,lambda c:(c.move_to(X(40),Y(600)),c.curve_to(X(80),Y(640),X(150),Y(640),X(178),Y(600)),c.curve_to(X(200),Y(560),X(170),Y(500),X(126),Y(492)),c.curve_to(X(70),Y(480),X(20),Y(520),X(40),Y(600)),c.close_path(),c.fill()));a=lay(a,np.ones((h,w,3),'f4')*R(p['snow'][3]),cv2.dilate(m,np.ones((X(4),X(4)))));a=inked(a,m,ice(h,w,p,21,X(34)),p,3,.2);hole=shape(h,w,lambda c:(c.save(),c.translate(X(128),Y(560)),c.scale(1,.86),c.arc(0,0,X(27),0,7),c.restore(),c.fill()));a=inked(a,hole,np.ones((h,w,3),'f4')*R(p['ice'][0]),p,3)
  a=put(a,cut(F('nacken'),.69),X(88),Y(604),X(118),0,False,None,0,.2)
  # the fire and those who sit round it
  a=glowing(a,X(372),Y(500),X(100),X(80),p['light'],.7);a=P(a,'fire',X(374),Y(512),X(140));a=sparks(a,50,p,24,X(330),Y(700),X(430),Y(560),5)
  a=P(a,'huldra',X(408),Y(662),X(118),0,False,.1)
  # the hunt over the trees
  a=P(a,'rider',X(120),Y(700),X(84),4,False,0,.3)
  # the clearing
  # below: she walks out of the dark wood, and the wolves keep their distance
  d=canvas(w,h,p['fir'][2][0]);d=forest(d,[(Y(170),X(270),9,2,0)],p,71,0,X(474));d=glowing(d,X(238),Y(270),X(120),X(120),p['light'],.6);d=forest(d,[(Y(120),X(230),9,2,0)],p,72,X(-30),X(130));d=forest(d,[(Y(120),X(230),9,2,0)],p,73,X(346),X(504));gr=rgba(ground(h,w,p,74,X(80),.92));nn=big(h,w,X(50),75);d=lay(d,gr,np.clip((yy-Y(150)+(nn-.5)*X(20))/X(3),0,1));edge_=Y(400)-np.abs(xx-X(238))*.12+(nn-.5)*X(46);a=lay(a,d,np.clip((yy-edge_)/X(10),0,1))
  a=wheel(a,X(238),Y(512),X(96),p,31);a=glowing(a,X(238),Y(330),X(70),X(46),p['light'],.55);a=P(a,'lussi',X(238),Y(236),X(300),0,False,.22,.55);a=P(a,'wolf',X(92),Y(150),X(128),0,True);a=P(a,'wolf2',X(388),Y(150),X(128))
  for x,b,W,sd in((8,60,26,1),(466,60,26,2),(6,640,16,3),(468,600,16,4)): a=trunk(a,X(x),Y(b),X(W),p,40+sd,Y(b+ (420 if b<100 else 170)),X(3 if x<100 else -3))
  a=band(a,X(4),Y(18),X(466),X(14),p,51)
  a[:,X(474):]=planks(w-X(474),h,list(p['bark']),2,56);a=band(a,X(486),0,X(16),h,p,52,'band',True);J('playfield',sheet(a,55))
  # ---------------- back glass: she comes out of the trees with light on her head
  h,w=1120,2000;yy,xx=np.mgrid[0:h,0:w].astype('f4');a=rgba(wash(h,w,p['sky'],61,520,np.clip(yy/h*.92,0,1),.3));a=stars(a,500,62,600);a=aurora(a,[(0,300),(500,430),(1000,250),(1500,440),(2000,280)],330,p,63,1.);a=glowing(a,1000,760,760,230,p['low'],.75)
  a=mountain(a,[(-10,900),(-10,620),(150,520),(280,590),(420,500),(560,640),(720,600),(900,700),(1100,690),(1300,590),(1440,650),(1600,510),(1780,600),(2010,540),(2010,900)],p,64,260);a=fog(a,800,130,p['snow'][2],65,.9,700)
  g=rgba(ground(h,w,p,66,420));n=big(h,w,300,67);a=lay(a,g,np.clip((yy-860+(n-.5)*120)/8,0,1));a=put(a,cut(F('church'),.80),1400,640,560,0,False,None,0,.3);a=forest(a,[(880,420,20,0,.6),(930,520,13,1,.4)],p,68);a=put(a,F('rider'),470,265,400,3,False,None,0,.25);a=put(a,F('rider'),760,215,150,3,False,None,0,.15);a=put(a,F('rider'),250,180,130,3,False,None,0,.15)
  a=glowing(a,1000,330,330,330,p['light'],.75);a=put(a,F('lussi'),1000,620,1120,0,False,None,0,.5,.05)
  a=put(a,F('troll'),1620,730,800,0,True,None,0,.55,.05);m=shape(h,w,lambda c:(c.save(),c.translate(330,1000),c.scale(1,.26),c.arc(0,0,280,0,7),c.restore(),c.fill()));a=lay(a,np.ones((h,w,3),'f4')*R(p['snow'][3]),cv2.dilate(m,np.ones((13,13))));a=inked(a,m,ice(h,w,p,76,150),p,3,.2);a=put(a,cut(F('nacken'),.70),330,905,620,0,False,None,0,.2);a=put(a,F('wolf2'),700,960,400,0,True,None,0,.5);a=put(a,F('huldra'),1290,900,430,0,True,None,0,.45,.1)
  for x,W,sd in((30,130,5),(1975,130,6)): a=trunk(a,x,1120,W,p,70+sd,-10,30 if x<500 else -30)
  a=snowfall(a,260,p,77,5);a=band(a,0,1066,w,54,p,78);J('back',vignette(sheet(a,79),.35))
  # ---------------- side of the cabinet, apron, ramps, plastics, bumper cap
  h,w=270,3504;yy,xx=np.mgrid[0:h,0:w].astype('f4');a=rgba(wash(h,w,p['sky'],81,300,yy/h*.9,.3));a=aurora(a,[(0,90),(900,150),(1800,80),(2700,150),(3504,90)],110,p,82,.9);a=glowing(a,1750,220,900,70,p['low'],.7);a=lay(a,rgba(ground(h,w,p,83,220)),np.clip((yy-205)/6,0,1));a=forest(a,[(215,130,60,0,.4),(232,170,34,1,.2)],p,84)
  for n_,x,z,f in(('wolf',330,120,1),('wolf2',560,110,1),('rider',1050,190,0),('lussi',1750,250,0),('troll',2350,240,1),('church',2900,210,0),('stone',3260,170,0)): a=put(a,F(n_),x,142 if n_ not in('wolf','wolf2') else 180,z,0,bool(f),None,0,.4)
  a=band(a,0,0,w,30,p,85);a=band(a,0,h-30,w,30,p,86);J('side',sheet(a,87))
  h,w=336,2844;yy,xx=np.mgrid[0:h,0:w].astype('f4');a=rgba(ground(h,w,p,91,300));a=forest(a,[(150,190,34,0,.4),(180,230,20,1,.3)],p,92);a=put(a,F('wolf'),1010,215,190,0,True,None,0,.4);a=put(a,F('wolf2'),1850,215,190,0,False,None,0,.4);a=band(a,0,0,w,40,p,93);J('apron',sheet(a,94))
  h,w=1260,900;a=canvas(w,h,p['dark'][1]);T=[mountain(canvas(300,h,'#000000'),[(-9,-9),(309,-9),(309,h+9),(-9,h+9)],p,101,150)[...,:3],planks(300,h,list(p['bark']),3,104)[:h,:300,:3],planks(300,h,list(p['red']),3,105)[:h,:300,:3]]
  for i,t in enumerate(T): a[:,i*300:i*300+300,:3]=np.clip(t,0,255)
  for i in range(3):
    for u in(0,260): a=band(a,i*300+u,0,40,h,p,110+i*2+u,'band',True)
  J('ramps',sheet(a,119))
  h,w=1168*Z,514*Z;a=rgba(ground(h,w,p,121,X(60)));a=forest(a,[(Y(1060),X(80),12,1,0),(Y(780),X(90),12,1,0),(Y(480),X(90),12,1,0)],p,122)
  m=np.clip((yy_:=np.mgrid[0:h,0:w][0].astype('f4'))*0+1,0,1);a=mountain(a,[(X(166),Y(796)),(X(166),Y(908)),(X(250),Y(908)),(X(250),Y(796))],p,123,X(26));a=P(a,'stone',X(34),Y(1118),X(70)) if 0 else a;a=P(a,'wolf',X(80),Y(812),X(34)) if 0 else a
  J('plastics',sheet(a,129))
  h=w=480;a=rgba(wash(h,w,p['sky'],131,160,np.linspace(.1,.9,h)[:,None],.3));a=wheel(a,240,240,226,p,132);J('cap',sheet(a,133));print(k,flush=True)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
