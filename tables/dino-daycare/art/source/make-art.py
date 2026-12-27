"""Draws all artwork of Dino Daycare as SVG. See README.md in this folder."""
import base64, json, math, os, random, re, sys
H=1168;W=514;PI=math.pi
def f64(n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
FONT={n:f64(n) for n in('gochi-hand','dynapuff','caesar-dressing')}
HERE=os.path.dirname(os.path.abspath(__file__))
LAMPS=json.load(open(os.path.join(HERE,'../../table.json')))['lamps']
# a = crayons, b = modelling clay, c = cave painting
LOOK={
'a':dict(line='#4b3a78',sw=1.9,floor='#f3dcae',floor2='#e9c98f',wall='#bfe3d8',wall2='#a5d5cb',sky='#c9ecf2',paper='#fffaf0',paper2='#f3e6d0',coral='#ff7a5e',coral2='#d9503a',mint='#6fc7a4',mint2='#3d9a7c',vio='#8f70cf',vio2='#6a4bab',yel='#ffc93c',yel2='#ffe693',blue='#5fa9e6',blue2='#3b7dc0',pink='#ff9dbb',pink2='#e0688f',green='#7cc26a',green2='#4f9a4a',org='#ff9f43',brown='#a9744a',brown2='#7d5232',eye='#2c2144',white='#ffffff',txt='#4b3a78',font='gochi-hand',label='gochi-hand',fz=1.22,lz=1.24),
'b':dict(line='#00000000',sw=0,floor='#f7e3cf',floor2='#efd0b6',wall='#d5cdf2',wall2='#c3b8ea',sky='#cfe6f7',paper='#fff6ea',paper2='#f1dfcb',coral='#f58a78',coral2='#dc6a5a',mint='#8fd3bd',mint2='#63b39a',vio='#a990de',vio2='#8468c4',yel='#f8cf6a',yel2='#fce6a8',blue='#86bdec',blue2='#5b96d0',pink='#f7b2c4',pink2='#e58aa4',green='#9bcf8a',green2='#6fae62',org='#f6af6e',brown='#c39a78',brown2='#9a7354',eye='#3a2c4a',white='#fffdf8',txt='#7a5ab8',font='dynapuff',label='dynapuff',fz=.92,lz=.86),
'c':dict(line='#3a1f14',sw=2.2,floor='#c89a68',floor2='#b7855a',wall='#a8744a',wall2='#98663f',sky='#d6ab78',paper='#e6cba0',paper2='#d2b080',coral='#a8412a',coral2='#7c2a1c',mint='#8a6a44',mint2='#5f452c',vio='#6a3a2c',vio2='#4a2519',yel='#e2a83c',yel2='#f0cc7c',blue='#7a5a48',blue2='#523829',pink='#cf7f5a',pink2='#a8543a',green='#8f6f3c',green2='#634a26',org='#cf7a2e',brown='#7a4c2c',brown2='#53301c',eye='#22110b',white='#f4e6c8',txt='#3a1f14',font='caesar-dressing',label='caesar-dressing',fz=1.02,lz=1.02)}
class A:
  def __init__(s,k,w=W,h=H): s.k=k;s.p=LOOK[k];s.o=[];s.d=[];s.w=w;s.h=h;s.n=0
  def st(s,m=1):
    if not m: return ''
    p=s.p
    return f'stroke="{p["line"]}" stroke-width="{p["sw"]*m:.2f}" stroke-linejoin="round" stroke-linecap="round"' if p['sw'] else ''
  def add(s,x): s.o.append(x)
  def grad(s,stops,x1=0,y1=0,x2=0,y2=1,rad=False):
    s.n+=1;i=f'g{s.n}';t='radialGradient' if rad else 'linearGradient';c='' if rad else f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"'
    s.d.append(f'<{t} id="{i}" {c}>'+''.join(f'<stop offset="{o}" stop-color="{q}" stop-opacity="{a}"/>' for o,q,a in stops)+f'</{t}>');return f'url(#{i})'
  def poly(s,pts,fill,m=1,ex=''): s.add(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{fill}" {s.st(m)} {ex}/>')
  def path(s,d,fill,m=1,ex=''): s.add(f'<path d="{d}" fill="{fill}" {s.st(m)} {ex}/>')
  def line(s,d,c,w,ex=''): s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w:.2f}" stroke-linecap="round" stroke-linejoin="round" {ex}/>')
  def ell(s,x,y,a,b,fill,m=1,ex=''): s.add(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def rect(s,x,y,w,h,fill,m=1,ex=''): s.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def g(s,t,style=True): s.add(f'<g transform="{t}"{" filter=%surl(#art)%s"%(chr(34),chr(34)) if style else ""}>')
  def e(s): s.add('</g>')
  def clip(s,shape): s.n+=1;s.d.append(f'<clipPath id="k{s.n}">{shape}</clipPath>');s.add(f'<g clip-path="url(#k{s.n})">')
  def pat(s,w,h,inner,rot=0): s.n+=1;i=f'p{s.n}';s.d.append(f'<pattern id="{i}" width="{w}" height="{h}" patternUnits="userSpaceOnUse" patternTransform="rotate({rot})">{inner}</pattern>');return f'url(#{i})'
  def scribble(s,c,step=5,w=2.6,rot=38,o=.5):
    """Strokes of a crayon, for large surfaces."""
    return s.pat(step*4,60,''.join(f'<path d="M{i*step+1},-4 q{(-1)**i*1.6},16 0,34 t0,34" stroke="{c}" stroke-width="{w*(.7+.3*((i*7)%3)/2):.1f}" fill="none" opacity="{o*(.7+.1*(i%4)):.2f}"/>' for i in range(4)),rot)
  def unmirror(s,t):
    """Light on a mirrored group comes out black, so the mirroring moves to a group inside."""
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
      # Wobbly edges, and wax that does not cover all of the paper.
      'a':'<filter id="art" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".5 .9" numOctaves="2" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.75" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>',
      # Soft light over thick, rounded shapes.
      'b':'<filter id="art" x="-15%" y="-15%" width="130%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/><feDiffuseLighting in="b" surfaceScale="3.2" diffuseConstant="1.08" lighting-color="#ffffff" result="l"><feDistantLight azimuth="235" elevation="56"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.06" k2="0.06" k3="0" k4="0" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in" result="e"/><feDropShadow in="e" dx="1" dy="2.2" stdDeviation="1.6" flood-color="#6a4a5a" flood-opacity=".38"/></filter>',
      # Pigment rubbed on rough stone.
      'c':'<filter id="art" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="3" seed="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.5" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>'}[s.k])
    s.d.append('<filter id="rock" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="5" seed="12" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .16  0 0 0 0 .07  0 0 0 0 .03  0 0 0 2.2 -.85"/></filter>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}"><defs><style>{fnt}</style>{"".join(s.d)}</defs>{s.unmirror("".join(s.o))}</svg>'
Y=lambda v:H-v
def text(s,x,y,t,size,fill,rot=0,edge=None,ew=.24,anchor='middle',font=None,sp=0):
  e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else '';z=size*(s.p['lz'] if font is None else s.p['fz'])
  s.add(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{font or s.p["label"]}" font-size="{z:.1f}" letter-spacing="{sp}" fill="{fill}" {e} transform="rotate({rot:.1f} {x:.1f} {y:.1f})">{t}</text>')
def arctext(s,cx,cy,r,t,size,fill,below=False,sp=1.2):
  s.n+=1;i=f't{s.n}';s.d.append(f'<path id="{i}" d="M{cx-r},{cy} A{r},{r} 0 0 {0 if below else 1} {cx+r},{cy}"/>')
  s.add(f'<text font-family="{s.p["label"]}" font-size="{size*s.p["lz"]:.1f}" fill="{fill}" letter-spacing="{sp}" text-anchor="middle"><textPath href="#{i}" startOffset="50%">{t}</textPath></text>')
# ------------------------------------------------------------------ surfaces
def surface(s,x,y,w,h,c,c2,kind='floor'):
  """Paper with crayon, a smooth mat, or bare rock."""
  p=s.p;s.rect(x,y,w,h,c,0)
  if s.k=='a': s.rect(x,y,w,h,s.scribble(c2,7,4.6,34 if kind=='floor' else -40,.62),0)
  elif s.k=='b': s.rect(x,y,w,h,s.pat(26,26,f'<circle cx="7" cy="7" r="2.6" fill="{c2}"/><circle cx="20" cy="20" r="2.6" fill="{c2}"/>'),0,'opacity=".75"')
  else: s.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" filter="url(#rock)"/>')
def crack(s,pts): s.line('M'+' L'.join(f'{a},{b}' for a,b in pts),s.p['brown2'],1.1,'opacity=".6"')
def sun(s,x,y,r):
  p=s.p;s.g(f'translate({x},{y})')
  if s.k=='c': s.line(f'M0,0 m0,0 c{r*.3},{-r*.3} {r*.6},{r*.2} {r*.1},{r*.5} c{-r*.7},{r*.3} {-r},{-r*.5} {-r*.3},{-r*.9} c{r*.8},{-r*.4} {r*1.3},{r*.4} {r},{r}',p['coral'],r*.14)
  else: s.ell(0,0,r,r,p['yel'],1)
  for i in range(12): a=i*PI/6;s.line(f'M{r*1.2*math.cos(a):.1f},{r*1.2*math.sin(a):.1f} L{r*1.62*math.cos(a+.08):.1f},{r*1.62*math.sin(a+.08):.1f}',p['yel'] if s.k!='c' else p['coral'],r*.16)
  if s.k!='c': [s.ell(q*r*.32,-r*.12,r*.1,r*.15,p['eye'],0) for q in(-1,1)];s.line(f'M{-r*.35},{r*.25} Q0,{r*.62} {r*.35},{r*.25}',p['eye'],r*.08)
  s.e()
def cloud(s,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})');s.path('M-44,12 C-62,12 -58,-12 -38,-10 C-36,-30 -8,-32 -2,-16 C12,-30 34,-18 32,-5 C52,-8 54,12 38,12Z',p['white'],1);s.e()
def volcano(s,x,y,w,h,lava=True):
  p=s.p;s.g(f'translate({x},{y})');s.path(f'M{-w/2},0 C{-w*.3},{-h*.3} {-w*.2},{-h*.8} {-w*.14},{-h} L{w*.14},{-h} C{w*.2},{-h*.8} {w*.3},{-h*.3} {w/2},0Z',p['brown'] if s.k!='b' else p['vio'],1)
  if lava:
    s.path(f'M{-w*.15},{-h} C{-w*.16},{-h*.7} {-w*.1},{-h*.66} {-w*.08},{-h*.78} C{-w*.05},{-h*.44} {w*.02},{-h*.44} {w*.03},{-h*.7} C{w*.06},{-h*.56} {w*.14},{-h*.6} {w*.15},{-h}Z',p['coral'],.8)
    for a,b,r in((-w*.1,-h*1.12,.05),(w*.02,-h*1.22,.07),(w*.13,-h*1.1,.045)): s.ell(a,b,w*r,w*r,p['org'],.7)
    for a,b,r in((w*.1,-h*1.36,.1),(w*.24,-h*1.44,.12),(w*.0,-h*1.5,.09)): s.ell(a,b,w*r,w*r*.8,p['paper2'],.7)
  s.e()
def fern(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})')
  for a in(-58,-30,0,28,56):
    s.add(f'<g transform="rotate({a})">');s.line('M0,0 L0,-62',p['green2'],3)
    for i in range(6): q=11*(1-i/8);[s.path(f'M0,{-12-i*9} q{o*q},-9 {o*q*1.5},1 q{-o*q*.7},5 {-o*q*1.5},-1Z',p['green'],.6) for o in(-1,1)]
    s.e()
  s.e()
def palm(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-8,0 C-4,-30 2,-60 12,-86 L22,-82 C14,-56 10,-28 10,0Z',p['brown'],1);[s.line(f'M{-5+i*3},{-12-i*15} q8,4 14,2',p['brown2'],2) for i in range(5)]
  for a in(-100,-62,-24,16,54,90): s.path('M0,0 C-14,-14 -14,-42 0,-58 C14,-42 14,-14 0,0Z',p['green'] if a%4 else p['green2'],1,f'transform="translate(17,-86) rotate({a})"')
  s.ell(12,-80,6,6,p['brown2'],.8);s.ell(23,-79,6,6,p['brown2'],.8);s.e()
def hand(s,x,y,z,c,rot=0):
  """A child's hand print."""
  s.add(f'<g transform="translate({x},{y}) rotate({rot}) scale({z})" filter="url(#art)">');s.ell(0,8,13,14,c,0)
  for a,l in((-34,20),(-12,26),(8,27),(27,23),(68,17)): s.add(f'<ellipse cx="0" cy="{-l*.62-4}" rx="4" ry="{l*.52}" fill="{c}" transform="rotate({a} 0 8)"/>')
  s.e()
def foot(s,x,y,z,c,rot=0):
  s.add(f'<g transform="translate({x},{y}) rotate({rot}) scale({z})" filter="url(#art)">');s.ell(0,7,7,7.5,c,0);[s.path('M-4.6,2 C-6,-8 -3,-15 0,-20 C3,-15 6,-8 4.6,2Z',c,0,f'transform="rotate({a} 0 9)"') for a in(-36,0,36)];s.e()
def star(s,x,y,r,c,rot=0): s.poly([(x+(r if i%2==0 else r*.46)*math.cos(-PI/2+i*PI/5+rot),y+(r if i%2==0 else r*.46)*math.sin(-PI/2+i*PI/5+rot)) for i in range(10)],c,.8)
def flower(s,x,y,r,c):
  for i in range(5): a=i*2*PI/5;s.ell(x+r*.7*math.cos(a),y+r*.7*math.sin(a),r*.5,r*.5,c,.5)
  s.ell(x,y,r*.42,r*.42,s.p['yel'],.5)
# ------------------------------------------------------------------ the dinosaurs, all our own
def look(s,x,y,r,mood='happy',gap=None):
  """One eye seen from the side, and a cheek."""
  p=s.p
  if mood=='sleep': s.line(f'M{x-r},{y} q{r},{r*1.1} {2*r},0',p['eye'],r*.42);return
  s.ell(x,y,r,r*1.15,'#fff' if s.k!='c' else p['white'],.5);s.ell(x+r*.2,y+r*.1,r*.56,r*.7,p['eye'],0);s.ell(x+r*.4,y-r*.25,r*.2,r*.24,'#fff',0)
def cheek(s,x,y,r): s.ell(x,y,r,r*.7,s.p['coral'] if s.k!='c' else s.p['coral2'],0,'opacity=".45"')
def smile(s,x,y,w,c=None): s.line(f'M{x-w},{y} Q{x},{y+w*1.1} {x+w},{y-w*.2}',c or s.p['eye'],w*.26)
def spots(s,pts,c): [s.ell(a,b,r,r*.85,c,0,'opacity=".8"') for a,b,r in pts]
def dino(s,kind,x,y,z,flip=1,mood='happy',c=None,rot=0):
  """All eight babies stand on y=40 and are about 80 wide."""
  p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z*flip},{z})')
  if kind=='trike':
    a,b=c or p['coral'],p['yel'];s.path('M-44,16 C-58,10 -60,0 -66,-4 C-62,14 -56,26 -40,28Z',a,1);[s.rect(q,18,13,22,a,1,'rx="5"') for q in(-32,-14,8)];s.path('M-46,22 C-50,-14 -10,-22 14,-10 C28,-2 26,26 14,30 L-36,30 C-42,30 -46,28 -46,22Z',a,1);spots(s,((-26,0,5),(-10,-6,4),(-16,10,4)),p['coral2'])
    s.path('M14,14 C-8,6 -4,-42 22,-46 C46,-46 52,-20 44,2 C36,18 24,18 14,14Z',b,1);[s.ell(18+20*math.cos(t),-16+26*math.sin(t),3.4,3.4,p['coral'],.5) for t in(-2.9,-2.3,-1.7,-1.1)]
    s.path('M20,8 C10,-14 26,-28 40,-22 C56,-18 66,-4 62,8 C52,20 30,20 20,8Z',a,1);s.path('M56,-14 L62,-28 L66,-10Z',p['white'],.9);s.path('M34,-20 C36,-34 44,-42 52,-46 C52,-34 48,-26 44,-18Z',p['white'],.9);look(s,42,-6,5.4,mood);smile(s,54,8,6);cheek(s,40,7,4)
  elif kind=='steggy':
    a=c or p['green'];[s.path(f'M{q-10},{r} L{q},{r-h} L{q+10},{r+2}Z',p['org'],1) for q,r,h in((-40,4,16),(-24,-8,24),(-4,-14,28),(16,-8,22))]
    [s.rect(q,16,13,24,a,1,'rx="5"') for q in(-28,-10,10)];s.path('M-70,14 C-58,16 -52,4 -42,-4 C-20,-22 14,-18 28,-2 C40,12 34,28 22,30 L-32,30 C-46,30 -54,22 -70,22Z',a,1);[s.path(f'M{-62+i*9},14 l-6,-12 l9,8Z',p['white'],.8) for i in(0,1)];spots(s,((-20,4,5),(0,-2,5),(12,10,4)),p['green2'])
    s.path('M20,10 C16,-8 32,-16 46,-10 C62,-6 64,10 52,16 C40,22 26,20 20,10Z',a,1);look(s,42,-1,5,mood);smile(s,52,8,5);cheek(s,40,10,3.6)
  elif kind=='dippy':
    a=c or p['blue'];[s.rect(q,14,13,26,a,1,'rx="5"') for q in(-26,-8,10)];s.path('M-72,0 C-58,18 -46,-2 -26,-6 C-4,-10 12,-6 20,-24 C24,-42 22,-60 36,-66 C54,-72 66,-60 60,-52 C54,-44 44,-46 42,-38 C42,-10 44,26 20,30 L-26,30 C-48,30 -58,18 -72,0Z',a,1);spots(s,((-18,8,5),(-2,2,4),(28,-22,4),(32,-40,3)),p['blue2']);look(s,44,-58,5,mood);smile(s,54,-51,4.6);cheek(s,42,-49,3)
    s.path('M20,-22 C30,-14 38,-16 44,-22 L44,-14 C36,-8 26,-8 19,-14Z',p['coral'],.9)
  elif kind=='bonehead':
    a=c or p['vio'];s.path('M-60,26 C-44,20 -30,8 -22,-2 L-2,26 C-20,32 -40,32 -60,26Z',a,1);[s.path(f'M{q},16 l12,0 l2,22 l-18,0 l2,-8Z',a,1) for q in(-14,6)];s.path('M-24,8 C-26,-16 -6,-26 10,-18 C26,-8 24,20 14,26 C0,32 -22,26 -24,8Z',a,1);s.path('M-4,-8 C8,-12 16,0 12,18 C2,24 -8,14 -4,-8Z',p['paper'],.7);s.path('M18,2 q14,4 18,-2',a,1);s.line('M18,2 q10,6 18,0',a,6)
    s.path('M-8,-24 C-10,-62 32,-66 40,-38 C52,-34 54,-20 42,-14 C24,-6 -6,-8 -8,-24Z',a,1);s.path('M-10,-34 C-12,-66 34,-68 38,-40 C24,-48 6,-46 -10,-34Z',p['pink'],1);[s.ell(-9+i*6,-32-i*2.4,2.6,2.6,p['yel'],.5) for i in range(5)];look(s,24,-30,5.6,mood);smile(s,38,-18,5);cheek(s,20,-19,3.6)
  elif kind=='duckbill':
    a=c or p['mint'];s.path('M-62,24 C-42,20 -34,6 -26,-4 L0,24 C-20,32 -44,32 -62,24Z',a,1);[s.path(f'M{q},14 l12,0 l3,24 l-18,0 l2,-8Z',a,1) for q in(-14,8)];s.path('M-28,8 C-30,-16 -10,-28 8,-20 C26,-8 26,20 14,26 C0,32 -26,26 -28,8Z',a,1);s.path('M-2,-8 C10,-12 18,0 13,18 C2,24 -7,14 -2,-8Z',p['paper'],.7);s.line('M18,2 q10,6 16,0',a,6)
    s.path('M-4,-20 C-6,-48 20,-52 30,-40 C36,-36 52,-36 60,-26 C62,-16 44,-14 34,-14 C18,-8 -2,-8 -4,-20Z',a,1);s.path('M34,-35 C48,-38 62,-32 62,-24 C60,-15 44,-14 32,-15 C36,-22 36,-28 34,-35Z',p['org'],.9);s.path('M4,-46 C-14,-56 -30,-54 -40,-62 C-34,-42 -18,-34 -2,-34Z',p['coral'],1);look(s,20,-32,5.2,mood);s.line('M40,-20 q10,2 18,-3',p['eye'],1.4);cheek(s,18,-21,3.4)
  elif kind=='flappy':
    a=c or p['pink'];[s.path(f'M{o*8},-8 C{o*28},-40 {o*58},-34 {o*78},-22 C{o*66},-14 {o*62},-2 {o*60},6 C{o*48},-4 {o*40},4 {o*36},14 C{o*26},2 {o*16},8 {o*8},14Z',a,1) for o in(-1,1)];s.ell(0,6,14,20,a,1);s.ell(0,10,8,12,p['paper'],.6);s.path('M-16,-18 C-16,-40 16,-40 16,-18 C16,-6 -16,-6 -16,-18Z',a,1);s.path('M-6,-34 C-6,-48 4,-56 14,-58 C10,-48 10,-40 8,-34Z',p['org'],.9);s.path('M-9,-14 L0,6 L9,-14Z',p['yel'],.9);[look(s,q*7,-22,4.6,mood) for q in(-1,1)];[s.line(f'M{q*6},24 l0,8 l-4,3 M{q*6},32 l4,3',p['org'],2.4) for q in(-1,1)]
  elif kind=='anky':
    a=c or p['org'];[s.rect(q,18,13,20,a,1,'rx="5"') for q in(-30,-12,12)];s.path('M-46,14 C-56,12 -62,8 -66,4 L-62,18 L-46,24Z',a,1);s.ell(-70,8,11,11,p['brown'],1);s.path('M-48,20 C-52,-14 -16,-24 10,-14 C30,-6 32,22 20,28 L-38,28 C-44,28 -48,26 -48,20Z',a,1);[s.path(f'M{q-7},{r+5} L{q},{r-9} L{q+7},{r+5}Z',p['brown'],.8) for q,r in((-36,-2),(-20,-12),(-2,-15),(14,-9),(-28,10),(-10,6),(8,8))];s.path('M18,14 C14,-6 32,-12 46,-6 C62,0 60,16 48,20 C36,24 22,24 18,14Z',a,1);s.path('M24,-6 l-2,-13 l12,8Z',p['brown'],.8);look(s,41,3,5,mood);smile(s,50,12,5);cheek(s,38,13,3.6)
  else: # baby rex
    a=c or p['green'];s.path('M-64,-6 C-52,14 -38,8 -26,0 L-4,24 C-26,34 -58,26 -64,-6Z',a,1);[s.path(f'M{q},12 l14,0 l3,26 l-21,0 l3,-9Z',a,1) for q in(-16,6)];s.path('M-28,8 C-30,-14 -12,-24 6,-18 C26,-8 26,20 14,26 C0,32 -26,26 -28,8Z',a,1);s.path('M-2,-8 C10,-12 18,0 13,18 C2,24 -7,14 -2,-8Z',p['paper'],.7);s.line('M18,0 q8,2 9,8',a,5.4)
    s.path('M-10,-22 C-14,-58 24,-64 42,-50 C60,-44 64,-28 54,-20 C36,-8 -6,-4 -10,-22Z',a,1);s.path('M14,-20 C28,-16 46,-18 56,-26 C54,-14 34,-6 18,-10Z',p['coral2'],.7);[s.poly([(20+i*8,-19+(0 if i<3 else -1.4*i+3)),(26+i*8,-19+(0 if i<3 else -1.4*i+3)),(23+i*8,-12.6)],p['white'],.4) for i in range(4)];look(s,20,-40,6.4,mood);cheek(s,12,-27,4);s.ell(50,-42,1.6,1.6,p['eye'],0);spots(s,((-14,-2,4),(-4,-34,4),(-20,10,4)),p['green2'])
  s.e()
