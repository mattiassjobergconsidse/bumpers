"""Paints the backdrops of Saucer Siege. usage: art1.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from world import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
F_=['#1c0604','#7a1404','#d84808','#ff9a1c','#ffe070','#fffce8']
C={
'a':dict(hull=['#4a5258','#7c868c','#aab4b8','#dce4e6'],hull2=['#363c42','#5e676e','#8c969c','#c0cacf'],sky=['#04142c','#0c3c78','#2a7ac0','#a0d8f0'],space=['#04040c','#0a1030','#1c2c6a','#5a7ad0'],roof=['#3c4a5c','#7488a0','#b0c0cc'],side=['#1c2838','#34465c'],street='#1c1c24',lit='#ffd878',red=('#4a0404','#c8140c','#ff6a3a'),yel=('#7a4a04','#f8c018','#fff4a0'),ray=['#c8140c','#f87818','#ffc828'],beam='#5aff6a',ink='#08080c',chrome=('#2a343c','#a0b0b8','#ffffff'),haz=('#f8c018','#0c0c10'),fire=F_,smoke='#1c1a22',spark='#ffd060',dark=('#08080c','#1c1c26','#4a5062')),
'b':dict(hull=['#0c1424','#1c2c44','#34507a','#6a94c0'],hull2=['#080c18','#142034','#24385a','#4a6e98'],sky=['#02040c','#08102c','#142c5a','#2a6a8a'],space=['#010208','#040818','#0c1c44','#2a5aa0'],roof=['#141c34','#2c4064','#5a80a8'],side=['#060a18','#101c34'],street='#04060e',lit='#ffe08a',red=('#2c0410','#a01028','#ff4a5a'),yel=('#1c5a10','#6ae02a','#e8ffa0'),ray=['#0c4a2c','#1c9a3a','#8aff4a'],beam='#7aff5a',ink='#010206',chrome=('#101c2c','#6a90b0','#e8f8ff'),haz=('#6ae02a','#06080e'),fire=F_,smoke='#0a0e1c',spark='#c8ff7a',dark=('#02040a','#0a1020','#2a3c5a')),
'c':dict(hull=['#5a2c14','#a8602c','#e0a050','#ffe4a8'],hull2=['#401c0c','#803c18','#b87838','#f0c078'],sky=['#3a0408','#8a1408','#e85a0c','#ffd050'],space=['#140204','#4a080c','#a82410','#ff8a2a'],roof=['#4a2420','#9a5a40','#f0b878'],side=['#1c0808','#4a1c14'],street='#1c0604',lit='#fff0a0',red=('#3a0408','#a80c14','#ff5a3a'),yel=('#7a3404','#ffb818','#fff8b0'),ray=['#a80c14','#f0600c','#ffd030'],beam='#c8ff5a',ink='#0c0202',chrome=('#4a2c1c','#e0b080','#fffae0'),haz=('#ffb818','#140404'),fire=F_,smoke='#2a0c0c',spark='#ffe080',dark=('#0c0202','#2c0c0c','#6a3020'))}
Z=3;X=lambda v:int(v*Z);Y=lambda v:int((1168-v)*Z)
q=lambda c:[v/255 for v in rgb(c)]
def burst(h,w,cx,cy,n,cols,ink,turn=0,lw=3):
  """wedges all the way round, each with a shade along it"""
  s,c=surf(w,h);L=math.hypot(w,h)*1.2;k=len(cols)
  for i in range(n):
    a0,a1=turn+6.2832*i/n,turn+6.2832*(i+1)/n;g=cairo.RadialGradient(cx,cy,0,cx,cy,L*.6);col=q(cols[i%k]);g.add_color_stop_rgba(0,*[min(1,v*1.25+.10) for v in col],1);g.add_color_stop_rgba(1,*[v*.55 for v in col],1);c.move_to(cx,cy);c.line_to(cx+L*math.cos(a0),cy+L*math.sin(a0));c.line_to(cx+L*math.cos(a1+.003),cy+L*math.sin(a1+.003));c.close_path();c.set_source(g);c.fill()
    if lw: c.set_source_rgba(*q(ink),1);c.set_line_width(lw);c.move_to(cx,cy);c.line_to(cx+L*math.cos(a0),cy+L*math.sin(a0));c.stroke()
  return arr(s)
def hull(h,w,cx,cy,p,step,n,seed):
  """the skin of the mothership: rings of riveted plates"""
  a=burst(h,w,cx,cy,n,[p['hull'][2],p['hull'][1]],p['ink'],0,0).copy();yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-cx,yy-cy);t=np.arctan2(yy-cy,xx-cx);k=np.floor(d/step);odd=(k%2);u=(t/(6.2832/n)+odd*.5)
  r=np.random.default_rng(seed).random((64,n+2)).astype('f4');idx=(np.floor(u).astype('i4'))%n;tone=r[np.clip(k,0,63).astype('i4'),idx];b=big(h,w,60,seed);sh=np.clip(.32+tone*.35+(b-.5)*.5+.22*np.cos(t*2+1.2),0,1);img=ramp(sh,p['hull'])
  fr=np.abs((d/step)%1-.5)*2;fa=np.abs(u%1-.5)*2;seam=np.maximum(np.clip((fr-1)*step/2/1.6+1.6,0,1),np.clip((fa-1)*(d*6.2832/n)/2/1.6+1.6,0,1));hi=np.maximum(np.clip((fr-1)*step/2/2+3.2,0,1),0)*(1-seam)
  img=img*(1-.75*seam[...,None])+255*.16*hi[...,None];a=rgba(img);s,c=surf(w,h)
  for i in range(1,int(math.hypot(w,h)/step)+1):
    m=int(6.2832*i*step/(step*.36))
    for j in range(m):
      th=6.2832*j/m;x_,y_=cx+(i*step+8)*math.cos(th),cy+(i*step+8)*math.sin(th)
      if -5<x_<w+5 and -5<y_<h+5: c.set_source_rgba(*q(p['ink']),.6);c.arc(x_+1,y_+1.4,3.4,0,7);c.fill();c.set_source_rgba(*q(p['hull'][3]),.9);c.arc(x_,y_,2.3,0,7);c.fill()
  return over(a,arr(s))
def stripe(a,pts,W,p,seed,face='red',edge_='yel'):
  """an enamel band with a yellow edge"""
  h,w=a.shape[:2]
  for w_,k in((W*1.0,'dark'),(W*.88,edge_),(W*.70,face)):
    s,c=surf(w,h);c.set_line_width(w_);c.set_line_cap(cairo.LINE_CAP_BUTT);c.set_line_join(cairo.LINE_JOIN_MITER);c.set_source_rgba(1,1,1,1);[c.line_to(x,y) for x,y in pts];c.stroke();m=arr(s)[...,3]/np.float32(255);a=solid(a,m,p[k],7,seed,.45) if k=='dark' else lay(a,np.ones(a.shape[:2]+(3,),'f4')*R(p[k][1]),m) if k==edge_ else solid(a,m,p[k],9,seed,0)
  return a
def flash(a,x,y,r0,r1,n,p,col='yel',turn=0,seed=1,edge_=True,jit=.25):
  """a jagged star"""
  r=random.Random(seed);h,w=a.shape[:2];P_=[];
  for i in range(2*n): t=turn+math.pi*i/n;R_=(r1*(1-jit*r.random()) if i%2==0 else r0);P_.append((x+R_*math.cos(t),y+R_*math.sin(t)))
  if edge_: a=lay(a,np.ones(a.shape[:2]+(3,),'f4')*R(p['ink']),cv2.dilate(mask(h,w,P_),np.ones((9,9))))
  m=mask(h,w,P_);yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-x,yy-y)/r1;return lay(a,ramp(np.clip(1.15-d,0,1),p[col]),m)
def city(a,x0,y0,x1,y1,vx,vy,p,seed,cell=70,hi=.55,fires=5):
  """streets from straight above: roofs lean away from the middle"""
  h,w=a.shape[:2];s,c=surf(w,h);r=random.Random(seed);c.set_source_rgba(*q(p['street']),1);c.rectangle(x0,y0,x1-x0,y1-y0);c.fill();B=[]
  y=y0-cell
  while y<y1+cell:
    x=x0-cell;H_=cell*r.uniform(.75,1.05)
    while x<x1+cell:
      W_=cell*r.uniform(.6,1.15)
      if r.random()>.06: g=cell*.10;B.append((x+g,y+g,x+W_-g,y+H_-g,hi*r.uniform(.12,1)**1.5+.05))
      x+=W_+(cell*.25 if r.random()<.2 else 0)
    y+=H_
  B.sort(key=lambda b:-math.hypot((b[0]+b[2])/2-vx,(b[1]+b[3])/2-vy));mix=lambda A,B_,t:[u+(v-u)*t for u,v in zip(q(A),q(B_))]
  for bx0,by0,bx1,by1,z in B:
    f=lambda x,y,k:(vx+(x-vx)*(1+k),vy+(y-vy)*(1+k));lev=[(bx0,by0,bx1,by1,0,z)]
    if z>.22: ix,iy=(bx1-bx0)*.2,(by1-by0)*.2;lev=[(bx0,by0,bx1,by1,0,z*.7),(bx0+ix,by0+iy,bx1-ix,by1-iy,z*.7,z)]
    for l0,t0,l1,t1,z0,z1 in lev:
      C_=[(l0,t0),(l1,t0),(l1,t1),(l0,t1)]
      for i in range(4):
        A,B_=C_[i],C_[(i+1)%4];mx,my=(A[0]+B_[0])/2-vx,(A[1]+B_[1])/2-vy;nx,ny=[(0,-1),(1,0),(0,1),(-1,0)][i]
        if mx*nx+my*ny>=0: continue
        q4=[f(*A,z0),f(*B_,z0),f(*B_,z1),f(*A,z1)];[c.line_to(*v) for v in q4];c.close_path();c.set_source_rgba(*mix(p['side'][0],p['side'][1],.2 if i in(1,2) else .95),1);c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(1.4);c.stroke()
        n=max(2,int(math.dist(A,B_)/11));m=max(1,int((z1-z0)*26))
        for u in range(n):
          for v in range(m):
            if r.random()<.42:
              P=lambda uu,vv:f(A[0]+(B_[0]-A[0])*uu,A[1]+(B_[1]-A[1])*uu,z0+(z1-z0)*vv);u0,u1,v0,v1=(u+.25)/n,(u+.75)/n,(v+.25)/m,(v+.75)/m;[c.line_to(*P(*e)) for e in((u0,v0),(u1,v0),(u1,v1),(u0,v1))];c.close_path();c.set_source_rgba(*q(p['lit']),r.uniform(.5,1));c.fill()
      R4=[f(*k,z1) for k in C_];[c.line_to(*v) for v in R4];c.close_path();g=cairo.LinearGradient(*R4[0],*R4[2]);t=r.random()*.35;g.add_color_stop_rgba(0,*mix(p['roof'][1],p['roof'][2],.5+t),1);g.add_color_stop_rgba(1,*mix(p['roof'][0],p['roof'][1],t*1.5),1);c.set_source(g);c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(2);c.stroke()
      if r.random()<.7: ex,ey=(l1-l0)*.18,(t1-t0)*.18;R5=[f(*k,z1) for k in((l0+ex,t0+ey),(l0+ex*2.6,t0+ey),(l0+ex*2.6,t0+ey*2.4),(l0+ex,t0+ey*2.4))];[c.line_to(*v) for v in R5];c.close_path();c.set_source_rgba(*q(p['roof'][0]),1);c.fill_preserve();c.set_line_width(1.2);c.set_source_rgba(*q(p['ink']),1);c.stroke()
  b=arr(s);k=np.zeros((h,w),'u1');k[max(0,y0):y1,max(0,x0):x1]=1;b=b*k[...,None];a=over(a,b)
  for i in range(fires): x,y,z=r.uniform(x0,x1),r.uniform(y0,y1),cell*r.uniform(.7,1.5);a=glowing(a,x,y,z*1.5,z*1.3,p['fire'][2],.75);a=glowing(a,x,y,z*.65,z*.55,p['fire'][4],.95);a=smoke(a,x+z*.8,y-z*1.0,z*1.4,z*1.2,p['smoke'],seed+i,.62)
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
def beam(a,x,y,x1,y1,w0,w1,p,o=.75):
  h,w=a.shape[:2];s,c=surf(w,h);t=math.atan2(y1-y,x1-x);nx,ny=-math.sin(t),math.cos(t)
  for k,al in((1,.45),(.7,.5),(.35,.6)):
    g=cairo.LinearGradient(x,y,x1,y1);g.add_color_stop_rgba(0,*q(p['beam']),o*al*1.3);g.add_color_stop_rgba(1,*q(p['beam']),o*al*.25);c.set_source(g);[c.line_to(*v) for v in((x-nx*w0*k,y-ny*w0*k),(x+nx*w0*k,y+ny*w0*k),(x1+nx*w1*k,y1+ny*w1*k),(x1-nx*w1*k,y1-ny*w1*k))];c.close_path();c.fill()
  b=arr(s);al=b[...,3:]/np.float32(255);return glow_(a,b[...,:3].astype('f4'),1.) if 0 else over(a,b)
def deathray(a,x,y,x1,y1,W,p,seed,col='beam'):
  h,w=a.shape[:2]
  for k,cc,o in((5,p[col],.30),(2.4,p[col],.6),(1,'#f8fff0',1)):
    s,c=surf(w,h);c.set_line_width(W*k);c.set_line_cap(cairo.LINE_CAP_ROUND);c.move_to(x,y);c.line_to(x1,y1);c.set_source_rgba(*q(cc),o);c.stroke();b=arr(s);b=cv2.GaussianBlur(b,(0,0),W*k*.18+.6);a=over(a,b)
  return a
def stars(a,n,seed,y1,cols=('#ffffff','#a0d0ff','#ffd8a0')):
  h,w=a.shape[:2];r=random.Random(seed);s,c=surf(w,h)
  for _ in range(n):
    x,y,z=r.uniform(0,w),r.uniform(0,y1),r.random()**4*4+.8;c.set_source_rgba(*q(r.choice(cols)),r.uniform(.4,1));c.arc(x,y,z,0,7);c.fill()
    if z>2.6:
      for dx,dy in((1,0),(0,1)): c.move_to(x-dx*z*5,y-dy*z*5);c.line_to(x+dx*z*5,y+dy*z*5);c.set_line_width(1.1);c.stroke()
  return over(a,arr(s))
def zigzag(a,x0,x1,y,H,p,n):
  """black and yellow chevrons"""
  h,w=a.shape[:2];s,c=surf(w,h);c.set_source_rgba(*q(p['haz'][1]),1);c.rectangle(min(x0,x1),y,abs(x1-x0),H);c.fill();W=(x1-x0)/n;c.set_source_rgba(*q(p['haz'][0]),1)
  for i in range(n): u=x0+i*W;[c.line_to(*v) for v in((u,y),(u+W*.5,y),(u+W,y+H/2),(u+W*.5,y+H),(u,y+H),(u+W*.5,y+H/2))];c.close_path();c.fill()
  return over(a,arr(s))
def paint(k):
  p=C[k];F=lambda n:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png',-1),cv2.COLOR_BGRA2RGBA)
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,sh=.6: put(a,F(n),x,y,h,rot,flip,None,0,sh,fade)
  J=lambda n,a:cv2.imwrite(f'{OUT}/{n}-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92]);flat=lambda c,h,w:np.ones((h,w,3),'f4')*R(c)
  # ---------------- playfield: the skin of the mothership above, the burning city below
  h,w=1168*Z,514*Z;yy,xx=np.mgrid[0:h,0:w].astype('f4');cx,cy=X(249),Y(905);a=hull(h,w,cx,cy,p,X(46),28,3)
  d=np.hypot(xx-cx,yy-cy);b=burst(h,w,cx,cy,36,[p['ray'][0],p['ink'],p['ray'][1],p['ink']],p['ink'],.087/2,0);a=lay(a,b,np.clip((X(118)-d)/4,0,1));m=np.exp(-((d-X(118))/7)**2);a=lay(a,flat(p['yel'][1],h,w),m*2);a=glowing(a,cx,cy,X(70),X(70),p['yel'][2],.55)
  sp=stars(rgba(clouds(h,w,p['space'],8,X(90))[0]),520,4,h);nk=np.maximum(np.clip((yy*-1+Y(1040))/4,0,1),0);t=np.clip((np.hypot(xx-cx,(yy-cy))-X(208))/3,0,1)*np.clip((Y(900)-yy)/3+0,0,1);a=lay(a,sp,t);rim=np.exp(-((np.hypot(xx-cx,yy-cy)-X(208))/8)**2)*2*np.clip((Y(900)-yy)/3,0,1);a=lay(a,flat(p['yel'][1],h,w),rim)
  # the city in the middle, framed by a red arch
  A0=[(X(66),Y(420)),(X(104),Y(486)),(X(170),Y(512)),(X(232),Y(520)),(X(296),Y(512)),(X(360),Y(486)),(X(400),Y(420)),(X(400),Y(300)),(X(330),Y(258)),(X(134),Y(258)),(X(66),Y(300))];cm=mask(h,w,A0);cc=city(a.copy(),X(40),Y(530),X(424),Y(240),X(232),Y(392),p,11,X(23),.55,7);a=lay(a,cc,cm)
  a=stripe(a,[(X(40),Y(392)),(X(66),Y(430)),(X(104),Y(486)),(X(170),Y(512)),(X(232),Y(520)),(X(296),Y(512)),(X(360),Y(486)),(X(400),Y(430)),(X(430),Y(392))],X(15),p,12)
  # shot lanes: enamel bands under the lamps
  for i,pt in enumerate(([(86,612),(38,812)],[(166,520),(102,752)],[(191,628),(152,798)],[(306,652),(338,782)],[(324,500),(376,746)],[(392,584),(440,776)])): a=stripe(a,[(X(u),Y(v)) for u,v in pt],X(28 if i not in(2,3) else 24),p,20+i)
  a=stripe(a,[(X(249),Y(470)),(X(249),Y(734))],X(92),p,26);
  for i,yv in enumerate((491,536,576,619,662,707)): a=flash(a,X(249),Y(yv),X(24),X(52),14,p,'yel',.11,i,True,.12) if 0 else a
  # flippers: blue sky, a red burst
  sk=burst(h,w,X(232),Y(154),32,[p['sky'][1],p['sky'][2]],p['ink'],.05,0);m=np.clip((X(118)-np.hypot(xx-X(232),(yy-Y(232))*1.0))/3,0,1);a=lay(a,sk,m*np.clip((yy-Y(352))/3,0,1));e=np.exp(-((np.hypot(xx-X(232),yy-Y(232))-X(118))/8)**2)*2;a=lay(a,flat(p['yel'][1],h,w),e*np.clip((yy-Y(352))/3,0,1))
  a=P(a,'saucer',X(232),Y(236),X(150),-6,False,0,.7);a=stripe(a,[(X(116),Y(250)),(X(232),Y(150)),(X(348),Y(250))],X(17),p,31);a=flash(a,X(232),Y(154),X(24),X(56),12,p,'yel',.13,7,True,.2);a=flash(a,X(232),Y(154),X(17),X(38),12,p,'red',.13,8,True,.1)
  # saucers over the city, beams, a car on its way up
  for u,v,z,r_ in((150,470,86,-8),(322,462,96,10),(292,408,70,4)): a=beam(a,X(u),Y(v-8),X(u+(u-232)*.12),Y(v-78),X(z*.10),X(z*.26),p,.8);a=P(a,'saucer',X(u),Y(v),X(z*1.25),r_)
  a=P(a,'sedan',X(316),Y(404),X(56),20) if 0 else P(a,'sedan',X(154),Y(424),X(50),14,True)
  # figures along the edges
  a=P(a,'gunman',X(26),Y(640),X(170),6,True,0);a=P(a,'invader',X(452),Y(622),X(170),-4,True,0);a=P(a,'rocket',X(120),Y(905),X(110),0);a=P(a,'rocket',X(392),Y(886),X(110),0,True)
  a=P(a,'mother',X(56),Y(1090),X(120),8);a=P(a,'saucer',X(196),Y(1050),X(100),-14);a=P(a,'under',X(452),Y(1080),X(120),-10);a=P(a,'saucer',X(330),Y(1040),X(70),12)
  # bottom corners: chrome and warning marks, then outlanes
  for s_ in(0,1):
    x0=X(4) if not s_ else X(474);zx=lambda u:X(u) if not s_ else X(474-u);m=mask(h,w,[(zx(0),Y(262)),(zx(150),Y(126)),(zx(168),Y(0)),(zx(0),Y(0))]);a=solid(a,m,p['dark'],X(5),40+s_,.6)
    for i in range(9): u,v=20+i*15.5,226-i*14.2;t=math.atan2(-14.2,15.5);a=flash(a,zx(u),Y(v),X(2.6),X(8),4,p,'yel',.3,i,False,0) if 0 else a
  for y_ in(212,): 
    a=zigzag(a,X(6),X(112),Y(118),X(12),p,10);a=zigzag(a,X(468),X(362),Y(118),X(12),p,10)
  ln=ramp(np.clip(np.abs(((yy/X(1))%46)/46-.5)*1.4+(big(h,w,X(12),33)-.5)*.3,0,1),p['chrome']);a[:,X(474):,:3]=np.clip(ln[:,X(474):],0,255)*.8;s,c=surf(w,h)
  for i in range(27): v=i*X(46);c.set_source_rgba(*q(p['ink']),1);c.rectangle(X(474),v,X(40),4);c.fill();[c.line_to(*u) for u in((X(482),v+X(30)),(X(494),v+X(14)),(X(506),v+X(30)),(X(506),v+X(38)),(X(494),v+X(22)),(X(482),v+X(38)))];c.close_path();c.set_source_rgba(*q(p['red'][1]),1);c.fill_preserve();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(3);c.stroke()
  a=over(a,arr(s));J('playfield',finish(a,35,.012))
  # ---------------- back glass: the poster
  h,w=1120,2000;a=rgba(clouds(h,w,p['space'],41,420)[0]);a=stars(a,420,42,700);yy,xx=np.mgrid[0:h,0:w].astype('f4');b=burst(h,w,1080,560,44,[p['ray'][0],p['ink'],p['ray'][1],p['ink']],p['ink'],0,0);d=np.hypot((xx-1080)/1.3,yy-560);a=lay(a,b,np.clip((640-d)/420,0,1)**.8*.92);a=glowing(a,1080,620,520,300,p['fire'][3],.85);a=glowing(a,1080,680,260,140,p['fire'][4],.9)
  a=skyline(a,-40,2040,900,420,p,43,.95,.35,[p['side'][0],p['side'][1]],.3);a=burn(a,300,560,1800,1160,p,45,190,1.0,.9,.25);a=skyline(a,-60,2060,1060,330,p,44,1.,.5,[p['ink'],p['side'][0]],.5);a=burn(a,0,860,2000,1240,p,46,150,.9,.8,0)
  a=beam(a,930,590,900,1040,46,170,p,.85);a=put(a,F('mother'),960,560,900,-7,False,None,0,.5);a=put(a,F('sedan'),905,860,300,-24,False,None,0,.3);a=put(a,F('under'),250,470,420,12,False,None,0,.4);a=put(a,F('saucer'),1720,250,330,-14,False,None,0,.4) if 0 else a
  a=deathray(a,1290,720,640,900,9,p,1,'spark') if 0 else a
  a=put(a,F('trooper'),330,850,960,0,False,None,0,.7);a=put(a,F('bust'),1580,690,1350,4,False,None,0,.7);a=put(a,F('gunman'),1160,930,620,0,False,None,0,.6) if 0 else a
  a=sparks(a,260,p,49,0,300,2000,1120,4);J('back',vignette(finish(a,49,.012),.35))
  # ---------------- side, apron, ramps, plastics, cap
  h,w=270,3504;a=stars(rgba(clouds(h,w,p['space'],51,300)[0]),500,52,h);b=burst(h,w,w//2,h+300,90,[p['ray'][0],p['ink'],p['ray'][1],p['ink'],p['ray'][2],p['ink']],p['ink'],0,0);yy,xx=np.mgrid[0:h,0:w].astype('f4');a=lay(a,b,np.clip(1.25-np.abs(xx-w/2)/1250,0,1));a=skyline(a,-20,w,h+10,190,p,53,1,.5,None,.3);a=burn(a,0,120,w,330,p,54,90,.8,.7,0)
  for n_,x,y,z,r_,fl in(('under',500,90,240,8,False),('saucer',1000,80,220,-8,False),('mother',1752,110,330,0,False),('saucer',2500,80,220,8,True),('under',3000,90,240,-8,True),('bust',760,190,420,0,False),('gunman',2760,170,380,0,True),('bust',2120,190,420,0,True),('trooper',1330,190,330,0,False)): a=put(a,F(n_),x,y,z,r_,fl,None,0,.4)
  J('side',finish(a,56,.012))
  h,w=336,2844;a=hull(h,w,w//2,-300,p,120,60,61);a=burst(h,w,w//2,h+260,64,[p['ray'][0],p['ink'],p['ray'][1],p['ink']],p['ink'],0,0) if 1 else a;a=glowing(a,w/2,h*.7,500,170,p['yel'][1],.6);a=put(a,F('saucer'),1010,240,240,-8,False,None,0,.5);a=put(a,F('saucer'),1840,240,240,8,True,None,0,.5);a=zigzag(a,0,960,h-26,26,p,30);a=zigzag(a,w,w-960,h-26,26,p,30);a=zigzag(a,0,960,0,20,p,36);a=zigzag(a,w,w-960,0,20,p,36);J('apron',finish(a,63,.012))
  h,w=1260,900;a=canvas(w,h,p['dark'][1]);T=[clouds(h,300,p['sky'],72,120)[0],hull(h,300,150,-200,p,90,18,73)[...,:3],stars(rgba(clouds(h,300,p['space'],74,120)[0]),140,75,h)[...,:3]]
  for i,t in enumerate(T):
    a[:,i*300:i*300+300,:3]=np.clip(t,0,255)
    for j in range(5):
      y=120+j*250;s,c=surf(w,h);x0=i*300;[c.line_to(*v) for v in((x0+60,y+90),(x0+150,y),(x0+240,y+90),(x0+240,y+140),(x0+150,y+50),(x0+60,y+140))];c.close_path();c.set_source_rgba(1,1,1,1);c.fill();m=arr(s)[...,3]/np.float32(255);a=solid(a,cv2.dilate(m,np.ones((13,13))),p['dark'],8,j,.4);a=solid(a,m,p['red' if i!=1 else 'yel'],12,j,0)
    s,c=surf(w,h)
    for u in(0,286): c.set_source_rgba(*q(p['red'][1]),1);c.rectangle(i*300+u,0,14,h);c.fill();c.set_source_rgba(*q(p['yel'][1]),1);c.rectangle(i*300+(14 if u==0 else 281),0,5,h);c.fill()
    a=over(a,arr(s))
  a=put(a,F('sedan'),150,300,230,20,False,None,0,.6);a=put(a,F('rocket'),750,330,300,-25,False,None,0,.6);J('ramps',finish(a,78,.012))
  h,w=1168*Z,514*Z;a=stars(rgba(clouds(h,w,p['sky'],81,X(90))[0]),500,82,h);b=burst(h,w,X(249),Y(640),52,[p['ray'][0],p['ink'],p['ray'][1],p['ink']],p['ink'],0,0);yy,xx=np.mgrid[0:h,0:w].astype('f4');a=lay(a,b,np.clip((Y(960)-yy)*-1/4,0,1)*np.clip((yy-Y(1000))/4,0,1)) if 0 else lay(a,b,np.clip((yy-Y(800))/X(20),0,1)*.95)
  a=skyline(a,0,X(80),Y(660),X(70),p,83,1,.5) if 0 else a
  a=P(a,'bust',X(34),Y(560),X(230),0,False);a=P(a,'under',X(38),Y(700),X(90));a=P(a,'bust',X(450),Y(560),X(230),0,True);a=P(a,'saucer',X(452),Y(700),X(80));a=P(a,'bust',X(100),Y(332),X(100));a=P(a,'trooper',X(366),Y(334),X(96),0,False)
  a=P(a,'saucer',X(200),Y(900),X(70));a=P(a,'saucer',X(306),Y(890),X(70));a=P(a,'mother',X(60),Y(1128),X(120),14);a=P(a,'under',X(456),Y(1128),X(110),-14);J('plastics',finish(a,88,.012))
  h=w=480;yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-240,yy-240);a=burst(h,w,240,240,16,[p['red'][1],p['yel'][1]],p['ink'],0,4);a=lay(a,hull(h,w,240,240,p,60,20,92),np.clip((90-d)/3,0,1));a=glowing(a,240,240,50,50,p['beam'],.9);a=lay(a,flat(p['ink'],h,w),np.exp(-((d-90)/5)**2)*1.5);a=lay(a,flat(p['chrome'][1],h,w),np.clip((d-206)/3,0,1));J('cap',a);print(k,flush=True)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
