"""Lettering for The Last Titan. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#ffe8b0',ink='#0c0424',dark='#2a0c4a',red='#c81c6a',ring='#ffd84a',txt='#fff8e0',gold='#ffe04a',edge='#f0981c',t0='#fffbd0',t1='#ffd02a',t2='#f0501c',back='#8a1c9a'),'b':dict(paper='#d8f8e8',ink='#02081c',dark='#0c1c4a',red='#a01c80',ring='#8affc0',txt='#f0fff8',gold='#d0ff6a',edge='#4ad0c8',t0='#ffffff',t1='#a8ff9a',t2='#1c9ab0',back='#5a1c9a'),'c':dict(paper='#fff0c0',ink='#1c0408',dark='#4a0c10',red='#b0141c',ring='#ffe06a',txt='#fff8e0',gold='#ffe86a',edge='#f0a01c',t0='#fffce0',t1='#ffc42a',t2='#c81c1c',back='#5a0814')}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'limelight','righteous')
def title(k,x,y,size):
  """cinema letters, stretched upwards, with two smaller words above"""
  p=P[k];g=f'tt{k}{int(size)}{int(x)}';o=f'<defs><linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["t0"]}"/><stop offset=".45" stop-color="{p["t1"]}"/><stop offset="1" stop-color="{p["t2"]}"/></linearGradient></defs>'
  def big(dx,dy,fill,st,sw): return f'<g transform="translate({x+dx} {y+dy}) scale(1 1.32)"><text text-anchor="middle" font-family="limelight" font-size="{size}" letter-spacing="{size*.03}" fill="{fill}" stroke="{st}" stroke-width="{sw}" stroke-linejoin="round" paint-order="stroke">TITAN</text></g>'
  o+=big(0,0,p['ink'],p['ink'],size*.24)
  for d in range(6,0,-1): o+=big(d*size*.010,d*size*.014,p['back'],p['back'],size*.12)
  o+=big(0,0,f'url(#{g})',p['ink'],size*.05);return o+S.text(x,y-size*1.08,'THE LAST',size*.40,p['txt'],p['ink'],0,S.tf,.30,size*.10)
def tag(x,y,w,h,t,size,p,fill='paper',ink='dark',rot=0): return f'<g transform="rotate({rot} {x} {y})"><path d="M{x-w/2} {y} l6 {-h/2} h{w-12} l6 {h/2} l-6 {h/2} h{-(w-12)} z" fill="{p[fill]}" stroke="{p["ink"]}" stroke-width="2.4"/>'+S.text(x,y+size*.35,t,size,p[ink],None,0,None,0,.2)+'</g>'
def playfield(k):
  p=P[k];o=S.rings(p,False)
  o+=S.names(p,[(163,770,'LOST TOMB',9,27,'gold'),(162,523,'THE PIT',10,0,'gold'),(265,624,'',9,0,'gold'),(438,765,'TOWN',9,0,'gold'),(455,554,'CAVE',9,0,'gold'),(265,238,'KEEP THE GATE SHUT',9.5,0,'gold'),(265,115,'HOLD ON!',13,0,'gold'),(352,484,'SWAT THEM',9,0,'gold')])
  for x,t in((30,'LEAP'),(86,'FALL'),(120,'HOME'),(410,'HOME'),(444,'FALL')): o+=S.text(x+4,S.Y(300),t,12,p['gold'],p['ink'],-90,None,.32,1)
  return o+tag(66,S.Y(46),100,15,'NO SWIMMING',9,p)+tag(408,S.Y(46),100,15,'DO NOT FEED',9,p)
back=lambda k:title(k,500,508,118)
def apron(k):
  p=P[k];f=dict(fill=p['paper'],ink=p['dark'],accent=p['red'],size=11.2);return title(k,474,94,46)+S.card(18,16,270,84,'THE ISLAND',['Spell THE TITAN at the gong.','Then come the serpents. Bring a knife.'],p,**f)+S.card(660,16,270,84,'THE TOWN',['Lit shots lift him 25 feet at a time.','The planes are waiting at 1,250.'],p,**f)
ramps=lambda k:''.join(tag(x,430,150,40,t,22,P[k],'paper','red',-90) for x,t in((50,'CLIFFS'),(150,'PLANES!'),(250,'EXPRESS'),(350,'LOOP')))
PLATES=[[[4, 1160], [4, 1050], [30, 1094], [80, 1144], [130, 1162]], [[510, 1160], [510, 1060], [486, 1104], [430, 1148], [380, 1162]], [[96, 583], [136, 579], [143, 560], [146, 514], [120, 496], [88, 444], [76, 428], [80, 460], [92, 555]], [[353, 744], [361, 800], [372, 842], [398, 842], [408, 800], [410, 732]], [[434, 482], [446, 470], [472, 468], [472, 424], [440, 446]], [[92, 768], [109, 714], [101, 695], [90, 712]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:f'<circle cx="100" cy="100" r="92" fill="none" stroke="{P[k]["ink"]}" stroke-width="10"/><circle cx="100" cy="100" r="90" fill="none" stroke="{P[k]["edge"]}" stroke-width="4"/>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,400,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
