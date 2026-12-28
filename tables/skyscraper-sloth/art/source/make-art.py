"""Draws all artwork of Skyscraper Sloth as SVG. See README.md in this folder."""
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
# a = travel poster with airbrush shade, b = the architect's drawing, c = the town at night, all in neon
LOOK={
'a':dict(mode='flat',fx='spray',top='grain',sky='#f2673a',sky2='#f9a648',sun='#ffe3a0',night='#4a2360',night2='#8a2f6a',leaf='#1f8a6a',leaf2='#0f5a54',leaf3='#0b3a42',water='#2aa6a8',water2='#8fe0cf',stone='#c98a5a',stone2='#8a4f4a',tower='#f6d9a8',tower2='#d9926a',paper='#ffeccb',paper2='#f0cc98',red='#e03a3e',org='#f7902f',yel='#ffcf56',grn='#35a874',teal='#2aa6a8',blue='#3f7fb8',pink='#f27a8a',vio='#7a3f8a',fur='#9a6a44',fur2='#f0d6a4',grey='#a89aa8',dark='#24133a',white='#fff8ea',eye='#24133a',txt='#ffeccb',font='bowlby-one',label='staatliches',fz=.86,lz=1.14),
'b':dict(mode='line',fx='none',top='grain',ground='#143f7a',lines=('#4f86c6','#f4f9ff'),sky='#143f7a',sky2='#19498a',sun='#1d5298',night='#123a72',night2='#19498a',leaf='#194f8c',leaf2='#164684',leaf3='#123a72',water='#1d5a9c',water2='#8ab8ea',stone='#1d5298',stone2='#184886',tower='#2560a8',tower2='#1d5298',paper='#ffffff',paper2='#cfe2f8',red='#e8f2ff',org='#cfe2f8',yel='#ffffff',grn='#9cc4ee',teal='#9cc4ee',blue='#7fb0e6',pink='#cfe2f8',vio='#7fb0e6',fur='#9cc4ee',fur2='#f4f9ff',grey='#8ab8ea',dark='#0f3264',white='#ffffff',eye='#0f3264',txt='#f4f9ff',font='architects-daughter',label='architects-daughter',fz=1.02,lz=.94),
'c':dict(mode='neon',fx='glow',top='',ground='#0c0820',dim='#5a3a9a',sky='#0c0820',sky2='#160e34',sun='#ff5ac8',night='#0a0618',night2='#1a1040',leaf='#2af0a0',leaf2='#12a878',leaf3='#0a3a40',water='#20d8ff',water2='#a0f4ff',stone='#ff9a3a',stone2='#a04ad0',tower='#ff5ac8',tower2='#7a4aff',paper='#fff0d8',paper2='#ffc890',red='#ff3a5a',org='#ff8a2a',yel='#ffe04a',grn='#4aff8a',teal='#20e8d8',blue='#4a9aff',pink='#ff8ad8',vio='#b06aff',fur='#ffb070',fur2='#ffe8c0',grey='#b0a8d8',dark='#0c0820',white='#ffffff',eye='#0c0820',txt='#fff0f8',font='monoton',label='bungee',fz=.9,lz=.76)}
RING={'#ff4a3a':'red','#ffd23a':'yel','#4ae06a':'grn','#ff9a3a':'org','#4aa8ff':'blue','#ffffff':'paper','#b070ff':'vio','#38d8c8':'teal'}
# ------------------------------------------------------------------ the star and the others
def sloth(s,x,y,z,flip=1,pose='sit'):
  """Mo: long arms, three claws, and eyes that were open a moment ago."""
  p=s.p;f=p['fur'];s.g(x,y,z,flip)
  def claws(a,b,r): s.add(f'<g transform="translate({a},{b}) rotate({r})">');[s.path(f'M{i*6-2.4},-2 C{i*6-4},-14 {i*7},-20 {i*8},-22 C{i*7+3},-14 {i*6+3},-8 {i*6+2.6},-2Z',p['paper'],.6) for i in(-1,0,1)];s.ell(0,2,11,9,f);s.add('</g>')
  if pose!='head':
    if pose=='sit': s.path('M-34,64 C-46,20 -26,0 0,0 C26,0 46,20 34,64Z',f);s.path('M-20,64 C-26,30 -12,16 0,16 C12,16 26,30 20,64Z',p['fur2'],.8)
    if pose=='sit':
      for q in(-1,1): s.path(f'M{q*24},8 C{q*50},14 {q*58},38 {q*46},56 L{q*34},50 C{q*42},38 {q*36},26 {q*20},24Z',f)
      claws(-41,54,200);claws(41,54,160);claws(-20,68,185);claws(20,68,175)
    if pose=='climb':
      s.path('M-30,60 C-36,20 -24,0 0,0 C24,0 36,20 30,60 C16,70 -16,70 -30,60Z',f);s.path('M-20,6 C-40,-8 -46,-34 -34,-62 L-22,-58 C-30,-36 -26,-16 -8,-2Z',f);s.path('M20,6 C44,2 52,-16 44,-40 L56,-42 C66,-12 52,14 26,22Z',f);claws(-29,-62,8);claws(50,-44,-4);claws(-26,64,190);claws(26,62,170)
  s.path('M-32,-18 C-34,-48 -18,-58 0,-58 C18,-58 34,-48 32,-18 C30,4 14,10 0,10 C-14,10 -30,4 -32,-18Z',f);s.path('M-25,-16 C-28,-38 -12,-42 0,-34 C12,-42 28,-38 25,-16 C24,0 12,5 0,5 C-12,5 -24,0 -25,-16Z',p['fur2'],.8)
  [s.path(f'M{q*4},-20 C{q*8},-32 {q*22},-28 {q*26},-12 C{q*16},-8 {q*6},-10 {q*4},-20Z',p['stone2'],.8) for q in(-1,1)];eye(s,-11,-19,5);eye(s,11,-19,5);[s.path(f'M{q*11-5.4},-19.5 A5.4,5.6 0 0 1 {q*11+5.4},-19.5Z',p['fur2'],.6) for q in(-1,1)];s.ell(0,-8,6.4,4.4,p['dark'],0);s.line('M-11,-2 Q0,7 11,-2',p['dark'],1.8);[s.path(f'M{a},-55 q{b},-12 {b*2},-11 q-2,8 {-b*.6},12Z',p['grn'],.7) for a,b in((-9,-3),(-1,1),(8,4))];s.e()
