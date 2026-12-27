"""Draws all artwork of Ghoul House as SVG. See README.md in this folder."""
import base64, json, math, os, random, re, sys
H=1168;W=514;PI=math.pi
def f64(n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
FONT={n:f64(n) for n in('creepster','luckiest-guy','mystery-quest','special-elite','londrina-solid')}
HERE=os.path.dirname(os.path.abspath(__file__))
LAMPS=json.load(open(os.path.join(HERE,'../../table.json')))['lamps'];AT={l['id']:l['pos'] for l in LAMPS}
# a = midnight cartoon, b = black and white film, c = paper cut-outs
LOOK={
'a':dict(line='#170a26',sw=2.6,sky='#12a5b8',sky2='#7fe9e0',night='#35136b',night2='#4d2192',floor='#a3186f',floor2='#7a0f5c',stone='#5b62b8',stone2='#3f4692',paper='#fff3d0',paper2='#f2d9a0',red='#ff3d3d',red2='#b81438',org='#ff8a1f',yel='#ffd21f',yel2='#fff09a',slime='#8ee01f',slime2='#4b9d0f',teal='#17c6bd',teal2='#0b8791',vio='#8a4df0',vio2='#5a28b8',skin='#a9dc86',skin2='#7ab85c',hair='#d8c6ff',wood='#b8682f',wood2='#8a4520',grey='#8f88b8',grey2='#645c94',dark='#241040',white='#ffffff',blue='#38a8ff',pink='#ff7ad0',eye='#170a26',txt='#fff3d0',font='creepster',label='luckiest-guy',fz=1.1,lz=.82),
'b':dict(line='#0c0c0e',sw=1.8,sky='#8d8d90',sky2='#d9d8d4',night='#26262a',night2='#38383d',floor='#4a4a4e',floor2='#3a3a3e',stone='#77777a',stone2='#5a5a5e',paper='#efede6',paper2='#cfccc3',red='#d0202a',red2='#8a1018',org='#b9b7b0',yel='#efede6',yel2='#ffffff',slime='#c8c6bf',slime2='#8c8a85',teal='#a5a3a0',teal2='#6c6b6a',vio='#6f6e72',vio2='#4a494e',skin='#d2d0c8',skin2='#a3a19b',hair='#f2f0ea',wood='#8a8883',wood2='#5e5c59',grey='#9a9996',grey2='#686766',dark='#141416',white='#ffffff',blue='#b5b3ae',pink='#dcdad3',eye='#0c0c0e',txt='#f4f2ea',font='mystery-quest',label='special-elite',fz=1.0,lz=.9),
'c':dict(line='#00000000',sw=0,sky='#f2894a',sky2='#ffc46b',night='#2b2350',night2='#3a3068',floor='#4b3a7c',floor2='#5a4890',stone='#6f74a8',stone2='#565b8e',paper='#fff1da',paper2='#f3d8b0',red='#e2483d',red2='#a92f3a',org='#f2793a',yel='#ffc145',yel2='#ffe2a0',slime='#a8c34a',slime2='#728f2f',teal='#4fa79c',teal2='#2f7a78',vio='#7b5ea7',vio2='#54407f',skin='#b7cf8e',skin2='#8fae68',hair='#efe4f4',wood='#a8623c',wood2='#7c432a',grey='#a49cbf',grey2='#746c96',dark='#1d1838',white='#fffaf0',blue='#6fa8d6',pink='#ee9aa8',eye='#1d1838',txt='#fff1da',font='londrina-solid',label='londrina-solid',fz=1.16,lz=1.06)}
class A:
  def __init__(s,k,w=W,h=H): s.k=k;s.p=LOOK[k];s.o=[];s.d=[];s.w=w;s.h=h;s.n=0
  def st(s,m=1):
    if not m: return ''
    p=s.p
    return f'stroke="{p["line"]}" stroke-width="{p["sw"]*m:.2f}" stroke-linejoin="round" stroke-linecap="round"' if p['sw'] else ''
  def add(s,x): s.o.append(x)
  def grad(s,stops,rad=False,x1=0,y1=0,x2=0,y2=1):
    s.n+=1;i=f'g{s.n}';t='radialGradient' if rad else 'linearGradient';c='' if rad else f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"'
    s.d.append(f'<{t} id="{i}" {c}>'+''.join(f'<stop offset="{o}" stop-color="{q}" stop-opacity="{a}"/>' for o,q,a in stops)+f'</{t}>');return f'url(#{i})'
  def poly(s,pts,fill,m=1,ex=''): s.add(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{fill}" {s.st(m)} {ex}/>')
  def path(s,d,fill,m=1,ex=''): s.add(f'<path d="{d}" fill="{fill}" {s.st(m)} {ex}/>')
  def line(s,d,c,w,ex=''): s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w:.2f}" stroke-linecap="round" stroke-linejoin="round" {ex}/>')
  def ell(s,x,y,a,b,fill,m=1,ex=''): s.add(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def rect(s,x,y,w,h,fill,m=1,ex=''): s.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def g(s,t='translate(0,0)',style=True): s.add(f'<g transform="{t}"{" filter=%surl(#art)%s"%(chr(34),chr(34)) if style else ""}>')
  def e(s): s.add('</g>')
  def clip(s,shape): s.n+=1;s.d.append(f'<clipPath id="k{s.n}">{shape}</clipPath>');s.add(f'<g clip-path="url(#k{s.n})">')
  def pat(s,w,h,inner,rot=0): s.n+=1;i=f'p{s.n}';s.d.append(f'<pattern id="{i}" width="{w}" height="{h}" patternUnits="userSpaceOnUse" patternTransform="rotate({rot})">{inner}</pattern>');return f'url(#{i})'
  def unmirror(s,t):
    """A shadow on a mirrored group would fall the wrong way, so the mirroring moves to a group inside."""
    out=[];st=[]
    for q in re.split(r'(<g[ >][^>]*>|<g>|</g>)',t):
      if q.startswith('</g'): out.append('</g>'*st.pop())
      elif q.startswith('<g') and 'filter=' in q and 'scale(-' in q: out.append(q.replace('scale(-','scale(')+'<g transform="scale(-1,1)">');st.append(2)
      else:
        if q.startswith('<g'): st.append(1)
        out.append(q)
    assert not st;return ''.join(out)
  def svg(s):
    p=s.p;fnt=''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{d})}}" for n,d in FONT.items() if n in(p['font'],p['label']))
    s.d.append({
      # A brush that is not quite steady.
      'a':'<filter id="art" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2" xChannelSelector="R" yChannelSelector="G"/></filter>',
      # A soft old lens.
      'b':'<filter id="art" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="1.6" dy="2.6" stdDeviation="2.4" flood-color="#000" flood-opacity=".6"/></filter>',
      # Paper that lies on top of paper.
      'c':'<filter id="art" x="-12%" y="-12%" width="126%" height="134%"><feDropShadow dx="1.4" dy="2.8" stdDeviation="1.5" flood-color="#0c0820" flood-opacity=".62"/></filter>'}[s.k])
    s.d.append('<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="8" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.5 0 0 0 -.55"/></filter>')
    top=''
    flat=s.w==200 and s.h==200
    if s.k=='b' and not flat: top=f'<rect width="{s.w}" height="{s.h}" filter="url(#grain)" opacity=".26" style="mix-blend-mode:overlay"/>'
    if s.k=='c' and not flat: top=f'<rect width="{s.w}" height="{s.h}" filter="url(#grain)" opacity=".14" style="mix-blend-mode:multiply"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}"><defs><style>{fnt}</style>{"".join(s.d)}</defs>{s.unmirror("".join(s.o))}{top}</svg>'
