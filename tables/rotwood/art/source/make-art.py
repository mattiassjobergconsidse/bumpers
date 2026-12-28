"""Lettering, lamp rings and frames over the painted backdrops of Rotwood. usage: make-art.py <backdrops> <out>"""
import base64,json,math,os,sys
HERE=os.path.dirname(os.path.abspath(__file__));W,H=590,1168
LAMPS=[l for l in json.load(open(os.path.join(HERE,'../../table.json')))['lamps'] if not l.get('deck')]
f64=lambda n:base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
P={'a':dict(paper='#e8d8b0',ink='#080505',red='#b81414',hot='#ff4a1c',ring='#d8c8a0',txt='#f0e2bc',dim='#5a8a88'),'b':dict(paper='#efe6d2',ink='#060505',red='#c01010',hot='#ff2a1a',ring='#efe6d2',txt='#efe6d2',dim='#8a8072'),'c':dict(paper='#e4ffd0',ink='#04040c',red='#ff2a9a',hot='#c0ff4a',ring='#8affc0',txt='#e4ffd0',dim='#8a5ad0')}
Y=lambda v:H-v
def text(x,y,t,size,c,edge=None,rot=0,font='special-elite',ew=.3,sp=.2,anchor='middle'):
  e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else ''
  return f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{font}" font-size="{size}" letter-spacing="{sp}" fill="{c}" {e} transform="rotate({rot} {x:.1f} {y:.1f})">{t}</text>'
def page(k,name,w,h,body):
  img=base64.b64encode(open(f'{BG}/{name}-{k}.jpg','rb').read()).decode();fnt=''.join(f'@font-face{{font-family:{n};src:url(data:font/woff2;base64,{f64(n)})}}' for n in('special-elite','nosifer'))
  return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><defs><style>{fnt}</style><filter id="r" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6"/></filter></defs><image href="data:image/jpeg;base64,{img}" width="{w}" height="{h}" preserveAspectRatio="none"/>{body}</svg>'
def title(x,y,size,p,t='ROTWOOD'): return f'<g filter="url(#r)">{text(x,y+size*.05,t,size,p["ink"],p["ink"],0,"nosifer",.34,size*.01)}{text(x,y,t,size,p["red"],p["ink"],0,"nosifer",.12,size*.01)}</g>'
def ring(l,p):
  x,y,z=l['pos'][0],Y(l['pos'][1]),l['size'];c=l['color']
  if l.get('shape') in(None,'round'): return f'<circle cx="{x}" cy="{y}" r="{z+4.6}" fill="{p["ink"]}"/><circle cx="{x}" cy="{y}" r="{z+2.6}" fill="none" stroke="{p["ring"] if c=="#ffffff" else c}" stroke-width="1.9" stroke-dasharray="{(z+2.6)*1.1:.1f} 1.3"/><circle cx="{x}" cy="{y}" r="{z+1}" fill="#0b0a0c"/>'
  q=lambda k:f'{x},{y-z*1.35*k} {x+z*.95*k},{y+z*.8*k} {x-z*.95*k},{y+z*.8*k}';o=''
  for col,k,w in((p['ink'],1,10),(p['ring'],1,6),('#0b0a0c',1,2)): o+=f'<polygon points="{q(k)}" fill="{col}" stroke="{col}" stroke-width="{w}" stroke-linejoin="round"/>'
  return f'<g transform="rotate({l.get("angle",0)} {x} {y})">{o}</g>'
