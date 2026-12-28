import sys;sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../../../tools/paint'))
from paint import *;from hair import *
def flat(a,f,bg=(18,30,36)): al=a[...,3:]/255.;cv2.imwrite(f,cv2.cvtColor((a[...,:3]*al+np.float32(bg)*(1-al)).astype('u1'),cv2.COLOR_RGB2BGR))
B={}
def buf(k,name,**d):
  if k not in B: B[k]=render(name,k,**d)
  return B[k]
def eli(pal=GRIM,hair=('#0a0a0c','#2a1a14','#7a4a2c','#ff6a2c')):
  a=half(grade(buf('eli','hollow',JAW='.95f',SEED='2.f',TURN='.45f',LEAN='.1f'),pal,seed=3))
  back=mop(500,600,[(330,110,385,330,50),(300,95,350,300,50),(200,95,150,300,-50),(180,120,118,320,-50)],hair,8,90,5)
  R=[(216, 116, 132, 262, -95), (237, 102, 165, 235, -70), (257, 93, 208, 212, -40), (278, 90, 250, 205, -16), (299, 93, 300, 215, 14), (319, 102, 350, 262, 64), (340, 116, 362, 330, 82)];return over(over(back,a),mop(500,600,R,hair,4,170,5))
def june(pal=GRIM,hair=('#140c08','#6a4a1c','#d8b05a','#ff8a3c')):
  a=half(grade(buf('june','hollow',JAW='1.35f',SEED='7.f',TURN='-.35f',LEAN='-.16f'),pal,seed=9))
  back=mop(500,600,[(360,120,420,560,70),(300,95,380,590,90),(200,95,120,590,-90),(160,120,86,560,-70)],hair,8,170,5)
  R=[(206, 116, 92, 560, -120), (222, 103, 122, 540, -108), (239, 94, 146, 480, -84), (256, 88, 160, 380, -66), (272, 86, 196, 240, -34), (288, 88, 330, 226, 30), (305, 94, 372, 330, 70), (322, 103, 394, 470, 90), (338, 116, 416, 560, 110)]
  t=[(236,100,196,400,-30),(300,96,306,330,16)];return over(over(over(back,a),mop(500,600,R,hair,5,240,4)),mop(500,600,t,hair,6,6,2.6))
def hero(pal,hair=('#08060a','#241418','#6a3a30','#ff6a34')):
  a=half(grade(buf('hero','hero'),pal,seed=7,glow=None));w,h=650,750
  back=mop(w,h,[(250,120,205,420,-30),(300,85,250,470,-20),(360,90,440,480,60),(410,150,450,470,50)],hair,3,150,5)
  R=[(262, 100, 196, 330, -90), (283, 83, 206, 232, -80), (303, 72, 232, 190, -40), (324, 67, 292, 168, -16), (344, 67, 352, 170, 14), (365, 72, 404, 214, 50), (385, 83, 428, 300, 80), (406, 100, 440, 430, 90)]
  t=[(296,84,236,300,-30),(340,74,338,250,10)]
  b=splat(w,h,352,322,46,'#7a0808',5,50,2);c=splat(w,h,430,640,80,'#6a0606',9,60,3);on=a[...,3:]>200;bl=lambda q:np.dstack([q[...,:3],(q[...,3:]*on*.86).astype('u1')])
  a=over(over(a,bl(b)),bl(c));return over(over(over(back,a),mop(w,h,R,hair,4,230,4.6)),mop(w,h,t,hair,6,9,3))