KINDS=('trike','steggy','dippy','bonehead','duckbill','flappy','anky','rex')
def mother(s,x,y,z,flip=1,hungry=True):
  """Mama Rex in curlers and apron, with a lunch bell."""
  p=s.p;a,a2=p['mint'],p['mint2'];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M-30,30 C-60,44 -92,40 -112,14 C-104,60 -66,76 -20,70Z',a,1);[s.path(f'M{q-18},40 C{q-22},70 {q-20},84 {q-26},92 L{q+22},92 C{q+22},76 {q+18},60 {q+18},40Z',a,1) for q in(-22,24)];[s.ell(q+o,91,5,4,p['white'],.7) for q in(-22,24) for o in(-14,0,14)]
  s.path('M-46,44 C-56,-6 -34,-40 0,-40 C36,-40 54,-6 46,44 C36,74 -36,74 -46,44Z',a,1);spots(s,((-34,0,7),(-30,24,6),(36,6,6)),a2)
  s.path('M-26,-8 L28,-8 L38,56 C20,68 -16,68 -34,56Z',p['white'],1);s.rect(-15,22,32,20,p['coral'],.9,'rx="5"');[s.ell(-24+i*12,59-abs(i-2.5)*1.2,3,3,p['pink'],.5) for i in range(6)];s.line('M-26,-8 C-20,-34 22,-34 28,-8',p['white'],4)
  s.path('M34,-8 C52,-6 58,8 54,18 L44,16 C46,8 42,2 32,4Z',a,1);s.path('M44,18 C40,34 62,40 66,24 L58,12Z',p['yel'],1);s.path('M-36,-8 C-54,0 -58,12 -54,22 L-44,20 C-46,12 -42,6 -32,6Z',a,1)
  s.path('M-34,-52 C-44,-108 10,-124 44,-104 C80,-96 92,-66 74,-50 C50,-34 -24,-24 -34,-52Z',a,1)
  if hungry:
    s.path('M4,-46 C26,-42 60,-46 80,-62 C82,-30 48,-14 16,-22Z',p['coral2'],1);s.ell(38,-31,18,8,p['pink'],.6);[s.poly([(12+i*10,-44-(i>3)*(i-3)*3),(20+i*10,-44-(i>3)*(i-3)*3),(16+i*10,-34-(i>3)*(i-3)*2)],p['white'],.6) for i in range(6)];[s.poly([(22+i*10,-21-(i>2)*(i-2)*2),(30+i*10,-22-(i>2)*(i-2)*3),(26+i*10,-30-(i>2)*(i-2)*3)],p['white'],.6) for i in range(4)]
  else: s.line('M10,-44 C30,-36 60,-40 78,-56',p['eye'],3)
  look(s,14,-84,11,'happy');s.line('M2,-101 q12,-7 24,1',a2,4);cheek(s,0,-60,8);s.ell(72,-88,2.6,2.6,p['eye'],0);[s.line(f'M{4+i*6},{-93-i} l{-3+i*3},-7',p['eye'],1.6) for i in range(3)]
  for a_,b_,r_ in((-30,-92,-34),(-14,-108,-16),(6,-116,4),(28,-114,18)): s.add(f'<g transform="translate({a_},{b_}) rotate({r_})">');s.rect(-9,-7,18,14,p['pink'],.9,'rx="6"');s.line('M-3,-6 l0,12 M3,-6 l0,12',p['pink2'],1.4);s.e()
  s.e()