Y=lambda v:H-v
def text(s,x,y,t,size,fill=None,rot=0,edge=None,ew=.24,font=None,sp=.3):
  fill=fill or s.p['txt'];e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else '';z=size*(s.p['lz'] if font is None else s.p['fz'])
  s.add(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="middle" font-family="{font or s.p["label"]}" font-size="{z:.1f}" letter-spacing="{sp}" fill="{fill}" {e} transform="rotate({rot:.1f} {x:.1f} {y:.1f})">{t}</text>')
def arctext(s,cx,cy,r,t,size,fill,below=False,sp=1.2):
  s.n+=1;i=f't{s.n}';s.d.append(f'<path id="{i}" d="M{cx-r},{cy} A{r},{r} 0 0 {0 if below else 1} {cx+r},{cy}"/>')
  s.add(f'<text font-family="{s.p["label"]}" font-size="{size*s.p["lz"]:.1f}" fill="{fill}" letter-spacing="{sp}" text-anchor="middle"><textPath href="#{i}" startOffset="50%">{t}</textPath></text>')
# ------------------------------------------------------------------ things
def eye(s,x,y,r,dx=.25,dy=.1,c=None,lid=0):
  p=s.p;s.ell(x,y,r,r,p['white'],.6);s.ell(x+r*dx,y+r*dy,r*.5,r*.55,c or p['eye'],0);s.ell(x+r*(dx+.15),y+r*(dy-.25),r*.16,r*.16,'#fff',0)
  if lid: s.path(f'M{x-r},{y} A{r},{r} 0 0 1 {x+r},{y} Q{x},{y-r*(1-lid)} {x-r},{y}Z',p['skin2'],.6)
def teeth(s,x,y,w,n,h,c=None):
  for i in range(n): a=x+i*w/n;s.poly([(a,y),(a+w/n,y),(a+w/n/2,y+h)],c or s.p['white'],.5)
def web(s,x,y,r,a0=0,a1=90,o=.5):
  p=s.p;c=p['white'];n=5;A_=[math.radians(a0+(a1-a0)*i/(n-1)) for i in range(n)]
  for a in A_: s.line(f'M{x},{y} L{x+r*math.cos(a):.1f},{y+r*math.sin(a):.1f}',c,.9,f'opacity="{o}"')
  for j in(.3,.52,.74,.95):
    d='';
    for i,a in enumerate(A_):
      u,v=x+r*j*math.cos(a),y+r*j*math.sin(a)
      if i: b=(a+A_[i-1])/2;d+=f' Q{x+r*j*.84*math.cos(b):.1f},{y+r*j*.84*math.sin(b):.1f} {u:.1f},{v:.1f}'
      else: d=f'M{u:.1f},{v:.1f}'
    s.line(d,c,.9,f'opacity="{o}"')
def spider(s,x,y,z,drop=0):
  p=s.p
  if drop: s.line(f'M{x},{y} L{x},{y-drop}',p['white'],.8,'opacity=".7"')
  s.g(f'translate({x},{y}) scale({z})');[s.line(f'M{q*5},0 q{q*9},{-9+i*5} {q*(13+i%2*2)},{2+i*5}',p['line'] if s.k=='a' else p['dark'],1.7) for q in(-1,1) for i in range(4)];s.ell(0,2,8,8,p['vio'] if s.k!='b' else p['dark'],1);[eye(s,q*3,-1,2.6,0,.2) for q in(-1,1)];s.e()
def bat(s,x,y,z,rot=0):
  p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');[s.path(f'M{q*4},-2 C{q*14},-16 {q*26},-16 {q*38},-8 C{q*32},-4 {q*30},2 {q*30},8 C{q*24},2 {q*19},4 {q*17},10 C{q*12},4 {q*8},6 {q*4},9Z',p['dark'],1) for q in(-1,1)];s.path('M-7,-8 L-6,-17 L-1,-10 L1,-10 L6,-17 L7,-8 C9,8 4,14 0,14 C-4,14 -9,8 -7,-8Z',p['dark'],1);[s.ell(q*3,-3,1.9,1.9,p['yel'],0) for q in(-1,1)];s.e()
def moon(s,x,y,r):
  p=s.p;s.ell(x,y,r*1.5,r*1.5,s.grad([(0.55,p['yel2'],.55),(1,p['yel2'],0)],True),0);s.g();s.ell(x,y,r,r,p['yel2'],1);s.e();[s.ell(x+a*r,y+b*r,c*r,c*r*.9,p['yel'] if s.k!='b' else p['paper2'],0,'opacity=".75"') for a,b,c in((-.35,-.3,.2),(.3,.15,.26),(-.2,.5,.13),(.45,-.45,.1))]
def cloud(s,x,y,z,c): s.g(f'translate({x},{y}) scale({z})');s.path('M-64,10 C-74,-4 -52,-14 -42,-8 C-36,-26 -8,-26 0,-12 C12,-24 40,-18 38,-4 C56,-10 70,4 58,10Z',c,.8);s.e()
def tomb(s,x,y,z,t='R.I.P.',rot=0,cross=False):
  p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})')
  if cross: s.path('M-5,20 L-5,-8 L-17,-8 L-17,-18 L-5,-18 L-5,-32 L5,-32 L5,-18 L17,-18 L17,-8 L5,-8 L5,20Z',p['grey'],1)
  else: s.path('M-20,20 L-20,-14 C-20,-38 20,-38 20,-14 L20,20Z',p['grey'],1);s.path('M-14,20 L-14,-12 C-14,-29 14,-29 14,-12 L14,20Z',p['grey2'],.6);text(s,0,-3,t,10,p['paper']);s.line('M-6,6 l5,4 l-3,6',p['line'] if s.p['sw'] else p['dark'],1)
  s.path('M-28,21 q5,-9 9,-2 q5,-9 9,-1 q6,-8 10,0 q6,-8 9,1 q6,-7 9,2Z',p['slime2'],.8);s.e()
