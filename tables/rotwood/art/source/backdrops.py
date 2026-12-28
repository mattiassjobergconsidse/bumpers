"""Paints the backdrops of Rotwood and writes them as JPEG for make-art.py. usage: art10.py <cast folder> <out folder>"""
import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint'))
from scene import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
F=lambda n,k:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png',-1),cv2.COLOR_BGRA2RGBA)
C={
'a':dict(wood=('#120a08','#4a2e1e','#8a5c36'),sky=[(0,'#0a1420'),(.45,'#16323c'),(.8,'#3a5a52'),(1,'#6a4a34')],t1='#1c3a40',t2='#10242a',t3='#070d10',edge='#3a7078',fog='#5a9a90',moon='#e8c890',halo='#a83018',smoke=('#17606a','#6a1030','#a04a14'),blood='#7a0808',ground='#0a1214',line='#050304',leaf=('#8a3a10','#5a2410','#b8641c')),
'b':dict(wood=('#0a0908','#2c2823','#5c5448'),sky=[(0,'#0a0909'),(.5,'#1e1b18'),(1,'#4a443a')],t1='#3a352e',t2='#1c1917',t3='#060505',edge='#8a8072',fog='#c8bda8',moon='#c01414',halo='#5a0a0a',smoke=('#8a1010','#5a0808','#2a2622'),blood='#a80c0c',ground='#080707',line='#efe6d2',leaf=('#4a4338','#8a1010','#2a2622')),
'c':dict(wood=('#0a0818','#2a1a4a','#5a3a7a'),sky=[(0,'#070618'),(.5,'#1a1450'),(1,'#6a1a6a')],t1='#2a2a6a',t2='#14124a',t3='#05040f',edge='#6adca0',fog='#4ad08a',moon='#d8ff9a',halo='#ff2ab0',smoke=('#1a9a6a','#b01a8a','#3a2ac0'),blood='#c8106a',ground='#070614',line='#04040a',leaf=('#8a1a7a','#2a6a5a','#4a2a9a'))}
Z=3
def leaves(a,x0,y0,x1,y1,n,cols,size,seed):
  h,w=a.shape[:2];s,c=surf(w,h);r=random.Random(seed)
  for _ in range(n):
    x,y=r.uniform(x0,x1),r.uniform(y0,y1);z=size*r.uniform(.5,1.2);t=r.random()*6.28;q=rgb(r.choice(cols));c.save();c.translate(x,y);c.rotate(t);c.scale(z,z)
    for col,k in(((0,0,0),1.18),(q,1)):
      pts=[(0,-1),(.16,-.62),(.44,-.66),(.34,-.36),(.62,-.2),(.36,-.02),(.5,.3),(.2,.26),(.1,.62),(0,.6)];pts=pts+[(-u,v) for u,v in pts[::-1]];c.move_to(0,-k)
      for (u0,v0),(u1,v1) in zip(pts,pts[1:]): c.curve_to(u0*k*1.0,v0*k,(u0+u1)/2*k*.8,(v0+v1)/2*k,u1*k,v1*k)
      c.close_path();c.set_source_rgba(col[0]/255,col[1]/255,col[2]/255,1);c.fill()
    c.set_source_rgba(0,0,0,.6);c.set_line_width(.08);c.move_to(0,1.4);c.line_to(0,-.7);c.stroke();c.restore()
  return over(a,arr(s))
