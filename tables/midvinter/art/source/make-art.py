"""Lettering for Midvinter. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#ece0c4',ink='#1a1614',dark='#2a1a14',red='#7c1a16',ring='#d8a848',txt='#f8f0dc',gold='#f0d078',edge='#b8842c',t0='#fff6dc',t1='#f0cc78',t2='#a85a24',back='#4a1010'),'b':dict(paper='#dcf4e0',ink='#08181c',dark='#0c2a2c',red='#4a2478',ring='#8ae0a8',txt='#f0fff4',gold='#c8f8a0',edge='#5aa868',t0='#ffffff',t1='#a8f0b0',t2='#2a8a78',back='#160c30'),'c':dict(paper='#fcecc8',ink='#1c0a08',dark='#3a120c',red='#8e1a12',ring='#ffd860',txt='#fff8e4',gold='#ffe890',edge='#d89820',t0='#fffcf0',t1='#ffd060',t2='#c83c18',back='#4a0c08')}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'uncial-antiqua','metamorphous')
def title(k,x,y,size,sub=True):
  """cut letters, gold at the top and ember below"""
  p=P[k];g=f'tt{k}{int(size)}{int(x)}';o=f'<defs><linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="{p["t0"]}"/><stop offset=".5" stop-color="{p["t1"]}"/><stop offset="1" stop-color="{p["t2"]}"/></linearGradient></defs>'
  def big(dx,dy,fill,st,sw): return f'<text x="{x+dx}" y="{y+dy}" text-anchor="middle" font-family="uncial-antiqua" font-size="{size}" letter-spacing="{size*.05}" fill="{fill}" stroke="{st}" stroke-width="{sw}" stroke-linejoin="round" paint-order="stroke">Midvinter</text>'
  return o+big(size*.03,size*.045,p['ink'],p['ink'],size*.20)+big(0,0,p['back'],p['back'],size*.16)+big(0,0,p['edge'],p['edge'],size*.085)+big(0,0,f'url(#{g})',p['ink'],size*.045)
def sign(x,y,w,h,t,size,p,rot=0,fill='red',ink='gold'):
  """a painted board with cut corners"""
  z=h*.28;return f'<g transform="rotate({rot} {x} {y})"><path d="M{x-w/2+z} {y-h/2} h{w-2*z} l{z} {z} v{h-2*z} l{-z} {z} h{-(w-2*z)} l{-z} {-z} v{-(h-2*z)} z" fill="{p[fill]}" stroke="{p["ink"]}" stroke-width="3.4"/><path d="M{x-w/2+z+1} {y-h/2+2.4} h{w-2*z-2} l{z-1.4} {z-1.4} v{h-2*z-2} l{-z+1.4} {z-1.4} h{-(w-2*z-2)} l{-z+1.4} {-z+1.4} v{-(h-2*z-2)} z" fill="none" stroke="{p["edge"]}" stroke-width="1.1"/>'+S.text(x,y+size*.36,t,size,p[ink],None,0,None,0,.5)+'</g>'
def playfield(k):
  p=P[k];o=S.rings(p,False)
  o+=sign(208,S.Y(668),108,14,'INTO THE MOUNTAIN',6.8,p)
  o+=S.names(p,[(100,516,'THIN ICE',7.5,0,'txt'),(372,442,'KEEP IT BURNING',9,0,'gold'),(40,676,'',8,0,'gold')])
  for x,y,t in((25,250,'LOST'),(63,346,'HOME'),(419,346,'HOME'),(458,250,'LOST')): o+=S.text(x,S.Y(y),t,8,p['gold'],p['ink'],-90,None,.34,.6)
  return o+title(k,238,S.Y(46),32)
back=lambda k:title(k,500,506,92)
def apron(k):
  p=P[k];f=dict(fill=p['paper'],ink=p['dark'],accent=p['red'],size=10.6);return title(k,474,92,46)+S.card(18,20,276,82,'SIX TALES',['Move the troll. Choose with the flippers.','Three tales light Lussi Night.'],p,**f)+S.card(654,20,276,82,'THE FIRE',['Three embers: all scores up to X4.','It burns down. The night is long.'],p,**f)
ramps=lambda k:''.join(sign(x,430,170,42,t,19,P[k],-90) for x,t in((50,'THE FELL'),(150,'THE FOREST'),(250,'THE CHURCH')) if t)
PLATES=[[[4, 1160], [4, 1060], [24, 1094], [66, 1138], [116, 1160]], [[510, 1160], [510, 1060], [490, 1094], [448, 1138], [398, 1160]], [[4, 574], [30, 572], [58, 562], [46, 474], [4, 440]], [[472, 580], [428, 562], [414, 558], [424, 472], [472, 436]], [[172, 862], [208, 868], [244, 862], [244, 872], [231, 912], [185, 912], [172, 872]], [[322, 764], [347, 748], [362, 830], [373, 888], [347, 888], [342, 806]], [[93, 752], [110, 764], [95, 862], [62, 882], [66, 836]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:f'<circle cx="100" cy="100" r="95" fill="none" stroke="{P[k]["ink"]}" stroke-width="7"/><circle cx="100" cy="100" r="93" fill="none" stroke="{P[k]["edge"]}" stroke-width="3"/>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,300,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
