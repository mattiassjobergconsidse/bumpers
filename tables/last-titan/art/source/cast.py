"""Sculpts and prints the figures of The Last Titan. usage: cast9.py <out> [q|x] [names]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from psych import psych
F={
'titan':(0,dict(SHOT='1.30f,.02f,-.02f',VIEW='.16f,-.03f,0',KEYL='-.42f,-.95f,.38f')),
'face':(0,dict(SHOT='2.0f,0,.38f',VIEW='.42f,-.02f,0',POSE=1)),
'plane':(1,dict(SHOT='1.35f,0,.02f',VIEW='.75f,-.42f,.22f')),
'plane2':(1,dict(SHOT='1.35f,0,.02f',VIEW='-.55f,.25f,-.35f')),
'serpent':(2,dict(SHOT='1.18f,.02f,-.03f',VIEW='.40f,-.08f,0')),
'spider':(3,dict(SHOT='1.1f,0,.05f',VIEW='.22f,-.52f,0')),
'idol':(4,dict(SHOT='1.2f,0,.06f',VIEW='.24f,-.05f,0')),
'camera':(5,dict(SHOT='1.25f,0,-.22f',KEYL='-.75f,-.65f,.35f',VIEW='.62f,-.10f,0')),
}
L_={
'a':dict(ink='#0c0424',rim=('#2af0e0','#ff9a2a'),glow='#ffee5a',R={1:['#1c0c4a','#7a1c8a','#e8407a','#ffa05a','#fff0a0'],3:['#7a4a7a','#ffe0a0','#fffce8'],4:['#08041c','#1c1048','#4a3a8a'],5:['#14205a','#4a7ac0','#c0f0ff'],6:['#0c0838','#28187a','#5a3ac0','#b06ae0','#ffb0d0'],7:['#1c1058','#5a2c9a','#c04a9a','#ff9a7a','#ffe0a0'],8:['#2c0c3a','#8a2c4a','#e07a3a','#ffd07a'],9:['#0c2a5a','#2ad0e0','#d8fff8'],10:['#5a0830','#e01c50','#ff7a6a','#ffd0a0'],11:['#0c1c4a','#2c5a9a','#4ab0b0','#c0f0a0'],12:['#7a2c1c','#f09a1c','#ffe05a','#fffbd0']}),
'b':dict(ink='#02081c',rim=('#4affb0','#ff4ad0'),glow='#c8ff5a',R={1:['#04182c','#0c4a5a','#1c9a7a','#7ae87a','#f0ffb0'],3:['#4a6a7a','#d8ffd8','#ffffff'],4:['#020614','#0c1c3a','#2a4a6a'],5:['#0c1c4a','#3a6ab0','#b0e8ff'],6:['#040c24','#0c2a5a','#1c5a8a','#3ab0b0','#b0ffd0'],7:['#0c1c3a','#2c3a8a','#8a4ab0','#ff8ac0','#ffe0d0'],8:['#1c0c2c','#5a2c6a','#c05a8a','#ffc0a0'],9:['#0c2a3a','#4affc0','#e0fff0'],10:['#3a0438','#c01c8a','#ff6ac0','#ffd0e8'],11:['#0c1430','#2c3a7a','#6a6ac0','#d0b0ff'],12:['#2c3a0c','#8ab01c','#e0ff4a','#fffff0']}),
'c':dict(ink='#1c0408',rim=('#ffd84a','#ff4a1c'),glow='#fff0a0',R={1:['#3a0814','#a01c24','#f0602a','#ffb040','#fff0b0'],3:['#8a4a3a','#ffe8b0','#fffcf0'],4:['#14040c','#3a0c1c','#7a3a3a'],5:['#2c1c3a','#8a6a8a','#ffe0c0'],6:['#1c0414','#5a0c2c','#a8283a','#f07a3a','#ffd07a'],7:['#4a0c1c','#b03a24','#f08a3a','#ffd070','#fff4c0'],8:['#2c0c08','#8a3a14','#e0902c','#ffe08a'],9:['#3a1c2c','#ff8a4a','#fff0c0'],10:['#3a0414','#c80c2c','#ff5a3a','#ffc08a'],11:['#2c1020','#7a3a3a','#d0803a','#ffe08a'],12:['#7a3408','#f0a01c','#ffe860','#fffce0']})}
if __name__=='__main__':
  OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2 and sys.argv[2]=='q';only=sys.argv[3].split(',') if len(sys.argv)>3 else F
  for n in only:
    w,d=F[n];b=render('ape','c9'+n,WHAT=w,SIZE=(560 if Q else 1900 if n in('titan','face') else 1300),**{'KEYL':'-.55f,-.75f,.55f',**d});fin=(lambda a:a) if Q else half
    for k in('a' if Q else 'abc'): q=L_[k];save(fin(psych(b,q['R'],q['ink'],q['rim'],len(n),q['glow'])),f'{OUT}/{n}-{k}.png')
    print(n,flush=True)