def playfield(k):
  p=P[k];o='<g filter="url(#r)">'+''.join(ring(l,p) for l in LAMPS)+'</g>';T=lambda x,y,t,s=9,r=0,c='txt':text(x,Y(y),t,s,p[c],p['ink'],r)
  # doors in the floor, and the frame of the window down to the cellar
  for cx,cy,r in((187,608,14),(401,594,-14),(306,686,0)):
    w,h=(54,54) if cx!=306 else (104,66);o+=f'<g transform="translate({cx},{Y(cy)}) rotate({r})"><rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="3" fill="none" stroke="{p["ink"]}" stroke-width="7"/><rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="3" fill="none" stroke="{p["dim"]}" stroke-width="2"/>'+''.join(f'<circle cx="{a*(w/2)}" cy="{b*(h/2)}" r="2" fill="{p["paper"]}"/>' for a in(-1,1) for b in(-1,1))+'</g>'
  S=[(204,492),(220,503),(336,503),(354,490),(351,440),(296,302),(262,302),(218,322),(214,356),(206,420)];d=' '.join(f'{279+(x-279)*1.09:.1f},{Y(402+(y-402)*1.06):.1f}' for x,y in S)
  o+=f'<polygon points="{d}" fill="none" stroke="{p["ink"]}" stroke-width="13" stroke-linejoin="round"/><polygon points="{d}" fill="none" stroke="{p["dim"]}" stroke-width="3" stroke-linejoin="round"/>'
  for x,y,t,s,r,c in((64,808,'THE ROAD IN',8.5,-88,'txt'),(172,742,'MILE 88',9,-76,'txt'),(251,866,'CLOCK',9,0,'txt'),(322,842,'BACK ROOM',8.5,83,'txt'),(384,800,'CABIN',9.5,-83,'txt'),(424,652,'THE ORCHARD',8.5,14,'txt'),(508,752,'THE ROAD OUT',8.5,68,'txt'),(474,515,'ROSE',10,50,'red'),(210,682,'DOUBLE BARREL',8.6,0,'red'),(303,590,'THE CELLAR',9.5,0,'txt'),(150,492,'B L O O D Y',1,0,'txt'),(251,722,'',9,0,'txt')):
    if t and s>1: o+=T(x,y,t,s,r,c)
  for x,t in((44,'LOST'),(82,'SANE'),(121,'HOME'),(431,'HOME'),(470,'LOST')): o+=T(x+3,262,t,8.5,-90)
  for i,(x,t) in enumerate(((506,'LEFT'),(543.5,'RIGHT'))): o+=T(x,196,t,8)
  return page(k,'playfield',W,H,o)
def back(k):
  p=P[k];return page(k,'back',1000,560,title(620,92,82,p)+text(628,128,'FOUR FRIENDS BORROWED A CABIN. ONE IS STILL UPSTAIRS.',17,p['txt'],p['ink'],0,'special-elite',.34)+f'<rect x="7" y="7" width="986" height="546" fill="none" stroke="{p["ink"]}" stroke-width="14"/>')
def apron(k):
  p=P[k];o=title(474,58,36,p)
  for x,L in((22,('IF YOU STAY','Ramps light a hymn. Go under the right ramp.','Two hymns done: something waits in the hatch.')),(640,('IF YOU FIGHT','Two shells open the cellar. Load, then climb.','Finish both parts of the book to meet the devil.'))):
    o+=f'<g filter="url(#r)"><rect x="{x}" y="14" width="286" height="84" fill="{p["paper"]}"/><rect x="{x+4}" y="18" width="278" height="76" fill="none" stroke="{p["red"]}" stroke-width="1.6"/></g>'+text(x+143,42,L[0],20,'#a00c0c' if k!='c' else '#a01070')+''.join(text(x+143,62+i*17,t,11.4,'#0a0608',None,0,'special-elite',0,0) for i,t in enumerate(L[1:]))
  return page(k,'apron',948,112,o)
def ramps(k):
  p=P[k];o=''
  for x,t in((50,'LEAVE'),(150,'STAY')): o+=text(x+12,560,t,40,p['paper'],p['ink'],-90)
  return page(k,'ramps',200,630,o)
def plastics(k):
  p=P[k];o=''
  for d in(PLATES+[[(146,340),(180,230),(141,266)]]): q=' '.join(f'{x},{Y(y)}' for x,y in d);o+=f'<polygon points="{q}" fill="none" stroke="{p["ink"]}" stroke-width="6" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["red"]}" stroke-width="2.4" stroke-linejoin="round"/>'
  return page(k,'plastics',W,H,o)
PLATES=[[(4,1160),(4,1040),(30,1090),(80,1140),(140,1164)],[(586,1160),(586,1040),(560,1094),(510,1140),(440,1164)],[(384,262),(397,336),(412,344),(413,262),(394,246)]]
side=lambda k:page(k,'side',1168,90,'')
def cap(k): p=P[k];return page(k,'cap',200,200,f'<path id="q" d="M22,100 A78,78 0 0 1 178,100" fill="none"/><text font-family="special-elite" font-size="21" fill="{p["paper"]}" stroke="{p["ink"]}" stroke-width="5" paint-order="stroke" text-anchor="middle" letter-spacing="2"><textPath href="#q" startOffset="50%">LET ME IN</textPath></text>')
if __name__=='__main__':
  BG,out=sys.argv[1:3];os.makedirs(out,exist_ok=True)
  ALL=dict(playfield=(playfield,590,1168,3),plastics=(plastics,590,1168,3),back=(back,1000,560,1.7),ramps=(ramps,200,630,2),cap=(cap,200,200,1.8),apron=(apron,948,112,2),side=(side,1168,90,2))
  for k in 'abc':
    for n,v in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(v[0](k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
