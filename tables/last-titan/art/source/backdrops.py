"""Paints the backdrops of The Last Titan. usage: art9.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from world import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
C={
'a':dict(ink='#0c0424',sky=['#2c0c6a','#8a1c9a','#f03a7a','#ff9a3a','#ffe86a'],cloud=['#4a0c6a','#b01c8a','#ff4a8a','#ffb07a'],town=('#14145a','#3a3aa8'),town2=('#3c0c5a','#8a2a9a'),lit='#ffe04a',leaf=[('#04302c','#0c8a5a','#8ae05a'),('#0c2c4a','#1c7a9a','#6ae0c0'),('#1c3a0c','#5a9a1c','#e0f05a')],river=['#04206a','#0c6ac0','#2ad0e8','#d0fff8'],rock=('#1c0c4a','#5a3aa0','#b08ae0'),gold=('#7a2c0c','#f0981c','#fff07a'),brick=['#2c0c5a','#6a1c9a','#c04ac0'],orange=('#8a1c1c','#f0601c','#ffc04a'),blue=('#0c1c6a','#1c5ac0','#6ac0ff'),teal=('#04303c','#0c8a8a','#7af0d0'),pink='#ff4a9a',red=('#4a0424','#d01c3a','#ff8a5a'),dark=('#08041c','#1c1048','#3a2a7a'),bark=('#1c0c3a','#5a2c7a','#a86ac0'),hot='#ffe86a',white='#fff4d8'),
'b':dict(ink='#02081c',sky=['#020620','#0c1c5a','#1c4a9a','#2ab0a0','#c0ffb0'],cloud=['#040c3a','#1c2a7a','#4a5ac0','#8ae0e0'],town=('#040c2c','#142a6a'),town2=('#0c0c3a','#3a2a7a'),lit='#e0ff6a',leaf=[('#02201c','#0c6a4a','#5ae08a'),('#041c30','#0c5a7a','#4ad0c8'),('#0c2c14','#2a8a3a','#b0ff6a')],river=['#020c3a','#0c3a8a','#1ca0c8','#b0fff0'],rock=('#0c0c30','#2c3a7a','#7a8ad0'),gold=('#2c3a0c','#9ac81c','#f0ff8a'),brick=['#0c0c3a','#2c2a7a','#6a5ac0'],orange=('#3a0c4a','#a02ca0','#ff7ad0'),blue=('#04143a','#144a9a','#5ab8ff'),teal=('#02242c','#0c7a7a','#6affd0'),pink='#ff4ad0',red=('#2c0430','#a01c80','#ff7ac0'),dark=('#02041a','#0c1238','#243a6a'),bark=('#0c0c2c','#2c2c6a','#6a70b8'),hot='#d0ffa0',white='#e8fff0'),
'c':dict(ink='#1c0408',sky=['#3a0418','#a0141c','#f0501c','#ffa82a','#fff0a0'],cloud=['#4a0818','#a0241c','#f0702a','#ffd080'],town=('#2c0818','#6a1c24'),town2=('#4a0c18','#a0342a'),lit='#fff08a',leaf=[('#2c1408','#7a4a14','#e0a83a'),('#3a0c14','#8a2c2c','#f08a5a'),('#2c2408','#7a701c','#e8e05a')],river=['#3a0c14','#a8341c','#f08a3a','#ffe8b0'],rock=('#2c0c18','#7a3430','#d88a60'),gold=('#7a2c08','#f0a01c','#fff48a'),brick=['#3a0814','#8a2420','#d86a3a'],orange=('#6a0c10','#e0481c','#ffb84a'),blue=('#2c1030','#7a3a5a','#e09a8a'),teal=('#2c1c10','#8a6a2c','#e8d07a'),pink='#ff5a3a',red=('#3a0410','#c0141c','#ff7a4a'),dark=('#14040a','#300c14','#5a2424'),bark=('#200808','#5a2418','#a8603a'),hot='#fff0a0',white='#fff4d8')}
Z=3;X=lambda v:int(v*Z);Y=lambda v:int((1168-v)*Z)
q=lambda c:[v/255 for v in rgb(c)]
def leaf(c,x,y,L,a,col,ink,kind,r):
  """one leaf: 0 blade, 1 fern, 2 broad with cuts"""
  c.save();c.translate(x,y);c.rotate(a);dk,md,lt=col
  if kind==1:
    c.set_line_width(L*.012);c.set_source_rgba(*q(ink),1);n=16
    for i in range(1,n):
      t=i/n;X_=L*t;Y_=-L*.16*t*t;l=L*.30*math.sin(math.pi*min(1,t*1.05))**.7*(1-t*.35)
      for s in(-1,1): c.move_to(X_,Y_);c.curve_to(X_+l*.3,Y_+s*l*.45,X_+l*.45,Y_+s*l*.8,X_+l*.5,Y_+s*l);c.curve_to(X_+l*.25,Y_+s*l*.8,X_+l*.05,Y_+s*l*.4,X_-l*.03,Y_);g=cairo.LinearGradient(X_,Y_,X_+l*.4,Y_+s*l);g.add_color_stop_rgba(0,*q(dk),1);g.add_color_stop_rgba(.6,*q(md),1);g.add_color_stop_rgba(1,*q(lt if s<0 else md),1);c.set_source(g);c.fill_preserve();c.set_source_rgba(*q(ink),.55);c.stroke()
    c.move_to(0,0);c.curve_to(L*.4,0,L*.8,-L*.08,L,-L*.16);c.set_line_width(L*.018);c.set_source_rgba(*q(lt),1);c.stroke()
  else:
    w=L*(.13 if kind==0 else .30);pts=lambda s:[(L*.25,s*w*1.1),(L*.7,s*w*.9),(L,0)]
    if kind==0: c.move_to(0,0);c.curve_to(L*.25,-w,L*.7,-w*.9,L,L*.06);c.curve_to(L*.7,w*.7,L*.25,w,0,0)
    else:
      n=5;c.move_to(0,0)
      for s in(-1,1):
        R=range(n) if s<0 else range(n-1,-1,-1)
        for i in R: t0,t1=(i+.1)/n,(i+1)/n;e=lambda t:w*math.sin(math.pi*min(1,.12+t*.9))**.7;u=(t0,t1) if s<0 else (t1,t0);c.line_to(L*u[0]*(1 if s<0 else .98),s*e(u[0]) if s<0 else s*e(u[0]));c.line_to(L*u[1],s*e(u[1]));c.line_to(L*((i+1.04)/n if s<0 else (i+.1)/n),s*e(t0)*.35)
        if s<0: c.line_to(L,0)
      c.close_path()
    g=cairo.LinearGradient(0,-w,0,w);g.add_color_stop_rgba(0,*q(lt),1);g.add_color_stop_rgba(.48,*q(md),1);g.add_color_stop_rgba(.52,*q(dk),1);g.add_color_stop_rgba(1,*q(md),1);c.set_source(g);c.fill_preserve();c.set_source_rgba(*q(ink),.8);c.set_line_width(max(1.2,L*.010));c.stroke();c.move_to(0,0);c.line_to(L*.94,L*.02);c.set_source_rgba(*q(lt),.9);c.set_line_width(max(1,L*.012));c.stroke();c.set_line_width(max(.8,L*.005));c.set_source_rgba(*q(dk),.6)
    for i in range(1,8):
      for s in(-1,1): c.move_to(L*i/9,0);c.line_to(L*(i/9+.10),s*w*.75);c.stroke()
  c.restore()
def bush(a,x,y,n,L,spread,p,seed,mid=-math.pi/2,kinds=(0,1,2)):
  h,w=a.shape[:2];r=random.Random(seed);s,c=surf(w,h)
  for i in range(n): t=mid+spread*(i/(max(1,n-1))-.5)*(1 if i%2 else -1)+r.gauss(0,.12);leaf(c,x+r.gauss(0,L*.08),y+r.gauss(0,L*.05),L*r.uniform(.6,1.05),t,p['leaf'][r.randrange(3)],p['ink'],r.choice(kinds),r)
  b=arr(s);m=b[...,3].astype('f4')/255;a=shade(a,m,.45,(int(L*.03),int(L*.05)),L*.04+1);return over(a,b)
def trunks(a,base,n,p,seed,wd):
  h,w=a.shape[:2];r=random.Random(seed)
  for i in range(n):
    x=(i+r.uniform(.1,.9))*w/n;W=wd*r.uniform(.6,1.4);l=r.uniform(-.06,.06);P_=[(x-W*.5,-5),(x+W*.5,-5),(x+W*.55+l*base,base*.8),(x+W*1.0+l*base,base),(x-W*1.0+l*base,base),(x-W*.55+l*base,base*.8)];m=mask(h,w,P_);t=big(h,w,max(6,W*.16),seed+i);t=cv2.resize(t[::9],(w,h));a=solid(a,m,p['bark'],W*.42,seed+i,.4,img=ramp(np.clip(t*.8+.1,0,1),p['bark']))
  return a
def skyline(a,x0,x1,base,H,p,seed,o=1.,lit=.4,cols=None,ruin=0):
  """stepped towers with spires; windows glow"""
  h,w=a.shape[:2];s,c=surf(w,h);r=random.Random(seed);cols=cols or p['side'];x=x0
  while x<x1:
    W=H*r.uniform(.16,.30);T=H*r.uniform(.35,1);st=r.choice((1,2,3));broken=r.random()<ruin
    for i in range(st):
      k=1-.24*i;y0_,y1_=base-T*(i/st)**.8 if i else base,base-T*((i+1)/st)**.8;wx=W*k/2;X_=x+W/2;P_=[(X_-wx,y0_),(X_-wx,y1_),(X_+wx,y1_),(X_+wx,y0_)]
      if broken and i==st-1: P_=[(X_-wx,y0_),(X_-wx,y1_+T*.10),(X_-wx*.5,y1_+T*.02),(X_-wx*.1,y1_+T*.14),(X_+wx*.4,y1_+T*.08),(X_+wx,y1_+T*.22),(X_+wx,y0_)]
      g=cairo.LinearGradient(X_-wx,0,X_+wx,0);g.add_color_stop_rgba(0,*q(cols[1]),o);g.add_color_stop_rgba(.55,*[(u+v)/2 for u,v in zip(q(cols[0]),q(cols[1]))],o);g.add_color_stop_rgba(.56,*q(cols[0]),o);g.add_color_stop_rgba(1,*q(cols[0]),o);[c.line_to(*v) for v in P_];c.close_path();c.set_source(g);c.fill()
      z=H*.020;yy=y1_+z*1.5+(T*.22 if broken and i==st-1 else 0)
      while yy<y0_-z*2:
        u=X_-wx+z
        while u<X_+wx-z*1.4:
          if r.random()<lit: c.set_source_rgba(*q(p['lit']),r.uniform(.45,1)*o);c.rectangle(u,yy,z*.75,z*1.15);c.fill()
          u+=z*1.6
        yy+=z*2.2
    if not broken and st>1 and r.random()<.6: c.set_source_rgba(*q(cols[0]),o);c.move_to(x+W/2-H*.012,base-T);c.line_to(x+W/2,base-T-H*.18);c.line_to(x+W/2+H*.012,base-T);c.close_path();c.fill()
    x+=W*r.uniform(.8,1.1)
  return over(a,arr(s))
def stars(a,n,seed,y1,cols=('#ffffff','#a0d0ff','#ffd8a0')):
  h,w=a.shape[:2];r=random.Random(seed);s,c=surf(w,h)
  for _ in range(n):
    x,y,z=r.uniform(0,w),r.uniform(0,y1),r.random()**4*4+.8;c.set_source_rgba(*q(r.choice(cols)),r.uniform(.4,1));c.arc(x,y,z,0,7);c.fill()
    if z>2.6:
      for dx,dy in((1,0),(0,1)): c.move_to(x-dx*z*5,y-dy*z*5);c.line_to(x+dx*z*5,y+dy*z*5);c.set_line_width(1.1);c.stroke()
  return over(a,arr(s))
def burst(h,w,cx,cy,n,cols,ink,turn=0,lw=0):
  s,c=surf(w,h);L=math.hypot(w,h)*1.2;k=len(cols)
  for i in range(n):
    a0,a1=turn+6.2832*i/n,turn+6.2832*(i+1)/n;g=cairo.RadialGradient(cx,cy,0,cx,cy,L*.5);col=q(cols[i%k]);g.add_color_stop_rgba(0,*[min(1,v*1.3+.15) for v in col],1);g.add_color_stop_rgba(1,*[v*.45 for v in col],1);c.move_to(cx,cy);c.line_to(cx+L*math.cos(a0),cy+L*math.sin(a0));c.line_to(cx+L*math.cos(a1+.003),cy+L*math.sin(a1+.003));c.close_path();c.set_source(g);c.fill()
  return arr(s)
def rr(c,x,y,w,h,r): c.new_sub_path();[c.arc(*v) for v in((x+w-r,y+r,r,-1.5708,0),(x+w-r,y+h-r,r,0,1.5708),(x+r,y+h-r,r,1.5708,3.1416),(x+r,y+r,r,3.1416,4.7124))];c.close_path()
def flash(a,x,y,r0,r1,n,p,col='yel',turn=0,seed=1,edge_=True,jit=.25):
  """a jagged star"""
  r=random.Random(seed);h,w=a.shape[:2];P_=[];
  for i in range(2*n): t=turn+math.pi*i/n;R_=(r1*(1-jit*r.random()) if i%2==0 else r0);P_.append((x+R_*math.cos(t),y+R_*math.sin(t)))
  if edge_: a=lay(a,np.ones(a.shape[:2]+(3,),'f4')*R(p['ink']),cv2.dilate(mask(h,w,P_),np.ones((9,9))))
  m=mask(h,w,P_);yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-x,yy-y)/r1;return lay(a,ramp(np.clip(1.15-d,0,1),p[col]),m)
def ink_clouds(h,w,p,seed,size,cols='cloud',lw=5):
  """billowing smoke in flat steps with ink edges"""
  yy,xx=np.mgrid[0:h,0:w].astype('f4');n=big(h,w,size,seed);m=big(h,w,size*.45,seed+1);f=1-np.abs(2*cv2.remap(n,np.clip(xx+(m-.5)*size*1.3,0,w-1),np.clip(yy+(n-.5)*size*.9,0,h-1),cv2.INTER_LINEAR)-1);f=cv2.GaussianBlur(f,(0,0),size*.03+1);k=len(p[cols]);t=np.clip(np.clip(f,0,1)**1.9*1.05,0,.999)*k;i=np.floor(t);u=t-i;img=ramp(np.clip((i+u**3*.8)/(k-1),0,1),p[cols]);gx=cv2.Sobel(f,cv2.CV_32F,1,0)/8;gy=cv2.Sobel(f,cv2.CV_32F,0,1)/8;g=np.hypot(gx,gy)*k+1e-4;d=np.minimum(u,1-u)/g;e=np.clip(lw*.5-d+.5,0,1)*np.clip((g-.012)*160,0,1);hs_=np.clip((np.abs(((xx*.5+yy*.86)/7+t*2.2)%1-.5)*2-(.35+u))*4+.5,0,1)*.75*(u<.45)
  return rgba(img*(1-np.maximum(e,hs_*(i<k-1))[...,None])+R(p['ink'])*np.maximum(e,hs_*(i<k-1))[...,None]),f
def water_(h,w,p,seed,size,lw=4):
  yy,xx=np.mgrid[0:h,0:w].astype('f4');n=big(h,w,size,seed);v=np.sin(yy/size*4.2+np.sin(xx/size*3+n*5)*1.2+n*4);t=np.clip(v*.5+.5,0,1);img=ramp(np.clip(np.floor(t*4)/3.6,0,1),p['river']);e=np.clip((np.abs((t*4)%1-.5)-.5+.09)*16,0,1);return rgba(img*(1-e[...,None]*.8)+R(p['ink'])*e[...,None]*.8)
def shape(h,w,f): s,c=surf(w,h);c.set_source_rgba(1,1,1,1);f(c);return arr(s)[...,3]/np.float32(255)
def inked(a,m,cols,p,wide=8,lw=5,img=None,seed=1):
  h,w=a.shape[:2];a=shade(a,m,.45,(6,8),7);a=lay(a,np.ones((h,w,3),'f4')*R(p['ink']),cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*lw+1,2*lw+1))));return solid(a,m,p[cols] if isinstance(cols,str) else cols,wide,seed,0,img=img)
def meander(a,x,y,w_,h_,p,col='gold',vertical=False):
  """a border of stepped waves"""
  h,w=a.shape[:2];s,c=surf(w,h);c.rectangle(x,y,w_,h_);c.set_source_rgba(*q(p['ink']),1);c.fill();L,T=(h_,w_) if vertical else (w_,h_);n=max(1,int(L/(T*1.25)));z=L/n;c.set_source_rgba(*q(p[col][1]),1);c.set_line_width(T*.13);c.set_line_join(cairo.LINE_JOIN_MITER)
  for i in range(n):
    P_=[(0,.86),(.08,.86),(.08,.14),(.86,.14),(.86,.70),(.34,.70),(.34,.42),(.60,.42)]
    for j,(u,v) in enumerate(P_): X_,Y_=(x+v*T,y+(i+u)*z) if vertical else (x+(i+u)*z,y+v*T);(c.move_to if j==0 else c.line_to)(X_,Y_)
    c.stroke();u0,u1=(i+.0)*z,(i+1)*z
    if vertical: c.move_to(x+.86*T,y+u0);c.line_to(x+.86*T,y+u1)
    else: c.move_to(x+u0,y+.86*T);c.line_to(x+u1,y+.86*T)
    c.stroke()
  return over(a,arr(s))
def deco_tower(a,x,base,W,H,p,seed=1,lamps=()):
  """the tallest house in town, stepped like an organ"""
  h,w=a.shape[:2];lev=[(1.,0,.40),(.80,.40,.62),(.60,.62,.78),(.40,.78,.89),(.20,.89,.965)]
  for i,(k,z0,z1) in enumerate(lev):
    x0,x1,y0,y1=x-W*k/2,x+W*k/2,base-H*z1,base-H*z0+4;m=mask(h,w,[(x0,y1),(x0,y0),(x1,y0),(x1,y1)]);a=inked(a,m,'blue',p,max(4,W*.02),4,seed=seed+i);s,c=surf(w,h);n=max(3,int(9*k))
    for j in range(n):
      u=x0+(j+.5)*(x1-x0)/n;ww=(x1-x0)/n;c.set_source_rgba(*q(p['ink']),.55);c.rectangle(u-ww*.30,y0+ww*.5,ww*.60,y1-y0-ww*.5);c.fill();r=random.Random(seed*31+i*7+j);yy=y0+ww*.8
      while yy<y1-ww*.8:
        if r.random()<.55: c.set_source_rgba(*q(p['lit']),r.uniform(.6,1));c.rectangle(u-ww*.20,yy,ww*.40,ww*.55);c.fill()
        yy+=ww*.95
      c.set_source_rgba(*q(p['gold'][1]),1);c.move_to(u-ww*.42,y0+ww*.35);c.line_to(u,y0-ww*.35);c.line_to(u+ww*.42,y0+ww*.35);c.close_path();c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(2);c.stroke()
    a=over(a,arr(s))
  m=mask(h,w,[(x-W*.055,base-H*.96),(x,base-H*1.12),(x+W*.055,base-H*.96)]);return inked(a,m,'gold',p,5,4)
def sunray(a,x,y,r0,r1,n,p,cols,turn=0):
  h,w=a.shape[:2];b=burst(h,w,x,y,n,[p['orange'][1],p['hot'],p['pink'],p['hot']],p['ink'],turn);yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-x,yy-y);return lay(a,b,np.clip((r1-d)/(r1-r0+1),0,1)*np.clip((d-1)/2,0,1))
def disc(a,x,y,r,p,cols='gold',lw=4,wide=None):
  h,w=a.shape[:2];return inked(a,shape(h,w,lambda c:(c.arc(x,y,r,0,7),c.fill())),cols,p,wide or r*.35,lw)
def frame_(a,pts,p,W=8):
  """a gold line round a field"""
  h,w=a.shape[:2];f=lambda lw:shape(h,w,lambda c:(c.set_line_width(lw),c.set_line_join(cairo.LINE_JOIN_MITER),[c.line_to(*v) for v in pts],c.close_path(),c.stroke()));a=lay(a,np.ones((h,w,3),'f4')*R(p['ink']),f(W+8));return solid(a,f(W),p['gold'],W*.4,3,0)
def paint(k):
  p=C[k];F=lambda n:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png' if os.path.exists(f'{CAST}/{n}-{k}.png') else f'{CAST}/{n}-a.png',-1),cv2.COLOR_BGRA2RGBA)
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,sh=.55: put(a,F(n),x,y,h,rot,flip,None,0,sh,fade)
  J=lambda n,a:cv2.imwrite(f'{OUT}/{n}-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92]);flat=lambda c,h,w:np.ones((h,w,3),'f4')*R(c)
  # ---------------- playfield: town above, sunset in the middle, jungle and temple below
  h,w=1168*Z,514*Z;yy,xx=np.mgrid[0:h,0:w].astype('f4');a=ink_clouds(h,w,p,3,X(120))[0];b=burst(h,w,X(265),Y(640),40,[p['sky'][2],p['sky'][3],p['sky'][1],p['sky'][3]],p['ink'],.03);d=np.hypot(xx-X(265),yy-Y(640));a=lay(a,b,np.clip((X(190)-d)/X(60),0,1)*.95);a=glowing(a,X(265),Y(640),X(90),X(90),p['hot'],.8)
  sk=burst(h,w,X(390),Y(985),30,[p['sky'][0],p['sky'][1]],p['ink'],0);n=big(h,w,X(60),5);m=np.clip((Y(905)-yy)/X(8)+(n-.5)*6,0,1);a=lay(a,sk,m);a=stars(a,160,6,Y(960));a=skyline(a,X(200),X(480),Y(700),X(330),p,11,1.,.5,p['town2']);a=skyline(a,X(290),X(480),Y(640),X(200),p,12,1.,.55,p['town'])
  # cliffs and jungle on the left
  s=clouds(h,w,p['rock'],14,X(26),k=52)[0];m=shape(h,w,lambda c:(c.move_to(X(100),Y(1168)),c.line_to(X(235),Y(1168)),c.line_to(X(196),Y(900)),c.line_to(X(214),Y(790)),c.line_to(X(100),Y(770)),c.close_path(),c.fill()));a=inked(a,m,'rock',p,X(4),6,img=rgba(s))
  # the river falls down the left side
  rv=water_(h,w,p,15,X(26));m=shape(h,w,lambda c:(c.move_to(X(40),Y(1168)),c.line_to(X(104),Y(1168)),c.curve_to(X(96),Y(1000),X(108),Y(900),X(76),Y(760)),c.curve_to(X(70),Y(640),X(112),Y(520),X(98),Y(420)),c.curve_to(X(90),Y(330),X(120),Y(280),X(60),Y(200)),c.line_to(0,Y(200)),c.line_to(0,Y(1168)),c.close_path(),c.fill()));a=inked(a,m,'blue',p,X(3),6,img=rv)
  # the lost tomb behind the plates
  Q=[(108,762),(168,790),(224,668),(178,628),(112,640)];m=mask(h,w,[(X(u),Y(v)) for u,v in Q]);a=inked(a,m,'orange',p,X(3),6);s,c=surf(w,h);c.translate(X(150),Y(706));c.rotate(.49)
  for i in range(-4,5):
    for j in range(-6,7): c.rectangle(i*X(15)+(j%2)*X(7.5)-X(7),j*X(11)-X(5),X(14),X(10));c.set_source_rgba(*q(p['orange'][0]),.55 if (i*3+j)%2 else .2);c.fill_preserve();c.set_source_rgba(*q(p['ink']),.9);c.set_line_width(3);c.stroke()
  b=arr(s);b=(b*cv2.erode(m,np.ones((9,9)))[...,None]).astype('u1');a=over(a,b);a=frame_(a,[(X(u),Y(v)) for u,v in Q],p,X(2.4))
  # the tower with its floors
  a=deco_tower(a,X(265),Y(440),X(112),X(300),p,5);m=shape(h,w,lambda c:(rr(c,X(219),Y(604),X(93),X(156),X(4)),c.fill()));a=inked(a,m,'dark',p,X(2),5)
  # planes on the right, in a slanted field
  Q=[(306,640),(402,520),(402,470),(334,470),(300,500)];
  # the pit
  a=disc(a,X(162),Y(462),X(50),p,'rock',6,X(8));m=shape(h,w,lambda c:(c.arc(X(162),Y(462),X(41),0,7),c.fill()));sw=burst(h,w,X(162),Y(462),18,[p['dark'][0],p['dark'][1]],p['ink']);a=inked(a,m,'dark',p,X(5),5,img=sw)
  # the hall of the temple: violet bricks and the great gate
  wl=wall(h,w,p['brick'],X(26),X(13),31);m=np.clip((yy-Y(402)+np.abs(xx-X(265))*.30)/6,0,1)*np.clip((xx-X(112)-np.clip(yy-Y(300),0,None)*-.12)/6,0,1);a=lay(a,wl,m);a=glowing(a,X(265),Y(300),X(110),X(110),p['orange'][1],.55)
  for s_ in(-1,1):
    f=lambda u,v:(X(265+s_*(265-u)) if s_>0 else X(u),Y(v));Q=[f(196,372),f(240,372),f(236,254),f(186,254)];m=mask(h,w,Q);a=inked(a,m,'orange',p,X(4),6);a=frame_(a,Q,p,X(2))
    for v in(338,296): m=mask(h,w,[f(193,v),f(239,v),f(239,v-6),f(192,v-6)]);a=inked(a,m,'gold',p,X(2),4)
  m=mask(h,w,[(X(180),Y(372)),(X(350),Y(372)),(X(340),Y(388)),(X(190),Y(388))]);a=inked(a,m,'gold',p,X(3),5)
  m=mask(h,w,[(X(241),Y(370)),(X(289),Y(370)),(X(292),Y(252)),(X(238),Y(252))]);a=lay(a,flat(p['ink'],h,w),m);a=sunray(a,X(265),Y(300),X(10),X(60),24,p,'x') if 0 else a;a=P(a,'idol',X(265),Y(306),X(128))
  for u,v in((167,377),(185,400),(214,418),(243,428),(290,428),(320,418),(345,400),(370,375)): a=flash(a,X(u),Y(v),X(15),X(20),14,p,'gold',.1,int(u),True,.02)
  a=flash(a,X(266),Y(402),X(15),X(21),16,p,'red',.1,3,True,.05)
  for u,v in((237,465),(265,465),(293,465),(236,493),(265,495),(296,493),(251,523),(279,523),(251,552),(281,552),(247,585),(284,585)): pass
  # figures
  a=P(a,'titan',X(392),Y(585),X(190),0,False,.15);a=P(a,'plane',X(352),Y(524),X(66),-6);a=P(a,'plane2',X(368),Y(566),X(54),6) if 0 else a;a=P(a,'plane2',X(180),Y(560),X(66),8)
  a=P(a,'serpent',X(58),Y(118),X(170),0,True);a=P(a,'titan',X(420),Y(112),X(190),0,False,.1);a=P(a,'camera',X(398),Y(292),X(70),0) if 0 else a
  for u,v,n_,L,sp,md,i in((-4,640,8,70,1.7,-.2,1),(-4,470,7,60,1.6,0,2),(476,470,8,70,1.7,3.3,3),(476,560,7,60,1.6,3.2,4),(120,330,7,40,2.4,-1.57,5),(410,330,7,40,2.4,-1.57,6),(8,250,8,80,1.5,-.5,7),(470,250,8,80,1.5,-2.6,8),(180,250,6,34,2.4,-1.57,9),(350,250,6,34,2.4,-1.57,10),(112,800,6,40,2.0,.3,11),(214,1100,8,60,2.6,1.9,12),(120,240,5,36,2.0,-1.2,14),(408,236,5,36,2.0,-1.9,15)): a=bush(a,X(u),Y(v),n_,X(L),sp,p,i,md)
  a=meander(a,X(4),Y(16),X(466),X(12),p)
  # plunger lane: a lift shaft
  a[:,X(474):]=canvas(w-X(474),h,p['town'][0]);s,c=surf(w,h)
  for i in range(60):
    y=i*X(20);c.set_source_rgba(*q(p['lit'] if i%3 else p['orange'][1]),.95);[(c.rectangle(X(u),y+X(5),X(5),X(10)),c.fill()) for u in(481,502)];c.set_source_rgba(*q(p['ink']),1);c.set_line_width(3);c.move_to(X(490),0);c.line_to(X(490),h);c.move_to(X(498),0);c.line_to(X(498),h);c.stroke()
  a=over(a,arr(s));a=meander(a,X(474),0,X(6),h,p,'gold',True);a=meander(a,X(508),0,X(6),h,p,'gold',True);J('playfield',finish(a,35,.01))
  # ---------------- back glass
  h,w=1120,2000;yy,xx=np.mgrid[0:h,0:w].astype('f4');b=burst(h,w,1000,620,46,[p['sky'][2],p['sky'][3],p['sky'][1],p['sky'][3]],p['ink'],0);a,_=ink_clouds(h,w,p,41,330);d=np.hypot((xx-1000)/1.5,yy-600);a=lay(a,b,np.clip((560-d)/170,0,1));a=glowing(a,1000,600,520,330,p['hot'],.9)
  a=skyline(a,-40,2040,1020,640,p,43,1.,.5,p['town2']);a=skyline(a,-60,2060,1100,420,p,44,1.,.55,p['town']);a=deco_tower(a,1000,1300,560,640,p,9)
  a=put(a,F('titan'),1000,590,1180,0,False,None,0,.6,.06);a=put(a,F('plane'),330,330,520,-8,False,None,0,.5);a=put(a,F('plane2'),1690,300,470,6,False,None,0,.5);a=put(a,F('plane2'),1420,560,0*1+240,-10,False,None,0,.5);a=put(a,F('plane'),610,640,250,10,True,None,0,.5)
  a=put(a,F('serpent'),250,860,640,0,True,None,0,.6);a=put(a,F('idol'),1720,850,560,0,True,None,0,.6);a=put(a,F('camera'),1440,930,0*1+420,0,False,None,0,.6)
  for u,v,n_,L,sp,md,i in((-20,1150,11,420,1.8,-1.0,1),(2020,1150,11,420,1.8,-2.2,2),(560,1180,9,250,2.6,-1.57,3),(1480,1190,9,240,2.6,-1.57,4),(-20,-10,9,330,1.4,.7,5),(2020,-10,9,330,1.4,2.4,6)): a=bush(a,u,v,n_,L,sp,p,i+70,md)
  a=meander(a,0,1070,w,50,p);J('back',vignette(finish(a,49,.01),.3))
  # ---------------- side, apron, ramps, plastics, cap
  h,w=270,3504;yy,xx=np.mgrid[0:h,0:w].astype('f4');a=ink_clouds(h,w,p,51,190)[0];b=burst(h,w,1750,330,120,[p['sky'][2],p['sky'][3]],p['ink'],0);a=lay(a,b,np.clip(1.2-np.abs(xx-1750)/900,0,1));a=skyline(a,-20,w,265,190,p,53,1.,.5,p['town'])
  for n_,x,z,r_,fl in(('serpent',250,260,0,False),('plane',760,190,-6,True),('titan',1250,290,0,False),('plane2',1750,190,4,False),('spider',2150,230,0,False),('titan',2620,290,0,True),('plane',3000,190,6,False),('idol',3330,230,0,False)): a=put(a,F(n_),x,142,z,r_,fl,None,0,.5)
  for i in range(12): a=bush(a,i*320+120,290,6,110,2.6,p,100+i,-1.57)
  a=meander(a,0,0,w,26,p);a=meander(a,0,h-26,w,26,p);J('side',finish(a,56,.01))
  h,w=336,2844;a=rgba(wall(h,w,p['brick'],150,72,61));a=glowing(a,w/2,h/2,560,200,p['orange'][1],.8);a=put(a,F('plane'),1000,190,250,-6,True,None,0,.5);a=put(a,F('plane2'),1850,190,250,6,False,None,0,.5);a=meander(a,0,0,w,34,p);J('apron',finish(a,63,.01))
  h,w=1260,1200;a=canvas(w,h,p['dark'][1]);T=[clouds(h,300,p['rock'],71,60,k=52)[0],ink_clouds(h,300,p,72,150)[0][...,:3],np.dstack([np.full((h,300),v,'f4') for v in rgb(p['blue'][0])]),planks(300,h,list(p['bark']),12,74,vertical=False)[:h,:300,:3]]
  for i,t in enumerate(T):
    a[:,i*300:i*300+300,:3]=np.clip(t,0,255)
    if i==2:
      s,c=surf(w,h)
      for j in range(26): c.rectangle(600+40,j*50+6,220,18);c.set_source_rgba(*q(p['bark'][1]),1);c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(4);c.stroke()
      for u in(690,810): c.move_to(u,0);c.line_to(u,h);c.set_line_width(22);c.set_source_rgba(*q(p['ink']),1);c.stroke();c.move_to(u,0);c.line_to(u,h);c.set_line_width(12);c.set_source_rgba(*q(p['blue'][2]),1);c.stroke()
      a=over(a,arr(s))
    if i==1:
      for j in range(3): a=put(a,F('plane' if j%2 else 'plane2'),450,220+j*330,190,-10,False,None,0,.4)
    for u in(0,274): a=meander(a,i*300+u,0,26,h,p,'gold',True)
  J('ramps',finish(a,78,.01))
  h,w=1168*Z,514*Z;a=ink_clouds(h,w,p,81,X(70))[0]
  for u,v,n_,L,sp,md,i in((4,1160,9,110,1.5,.8,1),(510,1160,9,110,1.5,2.3,2),(80,430,8,70,2.4,-1.2,3),(140,560,7,60,2.6,2.0,4),(470,430,7,60,2.4,-2.2,5)): a=bush(a,X(u),Y(v),n_,X(L),sp,p,i+80,md)
  a=P(a,'spider',X(112),Y(530),X(76),20);a=P(a,'titan',X(384),Y(800),X(110));a=P(a,'plane',X(60),Y(1124),X(80),-10,True);a=P(a,'plane2',X(456),Y(1124),X(80),10);J('plastics',finish(a,88,.01))
  h=w=480;a=burst(h,w,240,240,24,[p['orange'][1],p['hot'],p['pink'],p['hot']],p['ink']).copy();a=put(a,F('idol'),240,236,360,0,False,None,0,.5);J('cap',a);print(k,flush=True)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