def playfield(k):
  p=C[k];W,H=590*Z,1168*Z;X=lambda x:x*Z;Y=lambda y:(1168-y)*Z
  a=planks(W,H,p['wood'],13,4)
  # the woods have come in through the back wall
  top=grad(H,W,[(0,p['ground']),(.02,p['sky'][0][1]),(.18,p['sky'][1][1]),(.33,p['sky'][-1][1]),(1,p['ground'])]);top=moon(top,X(250),Y(1050),X(46),p['moon'],p['halo'])
  top=woods(top,Y(800),[(11,X(330),p['t1'],None,p['fog'],.7),(8,X(420),p['t2'],None,p['fog'],.45),(6,X(400),p['t3'],p['edge'],p['fog'],.2)],5)
  n=cv2.resize(noise(H//6,W//6,60,7),(W,H));y=np.arange(H,dtype='f4')[:,None];m=np.clip(((Y(790)-y)/X(60)+(n-.5)*2.6)*2.2+.5,0,1);a=tint(a,np.clip(1-abs(m-.45)*2.6,0,1),p['line'] if k!='b' else '#050404',.95)
  a[...,:3]=(a[...,:3]*(1-m[...,None])+top[...,:3]*m[...,None]).astype('u1');a=leaves(a,0,Y(1150),W,Y(770),330,p['leaf'],X(8),3);a=leaves(a,0,Y(770),W,Y(690),60,p['leaf'],X(6),8)
  # smoke on the floor, and what was spilled there
  for x,y,rx,ry,c,o in((120,650,110,70,0,.75),(430,690,130,60,1,.6),(300,600,150,60,2,.42),(150,470,90,100,1,.62),(430,440,110,110,0,.8),(280,230,200,110,0,.8),(110,250,90,90,2,.45),(470,240,90,90,1,.6)): a=smoke(a,X(x),Y(y),X(rx),X(ry),p['smoke'][c],int(x*7+y),o)
  a=glowing(a,X(280),Y(205),X(120),X(110),p['halo'],.7);a=vignette(a,.5)
  for x,y,z,d,sd in((330,585,34,0,1),(180,430,30,3,2),(420,560,24,0,3),(96,700,22,4,4),(300,770,26,0,5),(470,400,22,3,6),(200,250,30,4,7)): a=over(a,splat(W,H,X(x),Y(y),X(z),p['blood'],sd,70,d))
  P=lambda n,x,y,h,rot=0,fl=False,fd=0,lw=7:put(a,F(n,k),X(x),Y(y),X(h),rot,fl,p['line'],lw,.7,fd)
  P('maw',418,412,128,8);P('book',166,468,78,14);P('gun',292,556,46,-4);P('hand',78,640,46,-24);P('hand',402,745,30,30,True)
  P('eli',100,172,118,12);P('june',444,170,124,-10);P('hero',268,206,226,0,False,.35)
  a=glowing(a,X(277),Y(70),X(330),X(52),p['ground'],1.);
  for x,w in((506,17),(543.5,18)): # the inside of the two barrels
    x0,x1=int(X(x-w)),int(X(x+w));g=np.abs(np.linspace(-1,1,x1-x0));st=np.float32(rgb('#0a0c10'))[None]+(np.float32(rgb({'a':'#7a868e','b':'#a89c88','c':'#5a6ac0'}[k]))[None])*(np.exp(-((g-.55)/.16)**2)*.8+g**6*.5)[:,None];y0=int(Y(470));a[y0:,x0:x1,:3]=np.clip(st,0,255)[None]*np.linspace(.35,1,H-y0)[:,None,None]
  return grit(a,2)
def back(k):
  p=C[k];w,h=1700,952;a=grad(h,w,p['sky']);a=moon(a,1120,300,190,p['moon'],p['halo'])
  a=woods(a,h*.80,[(16,640,p['t1'],None,p['fog'],.8),(11,820,p['t2'],None,p['fog'],.55)],11);P=lambda n,x,y,z,rot=0,fl=False,fd=0,lw=5:put(a,F(n,k),x,y,z,rot,fl,p['line'],lw,.7,fd)
  P('cabin',1120,610,330);a=woods(a,h*.98,[(5,1050,p['t3'],p['edge'],p['fog'],.35)],21);a=leaves(a,0,h*.86,w,h,260,p['leaf'],15,4);a=smoke(a,850,900,900,120,p['smoke'][0],5,.7)
  for x,y,z,d,s in((560,480,120,4,1),(1500,300,80,5,2),(900,780,70,0,3)): a=over(a,splat(w,h,x,y,z,p['blood'],s,80,d))
  P('maw',1300,800,360,-4);P('june',1530,690,560,-8);P('eli',820,790,420,8);P('hand',1010,880,190,16);P('hero',300,600,840,0,False,.12,6);P('gun',590,800,260,-8,True);return grit(vignette(a,.55),3)
def side(k):
  p=C[k];w,h=2336,180;a=grad(h,w,p['sky']);a=moon(a,1500,70,46,p['moon'],p['halo']);a=woods(a,176,[(46,190,p['t1'],None,p['fog'],.6),(34,230,p['t2'],None,p['fog'],.4),(17,260,p['t3'],p['edge'],None,0)],6)
  s,c=surf(w,h);r=random.Random(5);q=rgb('#fff2b0' if k=='a' else '#ff2a1a' if k=='b' else '#e8ffb0')
  for i in range(26):
    x,y,z=r.uniform(20,w-20),r.uniform(60,160),r.uniform(2,4.4)
    for e in(-1,1): c.save();c.translate(x+e*z*2,y);c.rotate(e*.35);c.scale(z*1.2,z*.7);c.arc(0,0,1,0,7);c.restore();c.set_source_rgba(*[v/255 for v in q],1);c.fill()
  a=over(a,arr(s));P=lambda n,x,y,z,rot=0,fl=False:put(a,F(n,k),x,y,z,rot,fl,p['line'],3,.7);P('cabin',1180,120,90);P('eli',300,110,140,6);P('june',2050,104,160,-6,True);P('hand',760,140,80,10);P('maw',1760,120,120);return grit(a,4)
def apron(k):
  p=C[k];w,h=1896,224;a=planks(w,h,p['wood'],5,9,vertical=False);a=smoke(a,w/2,h,700,120,p['smoke'][0],5,.8);a=vignette(a,.7)
  for x,z,s in((700,60,1),(1240,70,2)): a=over(a,splat(w,h,x,90,z,p['blood'],s,60,3))
  return grit(a,5)
def ramps(k):
  p=C[k];w,h=400,1260;a=canvas(w,h,p['ground']);b=canvas(200,h,'#26282c' if k!='c' else '#1a1640');n=noise(h,200,5,3);b[...,:3]=np.clip(b[...,:3]*(.7+n[...,None]*.7),0,255);s,c=surf(200,h)
  for i in range(14): c.set_source_rgba(*[v/255 for v in rgb({'a':'#c8a040','b':'#d8cdb8','c':'#c0ff4a'}[k])],.85);c.rectangle(95,i*92+10,10,50);c.fill()
  r=random.Random(3)
  for _ in range(26): x,y=r.uniform(20,180),r.uniform(0,h);strand(c,((x,y),(x+20,y+30),(x-20,y+60),(x+r.uniform(-20,20),y+100)),3,(8,8,10),.9)
  b=over(b,arr(s));b=over(b,splat(200,h,100,760,70,p['blood'],4,60,5));b=leaves(b,0,0,40,h,60,p['leaf'],9,1);b=leaves(b,160,0,200,h,60,p['leaf'],9,2);a[:,:200]=b
  f=planks(200,h,p['wood'],4,12);f=leaves(f,0,0,200,h,150,p['leaf'],13,7);f=over(f,splat(200,h,90,420,60,p['blood'],8,60,6));s,c=surf(200,h);[tree(c,(20 if i%2 else 180),i*330+330,300,p['t3'],i+4,lean=.5*(1 if i%2==0 else -1)) for i in range(4)];a[:,200:]=over(f,arr(s));return grit(a,6)
def plastics(k):
  p=C[k];W,H=590*Z,1168*Z;a=planks(W,H,[p['ground'],p['t2'],p['t1']],19,31);a=smoke(a,W/2,H*.7,W,H*.3,p['smoke'][1],4,.7);r=random.Random(4)
  for i in range(16): a=over(a,splat(W,H,r.uniform(0,W),r.uniform(0,H),X_(r.uniform(14,34)),p['blood'],i,40,2))
  a=leaves(a,0,0,W,H*.35,500,p['leaf'],X_(6),4);a=put(a,F('eli',k),X_(158),(1168-274)*Z,X_(84),0,False,p['line'],6);a=put(a,F('june',k),X_(400),(1168-290)*Z,X_(84),0,True,p['line'],6);return grit(a,7)
X_=lambda x:x*Z
def cap(k):
  p=C[k];a=canvas(400,400,p['blood']);a=tint(a,noise(400,400,60,3),p['ground'],.9);a=over(a,splat(400,400,200,200,190,p['line'] if k!='b' else '#050404',3,60));a=put(a,F('eli',k),205,215,360,0,False,p['line'],6);return grit(a,8)
if __name__=='__main__':
  for k in sys.argv[3] if len(sys.argv)>3 else 'abc':
    for f in(playfield,back,side,apron,ramps,plastics,cap): cv2.imwrite(f'{OUT}/{f.__name__}-{k}.jpg',cv2.cvtColor(f(k)[...,:3],cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,93])