def tree(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-12,0 C-4,-30 -10,-52 -4,-72 C-16,-84 -34,-82 -44,-96 C-34,-90 -22,-92 -12,-90 C-22,-104 -20,-116 -26,-128 C-16,-118 -10,-106 -2,-96 C2,-112 -2,-128 4,-142 C6,-126 10,-112 8,-96 C18,-106 32,-106 42,-122 C40,-104 26,-94 12,-80 C10,-56 8,-28 18,0Z',p['dark'],1);s.ell(2,-46,4,6,p['night2'],0);s.e()
def skull(s,x,y,z,flip=1,c=None):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-20,-4 C-22,-34 22,-34 20,-4 C20,6 14,8 13,10 L12,22 L-12,22 L-13,10 C-14,8 -20,6 -20,-4Z',c or p['paper'],1);[s.ell(q*8,-3,5.6,6.4,p['dark'],0) for q in(-1,1)];[s.ell(q*8,-2,1.8,1.8,p['red'],0) for q in(-1,1)];s.path('M0,3 L-3,9 L3,9Z',p['dark'],0);[s.line(f'M{i*5},14 L{i*5},21',p['dark'],1.4) for i in(-1,0,1)];s.e()
def candle(s,x,y,z):
  p=s.p;s.ell(x,y-20*z,20*z,24*z,s.grad([(0,p['yel'],.55),(1,p['yel'],0)],True),0);s.g(f'translate({x},{y}) scale({z})');s.rect(-5,-14,10,24,p['paper'],1,'rx="2"');s.path('M-5,-12 q2,10 4,2 q2,8 6,-2Z',p['paper2'],0);s.path('M0,-34 C7,-26 6,-17 0,-16 C-6,-17 -5,-25 0,-34Z',p['org'],.8);s.ell(0,-20,2,3,p['yel2'],0);s.rect(-10,9,20,5,p['yel'],1,'rx="2"');s.e()
def reel(s,x,y,r,c=None,rot=0,hub=True):
  p=s.p;s.g(f'translate({x},{y}) rotate({rot})');s.ell(0,0,r,r,c or p['grey'],1)
  for i in range(5): a=i*2*PI/5;s.ell(r*.58*math.cos(a),r*.58*math.sin(a),r*.24,r*.24,p['dark'],.7)
  if hub: s.ell(0,0,r*.2,r*.2,p['yel'],.7)
  s.e()
def popcorn(s,x,y,z,rot=0):
  p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');[s.ell(a,b,6.4,6,p['yel2'],.8) for a,b in((-14,-17),(-5,-22),(5,-23),(14,-17),(-9,-13),(0,-14),(9,-13),(20,-30),(-19,-34))];s.path('M-20,-12 L20,-12 L14,24 L-14,24Z',p['white'],1);[s.poly([(-20+i*8,-12),(-15.6+i*8,-12),(-11+i*5.8,24),(-14+i*5.8,24)],p['red'],0) for i in range(5)];eye(s,-5,2,4.4);eye(s,6,2,4.4);s.path('M-8,10 Q0,18 8,10 Z',p['dark'],.5);s.e()
def strip(s,x0,y0,x1,y1,w=34,frames=None,c=None,holes=None,f2=None):
  """A piece of film between two points."""
  p=s.p;L=math.hypot(x1-x0,y1-y0);a=math.degrees(math.atan2(y1-y0,x1-x0));s.g(f'translate({x0},{y0}) rotate({a:.1f})');s.rect(0,-w/2,L,w,c or p['dark'],1,'rx="1.5"');s.e()
  s.add(f'<g transform="translate({x0},{y0}) rotate({a:.1f})">');n=int(L/7.4);u=L/n
  for i in range(n): [s.rect((i+.5)*u-1.9,q*(w/2-3.6)-1.5,3.8,3,holes or p['paper'],0,'rx=".8"') for q in(-1,1)]
  n=frames or max(1,round(L/w*1.1));u=L/n
  for i in range(n): s.rect(i*u+1.6,-w/2+6.6,u-3.2,w-13.2,(f2 or p['night2']) if i%2 else p['night'],0,'rx="1"')
  s.e()
def gloop(s,x,y,z,flip=1,arms=True):
  """What grew in the mixer."""
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-46,44 C-58,34 -44,22 -42,6 C-42,-36 -18,-50 4,-48 C34,-46 44,-16 42,8 C44,24 60,34 46,44 C40,50 34,40 26,46 C18,52 10,42 0,47 C-10,52 -18,42 -28,47 C-36,51 -40,48 -46,44Z',p['slime'],1.2);s.path('M-30,-18 C-26,-34 -12,-42 -2,-41 C-14,-34 -22,-26 -24,-14Z',p['yel2'],0,'opacity=".6"')
  s.path('M-26,8 C-10,20 20,20 30,4 C32,28 -20,36 -26,8Z',p['dark'],1);teeth(s,-20,11,18,3,8);teeth(s,8,12,18,3,7)
  eye(s,-14,-14,10);eye(s,12,-18,12.5);eye(s,-2,-36,6.5);[s.ell(a,b,r,r,p['slime2'],0,'opacity=".7"') for a,b,r in((30,26,4),(-32,28,5),(20,34,3),(32,-6,3))]
  if arms: [s.path(f'M{q*38},4 C{q*62},6 {q*66},-14 {q*62},-28 C{q*70},-34 {q*76},-24 {q*76},-14 C{q*76},12 {q*60},24 {q*40},20Z',p['slime'],1.2) for q in(-1,1)]
  s.e()
def gargoyle(s,x,y,z,flip=1,guitar=False):
  p=s.p;c,c2=p['grey'],p['grey2'];s.g(f'translate({x},{y}) scale({z*flip},{z})');[s.path(f'M{q*12},-8 C{q*24},-34 {q*46},-42 {q*62},-36 C{q*56},-26 {q*56},-18 {q*60},-8 C{q*48},-10 {q*44},-2 {q*42},8 C{q*32},0 {q*24},4 {q*14},14Z',c2,1.1) for q in(-1,1)]
  s.path('M-20,50 C-34,44 -28,24 -20,16 C-22,-2 22,-2 20,16 C28,24 34,44 20,50Z',c,1.1);[s.ell(q*17,44,11,8,c,1) for q in(-1,1)];s.ell(0,26,10,14,p['paper2'] if s.k=='c' else c2,0,'opacity=".5"')
  s.path('M-18,-14 L-30,-34 L-12,-28 C-6,-34 6,-34 12,-28 L30,-34 L18,-14 C22,8 -22,8 -18,-14Z',c,1.1);[eye(s,q*7,-14,5.4,0,.2,p['red2'] if s.k!='b' else None) for q in(-1,1)];s.line('M-15,-23 L-3,-18 M15,-23 L3,-18',p['line'] if p['sw'] else p['dark'],3);s.path('M-9,-2 Q0,6 9,-2Z',p['dark'],.7);teeth(s,-7,-1.6,5,2,4);teeth(s,2,-1.6,5,2,4)
  if guitar: s.add('<g transform="rotate(-24)">');s.rect(-60,24,58,6,p['wood2'],1);s.path('M-4,16 C8,6 14,18 22,14 C40,8 42,46 24,40 C14,38 8,48 -4,38 C-12,32 -12,22 -4,16Z',p['red'],1.1);s.ell(14,27,5,5,p['dark'],.5);s.rect(-70,20,14,14,p['yel'],1);s.e();s.ell(-20,38,6,5,c,1);s.ell(14,20,6,5,c,1)
  else: s.path('M-20,20 C-28,30 -14,38 -6,32 M20,20 C28,30 14,38 6,32',c,1)
  s.e()
def granny(s,x,y,z,flip=1):
  """Granny Gloom, 312 years old: a tall bun with a candle in it, round glasses, a shawl and slippers."""
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M-34,86 C-44,40 -34,6 0,4 C34,6 46,40 38,86 C22,92 -20,92 -34,86Z',p['vio2'],1.2);[s.path(f'M{-32+i*13},86 q6,9 13,0Z',p['teal'],.9) for i in range(5)];[s.ell(q*14,94,12,6,p['pink'],1) for q in(-1,1)];[s.ell(q*14+4,91,4,3,p['white'],.6) for q in(-1,1)]
  s.path('M-34,28 C-30,2 -12,0 0,6 C12,0 32,2 36,28 L4,54 L0,46 L-4,54Z',p['teal'],1.2);[s.line(f'M{q*(30-i*6)},{30+i*5} l{q*2},8',p['teal2'],2) for q in(-1,1) for i in range(4)];s.ell(0,20,7,7,p['yel'],1);skull(s,0,20,.24)
  # knitting that looks back
  s.path('M-32,34 C-46,46 -30,62 -12,56 L-14,46Z',p['vio'],1.1);s.path('M32,34 C46,46 30,62 12,56 L14,46Z',p['vio'],1.1);[s.ell(q*12,52,7,6,p['skin'],1) for q in(-1,1)]
  s.line('M-18,40 L10,58 M18,40 L-8,60',p['yel'],2.6);s.path('M-14,56 L14,56 L16,76 C6,82 -8,82 -16,76Z',p['red'],1);[eye(s,q*6,66,4) for q in(-1,1)]
  # head
  s.path('M-26,-28 C-34,-58 -18,-72 0,-72 C18,-72 34,-58 26,-28Z',p['hair'],1.2);s.path('M-15,-64 C-26,-84 -14,-102 0,-102 C14,-102 26,-84 15,-64Z',p['hair'],1.2);s.line('M-10,-72 q10,-8 20,0 M-11,-84 q11,-8 22,0 M-5,-95 q5,-4 10,0',p['vio'],1.8)
  s.path('M-23,-30 C-26,-56 26,-56 23,-30 C24,-8 10,10 0,10 C-10,10 -24,-8 -23,-30Z',p['skin'],1.2);[s.path(f'M{q*22},-32 C{q*32},-38 {q*32},-20 {q*22},-22Z',p['skin'],1) for q in(-1,1)];[s.ell(q*27,-17,2.4,4,p['yel'],.7) for q in(-1,1)]
  [s.ell(q*10,-30,9.6,9.6,p['white'],1.1) for q in(-1,1)];[s.ell(q*10-1,-28,3.6,4.2,p['eye'],0) for q in(-1,1)];[s.ell(q*10,-29.4,1.3,1.4,'#fff',0) for q in(-1,1)];[s.path(f'M{q*10-9.6},-32 A9.6,9.6 0 0 1 {q*10+9.6},-32Z',p['vio'],.7) for q in(-1,1)]
  s.path('M-2,-24 C-8,-14 -4,-10 2,-12 C6,-14 4,-20 2,-24Z',p['skin2'],.9);s.path('M-13,-6 Q0,8 14,-8 Q2,-2 -13,-6Z',p['red'],.9);s.poly([(4,-4),(8,-5),(7,1)],p['white'],.5);s.ell(-15,-10,1.8,1.8,p['skin2'],.5);s.line('M-16,-46 q6,-5 11,-1 M16,-46 q-6,-5 -11,-1',p['vio2'],2.4)
  s.rect(-4,-120,8,20,p['paper'],1,'rx="2"');s.path('M0,-140 C8,-131 6,-121 0,-120 C-6,-121 -7,-131 0,-140Z',p['org'],1);s.ell(0,-125,2.2,3.4,p['yel2'],0);s.e()
def ghoul(s,x,y,z,flip=1,skates=True):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})')
  [s.path(f'M{a-7},14 L{a+7},14 L{b+7},40 L{b-7},40Z',p['blue'],1) for a,b in((-8,-16),(9,18))];[s.path(f'M{b-9},38 L{b+7},38 L{b+13},47 L{b-9},47Z',p['red'],1) for b in(-16,18)]
  if skates: [s.ell(b+q,51,4,4,p['yel'],.9) for b in(-16,18) for q in(-5,7)]
  s.path('M-18,-14 C-20,2 -16,16 -14,20 L-6,16 L0,22 L7,16 L16,20 C19,2 20,-8 17,-14Z',p['org'],1.1);s.path('M-17,-10 C-36,-16 -44,-8 -52,-18 L-56,-10 C-48,4 -32,4 -18,2Z',p['skin'],1);s.path('M16,-10 C32,-4 36,4 48,-4 L52,4 C42,16 26,10 15,2Z',p['skin'],1);[s.line(f'M{a},{b} l{c},{d}',p['skin'],3.6) for a,b,c,d in((-54,-14,-6,-5),(-55,-12,-8,1),(50,0,6,-4),(50,2,7,3))]
  s.path('M-18,-22 C-24,-52 20,-56 20,-26 C20,-8 -14,-6 -18,-22Z',p['skin'],1.1);s.path('M-19,-34 C-22,-56 14,-60 20,-36 C10,-44 4,-36 -2,-42 C-8,-34 -14,-42 -19,-34Z',p['vio'],1);eye(s,-6,-28,6.4);eye(s,9,-28,5);s.path('M-8,-17 Q3,-8 14,-18 Q2,-14 -8,-17Z',p['dark'],.8);s.rect(-2,-16,4,4,p['white'],.4);s.line('M-14,-20 l6,3 M-13,-16 l3,-5',p['skin2'],1.4);s.e()