def block(s,x,y,z,t,c,rot=0): p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');s.rect(-16,-16,32,32,c,1,'rx="4"');s.rect(-11,-11,22,22,p['paper'],.6,'rx="3"');text(s,0,7,t,20,c,font=p['font']);s.e()
def teddy(s,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})');[s.ell(q*13,-26,7,7,p['brown'],.9) for q in(-1,1)];[s.ell(q*17,6,6,9,p['brown'],.9) for q in(-1,1)];[s.ell(q*10,26,8,7,p['brown'],.9) for q in(-1,1)];s.ell(0,10,16,17,p['brown'],1);s.ell(0,-14,17,15,p['brown'],1);s.ell(0,-9,8,6,p['paper2'],.6);s.ell(0,-12,2.8,2.2,p['eye'],0);[s.ell(q*7,-18,2,2.4,p['eye'],0) for q in(-1,1)];s.ell(0,12,9,10,p['paper2'],.6);s.e()
def cookie(s,x,y,r): p=s.p;s.ell(x,y,r,r,p['org'] if s.k!='c' else p['yel'],.8);[s.ell(x+a*r,y+b*r,r*.16,r*.16,p['brown2'],0) for a,b in((-.4,-.3),(.3,-.45),(.1,.15),(-.35,.4),(.5,.3))]
def jar(s,x,y,z): p=s.p;s.g(f'translate({x},{y}) scale({z})');s.rect(-16,-14,32,34,p['blue'] if s.k!='c' else p['paper'],1,'rx="7" fill-opacity=".85"');[cookie(s,a,b,7) for a,b in((-7,12),(7,11),(0,1))];s.rect(-18,-22,36,9,p['coral'],1,'rx="4"');s.ell(0,-25,4,4,p['coral2'],.8);s.e()
def pedal(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-40,8 L-38,-8 L-8,-10 L0,-20 L10,-20 L12,-6 L36,-4 C46,-2 46,8 44,10Z',p['coral'],1);s.rect(-34,-3,26,4,p['yel'],.5);[s.ell(q,12,11,11,p['eye'] if s.k!='b' else p['vio2'],1) for q in(-24,26)];[s.ell(q,12,4.6,4.6,p['white'],.7) for q in(-24,26)];s.ell(44,0,4,4,p['yel2'],.8);s.e();dino(s,'rex',x-4*z*flip,y-32*z,z*.42,flip)
def copter(s,x,y,z):  # a paper bird on a string, for the wing ride
  dino(s,'flappy',x,y,z)
def moon(s,x,y,r): p=s.p;s.g(f'translate({x},{y})');s.path(f'M{r*.3},{-r} A{r},{r} 0 1 0 {r},{r*.35} A{r*.86},{r*.86} 0 0 1 {r*.3},{-r}Z',p['yel'] if s.k!='c' else p['white'],1);s.e()
def plaque(s,x,y,w,h,c=None,rot=0): p=s.p;s.g(f'translate({x},{y}) rotate({rot})');s.rect(-w/2,-h/2,w,h,c or p['paper'],1,'rx="7"');s.e()
def title(s,x,y,size,two=False):
  """Every letter gets its own colour."""
  p=s.p;L=['DINO','DAYCARE'] if two else ['DINO DAYCARE'];C=(p['coral'],p['yel'] if s.k!='a' else p['org'],p['mint2'],p['vio'],p['blue2'],p['pink2'])
  wide={'a':.56,'b':.72,'c':.6}[s.k]
  for j,t in enumerate(L):
    z=size*p['fz'];n=len(t);yy=y+j*size*1.02;s.g('translate(0,0)');x0=x-(n-1)*z*wide/2
    for i,ch in enumerate(t):
      if ch==' ': continue
      r=((i*37)%5-2)*{'a':3.2,'b':3,'c':2}[s.k];col=C[(i*5+j)%6] if s.k!='c' else (p['coral2'] if i%2 else p['eye']);xx=x0+i*z*wide;yy2=yy+((i*29)%3-1)*z*.05;b=f'x="{xx:.1f}" y="{yy2:.1f}" text-anchor="middle" font-family="{p["font"]}" font-size="{z:.1f}" transform="rotate({r} {xx:.1f} {yy2:.1f})"'
      if s.k!='c': s.add(f'<text {b} fill="{p["white"]}" stroke="{p["white"] if s.k=="b" else p["line"]}" stroke-width="{z*.2:.1f}" stroke-linejoin="round">{ch}</text>')
      if s.k=='a': s.add(f'<text {b} fill="{p["white"]}" stroke="{p["white"]}" stroke-width="{z*.12:.1f}" stroke-linejoin="round">{ch}</text>')
      s.add(f'<text {b} fill="{col}"{f" stroke={chr(34)}{col}{chr(34)} stroke-width={chr(34)}{z*.03:.1f}{chr(34)}" if s.k!="b" else ""}>{ch}</text>')
    s.e()
def lampring(s,l):
  p=s.p;x,yv=l['pos'];z=l['size'];y=Y(yv);dk='#0d0a10'
  if z<3: return
  i=int(x+yv)%4;c=((p['coral'],p['mint'],p['vio'],p['yel']) if s.k!='c' else (p['coral'],p['paper'],p['coral2'],p['yel']))[i]
  if l.get('shape') in(None,'round'): s.g('translate(0,0)');s.ell(x,y,z+4.6,z+4.6,c,.8);s.e();s.ell(x,y,z+2.4,z+2.4,p['paper'],0);s.ell(x,y,z+1,z+1,dk,0)
  else:
    s.add(f'<g transform="rotate({l.get("angle",0)} {x} {y})" filter="url(#art)">')
    for q,w in((p['txt'] if s.k!='b' else p['vio2'],8.4),(p['yel'] if s.k!='c' else p['paper'],5.6),(dk,1.6)): s.add(f'<polygon points="{x},{y-z*1.35} {x+z*.95},{y+z*.8} {x-z*.95},{y+z*.8}" fill="{q}" stroke="{q}" stroke-width="{w}" stroke-linejoin="round"/>')
    s.e()
# ------------------------------------------------------------------ the table
ROADS=[([(27,640),(44,600),(120,480)],'coral'),([(92,640),(104,596),(140,520)],'mint'),([(112,806),(150,784),(230,738)],'yel'),([(112,860),(160,812),(236,760)],'blue'),([(143,900),(150,846),(168,770)],'coral'),([(210,960),(212,884),(216,800)],'vio'),([(284,812),(284,782),(284,748)],'org'),([(334,900),(334,806),(330,760)],'org'),([(380,800),(372,756),(352,690)],'mint'),([(432,812),(420,752),(384,660)],'blue'),([(434,630),(412,592),(352,490)],'pink')]
def playfield(k):
  s=A(k);p=s.p
  # the wall with its big painting
  surface(s,0,0,W,Y(800),p['wall'],p['wall2'],'wall')
  if k!='c': surface(s,60,Y(1140),360,300,p['sky'],p['white'],'wall');sun(s,398,Y(1104),20)
  else: sun(s,404,Y(1096),26)
  volcano(s,360,Y(920),190,150);palm(s,226,Y(900),1.0,-1);fern(s,250,Y(862),.8);fern(s,440,Y(890),.7,-1);cloud(s,200,Y(1120),.7);dino(s,'dippy',214,Y(1010),.0001)
  for i,(x,y,c) in enumerate(((26,1040,'coral'),(24,930,'yel'),(486,1060,'mint'),(150,1000,'vio'))): hand(s,x,Y(y),.8,p[c],(-20,15,10,-8)[i])
  # the floor
  surface(s,0,Y(860),W,860,p['floor'],p['floor2'])
  if k=='b': [s.path(f'M0,{Y(860)+i*0} L474,{Y(860)} L474,{Y(848)} L0,{Y(848)}Z',p['vio'],0) for i in(0,)]
  elif k=='a': s.line(f'M0,{Y(856)} q120,-6 240,2 t240,-2',p['line'],3)
  else: [crack(s,q) for q in([(300,Y(700)),(330,Y(660)),(326,Y(620)),(356,Y(580))],[(60,Y(460)),(96,Y(440)),(110,Y(400))],[(420,Y(300)),(380,Y(270)),(372,Y(230))])]
  # a road mat to the shots
  for pts,c in ROADS:
    (a,b),(e,f),(g,h)=pts;d=f'M{a},{Y(b)} Q{e},{Y(f)} {g},{Y(h)}';s.g('translate(0,0)')
    s.line(d,p[c] if k!='c' else p['paper'],27);s.e();s.line(d,p['white'] if k!='c' else p['coral'],2.2,'stroke-dasharray="7 8" opacity=".9"')
  # footprints and scattered toys
  r=random.Random(5)
  for i,(x,y,ro) in enumerate(((176,656,20),(196,640,28),(180,622,20),(204,604,30),(346,600,-20),(332,622,-12),(352,640,-24),(330,470,8),(346,492,14),(84,440,-30),(100,456,-24),(396,440,16),(382,424,10))): foot(s,x,Y(y),.8,p['vio'] if k!='c' else p['coral2'],ro)
  jar(s,214,Y(846),.62);jar(s,344,Y(866),.0001);teddy(s,378,Y(480),.6);block(s,398,Y(486),.0001,'A',p['mint2']);block(s,122,Y(462),.62,'A',p['coral'],-12);block(s,102,Y(484),.56,'B',p['blue2'],10);cookie(s,300,Y(648),7);cookie(s,316,Y(636),5.4);star(s,180,Y(592),7,p['yel']);star(s,344,Y(556),6,p['yel'],.4);pedal(s,384,Y(840),.0001)
  # the letters of the mother's name and of the key
  plaque(s,285,Y(742),88,32,p['mint'] if k!='c' else p['paper2']);plaque(s,234,Y(690),92,28,p['paper'])
  # a house with four floors for the eight babies
  s.g('translate(0,0)');s.path(f'M118,{Y(566)} L232,{Y(640)} L346,{Y(566)}Z',p['coral'],1.2);s.rect(130,Y(566),204,218,p['paper'],1.2,'rx="4"');s.rect(296,Y(632),17,42,p['coral2'],1);s.e()
  cols=(p['yel2'],p['sky'],p['pink'],p['wall']) if k!='c' else (p['paper'],p['paper2'],p['paper'],p['paper2'])
  for row in range(4):
    yb=(347,399,451,503)[row];hh=50
    s.g('translate(0,0)');s.rect(135,Y(yb+hh),95,hh-3,cols[row],.9);s.rect(234,Y(yb+hh),95,hh-3,cols[(row+1)%4],.9);s.e()
    for col in(0,1):
      n=row*2+col;lx=[l for l in LAMPS if l['id']==f'baby{n+1}'][0]['pos'][0];kd=KINDS[n]
      if col==0: x=(135+lx-15)/2;x=max(151,x);dino(s,kd,x,Y(yb+16),.32,1)
      else: x=(329+lx+15)/2;x=min(313,x);dino(s,kd,x,Y(yb+16),.32,-1)
  text(s,232,Y(585),'FOUR ROOMS',13,p['white'],0,p['coral2'],.3);[s.line(f'M{150+i*16},{Y(588)-0} l0,0',p['line'],0) for i in(0,)]
  # goals on a rug, and the moon for the night
  s.g('translate(0,0)');s.path(f'M136,{Y(342)} C150,{Y(276)} 314,{Y(276)} 328,{Y(342)}Z',p['vio'] if k!='c' else p['paper2'],1.1);s.path(f'M146,{Y(338)} C160,{Y(286)} 304,{Y(286)} 318,{Y(338)}Z',p['yel2'],.7);[s.line(f'M{136+i*8},{Y(342)} l0,-5',p['vio'],2) for i in range(25)];s.e()
  moon(s,226,Y(262),32);star(s,272,Y(250),6,p['yel']);star(s,194,Y(238),5,p['yel']);star(s,282,Y(270),4,p['yel']);text(s,232,Y(214),'DINO DAYCARE',14,p['coral2'],font=p['font'])
  # either side of the flippers
  for q in(0,1):
    X=(lambda x:x) if not q else (lambda x:465-x);o=0 if not q else 474;pt=[(o,Y(272)),(X(38),Y(272)),(X(140),Y(212)),(X(188),Y(100)),(X(188),Y(40)),(o,Y(40))];ps=' '.join(f'{a},{b}' for a,b in pt);x0=min(a for a,_ in pt)
    s.clip(f'<polygon points="{ps}"/>');surface(s,x0,Y(280),204,250,(p['mint'],p['vio'])[q] if k!='c' else p['paper2'],(p['mint2'],p['vio2'])[q] if k!='c' else p['paper'],'wall')
    if not q: mother(s,58,Y(160),.62);dino(s,'trike',140,Y(132),.0001);cookie(s,128,Y(150),9);cookie(s,146,Y(132),7);cookie(s,118,Y(126),6)
    else: dino(s,'steggy',X(48),Y(222),.62,-1);dino(s,'dippy',X(108),Y(156),.62,-1);dino(s,'bonehead',X(36),Y(152),.56,-1);teddy(s,X(150),Y(112),.5)
    s.e();s.add(f'<g filter="url(#art)"><polygon points="{ps}" fill="none" stroke="{p["txt"] if k!="b" else p["white"]}" stroke-width="4"/></g>');plaque(s,X(66),Y(94),112,24,None,-1.5+3*q);text(s,X(66),Y(89.6),('MAMA IS HUNGRY','FIND THE BABIES')[q],10.6,p['txt'])
  s.g('translate(0,0)');s.ell(232,Y(140),46,46,p['coral'],1);s.ell(232,Y(140),39,39,p['paper'],.8);s.ell(232,Y(140),19,19,p['yel'],.8);s.e();arctext(s,232,Y(140),23.5,'PLAY',13,p['txt']);arctext(s,232,Y(140),33,'AGAIN',12.5,p['txt'],True)
  for i,(a,b,t) in enumerate(((7,35,'PILLOW'),(41,74,'NAP TIME'),(391,424,'NAP TIME'),(430,471,'PILLOW'))):
    m=(a+b)/2;c=(p['blue'],p['pink'],p['pink'],p['blue'])[i] if k!='c' else p['paper'];s.g('translate(0,0)');s.rect(a,Y(408),b-a,122,c,1,'rx="8"');s.rect(a+3,Y(404),b-a-6,20,p['white'],.7,'rx="6"');s.e();text(s,m+4,Y(318),t,11.5,p['white'] if k!='c' else p['txt'],-90,p['txt'] if k=='a' else p['vio2'] if k=='b' else None,.28)
  ink=p['txt']
  for x,y,t,z,ro in((36,628,'GAMES',8.4,62),(92,628,'PEN',8.4,78),(118,798,'TOWER',7,26),(118,854,'TRAIN',7,44),(145,882,'MAMA REX',7,82),(211,928,'SPIN',8,90),(284,806,'CAR',8,0),(334,852,'VOLCANO',6.6,90),(378,786,'SLIDE',8,78),(429,794,'TRAIN',7,76),(429,618,'WINGS',7.4,58)): text(s,x,Y(y)+z*.3,t,z,p['white'] if k!='c' else ink,ro,ink if k!='c' else p['paper'],.34)
  for x,y,t,ro in((168,712,'GIFT',0),(236,890,'COOKIES',0),(64,474,'NAP',0),(398,510,'STAR',0),(330,616,'',0)): text(s,x,Y(y),t,9.4,ink,ro,p['paper'],.34)
  for l in LAMPS: lampring(s,l)
  # launch lane: a growth chart
  surface(s,474,0,40,H,p['yel2'] if k!='c' else p['paper'],p['yel'] if k!='c' else p['paper2'],'wall');s.line(f'M476,0 L476,{H}',ink,2)
  for i in range(58): s.line(f'M476,{H-i*20} l{16 if i%5==0 else 8},0',ink,1.5)
  for i in range(1,12): text(s,498,Y(i*100-5),str(i*10),12,ink)
  for i,kd in enumerate(KINDS): dino(s,kd,495,Y(150+i*125),.21,-1 if i%2 else 1)
  return s.svg()
PLATES=[[(4,1160),(4,1050),(30,1094),(80,1144),(130,1162)],[(510,1160),(510,1060),(486,1104),(430,1148),(380,1162)],[(66,996),(76,952),(110,908),(114,960),(100,1030),(106,1066),(84,1050)],[(184,1036),(206,1068),(236,1088),(262,1085),(170,1098),(165,1060)],[(434,566),(456,618),(472,618),(472,460),(441,476),(431,520)],[(5,560),(28,517),(36,484),(5,484)]]
def plastics(k):
  s=A(k);p=s.p;s.rect(0,0,W,H,p['mint'],0)
  def clip(pts,f,w=2.6): q=' '.join(f'{x},{Y(y)}' for x,y in pts);s.clip(f'<polygon points="{q}"/>');f();s.e();s.add(f'<polygon points="{q}" fill="none" stroke="{p["txt"]}" stroke-width="{w*2.4}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["yel"]}" stroke-width="{w}" stroke-linejoin="round"/>')
  sf=lambda x,y,w,h,c,c2:surface(s,x,y,w,h,p[c] if k!='c' else p['paper'],p[c2] if k!='c' else p['paper2'],'wall')
  clip([(78,398),(134,274),(77,310)],lambda:(sf(40,Y(420),140,170,'yel2','yel'),dino(s,'duckbill',96,Y(330),.34)),3.4);clip([(387,398),(331,274),(388,310)],lambda:(sf(300,Y(420),140,170,'sky','blue'),dino(s,'anky',368,Y(322),.34,-1)),3.4)
  clip(PLATES[0],lambda:(sf(0,0,160,130,'vio','vio2'),star(s,30,Y(1130),13,p['yel']),star(s,72,Y(1152),8,p['yel'],.4)));clip(PLATES[1],lambda:(sf(370,0,150,130,'vio','vio2'),star(s,484,Y(1132),13,p['yel']),star(s,440,Y(1154),8,p['yel'],.4)))
  clip(PLATES[2],lambda:(sf(50,Y(1080),90,200,'coral','coral2'),dino(s,'flappy',90,Y(970),.3),foot(s,88,Y(1030),.8,p['yel'],10)));clip(PLATES[3],lambda:(sf(150,Y(1110),130,100,'mint','mint2'),cookie(s,196,Y(1080),9),cookie(s,218,Y(1090),7)))
  clip(PLATES[4],lambda:(sf(410,Y(640),80,200,'pink','pink2'),teddy(s,453,Y(560),.62),text(s,452,Y(496),'STAR',11,p['white'],0,p['txt'],.35)));clip(PLATES[5],lambda:(sf(0,Y(570),50,100,'blue','blue2'),text(s,17,Y(506),'NAP',12,p['white'],0,p['txt'],.35)))
  return s.svg()
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p;surface(s,0,0,w,h,p['sky'],p['white'] if k!='c' else p['paper'],'wall');sun(s,880,190,44)
  if k!='c': cloud(s,170,190,1.3);cloud(s,680,180,1.1)
  volcano(s,760,400,360,168);volcano(s,250,410,280,120,False);palm(s,60,440,1.7);palm(s,950,440,1.6,-1);fern(s,390,430,1.3);fern(s,640,440,1.2,-1)
  s.g('translate(0,0)');s.path(f'M-10,430 C200,396 380,420 500,408 C680,396 860,410 1010,424 L1010,570 L-10,570Z',p['floor'] if k!='c' else p['paper2'],1.2);s.e()
  mother(s,486,412,1.42)
  for kd,x,y,z,q in(('trike',150,480,1.05,1),('steggy',270,500,.9,1),('dippy',800,470,1.15,-1),('bonehead',690,480,1.0,-1),('duckbill',900,500,.9,-1),('anky',610,520,.72,-1),('rex',360,506,.72,1),('flappy',310,250,.95,1)): dino(s,kd,x,y,z,q)
  teddy(s,60,508,1);block(s,956,520,1.1,'A',p['coral'],-10);block(s,918,540,.0001,'B',p['mint2']);cookie(s,436,534,14);cookie(s,462,544,10)
  if k=='c': [hand(s,x,y,1.3,c,r) for x,y,c,r in((70,250,p['coral'],-14),(560,230,p['eye'],12),(400,300,p['white'],0),(930,300,p['coral2'],20))]
  s.add(f'<g filter="url(#art)"><rect x="9" y="9" width="{w-18}" height="{h-18}" rx="14" fill="none" stroke="{p["txt"] if k!="b" else p["vio"]}" stroke-width="18"/><rect x="20" y="20" width="{w-40}" height="{h-40}" rx="10" fill="none" stroke="{p["yel"]}" stroke-width="5"/></g>')
  plaque(s,500,88,{'a':640,'b':700,'c':660}[k],106,p['paper'],-.6);title(s,500,{'a':117,'b':117,'c':117}[k],{'a':76,'b':78,'c':80}[k]);return s.svg()
def ramps(k):
  """Four strips, 100 x 700 each: mama, tower, spiral and wings. The entrance is at the bottom."""
  s=A(k,400,700);p=s.p
  for i,(t,c,c2) in enumerate((('MAMA REX','coral','coral2'),('TOWER','yel','org'),('SLIDE','mint','mint2'),('WINGS','blue','blue2'))):
    x=i*100;s.clip(f'<rect x="{x}" y="0" width="100" height="700"/>');surface(s,x,0,100,700,p[c] if k!='c' else p['paper'],p[c2] if k!='c' else p['paper2'],'wall')
    for j in range(8):
      yy=30+j*52
      if i==0: foot(s,x+34+(j%2)*32,yy,1.5,p['yel2'] if k!='c' else p['coral2'],(-1)**j*8)
      elif i==1: block(s,x+50,yy,1.1,'ABCDEFGH'[j],p[('coral','mint2','vio','blue2')[j%4]],(-1)**j*8)
      elif i==2: star(s,x+30+(j%2)*40,yy,13,p['yel'] if k!='c' else p['coral'],j*.3)
      else: cloud(s,x+40+(j%2)*20,yy,.62) if k!='c' else hand(s,x+34+(j%2)*32,yy,1,p['coral2'],(-1)**j*12)
    for u in(0,92): s.rect(x+u,0,8,700,p['txt'],0)
    for j in range(3): s.path(f'M{x+20},{692-j*30} l30,-24 l30,24 l0,-11 l-30,-24 l-30,24Z',p['white'] if k!='c' else p['coral'],.8)
    plaque(s,x+50,535,42,150,p['paper'] if k!='c' else p['yel2']);text(s,x+60,535,t,28,p['txt'],-90,font=p['font']);s.e()
  return s.svg()
def cap(k):
  s=A(k,200,200);p=s.p;s.ell(100,100,99,99,p['txt'],0);s.g('translate(0,0)');s.ell(100,100,93,93,p['coral'],1);s.ell(100,100,74,74,p['paper'],1);s.e()
  for i in range(8): a=i*PI/4;star(s,100+84*math.cos(a),100+84*math.sin(a),7,p['yel'],a)
  foot(s,100,106,3,p['vio'] if k!='c' else p['coral2']);arctext(s,100,100,56,'BOOM',22,p['txt'],sp=4);arctext(s,100,100,71,'BOOM',22,p['txt'],True,sp=4);return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p;surface(s,0,0,w,h,p['vio'] if k!='c' else p['wall'],p['vio2'] if k!='c' else p['wall2'],'wall')
  for x,L in((20,('HOW TO PLAY','Hit the car to feed Mama Rex a ball.','Get the key and find eight babies.')),(636,('BEDTIME','Babies, lunch, triplets, games, photo.','Do all five, then up Mama Rex ramp.'))):
    s.g('translate(0,0)');s.rect(x+4,14,284,84,'#fffaf0' if k!='c' else p['paper'],1,'rx="8"');s.e();text(s,x+146,46,L[0],20,p['coral2'],font=p['font'])
    for i,t in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{66+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="#2c1c2c">{t}</text>')
  plaque(s,474,56,250,66,p['paper']);title(s,474,66,{'a':28,'b':27,'c':29}[k]);return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p;surface(s,0,0,w,h,p['sky'],p['white'] if k!='c' else p['paper'],'wall');s.g('translate(0,0)');s.path(f'M-4,66 q150,-10 300,0 t300,0 t300,0 t300,0 L{w+4},94 L-4,94Z',p['green'] if k!='c' else p['paper2'],1);s.e()
  for i,kd in enumerate(KINDS): x=70+i*146;dino(s,kd,x,48,.62,1 if i%3 else -1);(palm if i%2 else fern)(s,x+74,72,.62 if i%2 else .5)
  return s.svg()
ALL=dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,400,700,1.6),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8))
if __name__=='__main__':
  out=sys.argv[1] if len(sys.argv)>1 else 'svg';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n,(f,w,h,z) in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(f(k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
