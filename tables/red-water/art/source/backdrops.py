"""Paints the backdrops of Red Water. usage: art5.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from scene import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
F=lambda n,k:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png',-1),cv2.COLOR_BGRA2RGBA)
C={
'a':dict(sea=[(0,'#2f9aa0'),(.3,'#137080'),(.65,'#0a4658'),(1,'#04202e')],deep='#03161f',light='#c8fff0',sky=[(0,'#3a2a44'),(.35,'#a8483a'),(.7,'#f0903a'),(1,'#ffd890')],cloud='#7a2a30',wood=('#1c100a','#6a4428','#b88452'),wave=[('#0e5a68','#3aa0a0'),('#0a4656','#2a8a90'),('#062c3a','#17606e')],foam='#fff8e4',ink='#03141a',houses=(['#c8bca0','#8a9a98','#b05a40','#5a7a88','#d8c890'],['#3a2a2a','#5a2a24','#2a3a40']),lit='#ffd070',blood='#9a0c0c',rope='#d8c090',ray='#d8fff0'),
'b':dict(sea=[(0,'#d8c89a'),(.5,'#c8b482'),(1,'#a88e5c')],deep='#6a5434',light='#f4ead0',sky=[(0,'#e8dcb8'),(1,'#f6eed4')],cloud='#c8b48a',wood=('#3a281a','#8a6a44','#c8a878'),wave=[('#a8946a','#e8dcb4'),('#8a744c','#d8c698'),('#5a4630','#b8a274')],foam='#fffaf0',ink='#2a1c10',houses=(['#e8dcb8','#d8c698','#c8b48a'],['#a8341c','#6a5434','#8a2a18']),lit='#fffaf0',blood='#a8301c',rope='#6a5434',ray='#fffaf0'),
'c':dict(sea=[(0,'#0c3a6a'),(.35,'#082448'),(.7,'#04122c'),(1,'#010614')],deep='#01040e',light='#3af0d8',sky=[(0,'#020616'),(.6,'#0a1c44'),(1,'#1c4470')],cloud='#0a1430',wood=('#060a1c','#1a2c54','#3a5a8a'),wave=[('#082a50','#1c5a8a'),('#051c3a','#144a74'),('#020e22','#0c3458')],foam='#8afff0',ink='#01030a',houses=(['#1a2c54','#142244','#24386a'],['#0a1430','#0c1a3a']),lit='#ffe27a',blood='#b0144a',rope='#5ab0d0',ray='#7affe8')}
Z=3;X=lambda v:v*Z;Y=lambda v:(1168-v)*Z
def rope(a,pts,w,col,ink,seed=1):
  h,ww=a.shape[:2];s,c=surf(ww,h);c.set_line_join(cairo.LINE_JOIN_ROUND)
  for lw,q in((w+5,ink),(w,col)): c.set_line_width(lw);c.set_source_rgba(*[v/255 for v in rgb(q)],1);c.move_to(*pts[0]);[c.line_to(*p) for p in pts[1:]];c.stroke()
  L=0
  for p,q in zip(pts,pts[1:]):
    d=math.hypot(q[0]-p[0],q[1]-p[1]);t=math.atan2(q[1]-p[1],q[0]-p[0])
    for i in range(int(d/(w*.62))): u=(i+.5)*w*.62/d;x,y=p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u;c.set_source_rgba(*[v/255 for v in rgb(ink)],.7);c.set_line_width(w*.13);c.move_to(x-w*.45*math.cos(t+.9),y-w*.45*math.sin(t+.9));c.line_to(x+w*.45*math.cos(t+.9),y+w*.45*math.sin(t+.9));c.stroke()
  return over(a,arr(s))
def ellipse(cx,cy,rx,ry,n=60,a0=0,a1=6.2832): return [(cx+rx*math.cos(a0+(a1-a0)*i/n),cy+ry*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
def poly(a,pts,img,ink,lw=9):
  """fills a shape with a picture"""
  h,w=a.shape[:2];m=np.zeros((h,w),'u1');cv2.fillPoly(m,[np.int32(pts)],255,cv2.LINE_AA);al=m[...,None]/255.;a[...,:3]=(a[...,:3]*(1-al)+img[...,:3]*al).astype('u1');s,c=surf(w,h);c.set_line_width(lw);c.set_source_rgba(*[v/255 for v in rgb(ink)],1);c.move_to(*pts[0]);[c.line_to(*p) for p in pts[1:]];c.close_path();c.stroke();return over(a,arr(s))
def playfield(k):
  p=C[k];W,H=514*Z,1168*Z;a=canvas(W,H,p['deep']);a=water(a,0,H,[(q[0]*.9,q[1]) for q in p['sea']]+[(1,p['deep'])],p['light'],3,X(34),.42 if k!='b' else .3);a=rays(a,X(300),Y(1330),X(1250),p['ray'],4,11,1.5,.3)
  if k=='b': a=tint(a,big(H,W,X(20),8)*.5,p['sea'][-1][1],.6)
  a=smoke(a,X(232),Y(250),X(170),X(150),p['blood'],6,.62);a=smoke(a,X(185),Y(790),X(80),X(70),p['blood'],3,.55)
  # the rip current where the fin travels
  for i,q in enumerate((1.0,.72,.46)): a=poly(a,ellipse(X(320),Y(728),X(96*q),X(50*q),60),tint(a.copy(),np.ones((H,W),'f4'),(p['deep'],p['sea'][2 if k!='b' else 1][1],p['light'])[i],(.75,.5,.18)[i]),p['foam'] if i!=1 else p['ink'],4)
  a=bubbles(a,X(20),Y(700),X(460),Y(140),120,p['foam'],X(3.2),5)
  w=planks(W,H,p['wood'],15,4,p['ink'])
  # a jetty across the middle, where the gear lies
  j=[(X(150),Y(376)),(X(314),Y(376)),(X(318),Y(288)),(X(146),Y(288))];a=poly(a,[(x+14,y+18) for x,y in j],canvas(W,H,p['deep']),p['ink'],2);a=poly(a,j,planks(W,H,p['wood'],24,9,p['ink'],False),p['ink'])
  # the boat's deck, top left
  a=poly(a,[(0,0),(X(238),0),(X(238),Y(1010)),(X(196),Y(944)),(X(130),Y(916)),(X(62),Y(912)),(0,Y(940))],w,p['ink'],14);a=rope(a,[(0,Y(938)),(X(62),Y(910)),(X(130),Y(914)),(X(197),Y(943)),(X(240),Y(1010)),(X(240),0)],X(5),p['rope'],p['ink'])
  P=lambda n,x,y,h,rot=0,fl=False,fd=0,lw=7:put(a,F(n,k),X(x),Y(y),X(h),rot,fl,p['ink'],lw,.6,fd)
  P('side',396,985,88,10,True);P('buoy',440,700,66,8);P('boat',362,632,112,0);P('captain',208,650,176,0,False,.2);P('ring',116,730,34)
  P('eel',150,546,46);P('ray',204,556,40);P('hammer',262,562,50);P('tiger',322,546,42,0,True)
  P('shark',234,150,262,-24,False,0,9);P('barrel',64,250,74,-14);P('cage',404,262,104,8)
  # sonar screen by the three blips
  cx,cy=X(152),Y(592);g=canvas(W,H,'#04200e' if k!='b' else '#3a281a');s,c=surf(W,H);c.set_source_rgba(*[v/255 for v in rgb('#3aff7a' if k=='a' else '#f4ead0' if k=='b' else '#3affd8')],.9);c.set_line_width(4)
  for r in(8,16,24): c.arc(cx,cy,X(r),0,7);c.stroke()
  for t in range(4): c.move_to(cx-X(26)*math.cos(t*.785),cy-X(26)*math.sin(t*.785));c.line_to(cx+X(26)*math.cos(t*.785),cy+X(26)*math.sin(t*.785));c.stroke()
  g=over(g,arr(s));a=poly(a,ellipse(cx,cy,X(26),X(26)),g,p['ink'],16)
  # the wheel of a ship, for the five goals
  s,c=surf(W,H);cx,cy=X(232),Y(430);wd=[v/255 for v in rgb(p['wood'][2])];ik=[v/255 for v in rgb(p['ink'])]
  for lw,q in((X(13)+12,ik),(X(13),wd)):
    c.set_source_rgba(*q,1);c.set_line_width(lw);c.arc(cx,cy,X(46),0,7);c.stroke();c.set_line_width(lw*.55)
    for i in range(10): t=i*math.pi/5+math.pi/2;c.move_to(cx+X(8)*math.cos(t),cy+X(8)*math.sin(t));c.line_to(cx+X(66)*math.cos(t),cy+X(66)*math.sin(t));c.stroke()
  sh=arr(s);b=np.roll(sh.copy(),(16,12),(0,1));b[...,:3]=0;b[...,3]=(b[...,3]*.5).astype('u1');a=over(over(a,b),sh)
  a=glowing(a,X(232),Y(20),X(330),X(70),p['deep'],1.)
  a[:,X(476):]=planks(X(38),H,p['wood'],2,3,p['ink']);a=rope(a,[(X(474),0),(X(474),H)],X(4),p['rope'],p['ink']);return grit(a,2,.08)
def back(k):
  p=C[k];w,h=1700,952;a=canvas(w,h,p['deep']);hz=430;a=sky(a,hz,p['sky'],p['cloud'],3)
  a=moon(a,980,hz-60,74,'#fff0b8' if k=='a' else '#c8402a' if k=='b' else '#d8f0ff',p['sky'][2 if k=='a' else 1][1] if k!='c' else '#3a7ac0');a=town(a,1180,1700,hz-6,64,p['houses'],4,p['ink'],p['lit'])
  s,c=surf(w,h);c.set_source_rgba(*[v/255 for v in rgb(p['wave'][2][0])],1);c.move_to(1120,hz+10);c.curve_to(1240,hz-40,1500,hz-26,1700,hz-44);c.line_to(1700,hz+20);c.close_path();c.fill();a=over(a,arr(s));a=town(a,1290,1700,hz+4,84,p['houses'],9,p['ink'],p['lit'])
  a=swell(a,hz+26,16,230,p['wave'][:1],2,p['foam'],p['ink'],1);P=lambda n,x,y,z,rot=0,fl=False,fd=0,lw=5:put(a,F(n,k),x,y,z,rot,fl,p['ink'],lw,.5,fd)
  P('buoy',700,430,120,-8);P('boat',1010,330,400,3)
  # cut through the water: everything below the surface
  u=canvas(w,h,p['deep']);u=water(u,480,h,p['sea'],p['light'],5,90,.4);u=rays(u,900,470,620,p['ray'],3,13,2.3,.42);u=smoke(u,1180,760,420,170,p['blood'],8,.7);u=bubbles(u,500,520,1650,940,90,p['foam'],9,4)
  y0=[int(500+16*math.sin(x/120)+9*math.sin(x/47+1)) for x in range(w)]
  for x in range(w): a[y0[x]:,x]=u[y0[x]:,x]
  s,c=surf(w,h)
  for lw,q,d in((13,p['ink'],2),(8,p['foam'],0),(3,p['wave'][0][1],9)): c.set_line_width(lw);c.set_source_rgba(*[v/255 for v in rgb(q)],1);c.move_to(0,y0[0]+d);[c.line_to(x,y0[x]+d) for x in range(0,w,4)];c.stroke()
  a=over(a,arr(s));P('cage',1540,690,330,6);P('shark',1130,760,760,-58,False,0,6);P('barrel',760,640,170,-24);P('captain',290,560,840,0,False,.1,6);return grit(vignette(a,.45),3,.08)
def side(k):
  p=C[k];w,h=2336,180;a=canvas(w,h,p['deep']);a=sky(a,110,p['sky'],p['cloud'],5);a=town(a,60,900,92,46,p['houses'],2,p['ink'],p['lit']);a=town(a,1500,2100,92,40,p['houses'],7,p['ink'],p['lit']);P=lambda n,x,y,z,rot=0,fl=False:put(a,F(n,k),x,y,z,rot,fl,p['ink'],3,.5)
  P('boat',1200,70,110);a=swell(a,104,9,150,p['wave'],4,p['foam'],p['ink'],2);P('side',420,146,60);P('hammer',1750,146,64,0);P('tiger',2100,150,44);P('ray',820,150,50);P('eel',1450,150,56);return grit(a,4,.08)
def apron(k):
  p=C[k];w,h=1896,224;a=planks(w,h,p['wood'],5,9,p['ink'],False);a=smoke(a,w/2,h/2,520,110,p['blood'],5,.6);a=rope(a,[(0,12),(w,12)],15,p['rope'],p['ink']);a=rope(a,[(0,h-12),(w,h-12)],15,p['rope'],p['ink']);return grit(a,5,.08)
def ramps(k):
  p=C[k];h=1260;a=canvas(600,h,p['deep']);b=water(canvas(200,h,p['deep']),0,h,[(0,p['sea'][0][1]),(1,p['sea'][1][1])],p['foam'],3,46,.8);a[:,:200]=b
  q=planks(200,h,p['wood'],14,4,p['ink'],False);a[:,200:400]=q;r=planks(200,h,p['wood'],4,8,p['ink']);a[:,400:]=r
  for x0 in(200,400): a[:,x0:x0+200]=rope(rope(a[:,x0:x0+200].copy(),[(12,0),(12,h)],14,p['rope'],p['ink']),[(188,0),(188,h)],14,p['rope'],p['ink'])
  return grit(a,6,.08)
def plastics(k):
  p=C[k];W,H=514*Z,1168*Z;a=canvas(W,H,p['deep']);a=water(a,0,H,p['sea'][:3]+[(1,p['sea'][2][1])],p['light'],7,X(26),.5);P=lambda n,x,y,z,rot=0,fl=False:put(a,F(n,k),X(x),Y(y),X(z),rot,fl,p['ink'],6,.5)
  a=smoke(a,X(120),Y(330),X(100),X(80),p['blood'],2,.7);a=smoke(a,X(340),Y(330),X(100),X(80),p['blood'],4,.7);P('shark',104,322,190,-20);P('shark',352,330,190,20,True);P('hammer',86,560,62);P('barrel',446,548,60,10);P('buoy',330,1092,92);P('ring',486,1000,52);P('ring',486,1090,52);P('side',282,866,36);return grit(a,7,.08)
def cap(k):
  p=C[k];a=canvas(400,400,p['blood']);a=water(a,0,400,p['sea'][:2]+[(1,p['sea'][1][1])],p['foam'],3,60,.5);a=put(a,F('shark',k),200,300,560,0,False,p['ink'],7);return grit(a,8,.08)
if __name__=='__main__':
  for k in sys.argv[3] if len(sys.argv)>3 else 'abc':
    for f in(playfield,back,side,apron,ramps,plastics,cap): cv2.imwrite(f'{OUT}/{f.__name__}-{k}.jpg',cv2.cvtColor(f(k)[...,:3],cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,93])