def leaf(s,x,y,z,rot=0,c='leaf'):
  p=s.p;s.g(x,y,z,rot=rot);s.path('M0,0 C-26,-18 -30,-62 0,-96 C30,-62 26,-18 0,0Z',p[c]);s.line('M0,-4 L0,-86',mix(p[c],p['dark'],.35),1.6);[s.line(f'M0,{-18-i*14} q{q*8},-4 {q*(17-i*2.4)},-13',mix(p[c],p['dark'],.35),1.1) for q in(-1,1) for i in range(5)];s.e()
def palm(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-7,0 C-4,-40 4,-70 14,-96 L20,-94 C14,-66 10,-36 8,0Z',p['stone2']);[s.line(f'M{-4+i*3},{-12-i*17} l{11-i},-3',p['dark'],1.4) for i in range(5)]
  for a in(-165,-125,-85,-45,-5): t=math.radians(a);u,v=17+44*math.cos(t),-96+30*math.sin(t);s.path(f'M17,-96 Q{17+26*math.cos(t):.1f},{-112+20*math.sin(t):.1f} {u:.1f},{v+14:.1f} Q{17+24*math.cos(t):.1f},{-98+18*math.sin(t):.1f} 17,-96Z',p['leaf'])
  [s.ell(17+q*6,-92,4.6,4.6,p['org'],.8) for q in(-1,1)];s.e()
def fern(s,x,y,z,rot=0,c='leaf2',n=5): [leaf(s,x,y,z*(1-.08*abs(i-(n-1)/2)),rot+(i-(n-1)/2)*30,c) for i in range(n)]
def kite(s,x,y,z,rot=0,c='red'):
  p=s.p;s.g(x,y,z,rot=rot);s.line('M0,30 q10,10 0,20 q-10,10 2,20',p['white'],1.6);[s.path(f'M{a},{b} l-6,-4 l0,8Z M{a},{b} l6,-4 l0,8Z',p['yel'],.6) for a,b in((5,40),(-4,58))];s.poly([(0,-34),(22,-6),(0,32),(-22,-6)],p[c]);s.poly([(0,-34),(22,-6),(0,-6)],p['paper'],.7);s.poly([(-22,-6),(0,-6),(0,32)],p['paper'],.7);s.e()
def parrot(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-4,20 C-10,40 -14,56 -10,70 L2,66 L8,22Z',p['blue']);s.path('M-18,-4 C-20,20 -8,34 4,30 C20,24 22,0 16,-16Z',p['red']);s.path('M-16,-2 C-34,8 -34,28 -26,42 C-12,34 -4,18 -4,2Z',p['yel']);s.path('M-18,-20 C-18,-42 18,-42 18,-18 C18,-4 -14,-2 -18,-20Z',p['red']);s.path('M14,-28 C32,-28 32,-10 22,-4 C22,-12 16,-14 12,-14Z',p['paper']);eye(s,4,-24,6.4);s.path('M-10,-34 q-8,-12 -16,-10 q4,6 2,10 q4,2 14,0Z',p['yel'],.8);s.e()
def tortoise(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);[s.ell(a,30,9,7,p['grn']) for a in(-22,18)];s.path('M26,16 C40,14 40,-10 52,-10 C66,-8 62,14 50,16 C44,20 38,26 26,26Z',p['grn']);s.path('M-38,26 C-40,-26 32,-28 32,26Z',p['stone']);[s.poly([(a+9*math.cos(i*PI/3),b+8*math.sin(i*PI/3)) for i in range(6)],p['stone2'],.8) for a,b in((-18,6),(2,-2),(18,10),(-2,16))];eye(s,52,-3,4.4);s.path('M42,-12 C46,-22 60,-20 62,-10 Z',p['red'],.8);s.rect(-18,-32,24,10,p['yel'],1,'rx="2"');text(s,-6,-24.5,'NO 7',8,p['dark']);s.e()
def frog(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);[s.path(f'M{q*16},20 C{q*40},4 {q*46},30 {q*30},38 L{q*10},36Z',p['leaf2']) for q in(-1,1)];s.path('M-28,8 C-30,-16 30,-16 28,8 C28,34 -28,34 -28,8Z',p['grn']);[s.ell(q*14,-14,9.5,9.5,p['grn']) for q in(-1,1)];eye(s,-14,-15,6);eye(s,14,-15,6);s.path('M-20,6 Q0,24 20,6 Q0,12 -20,6Z',p['dark'],0);s.e()
def goose(s,x,y,z,flip=1,c='teal'):
  p=s.p;s.g(x,y,z,flip);s.path('M-34,20 C-50,8 -52,0 -48,-6 C-34,4 -20,0 -4,2 C10,4 12,-12 8,-30 C4,-56 30,-56 30,-36 C30,-20 28,0 30,16 C32,38 -14,44 -34,20Z',p['white']);s.path('M-28,12 C-16,4 4,8 8,20 C-6,30 -20,24 -28,12Z',p['paper2'],.8);s.path('M28,-42 L50,-36 L28,-30Z',p['org']);eye(s,19,-41,4.4);s.line('M12,-50 l11,4',p['dark'],2.4);s.path('M6,-22 C14,-16 24,-16 30,-20 L30,-10 C22,-6 12,-6 7,-10Z',p[c],.9);[s.line(f'M{a},34 l0,12 l9,0',p['org'],3) for a in(-6,8)];s.e()
def camera(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);[s.line(f'M0,12 L{a},54',p['stone2'],3.4) for a in(-20,0,20)];s.rect(-20,-12,38,26,p['dark'] if s.k=='a' else p['grey'],1,'rx="3"');s.path('M18,-6 L34,-12 L34,14 L18,8Z',p['grey']);[(s.ell(a,-22,13,13,p['grey']),[s.ell(a+7*math.cos(i*2*PI/3),-22+7*math.sin(i*2*PI/3),3.4,3.4,p['dark'],0) for i in range(3)]) for a in(-14,12)];s.e()
def lady(s,x,y,z,flip=1):
  """The director, who has had enough."""
  p=s.p;s.g(x,y,z,flip);[s.rect(a,30,9,24,p['dark'],1) for a in(-11,2)];s.path('M-20,34 C-24,4 -14,-8 0,-8 C14,-8 24,4 20,34Z',p['paper']);s.path('M14,2 L34,-8 L32,-14 L52,-24 L56,-4 L36,-4 L18,12Z',p['red']);s.path('M-14,-22 C-16,-44 16,-44 14,-22 C14,-8 -14,-8 -14,-22Z',p['fur2']);s.path('M-20,-28 L20,-32 L16,-40 C14,-52 -14,-50 -16,-36Z',p['org']);[s.ell(q*6,-24,4.6,4.6,p['dark'],0) for q in(-1,1)];s.path('M2,-14 l10,-2 l-4,7Z',p['red'],0);s.path('M-12,-10 L0,2 L12,-10 L10,-4 L0,8 L-10,-4Z',p['teal'],.8);s.e()
def yarn(s,x,y,z):
  p=s.p;s.g(x,y,z);[s.line(f'M{q*12},{-4+i*6} q{q*16},{-16+i*7} {q*30},{4+i*8}',p['pink'],3) for q in(-1,1) for i in range(4)];s.ell(0,6,21,19,p['teal']);[s.line(f'M{-18+i*4},{-2+i*4} q18,{-12+i*2} {36-i*4},{2}',p['water2'],1.4) for i in range(4)];eye(s,-7,-3,6);eye(s,7,-3,6);s.path('M-6,12 q6,5 12,0',p['dark'],0);s.e()
def squid(s,x,y,z):
  p=s.p;s.g(x,y,z);[s.path(f'M{a-4},10 C{a*1.4-5},24 {a*1.7-6},30 {a*1.5-4},42 L{a*1.5+4},42 C{a*1.7+4},28 {a*1.4+4},22 {a+4},10Z',p['pink']) for a in(-16,-6,6,16)];s.path('M-22,14 C-26,-34 26,-34 22,14Z',p['pink']);eye(s,-8,-4,6);eye(s,8,-4,6);s.e()
def lizard(s,x,y,z,flip=1):
  p=s.p;s.g(x,y,z,flip);s.path('M-14,30 C-40,34 -44,8 -28,0 C-32,16 -20,18 -10,10Z',p['org']);s.path('M-16,34 C-22,0 14,-4 16,34Z',p['org']);[s.rect(-13,a,26,5,p['yel'],0) for a in(12,22)];s.path('M-14,-2 C-18,-26 14,-30 30,-14 C36,-6 20,4 -14,-2Z',p['org']);eye(s,2,-15,5.4);s.e()
def building(s,x,y,w,h,c,step=0,r=None,lit='yel'):
  """A house with a stepped top and lit windows; y is the ground."""
  p=s.p;r=r or random.Random(int(x*7+h));s.g(x,y)
  if step: s.rect(-w*.32,-h-step,w*.64,step+4,p[c]);s.rect(-w*.12,-h-step*1.7,w*.24,step*.8,p[c]);s.line(f'M0,{-h-step*1.6} l0,{-step}',p[c],2)
  s.rect(-w/2,-h,w,h,p[c]);n=max(2,int(w/9));m=int(h/12)
  for i in range(n):
    for j in range(m):
      if r.random()<.72: s.rect(-w/2+(i+.5)*w/n-2.2,-h+6+j*12,4.4,6.4,p[lit] if r.random()<.6 else mix(p[c],p['dark'],.4),0)
  s.e()
def train(s,x,y,z): p=s.p;s.g(x,y,z);s.rect(-60,-30,120,40,p['leaf'],1,'rx="8"');s.rect(-60,-6,120,5,p['yel'],0);[s.rect(-52+i*21,-24,15,14,p['yel'],.8,'rx="2"') for i in range(5)];[s.ell(a,13,7,7,p['dark']) for a in(-40,-22,22,40)];s.e()
def title(s,x,y,size,two=False):
  p=s.p;z=size*p['fz'];wd={'a':.7,'b':.62,'c':.86}[s.k];rows=['SKYSCRAPER','SLOTH'] if two else ['SKYSCRAPER SLOTH'];s.add('<g filter="url(#art)">' if s.k!='a' else '<g>')
  for j,t in enumerate(rows):
    yy=y+j*size*1.0;sz=z*(1 if j==0 or not two else 1.0)
    b=f'x="{x}" text-anchor="middle" font-family="{p["font"]}" font-size="{sz:.1f}" letter-spacing="{size*.03:.1f}"'
    if s.k=='a': s.add(f'<text y="{yy+size*.07:.1f}" {b} fill="{p["dark"]}" stroke="{p["dark"]}" stroke-width="{size*.16:.1f}" stroke-linejoin="round">{t}</text><text y="{yy:.1f}" {b} fill="{s.grad([(0,p["paper"],1),(.5,p["yel"],1),(1,p["org"],1)])}">{t}</text>')
    elif s.k=='b': s.add(f'<text y="{yy:.1f}" {b} fill="none" stroke="#fff" stroke-width="{size*.05:.1f}">{t}</text>')
    else: s.add(f'<text y="{yy:.1f}" {b} fill="{p[("sun","yel")[j%2]]}">{t}</text>')
  s.add('</g>')
def grid(s):
  s.raw=True
  for i in range(0,int(s.w)+1,10): s.line(f'M{i},0 L{i},{s.h}','#8ab8ea',.35 if i%50 else .9,'opacity=".28"')
  for i in range(0,int(s.h)+1,10): s.line(f'M0,{i} L{s.w},{i}','#8ab8ea',.35 if i%50 else .9,'opacity=".28"')
  s.raw=False
def dusk(s,w,h,sx,sy,sr,low):
  """The sky: bands of a sunset, or nothing but paper."""
  p=s.p;ground(s,p['sky'])
  if s.k=='a':
    s.raw=True;s.rect(0,0,w,low,s.grad([(0,p['night'],1),(.45,p['night2'],1),(.75,p['sky'],1),(1,p['sky2'],1)]),0);s.raw=False
    r=random.Random(4);[s.ell(r.uniform(4,w),r.uniform(2,low*.4),1.1,1.1,p['paper'],0,'opacity=".8"') for _ in range(int(w/12))]
  if s.k=='b': grid(s)
  rays(s,sx,sy,max(w,h)*1.2,p['sun'] if s.k=='a' else p['sky2'],20,.16 if s.k=='a' else .5)
  if s.k=='a':
    for i in range(3): s.raw=True;s.ell(sx,sy,sr*(1.5-i*.18),sr*(1.5-i*.18),p['yel'],0,'opacity=".18"');s.raw=False
  s.g();s.ell(sx,sy,sr,sr,p['sun']);s.e()
def cloud(s,x,y,z,c='paper'): p=s.p;s.g(x,y,z);s.path('M-60,8 L60,8 C66,-2 50,-8 42,-4 C38,-18 18,-20 12,-10 C4,-24 -22,-20 -24,-8 C-36,-14 -48,-8 -46,-1 C-58,-3 -64,2 -60,8Z',p[c],.9);s.e()
# ------------------------------------------------------------------ the table
def playfield(k):
  s=A(k);p=s.p;dusk(s,W,H,265,Y(690),86,Y(470));r=random.Random(8)
  # the jungle under the roof of leaves
  s.g();s.path(blob([(-10,Y(1060)),(100,Y(1085)),(240,Y(1060)),(360,Y(1090)),(484,Y(1070))],False)+f' L484,-20 L-10,-20Z',p['leaf3']);s.e()
  for i in range(12): leaf(s,20+i*40,Y(1165),.95+.2*(i%3),180+((i*37)%50-25),('leaf2','leaf','leaf3')[i%3])
  # the town on the right, the mountain on the left
  for i,(x,h,w,c) in enumerate(((352,320,44,'night2'),(392,380,40,'vio'),(434,340,46,'night2'),(468,400,38,'vio'),(330,220,36,'vio'),(376,240,40,'stone2'),(418,220,44,'night'),(460,260,40,'stone2'))): building(s,x,Y(600),w,h,c,18 if i<4 else 10)
  s.g();s.path(f'M-10,{Y(1010)} L40,{Y(1040)} L84,{Y(1000)} L120,{Y(1036)} L168,{Y(960)} L196,{Y(850)} L222,{Y(760)} L200,{Y(600)} L-10,{Y(600)}Z',p['stone2']);s.e();s.g();s.path(f'M40,{Y(1040)} L84,{Y(1000)} L96,{Y(900)} L70,{Y(780)} L-10,{Y(820)} L-10,{Y(1010)}Z',p['stone'],.9);s.e()
  s.g();s.path(f'M18,{Y(1010)} C30,{Y(900)} 44,{Y(820)} 40,{Y(700)} L74,{Y(700)} C70,{Y(820)} 58,{Y(920)} 44,{Y(1020)}Z',p['water']);s.e();[s.line(f'M{30+i*7},{Y(990-i*14)} C{40+i*6},{Y(880)} {48+i*6},{Y(800)} {46+i*6},{Y(712)}',p['water2'],1.3,'opacity=".8"') for i in range(4)]
  # streets and paths to the shots
  for pts,c in(([(150,560),(110,680),(86,800),(82,930)],'yel'),([(190,560),(160,690),(134,790),(128,900)],'yel'),([(265,690),(266,760),(266,900)],'yel'),([(320,640),(326,760),(324,1000)],'yel'),([(420,600),(434,690),(452,800),(454,960)],'yel'),([(420,590),(330,680),(262,716),(214,770)],'org'),([(420,590),(320,696),(250,776),(216,850)],'org')):
    d=blob([(a,Y(b)) for a,b in pts],False);s.raw=True;s.line(d,{'a':p['night2'],'b':p['night2'],'c':p['night2']}[k],19,'opacity=".6"');s.raw=False;s.line(d,p[c],1.6,'stroke-dasharray="7 6"')
  s.g();s.path(f'M112,{Y(790)} L196,{Y(790)} L214,{Y(700)} L240,{Y(622)} L120,{Y(612)} L98,{Y(700)}Z',p['stone']);s.e()
  for j in range(7): [s.rect(112+i*22+(j%2)*10-j*1,Y(784-j*24),19,20,p['stone2'],0,'opacity=".3" rx="3"') for i in range(5)]
  sign(s,152,Y(775),'THE LOST PANTRY',8.4,82,p['yel'])
  # the great tower: the lamps are its floors
  s.g();s.path(f'M196,{Y(440)} L204,{Y(606)} L222,{Y(618)} L226,{Y(662)} L246,{Y(676)} L252,{Y(712)} L265,{Y(756)} L278,{Y(712)} L284,{Y(676)} L304,{Y(662)} L308,{Y(618)} L326,{Y(606)} L334,{Y(440)}Z',p['tower2']);s.e();s.g();s.path(f'M214,{Y(440)} L220,{Y(606)} L236,{Y(618)} L240,{Y(662)} L265,{Y(700)} L290,{Y(662)} L294,{Y(618)} L310,{Y(606)} L316,{Y(440)}Z',p['tower']);s.e()
  for y in range(446,606,9): [s.rect(x,Y(y),3.4,5,p['org'] if (x+y)%5 else p['yel'],0,'opacity=".75"') for x in(200+(606-y)*.04,206+(606-y)*.03,322-(606-y)*.03,328-(606-y)*.04)]
  sloth(s,196,Y(618),.44,1,'climb')
  # jungle floor with the river
  s.g();s.path(blob([(-10,Y(640)),(60,Y(626)),(130,Y(604)),(180,Y(520)),(214,Y(452)),(330,Y(446)),(376,Y(520)),(420,Y(560)),(484,Y(596))],False)+f' L484,{Y(30)} L-10,{Y(30)}Z',p['leaf2']);s.e()
  s.g();s.path(blob([(130,Y(630)),(70,Y(610)),(66,Y(540)),(62,Y(460)),(56,Y(390)),(58,Y(250)),(50,Y(200)),(-14,Y(200)),(-14,Y(660)),(60,Y(660))]),p['water']);s.e();[s.line(f'M{22+i%2*9},{Y(610-i*28)} q7,-5 14,0 q7,5 14,0',p['water2'],1.5) for i in range(13)]
  for a in((8,300,.62,30),(4,420,.6,60),(18,540,.55,70),(470,440,.7,-50),(474,540,.7,-70),(466,350,.6,-30),(350,470,.6,20),(390,380,.6,-10)): leaf(s,a[0],Y(a[1]),a[2],a[3],'leaf')
  # leaves on the ground, and the way he came
  for i in range(46):
    x,y=r.uniform(76,462),r.uniform(70,430)
    leaf(s,x,Y(y),r.uniform(.2,.42),r.uniform(0,360),'leaf3' if i%3 else 'leaf')
  for i,(x,y) in enumerate(((258,96),(276,112),(256,180),(276,196),(258,214),(276,230))): s.g(x,Y(y),.5,rot=(-1)**i*8);s.ell(0,4,8,7,p['fur2'],0,'opacity=".7"');[s.ell(q*6,-7,2.4,5,p['fur2'],0,'opacity=".7"') for q in(-1,0,1)];s.e()
  # the laundry pit
  s.g(160,Y(470));s.ell(0,0,46,42,p['dark']);s.ell(0,0,36,32,p['vio']);s.e();[s.line(f'M{160+30*math.cos(a):.1f},{Y(470)+26*math.sin(a):.1f} q8,-8 14,0',p['pink'],2.4) for a in(.5,1.6,2.8,4,5.2)];sign(s,152,Y(520),'LAUNDRY PIT',7.6,54,p['paper'],None,-3)
  s.line(f'M96,{Y(556)} C130,{Y(536)} 170,{Y(536)} 216,{Y(556)}',p['white'],1.4)
  for x,c,q in((112,'red',0),(134,'yel',4),(160,'pink',5),(186,'org',2)): s.g(x,Y(548-q));s.path('M-5,0 L5,0 L5,15 C8,18 12,18 12,23 L1,23 C-4,22 -5,18 -5,14Z',p[c],.8);s.e()
  # letters on a rope of leaves, and the star above the gate
  s.g();s.path(f'M146,{Y(352)} C200,{Y(450)} 330,{Y(452)} 390,{Y(352)} L372,{Y(340)} C330,{Y(410)} 210,{Y(410)} 164,{Y(340)}Z',p['stone2']);s.e()
  for i in(1,2,3,4,5,6,7,8): x,y=AT[f'letter{i}'];s.g(x,Y(y));star(s,0,0,20,12,p['yel'],.84);s.e()
  for x,t_ in((196,('TRAIN','GEESE','KITES')),(334,('TOWER','FILM','LAUNDRY'))): s.g(x+(18 if x<265 else -18),Y(315));s.rect(-24,-68,48,136,p['stone'],1,'rx="5"');s.rect(-29,-76,58,11,p['stone2']);s.rect(-29,66,58,11,p['stone2']);s.e()
  s.g(265,Y(312));s.ell(0,-2,34,40,p['leaf3']);s.e();sloth(s,265,Y(304),.82,1,'head');sign(s,265,Y(250),'PLEASE KEEP QUIET',8,74,p['paper'])
  # kites, clouds and the crew
  cloud(s,392,Y(640),.5);cloud(s,440,Y(590),.4,'paper2');kite(s,354,Y(588),.5,24,'red');kite(s,352,Y(532),.5,-14,'teal');kite(s,372,Y(560),.42,40,'org')
  camera(s,398,Y(530),.62,-1)
  sign(s,452,Y(566),'QUIET CAVE',7.4,40,p['yel'])
  s.g(380,Y(750));[s.rect(q*32-5,-20,10,70,p['stone'],1) for q in(-1,1)];s.path('M-46,-18 L0,-42 L46,-18Z',p['red']);s.e()
  palm(s,440,Y(420),.55,-1);tortoise(s,364,Y(424),.34)
  parrot(s,436,Y(640),.34,-1)
  ink=p['dark']
  for x,y,t_,a in((62,820,'ROUND THE BACK',-86),(110,880,'THE CLIFFS',-88),(244,850,'TRAIN',-90),(346,840,'RIVER',-90),(478,800,'FIST!',-90)): text(s,x,Y(y),t_,8.4,p['white'],a,ink,.34)
  # either side of the flippers
  for q in(0,1):
    X=(lambda x:x) if not q else (lambda x:474-x+56);pt=[(X(0) if not q else 474,Y(214)),(X(40),Y(196)),(X(106),Y(202)),(X(166),Y(164)),(X(214),Y(86)),(X(214),Y(34)),(X(0) if not q else 474,Y(34))];ps=' '.join(f'{a},{b}' for a,b in pt);s.clip(f'<polygon points="{ps}"/>');c=p[('night2','vio')[q]];s.raw=k=='a';s.rect(0,Y(224),474,200,c if k=='a' else p['night'],0);s.raw=False;rays(s,X(80),Y(40),280,p['org'] if k=='a' else p['sky2'],18,.35 if k=='a' else .8)
    if not q: fern(s,20,Y(40),.8,20);sloth(s,74,Y(104),.92);lady(s,150,Y(92),.8,-1);sign(s,92,Y(48),'TAKE FORTY-ONE',9,96,p['paper'])
    else: fern(s,462,Y(40),.8,-30);goose(s,410,Y(116),.95,-1,'grn');goose(s,452,Y(100),.8,-1,'blue');tortoise(s,352,Y(84),.62,-1);sign(s,402,Y(48),'DO NOT FEED THE GEESE',9,122,p['paper'])
    s.unclip();s.add(f'<g filter="url(#art)"><polygon points="{ps}" fill="none" stroke="{p["dark"] if k=="a" else p["lines"][0] if k=="b" else p["dim"]}" stroke-width="7"/><polygon points="{ps}" fill="none" stroke="{p["yel"]}" stroke-width="2.6"/></g>')
  for x,t_,c in((42,'LEAP','blue'),(84,'UH OH','red'),(118,'HOME','teal'),(412,'HOME','teal'),(453,'UH OH','red')): s.g();s.rect(x-8,Y(352),16,72,p[c],1,'rx="8"');s.e();text(s,x+3.4,Y(316),t_,9.4,p['white'],-90)
  for l in LAMPS: lampring(s,l,{a:p[b] for a,b in RING.items()},p['org'] if k=='a' else p['water'])
  # launch lane: the outside of a very tall house
  s.raw=k=='a';s.rect(474,0,40,H,p['night'],0);s.raw=False
  for i in range(48): [s.rect(a,i*24.4+4,8,13,p['yel'] if (i*7+a)%5 else p['vio'],.6 if k!='a' else 0,'rx="1"') for a in(479,490.5,502)]
  for i in range(6): sign(s,494,Y(160+i*170),f'{200*(i+1)} FT',8,34,p['paper'])
  sloth(s,494,Y(1080),.32,1,'climb');return s.svg()
PLATES=[[(4,1160),(4,1050),(30,1094),(80,1144),(130,1162)],[(510,1160),(510,1060),(486,1104),(430,1148),(380,1162)],[(96,583),(136,579),(143,560),(146,514),(120,496),(88,444),(76,428),(80,460),(92,555)],[(353,744),(361,800),(372,842),(398,842),(408,800),(410,732)],[(434,482),(446,470),(472,468),(472,424),(440,446)],[(80,765),(100,712),(92,694),(78,712)]]
PLATES[5]=[(92,768),(109,714),(101,695),(90,712)]
def plastics(k):
  s=A(k);p=s.p;ground(s,p['leaf3'])
  def cut(pts,c,c2,f,w=2.4): q=' '.join(f'{x},{Y(y)}' for x,y in pts);s.clip(f'<polygon points="{q}"/>');xs=[a for a,_ in pts];ys=[Y(b) for _,b in pts];s.raw=k=='a';s.rect(min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys),p[c] if k=='a' else p['night2'],0);s.raw=False;rays(s,(min(xs)+max(xs))/2,max(ys),260,p[c2],16,.5);f();s.unclip();s.add(f'<polygon points="{q}" fill="none" stroke="{p["dark"]}" stroke-width="{w*2.6}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["yel"] if k!="b" else "#ffffff"}" stroke-width="{w}" stroke-linejoin="round"/>')
  cut([(140,356),(170,268),(137,288)],'red','org',lambda:leaf(s,149,Y(282),.6,8),3);cut([(358,268),(391,356),(395,286)],'red','org',lambda:leaf(s,384,Y(282),.6,-8),3)
  cut(PLATES[0],'night2','red',lambda:leaf(s,4,Y(1162),1.1,135));cut(PLATES[1],'night2','red',lambda:leaf(s,510,Y(1162),1.1,225))
  cut(PLATES[2],'org','yel',lambda:(s.g(),s.ell(116,Y(548),17,17,p['yel']),s.e(),text(s,103,Y(500),'MIND THE SOCKS',8.6,p['white'],66,p['dark'])))
  cut(PLATES[3],'stone','stone2',lambda:sign(s,381,Y(822),'KNOCK',9,36,p['yel']));cut(PLATES[4],'vio','pink',lambda:leaf(s,462,Y(428),.5,10));cut(PLATES[5],'leaf','leaf2',lambda:leaf(s,98,Y(700),.55,-4,'grn'));return s.svg()
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p;dusk(s,w,h,560,360,150,470)
  for i,(x,hh,ww,c) in enumerate(((60,150,70,'vio'),(140,220,64,'night2'),(212,170,70,'stone2'),(290,240,60,'vio'),(780,230,66,'vio'),(850,170,76,'stone2'),(930,260,70,'night2'),(984,180,60,'vio'))): building(s,x,480,ww,hh,c,24)
  building(s,560,500,170,250,'tower2',60);building(s,560,500,120,270,'tower',52);s.line('M560,150 L560,120',p['tower'],4)
  cloud(s,730,190,1.2);cloud(s,350,230,1.1);cloud(s,470,300,.7,'paper2');kite(s,700,262,1,24,'red');kite(s,776,230,.8,-18,'teal');kite(s,392,300,.8,-24,'org')
  s.g();s.path(blob([(-10,440),(120,420),(280,452),(430,436),(600,458),(760,436),(900,452),(1010,430)],False)+' L1010,580 L-10,580Z',p['leaf2']);s.e();[palm(s,x,470,1.3,q) for x,q in((44,1),(960,-1),(330,1))]
  sloth(s,560,330,1.75,1,'climb')
  for i in range(17): leaf(s,i*63,570,1.1+.25*(i%3),(i*41)%60-30,('leaf','leaf3','leaf2')[i%3])
  lady(s,170,440,1.35);camera(s,262,446,1.25,-1);goose(s,760,452,1.3,-1,'grn');goose(s,850,460,1.15,-1,'blue');tortoise(s,404,484,1.0);frog(s,930,500,.9);parrot(s,96,470,1.0);yarn(s,676,496,.9)
  s.add(f'<g filter="url(#art)"><rect x="9" y="9" width="{w-18}" height="{h-18}" fill="none" stroke="{p["paper"] if k!="c" else p["water"]}" stroke-width="{12 if k=="a" else 4}"/></g>')
  title(s,500,96 if k!='c' else 92,74 if k!='c' else 62);sign(s,218,142,'THE TALLEST FILM OF THE YEAR',19,320,p['red'] if k=='a' else p['night'],p['white']);sign(s,806,142,'HE TAKES HIS TIME',19,220,p['red'] if k=='a' else p['night'],p['white']);return s.svg()
def ramps(k):
  s=A(k,300,700);p=s.p
  for i,(t_,c,c2) in enumerate((('THE CLIFFS','stone','stone2'),('KITES!','night2','vio'),('EXPRESS','leaf','leaf2'))):
    x=i*100;s.clip(f'<rect x="{x}" y="0" width="100" height="700"/>');s.raw=k=='a';s.rect(x,0,100,700,p[c] if k=='a' else p['night'],0);s.rect(x+10,0,80,700,p[c2] if k=='a' else p['night2'],0);s.raw=False
    if i==0:
      for j in range(24): [s.rect(x+12+a*20+(j%2)*9,j*30+2,17,25,p['stone'],.7,'rx="4" opacity=".7"') for a in range(4)]
      [sloth(s,x+50,90+j*160,.6,1-2*(j%2),'climb') for j in range(3)]
    elif i==1: [cloud(s,x+30+(j%2)*40,40+j*70,.4,'paper2') for j in range(7)];[kite(s,x+50+(-1)**j*10,70+j*105,.75,(-1)**j*20,('red','teal','org','yel')[j]) for j in range(4)]
    else: [s.rect(x+16,j*22,68,7,p['stone2']) for j in range(32)];[s.rect(a,0,5,700,p['grey']) for a in(x+26,x+69)];[train(s,x+50,120+j*170,.62) for j in range(3)]
    s.g();s.rect(x+28,500,44,150,p['paper'],1,'rx="5"');s.e();text(s,x+60,575,t_,25,p['red'],-90);[s.path(f'M{x+22},{696-j*18} l28,-16 l28,16 l0,-8 l-28,-16 l-28,16Z',p['yel'],.8) for j in range(2)];s.unclip()
  return s.svg()
def cap(k): s=A(k,200,200);p=s.p;s.ell(100,100,96,96,p['leaf']);sloth(s,100,118,1.5,1,'head');return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p;ground(s,p['leaf3'] if k=='a' else p['night']);k=='b' and grid(s);rays(s,474,120,560,p['leaf2'] if k=='a' else p['sky2'],30,.7);[leaf(s,x,h+8,.8,(x*7)%50-25,('leaf','leaf2')[x%2]) for x in range(316,640,29)]
  for x,L in((20,('ACT ONE','Hit the gong, go in, and choose a scene.','Lit yellow shots lift the sloth.')),(636,('ACT TWO','Drop the log to reach the small flipper.','Eight letters call two cross geese.'))):
    s.g();s.rect(x+4,14,284,84,p['paper'],1,'rx="5"');s.e();text(s,x+146,46,L[0],22,p['red'])
    for i,t_ in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{66+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="{"#24133a" if k=="a" else "#ffffff"}">{t_}</text>')
  title(s,474,48,{'a':34,'b':38,'c':30}[k],True);return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p;dusk(s,w,h,584,70,30,90)
  for i in range(24): building(s,600+i*25,92,22,(22+(i*37)%34),('vio','night2','stone2')[i%3],6)
  for i in range(22): leaf(s,i*27,96,.45+.1*(i%3),(i*41)%60-30,('leaf','leaf2','leaf3')[i%3])
  [palm(s,60+i*130,90,.6,1-2*(i%2)) for i in range(4)];[parrot(s,120+i*180,34,.42) for i in range(3)];[kite(s,720+i*110,24,.4,(-1)**i*20,('red','yel','teal','org')[i]) for i in range(4)];sloth(s,584,56,.42,1,'climb');return s.svg()
if __name__=='__main__': run(dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,300,700,1.8),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8)))
