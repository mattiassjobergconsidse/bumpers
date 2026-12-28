"""Sculpts and paints the figures of Saucer Siege. usage: cast1.py <out> [q|x] [names]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from oil import oil
BASE={1:('#4a8a3a','gloss'),3:('#f0e4b8','gloss'),4:'#0c0c10',5:('#c8d0d8','metal'),6:('#a01c28','gloss'),7:('#3a4048','gloss'),8:'#1c1c20',9:('#1c8a4a','gloss'),10:('#c81c14','gloss'),11:('#2c5a2c','gloss'),12:'#b8c48a'}
F={
'invader':(0,dict(SHOT='1.2f,0,-.19f',VIEW='.30f,-.04f,0'),{},'#ffb01c'),
'gunman':(0,dict(SHOT='1.2f,0,-.19f',VIEW='-.35f,-.04f,0',POSE=1),{1:('#4a7a6a','gloss'),11:('#2c4a54','gloss')},'#ff4a1c'),
'bust':(0,dict(SHOT='1.8f,0,.40f',VIEW='.38f,-.04f,0'),{},'#ffb01c'),
'saucer':(1,dict(SHOT='.95f,0,.10f',VIEW='.3f,-.30f,0'),{11:'#3a4a50'},'#7aff5a'),
'under':(1,dict(SHOT='.82f,0,.04f',VIEW='.3f,.42f,0'),{11:'#1c8a3a'},'#9aff6a'),
'mother':(2,dict(SHOT='.80f,0,-.02f',VIEW='.3f,-.16f,0'),{11:'#3a4a50',9:('#148a5a','gloss')},'#c8ff5a'),
'trooper':(3,dict(SHOT='1.05f,0,-.12f',VIEW='-.18f,-.03f,0'),{7:'#7a6a3c',8:'#4a3420',11:'#5a6638',4:'#14140c',9:('#c87a1c','gloss')},'#ffc040'),
'sedan':(4,dict(SHOT='.95f,0,0',VIEW='.95f,.30f,-.45f'),{11:('#e8e0c8','gloss'),9:('#2c5a6a','gloss'),12:'#f0ece0'},'#fff0b0'),
'rocket':(5,dict(SHOT='.95f,0,-.05f',VIEW='.3f,-.10f,.45f'),{11:'#e8e4d8'},'#ffb43a'),
}
T=dict(key='#fff0d0',keys=1.35,cold='#4affa0',colds=.75,warm='#ff7a1c',warms=1.4,amb='#2c4a6a',ambs=.75,sky='#8ac0e8',high='#ffffff',ground='#c84a14',dark='#0a0c14',line='#08080c')
LOOK={'a':T,'b':{**T,**dict(key='#b8ffb0',keys=1.0,cold='#2ad86a',colds=1.2,warm='#ff3a2a',warms=1.5,amb='#1c2a5a',ambs=.7,sky='#4a90c8',ground='#a01c14',dark='#04060c')},'c':{**T,**dict(key='#ffe8a8',keys=1.35,cold='#ff9a3a',colds=.7,warm='#ff3a0c',warms=1.6,amb='#5a2c3a',ambs=.7,sky='#ffc060',ground='#a02008',dark='#180608')}}
if __name__=='__main__':
  OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2 and sys.argv[2]=='q';only=sys.argv[3].split(',') if len(sys.argv)>3 else F
  for n in only:
    w,d,p,g=F[n];b=render('raid','c1'+n,WHAT=w,SIZE=(560 if Q else 1900 if n in('bust','invader') else 1300),**d)
    for k in('a' if Q else 'abc'): a=oil(b,{**BASE,**p},LOOK[k],seed=len(n)+3,glow=g,stroke=.04);save(a if Q else half(a),f'{OUT}/{n}-{k}.png')
    print(n,flush=True)