def alien(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');[s.path(f'M{q*8-5},22 l10,0 l2,24 l-14,0Z',p['blue'],1) for q in(-1,1)];[s.ell(q*9,48,9,5,p['white'],1) for q in(-1,1)];s.path('M-17,-10 L17,-10 L20,26 L-20,26Z',p['red'],1.1);text(s,0,14,'U',18,p['yel']);s.path('M-16,-8 C-34,0 -34,18 -26,22 M16,-8 C32,-2 34,-18 40,-22',p['slime'],0);s.line('M-16,-6 C-32,0 -32,14 -26,20',p['slime'],6);s.line('M16,-6 C32,0 34,-14 38,-20',p['slime'],6);s.path('M-24,-34 C-24,-66 24,-66 24,-34 C24,-18 10,-10 0,-10 C-10,-10 -24,-18 -24,-34Z',p['slime'],1.1);[s.line(f'M{q*10},-56 q{q*2},-10 {q*8},-14',p['slime2'],2.4) for q in(-1,1)];[s.ell(q*18,-71,4,4,p['yel'],.8) for q in(-1,1)];eye(s,-10,-36,8,0,.1);eye(s,10,-36,8,0,.1);s.line('M-7,-20 Q0,-15 8,-21',p['dark'],2);s.e()
def brain(s,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})');s.rect(-26,-34,52,64,p['sky2'],1.1,'rx="12" fill-opacity=".9"');s.path('M-18,10 C-26,-2 -20,-20 -6,-20 C0,-28 18,-22 19,-10 C26,0 20,14 8,14 C2,20 -12,20 -18,10Z',p['pink'],1);s.line('M-12,-10 q6,4 2,10 M0,-20 q-2,10 6,12 M-6,8 q8,-6 14,2',p['red2'],1.6);eye(s,-7,0,5);eye(s,7,-1,5);s.rect(-30,28,60,16,p['wood'],1.1,'rx="3"');[s.ell(-16+i*16,36,3.6,3.6,(p['red'],p['yel'],p['slime'])[i],.7) for i in range(3)];s.rect(-28,-44,56,12,p['grey'],1.1,'rx="3"');s.e()
def moose(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');[s.path(f'M{q*10},-34 C{q*18},-40 {q*20},-52 {q*18},-62 L{q*28},-50 L{q*32},-68 L{q*38},-50 L{q*48},-62 L{q*46},-42 C{q*36},-28 {q*22},-28 {q*12},-26Z',p['paper2'],1) for q in(-1,1)];s.path('M-24,50 L-20,2 C-20,-10 20,-10 20,2 L24,50Z',p['red2'],1.1);s.path('M-8,-6 L0,14 L8,-6Z',p['white'],.8);s.path('M-3,2 L3,2 L4,20 L0,26 L-4,20Z',p['yel'],.7);s.path('M-16,-34 C-16,-46 16,-46 16,-34 C16,-24 22,-16 20,-8 C18,4 -18,4 -20,-8 C-22,-16 -16,-24 -16,-34Z',p['wood'],1.1);s.ell(0,-7,15,9,p['wood2'],.8);[s.ell(q*6,-8,2.6,3.2,p['dark'],0) for q in(-1,1)];[eye(s,q*7,-28,5) for q in(-1,1)];s.e()
def glove(s,x,y,z,rot=0,c=None):
  p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');s.path('M-16,34 L-18,4 C-30,-2 -34,-14 -32,-20 C-24,-22 -20,-12 -14,-8 L-15,-34 C-14,-42 -6,-42 -5,-34 L-4,-14 L-3,-40 C-2,-48 6,-48 7,-40 L7,-14 L10,-34 C12,-42 20,-40 19,-32 L17,-8 L22,-22 C26,-28 32,-24 30,-17 L20,12 L16,34Z',c or p['paper'],1.1);s.line('M-7,2 l0,14 M1,2 l0,14 M9,2 l0,14',p['line'] if p['sw'] else p['grey'],1.4);s.rect(-19,30,38,10,p['red'],1,'rx="3"');s.e()
def wolf(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-26,50 L-22,0 C-18,-10 18,-10 22,0 L26,50Z',p['vio2'],1.1);s.path('M-9,-6 L0,18 L9,-6Z',p['white'],.8);s.path('M-3,2 L3,2 L4,18 L0,24 L-4,18Z',p['red'],.7);s.path('M20,4 C34,0 40,-14 36,-26 L46,-28 C52,-10 44,14 24,18Z',p['vio2'],1);s.ell(41,-30,8,8,p['wood'],1);s.rect(34,18,24,18,p['wood2'],1,'rx="2"');s.path('M40,18 q5,-7 12,0',p['wood2'],0)
  s.path('M-20,-20 L-26,-46 L-10,-38 C-4,-42 4,-42 10,-38 L24,-48 L20,-22 L26,-14 L16,-12 C8,0 -8,0 -14,-10 L-25,-10Z',p['wood'],1.1);s.path('M-2,-22 C12,-28 26,-22 28,-14 C24,-4 6,0 -4,-6Z',p['wood2'],1);s.ell(27,-17,4,3.4,p['dark'],0);teeth(s,6,-7,18,4,6);eye(s,-4,-27,5);eye(s,8,-28,5);s.e()
def snail(s,x,y,z,flip=1,hat=False):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-40,30 C-30,18 14,24 22,8 C24,-8 44,-10 46,6 C48,24 34,34 22,34 L-34,34Z',p['slime'],1.1);s.ell(-8,4,26,25,p['org'],1.1);s.line('M-8,4 m0,0 c4,-6 10,0 6,6 c-6,8 -20,2 -16,-10 c4,-14 28,-12 28,6',p['red2'],3);[s.line(f'M{36+q*4},-4 l{q*5},-16',p['slime'],3) for q in(-1,1)];[eye(s,36+q*9,-22,5) for q in(-1,1)];s.path('M30,14 q8,6 14,-2',p['slime2'],.6)
  if hat: s.path('M-28,-14 C-24,-40 2,-44 16,-30 L24,-24 L12,-14Z',p['red'],1);s.rect(-31,-18,46,8,p['white'],1,'rx="4"');s.ell(24,-23,5,5,p['white'],.8)
  s.e()
def count(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-36,50 C-34,10 -28,-8 -20,-22 L0,-10 L20,-22 C28,-8 34,10 36,50Z',p['dark'],1.1);s.path('M-18,-20 C-26,-8 -26,30 -22,50 L22,50 C26,30 26,-8 18,-20 L0,-6Z',p['red'],.9);s.path('M-15,-10 L15,-10 L18,30 C8,38 -8,38 -18,30Z',p['white'],1);s.g(f'scale({flip},1)',False);text(s,0,18,'YUM',11,p['red2']);s.e();s.path('M-18,-30 C-20,-54 20,-54 18,-30 C18,-14 8,-6 0,-6 C-8,-6 -18,-14 -18,-30Z',p['skin'],1.1);s.path('M-19,-32 C-22,-58 22,-58 19,-32 C14,-42 6,-42 0,-32 C-6,-42 -14,-42 -19,-32Z',p['dark'],1);[eye(s,q*7,-27,4.6) for q in(-1,1)];s.path('M-7,-15 Q0,-9 7,-15Z',p['dark'],.6);teeth(s,-6,-15,4,1,6);teeth(s,2,-15,4,1,6);s.e()
def house(s,x,y,z,flip=1):
  """The crooked house, seen from the gate."""
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})')
  def win(a,b,w,h): s.path(f'M{a-w/2},{b+h} L{a-w/2},{b+w/2} A{w/2},{w/2} 0 0 1 {a+w/2},{b+w/2} L{a+w/2},{b+h}Z',p['yel'],.9);s.line(f'M{a},{b} L{a},{b+h} M{a-w/2},{b+h*.55} L{a+w/2},{b+h*.55}',p['line'] if p['sw'] else p['dark'],1.6)
  def wing(a,w,top,bot,peak,lean=0): s.poly([(a-w/2+lean,top),(a+w/2+lean,top),(a+w/2,bot),(a-w/2,bot)],p['stone2'],1.1);[s.line(f'M{a-w/2+3},{v} L{a+w/2-3},{v}',p['night2'],1.4,'opacity=".8"') for v in range(int(top)+9,int(bot),9)];s.path(f'M{a-w/2-9+lean},{top+3} Q{a-w*.18+lean},{top-8} {a+lean*1.6},{peak} Q{a+w*.18+lean},{top-8} {a+w/2+9+lean},{top+3}Z',p['dark'],1.1)
  s.rect(-74,-150,12,40,p['red2'],1);s.rect(62,-140,12,36,p['red2'],1);wing(-54,60,-92,0,-168,-5);wing(56,58,-80,0,-148,6);wing(0,64,-128,0,-204);win(-59,-84,16,26);win(-62,-46,12,18);win(-42,-46,12,18);win(58,-72,14,22);win(48,-38,12,18);win(70,-38,12,18);win(0,-104,20,34);s.ell(0,-143,11,11,p['white'],1.1);s.ell(1,-142,5,5.6,p['slime2'],.5);s.ell(1,-142,2.2,2.8,p['dark'],0)
  s.poly([(-30,-46),(0,-66),(30,-46)],p['dark'],1.1);[s.rect(q*24-3,-46,6,46,p['grey'],.9) for q in(-1,1)];s.path('M-14,0 L-14,-26 A14,14 0 0 1 14,-26 L14,0Z',p['red'],1.1);s.ell(8,-14,2,2,p['yel'],0);[s.rect(-26-i*5,i*6,52+i*10,6,p['grey2'],.8) for i in range(3)];s.e()
# ------------------------------------------------------------------ signs
def plaque(s,x,y,w,h,c=None,rot=0,r=3): p=s.p;s.g(f'translate({x},{y}) rotate({rot})');s.rect(-w/2,-h/2,w,h,c or p['paper'],1,f'rx="{r}"');s.e()
def sign(s,x,y,t,size,w=None,c=None,f=None,rot=0): p=s.p;w=w or len(t)*size*.66+10;plaque(s,x,y,w,size*1.5,c or p['yel'],rot);text(s,x,y+size*.32,t,size,f or p['dark'],rot)
def title(s,x,y,size,two=False):
  p=s.p;z=size*p['fz'];wide={'a':.47,'b':.56,'c':.47}[s.k]
  for j,t in enumerate(['GHOUL','HOUSE'] if two else ['GHOUL HOUSE']):
    n=len(t);yy=y+j*size*.98;x0=x-(n-1)*z*wide/2;s.g()
    for lay in range(3):
      for i,ch in enumerate(t):
        if ch==' ': continue
        r=((i*37+j)%5-2)*2.4;xx=x0+i*z*wide;y2=yy+((i*29)%3-1)*z*.04;b=f'text-anchor="middle" font-family="{p["font"]}" font-size="{z:.1f}" transform="rotate({r} {xx:.1f} {y2:.1f})"'
        if lay==0: s.add(f'<text x="{xx+z*.04:.1f}" y="{y2+z*.06:.1f}" {b} fill="{p["dark"]}" stroke="{p["dark"]}" stroke-width="{z*.2:.1f}" stroke-linejoin="round">{ch}</text>')
        elif lay==1 and s.k!='c': s.add(f'<text x="{xx:.1f}" y="{y2:.1f}" {b} fill="{p["yel2"]}" stroke="{p["yel2"] if s.k=="a" else p["dark"]}" stroke-width="{z*.09:.1f}" stroke-linejoin="round">{ch}</text>')
        elif lay==2: s.add(f'<text x="{xx:.1f}" y="{y2:.1f}" {b} fill="{ {"a":p["slime"],"b":p["red"] if ch=="O" else p["paper"],"c":(p["yel"],p["org"])[i%2]}[s.k] }"{f" stroke={chr(34)}{p["slime2"]}{chr(34)} stroke-width={chr(34)}{z*.02:.1f}{chr(34)}" if s.k=="a" else ""}>{ch}</text>')
    s.e()
def lampring(s,l):
  p=s.p;x,yv=l['pos'];z=l['size'];y=Y(yv);dk='#0d0a10'
  if l.get('shape') in(None,'round'):
    c=l['color'] if s.k=='a' else (p['red'] if l['color'].startswith('#ff4') else p['paper']) if s.k=='b' else {'#ff4a3a':p['red'],'#ffd23a':p['yel'],'#4ae06a':p['slime'],'#ff9a3a':p['org'],'#4aa8ff':p['blue'],'#ff5ac8':p['pink'],'#b070ff':p['vio'],'#5af0e0':p['teal']}.get(l['color'],p['paper'])
    s.g();s.ell(x,y,z+4.4,z+4.4,c,1);s.e();s.ell(x,y,z+1.2,z+1.2,dk,0)
  else:
    s.add(f'<g transform="rotate({l.get("angle",0)} {x} {y})" filter="url(#art)">')
    for q,w in((p['line'] if p['sw'] else p['dark'],10),(p['vio'] if s.k!='b' else p['paper'],7),(dk,1.6)): s.add(f'<polygon points="{x},{y-z*1.35} {x+z*.95},{y+z*.8} {x-z*.95},{y+z*.8}" fill="{q}" stroke="{q}" stroke-width="{w}" stroke-linejoin="round"/>')
    s.e()
def rays(s,x,y,r,c,n=24,o=.5,w=.5): [s.poly([(x,y),(x+r*math.cos(a),y+r*math.sin(a)),(x+r*math.cos(a+2*PI/n*w),y+r*math.sin(a+2*PI/n*w))],c,0,f'opacity="{o}"') for a in(i*2*PI/n for i in range(n))]
def slimewave(s,y,h,c,w=474,seed=1,x0=0):
  r=random.Random(seed);d=f'M{x0-5},{y} ';x=x0-5
  while x<x0+w: q=r.randint(22,40);d+=f'q{q*.5},{-r.randint(7,15)} {q},0 ';x+=q
  s.g();s.path(d+f'L{x},{y+h} L{x0-5},{y+h}Z',c,1);s.e()
def burst(s,x,y,r1,r2,n,c): s.poly([(x+(r1 if i%2 else r2)*math.cos(i*PI/n),y+(r1 if i%2 else r2)*math.sin(i*PI/n)) for i in range(2*n)],c,1)
# ------------------------------------------------------------------ the table
def columns(s):
  p=s.p
  for a,b,q0,q1,t in(('orbitLArrow','rockL',24,18,'HEARSE'),('rampLArrow','bitsL',24,18,'DRIVE-IN'),('garageArrow','skate',24,18,'GARAGE'),('houseArrow','caravan',24,18,'UPSTAIRS'),('rampRArrow','bitsR',24,18,'MATINEE'),('cryptArrow','headShot',24,17,'CRYPT'),('orbitRArrow','rockR',24,18,'HEARSE')):
    x0,y0=AT[a];x1,y1=AT[b];y0,y1=Y(y0),Y(y1);L=math.hypot(x1-x0,y1-y0);u,v=(x1-x0)/L,(y1-y0)/L;strip(s,x0-u*q0,y0-v*q0,x1+u*q1,y1+v*q1,37,max(3,round((L+q0+q1)/30)));text(s,x0-u*(q0+3),y0-v*(q0+3),t,8,p['white'],math.degrees(math.atan2(v,u))-90,p['line'] if p['sw'] else p['dark'],.4)
def playfield(k):
  s=A(k);p=s.p
  # the night behind the house
  s.rect(0,0,W,H,s.grad([(0,p['night'],1),(.4,p['night2'],1),(1,p['night'],1)]),0);r=random.Random(3)
  for i in range(46): s.ell(r.randint(6,470),r.randint(6,330),1.1,1.1,p['yel2'],0,'opacity=".8"')
  moon(s,388,Y(1098),26);cloud(s,350,Y(1080),.7,p['vio2']);bat(s,300,Y(1120),.6,-10);bat(s,240,Y(1136),.45,12)
  s.g();s.path(f'M-10,{Y(1000)} C80,{Y(1040)} 200,{Y(1010)} 300,{Y(1040)} C380,{Y(1056)} 430,{Y(1030)} 480,{Y(1040)} L480,{Y(760)} L-10,{Y(760)}Z',p['stone2'] if k!='c' else p['vio2'],1.1);s.e()
  tree(s,410,Y(1010),.7,-1);tomb(s,340,Y(1010),.8,'OOPS',-8);tomb(s,286,Y(1030),.6,cross=True,rot=6);tomb(s,366,Y(962),.7,'BOO',7);ghoul(s,318,Y(950),.42,-1,False);tree(s,60,Y(1010),.8)
  # the blue light from the mixer
  s.g();s.path(f'M-10,{Y(860)} C60,{Y(880)} 160,{Y(866)} 240,{Y(872)} C330,{Y(880)} 420,{Y(866)} 484,{Y(880)} L484,{Y(452)} L-10,{Y(452)}Z',s.grad([(0,p['stone2'],1),(.3,p['sky'],1),(.62,p['sky2'],1),(1,p['night2'],1)]) if k!='c' else p['sky'],0);s.e()
  gx,gy=AT['gloop'][0],Y(AT['gloop'][1]);s.clip(f'<rect x="-10" y="{Y(866)}" width="500" height="406"/>');rays(s,gx,gy,460,p['sky2'],22,.5 if k!='c' else .55);s.e()
  # flagstones on the way to the crypt
  s.g();s.path(f'M296,{Y(690)} L322,{Y(790)} L472,{Y(840)} L472,{Y(520)} C430,{Y(500)} 340,{Y(520)} 296,{Y(556)} C282,{Y(600)} 304,{Y(640)} 296,{Y(690)}Z',p['stone2'],1.1);s.e();r=random.Random(9)
  s.clip(f'<path d="M296,{Y(690)} L322,{Y(790)} L472,{Y(840)} L472,{Y(520)} C430,{Y(500)} 340,{Y(520)} 296,{Y(556)} C282,{Y(600)} 304,{Y(640)} 296,{Y(690)}Z"/>')
  for j in range(13):
    for i in range(8): x,y=290+i*26+(j%2)*13,Y(836-j*26);s.poly([(x+a+r.uniform(-3,3),y+b+r.uniform(-3,3)) for a,b in((-11,-6),(-3,-11),(9,-9),(12,3),(4,11),(-9,9))],p['stone'],.7)
  s.e()
  # purple cellar floor below
  s.g();s.path(f'M-10,{Y(476)} C30,{Y(520)} 80,{Y(500)} 120,{Y(486)} C170,{Y(470)} 260,{Y(500)} 330,{Y(520)} C400,{Y(536)} 440,{Y(520)} 484,{Y(530)} L484,{Y(300)} L-10,{Y(300)}Z',p['vio2'] if k!='b' else p['night2'],1.1);s.e()
  web(s,60,Y(486),70,20,150,.5);web(s,420,Y(470),66,30,160,.45);web(s,146,Y(452),40,10,170,.4)
  slimewave(s,Y(376),420,p['floor'],seed=4)
  r=random.Random(12)
  for i in range(70): x,y=r.randint(4,466),Y(r.randint(44,362));s.path(f'M{x},{y} q4,-6 8,0 q-4,6 -8,0Z',p['floor2'],0,f'transform="rotate({r.randint(-40,40)} {x} {y})"')
  columns(s)
  # the mixer: glass tank, five levels and a machine below
  mx=AT['mix1'][0]
  s.g();s.path(f'M{mx-30},{Y(566)} C{mx-30},{Y(586)} {mx+30},{Y(586)} {mx+30},{Y(566)} L{mx+24},{Y(410)} L{mx-24},{Y(410)}Z',p['dark'],1.2);s.e()
  s.rect(mx-19,Y(566),38,150,s.grad([(0,p['teal2'],1),(.4,p['blue'],1),(1,p['slime'],1)]),1);r=random.Random(5);[s.ell(mx+r.randint(-15,15),Y(r.randint(424,560)),q,q,p['white'],0,'opacity=".55"') for q in(2,3,1.6,2.4,3.4,2,1.8,2.6)]
  for q in(-1,1): s.g(f'translate({mx+q*17},{Y(580)})');s.ell(0,-10,7,7,p['yel'],1);s.rect(-3,-5,6,12,p['grey'],.9);s.e();s.line(f'M{mx+q*17},{Y(592)} l{-q*5},-7 l{-q*3},5 l{-q*7},-6',p['yel2'],1.8)
  sign(s,mx,Y(566),'THE MIXER',10,72)
  for i,t in enumerate(('150','325','525','750','1000')): y=Y(AT[f'mix{i+1}'][1]);s.line(f'M{mx-28},{y} l-8,0',p['grey'],3);sign(s,mx-42,y,t,7.2,22,p['org'] if k!='b' else p['paper2'])
  s.g();s.path(f'M150,{Y(416)} L292,{Y(416)} L302,{Y(396)} L300,{Y(346)} L148,{Y(346)} L146,{Y(396)}Z',p['teal'],1.2);s.rect(158,Y(389),134,36,p['teal2'],.8,'rx="5"');s.e();text(s,224.7,Y(398),'BONEHEAD WASH',11,p['white'],0,p['dark'],.3)
  for q in(0,1): s.ell(162+q*125,Y(402),4,4,p['red'],.8)
  # the television with four reels
  s.g();s.path(f'M150,{Y(338)} L304,{Y(338)} L312,{Y(330)} L306,{Y(262)} L148,{Y(262)} L142,{Y(330)}Z',p['wood'],1.2);[s.line(f'M150,{Y(a)} q70,-4 154,0',p['wood2'],1.4) for a in(328,272,266)];s.rect(156,Y(322),142,43,p['dark'],1,'rx="8"');[s.path(f'M{a},{Y(262)} l12,0 l-3,12 l-6,0Z',p['wood2'],1) for a in(158,284)];s.e()
  s.add('<g>');[s.rect(160+i*6.7,Y(b),3.6,2.8,p['paper'],0) for i in range(20) for b in(320,283)];s.e();text(s,226,Y(327.5),'FILMS SEEN',6.6,p['paper'])
  sign(s,190,Y(268),'FINAL',7.4,34,p['paper']);sign(s,270,Y(268),'REEL',7.4,34,p['paper'])
  # the last film runs down to the drain
  x=AT['shootAgain'][0];s.g();s.path(f'M{x-16},{Y(256)} L{x+22},{Y(256)} L{x+46},{Y(40)} L{x-46},{Y(40)}Z',p['dark'],1.2);s.e()
  for i in range(17): y=250-i*12.6;q=(256-y)/216;a=(x-16)+(-30)*q;b=(x+22)+24*q;[s.rect(c-2.2,Y(y)-1.8,4.4,3.6,p['paper'],0,'rx="1"') for c in(a+5,b-5)]
  for i,(y0,y1) in enumerate(((248,216),(212,178),(84,48))): q0,q1=(256-y0)/216,(256-y1)/216;s.poly([(x-16-30*q0+10,Y(y0)),(x+22+24*q0-10,Y(y0)),(x+22+24*q1-10,Y(y1)),(x-16-30*q1+10,Y(y1))],p['sky'],0)
  house(s,x+2,Y(219),.13);skull(s,x,Y(196),.55);text(s,x,Y(64),'THE END?',15,p['paper'],0,p['dark'],.3,font=p['font'])
  reel(s,x,Y(127.9),42,p['red'],8,False);s.g();s.ell(x,Y(127.9),21,21,p['yel'],1);s.e()
  # slime with a view, either side of the last film
  gloop(s,128,Y(212),.42,1);popcorn(s,322,Y(214),.72,8);snail(s,158,Y(92),.4,1);s.g();[s.ell(a,Y(b),c,c,p['slime'],1) for a,b,c in((282,240,4),(300,250,3),(172,240,4),(160,232,2.6))];s.e()
  # presents from the chest
  for n,t,c,ro in(('Phone','PHONE','pink',-6),('Ray','RAY GUN','slime',5),('Dagger','DAGGER','yel',-4),('Lab','LAB TEST','blue',6),('Key','KEY','org',12)):
    x,y=AT['junk'+n];y=Y(y);s.g(f'translate({x},{y}) rotate({ro}) scale(.82)');s.path('M-11,-10.5 L33,-10.5 L38,-5 L38,6 L33,10.5 L-11,10.5Z',p[c],1);s.ell(34.4,0,1.7,1.7,p['dark'],0);d=p['dark']
    if n=='Phone': s.path('M13,5 L17,-2 L25,-2 L29,5Z',d,0);s.line('M13,-4 q8,-5 16,0',d,3)
    elif n=='Ray': s.path('M12,-4 L26,-4 L30,-1 L26,2 L20,2 L18,8 L14,8 L15,2 L12,2Z',d,0);s.line('M22,-6 l0,10',d,1.4)
    elif n=='Dagger': s.path('M10,0 L22,-3 L22,3Z',d,0);s.rect(22,-5,2.4,10,d,0);s.rect(24,-1.6,7,3.2,d,0)
    elif n=='Lab': s.path('M18,-7 L24,-7 L24,-2 L29,7 L13,7 L18,-2Z',d,0);s.ell(21,4,2,2,p['slime'],0)
    else: s.ell(15,0,4.6,4.6,d,0);s.ell(15,0,1.8,1.8,p[c],0);s.rect(18,-1.3,13,2.6,d,0);s.rect(26,0,2.4,5,d,0)
    s.e()
  s.g();s.rect(80,Y(570),33,90,p['yel'],1.1,'rx="14"');s.rect(84,Y(566),25,82,p['wood'],.8,'rx="11"');s.e();text(s,97,Y(577),'OPEN ME',8.6,p['white'],0,p['dark'],.35)
  # guitar of the gargoyles: a neck of four frets and an amplifier
  g=[AT[f'gauge{i}'] for i in(1,2,3,4)];w=AT['wild'];d=f'M{g[0][0]},{Y(g[0][1]-16)} L{g[1][0]},{Y(g[1][1])} Q{g[1][0]+2},{Y(g[2][1]+4)} {g[2][0]+4},{Y(g[2][1]+3)} L{w[0]},{Y(w[1])}'
  s.g();s.line(d,p['line'] if p['sw'] else p['dark'],29);s.line(d,p['wood'],24);s.e();s.line(d,p['wood2'],1.4,'transform="translate(-8,0)"');s.g();burst(s,w[0],Y(w[1]),29,38,11,p['red']);s.e();sign(s,342,Y(447),'GARGOYLE METER',7.2,74,p['slime'],None,-4);gargoyle(s,350,Y(562),.4,1,True)
  # the hand that knows
  for i,ro in((1,-68),(2,-80),(3,-94)): x,y=AT[f'palm{i}Lamp'];s.g(f'translate({x},{Y(y)}) rotate({ro})');s.path('M0,-13 C12,-13 17,-6 17,0 C17,6 12,13 0,13 C-10,12 -20,9 -27,8 C-32,3 -32,-3 -27,-8 C-20,-9 -10,-12 0,-13Z',p['skin'],1);s.path('M8,-7 C15,-6 17,-2 17,0 C17,3 14,7 8,7 C11,3 11,-3 8,-7Z',p['red'],.6);s.e()
  for i in(1,2):
    x,y=AT[('twice','four')[i-1]];s.g();burst(s,x,Y(y),20,26,10,p['yel']);s.e()
  
  glove(s,340,Y(716),.44,-24,p['slime']);spider(s,118,Y(590),.6);bat(s,196,Y(700),.42,-14);
  s.g(f'translate({gx},{gy}) scale(1)');burst(s,0,0,28,41,12,p['red']);burst(s,0,0,25,33,12,p['yel']);s.e()
  # either side of the flippers
  for q in(0,1):
    X=(lambda x:x) if not q else (lambda x:454-x);o=0 if not q else 474;pt=[(o,Y(268)),(X(46),Y(268)),(X(120),Y(184)),(X(196),Y(110)),(X(150),Y(74)),(X(148),Y(40)),(o,Y(40))];ps=' '.join(f'{a},{b}' for a,b in pt);x0=min(a for a,_ in pt)
    s.clip(f'<polygon points="{ps}"/>');s.rect(x0,Y(280),220,250,p['night'],0);rays(s,X(20),Y(130),260,(p['vio'],p['teal2'])[q],20,.75);web(s,o,Y(268),70,0 if not q else 90,90 if not q else 180,.6)
    if not q: granny(s,56,Y(150),.66);popcorn(s,116,Y(108),.55,-8)
    else: ghoul(s,X(66),Y(148),.8,-1);skull(s,X(24),Y(196),.7);candle(s,X(122),Y(118),.8)
    s.e();s.add(f'<g filter="url(#art)"><polygon points="{ps}" fill="none" stroke="{p["line"] if p["sw"] else p["dark"]}" stroke-width="8"/><polygon points="{ps}" fill="none" stroke="{p["vio"] if k!="b" else p["paper"]}" stroke-width="4"/></g>')
    for i in range(12): t=(i+.5)/12;a,b=X(46+(120-46)*t),Y(268+(184-268)*t);s.ell(a,b,1.6,1.6,p['yel'],0)
    sign(s,X(64),Y(86),('GRANNY SAYS: AIM!','GHOULS EAT BALLS')[q],7.6,98,p['paper'],None,-2+4*q)
  # lanes beside the slingshots
  for a,b,t,c in((8,45,'PALM READER','red'),(47,79,'HAUNTED','teal'),(376,407,'HAUNTED','teal'),(409,435,'RETURN','org')):
    m=(a+b)/2;strip(s,m,Y(404),m,Y(272),b-a-1,5);
    s.g();s.rect(m-7.5,Y(362),15,84,p[c],.9,'rx="4"');s.e();text(s,m+4,Y(320),t,8.4,p['white'] if k!='b' else p['dark'],-90)
  ink=p['line'] if p['sw'] else p['dark']
  for x,y,t,z,ro in((286,858,'SALE',7,0),): text(s,x,Y(y)+z*.3,t,z,p['white'],ro,ink,.36)
  for l in LAMPS: lampring(s,l)
  # launch lane: a film leader that counts down
  s.rect(474,0,40,H,p['dark'],0);[s.rect(c,H-6-i*15,5,8,p['paper'],0,'rx="1.4"') for i in range(78) for c in(477,506)]
  for i in range(11):
    y=Y(108+i*96);s.rect(484.5,y-40,20,88,p['paper'] if k!='c' else p['yel2'],0,'rx="2"');s.ell(494.5,y,8.6,8.6,'none',0,f'stroke="{p["dark"]}" stroke-width="1.3"');s.line(f'M485,{y} l19,0 M494.5,{y-39} l0,86',p['grey2'],.8);text(s,494.5,y+4.8,str(i) if i else 'GO',13 if i else 9,p['red2'])
  return s.svg()
PLATES=[[(4,1160),(4,1050),(30,1094),(80,1144),(130,1162)],[(510,1160),(510,1060),(486,1104),(430,1148),(380,1162)],[(9,424),(46,436),(70,474),(74,592),(50,676),(9,872)],[(411,594),(438,584),(468,664),(470,446),(431,466),(417,545)]]
def plastics(k):
  s=A(k);p=s.p;s.rect(0,0,W,H,p['night2'],0)
  def clip(pts,f,w=2.6): q=' '.join(f'{x},{Y(y)}' for x,y in pts);s.clip(f'<polygon points="{q}"/>');f();s.e();s.add(f'<polygon points="{q}" fill="none" stroke="{p["dark"]}" stroke-width="{w*2.6}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["slime"] if k=="a" else p["paper"] if k=="b" else p["yel"]}" stroke-width="{w}" stroke-linejoin="round"/>')
  def bg(x,y,w,h,c,c2,rx,ry): s.rect(x,y,w,h,p[c],0);rays(s,rx,ry,260,p[c2],18,.8)
  clip([(82,383),(123,262),(80,293)],lambda:(bg(60,Y(400),80,150,'vio2','vio',90,Y(320)),gargoyle(s,93,Y(322),.3)),3.2);clip([(331,262),(372,383),(374,293)],lambda:(bg(320,Y(400),80,150,'vio2','vio',364,Y(320)),gargoyle(s,361,Y(322),.3,-1)),3.2)
  clip(PLATES[0],lambda:(bg(0,0,160,130,'night','vio2',30,Y(1130)),web(s,0,0,110,0,90,.8)));clip(PLATES[1],lambda:(bg(370,0,150,130,'night','vio2',484,Y(1130)),web(s,514,0,110,90,180,.8)))
  clip(PLATES[2],lambda:(bg(0,Y(880),90,470,'red2','red',36,Y(560)),spider(s,30,Y(708),.9,110),[tomb(s,28,Y(778),.55,'BOO')],text(s,56,Y(536),'OPEN THE CHEST',11.4,p['yel'],-90,p['dark'],.3)))
  clip(PLATES[3],lambda:(bg(405,Y(680),70,250,'teal2','teal',446,Y(520)),glove(s,448,Y(536),.62,6,p['skin']),text(s,449,Y(474),'PALMS',9.4,p['yel'],0,p['dark'],.34),eye(s,449,Y(588),8,0,.1)))
  return s.svg()
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p;s.rect(0,0,w,h,s.grad([(0,p['night'],1),(.55,p['vio2'] if k!='b' else p['night2'],1),(1,p['floor'],1)]) if k!='c' else p['sky'],0)
  if k=='c': [(s.g(),s.ell(700,220,q,q,c,0),s.e()) for q,c in((430,'#e9703f'),(330,'#f2894a'),(235,p['yel']))]
  else: rays(s,700,210,900,p['vio'] if k=='a' else p['grey2'],26,.4)
  moon(s,700,210,112);cloud(s,590,270,1.5,p['vio2']);cloud(s,860,170,1.2,p['vio2']);r=random.Random(2);[s.ell(r.randint(20,980),r.randint(20,260),1.6,1.6,p['yel2'],0) for _ in range(40)]
  for x,y,z,ro in((200,210,1.1,-12),(292,190,.7,10),(868,226,.9,14),(560,200,.6,-8),(930,250,.6,0)): bat(s,x,y,z,ro)
  s.g();s.path('M-10,410 C120,360 300,396 460,372 C640,340 780,352 1010,400 L1010,570 L-10,570Z',p['stone2'] if k!='c' else p['vio2'],1.2);s.e()
  house(s,700,392,1.12);tree(s,70,430,1.7);tree(s,942,430,1.6,-1);tomb(s,170,420,1.2,'OOPS',-7);tomb(s,888,430,1.1,'BOO',8);tomb(s,522,404,.9,cross=True,rot=-5)
  slimewave(s,470,120,p['slime2'],1010,6);slimewave(s,508,80,p['slime'],1010,8)
  ghoul(s,140,470,1.35,1);wolf(s,512,452,1.25,1);alien(s,852,470,1.3,-1);count(s,934,474,1.15,-1);snail(s,452,516,.8,1);gloop(s,626,482,1.0,1);brain(s,760,482,.9);moose(s,72,482,1.1)
  granny(s,300,392,1.5);skull(s,214,520,.9);popcorn(s,374,512,1.05,-6)
  s.add(f'<g filter="url(#art)"><rect x="9" y="9" width="{w-18}" height="{h-18}" rx="4" fill="none" stroke="{p["dark"]}" stroke-width="30"/></g>');n=44
  for i in range(n): [s.rect(26+i*(w-52)/n+4,b,12,9,p['paper'],0,'rx="2"') for b in(5,h-14)]
  title(s,500,122,96);sign(s,500,154,'GRANNY GLOOM PRESENTS A NIGHT OF REALLY BAD FILMS',18,560,p['red'] if k!='b' else p['paper'],p['white'] if k!='b' else p['dark'])
  return s.svg()
def ramps(k):
  """Two strips, 100 x 700 each: left and right ramp. The entrance is at the bottom."""
  s=A(k,200,700);p=s.p
  for i,(t,c) in enumerate((('DRIVE-IN','teal2'),('MATINEE','wood2'))):
    x=i*100;s.clip(f'<rect x="{x}" y="0" width="100" height="700"/>');s.rect(x,0,100,700,p[c],0);s.rect(x+10,0,80,700,p['dark'],0)
    for j in range(47): [s.rect(x+q,4+j*15,6,8,p['paper'],0,'rx="1.5"') for q in(13,81)]
    for j in range(8):
      y=8+j*62;s.rect(x+24,y,52,54,(p['sky'],p['org'])[i] if j%2 else (p['sky2'],p['yel2'])[i],0,'rx="3"');s.clip(f'<rect x="{x+24}" y="{y}" width="52" height="54" rx="3"/>')
      f=((ghoul,alien,None,wolf,moose,None,count,ghoul),(count,None,moose,ghoul,None,wolf,alien,None))[i][j]
      if f: f(s,x+50,y+36,.52)
      elif j%3==2: gloop(s,x+50,y+30,.44,arms=False)
      else: (brain(s,x+50,y+30,.5) if j%2 else snail(s,x+47,y+32,.5,1,True))
      s.e()
    plaque(s,x+50,566,42,122,p['yel'] if k!='b' else p['paper']);text(s,x+60,566,t,26,p['dark'],-90,font=p['font'])
    for j in range(2): s.path(f'M{x+20},{690-j*26} l30,-22 l30,22 l0,-11 l-30,-22 l-30,22Z',p['red'],.8)
    s.e()
  return s.svg()
def cap(k):
  s=A(k,200,200);p=s.p;s.ell(100,100,99,99,p['dark'],0);s.g();s.ell(100,100,93,93,p['vio'],1);s.e();rays(s,100,100,92,p['vio2'],14,.9);s.g();s.ell(100,100,62,62,p['paper'],1.2);s.ell(104,103,34,34,p['slime'] if k!='b' else p['red'],1.2);s.ell(104,103,17,19,p['dark'],0);s.ell(114,91,7,8,'#fff',0);s.e()
  for a in range(20,360,40): t=math.radians(a);s.line(f'M{100+62*math.cos(t):.1f},{100+62*math.sin(t):.1f} q{-9*math.cos(t)+5*math.sin(t):.1f},{-9*math.sin(t)-5*math.cos(t):.1f} {-20*math.cos(t):.1f},{-20*math.sin(t):.1f}',p['red'],2.2)
  arctext(s,100,100,72,'EEK! EEK!',19,p['yel2'],sp=4);arctext(s,100,100,85,'EEK! EEK!',19,p['yel2'],True,sp=4);return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p;s.rect(0,0,w,h,p['night'],0);rays(s,474,56,560,p['vio2'],30,.8);web(s,0,0,120,0,90,.6);web(s,w,0,120,90,180,.6)
  for x,L in((20,('HOW TO PLAY','Choose a film with the flippers.','Shoot the stairs, then the lit arrows.')),(636,('LAST SHOW','Four finished films open the final reel.','A thousand switches wake Gloop.'))):
    s.g();s.rect(x+4,14,284,84,p['paper'],1,'rx="5"');s.e();text(s,x+146,46,L[0],21,p['red2'],font=p['font'])
    for i,t in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{66+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="#1c1228">{t}</text>')
  title(s,474,72,40);return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p;s.rect(0,0,w,h,s.grad([(0,p['night'],1),(1,p['vio2'],1)]),0);moon(s,250,26,16);moon(s,850,26,16);slimewave(s,76,30,p['slime2'],w+10,3)
  for i,f in enumerate((ghoul,tomb,wolf,tree,alien,snail,count,tomb,moose,tree,ghoul,gloop,wolf,tomb)):
    x=50+i*84
    if f is tomb: tomb(s,x,62,.9,('BOO','OOPS','EEK')[i%3])
    elif f is tree: tree(s,x,80,.52)
    else: f(s,x,48,.6,1 if i%2 else -1)
  [bat(s,150+i*230,20,.5,(-1)**i*10) for i in range(5)];return s.svg()
ALL=dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,200,700,1.8),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8))
if __name__=='__main__':
  out=sys.argv[1] if len(sys.argv)>1 else 'svg';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n,(f,w,h,z) in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(f(k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
