"""Lettering for Black Tide. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#ffd020',ink='#0a0408',dark='#1a0820',red='#e0281a',ring='#ffd020',txt='#fff08a',gold='#ffffff',edge='#ffd020',t1='#fff08a',t2='#ff6a1a',t3='#c01020'),'b':dict(paper='#0c0a44',ink='#03010c',dark='#a0fff0',red='#ff3a9a',ring='#50ffe0',txt='#e0fff8',gold='#ffd830',edge='#ff3a9a',t1='#ffffff',t2='#30e8ff',t3='#7a18d0'),'c':dict(paper='#e8e0cc',ink='#070605',dark='#141210',red='#d8201a',ring='#e8e0cc',txt='#f8f2e0',gold='#f8f2e0',edge='#e8e0cc',t1='#ffffff',t2='#e8e0cc',t3='#a8a090')}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'metal-mania','bangers')
def title(k,x,y,size,rot=-3):
  p=P[k];g=f'g{int(size)}{k}'
  return f'<defs><linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["t1"]}"/><stop offset=".5" stop-color="{p["t2"]}"/><stop offset="1" stop-color="{p["t3"]}"/></linearGradient></defs><g transform="rotate({rot} {x} {y})">'+S.text(x+size*.05,y+size*.07,'BLACK TIDE',size,p['ink'],p['ink'],0,S.tf,.34)+S.text(x,y,'BLACK TIDE',size,p['paper'] if k!='b' else '#ffffff',p['paper'] if k!='b' else '#ffffff',0,S.tf,.20)+S.text(x,y,'BLACK TIDE',size,p['ink'],p['ink'],0,S.tf,.13)+S.text(x,y,'BLACK TIDE',size,f'url(#{g})',None,0,S.tf)+'</g>'
def playfield(k):
  p=P[k];o=S.rings(p)
  o+=S.names(p,[(88,700,'QUAY',13,-68,'gold'),(128,772,'NIGHT TRAIN',12,-81,'txt'),(171,782,'ANCHOR',9,0,'txt'),(235,824,'TOWER',11,0,'gold'),(303,815,'FISH MARKET',11,-90,'txt'),(364,846,'BRIDGE',13,-78,'gold'),(400,786,'BREAKWATER',9,-52,'txt'),(322,610,'STEEL COPY',11,-26,'red'),(398,540,'DOCKS',11,-34,'gold'),(414,440,'WHIRLPOOL',11,0,'txt'),(90,574,'MAGNET',8,0,'txt'),(238,616,'MONSTER MONITOR',11,0,'gold'),(118,574,'PIT WORM',12,-6,'txt'),(306,584,'ICE TUSK',10,0,'txt') if 0 else (300,692,'ICE TUSK',10,-8,'txt'),(98,416,'STORM EEL',12,-6,'txt'),(420,396,'KRAKEN',12,0,'txt'),(235,790,'DAMAGE',8,0,'txt')])
  for x,t in((22,'SEA WALL'),(56,'JETS'),(409,'JETS'),(449,'SEA WALL')): o+=S.text(x+4,S.Y(302),t,11,p['txt'],p['ink'],-90)
  return o+title(k,226,S.Y(236),36)
back=lambda k:title(k,640,118,150,-2)+S.text(640,170,'A TITAN. A STEEL COPY. A CITY IN BETWEEN.',27,P[k]['txt'],P[k]['ink'],-2,None,.3,1)+f'<rect x="6" y="6" width="988" height="548" fill="none" stroke="{P[k]["ink"]}" stroke-width="12"/>'
def apron(k):
  p=P[k];f=dict(fill=p['ink'],ink=p['txt'],accent=p['ring'],size=13.5);return title(k,474,88,70,-2)+S.card(18,16,286,84,'WAKE IT UP',['Two ramps find a rival. Fight it from the docks.','Break the tower, wake the machine, take the bridge.'],p,**f)+S.card(644,16,286,84,'RULE THE CITY',['Allies come on the launch button.','Four rivals and five goals bring the black tide.'],p,**f)
ramps=lambda k:''.join(S.text(x+16,330,t,46,P[k]['t1'],P[k]['ink'],-90,None,.34,4) for x,t in((50,'NIGHT TRAIN'),(150,'THE BRIDGE')))
PLATES=[[[4, 500], [46, 500], [57, 530], [60, 640], [57, 690], [8, 838], [4, 838]], [[398, 775], [430, 793], [471, 912], [471, 692], [455, 725], [420, 745], [380, 736], [352, 703]], [[400, 656], [409, 684], [423, 690], [431, 676], [431, 556], [413, 549], [425, 574], [425, 608], [406, 627]], [[152, 872], [204, 872], [206, 938], [264, 940], [262, 1005], [232, 1054], [205, 1084], [158, 1036]], [[4, 1000], [60, 1110], [150, 1164], [4, 1164]], [[510, 1000], [456, 1106], [370, 1164], [510, 1164]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:f'<path id="q" d="M24,100 A76,76 0 0 1 176,100" fill="none"/><text font-family="bangers" font-size="30" fill="{P[k]["t1"]}" stroke="{P[k]["ink"]}" stroke-width="8" paint-order="stroke" text-anchor="middle" letter-spacing="2"><textPath href="#q" startOffset="50%">WHIRLPOOL</textPath></text>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,200,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
