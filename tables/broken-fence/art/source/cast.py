"""Sculpts and paints the figures of Broken Fence. usage: cast6.py <out> [q|x] [names]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from oil import oil
BASE={1:'#9a7a50',3:('#f0e4c0','gloss'),4:'#14100c',5:('#a8b0b0','metal'),6:('#b84a4a','gloss'),7:'#e0c898',8:'#4a3a2a',9:('#5a8a9a','gloss'),10:'#e8e4d4',11:('#f0b81c','gloss'),12:'#5a3c22'}
F={
'queen':(0,dict(SHOT='.60f,-.02f,-.30f',VIEW='.85f,-.02f,0'),{1:'#a07848',12:'#5a3a20'},'#ffb41c'),
'queen2':(0,dict(SHOT='.90f,0,-.05f',VIEW='.42f,-.06f,0',GAPE='.62f'),{1:'#a07848',12:'#5a3a20'},'#ffb41c'),
'hunter':(1,dict(SHOT='.66f,-.18f,-.10f',VIEW='1.05f,-.05f,0'),{1:'#7a8a7a',7:'#d8dcc0',12:'#2c4a5a'},'#c8f03a'),
'horns':(2,dict(SHOT='.62f,-.10f,-.12f',VIEW='.72f,-.10f,0'),{1:'#7a8a5a',7:'#c8c898',12:'#8a4a2c'},'#ffc83a'),
'longneck':(3,dict(SHOT='.55f,-.10f,.18f',VIEW='1.25f,-.04f,0'),{1:'#6a8a6a',7:'#d0d4a8',12:'#3a5a4a'},'#2a1a0a'),
'wings':(4,dict(SHOT='.55f,0,.06f',VIEW='.35f,.55f,0'),{1:'#a8603a',7:'#e8c090',12:'#6a2c1c'},'#ffd03a'),
'jeep':(5,dict(SHOT='.80f,0,.02f',VIEW='.75f,-.18f,0'),{8:'#1c1c1e'},'#fff0b0'),
'tower':(6,dict(SHOT='.55f,0,.15f',VIEW='.6f,-.08f,0'),{8:'#6a5238',11:('#c8381c','gloss')},'#fff0b0'),
}
T=dict(key='#fff4d8',keys=1.35,cold='#6ac0f0',colds=.85,warm='#ffd88a',warms=.7,amb='#5a7a5a',ambs=.62,sky='#a8d8f0',high='#ffffff',ground='#a87a3a',dark='#1c1a14',line='#2a1408')
LOOK={'a':T,'b':{**T,**dict(key='#c8dcff',keys=.95,cold='#3a8ad8',colds=1.1,warm='#ff9a3a',warms=1.3,amb='#2a4058',ambs=.6,sky='#6a9ad0',ground='#8a5a2a',dark='#080c14',line='#060a12')},'c':{**T,**dict(key='#ffe8c0',keys=1.25,cold='#e8a868',colds=.7,warm='#ff5a2a',warms=1.2,amb='#7a4a3a',ambs=.62,sky='#f0b080',ground='#8a3a1c',dark='#1c0c08',line='#30100a')}}
if __name__=='__main__':
  OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2 and sys.argv[2]=='q';only=sys.argv[3].split(',') if len(sys.argv)>3 else F
  for n in only:
    w,d,p,g=F[n];b=render('park','c6'+n,WHAT=w,SIZE=(560 if Q else 2000 if n[:5]=='queen' else 1300),**d)
    for k in('a' if Q else 'abc'): a=oil(b,{**BASE,**p},LOOK[k],seed=len(n)+3,glow=g,stroke=.05);save(a if Q else half(a),f'{OUT}/{n}-{k}.png')
    print(n,flush=True)
