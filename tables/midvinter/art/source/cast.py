"""Sculpts and paints the figures of Midvinter. usage: cast11.py <out> [q|x] [names]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from saga import saga
F={
'troll':(0,dict(SHOT='.92f,-.02f,.02f',VIEW='.34f,-.04f,0')),
'lussi':(1,dict(SHOT='1.12f,0,-.02f',VIEW='.14f,-.03f,0')),
'nacken':(2,dict(SHOT='1.0f,.02f,-.12f',VIEW='-.12f,-.10f,0')),
'wolf':(3,dict(SHOT='.98f,.0f,-.12f',VIEW='.42f,-.06f,0')),
'wolf2':(3,dict(SHOT='.98f,.0f,-.12f',VIEW='-.35f,-.06f,0',HD='-.5f')),
'grim':(4,dict(SHOT='1.05f,0,-.22f',VIEW='.28f,-.04f,0')),
'mara':(5,dict(SHOT='1.08f,0,-.45f',VIEW='.24f,-.08f,0')),
'rider':(6,dict(SHOT='.92f,.12f,.08f',VIEW='.22f,.04f,0')),
'huldra':(7,dict(SHOT='1.02f,.05f,-.45f',VIEW='.10f,-.04f,0')),
'stone':(8,dict(SHOT='1.0f,0,-.10f',VIEW='.26f,-.05f,0')),
'fire':(10,dict(SHOT='1.0f,0,-.12f',VIEW='.2f,-.12f,0')),
'church':(9,dict(SHOT='.98f,0,.18f',VIEW='.45f,.05f,0')),
}
L_={
'a':dict(ink='#1a1614',glow='#ffcf6a',warm='#f0a850',cold='#7aa0c0',R={1:['#2a2c2c','#5a5c50','#9a9478','#d8caa0','#f4e8c8'],3:['#4a4030','#a89878','#ece0c0'],4:['#0c0c10','#20222a','#4a4c54'],5:['#1c2a3a','#4a6a84','#a8c4d0','#e8f0ea'],6:['#10141c','#28303c','#525c68','#98a0a0'],7:['#4a3010','#b07c24','#f0c860','#fff0b0'],8:['#1e1612','#4e3a2a','#8a6a48','#c8a878'],9:['#141e18','#2e4430','#5e7448','#a0a86a','#d8d8a0'],10:['#3a0c0c','#901c18','#c84430','#f09070'],11:['#24282e','#5a6068','#9ca0a0','#e0dccc'],12:['#4a5668','#8e9cac','#d0d4d0','#fbf6e8'],14:['#24100a','#6a2c14','#b05a28','#e8a860'],13:['#24282e','#545a60','#8e928e','#ccc8b8']}),
'b':dict(ink='#08181c',glow='#c8ff9a',warm='#6affc0',cold='#8a7ae0',R={1:['#0c2028','#26505a','#5a948c','#aad8b8','#ecfce0'],3:['#1e3a40','#7ab0a4','#e4fae0'],4:['#040c12','#0e2028','#2a4850'],5:['#0a2440','#1e5a84','#58b0b8','#d0f8e8'],6:['#060e1c','#16283e','#36566a','#7eaaa8'],7:['#1e3a24','#5ca450','#c0f080','#f8ffd0'],8:['#0c1a1e','#22424a','#4c7a7a','#98c4b0'],9:['#06201c','#0e4a3a','#2e8a5a','#8ad080','#e0fab0'],10:['#1e0c34','#5a2c88','#a064c8','#e0b0f0'],11:['#10202c','#365a6a','#7aa8ac','#d4f0e4'],12:['#1e3e54','#5a94a4','#b0e0d4','#f4fff4'],14:['#1a0c28','#5a2a6a','#a85a90','#f0b0b0'],13:['#101f2a','#34525e','#6c9494','#bcdcd0']}),
'c':dict(ink='#1c0a08',glow='#ffe06a',warm='#ffb050',cold='#c87a70',R={1:['#3a1a14','#8a4a34','#cc8c5c','#f0c890','#fff0d0'],3:['#5a3420','#c49460','#fcecc4'],4:['#140606','#301410','#603a30'],5:['#30201e','#7a5448','#d0a080','#fcecd0'],6:['#1a0a0a','#40201c','#784438','#c08868'],7:['#5a3408','#c88818','#ffd458','#fff6c0'],8:['#280e0a','#6a2c1c','#aa5c34','#e4a468'],9:['#20180c','#54441c','#92803a','#d4bc70','#f8e8b0'],10:['#480808','#a81814','#e04c2c','#ffa070'],11:['#30201c','#765244','#b89480','#f0dcc0'],12:['#6a4a3c','#b48e70','#ecd4ac','#fffaec'],14:['#3a0a06','#8a2010','#d85a24','#ffb468'],13:['#301e1a','#6e4e42','#a88870','#e4ccaa']})}
if __name__=='__main__':
  OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2 and sys.argv[2]=='q';only=sys.argv[3].split(',') if len(sys.argv)>3 else F
  for n in only:
    w,d=F[n];b=render('saga','c11'+n,WHAT=w,SIZE=(560 if Q else 1900 if n in('lussi','troll') else 1300),**{'KEYL':'-.55f,-.75f,.55f',**d});fin=(lambda a:a) if Q else half
    for k in('a' if Q else 'abc'): q=L_[k];save(fin(saga(b,q['R'],q['ink'],len(n),q['glow'],q['warm'],q['cold'])),f'{OUT}/{n}-{k}.png')
    print(n,flush=True)
