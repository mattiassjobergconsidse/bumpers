"""Lettering for Ghoul House. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#f0e8ff',ink='#08040f',dark='#1c0c44',red='#c81060',ring='#c8a0ff',txt='#ffffff',gold='#d0ff5a',edge='#2ad0e0',title='#c8ff3a',back='#c81060'),'b':dict(paper='#f0f0f0',ink='#030303',dark='#101010',red='#b80c14',ring='#e8e8ec',txt='#ffffff',gold='#ffffff',edge='#c01018',title='#f8f8f8',back='#c01018'),'c':dict(paper='#fff0c8',ink='#060a08',dark='#1c0830',red='#c8400c',ring='#ffb01c',txt='#ffffff',gold='#e0ff6a',edge='#ffa02a',title='#ffa01c',back='#4a1470')}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'butcherman','jolly-lodger')
def title(k,x,y,size):
  p=P[k];o=''
  for d in range(9,0,-1): o+=S.text(x+d*size*.012,y+d*size*.014,'GHOUL HOUSE',size,p['back'],p['ink'] if d==9 else p['back'],0,S.tf,.17 if d==9 else .10,size*.02)
  return o+S.text(x,y,'GHOUL HOUSE',size,p['title'],p['ink'],0,S.tf,.11,size*.02)
def tag(x,y,w,h,t,size,p,fill='paper',ink='dark',rot=0): return f'<g transform="rotate({rot} {x} {y})"><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="2" fill="{p[fill]}" stroke="{p["ink"]}" stroke-width="2"/>'+S.text(x,y+size*.34,t,size,p[ink])+'</g>'
def playfield(k):
  p=P[k];o=S.rings(p,False)
  o+=S.text(221,S.Y(586.5),'THE EMBALMER',12,p['ink'],None,0,None,0,.8)
  for y,t in((436.6,'150'),(462,'325'),(486.4,'525'),(514.8,'750'),(543.1,'1000')): o+=S.text(187.5,S.Y(y)+3.4,t,9.5,p['ink'],None,0,None,0,0)
  o+=S.text(225,S.Y(392),'FAMILY EVICTIONS',11.5,p['ink'],None,0,None,0,.6)+S.text(226,S.Y(322.5),'FILMS SEEN',9.5,p['gold'],p['ink'],0,None,.25,.8)
  for (u,v),t in zip(((157,556.8),(159,535.3),(158.5,514.8),(156,492.3),(151,470.8)),('PHONE','RAY','DAGGER','LAB','KEY')): o+=S.text(u,S.Y(v)+4.5,t,11,p['ink'],None,0,None,0,.1)
  o+=S.names(p,[(97,574,'OPEN IT',11,0,'gold'),(318,466,'GARGOYLE GAUGE',11,-22,'gold'),(122,414,'',10,0,'txt'),(384,557,'THE',0.1,0,'txt'),(66,752,'HEARSE',13,-13,'txt'),(222,850,'',12,0,'txt'),(290,752,'MATINEE',12,18,'txt'),(330,650,'CRYPT',13,16,'gold'),(440,660,'HEARSE',12,-72,'txt')])
  for x,t in((26,'PALM READER'),(66,'HAUNTED'),(389,'HAUNTED'),(424,'REFUND')): o+=S.text(x+4,S.Y(312),t,14,p['gold'],p['ink'],-90,None,.3,.8)
  o+=tag(58,S.Y(118),92,15,'AIM FOR ONCE, DARLING',9.5,p)+tag(398,S.Y(104),92,15,'NO REFUNDS. NO EXITS.',9.5,p)+S.text(226,S.Y(86),'THE END?',18,p['gold'],p['ink'],0,S.tf,.25,.5)
  return o
back=lambda k:title(k,470,82,88)+tag(470,108,470,20,'MADAME MORGUE PRESENTS A NIGHT OF VERY BAD FILMS. NOBODY LEAVES EARLY.',17,P[k],'back','paper')
def apron(k):
  p=P[k];f=dict(fill=p['paper'],ink=p['dark'],accent=p['red'],size=14);return title(k,474,68,40)+S.card(18,14,270,84,'HOUSE RULES',['Flippers choose a film, the stairs start it.','Finish four, and the final reel is yours.'],p,**f)+S.card(660,14,270,84,'FOR SALE',['Seven tasks set the price. Start in the cellar,','then hit the sign. Relatives not included.'],p,**f)
ramps=lambda k:''.join(f'<rect x="{x-32}" y="506" width="64" height="118" fill="{P[k]["paper"]}" stroke="{P[k]["ink"]}" stroke-width="3"/>'+S.text(x+11,566,t,30,P[k]['red'],None,-90,None,0,1) for x,t in((50,'DRIVE-IN'),(250,'MATINEE')))
PLATES=[[[4, 1160], [4, 1050], [30, 1094], [80, 1144], [130, 1162]], [[510, 1160], [510, 1060], [486, 1104], [430, 1148], [380, 1162]], [[9, 424], [46, 436], [70, 474], [74, 592], [50, 676], [9, 872]], [[411, 594], [438, 584], [468, 664], [470, 446], [431, 466], [417, 545]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')+S.text(49,S.Y(640),'OPEN THE TRUNK',9,P[k]['gold'],P[k]['ink'],-90,None,.3,.4)
cap=lambda k:f'<circle cx="100" cy="100" r="93" fill="none" stroke="{P[k]["ink"]}" stroke-width="9"/>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,300,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
