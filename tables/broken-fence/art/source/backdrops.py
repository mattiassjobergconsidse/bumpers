"""Paints the backdrops of Broken Fence. usage: art6.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from world import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
C={
'a':dict(sky=['#2a7ab0','#5ab0d8','#a8dcec','#f0f8f0'],earth=['#4a1c08','#9a4a18','#d88a30','#f4c870'],land=['#2a5a14','#5a9a24','#94cc3a','#d8f080'],sand='#f4dc98',sea=['#0c5a8a','#1a94c0','#4accd8','#c8fff0'],leaf=[('#0c3a14','#2a7a24','#7ac83a'),('#143c1c','#3a8a3a','#a8dc5a'),('#1c4a10','#5aa020','#d0f060')],bark=('#1c1a1c','#5a5254','#a89c94'),ink='#2a1408',steel=('#1c2430','#5a6a7a','#c0ccd4'),post=('#241838','#6a4a8a','#b090c8'),hazard=('#f4c010','#181410'),wood=('#2a1408','#7a4a20','#d09a50'),lava=['#3a0c04','#a02808','#f06010','#ffc040','#fff4b0'],rain='#e8f8ff',fog='#d8f0ec',red=('#4a0404','#c01810','#ff7a4a'),fire=['#2a0804','#7a1c04','#d85008','#ffa020','#ffe080','#fffbe8'],smoke='#4a3a34',spark='#ffd060',gold=('#6a3a08','#f0b428','#fff2a8'),dark=('#0c0a08','#2a241c','#6a5a48'),halo='#c8e8ff',moon='#ffffff'),
'b':dict(sky=['#04101c','#0c2c4a','#1c5a80','#6ab0cc'],earth=['#140c10','#3a2420','#7a4a30','#c08a50'],land=['#04241c','#0c4a34','#1c8a58','#6ae0a0'],sand='#8aa08a',sea=['#021018','#063448','#0c6a80','#5ae0e0'],leaf=[('#021410','#08382c','#1c7a50'),('#04181c','#0c4048','#2a8a8a'),('#041c10','#145030','#4ab060')],bark=('#04080c','#1c2a34','#5a7480'),ink='#02060a',steel=('#080c14','#2c3c4c','#8aa4b4'),post=('#0c0820','#34285a','#7a6ab0'),hazard=('#e8b010','#0a0a0c'),wood=('#0c0a0a','#3a2c20','#8a6c48'),lava=['#1c0604','#8a2008','#f06018','#ffc848','#fff8c0'],rain='#a8d8f0',fog='#3a7a90',red=('#1c0408','#8a1418','#ff5a3a'),fire=['#1c0604','#6a1804','#d85008','#ffa020','#ffe080','#fffbe8'],smoke='#14202c',spark='#ffd060',gold=('#4a2c08','#e0a828','#fff2a8'),dark=('#020406','#0c141c','#34485a'),halo='#8ac8f0',moon='#e8f8ff'),
'c':dict(sky=['#5a1c1c','#b84a24','#f0903a','#ffe0a0'],earth=['#2a0c08','#6a2414','#b85a2a','#f0a860'],land=['#3a3410','#6a6018','#a89a30','#e8dc80'],sand='#ffd8a0',sea=['#3a1420','#7a2c30','#c86a4a','#ffd0a0'],leaf=[('#1c1408','#4a3c10','#9a8a28'),('#241008','#5a3410','#b87a28'),('#2a1c08','#6a5418','#d0b440')],bark=('#140808','#3c2018','#8a5a40'),ink='#1c0804',steel=('#1c1414','#5a4640','#c0a490'),post=('#240c18','#6a2c40','#b87a80'),hazard=('#ffc028','#1c0c08'),wood=('#1c0c06','#5a3018','#b87a44'),lava=['#3a0c04','#a02808','#f06010','#ffc040','#fff4b0'],rain='#ffd8a8',fog='#f0b080',red=('#3a0404','#a81810','#ff6a3a'),fire=['#2a0804','#7a1c04','#d85008','#ffa020','#ffe080','#fffbe8'],smoke='#3a1c18',spark='#ffe080',gold=('#5a2c08','#f0a828','#fff2a8'),dark=('#0c0404','#2c1410','#6a4030'),halo='#ffd090',moon='#fff0c8')}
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
def rain(a,n,p,seed,L,o=.5):
  h,w=a.shape[:2];r=random.Random(seed);s,c=surf(w,h)
  for _ in range(n): x,y,l=r.uniform(0,w),r.uniform(-L,h),L*r.uniform(.4,1);c.set_source_rgba(*q(p['rain']),r.uniform(.15,o));c.set_line_width(r.uniform(.8,2.4));c.move_to(x,y);c.line_to(x-l*.10,y+l);c.stroke()
  return over(a,arr(s))
def electric_fence(a,pts,H,p,seed,broken=()):
  """posts with cables; pts are the feet"""
  h,w=a.shape[:2];s,c=surf(w,h)
  for i in range(len(pts)-1):
    (x0,y0),(x1,y1)=pts[i],pts[i+1]
    for j in range(6):
      t=(j+.7)/6.3
      if i in broken: c.move_to(x0,y0-H*t);c.curve_to(x0+(x1-x0)*.3,y0-H*t,x0+(x1-x0)*.35,y0-H*t*.5,x0+(x1-x0)*.28,y0-H*t*.05);k=1
      else: c.move_to(x0,y0-H*t);c.curve_to(x0+(x1-x0)*.35,(y0*.65+y1*.35)-H*t+H*.02,x0+(x1-x0)*.65,(y0*.35+y1*.65)-H*t+H*.02,x1,y1-H*t)
      pth=c.copy_path();c.set_source_rgba(*q(p['ink']),1);c.set_line_width(H*.022);c.stroke();c.append_path(pth);c.set_source_rgba(*q(p['steel'][2]),1);c.set_line_width(H*.010);c.stroke()
  a=over(a,arr(s))
  for i,(x,y) in enumerate(pts):
    k=(.12 if i in broken else 0);W=H*.055;m=mask(h,w,[(x-W,y),(x-W+k*H,y-H),(x+W+k*H,y-H),(x+W,y)]);a=solid(a,m,p['post'],W*.9,seed+i,.5)
    for t in(.18,.5,.82): m=mask(h,w,[(x-W*1.25+k*H*t,y-H*t),(x-W*1.25+k*H*t,y-H*t-H*.03),(x+W*1.25+k*H*t,y-H*t-H*.03),(x+W*1.25+k*H*t,y-H*t)]);a=solid(a,m,p['steel'],W*.2,seed,.3)
    a=solid(a,mask(h,w,[(x-W*.6+k*H,y-H),(x+W*.6+k*H,y-H),(x+W*.6+k*H,y-H*1.05),(x-W*.6+k*H,y-H*1.05)]),p['red'],W*.3,seed)
  return a
def sign(a,x,y,W,H,p,seed,rot=0):
  """a yellow board with black edges"""
  h,w=a.shape[:2];t=math.radians(rot);f=lambda u,v:(x+u*math.cos(t)-v*math.sin(t),y+u*math.sin(t)+v*math.cos(t));B=lambda k:[f(-W/2+k,-H/2+k),f(W/2-k,-H/2+k),f(W/2-k,H/2-k),f(-W/2+k,H/2-k)];a=solid(a,mask(h,w,B(0)),p['dark'],H*.06,seed,.7);return solid(a,mask(h,w,B(min(W,H)*.06)),p['gold'],H*.05,seed+1,0)
def island(a,cx,cy,rx,ry,p,seed):
  """the map: sea, beach, hills, rivers"""
  h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype('f4');dx,dy=(xx-cx)/rx,(yy-cy)/ry;n=big(h,w,rx*.55,seed)*.65+big(h,w,rx*.2,seed+1)*.35;d=np.hypot(dx,dy)+(n-.5)*.85;t=np.clip(1-d,-1,1)
  se=ramp(np.clip(1+(t-.0)*1.6+(big(h,w,40,seed+2)-.5)*.2,0,1),p['sea']);wv=np.clip(1-np.abs(big(h,w,50,seed+3)-big(h,w,44,seed+4))*16,0,1)**2*.2;se=se*(1-wv[...,None])+R(p['sea'][3])*wv[...,None]
  e=big(h,w,rx*.22,seed+5)*.55+big(h,w,rx*.08,seed+6)*.3+big(h,w,rx*.03,seed+7)*.15;gx,gy=relief(cv2.GaussianBlur(e,(0,0),2),rx*.10);la=ramp(np.clip(.52+(gx*.6+gy*.75)*.62+(e-.5)*.4,0,1),p['land'])
  tr=np.clip((big(h,w,9,seed+8)-.52)*5,0,1)*np.clip((big(h,w,rx*.18,seed+9)-.5)*5,0,1);la=la*(1-tr[...,None]*.5)+R(p['land'][0])*tr[...,None]*.5
  m=np.clip((t-.045)*60,0,1);b=np.clip((t-.0)*70,0,1);full=lay(rgba(se),np.ones((h,w,3),'f4')*R(p['sand'])*np.clip(.84+.2*big(h,w,8,seed)[...,None],0,1),b);full=lay(full,la,m);ln=np.exp(-((t)/.007)**2)*.8;full=lay(full,np.ones((h,w,3),'f4')*R(p['ink']),ln);return full,np.clip((t+.62)*7,0,1)
def volcano(a,x,y,H,p,seed):
  h,w=a.shape[:2];m=mask(h,w,[(x-H*1.1,y),(x-H*.5,y-H*.55),(x-H*.18,y-H),(x+H*.16,y-H*.97),(x+H*.55,y-H*.5),(x+H*1.2,y)],3);n=big(h,w,H*.12,seed);a=solid(a,m,p['earth'][:3],H*.35,seed,.3,img=ramp(np.clip(n*.8+.1,0,1),p['earth'][:3]));s,c=surf(w,h);r=random.Random(seed)
  for i in range(5):
    u=x+H*r.uniform(-.14,.13);v=y-H*.97;c.move_to(u,v)
    for j in range(6): u+=H*r.uniform(-.07,.07)+(u-x)*.25;v+=H*.12;c.line_to(u,v)
    for lw,k in((.07,1),(.045,2),(.02,3)): c.set_line_width(H*lw*r.uniform(.5,1));c.set_source_rgba(*q(p['lava'][k]),1);pp=c.copy_path();c.stroke();c.append_path(pp) if k<3 else None
    c.new_path()
  a=over(a,arr(s));a=smoke(a,x+H*.2,y-H*1.6,H*.7,H*.7,p['smoke'],seed,.75);return glowing(a,x,y-H*1.02,H*.32,H*.2,p['lava'][3],.9)
def paint(k):
  p=C[k];F=lambda n:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png',-1),cv2.COLOR_BGRA2RGBA)
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,sh=.6: put(a,F(n),x,y,h,rot,flip,None,0,sh,fade)
  J=lambda n,a:cv2.imwrite(f'{OUT}/{n}-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  # ---------------- playfield: orange earth and jungle above, the island below
  h,w=1168*Z,514*Z;e,_=clouds(h,w,p['earth'],5,X(46),k=44);a=rgba(e);g,_=clouds(h,w,p['land'],6,X(38),k=40);n=big(h,w,X(80),7);yy,xx=np.mgrid[0:h,0:w].astype('f4');a=lay(a,g,np.clip((n-.50)*7,0,1)*.9)
  s_=clouds(X(330),w,p['sky'],8,X(90))[0];a[:X(300)]=lay(a[:X(300)].copy(),s_[:X(300)],np.clip((X(280)-yy[:X(300)])/X(50),0,1));a=volcano(a,X(330),Y(905),X(140),p,9);a=trunks(a,Y(860),5,p,10,X(16));a=rain(a,260,p,11,X(60),.5)
  rd=ramp(np.clip(big(h,w,X(10),12)*.6+.2,0,1),[p['earth'][0],p['earth'][1],p['earth'][2]])
  for P_,W in(([(96,560),(100,640),(88,740)],50),([(140,700),(146,800),(138,910)],44),([(196,820),(212,900),(212,990)],44),([(276,740),(284,820),(284,880)],54),([(352,700),(376,790),(400,900)],48),([(404,590),(430,640),(448,700)],38),([(400,720),(430,800),(450,900)],36)):
    s,c=surf(w,h);c.set_line_width(X(W));c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_join(cairo.LINE_JOIN_ROUND);c.set_source_rgba(1,1,1,1);[c.line_to(X(u),Y(v)) for u,v in P_];c.stroke();m=cv2.GaussianBlur(arr(s)[...,3].astype('f4')/255,(0,0),X(3));m=np.clip(m*1.7-.35+(big(h,w,X(9),13)-.5)*.5*(m>.03),0,1);a=lay(a,rd,m*.85*np.clip((yy-Y(935))/X(30),0,1))
  isl,m=island(a,X(232),Y(424),X(150),X(178),p,21);yk=np.clip((yy-Y(640))/X(16)+(big(h,w,X(30),22)-.5)*2.2,0,1);a=lay(a,isl,np.maximum(np.clip(m,0,1)*yk,np.clip((yy-Y(470))/X(30),0,1)))
  a=electric_fence(a,[(X(8),Y(560)),(X(44),Y(552))],X(64),p,23);a=electric_fence(a,[(X(62),Y(632)),(X(122),Y(652))],X(48),p,24,(0,))
  a=P(a,'queen2',X(402),Y(330),X(360),0,False,.15);a=P(a,'hunter',X(70),Y(470),X(230),0,True,.0);a=P(a,'horns',X(206),Y(640),X(150),0,False,0);a=P(a,'longneck',X(330),Y(640),X(190),0,True,0);a=P(a,'wings',X(232),Y(730),X(190),-8,False,0)
  a=P(a,'jeep',X(130),Y(250),X(110),0,True,0);a=P(a,'wings',X(330),Y(262),X(120),10,True,0)
  for u,v,n_,L,sp,md,i in((-6,860,9,90,1.6,0,1),(-6,700,7,64,1.6,0,2),(480,640,7,70,1.6,math.pi,3),(480,900,9,96,1.6,math.pi,4),(4,250,9,86,1.7,-.7,5),(470,232,9,96,1.9,-2.2,6),(400,214,9,80,2.4,-1.7,16),(232,40,14,130,2.8,-math.pi/2,7),(60,120,9,90,1.6,-1.0,8),(410,120,9,90,1.6,-2.1,9),(252,790,6,30,2.4,-1.57,10),(330,760,6,30,2.4,-1.57,11),(180,760,5,26,2.4,-1.57,12)): a=bush(a,X(u),Y(v),n_,X(L),sp,p,i,md)
  ln=wall(h,X(40),p['wood'],X(40),X(16),33);a[:,X(474):X(514),:3]=np.clip(ln,0,255);s,c=surf(w,h)
  for i in range(60): v=i*X(22)-X(20);c.move_to(X(474),v);c.line_to(X(480),v-X(6));c.line_to(X(480),v+X(5));c.line_to(X(474),v+X(11));c.close_path();c.move_to(X(508),v);c.line_to(X(514),v-X(6));c.line_to(X(514),v+X(5));c.line_to(X(508),v+X(11));c.close_path();c.set_source_rgba(*q(p['hazard'][i%2]),1);c.fill()
  a=over(a,arr(s))
  for i in range(7): a=bush(a,X(494),Y(120+i*150),5,X(30),5.5,p,60+i,-1.57,(0,1))
  J('playfield',finish(a,35,.02))
  # ---------------- back glass
  h,w=1120,2000;a=rgba(clouds(h,w,p['sky'],41,360)[0]);a=glowing(a,1150,420,700,420,p['sky'][3],.6);a=volcano(a,1460,760,430,p,42);g=clouds(h,w,p['land'],43,150,k=40)[0];yy=np.mgrid[0:h,0:w][0];n=big(h,w,260,44);a=lay(a,g,np.clip((yy-740-(n-.5)*160)/26,0,1));a=trunks(a,900,7,p,45,95);a=fog(a,760,70,p['fog'],46,.55)
  a=put(a,F('longneck'),1700,600,760,0,True,None,0,.4,0);a=put(a,F('wings'),1180,240,560,-10,False,None,0,.3,0);a=electric_fence(a,[(820,860),(1130,840),(1440,860),(1760,850),(2060,870)],360,p,47,(1,));a=put(a,F('horns'),1690,900,620,0,False,None,0,.6,0);a=put(a,F('jeep'),1260,960,430,0,False,None,0,.6,0);a=glowing(a,1090,1000,170,80,p['spark'],.55)
  a=put(a,F('queen2'),500,600,1500,0,True,None,0,.6,.2);a=put(a,F('hunter'),900,960,640,0,True,None,0,.5,0)
  for u,v,n_,L,sp,md,i in((-20,1130,11,520,1.7,-1.0,1),(2020,1130,11,480,1.7,-2.2,2),(700,1160,9,260,2.6,-1.57,3),(1480,1160,10,280,2.6,-1.57,4),(-20,60,9,420,1.5,.5,5),(2020,40,10,460,1.5,2.6,6),(1100,1170,8,220,2.8,-1.57,7)): a=bush(a,u,v,n_,L,sp,p,i+70,md)
  a=rain(a,420,p,48,190,.5);J('back',vignette(finish(a,49,.02),.35))
  # ---------------- side, apron, ramps, plastics, cap
  h,w=270,3504;a=rgba(clouds(h,w,p['sky'],51,300)[0]);a=trunks(a,260,18,p,52,46);a=fog(a,200,30,p['fog'],53,.6);a=electric_fence(a,[(i*290,262) for i in range(13)],170,p,54,(3,8))
  for n_,x,z,fl in(('hunter',700,300,False),('longneck',1400,330,True),('queen',2100,420,False),('horns',2700,280,True),('wings',300,260,False),('wings',3200,260,True)): a=put(a,F(n_),x,150,z,0,fl,None,0,.4,.2)
  for i in range(16): a=bush(a,i*230+40,290,7,150,2.6,p,100+i,-1.57)
  J('side',finish(rain(a,300,p,55,70,.5),56,.02))
  h,w=336,2844;a=rgba(clouds(h,w,p['earth'],61,170,k=44)[0]);a=put(a,F('queen2'),1700,250,640,0,False,None,0,.6,0) if 0 else a
  for i in range(14): a=bush(a,i*215+30,(0 if i%2 else 350),7,210,2.6,p,120+i,1.57 if i%2 else -1.57)
  a=sign(a,1423,170,860,230,p,62);J('apron',finish(a,63,.02))
  h,w=1260,1200;a=canvas(w,h,p['dark'][1]);T=[planks(300,h,p['wood'],5,71)[:h,:300,:3],clouds(h,300,p['earth'],72,120,k=44)[0],clouds(h,300,p['land'],73,120,k=40)[0],planks(300,h,p['steel'],6,74,vertical=False)[:h,:300,:3]]
  for i,t in enumerate(T):
    a[:,i*300:i*300+300,:3]=np.clip(t,0,255);s,c=surf(w,h)
    for j in range(-1,22):
      for u in(0,276): v=j*62;c.move_to(i*300+u,v+24);c.line_to(i*300+u+24,v);c.line_to(i*300+u+24,v+31);c.line_to(i*300+u,v+55);c.close_path();c.set_source_rgba(*q(p['hazard'][1]),1);c.fill();c.move_to(i*300+u,v+55);c.line_to(i*300+u+24,v+31);c.line_to(i*300+u+24,v+62);c.line_to(i*300+u,v+86);c.close_path();c.set_source_rgba(*q(p['hazard'][0]),1);c.fill()
    a=over(a,arr(s))
  J('ramps',finish(a,78,.02))
  h,w=1168*Z,514*Z;a=rgba(clouds(h,w,p['land'],81,X(40),k=40)[0]);r=random.Random(82)
  for i in range(70): a[:]=a if 0 else a
  s,c=surf(w,h)
  for i in range(260): leaf(c,r.uniform(0,w),r.uniform(0,h),X(r.uniform(44,100)),r.uniform(0,6.28),p['leaf'][r.randrange(3)],p['ink'],r.randrange(3),r)
  a=over(a,arr(s));a=P(a,'queen2',X(30),Y(560),X(150),0,True,0);a=P(a,'hunter',X(104),Y(332),X(74),0,False,0);a=P(a,'hunter',X(362),Y(332),X(74),0,True,0);a=P(a,'horns',X(454),Y(610),X(80),0,False,0);a=P(a,'wings',X(466),Y(1100),X(110));a=P(a,'wings',X(46),Y(1090),X(110),0,True);J('plastics',finish(a,88,.02))
  h=w=480;yy,xx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(xx-240,yy-240);a=rgba(ramp(np.clip(1-d/250+(big(h,w,70,91)-.5)*.6,0,1),p['lava']));a=lay(a,ramp(np.clip(big(h,w,40,92),0,1),p['earth'][:3]),np.clip((d-190)/14,0,1));J('cap',a);print(k,flush=True)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
