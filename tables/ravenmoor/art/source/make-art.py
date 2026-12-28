"""Lettering for Ravenmoor. usage: make-art.py <backdrops> <out>"""
import os,sys,math
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#0a2226',ink='#010809',dark='#e8d8b0',red='#d89a48',ring='#c89040',txt='#e8f4e8',gold='#ffd890',edge='#c89040',t=('#fff6d8','#e0a850','#7a4a14')),'b':dict(paper='#1c0a0e',ink='#080204',dark='#f0d8b0',red='#e8a848',ring='#d89a38',txt='#fff0d8',gold='#ffe0a0',edge='#d89a38',t=('#fff8e0','#f0b048','#8a3a10')),'c':dict(paper='#0c1028',ink='#02030a',dark='#d8e0ff',red='#a8b8f0',ring='#a8b0d0',txt='#eef0ff',gold='#ffffff',edge='#a8b0d0',t=('#ffffff','#b0bce8','#4a5a9a'))}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'cinzel','im-fell-english-sc')
def title(k,x,y,size):
  p=P[k];a,b,c=p['t'];g=f't{int(size)}{k}'
  L=f'<defs><linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="{a}"/><stop offset=".55" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></linearGradient></defs>';w=size*4.0
  ln=''.join(f'<path d="M{x+s*size*.5},{y+size*.36} C{x+s*w*.5},{y+size*.22} {x+s*w*.75},{y+size*.44} {x+s*w*.98},{y+size*.18}" fill="none" stroke="{b}" stroke-width="{size*.018}"/><circle cx="{x+s*w*.99}" cy="{y+size*.17}" r="{size*.035}" fill="{b}"/>' for s in(-1,1))
  return L+S.text(x,y,'RAVENMOOR',size,p['ink'],p['ink'],0,S.tf,.12,size*.09)+S.text(x,y,'RAVENMOOR',size,f'url(#{g})',None,0,S.tf,0,size*.09)+ln+f'<path d="M{x},{y+size*.24} l{size*.09},{size*.12} l{-size*.09},{size*.12} l{-size*.09},{-size*.12} z" fill="{b}"/>'
def arch(x,y,w,h,c,sw=1): return f'<path d="M{x-w/2},{y+h/2} V{y-h*.1} Q{x-w/2},{y-h*.42} {x},{y-h/2} Q{x+w/2},{y-h*.42} {x+w/2},{y-h*.1} V{y+h/2}" fill="none" stroke="{c}" stroke-width="{sw}"/>'
def playfield(k):
  p=P[k];g=p['ring'];o='';cx,cy=232,S.Y(562)
  for r,w in((84,1.6),(80,.6),(62,.7),(24,.9)): o+=f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{g}" stroke-width="{w}"/>'
  q=lambda r,a:(cx+r*math.cos(a),cy+r*math.sin(a))
  for n,s in((7,3),(7,2)): v=[q(62,-math.pi/2+i*s*2*math.pi/n) for i in range(n)];o+='<polygon points="'+' '.join(f'{x:.1f},{y:.1f}' for x,y in v)+f'" fill="none" stroke="{g}" stroke-width=".7" opacity=".8"/>'
  for i in range(48): a=i*math.pi/24;(x,y),(u,v)=q(80,a),q(76 if i%4 else 71,a);o+=f'<path d="M{x:.1f},{y:.1f} L{u:.1f},{v:.1f}" stroke="{g}" stroke-width=".7"/>'
  o+=f'<path d="M70,{S.Y(130)} V{S.Y(384)} A162,74 0 0 1 394,{S.Y(384)} V{S.Y(130)}" fill="none" stroke="{p["ink"]}" stroke-width="5"/><path d="M70,{S.Y(130)} V{S.Y(384)} A162,74 0 0 1 394,{S.Y(384)} V{S.Y(130)}" fill="none" stroke="{g}" stroke-width="1.8"/><path d="M75,{S.Y(130)} V{S.Y(382)} A157,69 0 0 1 389,{S.Y(382)} V{S.Y(130)}" fill="none" stroke="{g}" stroke-width=".6"/>'
  for l in S.lamps:
    if l['id'].startswith('floor'): o+=f'<rect x="{l["pos"][0]-15}" y="{S.Y(l["pos"][1])-15}" width="30" height="37" fill="{p["ink"]}" opacity=".55"/>'+arch(l['pos'][0],S.Y(l['pos'][1])+3,30,40,g,1)
  o+=S.rings(p)
  o+=S.names(p,[(108,664,'Bell tower',12,-76,'gold'),(144,794,'Cloister',12,-68,'txt'),(189,812,'Warden',10,0,'gold'),(230,858,'Gallery',11,-86,'txt'),(279,872,'The hall',12,-88,'gold'),(334,866,'The stairs',12,-84,'txt'),(398,812,'Cloister',12,-104,'txt'),(392,526,'Library',12,-45,'gold'),(444,634,'Clock',11,0,'txt'),(118,512,'Runes',11,70,'txt'),(176,684,'Candles',9,-80,'txt'),(457,436,'Great bell',9,0,'txt'),(232,646,'Raven, watch over us',9,0,'gold')])
  o+=S.text(232,S.Y(494),'Six trials',11,p['gold'],p['ink'],0,None,.3,1)
  for x,t in((22,'M'),(56,'O'),(409,'O'),(449,'R')): o+=arch(x,S.Y(330),26,86,g,1.1)+S.text(x,S.Y(304),t,22,p['gold'],p['ink'],0,S.tf,.22)
  return o+title(k,232,S.Y(238),23)
back=lambda k:title(k,500,440,92)+S.text(500,500,'Six trials. One winter. The door only opens inwards.',25,P[k]['txt'],P[k]['ink'],0,None,.3,1.5)+''.join(f'<rect x="{d}" y="{d}" width="{1000-2*d}" height="{560-2*d}" fill="none" stroke="{P[k][c]}" stroke-width="{w}"/>' for d,c,w in((5,'ink',10),(14,'ring',2),(19,'ring',.7)))
def apron(k):
  p=P[k];f=dict(fill=p['paper'],ink=p['dark'],accent=p['ring'],size=12.5);return title(k,474,70,37)+S.card(18,14,286,88,'The trials',['The library starts a trial. Spin the clock for more.','Climb to four places and the stairs wake up.'],p,**f)+S.card(644,14,286,88,'The reckoning',['Trials, stairs, brew, warden and raven cup.','When all five shine, go to the hall.'],p,**f)
ramps=lambda k:''.join(S.text(x+15,330,t,38,P[k]['gold'],P[k]['ink'],-90,S.tf,.2,5) for x,t in((50,'BELL TOWER'),(150,'GALLERY'),(250,'THE STAIRS')))
PLATES=[[[4, 470], [44, 470], [66, 560], [80, 626], [60, 700], [50, 800], [40, 930], [4, 930]], [[122, 898], [166, 812], [170, 867], [204, 867], [204, 940], [160, 985], [92, 958]], [[422, 696], [472, 670], [472, 912], [451, 846], [424, 760]], [[366, 587], [398, 607], [416, 640], [416, 612], [412, 558], [385, 532]], [[510, 1000], [456, 1106], [370, 1164], [510, 1164]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:f'<circle cx="100" cy="100" r="94" fill="none" stroke="{P[k]["ring"]}" stroke-width="3"/><circle cx="100" cy="100" r="88" fill="none" stroke="{P[k]["ring"]}" stroke-width="1"/>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,300,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
