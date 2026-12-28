"""Draws all artwork of Bunker Bunnies as SVG. See README.md in this folder."""
import base64, json, math, os, random, re, sys
H=1168;W=514;PI=math.pi
def f64(n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
HERE=os.path.dirname(os.path.abspath(__file__))
LAMPS=[l for l in json.load(open(os.path.join(HERE,'../../table.json')))['lamps'] if not l.get('deck')];AT={l['id']:l['pos'] for l in LAMPS}
Y=lambda v:H-v
def rgb(c): c=c.lstrip('#');return [int(c[i:i+2],16) for i in(0,2,4)]
def lum(c): r,g,b=rgb(c[:7]);return (.3*r+.59*g+.11*b)/255
def mix(a,b,t): return '#'+''.join(f'{round(x+(y-x)*t):02x}' for x,y in zip(rgb(a),rgb(b)))
class A:
  """A picture. `m` is the weight of the outline, 0 for a detail without one. How a colour becomes ink, thread or light depends on the look."""
  def __init__(s,k,w=W,h=H): s.k=k;s.p=LOOK[k];s.o=[];s.d=[];s.w=w;s.h=h;s.n=0;s.raw=False
  def ink(s,c,m=1):
    p=s.p;mode='flat' if s.raw or c.startswith('url') or c=='none' else p['mode']
    if mode=='line':
      v=lum(c);hi=p['lines'];q=mix(hi[0],hi[1],min(1,.25+v*.95))
      if m: return f'fill="{mix(p["ground"],hi[0],.1+v*.22)}" stroke="{q}" stroke-width="{1.5*m+.3:.2f}" stroke-linejoin="round" stroke-linecap="round"'
      return f'fill="{q}" fill-opacity="{.25+v*.7:.2f}"'
    if mode=='neon':
      v=lum(c);q=c if v>.2 else mix(c,p['dim'],.75)
      if m: return f'fill="{mix(p["ground"],c,.2)}" stroke="{q}" stroke-width="{1.7*m+.3:.2f}" stroke-linejoin="round" stroke-linecap="round"'
      return f'fill="{q}" fill-opacity="{.85 if v>.6 else .5}"'
    if mode=='stitch' and m>=.9: return f'fill="{c}" stroke="{mix(c,"#ffffff" if lum(c)<.55 else "#3a2a20",.45)}" stroke-width="1.15" stroke-dasharray="4 2.6" stroke-linejoin="round" stroke-linecap="round"'
    return f'fill="{c}"'
  def add(s,x): s.o.append(x)
  def grad(s,stops,rad=False,x1=0,y1=0,x2=0,y2=1):
    s.n+=1;i=f'g{s.n}';t='radialGradient' if rad else 'linearGradient';c='' if rad else f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"'
    s.d.append(f'<{t} id="{i}" {c}>'+''.join(f'<stop offset="{o}" stop-color="{q}" stop-opacity="{a}"/>' for o,q,a in stops)+f'</{t}>');return f'url(#{i})'
  def poly(s,pts,c,m=1,ex=''): s.add(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" {s.ink(c,m)} {ex}/>')
  def path(s,d,c,m=1,ex=''): s.add(f'<path d="{d}" {s.ink(c,m)} {ex}/>')
  def line(s,d,c,w,ex=''):
    if s.p['mode']=='line' and not s.raw: c=mix(*s.p['lines'],min(1,.25+lum(c)*.95));w=max(1,w*.7)
    elif s.p['mode']=='neon' and not s.raw and lum(c)<.2: c=mix(c,s.p['dim'],.75)
    s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w:.2f}" stroke-linecap="round" stroke-linejoin="round" {ex}/>')
  def ell(s,x,y,a,b,c,m=1,ex=''): s.add(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" {s.ink(c,m)} {ex}/>')
  def rect(s,x,y,w,h,c,m=1,ex=''): s.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" {s.ink(c,m)} {ex}/>')
  def g(s,x=0,y=0,z=1,flip=1,rot=0,style=True):
    s.add(f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.1f}) scale({z:.3f})"{" filter=%surl(#art)%s"%(chr(34),chr(34)) if style else ""}><g transform="scale({flip},1)">')
  def e(s): s.add('</g></g>')
  def clip(s,shape): s.n+=1;s.d.append(f'<clipPath id="k{s.n}">{shape}</clipPath>');s.add(f'<g clip-path="url(#k{s.n})">')
  def unclip(s): s.add('</g>')
  def svg(s):
    p=s.p;fnt=''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{f64(n)})}}" for n in {p['font'],p['label']})
    s.d.append(FILTERS[p['fx']])
    s.d.append('<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="8" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.5 0 0 0 -.55"/></filter><filter id="wool" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5 .09" numOctaves="3" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .06  1.7 0 0 0 -.7"/></filter><pattern id="scan" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1.1" fill="#000"/></pattern>')
    R=f'<rect width="{s.w}" height="{s.h}"';top=''
    if not(s.w==200 and s.h==200): top={'grain':R+' filter="url(#grain)" opacity=".22" style="mix-blend-mode:overlay"/>','wool':R+' filter="url(#wool)" opacity=".3" style="mix-blend-mode:multiply"/>','scan':R+' fill="url(#scan)" opacity=".3"/>','':''}[p['top']]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}"><defs><style>{fnt}</style>{"".join(s.d)}</defs>{"".join(s.o)}{top}</svg>'
FILTERS={
 # Two printing plates that do not quite meet.
 'print':'<filter id="art" x="-8%" y="-8%" width="118%" height="118%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="a"/><feDropShadow in="a" dx="1.7" dy="1.5" stdDeviation="0" flood-color="#2b2a26" flood-opacity=".5"/></filter>',
 'glow':'<filter id="art" x="-12%" y="-12%" width="124%" height="124%"><feGaussianBlur in="SourceGraphic" stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>',
 'cloth':'<filter id="art" x="-12%" y="-12%" width="126%" height="130%"><feDropShadow dx="1.1" dy="2.2" stdDeviation="1.3" flood-color="#1c1008" flood-opacity=".6"/></filter>',
 # The dry shade of an airbrush, on the side away from the sun.
 'spray':'<filter id="art" x="-5%" y="-5%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".95" numOctaves="1" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 5 0 0 -2.1" result="dots"/><feOffset in="SourceAlpha" dx="-5" dy="-6" result="o"/><feGaussianBlur in="o" stdDeviation="5" result="b"/><feComposite in="SourceAlpha" in2="b" operator="out" result="s"/><feComposite in="s" in2="dots" operator="in" result="sd"/><feFlood flood-color="#1a0f33" flood-opacity=".62"/><feComposite in2="sd" operator="in" result="shade"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/></feMerge></filter>',
 'none':'<filter id="art" x="0" y="0" width="100%" height="100%"><feOffset dx="0" dy="0"/></filter>'}