EYE=lambda i='#3a8a6a',l='#a0f0c0',d='#1a3a30':{8:('#5a4a44','#d8ccb8','#fffaf0'),9:(d,i,l),10:('#020202','#080808','#202020')}
# ---- three ways to print the same figures. Lights: key, fill, rim.
LOOKS={
 'a':dict(L=dict(key='#fff0c0',fill='#2a7a86',rim='#ff4a1c',ink='#0a0608'),glow='#fff2b0',win='#ff9a2a',hair=[('#0a0a0c','#2a1a14','#7a4a2c','#ff6a2c'),('#140c08','#6a4a1c','#d8b05a','#ff8a3c'),('#08060a','#241418','#6a3a30','#ff6a34')],blood='#8a0a0a'),
 'b':dict(L=dict(key='#fff8e8',fill='#8a8478',rim='#c01414',ink='#060505'),glow='#ff2a1a',win='#e01a10',hair=[('#060505','#0c0a0a','#d8cdb8','#b01010'),('#060505','#5a5248','#efe6d2','#b01010'),('#060505','#0c0a0a','#b8ad98','#c01414')],blood='#b00c0c'),
 'c':dict(L=dict(key='#d8ffd0',fill='#7a2ac0',rim='#ff2ab0',ink='#04040a'),glow='#e8ffb0',win='#c0ff4a',hair=[('#04040a','#141432','#3a6a6a','#ff4ac0'),('#06060c','#2a4a3a','#9ad86a','#ff4ac0'),('#04040a','#1c1036','#5a3a8a','#ff4ac0')],blood='#c0106a')}
