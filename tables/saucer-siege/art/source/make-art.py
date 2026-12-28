"""Lettering for Saucer Siege. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#f4ecd0',ink='#08080c',dark='#14141c',red='#c8140c',ring='#f8c018',txt='#ffffff',gold='#ffd838',edge='#f8c018',lo='#f07010',side='#6a0804'),'b':dict(paper='#0c1828',ink='#010206',dark='#c8ffb0',red='#6ae02a',ring='#7aff3a',txt='#e8ffe0',gold='#b8ff6a',edge='#6ae02a',lo='#2aa03a',side='#043014'),'c':dict(paper='#ffe8b0',ink='#0c0202',dark='#2c0808',red='#a80c14',ring='#ffc828',txt='#fff8e0',gold='#ffe060',edge='#ffb818',lo='#e83808',side='#4a0408')}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'bungee','staatliches')
def word(t,cx,y,W,H,p,k,arch=.45,depth=9):
  """drive-in letters: tall at the ends, low in the middle, with a deep side"""
  n=len(t);cell=W/n;o='';L=[]
  for i,ch in enumerate(t):
    u=(i+.5)/n*2-1;h=H*(1-arch*(1-u*u));L.append((ch,cx-W/2+cell*(i+.5),h))
  f=lambda ch,x,h,dx,dy,fill,st,sw:f'<g transform="translate({x+dx:.1f} {y+dy:.1f}) scale({cell/72*.98 if ch!="I" else cell/72*.98:.3f} {h/72:.3f})"><text x="0" y="0" text-anchor="middle" font-family="bungee" font-size="100" fill="{fill}"'+(f' stroke="{st}" stroke-width="{sw}" stroke-linejoin="round" paint-order="stroke"' if st else '')+f'>{ch}</text></g>'
  for d in range(depth,-1,-1):
    for ch,x,h in L: o+=f(ch,x,h,-(x-cx)/W*d*1.6,d*1.1,p['side'] if d else p['gold'],p['ink'] if d in(depth,) else p['side'] if d else p['gold'],16 if d==depth else 9)
  g=f'gr{k}{t[0]}{int(W)}';o+=f'<defs><linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["red"]}"/><stop offset=".55" stop-color="{p["red"]}"/><stop offset="1" stop-color="{p["lo"]}"/></linearGradient></defs>'
  for ch,x,h in L: o+=f(ch,x,h,0,0,f'url(#{g})',p['ink'],4)
  return o
def title(k,x,y,W,H): p=P[k];return word('SAUCER',x,y,W,H,p,k)+word('SIEGE',x,y+H*1.02,W*.86,H*.92,p,k)
def playfield(k):
  p=P[k];o=''
  # a round porthole behind the word lamps
  o+=S.rings(p,False)
  o+=S.names(p,[(29,846,'SEARCHLIGHT',11,-82,'txt'),(462,836,'THUNDER RUN',11,80,'txt'),(249,756,'SAUCER RAID',15,0,'gold'),(249,797,'BREAK THE SHIELD',10,0,'txt'),(340,1140,'SKILL SHOT',11,0,'gold')])
  o+=S.text(232,S.Y(258),'SIX WAYS TO WIN A WAR',10,p['txt'],p['ink'],0,None,.35,.6)
  for x in(22,56,409,449): o+=S.text(x+4,S.Y(306),'SECRET',11.5,p['gold'],p['ink'],-90,None,.35,1)
  o+=S.text(66,S.Y(96),'WATCH THE SKIES',14,p['gold'],p['ink'],0,None,.3,.6)+S.text(414,S.Y(96),'HIDE THE CAR',14,p['gold'],p['ink'],0,None,.3,.6)
  return o
back=lambda k:title(k,390,92,500,64)+S.text(390,184,'THEY CAME FOR OUR CITIES. THEY STAYED FOR THE PARKING.',18,P[k]['txt'],P[k]['ink'],0,None,.32,.8)+f'<rect x="6" y="6" width="988" height="548" fill="none" stroke="{P[k]["ink"]}" stroke-width="12"/>'
def apron(k):
  p=P[k];f=dict(fill=p['paper'],ink=p['dark'],accent=p['red'],size=11.5);return title(k,474,46,250,32)+S.card(18,14,270,84,'CIVIL DEFENCE',['Three hits bring down the shield.','Then sink the ball in the saucer. Five times.'],p,**f)+S.card(660,14,270,84,'IN CASE OF INVASION',['Launch button drops an H-bomb on an invader.','Stand clear. Bill the neighbours.'],p,**f)
ramps=lambda k:''.join(S.text(x+13,330,t,34,P[k]['txt'],P[k]['ink'],-90,S.tf,.3,2) for x,t in((50,'SKY HOOK'),(150,'LOCK'),(250,'ROCKET ROAD')))
PLATES=[[[4, 440], [50, 477], [68, 570], [36, 628], [12, 770], [4, 770]], [[472, 448], [419, 499], [406, 571], [431, 642], [464, 760], [472, 760]], [[178, 850], [202, 850], [226, 902], [226, 938], [178, 938]], [[298, 850], [322, 850], [330, 884], [330, 904], [273, 928], [273, 902]], [[4, 1000], [60, 1110], [150, 1164], [4, 1164]], [[510, 1000], [456, 1106], [370, 1164], [510, 1164]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:f'<circle cx="100" cy="100" r="92" fill="none" stroke="{P[k]["ink"]}" stroke-width="8"/>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,300,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
