"""Lettering for Red Water. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#f0e2bc',ink='#03141a',dark='#1c1008',red='#c8201c',ring='#f0e2bc',txt='#fff4d8',gold='#ffc83a',edge='#e8d8b0'),'b':dict(paper='#fbf2d8',ink='#2a1c10',dark='#2a1c10',red='#b0301c',ring='#fbf2d8',txt='#fffaf0',gold='#fffaf0',edge='#b0301c'),'c':dict(paper='#0a1c44',ink='#01030a',dark='#b8f0ff',red='#ff3a7a',ring='#7affe8',txt='#d8fff8',gold='#ffe27a',edge='#3af0d8')}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'anton','bebas-neue')
def playfield(k):
  p=P[k];o=S.rings(p)
  o+=S.names(p,[(104,742,'THE BAY',11,-68,'txt'),(150,806,'THE WAVE',11,-72,'txt'),(186,802,'BAIT',10,0,'txt'),(217,872,'THE PIER',11,-86,'txt'),(283,826,'SHARK CAGE',10,0,'txt'),(367,856,'THE LINE',11,-88,'txt'),(424,868,'GANGWAY',11,-76,'txt'),(66,690,'CHANNEL',10,4,'txt'),(100,588,'SONAR',11,-88,'gold'),(400,628,'HARBOUR GATE',9,0,'txt'),(320,742,'IT IS HERE',10,0,'red'),(356,612,'LIFE RING',8,0,'txt')])
  for x,t in((22,'LIFE RING'),(56,'HARPOON'),(409,'HARPOON'),(449,'LIFE RING')): o+=S.text(x+3.5,S.Y(300),t,10,p['txt'],p['ink'],-90)
  return o
back=lambda k:S.title(640,96,88,'RED WATER',P[k]['red'],P[k]['ink'] if k!='b' else '#fbf2d8',P[k]['paper'] if k=='a' else None,.05)+S.text(640,128,'THE SEASON HAS OPENED. SO HAS THE WATER.',21,P[k]['txt'] if k!='b' else P[k]['ink'],P[k]['ink'] if k!='b' else '#fbf2d8',0,None,.4,1)+f'<rect x="7" y="7" width="986" height="546" fill="none" stroke="{P[k]["ink"]}" stroke-width="14"/>'
def apron(k):
  p=P[k];return S.title(474,82,64,'RED WATER',p['red'],p['ink'],p['paper'] if k!='c' else None)+S.card(24,20,280,78,'BEFORE THE SEASON',['Bait it. Shoot the lit beaches. Hit the fin.','Hooked? The ramps start multiball.'],p,size=13)+S.card(644,20,280,78,'AFTER THE SEASON',['Attacks, shark, bounties, regatta and gear','light the last hunt under the pier.'],p,size=13)
def ramps(k): return ''.join(S.text(x+13,330,t,38,P[k]['paper'] if k!='c' else P[k]['txt'],P[k]['ink'],-90,None,.3,3) for x,t in((50,'THE WAVE'),(150,'THE PIER'),(250,'GANGWAY')))
PLATES=[[(62,474),(58,621),(101,642),(112,541),(82,478)],[(474,634),(418,591),(418,502),(440,470),(474,458)],[(256,1100),(330,1034),(404,1034),(404,1160),(256,1160)],[(464,908),(508,852),(508,1160),(464,1160)],[(244,892),(244,862),(264,846),(300,846),(318,862),(318,892)]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:f'<path id="q" d="M24,100 A76,76 0 0 1 176,100" fill="none"/><text font-family="bebas-neue" font-size="27" fill="{P[k]["txt"]}" stroke="{P[k]["ink"]}" stroke-width="6" paint-order="stroke" text-anchor="middle" letter-spacing="2"><textPath href="#q" startOffset="50%">STAY CLOSE</textPath></text>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,300,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