G3=lambda a,b,c:(a,b,c)
def pal(k,name):
  L=LOOKS[k]['L']
  T=dict(skin=[('#1c2430','#6f8a6a','#e6e2a8'),('#0c0a0a','#8a8272','#f4ecda'),('#101a2c','#3f9a6a','#dcff9a')],tooth=[('#3a2a1c','#b89a5a','#f6ecc0'),('#1a1614','#b8ae98','#fffaf0'),('#1c2a30','#9ac08a','#f4ffd0')],
   dark=('#0a0204','#3a0608','#7a1210'),gum=('#200406','#6a0e10','#c03020'),human=[('#3a1c22','#b07858','#ffdcae'),('#0c0a0a','#a89c88','#fbf4e4'),('#1c1240','#7a6aa0','#e8ffd0')],
   brass=[('#3a2008','#b07a20','#ffe49a'),('#1a1614','#8a8070','#f4ecda'),('#2a1a3a','#9a8a3a','#f0ff9a')],steel=[('#0c1018','#4a5460','#dce6ea'),('#0a0a0a','#5a5650','#f0e8d8'),('#0a0a20','#3a4a7a','#c0f0ff')],
   wood=[('#1c0a08','#7a3418','#e09a5a'),('#0a0808','#5a5044','#d8cdb8'),('#1a0a2a','#5a2a5a','#e08ac0')],hide=[('#1c0e10','#7a4a30','#e0b080'),('#0a0808','#6a6052','#e8dcc4'),('#140c2a','#5a4a6a','#c0e09a')],
   cloth=[('#120e14','#3a3038','#8a7a78'),('#080606','#2a2624','#a89c88'),('#0c0820','#2a2050','#7a7ac0')],red=[('#2a0406','#b01818','#ff6a4a'),('#2a0404','#b00c0c','#ff4a3a'),('#2a0420','#c0207a','#ff7ac0')],bloat=[('#2a1c2c','#8a7a62','#ecdcae'),('#0c0a0a','#7a7264','#f0e6d0'),('#1c1036','#5a7a6a','#d0ffb0')])
  i='abc'.index(k);t=lambda n:T[n][i] if isinstance(T[n],list) else T[n]
  p={1:t('skin'),2:('#000','#fff','#fff'),3:t('tooth'),4:t('dark'),5:t('gum'),**L}
  if name=='hand': p.update({3:('#1c1410','#6a5038','#c8a878'),6:t('tooth')})
  if name=='maw': p.update({1:t('bloat'),7:('#240810','#8a1c2c','#ff7a6a')})
  if name=='hero': p.update({1:t('human'),3:('#6a5a48','#d8ccb0','#fffaf0'),5:('#3a0c10','#8a3430','#e08a70') if k!='b' else t('gum'),11:t('cloth'),12:('#14181a','#5a6468','#b8c0b8'),13:('#080406','#1a0e0c','#3a2018'),**(EYE() if k=='a' else EYE('#b01010','#ff5a4a','#2a0404') if k=='b' else EYE('#7ad83a','#f0ffa0','#1a3a10')),'gloss':.45})
  if name=='gun': p.update({1:t('steel'),3:t('brass'),4:('#000','#020202','#0a0a0a'),7:t('wood'),11:t('red')})
  if name=='book': p.update({1:t('hide'),3:t('tooth'),6:t('steel'),**EYE('#d88a10','#ffe860','#4a2004')} if k!='b' else {1:t('hide'),3:t('tooth'),6:t('steel'),**EYE('#c01414','#ff6a5a','#3a0404')})
  if name=='cabin':
    p={'a':{1:('#0c0c12','#3a2c24','#9a7a58'),2:('#000','#fff','#fff'),3:('#0a0c12','#2c3a40','#8ab0b4'),4:('#020202','#0a0606','#100808'),6:('#0a0608','#3a2018','#8a5a3a'),7:('#0c0a0c','#4a382a','#a88a68'),8:('#0c0c10','#3a3432','#8a807a'),10:('#050202','#200806','#4a1008'),'key':'#8ab8d0','fill':'#1a3a4a','rim':'#7ad0e0','ink':'#040406','gloss':.1},
     'b':{1:('#080707','#3a342c','#d8cdb8'),2:('#000','#fff','#fff'),3:('#080707','#5a5248','#f0e6d2'),4:('#020202','#0a0606','#100808'),6:('#080606','#2a2420','#a89c88'),7:('#080707','#4a433a','#d8cdb8'),8:('#080707','#4a433a','#c8bda8'),10:('#050202','#200806','#4a1008'),'key':'#fff8e8','fill':'#4a4438','rim':'#c01414','ink':'#050404','gloss':0},
     'c':{1:('#0a0820','#2a1c50','#7a5ab0'),2:('#000','#fff','#fff'),3:('#0a0a24','#2a3a6a','#7ad0c0'),4:('#020206','#06061a','#0a0a20'),6:('#0a0820','#3a1a5a','#a04ac0'),7:('#0a0820','#3a2a6a','#a08ae0'),8:('#0a0820','#2a2a4a','#7a7ab0'),10:('#02020a','#0a1a10','#1a4a1a'),'key':'#8affc0','fill':'#3a1a7a','rim':'#ff4ac0','ink':'#04040a','gloss':.1}}[k]
  return p
def figure(k,name):
  q=LOOKS[k];p=pal(k,name);h=q['hair']
  if name=='eli': return eli(p,h[0])
  if name=='june': return june(p,h[1])
  if name=='hero': return hero(p,h[2])
  a=half(grade(buf(name,name),p,seed=5,glow=q['win'] if name=='cabin' else None if name=='book' else q['glow']))
  if name=='maw':
    R=[(205,120,70,470,-90),(240,100,110,400,-80),(300,92,190,210,-20),(350,92,460,220,30),(400,110,570,430,80),(430,130,600,500,80)];a=over(a,mop(650,650,R,('#0a0a0a','#3a3a3a','#a8a49a',q['L']['rim']) if k!='c' else ('#04040a','#2a2a5a','#8aa0c0',q['L']['rim']),8,46,3))
  return a
if __name__=='__main__':
  import os
  out=sys.argv[1] if len(sys.argv)>1 else '/tmp/cast10';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n in('eli','june','hero','maw','hand','gun','book','cabin'):
      a=figure(k,n);ys,xs=np.where(a[...,3]>40);a=a[max(0,ys.min()-6):ys.max()+6,max(0,xs.min()-6):xs.max()+6];save(a,f'{out}/{n}-{k}.png')
