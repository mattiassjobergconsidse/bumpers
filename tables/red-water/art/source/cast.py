import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import *;from scene import over,splat
# one figure per line: file, defines
FIG={'shark':('shark',dict(VIEW='.28f,.95f,.1f',SHOT='.66f,0,.12f',GAPE='.95f',KEYL='{-.3f,-.7f,.75f}')),'side':('shark',dict(VIEW='-.75f,.12f,0',SHOT='.55f,0.3f,0')),'hammer':('shark',dict(KIND=1,VIEW='.6f,.45f,0',SHOT='.6f,.3f,0')),'tiger':('shark',dict(KIND=2,VIEW='-1.1f,.12f,0',SHOT='.5f,0.1f,0',GAPE='.35f')),
 'captain':('captain',{}),'boat':('boat',{}),'cage':('gear',{}),'barrel':('gear',dict(WHAT=1)),'buoy':('gear',dict(WHAT=2,SHOT='.62f,0,.35f')),'ring':('gear',dict(WHAT=3)),'ray':('gear',dict(WHAT=4,VIEW='.5f,-.7f,0',SHOT='.55f,.2f,0')),'eel':('gear',dict(WHAT=5,VIEW='-.7f,.1f,0',SHOT='.62f,.2f,0'))}
LOOK={'a':dict(key='#fff4d8',fill='#1a8a94',rim='#5ad0d8',ink='#020a10'),'b':dict(key='#fff6e0',fill='#8a7a5a',rim='#b83a24',ink='#140c08'),'c':dict(key='#b8f0ff',fill='#2a3ac0',rim='#30ffd0',ink='#01030a')}
def ramp(k,a,b,c):
  """the three tones of a colour, as printed in look k"""
  if k=='a': return (a,b,c)
  mix=lambda x,y,t:'#%02x%02x%02x'%tuple(int(255*v) for v in np.clip(hexf(x)*(1-t)+hexf(y)*t,0,1));lum=lambda x:float(hexf(x)@np.float32([.3,.59,.11]))
  if k=='b':
    P=lambda x:mix(mix('#1c120c','#f2e4c4',min(1,lum(x)**.8*1.05)),x,.24);return (P(a),P(b),P(c))
  P=lambda x,t:mix(mix('#030820','#7ae8ff',min(1,lum(x)**1.2)),x,.34)if t<2 else mix(mix('#0a3a5a','#c8fff4',min(1,lum(x))),x,.3);return (P(a,0),P(b,1),P(c,2))
def pal(k,n):
  E=lambda *q:{m:ramp(k,*t) for m,t in q[0].items()}
  S={1:('#04161e','#2c5a6a','#a8ccd0'),6:('#1a3a44','#9ab8b4','#fbfff0'),7:('#02090e','#0c2630','#2a4a56'),2:('#000','#050505','#101010'),3:('#6a6a58','#e8e4d0','#ffffff'),4:('#120205','#4a0a10','#8a2020'),5:('#2a0608','#a83a3a','#f0a090')}
  if n in('ray','eel'): S={1:('#0c1014','#5a5a50','#c8c0a0'),7:('#06080a','#2c2e2a','#7a7868'),2:('#000','#0a0a08','#202018'),3:('#6a6a58','#e8e4d0','#ffffff'),14:('#f8e860','#fff8b0','#ffffff')}
  if n=='captain': S={1:('#3a1814','#b06a48','#ffd8a8'),3:('#6a5a48','#d8ccb0','#fffaf0'),4:('#0a0204','#3a0608','#7a1210'),5:('#4a1a18','#a05a48','#e0a080'),11:('#4a2a04','#d89a18','#ffe070'),12:('#0c1a24','#2c4a5c','#7a9aa8'),13:('#3a3430','#a89c90','#f4ece0'),14:('#2c2a2c','#9a9490','#fffaf0'),15:('#060c14','#1c3044','#5a7a90'),16:('#020408','#0a121a','#4a6478'),17:('#4a3008','#c8942c','#ffe898'),**EYE('#4a90b0','#c0f0ff','#0c2a3a')}
  if n in('boat','cage','barrel','buoy','ring'): S={1:('#1a2a34','#a8b0a4','#fffdf0'),2:('#4a2a04','#ffb040','#fff0b0'),3:('#1c0404','#8a1c18','#e06048'),6:('#1c120c','#7a5638','#d8b080'),7:('#0c1c24','#2c6a78','#8ad0d0'),8:('#2a2418','#a89468','#f0e0b0'),9:('#10181c','#5a6a70','#d8e8e8'),10:('#4a2c04','#e0a01c','#ffe87a'),11:('#0a0a0a','#26282a','#6a6e70'),12:('#3a0806','#c82a1c','#ff8a6a'),13:('#3a2808','#b08a30','#ffe8a0')}
  if n=='cage': S.update({1:('#04080a','#1c2a30','#5a7078'),2:('#0a2a34','#4ab0c0','#d8ffff')})
  p=E(S)
  if k=='b': # the one second colour of the chart: red
    for m in(5,12,3) if n not in('captain','ray','eel') and n not in('shark','side','hammer','tiger') else (5,): p[m]=('#3a0a06','#b0301c','#e88a6a')
    if n in('buoy','barrel','ring'): p[10]=('#4a3a24','#c8b48a','#fbf0d0')
  p.update(LOOK[k],gloss=.7 if k!='b' else .25);return p
def figure(k,n):
  src,d=FIG[n];b=B.get(n)
  if b is None: b=B[n]=render(src,'c5'+n,**d)
  a=half(grade(b,pal(k,n),seed=3,glow=None,hatch=1.25 if k=='b' else 1));ys,xs=np.where(a[...,3]>40);return a[max(0,ys.min()-6):ys.max()+6,max(0,xs.min()-6):xs.max()+6]
B={}
if __name__=='__main__':
  out=sys.argv[1];os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n in FIG: save(figure(k,n),f'{out}/{n}-{k}.png')
