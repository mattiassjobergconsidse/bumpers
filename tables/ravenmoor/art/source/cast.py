"""Sculpts and paints the figures of Ravenmoor. usage: cast4.py <out> [preview] [names]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from oil import oil
BASE={1:'#b8b0a0',3:('#d8ccb0','gloss'),4:'#040608',5:('#3a4248','metal'),6:'#1c3038',7:('#d8a050','metal'),8:('#2a2420','gloss'),10:'#6a7c80',11:('#141c24','gloss'),12:'#7a2a2a'}
F={
'warden':(0,dict(SHOT='.55f,0,.18f',VIEW='.22f,.03f,0'),{6:'#1a2a30',11:('#10161c','gloss')},'#ff8a2a'),
'raven':(1,dict(SHOT='.55f,0,.08f',VIEW='.38f,.05f,0'),{8:('#1c1c20','gloss')},'#ffb040'),
'perch':(1,dict(SHOT='.80f,0,.08f',VIEW='.75f,.0f,0',OPEN=0),{8:('#1c1c20','gloss')},'#ffb040'),
'scholar':(2,dict(SHOT='.60f,.05f,-.20f',VIEW='.25f,.02f,0'),{6:'#243c44'},'#ffc060'),
'scholar2':(2,dict(SHOT='.60f,.0f,-.35f',VIEW='-.30f,.02f,0',NOSTAFF=1),{6:'#4a2c24'},'#ffc060'),
'cauldron':(3,dict(SHOT='.85f,0,-.20f',VIEW='.2f,-.42f,0'),{},'#6affa0'),
'school':(4,dict(SHOT='.50f,0,.30f',VIEW='.18f,.04f,0'),{6:'#1c2c38',8:'#1c2826'},'#ffb040'),
'wraith':(5,dict(SHOT='.60f,0,-.25f',VIEW='.35f,.02f,0'),{1:'#a8e8f0'},'#e8ffff'),
'book':(6,dict(SHOT='.80f,0,.05f',VIEW='.35f,-.62f,0'),{4:'#3a2a20'},'#ffd070'),
}
T=dict(key='#c8f0f0',keys=.85,cold='#18b0b8',colds=1.15,warm='#ff7a2a',warms=2.0,amb='#12383e',ambs=.6,sky='#50c0c8',high='#f0ffff',ground='#e8702a',dark='#04100f')
LOOK={'a':T,
'b':{**T,**dict(key='#ffe0c0',keys=.95,cold='#a02a3a',colds=.8,warm='#ffb03a',warms=1.9,amb='#3a1a22',ambs=.6,sky='#c86a5a',high='#fff0d8',ground='#ffa03a',dark='#12060a')},
'c':{**T,**dict(key='#e0e8ff',keys=.95,cold='#5a6af0',colds=1.0,warm='#b88aff',warms=1.3,amb='#1c2048',ambs=.7,sky='#8a9ae8',high='#ffffff',ground='#8a7ac8',dark='#080a1c')}}
if __name__=='__main__':
  OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2 and sys.argv[2]=='q';only=sys.argv[3].split(',') if len(sys.argv)>3 else F
  for n in only:
    w,d,p,g=F[n];b=render('moor','c4'+n,WHAT=w,SIZE=(560 if Q else 1900 if n in('warden','raven','school') else 1300),**d)
    for k in('a' if Q else 'abc'): a=oil(b,{**BASE,**p},LOOK[k],seed=len(n)+3,glow=g,stroke=.035);save(a if Q else half(a),f'{OUT}/{n}-{k}.png')
    print(n,flush=True)
