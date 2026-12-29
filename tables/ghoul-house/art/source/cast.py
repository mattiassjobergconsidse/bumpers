"""Sculpts and prints the figures of Ghoul House. usage: cast7.py <out> [q|x] [names]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from film import still,neon
GREY={1:.78,3:.95,4:.05,5:.7,6:.42,7:.20,8:.14,9:.3,10:.34,11:.40,12:.95}
F={
'madame':(0,dict(SHOT='1.28f,.06f,.0f',VIEW='.30f,-.04f,0',KEYL='-.50f,-.90f,.06f'),{6:.75,7:.10,8:.12,10:.25}),
'zombie':(1,dict(SHOT='1.42f,0,.08f',VIEW='.28f,-.05f,0'),{1:.72}),
'wolf':(2,dict(SHOT='1.42f,0,.12f',KEYL='-.45f,-.85f,.35f',VIEW='.38f,-.03f,0'),{1:.45,6:.50}),
'count':(3,dict(SHOT='1.42f,0,.18f',VIEW='.30f,-.04f,0'),{1:.88,7:.08,10:.28}),
'brain':(4,dict(SHOT='1.6f,0,-.08f',VIEW='.32f,-.14f,0'),{1:.8}),
'ooze':(5,dict(SHOT='1.45f,0,.02f',VIEW='.18f,-.10f,0'),{1:.55}),
'gargoyle':(6,dict(SHOT='1.4f,0,-.02f',VIEW='.42f,-.06f,0'),{11:.7,12:.6}),
'mansion':(7,dict(SHOT='1.2f,0,.08f',VIEW='.42f,-.10f,0'),{11:.42,6:.22,10:.3}),
'palm':(8,dict(SHOT='1.25f,0,-.10f',VIEW='.10f,-.02f,0'),{1:.8}),
'skull':(9,dict(SHOT='2.1f,0,-.02f',VIEW='.40f,-.05f,0'),{}),
}
V_=('#2a1450','#7a4ac0','#d0b0ff');T_=('#04283a','#1494a8','#8af4f0');M_=('#3a0434','#c01c84','#ff9ad8');G_=('#0c2c08','#4aa018','#d0ff5a');K_=('#06040c','#1c1430','#5a4a80');W_=('#5a5278','#d8d0e8','#ffffff');B_=('#5a4a68','#d8c8c8','#fffaf0');R_=('#38040c','#c81430','#ff7a7a')
BASE={1:G_,3:B_,4:K_,5:('#1c2440','#7a90b0','#f0faff'),6:V_,7:K_,8:('#10081c','#3a1c50','#8a5ab0'),9:T_,10:R_,11:V_,12:W_}
COL={'madame':{6:M_,7:('#10041c','#3c1060','#8a4ac0'),8:('#0c0418','#2c0c48','#7a3ab0')},'zombie':{1:('#0c2c1c','#4a9a6a','#c8f0b0'),7:('#0c1030','#2c3a80','#7a90e0')},'wolf':{1:('#2a1420','#7a4a50','#d8a898'),6:('#1c1434','#5a4a84','#b8a8e0'),7:T_},'count':{1:('#1c3a4a','#8ac0c0','#f0fff8')},'brain':{1:('#4a0c34','#e06aa0','#ffd0e0'),11:T_},'ooze':{},'gargoyle':{11:V_,12:('#101c34','#3a5a84','#9ac0e0')},'mansion':{11:('#141038','#3a3a7c','#8a90d0'),6:('#0c0c20','#2c3050','#8a98b8'),10:('#3a0c20','#8a2c48','#e07a88')},'palm':{7:M_},'skull':{}}
LOOK={'a':('#2af0f0','#ff3ab0','#08040f','#e8ff4a'),'b':('#ff4a5a','#ff4a5a','#040405','#ffffff'),'c':('#5aff4a','#ff7a1c','#060a08','#ffd83a')}
if __name__=='__main__':
  OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2 and sys.argv[2]=='q';only=sys.argv[3].split(',') if len(sys.argv)>3 else F
  for n in only:
    w,d,g=F[n];b=render('haunt','c7'+n,WHAT=w,SIZE=(560 if Q else 1900 if n in('madame','mansion') else 1300),**{'KEYL':'-.55f,-.62f,.60f',**d});fin=(lambda a:a) if Q else half
    save(fin(still(b,{**GREY,2:1.,**g},len(n))),f'{OUT}/{n}-s.png')
    for k in('a' if Q else 'ac'): save(fin(neon(b,{**BASE,**COL[n],2:G_},*LOOK[k][:3],len(n),1.,LOOK[k][3])),f'{OUT}/{n}-{k}.png')
    print(n,flush=True)
