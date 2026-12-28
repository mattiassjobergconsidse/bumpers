"""Sculpts and paints the figures of Moat Mayhem. usage: cast3.py <out> [preview]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from oil import oil
BASE={1:'#b08a70',3:('#e0d0a8','gloss'),4:'#0a0608',5:('#c8d0dc','metal'),6:('#a81420','dull'),7:('#ffb834','metal'),8:'#5a3a20',9:('#8a90a0','gloss'),10:'#8a84a8',11:'#14141c',12:'#4a3020'}
F={
'king':(0,dict(SHOT='.66f,0,-.02f',VIEW='.16f,.02f,0'),{},'#ff3a14'),
'dragon':(1,dict(SHOT='.56f,.12f,.12f',VIEW='.95f,-.02f,0',KEYL='-.6f,-.6f,.6f'),{1:('#b01c14','gloss'),3:('#e8b050','gloss'),6:'#7a0e14'},'#ffc030'),
'croc':(2,dict(SHOT='.78f,0,-.12f',VIEW='.62f,.04f,0'),{1:('#4a6a34','gloss'),3:('#e8dcb0','gloss'),6:'#a83a3a'},'#ffd020'),
'witch':(3,dict(SHOT='.70f,.02f,-.18f',VIEW='-.12f,.0f,0'),{1:'#8a9a6a',3:'#b0b0b0',8:'#2c2440'},'#7aff5a'),
'soldier':(4,dict(SHOT='.56f,0,-.05f',VIEW='.25f,0,0'),{1:'#c89a7a'},'#ffffff'),
'skull':(5,dict(SHOT='.95f,0,-.04f',VIEW='.35f,-.05f,0'),{3:('#d8c8a0','gloss')},'#ff5a14'),
'castle':(6,dict(SHOT='.60f,0,.32f',VIEW='.28f,.10f,0',KEYL='-.6f,-.6f,.55f'),{6:'#5a2a4a'},'#ff9a24'),
'engine':(7,dict(SHOT='.62f,0,.10f',VIEW='1.05f,.12f,0'),{8:'#7a5230',10:'#7a7488'},'#ff8a1c'),
}
LOOK={'a':{},
'b':dict(key='#e8f2ff',keys=1.2,cold='#4ac0e8',colds=.8,warm='#ffb050',warms=1.1,amb='#4a6a8a',ambs=.75,sky='#a8d8f0',high='#ffffff',ground='#6a7a90',dark='#142230'),
'c':dict(key='#ffd8b8',keys=1.0,cold='#8a1c50',colds=.7,warm='#ff2a14',warms=1.8,amb='#4a1020',ambs=.6,sky='#c84a3a',high='#ffe8c0',ground='#ff5a1c',dark='#12040a')}
if __name__=='__main__':
  OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2;only=sys.argv[3].split(',') if len(sys.argv)>3 else F
  for n in only:
    w,d,p,g=F[n];b=render('siege','c3'+n,WHAT=w,SIZE=(560 if Q else 2000 if n in('king','dragon','castle') else 1400),**d)
    for k in('a' if Q else 'abc'): a=oil(b,{**BASE,**p},LOOK[k],seed=len(n)+3,glow=g);save(a if Q else half(a),f'{OUT}/{n}-{k}.png')
    print(n,flush=True)