def text(s,x,y,t,size,c=None,rot=0,edge=None,ew=.26,font=None,sp=.3):
  p=s.p;c=c or p['txt'];z=size*(p['lz'] if font is None else p['fz'])
  if p['mode'] in('line','neon') and not s.raw and edge: edge=p['ground'];c=c if p['mode']=='neon' and lum(c)>.35 else p['txt']
  elif p['mode']=='line' and not s.raw and lum(c)<.4 : c=p['txt']
  elif p['mode']=='neon' and not s.raw and lum(c)<.4 : c=p['txt']
  e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else ''
  s.add(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="middle" font-family="{font or p["label"]}" font-size="{z:.1f}" letter-spacing="{sp}" fill="{c}" {e} transform="rotate({rot:.1f} {x:.1f} {y:.1f})">{t}</text>')
def arctext(s,cx,cy,r,t,size,c,below=False,sp=1.2):
  s.n+=1;i=f't{s.n}';s.d.append(f'<path id="{i}" d="M{cx-r},{cy} A{r},{r} 0 0 {0 if below else 1} {cx+r},{cy}"/>')
  s.add(f'<text font-family="{s.p["label"]}" font-size="{size*s.p["lz"]:.1f}" fill="{c}" letter-spacing="{sp}" text-anchor="middle"><textPath href="#{i}" startOffset="50%">{t}</textPath></text>')
def eye(s,x,y,r,dx=.2,dy=.1): p=s.p;s.ell(x,y,r,r*1.06,p['white'],.5);s.raw=True;s.ell(x+r*dx,y+r*dy,r*.55,r*.6,p['eye'],0);s.ell(x+r*(dx+.2),y+r*(dy-.25),r*.18,r*.18,'#ffffff',0);s.raw=False
def star(s,x,y,r,n,c,inner=.42,rot=0,m=1): s.poly([(x+r*(1 if i%2==0 else inner)*math.cos(i*PI/n+rot-PI/2),y+r*(1 if i%2==0 else inner)*math.sin(i*PI/n+rot-PI/2)) for i in range(2*n)],c,m)
def rays(s,x,y,r,c,n=24,o=.5,w=.5,a0=0): s.raw=True;[s.poly([(x,y),(x+r*math.cos(a),y+r*math.sin(a)),(x+r*math.cos(a+2*PI/n*w),y+r*math.sin(a+2*PI/n*w))],c,0,f'opacity="{o}"') for a in(a0+i*2*PI/n for i in range(n))];s.raw=False
def sign(s,x,y,t,size,w=None,c=None,f=None,rot=0,r=3):
  p=s.p;w=w or len(t)*size*.6+12;s.g(x,y,rot=rot);s.rect(-w/2,-size*.75,w,size*1.5,c or p['yel'],1,f'rx="{r}"');s.e();text(s,x,y+size*.33,t,size,f or p['dark'],rot)
def ground(s,c): s.raw=True;s.rect(0,0,s.w,s.h,c,0);s.raw=False
def lampring(s,l,colors,arrow):
  p=s.p;x,yv=l['pos'];z=l['size'];y=Y(yv);dk='#0b0a10';s.raw=True
  if l.get('shape') in(None,'round'):
    c=colors.get(l['color'],p['paper']);s.add('<g filter="url(#art)">');s.ell(x,y,z+4,z+4,c if p['mode'] not in('line',) else p['lines'][1],0);s.add('</g>');s.ell(x,y,z+1.1,z+1.1,dk,0)
  else:
    s.add(f'<g transform="rotate({l.get("angle",0)} {x} {y})" filter="url(#art)">')
    for q,w in((p['dark'],10),(arrow if p['mode']!='line' else p['lines'][1],6.6),(dk,1.6)): s.add(f'<polygon points="{x},{y-z*1.35} {x+z*.95},{y+z*.8} {x-z*.95},{y+z*.8}" fill="{q}" stroke="{q}" stroke-width="{w}" stroke-linejoin="round"/>')
    s.add('</g>')
  s.raw=False
def blob(pts,close=True):
  """A smooth curve through points."""
  n=len(pts);d=f'M{pts[0][0]:.1f},{pts[0][1]:.1f}'
  for i in range(n if close else n-1):
    a,b,c,e=[pts[(i+j)%n] if close else pts[min(n-1,max(0,i+j))] for j in(-1,0,1,2)]
    d+=f' C{b[0]+(c[0]-a[0])/6:.1f},{b[1]+(c[1]-a[1])/6:.1f} {c[0]-(e[0]-b[0])/6:.1f},{c[1]-(e[1]-b[1])/6:.1f} {c[0]:.1f},{c[1]:.1f}'
  return d+('Z' if close else '')
def run(ALL):
  out=sys.argv[1] if len(sys.argv)>1 else 'svg';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n,(f,w,h,z) in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(f(k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
# a = garden leaflet in few inks, b = the green screen of the wrist radio, c = patches of felt
LOOK={
'a':dict(mode='flat',fx='print',top='grain',sky='#f3c14b',sky2='#f8dc8c',sun='#fbf0cf',grass='#7d9440',grass2='#5c7434',soil='#a8623a',soil2='#8b4a30',soil3='#6b3829',soil4='#4d2a26',room='#f0dcae',room2='#e2b96a',paper='#fbf0cf',paper2='#ead6a2',red='#d9482f',org='#ef8a2c',yel='#f3c14b',grn='#7d9440',teal='#2f8a86',blue='#7cc0c4',pink='#ef9f8a',fur='#c9a06c',fur2='#f3e3c0',grey='#8d9a96',grey2='#5f6f6e',dark='#2b2a26',white='#fffaea',eye='#2b2a26',txt='#fbf0cf',vio='#7a5a78',font='lilita-one',label='lilita-one',fz=1.05,lz=.92),
'b':dict(mode='line',fx='glow',top='scan',ground='#03140b',lines=('#0f6a3c','#8dffb0'),sky='#0a2a18',sky2='#0d3a22',sun='#9affb8',grass='#0d3a22',grass2='#0a2c1a',soil='#07200f',soil2='#061b0d',soil3='#05170b',soil4='#041209',room='#0b2f1b',room2='#0b2f1b',paper='#c8ffd8',paper2='#8adfa6',red='#4fd884',org='#6fe89a',yel='#a8ffc0',grn='#3fbf72',teal='#38b06a',blue='#58d890',pink='#7af0a4',fur='#4fc880',fur2='#b8ffcc',grey='#4aa870',grey2='#2a7a4c',dark='#062414',white='#d8ffe4',eye='#021008',txt='#a8ffc0',vio='#3aa066',font='vt323',label='vt323',fz=1.35,lz=1.3),
'c':dict(mode='stitch',fx='cloth',top='wool',sky='#8cc3d6',sky2='#b5dbe4',sun='#fff3d6',grass='#6fa04a',grass2='#54813a',soil='#b4714a',soil2='#985640',soil3='#7a4238',soil4='#5a3034',room='#f6e2bd',room2='#eec58a',paper='#fff3d6',paper2='#ecd6ae',red='#d8453f',org='#ee8640',yel='#f4c552',grn='#6fa04a',teal='#3f9a92',blue='#6fa8cc',pink='#f0a0a8',fur='#c99a70',fur2='#fbeed2',grey='#a5a3a8',grey2='#77757e',dark='#3a2a30',white='#fffaf0',eye='#2a1c22',txt='#fff3d6',vio='#8a6aa0',font='boogaloo',label='boogaloo',fz=1.14,lz=1.02)}
RING={'#ff4a3a':'red','#ffd23a':'yel','#4ae06a':'grn','#ff9a3a':'org','#4aa8ff':'blue','#ffffff':'paper','#b070ff':'vio','#38d8c8':'teal'}
# ------------------------------------------------------------------ rabbits and others
def rabbit(s,x,y,z,flip=1,kind='hazel',legs=True):
  p=s.p;f={'hazel':p['fur'],'thump':p['grey'],'scruff':p['fur2'],'kid':p['org']}[kind];in_=p['pink'];s.g(x,y,z,flip)
  if legs: [s.ell(q*13,47,13,6.5,f) for q in(-1,1)]
  s.path('M-20,46 C-28,20 -18,2 0,2 C18,2 28,20 20,46 C10,51 -10,51 -20,46Z',{'hazel':p['teal'],'thump':p['grn'],'scruff':p['vio'],'kid':p['yel']}[kind]);s.ell(0,32,11,13,p['fur2'] if kind!='scruff' else p['paper2'],0)
  if kind=='scruff': s.path('M-11,-26 C-28,-46 -48,-44 -52,-30 C-40,-30 -30,-18 -14,-14Z',f);s.path('M6,-28 C4,-60 12,-80 22,-78 C30,-70 24,-44 18,-24Z',f);s.path('M12,-32 C11,-54 15,-70 20,-69 C24,-62 20,-44 16,-28Z',in_,0)
  else:
    for q,r in((-1,-10),(1,12)): s.add(f'<g transform="rotate({r})">');s.path(f'M{q*5-8},-26 C{q*5-12},-60 {q*5-6},-84 {q*5},-84 C{q*5+6},-84 {q*5+12},-60 {q*5+8},-26Z',f);s.path(f'M{q*5-3.6},-32 C{q*5-6},-58 {q*5-3},-74 {q*5},-74 C{q*5+3},-74 {q*5+6},-58 {q*5+3.6},-32Z',in_,0);s.add('</g>')
  s.path('M-22,-14 C-24,-36 24,-36 22,-14 C24,6 10,12 0,12 C-10,12 -24,6 -22,-14Z',f);[s.ell(q*9,1,9,7,p['fur2'],0) for q in(-1,1)];eye(s,-8,-13,5);eye(s,8,-13,5);s.ell(0,-4,3.4,2.5,p['red'],0);s.rect(-3.2,3,3,6,p['white'],.4);s.rect(.2,3,3,6,p['white'],.4);[s.line(f'M{q*12},{a} l{q*12},{b}',p['dark'],.9) for q in(-1,1) for a,b in((-1,-2),(2,1))]
  if kind=='thump': s.path('M-25,-20 C-25,-46 25,-46 25,-20 L29,-17 L-29,-17Z',p['grn']);star(s,0,-29,7,5,p['yel'],m=.6);s.line('M-20,-17 C-20,8 20,8 20,-17',p['dark'],1.6);s.path('M-18,14 L18,30 L14,36 L-20,20Z',p['fur']);s.ell(0,25,3,3,p['yel'],0)
  if kind=='hazel': s.path('M-23,-20 C-10,-30 10,-30 23,-20 L22,-13 C8,-22 -8,-22 -22,-13Z',p['red']);s.path('M22,-16 l12,-6 l-2,7 l6,5Z',p['red'],.8);s.path('M18,18 L38,2 L36,-8 L42,-13 L42,-5 L48,-3 L54,-8 L52,4 L43,6 L24,24Z',p['grey'])
  if kind=='scruff': s.path('M-14,4 C-16,26 -4,34 0,36 C4,34 16,26 14,4 C8,10 -8,10 -14,4Z',p['white']);s.line('M-13,-21 l9,2 M13,-21 l-9,2',p['white'],3.4);s.line('M27,48 L31,-6 C32,-16 44,-14 42,-4',p['soil2'],4)
  if kind=='kid': s.path('M-6,24 l12,0 l-6,22Z',p['org']);s.line('M-3,24 l-3,-8 M0,24 l0,-9 M3,24 l3,-8',p['grn'],2)
  s.e()
def badger(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-34,50 C-44,14 -26,-6 0,-6 C26,-6 44,14 34,50Z',p['grey']);s.path('M-20,50 C-24,20 -12,8 0,8 C12,8 24,20 20,50Z',p['fur2'],.6);[s.path(f'M{q*28},14 C{q*46},4 {q*50},-14 {q*46},-26 L{q*36},-24 C{q*36},-10 {q*28},0 {q*18},4Z',p['dark']) for q in(-1,1)];[s.line(f'M{q*(37+i*4)},-27 l{q*1},-7',p['white'],2) for q in(-1,1) for i in range(3)]
  [s.ell(q*19,-44,7,7,p['grey']) for q in(-1,1)];s.path('M-24,-24 C-24,-54 24,-54 24,-24 C24,-10 12,2 0,2 C-12,2 -24,-10 -24,-24Z',p['white']);[s.path(f'M{q*8},-47 C{q*20},-44 {q*20},-12 {q*8},-6 C{q*4},-20 {q*4},-36 {q*8},-47Z',p['dark'],0) for q in(-1,1)];eye(s,-10,-26,4.6);eye(s,10,-26,4.6);s.ell(0,-7,6,4.4,p['dark'],0);s.path('M-10,2 Q0,10 10,2Z',p['red'],.6);[s.ell(q*20,49,13,6,p['dark']) for q in(-1,1)];s.e()
def beetle(s,x,y,z,rot=0,back=False):
  p=s.p;s.g(x,y,z,rot=rot);[s.line(f'M{q*8},{-6+i*8} q{q*9},{-5+i*2} {q*13},{2+i*3}',p['dark'],2.4) for q in(-1,1) for i in range(3)];s.ell(0,-13,8,7,p['dark']);s.ell(0,3,12.5,14,p['grn'] if not back else p['org']);s.line('M0,-10 L0,16',p['dark'],1.4);[s.ell(a,b,2.3,2.3,p['yel'],0) for a,b in((-6,-2),(6,-2),(-5,8),(5,8))];[s.line(f'M{q*3},-19 q{q*3},-7 {q*8},-7',p['dark'],1.4) for q in(-1,1)];eye(s,-3.6,-14,2.7);eye(s,3.6,-14,2.7);s.e()
def carrot(s,x,y,z,rot=0,face=False):
  p=s.p;s.g(x,y,z,rot=rot);[s.path(f'M0,-22 C{a},-34 {a*1.4},-46 {a*1.8},-54 C{a*.4},-50 {a*.1-3},-36 0,-22Z',p['grn'],.8) for a in(-9,0.1,9)];s.path('M-13,-20 C-6,-27 6,-27 13,-20 C12,4 5,30 0,42 C-5,30 -12,4 -13,-20Z',p['org']);[s.line(f'M{a},{b} l7,0',p['red'],1.4) for a,b in((-10,-8),(1,2),(-6,12))]
  if face: eye(s,-4,-11,3.4);eye(s,4,-11,3.4)
  s.e()
def mushroom(s,x,y,z,c='red'): p=s.p;s.g(x,y,z);s.path('M-6,-4 C-5,8 -8,14 -9,18 L9,18 C8,14 5,8 6,-4Z',p['paper']);s.path('M-20,-2 C-20,-24 20,-24 20,-2 C10,2 -10,2 -20,-2Z',p[c]);[s.ell(a,b,3,2.4,p['paper'],0) for a,b in((-9,-9),(3,-13),(11,-6))];s.e()
def mole(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-24,46 C-28,-6 -18,-28 0,-28 C18,-28 28,-6 24,46Z',p['grey2']);s.path('M-24,18 L-34,50 L34,50 L24,18Z',p['red']);s.path('M-24,18 L0,34 L24,18 L18,12 L-18,12Z',p['white']);[s.ell(q*9,-10,7,7,p['blue'],1) for q in(-1,1)];s.line('M-2,-10 l4,0',p['yel'],2);s.ell(0,3,7,5,p['pink']);s.path('M-8,11 Q0,22 8,11Z',p['dark'],0);[s.ell(q*30,28,8,10,p['pink']) for q in(-1,1)];s.path('M-32,20 L32,20 L30,36 L-30,36Z',p['paper'],.8);[s.line(f'M-24,{a} l48,0',p['dark'],.8) for a in(25,30)];s.e()
def hen(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-30,-4 C-44,-20 -36,-30 -30,-32 C-28,-20 -20,-16 -8,-14 L30,-10 C38,14 24,34 0,34 C-22,34 -34,18 -30,-4Z',p['white']);s.path('M6,-8 C4,-36 10,-46 22,-46 C36,-46 38,-26 34,-6Z',p['white']);s.path('M12,-44 q0,-14 6,-6 q3,-12 8,0 q8,-8 6,8Z',p['red']);s.path('M34,-30 L48,-24 L34,-19Z',p['org']);s.raw=True;[s.ell(24,-30,r,r,c,0) for r,c in((8,p['yel']),(6,p['dark']),(4,p['yel']),(2,p['dark']))];s.raw=False;s.path('M-16,2 C-6,-8 12,0 6,14 C-4,24 -18,16 -16,2Z',p['paper2'],.8);[s.line(f'M{a},34 l0,14 l-6,4 m6,-4 l6,4',p['org'],2.6) for a in(-6,8)];s.e()
def snail(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-40,32 C-30,18 14,24 22,8 C24,-10 44,-10 46,6 C48,24 34,36 22,36 L-34,36Z',p['pink']);s.ell(-8,4,27,26,p['teal']);s.ell(-8,4,17,16,p['yel'],.8);s.ell(-8,4,8,7.6,p['red'],.8);[s.line(f'M{36+q*4},-4 l{q*5},-15',p['pink'],3) for q in(-1,1)];eye(s,27,-21,4.6);eye(s,45,-21,4.6);s.rect(-24,-34,32,12,p['paper'],1,'rx="2"');text(s,-8,-25,'ROOM',9,p['dark']);s.line('M-8,-22 l0,6',p['dark'],1.6);s.e()
def earwig(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);[s.path(f'M{q*5},36 C{q*22},44 {q*20},66 {q*4},66 C{q*12},58 {q*10},48 0,42Z',p['dark']) for q in(-1,1)];[s.ell(0,b,14-i*.9,9,p['org'] if i%2 else p['red']) for i,b in enumerate((34,22,10,-2,-13))];[s.line(f'M{q*11},{b} q{q*14},-4 {q*20},8',p['dark'],2.6) for q in(-1,1) for b in(-10,2,14)];s.ell(0,-28,14,12,p['red']);eye(s,-5,-30,4.6);eye(s,5,-30,4.6);[s.line(f'M{q*6},-38 q{q*5},-14 {q*18},-14',p['dark'],2) for q in(-1,1)];s.path('M-6,-21 q6,5 12,0Z',p['dark'],0);s.e()
def newt(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-20,40 C-60,40 -66,10 -44,8 C-50,24 -36,26 -18,18Z',p['teal']);s.path('M-24,46 C-34,8 -20,-8 0,-8 C20,-8 34,8 24,46Z',p['teal']);s.ell(0,26,13,17,p['yel'],0);[s.path(f'M{a},-34 l4,-9 l4,9Z',p['org'],.7) for a in(-14,-6,2,10)];s.path('M-28,-14 C-30,-40 30,-40 28,-14 C28,4 12,8 0,8 C-12,8 -28,4 -28,-14Z',p['teal']);eye(s,-12,-24,7);eye(s,12,-24,7);s.path('M-20,-6 Q0,10 20,-6 Q0,2 -20,-6Z',p['dark'],0);[s.ell(q*17,47,13,6,p['teal']) for q in(-1,1)];s.e()
def toaster(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.rect(-30,-54,14,24,p['room2'],1,'rx="4"');s.rect(6,-50,14,22,p['room2'],1,'rx="4"');s.path('M-38,20 C-42,-26 -34,-34 0,-34 C34,-34 42,-26 38,20Z',p['grey']);s.path('M-18,-42 C-12,-56 12,-56 18,-42 L32,-38 L-32,-38Z',p['soil2']);s.rect(-24,-14,48,20,p['dark'],1,'rx="8"');s.ell(-10,-4,5,5,p['yel'],0);s.ell(10,-4,5,5,p['yel'],0);s.path('M-10,13 q10,6 20,0Z',p['red'],0);s.ell(0,28,7,7,p['grey2']);s.ell(0,34,17,6,p['dark']);[s.line(f'M{q*38},-6 q{q*12},4 {q*10},18',p['grey2'],4) for q in(-1,1)];s.e()
def dog(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-20,46 C-26,16 -16,4 0,4 C16,4 26,16 20,46Z',p['fur']);s.path('M20,34 C34,30 34,14 28,8',p['fur'],0);s.line('M20,34 C34,30 34,16 30,10',p['fur'],5);s.path('M-19,-14 C-20,-36 20,-36 19,-14 C18,4 10,10 0,10 C-10,10 -18,4 -19,-14Z',p['fur2']);[s.path(f'M{q*12},-30 C{q*30},-34 {q*34},-8 {q*24},0 C{q*18},-6 {q*18},-20 {q*12},-30Z',p['soil2']) for q in(-1,1)];eye(s,-7,-15,4.6);eye(s,7,-15,4.6);s.ell(0,-5,5,4,p['dark'],0);s.path('M-4,2 l8,0 l0,8 q-4,5 -8,0Z',p['red'],.6);s.rect(-13,9,26,6,p['red'],.8,'rx="3"');[s.ell(q*13,46,10,5.5,p['fur2']) for q in(-1,1)];s.e()
def kettle(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M24,-4 C40,-6 36,-26 50,-28 L52,-22 C44,-18 46,4 26,10Z',p['blue']);s.line('M-24,-10 C-46,-20 -46,22 -24,14',p['grey2'],5);s.path('M-28,24 C-34,-24 34,-24 28,24Z',p['blue']);s.path('M-16,-14 C-14,-26 14,-26 16,-14Z',p['white']);s.rect(-3,-26,6,10,p['red'],0);s.rect(-6,-23.6,12,5,p['red'],0);eye(s,-8,0,5);eye(s,8,0,5);s.path('M-8,10 q8,8 16,0Z',p['red'],0);[s.ell(q*13,27,8,5,p['dark']) for q in(-1,1)];s.e()
def mop(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.line('M0,-46 L0,-70',p['soil2'],5);[s.path(f'M{a-5},-30 C{a*1.5-6},-2 {a*1.4-5},20 {a*1.3-6},30 L{a*1.3+5},30 C{a*1.4+4},10 {a*1.2+4},-10 {a+5},-30Z',p['white']) for a in(-18,-9,0,9,18)];s.ell(0,-32,24,16,p['white']);eye(s,-7,-24,5);eye(s,7,-24,5);s.path('M-10,8 L0,13 L-10,18Z M10,8 L0,13 L10,18Z',p['dark'],.8);s.line('M4,-13 q6,5 12,0',p['dark'],2);s.e()
def fox(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M22,40 C56,40 54,6 40,2 C44,18 34,20 18,20Z',p['org']);s.path('M-20,46 C-26,14 -14,4 0,4 C14,4 26,14 20,46Z',p['org']);s.path('M-28,-40 L-12,-28 C-6,-32 6,-32 12,-28 L28,-40 C32,-14 14,8 0,12 C-14,8 -32,-14 -28,-40Z',p['org']);s.path('M-24,-12 C-14,-14 -6,-6 0,4 C6,-6 14,-14 24,-12 C18,2 8,10 0,12 C-8,10 -18,2 -24,-12Z',p['white'],0);eye(s,-9,-16,4.4);eye(s,9,-16,4.4);s.ell(0,9,3.6,3,p['dark'],0);s.path('M-24,-18 C-10,-24 10,-24 24,-18 L22,-10 C10,-16 -10,-16 -22,-10Z',p['dark'],0,'opacity=".45"');s.e()
def slug(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-46,34 C-40,16 -10,18 0,2 C4,-24 32,-24 34,0 C36,20 32,34 24,36 L-40,36Z',p['grn']);s.path('M-34,30 q20,-10 40,-12',p['grn'],0);[s.ell(a,b,3,3,p['yel'],0) for a,b in((-20,27),(-4,21),(10,28))];[s.line(f'M{16+q*7},-16 l{q*4},-14',p['grn'],3.4) for q in(-1,1)];eye(s,5,-32,5);eye(s,27,-32,5);s.path('M8,2 q10,8 20,-2Z',p['dark'],0);s.e()
def door(s,x,y,r,open_=0):
  p=s.p;s.g(x,y);star(s,0,0,r*1.12,14,p['grey2'],.88);s.ell(0,0,r*.92,r*.92,p['grey']);s.ell(0,0,r*.66,r*.66,p['yel']);s.ell(0,0,r*.54,r*.54,p['grey']);[s.ell(r*.79*math.cos(i*PI/5),r*.79*math.sin(i*PI/5),r*.06,r*.06,p['dark'],0) for i in range(10)];[s.line(f'M{r*.4*math.cos(a):.1f},{r*.4*math.sin(a):.1f} L{-r*.4*math.cos(a):.1f},{-r*.4*math.sin(a):.1f}',p['dark'],r*.09) for a in(.3,1.35,2.4)];s.ell(0,0,r*.14,r*.14,p['red']);s.e()
def tree(s,x,y,z,c='grn'): p=s.p;s.g(x,y,z);s.path('M-5,0 L-3,-34 L3,-34 L5,0Z',p['soil3']);[s.ell(a,b,q,q*.86,p[c]) for a,b,q in((-14,-44,17),(14,-46,17),(0,-60,19))];[s.ell(a,b,3,3,p['red'],0) for a,b in((-14,-42),(6,-56),(18,-44))];s.e()
def cottage(s,x,y,z,c='red'): p=s.p;s.g(x,y,z);s.rect(-26,-34,52,34,p['paper']);s.path('M-34,-32 L0,-62 L34,-32Z',p[c]);s.rect(14,-66,8,18,p['soil2']);s.rect(-6,-22,13,22,p['teal']);s.rect(-21,-24,10,10,p['blue'],.8);s.rect(12,-24,10,10,p['blue'],.8);s.e()
def flower(s,x,y,z,c): p=s.p;s.line(f'M{x},{y} l0,{15*z}',p['grass2'],2*z);[s.ell(x+5*z*math.cos(a),y+5*z*math.sin(a),3.8*z,3.8*z,p[c],0) for a in(i*2*PI/5 for i in range(5))];s.ell(x,y,2.8*z,2.8*z,p['yel'],0)
def tube(s,pts,w,c,c2):
  d=blob(pts,False);line=s.p['mode']=='line';s.raw=True;s.line(d,s.p['lines'][0] if line else c2,w+6);s.line(d,s.p['ground'] if line else c,w)
  if s.k=='c': [s.line(d,mix(c,'#ffffff',.5),1.1,'stroke-dasharray="4 3"')]
  s.raw=False
def lawn(s,pts,w=22):
  """A mown path with its edge of daisies."""
  p=s.p;d=blob(pts,False);s.raw=True;s.line(d,p['grass2'],w+5);s.line(d,p['grass'],w);s.line(d,mix(p['grass'],p['yel'],.28),w*.45);s.line(d,p['paper'],1.6,'stroke-dasharray="0.1 11" opacity=".8"');s.raw=False
def paper(s,pts,seed=1):
  """Wallpaper for a room: small carrots in rows."""
  s.clip(f'<path d="{blob([(a,Y(b)) for a,b in pts])}"/>');xs=[a for a,_ in pts];ys=[Y(b) for _,b in pts]
  for j,yy in enumerate(range(int(min(ys)),int(max(ys)),15)):
    for xx in range(int(min(xs))-(j%2)*8,int(max(xs))+8,16): s.path(f'M{xx-1.8},{yy} l3.6,0 l-1.8,6Z',s.p['org'],0,'opacity=".5"');s.line(f'M{xx},{yy} l-1.6,-3 M{xx},{yy} l1.6,-3',s.p['grn'],.9,'opacity=".6"')
  s.unclip()
def room(s,pts,c='room'): s.raw=s.k!='b';s.path(blob([(a,Y(b)) for a,b in pts]),s.p['soil4'],0,f'stroke="{s.p["soil4"] if s.k!="b" else s.p["lines"][0]}" stroke-width="7"');s.raw=False;s.g();s.path(blob([(a,Y(b)) for a,b in pts]),s.p[c],1.2);s.e();paper(s,pts)
def title(s,x,y,size,two=False):
  p=s.p;z=size*p['fz'];wd={'a':.56,'b':.44,'c':.47}[s.k];s.add('<g filter="url(#art)">')
  for j,t in enumerate(['BUNKER','BUNNIES'] if two else ['BUNKER BUNNIES']):
    n=len(t);yy=y+j*size*.96;x0=x-(n-1)*z*wd/2
    for lay in((0,1) if s.k!='b' else (1,)):
      for i,ch in enumerate(t):
        if ch==' ': continue
        r=((i*37+j)%5-2)*1.8;xx=x0+i*z*wd;y2=yy+((i*29)%3-1)*z*.03;b=f'text-anchor="middle" font-family="{p["font"]}" font-size="{z:.1f}" transform="rotate({r} {xx:.1f} {y2:.1f})"'
        if lay==0: s.add(f'<text x="{xx:.1f}" y="{y2+z*.05:.1f}" {b} fill="{p["dark"]}" stroke="{p["dark"]}" stroke-width="{z*.17:.1f}" stroke-linejoin="round">{ch}</text>')
        else: s.add(f'<text x="{xx:.1f}" y="{y2:.1f}" {b} fill="{p["txt"] if s.k=="b" else (p["yel"],p["paper"],p["org"])[i%3 if s.k=="c" else (0 if i<6 else 1)]}">{ch}</text>')
  s.add('</g>')
# ------------------------------------------------------------------ the table
def strata(s,top,bottom,w=474,seed=1,big=1):
  p=s.p;r=random.Random(seed);n=4
  for i,c in enumerate(('soil','soil2','soil3','soil4')):
    y=top+(bottom-top)*i/n;pts=[(-10,y)]+[(x,y+r.uniform(-9,9)*big) for x in range(30,w,60)]+[(w+10,y)];d=blob(pts,False)+f' L{w+10},{bottom+40} L-10,{bottom+40}Z';s.g();s.path(d,p[c],1);s.e()
  for i in range(int((bottom-top)*w/4200)):
    x,y=r.uniform(6,w-6),r.uniform(top+14,bottom);q=r.random()
    if q<.6: s.ell(x,y,r.uniform(2,5),r.uniform(1.6,3.6),p[r.choice(('soil2','room2','soil4'))],0,'opacity=".7"')
    elif q<.75: s.line(f'M{x},{y} q4,-5 8,0 q4,5 8,0',p['pink'],3)
    else: s.line(f'M{x},{y} l{r.uniform(4,9):.1f},{r.uniform(-3,3):.1f}',p['soil4'],1.6,'opacity=".6"')
def sky(s,w,h,sx,sy,sr):
  p=s.p;ground(s,p['sky']);rays(s,sx,sy,max(w,h)*1.1,p['sky2'],24,.8);s.g();s.ell(sx,sy,sr,sr,p['sun']);s.e()
def playfield(k):
  s=A(k);p=s.p;sky(s,W,H,300,Y(1085),40)
  # the world outside: hills, a village and vegetables as big as houses
  s.g();s.path(blob([(-10,Y(985)),(70,Y(1015)),(170,Y(985)),(270,Y(1010)),(380,Y(980)),(484,Y(1000))],False)+f' L484,{Y(700)} L-10,{Y(700)}Z',p['grass']);s.e()
  for x,y,z,c in((40,1002,.8,'red'),(150,985,.7,'teal'),(384,992,.75,'org')): cottage(s,x,Y(y),z,c)
  for x,y,z in((96,1000,.8),(196,992,.6),(432,1000,.85),(322,1000,.7)): tree(s,x,Y(y),z)
  s.g();s.path(blob([(-10,Y(880)),(80,Y(905)),(190,Y(880)),(290,Y(905)),(400,Y(890)),(484,Y(910))],False)+f' L484,{Y(640)} L-10,{Y(640)}Z',p['grass2']);s.e()
  # paths across the lawn, one to every shot
  for pts in([(300,560),(232,700),(176,810),(176,930)],[(262,650),(236,780),(212,890),(214,1000)],[(262,650),(262,780),(256,890),(256,960)],[(262,640),(190,720),(134,800),(134,900)],[(340,600),(404,650),(430,740),(440,840)],[(262,640),(320,740),(356,820)]): lawn(s,[(a,Y(b)) for a,b in pts])
  r=random.Random(5)
  for _ in range(26): flower(s,r.uniform(8,466),Y(r.uniform(712,985)),r.uniform(.6,1),r.choice(('red','paper','org','pink')))
  carrot(s,306,Y(808),.8,6,True);mushroom(s,30,Y(900),1.2);mushroom(s,452,Y(900),1.1,'org');snail(s,330,Y(938),.46);hen(s,60,Y(956),.6);slug(s,398,Y(946),.5,-1)
  # and what is below it
  s.g();s.path(blob([(-10,Y(690)),(70,Y(712)),(150,Y(700)),(230,Y(716)),(300,Y(702)),(380,Y(690)),(484,Y(702))],False)+f' L484,{Y(660)} L-10,{Y(660)}Z',p['grass']);s.e();strata(s,Y(684),Y(30),seed=4)
  for x in range(4,474,11): h=6+(x*7)%5;s.path(f'M{x-3},{Y(694)} l3,{-h} l3,{h}Z',p['grass'],0)
  # tunnels
  t=lambda pts,w=34: tube(s,[(a,Y(b)) for a,b in pts],w,p['room'],p['soil4'])
  t([(176,250),(210,330),(208,430),(196,540),(194,610)],40);t([(350,250),(330,330),(352,430),(372,560),(366,700)],40);t([(60,440),(120,410),(210,398),(330,404),(420,420)],36);t([(430,410),(424,520),(418,610),(400,690)],36);t([(258,300),(258,190),(258,110)],44);t([(120,330),(150,360),(200,360)],34)
  room(s,[(218,680),(348,682),(364,600),(352,430),(300,398),(262,398),(214,430),(204,600)],'room2')
  room(s,[(170,420),(230,414),(238,330),(210,306),(160,326),(150,380)]);room(s,[(212,300),(258,312),(304,300),(312,236),(296,186),(258,176),(218,186),(202,236)]);room(s,[(228,414),(284,420),(340,414),(350,374),(330,352),(284,346),(236,352),(222,376)],'room')
  room(s,[(172,640),(224,644),(226,540),(208,522),(172,526),(160,590)]);room(s,[(344,640),(386,642),(404,596),(402,540),(376,522),(346,536)])
  room(s,[(134,560),(186,556),(196,500),(170,436),(130,436),(118,500)]);room(s,[(384,480),(424,474),(428,412),(404,372),(374,392),(372,450)])
  room(s,[(330,780),(376,776),(410,704),(396,650),(344,642),(318,680),(310,740)],'room2')
  # what stands in the rooms
  toaster(s,238,Y(284),.3);kettle(s,222,Y(212),.34);dog(s,300,Y(210),.34,-1);mop(s,282,Y(196),.3)
  s.g(147,Y(480));s.rect(-20,-14,40,5,p['soil2'],.8);s.rect(-20,6,40,5,p['soil2'],.8);s.rect(-20,-22,6,40,p['soil3'],.8);[s.rect(-12,a,30,5,p[c],.8,'rx="2"') for a,c in((-19,'red'),(1,'teal'))];s.e()
  s.g(320,Y(306));s.ell(0,0,12,12,p['grey2']);s.ell(0,0,7,7,p['yel'],.8);s.e()
  bx=209;s.g();s.rect(bx-11,Y(411),22,88,p['grey2'],1,'rx="4"');s.rect(bx-5,Y(417),10,7,p['grey']);s.e();text(s,bx+1,Y(424),'BATTERY',7,p['red'] if k!='b' else None)
  s.g();s.ell(258,Y(231),30,24,p['soil2']);s.ell(258,Y(231),24,18,p['paper'],.8);s.e();carrot(s,258,Y(234),.3,80);[text(s,a,Y(b),t_,7.4,p['dark']) for a,b,t_ in((258,278,'TEX'),(230,247,'NURSE'),(286,247,'BISCUIT'),(258,181,'MOP'))]
  sign(s,283,Y(404),'SIDE JOBS',9,64,p['yel']);sign(s,197,Y(630),'QUESTS',8,46,p['yel']);sign(s,370,Y(630),'QUESTS',8,46,p['yel'])
  sign(s,346,Y(757),'THE BURROW',8.6,68,p['yel']);sign(s,284,Y(676),'WE ARE OUT!',8.4,66,p['red'],p['white'])
  sign(s,158,Y(590),'CLOVER',6.6,34,p['grn'],p['white'],-14)
  for n,x,y,t_ in(('L',172,386,'FIZZ'),('R',405,418,'FIZZ')): text(s,x,Y(y-4),t_,8,p['red'] if k!='b' else None)
  text(s,440,Y(617),'CANNON',8,p['white'],-86,p['dark']);text(s,430,Y(570),'LOAD THE CANNON',8.4,p['white'],-90,p['dark'])
  text(s,196,Y(262),'JUNK',9,p['white'],0,p['dark']);text(s,265,Y(711),'BIG CAP',8,p['dark'] if k!='b' else None)
  for n,x,y,t_,a in(('',118,500,'STAIRS',18),('',110,803,'RADIO',10),('',158,803,'BACK WAY',9),('',190,882,'U-TURN',3),('',278,868,'JUMP!',4),('',449,707,'OVER THE HILL',-80)): text(s,x,Y(y),t_,8.6,p['white'],-90+a if a>-20 else a,p['dark'])
  # neighbours in the walls
  for f,a in((mole,(66,Y(520),.62)),(newt,(32,Y(600),.52)),(earwig,(446,Y(470),.4)),(slug,(110,Y(612),.36))): f(s,*a)
  rabbit(s,440,Y(612),.4,-1,'kid');rabbit(s,150,Y(372),.34,1,'kid');beetle(s,100,Y(560),.8,30);beetle(s,352,Y(330),.8,-20);beetle(s,452,Y(520),.7,50);beetle(s,28,Y(470),.7,10)
  # what the gardener lost
  s.g(330,Y(300),.7,rot=-14);s.path('M-16,-20 L4,-20 L6,4 C20,6 28,10 26,20 L-16,20Z',p['soil2']);s.rect(-18,18,46,6,p['dark']);s.e();s.g(188,Y(208),.6,rot=12);s.ell(0,0,18,14,p['blue']);s.path('M16,-4 l14,-10 l2,6 l-12,12Z',p['blue']);s.ell(0,-14,5,4,p['yel']);s.line('M-17,-6 q-14,2 -10,14 q4,4 12,0',p['blue'],4);s.e()
  # the badge at the way out
  s.g(258,Y(150));star(s,0,0,40,16,p['yel'],.86);s.ell(0,0,29,29,p['red']);s.e();arctext(s,258,Y(150),22,'DIG DIG DIG',9,p['white'],sp=1.6);arctext(s,258,Y(150),29,'ONCE MORE',9,p['white'],True,sp=1.4);carrot(s,258,Y(90),.75,0,True);carrot(s,238,Y(78),.5,-24);carrot(s,278,Y(78),.5,24)
  # either side of the flippers
  for q in(0,1):
    X=(lambda x:x) if not q else (lambda x:474-x);pt=[(X(0),Y(236)),(X(40),Y(262)),(X(58),Y(262)),(X(160),Y(200)),(X(196),Y(86)),(X(196),Y(34)),(X(0),Y(34))];ps=' '.join(f'{a},{b}' for a,b in pt);s.clip(f'<polygon points="{ps}"/>');ground_c=p[('teal','red')[q]];s.raw=k!='b';s.rect(0,Y(280),474,250,ground_c if k!='b' else p['room'],0);s.raw=False;rays(s,X(60),Y(120),260,mix(ground_c,p['paper'],.25) if k!='b' else p['grass'],20,.7)
    if not q: rabbit(s,60,Y(128),1.05,1,'hazel');carrot(s,136,Y(112),.7,18);sign(s,92,Y(62),'HAZEL OPENS ANYTHING',8.6,122,p['paper'])
    else: rabbit(s,414,Y(128),1.05,-1,'thump');mushroom(s,340,Y(104),1.1);sign(s,382,Y(62),'NO DIGGING AFTER TEN',8.6,122,p['paper'])
    s.unclip();s.add(f'<g filter="url(#art)"><polygon points="{ps}" fill="none" stroke="{p["dark"] if k!="b" else p["lines"][0]}" stroke-width="7"/><polygon points="{ps}" fill="none" stroke="{p["yel"]}" stroke-width="3"/></g>')
  # lanes
  for x,t_,c in((33,'MIND THE GAP','red'),(130,'THIS WAY','teal'),(411,'THIS WAY','teal'),(452,'MIND THE GAP','red')): s.g();s.rect(x-8,Y(400),16,118,p[c],1,'rx="8"');s.e();text(s,x+3.4,Y(341),t_,9,p['white'],-90)
  for l in LAMPS: lampring(s,l,{a:p[b] for a,b in RING.items()},p['red'])
  # launch lane: a ladder up to the lawn
  s.raw=k!='b';s.rect(474,0,40,H,p['soil4'],0);s.raw=False;[s.rect(a,0,5,H,p['fur'],.8) for a in(480,503)];[s.rect(480,i*29+6,28,6,p['room2'],.8,'rx="2"') for i in range(40)]
  for i,t_ in enumerate(('UP','UP','UP','OOPS','UP','UP','OUT')): sign(s,494,Y(120+i*120),t_,9,34,p['paper'],None,-4+i%3*4)
  rabbit(s,494,Y(1010),.42,1,'kid')
  return s.svg()
PLATES=[[(4,1160),(4,1050),(30,1094),(80,1144),(130,1162)],[(510,1160),(510,1060),(486,1104),(430,1148),(380,1162)],[(9,434),(66,446),(120,482),(122,500),(102,552),(96,610),(60,700),(9,760)],[(449,740),(464,700),(464,655),(446,612),(450,480),(440,452),(471,426),(471,790)]]
def plastics(k):
  s=A(k);p=s.p;ground(s,p['grass2'])
  def cut(pts,c,c2,f,w=2.6): q=' '.join(f'{x},{Y(y)}' for x,y in pts);s.clip(f'<polygon points="{q}"/>');s.raw=k!='b';xs=[a for a,_ in pts];ys=[Y(b) for _,b in pts];s.rect(min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys),p[c] if k!='b' else p['room'],0);s.raw=False;rays(s,(min(xs)+max(xs))/2,(min(ys)+max(ys))/2,300,p[c2] if k!='b' else p['grass'],16,.55);f();s.unclip();s.add(f'<polygon points="{q}" fill="none" stroke="{p["dark"]}" stroke-width="{w*2.6}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["paper"] if k!="b" else p["lines"][1]}" stroke-width="{w}" stroke-linejoin="round"/>')
  cut([(355,268),(384,382),(393,300)],'red','org',lambda:carrot(s,377,Y(326),.62,-8),3)
  cut(PLATES[0],'teal','blue',lambda:beetle(s,34,Y(1134),1.1,-30));cut(PLATES[1],'teal','blue',lambda:beetle(s,482,Y(1134),1.1,30))
  cut(PLATES[2],'org','yel',lambda:(rabbit(s,48,Y(520),.72,1,'scruff'),text(s,34,Y(640),'THE LAUNCHER',10,p['white'],-78,p['dark'])));cut(PLATES[3],'teal','blue',lambda:(fox(s,459,Y(560),.36),mushroom(s,461,Y(690),.6),beetle(s,460,Y(472),.6)));return s.svg()
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p;sky(s,w,h,640,170,96)
  s.g();s.path(blob([(-10,300),(150,262),(330,300),(520,268),(720,300),(880,262),(1010,296)],False)+' L1010,570 L-10,570Z',p['grass']);s.e()
  for x,y,z,c in((110,286,1.4,'red'),(250,296,1.1,'org'),(820,288,1.5,'teal'),(940,290,1.1,'red')): cottage(s,x,y,z,c)
  for x,y,z in((30,300,1.5),(180,294,1.1),(330,306,1.2),(730,304,1.3),(890,290,1.2)): tree(s,x,y,z)
  carrot(s,420,250,2.2,-10,True);mushroom(s,520,270,1.9);hen(s,610,268,.95,-1)
  s.g();s.path(blob([(-10,352),(160,334),(380,350),(620,336),(820,352),(1010,338)],False)+' L1010,570 L-10,570Z',p['grass2']);s.e();strata(s,378,620,1000,3,1.2);[s.path(f'M{x-4},382 l4,{-9-(x*7)%6} l4,{9+(x*7)%6}Z',p['grass2'],0) for x in range(4,1000,14)]
  for pts in([(500,350),(500,430),(500,520)],[(90,480),(300,470),(500,500),(700,470),(910,480)]): tube(s,pts,56,p['room'],p['soil4'])
  for x,y,a,b in((130,470,110,62),(330,480,88,60),(690,480,92,60),(886,470,108,62)): s.g();s.ell(x,y,a,b,p['room2']);s.e()
  door(s,500,424,86);rabbit(s,330,470,1.1,1,'scruff');mole(s,246,486,.8);badger(s,886,464,1.1,-1);rabbit(s,690,470,1.15,-1,'kid');newt(s,770,486,.8,-1);dog(s,96,484,.95);toaster(s,166,486,.9);kettle(s,404,500,.7);mop(s,616,500,.75);earwig(s,966,500,.5);beetle(s,46,500,1);beetle(s,824,520,.9,40)
  rabbit(s,214,300,1.5,1,'hazel');rabbit(s,766,300,1.5,-1,'thump');fox(s,942,346,.8,-1)
  s.add(f'<g filter="url(#art)"><rect x="8" y="8" width="{w-16}" height="{h-16}" rx="10" fill="none" stroke="{p["dark"] if k!="b" else p["lines"][0]}" stroke-width="16"/><rect x="15" y="15" width="{w-30}" height="{h-30}" rx="8" fill="none" stroke="{p["paper"]}" stroke-width="3"/></g>')
  title(s,500,116,104);sign(s,500,158,'TWO HUNDRED RABBITS WANT TO SEE THE SUN',20,520,p['red'] if k!='b' else p['room'],p['white']);return s.svg()
def ramps(k):
  s=A(k,300,700);p=s.p
  for i,(t_,c,c2,fs) in enumerate((('STAIRS','soil2','room',(beetle,mole,rabbit)),('BACK WAY','grass2','grass',(snail,hen,slug)),('OVER THE HILL','org','yel',(fox,rabbit,dog)))):
    x=i*100;s.clip(f'<rect x="{x}" y="0" width="100" height="700"/>');s.raw=k!='b';s.rect(x,0,100,700,p[c],0);s.rect(x+12,0,76,700,p[c2],0);s.raw=False
    for j in range(16): s.rect(x+12,j*44+10,76,5,p['soil3'] if i==0 else p[c],0)
    for j in range(5): fs[j%3](s,x+50,60+j*92,.62)
    s.g();s.rect(x+26,470,48,168,p['paper'],1,'rx="6"');s.e();text(s,x+60,554,t_,24 if len(t_)<10 else 20,p['red'] if k!='b' else None,-90,font=p['font']);[s.path(f'M{x+20},{694-j*20} l30,-18 l30,18 l0,-9 l-30,-18 l-30,18Z',p['red'],.8) for j in range(2)];s.unclip()
  return s.svg()
def cap(k):
  s=A(k,200,200);p=s.p;s.raw=k!='b';s.ell(100,100,99,99,p['dark'],0);s.raw=False;s.g();s.ell(100,100,93,93,p['red']);s.e();rays(s,100,100,91,mix(p['red'],p['dark'],.2),16,.9);s.g();s.ell(100,100,60,60,p['yel']);s.path('M112,48 L74,108 L98,108 L86,152 L130,88 L104,88Z',p['white']);s.e();arctext(s,100,100,70,'SHAKE WELL',21,p['white'],sp=3);arctext(s,100,100,85,'SHAKE WELL',21,p['white'],True,sp=3);return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p;ground(s,p['grass2']);strata(s,44,160,w,6)
  for x,L in((20,('RULE ONE','Pack your lunch, then ask in the burrow.','Five letters open the round door.')),(636,('RULE TWO','Three targets load the cannon.','Never wake the badger. Tickle him.'))):
    s.g();s.rect(x+4,14,284,84,p['paper'],1,'rx="7"');s.e();text(s,x+146,46,L[0],21,p['red'] if k!='b' else None,font=p['font'])
    for i,t_ in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{66+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="{"#2b2a26" if k!="b" else "#a8ffc0"}">{t_}</text>')
  title(s,474,72,40);return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p;ground(s,p['sky']);s.g();s.path(blob([(-10,40),(200,28),(420,42),(640,28),(860,42),(1178,30)],False)+f' L{w+10},100 L-10,100Z',p['grass']);s.e();strata(s,66,120,w,9)
  for i in range(14):
    x=44+i*84;(lambda f:f(s,x,46,.62) if f in(hen,snail,slug,fox) else f(s,x,60,.8))((cottage,hen,tree,snail,cottage,fox,tree,slug)[i%8])
  return s.svg()
if __name__=='__main__': run(dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,300,700,1.8),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8)))
