"""Paints the backdrops of Ravenmoor. usage: art4.py <cast folder> <out folder> [looks]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from world import *
CAST,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
C={
'a':dict(cold=['#010a0c','#04282e','#0c6a72','#3ac8c4','#c8fff4'],hot=['#0a0402','#3a1206','#a03a0c','#f08a2a','#ffe0a0'],sky=['#02090e','#083038','#18808a','#7ae0d8'],moon='#e8fff8',halo='#28b8b8',fog='#6ad0cc',fog2='#ffa050',tree='#020808',stone=('#04100f','#22383a','#6a8c8a'),wood=('#080604','#2c1c12','#7a5230'),water=['#010c10','#064048','#1a98a0','#c0fff4'],gold=('#3a2408','#c89040','#fff0c0'),dark=('#020606','#0a181a','#2a4a4c'),wax=('#3a2a18','#c8b080','#fff4d8'),spark='#ffc870',wisp='#8affea',ember='#ff8a30',fire=['#080302','#3a1004','#b03a08','#ff8a20','#ffd070','#fff8e0'],grass=('#010606','#0a2422','#2c5a50')),
'b':dict(cold=['#0a0206','#2a0814','#6a1c28','#c85a4a','#ffd0b0'],hot=['#0c0402','#4a1a06','#b8500e','#ffac3a','#fff0c0'],sky=['#0c0408','#3a0e1c','#a03a30','#ffb070'],moon='#fff0d8',halo='#ff9a50',fog='#e88a68',fog2='#ffc060',tree='#080204',stone=('#0e0608','#3a2428','#9a7468'),wood=('#0a0404','#34180e','#8a5a30'),water=['#0c0206','#4a1018','#c0583a','#ffe0b0'],gold=('#4a2406','#d89a38','#fff4c8'),dark=('#080204','#1c0a0e','#4a262a'),wax=('#3a2018','#d0a878','#fff4d8'),spark='#ffd880',wisp='#ffd890',ember='#ffb040',fire=['#080302','#3a1004','#b03a08','#ff8a20','#ffd070','#fff8e0'],grass=('#080204','#2c1012','#6a3a2c')),
'c':dict(cold=['#03040e','#0c1238','#2c3c94','#7a94f0','#e8f0ff'],hot=['#06030c','#22103e','#5a2c8a','#b07ae8','#f4e0ff'],sky=['#03050e','#101a48','#3c50a8','#b8ccff'],moon='#ffffff',halo='#8aa0ff',fog='#a0b0f0',fog2='#c8a0f8',tree='#02030a',stone=('#070a18','#2c3454','#8a96c0'),wood=('#06060e','#1e1c34','#5a5684'),water=['#020412','#101c58','#4a60c8','#f0f4ff'],gold=('#2c2c44','#a8b0d0','#ffffff'),dark=('#030410','#0c1028','#2c3664'),wax=('#2c2c44','#b0b4d0','#ffffff'),spark='#e8e8ff',wisp='#c0d0ff',ember='#c890ff',fire=['#04030a','#180c34','#4a2c9a','#9a7af0','#dcd0ff','#ffffff'],grass=('#03040c','#10163a','#38447a'))}
Z=3;X=lambda v:int(v*Z);Y=lambda v:int((1168-v)*Z)
def paint(k):
  p=C[k];F=lambda n:cv2.cvtColor(cv2.imread(f'{CAST}/{n}-{k}.png',-1),cv2.COLOR_BGRA2RGBA)
  P=lambda a,n,x,y,h,rot=0,flip=False,fade=0,sh=.6: put(a,F(n),x,y,h,rot,flip,None,0,sh,fade)
  J=lambda n,a:cv2.imwrite(f'{OUT}/{n}-{k}.jpg',cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2BGR),[1,92])
  def ghost(a,n,x,y,h,rot=0,flip=False,o=.55,fade=.4): b=put(a.copy(),F(n),x,y,h,rot,flip,None,0,0,fade);a[...,:3]=(a[...,:3]*(1-o)+b[...,:3]*o).astype('u1');return a
  def lake(a,y0,y1,x0=0,x1=None,seed=3):
    h,w=a.shape[:2];x1=x1 or w;H=y1-y0;src=a[max(0,y0-H):y0,x0:x1][::-1];src=cv2.resize(src,(x1-x0,H));yy,xx=np.mgrid[0:H,0:x1-x0].astype('f4');n=cv2.resize(big(max(8,H),max(8,(x1-x0)//9),10,seed),(x1-x0,H));r=cv2.remap(src,xx+(n-.5)*(8+yy*.35),yy+(n-.5)*(4+yy*.06),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    k_=np.clip(1-np.abs(n-.5)*14,0,1)*.35;t=rgba(r[...,:3]*np.linspace(.8,.35,H)[:,None,None]+R(p['water'][1])*.35);t=lay(t,np.ones(t.shape[:2]+(3,),'f4')*R(p['water'][3]),k_*np.linspace(.8,.2,H)[:,None]);a[y0:y1,x0:x1]=t;return a
  # ---------------- playfield
  h,w=1168*Z,514*Z;a=duotone(h,w,p['cold'][:4],p['hot'][:4],5,.62);a[...,:3]=(a[...,:3]*.72).astype('u1')
  t=night(X(420),w,p,6,(X(170),X(150),X(46)));m=np.clip((X(420)-np.arange(X(420))[:,None])/X(120),0,1)*np.ones((1,w));a[:X(420)]=lay(a[:X(420)].copy(),t,m)
  a=glowing(a,X(420),Y(1000),X(170),X(190),p['ember'],.55);a=woods(a,Y(860),[(9,X(300),p['cold'][1],None,p['fog'],.55),(7,X(330),p['tree'],p['cold'][1],p['fog'],.42)],7);a=fog(a,Y(850),X(36),p['fog'],8,.55);a=fog(a,Y(900),X(60),p['fog2'],9,.25)
  # floor of worn stone, fading in below the woods
  st=cobbles(h,w,p['stone'],X(30),10);yy=np.arange(h)[:,None];n=big(h,w,X(90),11);m=np.clip((yy-Y(800))/X(90),0,1)*np.clip((Y(500)-yy)/X(70),0,1)*np.clip(n*1.4-.15,0,1);a=lay(a,st,m*.62)
  path=wall(h,w,p['stone'],X(22),X(11),12)
  for q in([(90,600),(136,626),(108,760),(66,760)],[(206,740),(254,740),(250,900),(206,900)],[(306,790),(356,790),(368,960),(318,960)],[(258,760),(300,760),(300,930),(258,930)]): a=lay(a,path,mask(h,w,[(X(u),Y(v)) for u,v in q],X(3))*.5)
  a=wisp(a,[(X(20),Y(420)),(X(60),Y(560)),(X(130),Y(660)),(X(210),Y(690)),(X(300),Y(660)),(X(400),Y(700)),(X(470),Y(820))],X(34),p['wisp'],13,.55);a=wisp(a,[(X(470),Y(400)),(X(420),Y(500)),(X(360),Y(560)),(X(340),Y(660)),(X(400),Y(760)),(X(430),Y(900))],X(30),p['ember'],14,.6)
  a=P(a,'warden',X(140),Y(628),X(300),0,False,.6);a=P(a,'raven',X(392),Y(646),X(330),0,True,0);a=ghost(a,'wraith',X(410),Y(430),X(230),0,True,.6)
  # the astrolabe under the goal lamps
  cx,cy=X(232),Y(562);dy,dx=np.mgrid[0:h,0:w].astype('f4');d=np.hypot(dx-cx,dy-cy);disc=np.clip((X(84)-d)/3,0,1);a=lay(a,ramp(np.clip(1-d/X(96),0,1),[p['dark'][0],p['cold'][1],p['cold'][2]]),disc*.86);a=glow_(a,np.ones((h,w,3),'f4')*R(p['wisp']),np.exp(-((d-X(84))/X(7))**2)*.35)
  # the school by the lake, in an arch above the flippers
  g=X(330);x0,x1=X(66),X(398);W=x1-x0;H=X(300);s=night(H,W,p,21,(int(W*.68),int(H*.24),X(26)));s=glowing(s,W*.5,H*.62,W*.45,H*.35,p['wisp'],.5);s=glowing(s,W*.95,H*.7,W*.4,H*.5,p['ember'],.5);s=put(s,F('school'),W*.48,H*.42,H*1.12,0,False,None,0,.3,0);s=fog(s,H*.60,H*.05,p['fog'],22,.6);s=lake(s,int(H*.63),H,seed=23);s=fog(s,H*.66,H*.06,p['fog'],24,.5)
  arch=[(X(66),Y(120)),(X(78),Y(380))]+[(X(232)+X(158)*math.cos(math.pi*(1-i/30)),Y(384)-X(70)*math.sin(math.pi*i/30)) for i in range(31)]+[(X(386),Y(380)),(X(398),Y(120))];m=mask(h,w,arch,X(6));full=a.copy();y0=Y(462);full[y0:y0+H,x0:x1]=s;fade=np.clip((Y(162)-np.arange(h)[:,None])/X(24),0,1);a=lay(a,full,np.clip(m*1.3-.2,0,1)*fade)
  a=P(a,'scholar2',X(188),Y(206),X(150),0,False,0);a=P(a,'scholar',X(236),Y(212),X(186),0,False,0);a=P(a,'scholar2',X(290),Y(204),X(144),0,True,0);a=fog(a,Y(140),X(26),p['fog'],25,.5)
  for u,v,z,i in((24,226,30,1),(44,214,22,2),(64,204,26,3),(12,212,20,4),(440,226,30,5),(420,214,22,6),(400,204,26,7),(456,212,20,8),(96,178,18,9),(368,178,18,10)): a=candle(a,X(u),Y(v),X(z),p,i)
  a=P(a,'book',X(420),Y(296),X(96),12,False,0);a=P(a,'cauldron',X(36),Y(440),X(78),0,False,0) if 0 else a
  lane=wall(h,X(40),p['stone'],X(20),X(10),33);a[:,X(474):X(514),:3]=np.clip(lane*.8,0,255)
  for i in range(9): a=candle(a,X(494),Y(90+i*108),X(26),p,40+i)
  a=sparks(a,170,p,34,0,Y(1150),X(474),Y(160),2.2);J('playfield',finish(bloom(a,.35,150,X(8)),35,.02))
  # ---------------- back glass
  h,w=1120,2000;a=night(h,w,p,41,(1130,300,150));a=glowing(a,1900,700,700,600,p['ember'],.75);a=glowing(a,120,500,600,600,p['cold'][2],.4);a=woods(a,840,[(12,520,p['cold'][1],None,p['fog'],.6)],42);a=put(a,F('school'),1010,520,1260,0,False,None,0,.3,0);a=fog(a,820,60,p['fog'],43,.65);a=lake(a,850,1120,seed=44);a=fog(a,860,50,p['fog'],45,.6);a=fog(a,760,90,p['fog2'],46,.25)
  a=wisp(a,[(0,980),(260,820),(520,900),(800,1010),(1100,960),(1400,1040),(2000,900)],120,p['wisp'],47,.6,22);a=wisp(a,[(2000,300),(1800,480),(1700,760),(1400,900),(1200,1050)],110,p['ember'],48,.7,20)
  a=put(a,F('warden'),330,650,1500,0,False,None,0,.4,.35);a=put(a,F('raven'),1680,480,1250,0,True,None,0,.4,0);b=a.copy();b=put(b,F('wraith'),1440,820,620,0,True,None,0,0,.4);a[...,:3]=(a[...,:3]*.45+b[...,:3]*.55).astype('u1')
  a=put(a,F('scholar2'),860,900,500,0,False,None,0,.5,0);a=put(a,F('scholar'),1010,880,600,0,False,None,0,.5,0);a=put(a,F('scholar2'),1170,905,480,0,True,None,0,.5,0);a=fog(a,1090,60,p['fog'],49,.6);a=sparks(a,200,p,50,0,100,w,1100,4);J('back',vignette(finish(bloom(a,.4,150,34),51,.02),.55))
  # ---------------- side, apron, ramps, plastics, cap
  h,w=270,3504;a=duotone(h,w,p['cold'][:4],p['hot'][:4],52,.5);a=woods(a,h+10,[(40,230,p['cold'][1],None,p['fog'],.5),(30,260,p['tree'],None,None,0)],53);a=put(a,F('school'),w*.5,120,330,0,False,None,0,.3,0);a=fog(a,h-20,40,p['fog'],54,.7);a=wisp(a,[(i*400,150+60*math.sin(i*1.7)) for i in range(10)],60,p['wisp'],55,.6)
  for i in range(4): a=put(a,F('raven'),350+i*930,90,260,0,i%2==0,None,0,.3,0)
  J('side',finish(bloom(a,.4,150,16),56,.02))
  h,w=336,2844;a=duotone(h,w,p['cold'][:3]+[p['cold'][2]],p['hot'][:3]+[p['hot'][2]],61,.5);a[...,:3]=(a[...,:3]*.55).astype('u1');a=put(a,F('raven'),1423,180,470,0,False,None,0,.3,0);a=wisp(a,[(0,300),(500,240),(900,310),(1400,260),(1900,310),(2400,230),(2844,300)],70,p['wisp'],62,.55);J('apron',finish(bloom(a,.35,150,20),63,.02))
  h,w=1260,900;a=canvas(w,h,p['dark'][1])
  for i,(img) in enumerate((wall(h,300,p['stone'],74,38,71),planks(300,h,p['wood'],4,72)[:h,:300,:3],planks(300,h,p['wood'],9,73,vertical=False)[:h,:300,:3])):
    a[:,i*300:i*300+300,:3]=np.clip(img[:h,:300],0,255)
    for u in(9,291): a=solid(a,mask(h,w,[(i*300+u-9,0),(i*300+u+9,0),(i*300+u+9,h),(i*300+u-9,h)]),p['gold'],7,74+i,.5)
  J('ramps',finish(a,78,.02))
  h,w=1168*Z,514*Z;a=duotone(h,w,p['cold'][:4],p['hot'][:4],81,.5);a[...,:3]=(a[...,:3]*.7).astype('u1');a=lay(a,wall(h,w,p['stone'],X(24),X(12),82),np.ones((h,w),'f4')*.55);a=wisp(a,[(X(10),Y(480)),(X(40),Y(600)),(X(20),Y(740)),(X(30),Y(930))],X(22),p['wisp'],83,.7);a=wisp(a,[(X(450),Y(660)),(X(440),Y(760)),(X(470),Y(900))],X(22),p['ember'],84,.7)
  a=put(a,F('raven'),X(470),Y(1104),X(150),0,False,None,0,.4,0)
  for u,v,z,i in((14,480,30,1),(30,476,22,2),(16,640,24,3),(140,880,30,4),(156,874,22,5),(186,870,26,6),(438,700,28,7),(456,684,22,8),(398,560,22,9)): a=candle(a,X(u),Y(v),X(z),p,i)
  a=put(a,F('school'),X(360) if 0 else X(140),Y(950),X(120),0,False,None,0,.3,0);a=put(a,F('book'),X(100),Y(330),X(56),0,False,None,0,.4,0);a=put(a,F('book'),X(366),Y(330),X(56),0,True,None,0,.4,0);J('plastics',finish(bloom(a,.3,150,X(6)),88,.02))
  h=w=480;a=rgba(ramp(np.clip(1-np.hypot(*(np.mgrid[0:h,0:w]-240))/250,0,1),p['cold'][:4]));a=wisp(a,[(240+150*math.cos(i*.7),240+150*math.sin(i*.7)) for i in range(11)],50,p['wisp'],91,.8);a=put(a,F('raven'),240,250,420,0,False,None,0,.4,0);J('cap',bloom(a,.4));print(k,flush=True)
if __name__=='__main__':
  for k in(sys.argv[3] if len(sys.argv)>3 else 'abc'): paint(k)
