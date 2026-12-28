"""Lettering for Broken Fence. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#f4c010',ink='#14100c',dark='#14100c',red='#c01810',ring='#f4c010',txt='#ffffff',gold='#ffe040',edge='#f4c010'),'b':dict(paper='#e8b010',ink='#02060a',dark='#0a0a0c',red='#c82018',ring='#e8b010',txt='#e8f8ff',gold='#ffd840',edge='#e8b010'),'c':dict(paper='#ffc028',ink='#1c0804',dark='#1c0c08',red='#a81810',ring='#ffc028',txt='#fff4d8',gold='#ffe060',edge='#ffc028')}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'black-ops-one','oswald',weights={'oswald':600})
def title(k,x,y,size,plate=False):
  p=P[k];a='BROKEN';b='FENCE';o=''
  if not plate: o+=S.text(x+size*.05,y+size*.07,a+' '+b,size,p['ink'],p['ink'],0,S.tf,.30,size*.02)
  o+=S.text(x,y,a+' '+b,size,p['ink'] if plate else p['paper'],None if plate else p['red'],0,S.tf,.16,size*.02)
  # a crack through the letters
  w=size*3.7;c=p['paper'] if plate else p['ink'];pts=[(-.98,-.30),(-.62,-.46),(-.40,-.28),(-.12,-.44),(.10,-.24),(.36,-.42),(.60,-.26),(.98,-.40)];o+='<polyline points="'+' '.join(f'{x+u*w:.1f},{y+v*size:.1f}' for u,v in pts)+f'" fill="none" stroke="{c}" stroke-width="{size*.035}"/>';return o
def diamond(x,y,r,p,c): return f'<rect x="{x-r}" y="{y-r}" width="{2*r}" height="{2*r}" rx="3" transform="rotate(45 {x} {y})" fill="{p["ink"]}"/><rect x="{x-r+1.8}" y="{y-r+1.8}" width="{2*r-3.6}" height="{2*r-3.6}" rx="2" transform="rotate(45 {x} {y})" fill="{c}"/>'
def playfield(k):
  p=P[k];o='';pos={l['id']:(l['pos'][0],S.Y(l['pos'][1])) for l in S.lamps}
  # the road between the eight pens, and a warning sign at each
  ring=[pos[f'animal{i}'] for i in(1,3,5,7,8,6,4,2)];d='M'+' L'.join(f'{x},{y}' for x,y in ring)+' Z'
  for c,w,da in((p['ink'],7,''),(p['txt'],4.6,''),(p['red'],1.2,'5 4')): o+=f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round"'+(f' stroke-dasharray="{da}"' if da else '')+'/>'
  for i in range(1,9): x,y=pos[f'animal{i}'];o+=diamond(x,y,17,p,p['paper'])
  for i in range(1,4): x,y=pos[f'key{i}'];o+=diamond(x,y,12.5,p,p['red'])
  o+=S.rings(p)
  o+=S.names(p,[(56,614,'CONTROL ROOM',10,-68,'gold'),(94,614,'THE PEN',11,-80,'txt'),(158,800,'',9,0,'txt'),(140,872,'THE NEST',11,-78,'gold'),(214,940,'DYNAMO',11,-88,'txt'),(284,842,'JEEP',11,0,'gold'),(386,830,'LONGNECK VALLEY',11,-76,'txt'),(434,812,'PERIMETER',10,-80,'txt'),(424,646,'CLIFF ROAD',9,-72,'gold'),(352,920,'VOLCANO',9,0,'txt'),(232,452,'',12,0,'txt')])
  o+=S.text(232,S.Y(456),'EIGHT ARE OUT',13,p['gold'],p['ink'],0,None,.35,1)+S.text(232,S.Y(440),'DO NOT LEAVE THE VEHICLE',7.5,p['txt'],p['ink'],0,None,.35,.6)
  for x,t in((22,'GATES'),(56,'STAFF'),(409,'STAFF'),(449,'GATES')): o+=S.text(x+4,S.Y(300),t,11,p['txt'],p['ink'],-90,None,.35,1)
  return o
back=lambda k:title(k,610,96,92)+S.text(610,134,'THE STORM TOOK THE POWER. EIGHT ANIMALS TOOK THE FENCE.',21,P[k]['txt'],P[k]['ink'],0,None,.32,.6)+f'<rect x="6" y="6" width="988" height="548" fill="none" stroke="{P[k]["ink"]}" stroke-width="12"/>'
def apron(k):
  p=P[k];f=dict(fill=p['paper'],ink=p['dark'],accent=p['red'],size=11.5);return title(k,474,68,31,True)+S.card(18,16,286,84,'ON DUTY',['White arrows spell KEY. The key opens a pen gate.','Find the rangers, set the traps, catch the animal.'],p,**f)+S.card(644,16,286,84,'OFF THE ISLAND',['Animals, queen, pack, control and boat:','when all five shine, go to the nest and run.'],p,**f)
ramps=lambda k:''.join(S.text(x+16,330,t,40,P[k]['gold'],P[k]['ink'],-90,S.tf,.3,3) for x,t in((50,'THE NEST'),(150,'WATCHTOWER'),(250,'VALLEY'),(350,'CLIFF ROAD')))
PLATES=[[[4, 1160], [4, 1050], [30, 1094], [80, 1144], [130, 1162]], [[510, 1160], [510, 1060], [486, 1104], [430, 1148], [380, 1162]], [[66, 996], [76, 952], [110, 908], [114, 960], [100, 1030], [106, 1066], [84, 1050]], [[184, 1036], [206, 1068], [236, 1088], [262, 1085], [170, 1098], [165, 1060]], [[434, 566], [456, 618], [472, 618], [472, 460], [441, 476], [431, 520]], [[5, 560], [28, 517], [36, 484], [5, 484]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:f'<circle cx="100" cy="100" r="92" fill="none" stroke="{P[k]["ink"]}" stroke-width="8"/>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,400,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
