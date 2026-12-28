"""Sculpts and paints the figures of Black Tide. usage: cast2.py <out> [preview]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from comic import comic
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2
T=('#5a3c14','#c8a050','#f8ecc0','#ffffff');IN='#07040c'
def P(skin,belly,fin,joint,**k): return {1:skin,2:('#fff',)*4,3:T,4:('#160206','#3a0610','#7a1020','#b02838'),5:('#fff',)*4,6:belly,7:fin,8:joint,'ink':IN,**k}
F={
'titan':('titan',dict(SHOT='.72f,-.02f,.22f'),P(('#06343c','#0c8a86','#3ae0b8','#c8ffd8'),('#5a2a10','#c87a2a','#ffd060','#fff4b0'),('#5a0a3a','#d02070','#ff7a9a','#ffd8d8'),('#0a2a4a','#1a5a9a','#50a8e8','#c0ecff'),rim='#ff7a1a',edge='#28a0ff',glow='#fff04a',hot='#5affff')),
'machine':('titan',dict(STEEL=1,VIEW='-.42f,-.04f,0',SHOT='.72f,.05f,.22f',KEYL='.6f,-.7f,.7f',CX2=0),P(('#1c2038','#5c6c98','#b8c8e4','#ffffff'),('#2a1420','#7a4a5a','#d8a8a0','#fff0e0'),('#3a0a10','#a81c1c','#ff5a30','#ffc080'),('#101420','#3c4664','#8494bc','#dce8ff'),rim='#ff9a2a',edge='#3ab0ff',glow='#ff3a1a',hot='#ff6a1a')),
'face':('titan',dict(VIEW='.22f,-.02f,0',SHOT='1.05f,.02f,.82f'),None),
'eel':('foes',dict(WHAT=0,SHOT='.74f,0,0'),P(('#1a1a5a','#3a4ad0','#70a0ff','#e0f0ff'),('#6a5a10','#d8b820','#fff070','#ffffd8'),('#5a1a6a','#c040d0','#ff90f0','#ffe0ff'),('#0a0a30','#1c1c80','#3a4ad0','#90b0ff'),rim='#ff8a2a',edge='#40e0ff',glow='#ffffff',hot='#fff04a')),
'worm':('foes',dict(WHAT=1,VIEW='-.12f,-.12f,0',SHOT='.80f,.12f,-.12f',KEYL='-.5f,-1.1f,.5f'),P(('#4a1408','#b84a1c','#ff9a48','#ffe0a0'),('#5a2a2a','#c87a6a','#ffc0a8','#fff0e0'),('#3a2408','#a07018','#f0c040','#fff4b0'),('#2a0c08','#6a2414','#b84a28','#ff9a60'),rim='#ffd03a',edge='#a050ff',glow='#b0ff3a',hot='#ff5a1a')),
'kraken':('foes',dict(WHAT=2,SHOT='.68f,0,.02f',VIEW='.15f,.02f,0'),P(('#4a0a30','#b81c50','#ff5a70','#ffc0b0'),('#6a3a4a','#d88a9a','#ffd0c8','#ffffff'),('#4a0a40','#a81c70','#ff60a0','#ffd0e0'),('#2a0630','#701060','#b02880','#ff70b0'),rim='#ffb02a',edge='#5a80ff',glow='#ffe03a',hot='#fff')),
'tusk':('foes',dict(WHAT=3,VIEW='-.30f,.02f,0',SHOT='.74f,0,.12f',KEYL='.5f,-.9f,.7f'),P(('#142c4a','#3a78a8','#90d0f0','#ffffff'),('#3a4a5a','#8aa0b0','#d8ecf4','#ffffff'),('#1a5a9a','#50b8f0','#b8f4ff','#ffffff'),('#0a1a30','#24507a','#5a98c8','#c0ecff'),rim='#ff7a3a',edge='#80ffff',glow='#ff5a2a',hot='#fff')),
}
F['face']=(*F['face'][:2],F['titan'][2])
import colorsys
from paint import hexf
def night(c): # colder, more violet, neon highlights
  h,l,v=colorsys.rgb_to_hls(*hexf(c));h=(h+.06 if .3<h<.75 else h-.05 if h<.2 else h)%1;return '#%02x%02x%02x'%tuple(int(255*max(0,min(1,q*k))) for q,k in zip(colorsys.hls_to_rgb(h,l*.92,min(1,v*1.1)),(.92,.92,1.12)))
def reel(c): r,g,b=hexf(c);q=(.34*r+.5*g+.16*b);q=max(0,min(1,(q-.5)*1.15+.5));return '#%02x%02x%02x'%(int(q*252),int(q*246),int(q*232))
def look(pal,k):
  if k=='a': return pal
  f=night if k=='b' else reel;o={m:tuple(map(f,v)) if isinstance(m,int) else f(v) for m,v in pal.items()}
  if k=='b': o.update(rim='#ff2a9a',edge='#20e8ff',glow=pal['glow'],ink='#04020e')
  else: o.update(rim='#e8e2d0',edge='#8a867c',glow='#ff2010',ink='#080706',hot='#ff3018')
  return o
if __name__=='__main__':
  for n,(f,d,pal) in F.items():
    b=render(f,f'c2{n}',SIZE=(560 if Q else (2000 if n in('titan','machine','face') else 1300)),**d)
    for k in ('a' if Q else 'abc'):
      a=comic(b,look(pal,k),seed=len(n));save(a if Q else half(a),f'{OUT}/{n}-{k}.png')
    print(n,flush=True)
