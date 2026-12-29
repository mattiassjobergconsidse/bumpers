"""Lettering for Ash County. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#f4e6bc',ink='#101c3c',dark='#101c3c',red='#c02818',ring='#f8c82a',txt='#fff8e0',gold='#ffd840',edge='#101c3c',sign='#1c6a4a',onsign='#fffbe8'),'b':dict(paper='#04180c',ink='#010a05',dark='#8affb0',red='#4aff8a',ring='#4aff8a',txt='#c8ffd8',gold='#8affb0',edge='#4aff8a',sign='#04200f',onsign='#a8ffc4'),'c':dict(paper='#e8c890',ink='#1c0c08',dark='#2c1008',red='#a01c10',ring='#ffb040',txt='#fff0d0',gold='#ffd060',edge='#1c0c08',sign='#5a2410',onsign='#ffe8b8')}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'lobster','overpass',weights={'overpass':800})
def sign(k,x,y,w,h,rot=-3):
  """a county sign beside the road, with the number of people put right by hand"""
  p=P[k];z=w/100;o=f'<g transform="rotate({rot} {x} {y})"><rect x="{x-w/2-2*z*.6}" y="{y-h/2-2*z*.6}" width="{w+2.4*z}" height="{h+2.4*z}" rx="{5*z}" fill="{p["ink"]}"/><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{4.4*z}" fill="{p["sign"]}"/><rect x="{x-w/2+1.6*z}" y="{y-h/2+1.6*z}" width="{w-3.2*z}" height="{h-3.2*z}" rx="{3*z}" fill="none" stroke="{p["onsign"]}" stroke-width="{.9*z}"/>'
  o+=S.text(x,y-h*.02,'ASH COUNTY',13.2*z,p['onsign'],None,0,None,0,.3*z)+S.text(x-9*z,y+h*.30,'POPULATION 41,208',5.2*z,p['onsign'],None,0,None,0,.2*z)+f'<line x1="{x+8*z}" y1="{y+h*.25}" x2="{x+22*z}" y2="{y+h*.22}" stroke="{p["red"] if k!="b" else p["onsign"]}" stroke-width="{1.3*z}"/>'+S.text(x+34*z,y+h*.33,'three',8*z,p['gold'] if k!='b' else p['onsign'],None,-5,S.tf,0,0)
  for u,v in((-w/2+4*z,-h/2+4*z),(w/2-4*z,-h/2+4*z),(-w/2+4*z,h/2-4*z),(w/2-4*z,h/2-4*z)): o+=f'<circle cx="{x+u}" cy="{y+v}" r="{.9*z}" fill="{p["ink"]}"/>'
  for u,v,r in((-34,-12,1.5),(41,6,1.8),(12,13,1.2)): o+=f'<circle cx="{x+u*z}" cy="{y+v*z*h/w*2.2}" r="{r*1.7*z}" fill="{p["onsign"]}" opacity=".8"/><circle cx="{x+u*z}" cy="{y+v*z*h/w*2.2}" r="{r*z}" fill="{p["ink"]}"/>'
  return o+'</g>'
def tag(x,y,w,h,t,size,p,fill='paper',ink='dark',rot=0,font=None): return f'<g transform="rotate({rot} {x} {y})"><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="3" fill="{p[fill]}" stroke="{p["ink"]}" stroke-width="2.2"/>'+S.text(x,y+size*.36,t,size,p[ink],None,0,font,0,.2)+'</g>'
def playfield(k):
  p=P[k];o=S.rings(p,False);sc=lambda x,y,t,z,c='gold',r=0:S.text(x,S.Y(y),t,z,p[c],p['ink'],r,S.tf,.28,0)
  o+=tag(196,S.Y(642),46,12,'QUESTS',8.6,p,'red' if k!='b' else 'paper','txt')+tag(372,S.Y(642),46,12,'QUESTS',8.6,p,'red' if k!='b' else 'paper','txt')
  o+=sc(283,408,'Side Jobs',15)+sc(209,421,'Battery',9.5,'txt')+sc(266,713,'Big Cap',11,'txt')
  o+=sc(176,390,'Atom Fizz',11.5)+sc(405,417,'Atom Fizz',11.5)+S.text(413,S.Y(511),'LOAD',7.5,p['txt'],p['ink'],0,None,.35)
  for x,y,t,a in((258,283,'TEX','middle'),(222,247,'NURSE','middle'),(295,247,'MEAT','middle'),(258,180,'BUTLER','middle')): o+=S.text(x,S.Y(y),t,7.4,p['txt'],p['ink'],0,None,.35)
  o+=S.names(p,[(228,930,'',9,0,'gold'),])
  for x,t in((26,'YOU FIRST'),(66,'THIS WAY'),(405,'THIS WAY'),(445,'YOU FIRST')): o+=S.text(x+4,S.Y(330),t,10.5,p['gold'],p['ink'],-90,None,.3,.5)
  o+=tag(60,S.Y(48),92,15,'SHE FIXES EVERYTHING',7.6,p)+tag(412,S.Y(48),92,15,'BUY NOW. PAY NEVER.',7.6,p)
  o+=S.text(258,S.Y(106),'Stay indoors!',15,p['gold'],p['ink'],0,S.tf,.25,0)
  return o
back=lambda k:sign(k,255,82,400,104,-3)+tag(270,154,330,17,'THE BOMBS FELL ON A TUESDAY. THE ADVERTS ARE STILL RUNNING.',9,P[k],'paper','dark',-3)
def apron(k):
  p=P[k];f=dict(fill=p['paper'],ink=p['dark'],accent=p['red'],size=10);return sign(k,474,57,190,50,0)+S.card(18,14,270,84,'KEEP CALM',['Fill the food box, then ask at the depot.','Five letters open the hatch. Jump in.'],p,**f)+S.card(660,14,270,84,'KEEP SMILING',['Four wounds wake Bertha. Do not wake Bertha.','Launch button fires, buys and asks for help.'],p,**f)
def ramps(k):
  p=P[k];return ''.join(f'<rect x="{x-24}" y="440" width="48" height="170" rx="5" fill="{p["paper"]}" stroke="{p["ink"]}" stroke-width="4"/>'+S.text(x+10,525,t,27,p['red'],None,-90,None,0,0) for x,t in((50,'STAIRS'),(150,'RADIO'),(250,'BACK WAY'),(350,'OVERPASS')))
PLATES=[[[4, 1160], [4, 1050], [30, 1094], [80, 1144], [130, 1162]], [[510, 1160], [510, 1060], [486, 1104], [430, 1148], [380, 1162]], [[9, 434], [66, 446], [120, 482], [122, 500], [102, 552], [96, 610], [60, 700], [9, 760]], [[449, 740], [464, 700], [464, 655], [446, 612], [450, 480], [440, 452], [471, 426], [471, 790]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:S.text(100,106,'ATOM',20,P[k]['red'],None,0,None,0,.2)
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,400,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
