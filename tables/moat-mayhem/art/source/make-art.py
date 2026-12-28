"""Lettering for Moat Mayhem. usage: make-art.py <backdrops> <out>"""
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(HERE,'../../../../tools/paint'))
from lettering import Sheet
P={'a':dict(paper='#f4dca0',ink='#0a0410',dark='#1c0a10',red='#c01420',ring='#ffb52a',txt='#fff0c8',gold='#ffd060',edge='#ffb52a',r=('#ffb0a0','#e01c20','#6a0410'),b=('#f0fbff','#4a90f0','#0c1c6a')),'b':dict(paper='#f4f8fa',ink='#101c28',dark='#14283a',red='#9a1428',ring='#e0a838',txt='#ffffff',gold='#ffe08a',edge='#d8a030',r=('#ffd0c8','#c01c34','#4a0818'),b=('#ffffff','#5aa8c8','#1c4a6a')),'c':dict(paper='#ecc88a',ink='#050104',dark='#1a0406',red='#ff3a20',ring='#d8902a',txt='#ffdca8',gold='#ffb84a',edge='#d8902a',r=('#ffd0a0','#f02a14','#4a0408'),b=('#fff0d0','#e0a048','#5a2408'))}
S=Sheet(os.path.join(HERE,'../../table.json'),sys.argv[1],P,'pirata-one','almendra',weights={'almendra':700})
def word(k,x,y,t,size,which,rot=0,anchor='middle'):
  p=P[k];c=p[which];g=f'{which}{int(size)}{k}{len(t)}'
  return f'<defs><linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset=".08" stop-color="{c[0]}"/><stop offset=".5" stop-color="{c[1]}"/><stop offset=".95" stop-color="{c[2]}"/></linearGradient></defs>'+S.text(x+size*.04,y+size*.06,t,size,p['ink'],p['ink'],rot,S.tf,.26,size*.02,anchor)+S.text(x,y,t,size,p['gold'],p['gold'],rot,S.tf,.17,size*.02,anchor)+S.text(x,y,t,size,p['ink'],p['ink'],rot,S.tf,.085,size*.02,anchor)+S.text(x,y,t,size,f'url(#{g})',None,rot,S.tf,0,size*.02,anchor)
title=lambda k,x,y,size:word(k,x-size*.12,y,'Moat',size,'r',0,'end')+word(k,x+size*.12,y,'Mayhem',size,'b',0,'start')
def playfield(k):
  p=P[k];o=S.rings(p)
  o+=S.names(p,[(104,612,'Siege engine',10,-45,'gold'),(114,730,'The charge',9,-70,'txt'),(147,800,'The uprising',11,-82,'gold'),(190,792,'Dungeon',9,0,'txt'),(240,868,'The castle',10,0,'gold'),(293,792,'Witch',9,0,'txt'),(352,800,'Dragonfire',11,-97,'gold'),(392,728,'The charge',9,-110,'txt'),(396,524,'Feed it',9,82,'txt'),(28,508,'Feed it',9,-78,'txt')])
  o+=S.text(240,S.Y(616),'Six castles must fall',13.5,p['dark'],None,0,None,0,.3)
  for x,t in((22,'M'),(56,'O'),(409,'A'),(449,'T')): o+=S.text(x,S.Y(306),t,25,p['gold'],p['ink'],0,None,.25)
  return o+title(k,214,S.Y(160)+14,30) if 0 else o
back=lambda k:title(k,505,138,150)+S.text(500,176,'Six castles. One king. No survivors expected.',25,P[k]['txt'],P[k]['ink'],0,None,.3,1)+f'<rect x="6" y="6" width="988" height="548" fill="none" stroke="{P[k]["ink"]}" stroke-width="12"/>'
def apron(k):
  p=P[k];f=dict(fill=p['paper'],ink=p['dark'],accent='#8a0c14',size=12);return title(k,440,86,66)+S.card(18,16,286,84,'Laying siege',['Drop the bridge, smash the gate, take the castle.','Three steps finish a feat. The witch has the rest.'],p,**f)+S.card(644,16,286,84,'Taking the crown',['Four castles and all five feats open the last gate.','Then all four roads, and three blows at the king.'],p,**f)
ramps=lambda k:word(k,64,330,'The uprising',44,'b',-90)+word(k,164,330,'Dragonfire',46,'r',-90)
PLATES=[[[4, 704], [62, 688], [80, 682], [64, 768], [26, 878], [4, 944]], [[420, 582], [443, 680], [471, 782], [471, 458], [428, 508], [420, 548]], [[172, 910], [208, 910], [208, 998], [222, 1004], [222, 1050], [196, 1050], [172, 1010]], [[272, 910], [298, 952], [298, 1090], [250, 1092], [250, 1004], [272, 998]], [[4, 1000], [60, 1110], [150, 1164], [4, 1164]], [[510, 1000], [456, 1106], [370, 1164], [510, 1164]]]
plastics=lambda k:S.frames(PLATES,P[k],'edge')
cap=lambda k:f'<path id="q" d="M22,100 A78,78 0 0 1 178,100" fill="none"/><text font-family="pirata-one" font-size="34" fill="{P[k]["gold"]}" stroke="{P[k]["ink"]}" stroke-width="7" paint-order="stroke" text-anchor="middle" letter-spacing="3"><textPath href="#q" startOffset="50%">The Forge</textPath></text>'
S.write(sys.argv[2],dict(playfield=(playfield,514,1168,3),plastics=(plastics,514,1168,3),back=(back,1000,560,1.7),ramps=(ramps,200,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(lambda k:'',1168,90,2)))
