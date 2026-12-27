"""Draws all artwork of Turnip Trouble as SVG. See README.md in this folder."""
import base64, json, math, os, random, sys
H=1168;W=514;PI=math.pi
def f64(n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
FONT={n:f64(n) for n in('chango','chewy','sniglet','chicle')}
HERE=os.path.dirname(os.path.abspath(__file__))
ALL_LAMPS=json.load(open(os.path.join(HERE,'../../table.json')))['lamps']
LAMPS=[l for l in ALL_LAMPS if not l.get('deck')];DECKLAMPS=[l for l in ALL_LAMPS if l.get('deck')]
# a = seed packet, b = patchwork quilt, c = moonlit garden
LOOK={
'a':dict(line='#3a2418',sw=1,sky='#9fd4dc',sky2='#f6edc8',hill='#8fb85a',hill2='#6fa04a',lawn='#7cb04e',lawn2='#6aa045',soil='#7a4a2c',soil2='#5a331e',paper='#fbf1d2',paper2='#ecd9a4',red='#d8432e',red2='#a62c20',yel='#f6bf33',yel2='#fbe08a',org='#ee7f2c',leaf='#3f8a3c',leaf2='#2a6530',pur='#a24a86',pur2='#d68ab8',blue='#3a86a8',wood='#b07a44',wood2='#8a5a30',fur='#5c4a52',fur2='#7d6a72',pink='#f0a08a',skin='#f2c096',white='#fff9e8',eye='#2a1812',grey='#8c8a84',font='chango',label='chewy',fz=.86,lz=1),
'b':dict(line='#fff6e2',sw=1.15,sky='#7f9fc4',sky2='#a9c0d8',hill='#8fae7c',hill2='#6f9468',lawn='#7fa27a',lawn2='#6c9170',soil='#8a5f4a',soil2='#6b4638',paper='#fdf3e0',paper2='#efdcc0',red='#c8443c',red2='#93302e',yel='#e8b040',yel2='#f4d48c',org='#dc8344',leaf='#4d8058',leaf2='#365f44',pur='#94577e',pur2='#cf9ab8',blue='#3f5f8c',wood='#b58a64',wood2='#8d6648',fur='#574b60',fur2='#7c6e84',pink='#eaa79c',skin='#efc6a4',white='#fffaf0',eye='#2c2030',grey='#94909a',font='sniglet',label='sniglet',fz=1,lz=.92),
'c':dict(line='#0d1430',sw=1.1,sky='#141c48',sky2='#3b3f86',hill='#1e3a5c',hill2='#182e50',lawn='#1f4a55',lawn2='#1a3f4e',soil='#4a3350',soil2='#33233e',paper='#cfe0f0',paper2='#9db8d8',red='#e05878',red2='#93305c',yel='#ffd86a',yel2='#fff2b0',org='#f7935a',leaf='#3aa08a',leaf2='#22706c',pur='#a468d8',pur2='#dba8f6',blue='#4a8ae0',wood='#6a527c',wood2='#4b3a60',fur='#443a66',fur2='#6a5c92',pink='#f5a0b8',skin='#d9b8c8',white='#f2f8ff',eye='#0d1024',grey='#8a94c0',font='chicle',label='chicle',fz=1.16,lz=1.14)}
class A:
  def __init__(s,k,w=W,h=H): s.k=k;s.p=LOOK[k];s.o=[];s.d=[];s.w=w;s.h=h;s.n=0
  def st(s,m=1):
    if not m: return ''
    p=s.p;dash=f' stroke-dasharray="{2.6*min(1.6,max(.6,m)):.1f} {1.7*min(1.6,max(.6,m)):.1f}"' if s.k=='b' else ''
    return f'stroke="{p["line"]}" stroke-width="{p["sw"]*m*(.8 if s.k=="b" else 1):.2f}" stroke-linejoin="round" stroke-linecap="round"{dash}'
  def add(s,x): s.o.append(x)
  def grad(s,stops,x1=0,y1=0,x2=0,y2=1,rad=False):
    s.n+=1;i=f'g{s.n}';t='radialGradient' if rad else 'linearGradient';c='' if rad else f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"'
    s.d.append(f'<{t} id="{i}" {c}>'+''.join(f'<stop offset="{o}" stop-color="{q}" stop-opacity="{a}"/>' for o,q,a in stops)+f'</{t}>');return f'url(#{i})'
  def poly(s,pts,fill,m=1,ex=''): s.add(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{fill}" {s.st(m)} {ex}/>')
  def path(s,d,fill,m=1,ex=''): s.add(f'<path d="{d}" fill="{fill}" {s.st(m)} {ex}/>')
  def line(s,d,c,w,ex=''): s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w:.2f}" stroke-linecap="round" stroke-linejoin="round" {ex}/>')
  def ell(s,x,y,a,b,fill,m=1,ex=''): s.add(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def rect(s,x,y,w,h,fill,m=1,ex=''): s.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def g(s,t,shadow=True): s.add(f'<g transform="{t}"{" filter=%surl(#ds)%s"%(chr(34),chr(34)) if shadow and s.k!="a" else ""}>')
  def e(s): s.add('</g>')
  def clip(s,shape): s.n+=1;s.d.append(f'<clipPath id="k{s.n}">{shape}</clipPath>');s.add(f'<g clip-path="url(#k{s.n})">')
  def pat(s,w,h,inner,rot=0): s.n+=1;i=f'p{s.n}';s.d.append(f'<pattern id="{i}" width="{w}" height="{h}" patternUnits="userSpaceOnUse" patternTransform="rotate({rot})">{inner}</pattern>');return f'url(#{i})'
  def dots(s,c,step=5,r=.9): return s.pat(step,step,f'<circle cx="{step*.25}" cy="{step*.25}" r="{r}" fill="{c}"/><circle cx="{step*.75}" cy="{step*.75}" r="{r}" fill="{c}"/>')
  def cloth(s,kind,c,c2,q=10):
    """Fabric for the quilt."""
    if kind=='check': return s.pat(2*q,2*q,f'<rect width="{2*q}" height="{2*q}" fill="{c}"/><rect width="{q}" height="{2*q}" fill="{c2}" opacity=".55"/><rect width="{2*q}" height="{q}" fill="{c2}" opacity=".55"/>')
    if kind=='spot': return s.pat(q*2,q*2,f'<rect width="{2*q}" height="{2*q}" fill="{c}"/><circle cx="{q*.5}" cy="{q*.5}" r="{q*.26}" fill="{c2}"/><circle cx="{q*1.5}" cy="{q*1.5}" r="{q*.26}" fill="{c2}"/>')
    if kind=='stripe': return s.pat(q*2,q*2,f'<rect width="{2*q}" height="{2*q}" fill="{c}"/><rect width="{q*.7}" height="{2*q}" fill="{c2}"/>')
    f=''.join(f'<circle cx="{a+q*.28*math.cos(t*2*PI/5)}" cy="{b+q*.28*math.sin(t*2*PI/5)}" r="{q*.19}" fill="{c2}"/>' for a,b in((q*.5,q*.5),(q*1.5,q*1.5)) for t in range(5))
    return s.pat(q*2,q*2,f'<rect width="{2*q}" height="{2*q}" fill="{c}"/>{f}')
  def svg(s):
    p=s.p;fnt=''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{d})}}" for n,d in FONT.items() if n in(p['font'],p['label']))
    s.d.append(f'<filter id="ds" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="{1.2 if s.k=="b" else 0}" dy="{1.8 if s.k=="b" else .6}" stdDeviation="{1 if s.k=="b" else 2.2}" flood-color="{"#3a2830" if s.k=="b" else "#050818"}" flood-opacity="{.45 if s.k=="b" else .6}"/></filter>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}"><defs><style>{fnt}</style>{"".join(s.d)}</defs>{"".join(s.o)}</svg>'
Y=lambda v:H-v
def dark(p): return p['eye']
def text(s,x,y,t,size,fill,rot=0,edge=None,ew=.22,anchor='middle',font=None,sp=0):
  e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else '';z=size*(s.p['lz'] if font is None else s.p['fz'])
  s.add(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{font or s.p["label"]}" font-size="{z:.1f}" letter-spacing="{sp}" fill="{fill}" {e} transform="rotate({rot:.1f} {x:.1f} {y:.1f})">{t}</text>')
def arctext(s,cx,cy,r,t,size,fill,below=False,sp=1.2):
  s.n+=1;i=f't{s.n}';s.d.append(f'<path id="{i}" d="M{cx-r},{cy} A{r},{r} 0 0 {0 if below else 1} {cx+r},{cy}"/>')
  s.add(f'<text font-family="{s.p["label"]}" font-size="{size*s.p["lz"]:.1f}" fill="{fill}" letter-spacing="{sp}" text-anchor="middle"><textPath href="#{i}" startOffset="50%">{t}</textPath></text>')
# ------------------------------------------------------------------ surfaces
def ground(s,x,y,w,h,step=34):
  """A mown lawn."""
  p=s.p
  if s.k=='b':
    r=random.Random(5);q=46;kinds=[('check',p['lawn'],p['paper2']),('spot',p['lawn2'],p['yel2']),('flower',p['hill'],p['white']),('stripe',p['lawn'],p['hill2']),('spot',p['hill2'],p['paper']),('flower',p['lawn2'],p['pur2'])];C=[s.cloth(a,b,c,9) for a,b,c in kinds]
    for j in range(int(h/q)+1):
      for i in range(int(w/q)+1): s.rect(x+i*q,y+j*q,q,q,C[r.randrange(6)],1.1)
    return
  s.rect(x,y,w,h,p['lawn'],0);n=int(w/step)+8
  for i in range(-6,n):
    if i%2: s.poly([(x+i*step+90,y),(x+(i+1)*step+90,y),(x+(i+1)*step*1.12-30,y+h),(x+i*step*1.12-30,y+h)],p['lawn2'],0)
  r=random.Random(3)
  for _ in range(int(w*h/900)):
    a,b=r.uniform(x,x+w),r.uniform(y,y+h);s.line(f'M{a:.0f},{b:.0f} l-1.6,-5 M{a:.0f},{b:.0f} l1,-6 M{a:.0f},{b:.0f} l3,-4',p['leaf2'],.8,'opacity=".45"')
  if s.k=='c': 
    for _ in range(40): a,b=r.uniform(x,x+w),r.uniform(y,y+h);s.ell(a,b,9,9,s.grad([(0,p['yel2'],.55),(1,p['yel2'],0)],rad=True),0);s.ell(a,b,1.1,1.1,p['yel2'],0)
def sky(s,x,y,w,h):
  p=s.p
  if s.k=='a':
    s.rect(x,y,w,h,s.grad([(0,p['sky'],1),(1,p['sky2'],1)]),0);cx,cy=x+w*.74,y+h*.42
    for i in range(24): a=i*PI/12;b=a+PI/24;s.poly([(cx,cy),(cx+1500*math.cos(a),cy+1500*math.sin(a)),(cx+1500*math.cos(b),cy+1500*math.sin(b))],p['white'],0,'opacity=".26"')
  elif s.k=='b':
    q=52;r=random.Random(8);C=[s.cloth('spot',p['sky'],p['white'],8),s.cloth('stripe',p['sky2'],p['sky'],8),s.cloth('check',p['sky2'],p['blue'],8)]
    for j in range(int(h/q)+1):
      for i in range(int(w/q)+1): s.rect(x+i*q,y+j*q,q,q,C[r.randrange(3)],1.1)
  else:
    s.rect(x,y,w,h,s.grad([(0,p['sky'],1),(1,p['sky2'],1)]),0);r=random.Random(2)
    for _ in range(int(w*h/1100)): s.ell(x+r.random()*w,y+r.random()*h*.8,.5+r.random()*1.1,.5+r.random()*1.1,p['white'],0,f'opacity="{.4+.6*r.random():.2f}"')
def sun(s,x,y,r):
  p=s.p
  if s.k=='c':
    s.ell(x,y,r*2.1,r*2.1,s.grad([(0,p['yel2'],.5),(1,p['yel2'],0)],rad=True),0);s.ell(x,y,r,r,'#fdf6d8',1);[s.ell(x+a*r,y+b*r,c*r,c*r,'#e4d8a8',0,'opacity=".6"') for a,b,c in((-.3,-.3,.2),(.35,.1,.25),(-.1,.5,.14))];return
  for i in range(16): a=i*PI/8;s.poly([(x+r*1.1*math.cos(a-.1),y+r*1.1*math.sin(a-.1)),(x+r*1.1*math.cos(a+.1),y+r*1.1*math.sin(a+.1)),(x+r*1.6*math.cos(a),y+r*1.6*math.sin(a))],p['yel'],.7)
  s.ell(x,y,r,r,p['yel'],1);s.ell(x-r*.3,y-r*.1,r*.09,r*.14,dark(p),0);s.ell(x+r*.3,y-r*.1,r*.09,r*.14,dark(p),0);s.line(f'M{x-r*.35},{y+r*.25} Q{x},{y+r*.62} {x+r*.35},{y+r*.25}',dark(p),r*.08);s.ell(x-r*.55,y+r*.2,r*.14,r*.1,p['org'],0);s.ell(x+r*.55,y+r*.2,r*.14,r*.1,p['org'],0)
def hills(s,x,y,w,h):
  p=s.p
  for i,(c,o) in enumerate(((p['hill2'],0),(p['hill'],.3),(p['lawn2'],.62))):
    b=y+h*o;d=f'M{x},{b+h*.3}'
    for j in range(5): d+=f' Q{x+w*(j+.5)/5},{b+(-h*.28 if (j+i)%2 else h*.18)} {x+w*(j+1)/5},{b+h*.2}'
    s.path(d+f' L{x+w},{y+h+4} L{x},{y+h+4}Z',c if s.k!='b' else s.cloth(('flower','stripe','check')[i],c,(p['yel2'],p['leaf'],p['paper2'])[i],9),1)
def bunting(s,x0,y0,x1,y1,sag=16,n=9):
  p=s.p;P=lambda t:(x0+(x1-x0)*t,y0+(y1-y0)*t+sag*4*t*(1-t));s.line('M'+' L'.join(f'{P(i/20)[0]:.1f},{P(i/20)[1]:.1f}' for i in range(21)),dark(p) if s.k!='c' else p['paper2'],1)
  for i in range(n): a,b=P((i+.1)/n),P((i+.9)/n);m=((a[0]+b[0])/2,(a[1]+b[1])/2+abs(b[0]-a[0])*1.05);s.poly([a,b,m],(p['red'],p['yel'],p['blue'],p['white'],p['leaf'])[i%5],.7)
def tent(s,x,y,w,h,c):
  p=s.p;n=6
  for i in range(n): a=x-w/2+w*i/n;s.poly([(a,y),(a+w/n,y),(a+w/n,y-h*.42),(a,y-h*.42)],c if i%2 else p['white'],.8)
  for i in range(n): a=x-w/2-6+(w+12)*i/n;s.poly([(a,y-h*.42),(a+(w+12)/n,y-h*.42),(x+(i-n/2+1)*1.5,y-h),(x+(i-n/2)*1.5,y-h)],c if i%2 else p['white'],.8);s.path(f'M{a},{y-h*.42} a{(w+12)/n/2},{h*.09} 0 0 0 {(w+12)/n},0Z',c if i%2 else p['white'],.8)
  s.path(f'M{x-w*.13},{y} L{x},{y-h*.36} L{x+w*.13},{y}Z',p['soil2'],.8);s.line(f'M{x},{y-h} l0,{-h*.18}',p['wood2'],1.4);s.path(f'M{x},{y-h*1.18} l{w*.16},{h*.05} l{-w*.16},{h*.05}Z',p['red'],.7)
def cloud(s,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})');s.path('M-40,10 C-56,10 -54,-10 -36,-10 C-34,-28 -8,-30 -2,-16 C10,-28 32,-18 30,-6 C48,-8 50,10 36,10Z',p['white'] if s.k!='c' else p['sky2'],1/z**.6);s.e()
# ------------------------------------------------------------------ vegetables and flowers
def leafy(s,n,L,w,c=None,spread=70):
  p=s.p
  for i in range(n): a=-spread+2*spread*i/max(1,n-1);s.add(f'<g transform="rotate({a:.0f})">');s.path(f'M0,2 C{-w},{-L*.3} {-w*.9},{-L*.85} 0,{-L} C{w*.9},{-L*.85} {w},{-L*.3} 0,2Z',c or (p['leaf'] if i%2 else p['leaf2']),1);s.line(f'M0,0 L0,{-L*.86}',p['yel2'] if s.k!='c' else p['leaf2'],.9,'opacity=".8"');s.e()
def face(s,y=0,z=1,mood='happy',c=None):
  p=s.p;d=c or dark(p)
  for q in(-1,1):
    if mood=='sleep': s.line(f'M{q*9*z-4*z},{y} q{4*z},{4*z} {8*z},0',d,1.8*z);continue
    s.ell(q*9*z,y,4.6*z,6*z,'#fff' if s.k!='c' else p['white'],0);s.ell(q*9*z+.8*z,y+1*z,2.7*z,3.7*z,d,0);s.ell(q*9*z+1.6*z,y-1*z,1*z,1.2*z,'#fff',0)
  if mood=='cross': s.line(f'M{-15*z},{y-10*z} L{-4*z},{y-6*z} M{15*z},{y-10*z} L{4*z},{y-6*z}',d,2.4*z);s.line(f'M{-6*z},{y+14*z} Q0,{y+9*z} {6*z},{y+14*z}',d,2*z)
  elif mood=='oh': s.ell(0,y+13*z,3.4*z,4.6*z,d,0)
  else: s.path(f'M{-8*z},{y+9*z} Q0,{y+20*z} {8*z},{y+9*z}Z',d,0);s.path(f'M{-4*z},{y+13*z} Q0,{y+16.5*z} {4*z},{y+13*z}Z',p['red'],0)
  for q in(-1,1): s.ell(q*17*z,y+8*z,3.8*z,2.4*z,p['red'],0,'opacity=".35"')
def turnip(s,x,y,z,rot=0,mood=None,rosette=False,sh=True):
  p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})',sh);s.add('<g transform="translate(0,-34)">');leafy(s,7,62,13,None,64);s.e()
  d='M0,62 C-3,48 -8,42 -22,38 C-62,26 -62,-26 -30,-36 C-12,-42 12,-42 30,-36 C62,-26 62,26 22,38 C8,42 3,48 0,62Z';s.path(d,p['white'],1.2);s.clip(f'<path d="{d}"/>');s.path('M-70,-60 L70,-60 L70,-4 C40,10 -40,10 -70,-4Z',p['pur'],0);s.path('M-70,-4 C-40,10 40,10 70,-4 L70,2 C40,18 -40,18 -70,2Z',p['pur2'],0)
  if s.k=='a': s.rect(14,-60,60,130,s.dots(p['line'],4.4,.62),0,'opacity=".32"')
  for a in(-24,22): s.line(f'M{a},22 q10,5 20,1',p['pur2'],1.2)
  s.ell(-32,-14,6,13,p['white'],0,'opacity=".4" transform="rotate(20 -32 -14)"');s.e();s.path(d,'none',1.2)
  if mood: face(s,-6,1.15,mood)
  if rosette: s.e();s.g(f'translate({x+34*z},{y+20*z}) scale({z})',sh);rosettes(s,0,0,1)
  s.e()
def rosettes(s,x,y,z,t='1'):
  p=s.p;s.add(f'<g transform="translate({x},{y}) scale({z})">');s.path('M-8,6 L-14,34 L-6,29 L-1,36 L0,8Z',p['red2'],.8);s.path('M8,6 L14,34 L6,29 L1,36 L0,8Z',p['red2'],.8)
  for i in range(14): a=i*2*PI/14;s.ell(12*math.cos(a),12*math.sin(a),4.6,4.6,p['red'],.6)
  s.ell(0,0,10.5,10.5,p['yel'],.8);text(s,0,5,t,14,p['red2'],font=s.p['font']);s.e()
def carrot(s,x,y,z,rot=0,mood=None):
  p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');s.add('<g transform="translate(0,-26)">');leafy(s,5,34,7,p['leaf'],46);s.e();s.path('M-17,-22 C-17,-34 17,-34 17,-22 C15,6 6,36 0,52 C-6,36 -15,6 -17,-22Z',p['org'],1.1);[s.line(f'M{a},{b} q{c},2 {c*1.6},0',p['red'],1.1) for a,b,c in((-15,-10,6),(5,2,5),(-11,10,5),(1,22,4))]
  if mood: face(s,-14,.62,mood)
  s.e()
def tomato(s,x,y,z,mood=None):
  p=s.p;s.g(f'translate({x},{y}) scale({z})');s.path('M-28,2 C-30,-26 -10,-26 0,-20 C10,-26 30,-26 28,2 C26,24 10,28 0,26 C-10,28 -26,24 -28,2Z',p['red'],1.1);s.ell(-15,-6,4,8,p['white'],0,'opacity=".4" transform="rotate(25 -15 -6)"')
  for a in range(5): s.path(f'M0,-20 l-4,-3 l4,-15 l4,15Z',p['leaf'],.7,f'transform="rotate({a*72} 0 -20)"')
  if mood: face(s,0,.7,mood)
  s.e()
def sunflower(s,x,y,r,mood=None,stem=0):
  p=s.p
  if stem: s.line(f'M{x},{y} q{r*.2},{stem*.5} 0,{stem}',p['leaf2'],r*.16);s.path(f'M{x+r*.05},{y+stem*.6} q{r*.9},{-r*.6} {r*1.2},{r*.1} q{-r*.6},{r*.4} {-r*1.2},{-r*.1}Z',p['leaf'],.8)
  s.g(f'translate({x},{y})')
  for q,c in((1,p['org']),(.9,p['yel'])):
    for i in range(16): a=i*22.5+(11 if q==1 else 0);s.path(f'M0,{-r*.4} C{-r*.22},{-r*.7} {-r*.12},{-r*q} 0,{-r*q*1.02} C{r*.12},{-r*q} {r*.22},{-r*.7} 0,{-r*.4}Z',c,.7,f'transform="rotate({a})"')
  s.ell(0,0,r*.54,r*.54,p['soil'],1);s.ell(0,0,r*.54,r*.54,s.dots(p['soil2'],max(2.4,r*.1),max(.5,r*.022)),0)
  if mood: face(s,-r*.06,r/46,mood,p['white'] if mood=='sleep' else None)
  s.e()
def daisy(s,x,y,r,c=None):
  p=s.p
  for i in range(7): a=i*2*PI/7;s.ell(x+r*.62*math.cos(a),y+r*.62*math.sin(a),r*.38,r*.38,c or p['white'],.45)
  s.ell(x,y,r*.36,r*.36,p['yel'],.45)
def cabbage(s,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})')
  for r,c in((26,p['leaf2']),(20,p['leaf']),(13,p['hill'])):
    for i in range(6): a=i*PI/3+r;s.ell(r*.45*math.cos(a),r*.45*math.sin(a),r*.72,r*.62,c,.8)
  s.ell(0,0,7,7,p['yel2'],.8);s.e()
# ------------------------------------------------------------------ everybody in the garden, all our own
def molebody(s,x,y,z,flip=1,heap=True,item='bell',mood='happy'):
  """The mole: round glasses and a striped scarf."""
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M-34,46 C-44,-10 -34,-52 0,-54 C34,-52 44,-10 34,46Z',p['fur'],1.2);s.path('M-20,46 C-26,16 -16,2 0,2 C16,2 26,16 20,46Z',p['fur2'],1);s.line('M-14,-49 q-3,-8 -8,-10 M-4,-54 q0,-8 -2,-12 M7,-53 q3,-7 7,-10',p['fur'],2.6)
  s.path('M-20,-14 C-22,-34 22,-34 20,-14 C16,4 -16,4 -20,-14Z',p['fur2'],.9);s.ell(0,-20,8.4,6.6,p['pink'],1);s.ell(-2.4,-22.4,2.4,1.6,'#fff',0,'opacity=".7"')
  s.path('M-9,-8 Q0,2 9,-8 L7,-5 Q0,4 -7,-5Z',dark(p),0);s.poly([(-5,-6.4),(0,-4.6),(0,1.2),(-4.4,0)],p['white'],.4);s.poly([(5,-6.4),(0,-4.6),(0,1.2),(4.4,0)],p['white'],.4)
  for q in(-1,1): s.line(f'M{q*14},-14 l{q*15},-4 M{q*14},-11 l{q*15},1',p['fur'] if s.k!='c' else p['fur2'],1);s.ell(q*13,-34,10.4,10.4,p['white'],1.1);s.ell(q*12,-33,4,5,dark(p),0);s.ell(q*12+1.6,-35.4,1.5,1.8,'#fff',0);s.ell(q*13,-34,11.4,11.4,'none',1.6,f'style="stroke:{p["yel"]};stroke-width:2.6;stroke-dasharray:none"')
  s.line('M-3,-35 q3,-3 6,0',p['yel'],2.4);s.path('M-30,4 C-14,16 14,16 30,4 L32,14 C14,27 -14,27 -32,14Z',p['red'],1);[s.line(f'M{a},{b} l2,10',p['white'],3) for a,b in((-20,10),(-6,14),(8,14),(20,10))];s.path('M14,18 L26,46 L14,48 L6,20Z',p['red'],1);s.line('M12,30 l9,-3 M16,40 l8,-3',p['white'],3)
  for q in(-1,1): s.path(f'M{q*30},14 C{q*46},10 {q*54},20 {q*50},32 C{q*42},38 {q*32},34 {q*27},28Z',p['pink'],1.1);[s.line(f'M{q*(50-i*5)},{31+i*2.4} l{q*3},7',p['white'],2.6) for i in range(4)]
  if heap: s.path('M-66,62 C-60,34 -44,40 -36,30 C-22,40 -10,30 2,38 C16,28 26,40 38,31 C48,40 60,36 66,62Z',p['soil'],1.2);[s.ell(a,b,4,3,p['soil2'],.6) for a,b in((-46,50),(-24,46),(-4,54),(20,48),(44,52))]
  s.e()
def snail(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-40,26 C-30,14 18,18 26,12 C30,0 28,-10 34,-14 C46,-18 52,-4 46,8 C42,24 30,28 10,28Z',p['yel2'],1.1);s.line('M38,-14 l-3,-16 M44,-13 l7,-14',p['yel2'],3.4);s.ell(35,-32,4,4,'#fff',.7);s.ell(52,-29,4,4,'#fff',.7);s.ell(36,-32,1.8,2,dark(p),0);s.ell(53,-29,1.8,2,dark(p),0);s.line('M38,2 q4,4 8,0',dark(p),1.6)
  s.ell(-6,-4,26,25,p['pur'],1.1);s.line('M-6,-4 m0,0 c6,-8 14,2 6,9 c-10,8 -24,-2 -19,-16 c6,-14 26,-13 32,2',p['yel'],3.6);s.e()
def rabbit(s,x,y,z,flip=1):
  p=s.p;w=p['white'];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  for q in(-1,1): s.path(f'M{q*5},-28 C{q*2},-58 {q*10},-76 {q*17},-74 C{q*26},-68 {q*22},-44 {q*17},-26Z',w,1.1);s.path(f'M{q*9},-32 C{q*8},-52 {q*12},-66 {q*16},-66 C{q*20},-60 {q*18},-44 {q*15},-32Z',p['pink'],0)
  s.path('M-26,44 C-34,12 -22,0 0,0 C22,0 34,12 26,44Z',w,1.1);s.ell(0,-14,23,20,w,1.1);face(s,-18,.8);s.ell(0,-9,3,2.2,p['pink'],.6);s.rect(-3,2,3,6,'#fff',.5);s.rect(0,2,3,6,'#fff',.5);s.g('translate(20,20) rotate(40)');s.path('M-7,-10 C-7,-16 7,-16 7,-10 L0,20Z',p['org'],.9);s.path('M0,-13 l-6,-12 l6,4 l6,-4Z',p['leaf'],.7);s.e();s.ell(12,18,7,6,w,.9);s.ell(-12,42,10,6,w,1);s.ell(12,42,10,6,w,1);s.e()
def magpie(s,x,y,z,flip=1):
  p=s.p;d=dark(p) if s.k!='c' else p['eye'];s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-18,6 L-64,30 L-58,36 L-16,20Z',p['blue'],1);s.path('M-24,14 C-26,-12 -6,-20 10,-18 C28,-16 30,12 10,24 C-4,30 -20,26 -24,14Z',d,1);s.path('M4,-2 C22,-4 24,14 8,22 C-2,20 -4,4 4,-2Z',p['white'],.7);s.path('M-20,2 C-10,-8 4,-4 2,8 C-6,18 -20,14 -30,16Z',p['blue'],1);s.ell(14,-24,14,13,d,1);s.path('M26,-28 L46,-22 L26,-18Z',p['yel'],1);s.ell(17,-27,4,4.4,'#fff',0);s.ell(18.4,-26.4,2,2.4,dark(p),0);s.line('M-2,26 l0,12 l-6,2 M0,38 l6,2 M8,24 l1,14 l-6,2 M9,38 l6,2',p['org'],2.2);s.ell(46,-14,4,4,'none',1,f'style="stroke:{p["yel"]};stroke-width:2.4"');s.path('M46,-20 l3,-3 l-3,-3 l-3,3Z',p['pur2'],.6);s.e()
def goat(s,x,y,z,flip=1):
  p=s.p;w=p['paper2'] if s.k!='c' else p['paper'];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  for a in(-30,-18,10,22): s.rect(a,18,8,30,w,1);s.rect(a,42,8,7,p['soil2'],.8)
  s.path('M-38,20 C-44,-10 -20,-16 0,-14 C20,-14 34,-6 32,20 C20,28 -26,28 -38,20Z',w,1.1);s.path('M-36,-2 l-10,-10 l2,14Z',w,1)
  for q in(0,1): s.path(f'M{30+q*8},-40 C{26+q*8},-58 {38+q*8},-66 {50+q*8},-62 C{42+q*8},-56 {40+q*8},-48 {40+q*8},-38Z',p['wood'],1)
  s.path('M18,-8 C16,-34 30,-44 44,-40 C58,-36 66,-22 64,-14 C58,-6 44,-8 38,0Z',w,1.1);s.path('M26,-34 l-16,4 l14,8Z',w,1);s.path('M44,-6 q6,16 -4,20 q-4,-10 -4,-16Z',p['white'],.9);s.ell(44,-28,4,5,'#fff',0);s.rect(42,-29,5,2.6,dark(p),0);s.line('M56,-13 q-6,3 -10,0',dark(p),1.5);s.ell(60,-20,1.4,1.4,dark(p),0);daisy(s,62,-6,8,p['red']);s.line('M58,-11 l-8,5',p['leaf'],2);s.e()
def bee(s,x,y,z,flip=1,rot=0):
  p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z*flip},{z})');[s.ell(a,-17,9,14,p['white'],.8,f'opacity=".85" transform="rotate({b} {a} -10)"') for a,b in((-4,-24),(8,20))];s.ell(0,0,20,14,p['yel'],1);s.clip('<ellipse cx="0" cy="0" rx="20" ry="14"/>');[s.rect(a,-16,6,32,dark(p),0) for a in(-12,-1)];s.e();s.path('M-20,-3 l-8,3 l8,3Z',dark(p),.5);s.ell(13,-3,2.4,3,dark(p),0);s.ell(13.8,-4,.9,1,'#fff',0);s.line('M11,4 q4,3 7,0 M12,-13 q3,-7 8,-7 M16,-10 q5,-4 9,-3',dark(p) if s.k!='c' else p['paper2'],1.3);s.e()
def worm(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');d='M-26,12 C-20,-14 -6,-14 -2,4 C2,18 14,16 16,-4 C17,-14 20,-20 24,-22';s.line(d,p['line'] if s.k!='b' else p['red2'],13);s.line(d,p['pink'],10.6);s.ell(25,-24,7,7,p['pink'],.8);s.ell(23,-26,2.4,3,'#fff',0);s.ell(28.6,-26,2.4,3,'#fff',0);s.ell(23.6,-25.6,1.1,1.6,dark(p),0);s.ell(29,-25.6,1.1,1.6,dark(p),0);s.line('M23,-20.6 q3,2.4 6,0',dark(p),1.1);s.path('M18,-30 L32,-31 L30,-41 L20,-40Z',p['red'],.8);s.e()
def gnome(s,x,y,z,flip=1,c=None):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-22,44 C-28,10 -16,-4 0,-4 C16,-4 28,10 22,44Z',p['blue'] if not c else p['leaf'],1.1);s.rect(-23,20,46,7,p['soil2'],.9);s.rect(-6,18,12,11,p['yel'],.8);s.ell(-11,46,11,6,p['soil2'],1);s.ell(11,46,11,6,p['soil2'],1)
  s.ell(0,-14,18,16,p['skin'],1);s.path('M-19,-12 C-24,16 -8,28 0,30 C8,28 24,16 19,-12 C12,-4 8,-6 0,-6 C-8,-6 -12,-4 -19,-12Z',p['white'],1);s.path('M-22,-16 C-14,-40 -2,-58 12,-66 C10,-46 16,-30 22,-16 C8,-24 -8,-24 -22,-16Z',c or p['red'],1.1);s.ell(0,-10,5.4,4.4,p['pink'],.9)
  for q in(-1,1): s.ell(q*8,-17,2,2.7,dark(p),0);s.ell(q*13,-9,3,2,p['red'],0,'opacity=".4"')
  s.line('M-4,2 q4,4 8,0',dark(p),1.4);s.e()
def scarecrow(s,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})');s.rect(-3,-10,6,76,p['wood'],1);s.path('M-52,-2 L52,-2 L50,12 L20,14 L22,48 L-22,48 L-20,14 L-50,12Z',p['blue'] if s.k!='b' else s.cloth('check',p['blue'],p['paper2'],6),1.1);s.rect(-13,24,11,11,p['yel'],.8);s.line('M-54,2 l-10,-5 M-54,6 l-11,2 M-53,9 l-8,8 M54,2 l10,-5 M54,6 l11,2 M53,9 l8,8 M-16,48 l-3,10 M-6,48 l-1,11 M8,48 l2,11 M18,48 l4,9',p['yel'],2.6)
  s.ell(0,-24,20,20,p['yel2'],1.1);face(s,-28,.8);s.path('M-34,-36 L34,-36 L30,-42 L19,-43 L13,-64 L-13,-64 L-19,-43 L-30,-42Z',p['wood2'],1.1);s.rect(-19,-47,38,6,p['red'],.8);daisy(s,14,-46,7);s.e()
def shed(s,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})')
  for i in range(8): s.rect(-40+i*10,-50,10,72,p['red'] if i%2 else p['red2'],.8)
  s.poly([(-50,-48),(0,-84),(50,-48),(44,-42),(0,-74),(-44,-42)],p['white'],1);s.poly([(-41,-47),(0,-75),(41,-47)],p['red2'],0);s.path('M-15,22 L-15,-20 A15,15 0 0 1 15,-20 L15,22Z',p['white'],1);s.path('M-11,22 L-11,-20 A11,11 0 0 1 11,-20 L11,22Z',p['wood'],.9);s.ell(6,2,1.8,1.8,p['yel'],.5);s.path('M0,-52 C-10,-64 -20,-52 0,-42 C20,-52 10,-64 0,-52Z',p['white'],.8);s.e()
def treehouse(s,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})');s.path('M-12,70 C-8,40 -12,10 -20,-10 L20,-10 C12,10 10,40 16,70Z',p['wood2'],1.1)
  for a,b,r in((-44,-40,30),(40,-44,32),(0,-72,36),(-28,-64,28),(30,-70,26)): s.ell(a,b,r,r*.86,p['leaf'] if a else p['leaf2'],1)
  s.rect(-26,-44,52,36,p['wood'],1.1);[s.line(f'M-26,{-36+i*8} L26,{-36+i*8}',p['wood2'],.9) for i in range(4)];s.poly([(-34,-42),(0,-66),(34,-42)],p['red'],1.1);s.rect(-8,-32,16,14,p['yel2'],.9);s.line('M0,-32 l0,14 M-8,-25 l16,0',p['line'] if s.k!='b' else p['wood2'],.9);s.line('M22,-8 L30,70 M32,-8 L40,70',p['wood'],2);[s.line(f'M{23+i*1.1},{4+i*12} l10,0',p['wood'],2) for i in range(6)];s.e()
def can(s,x,y,z,flip=1):
  p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M20,-4 L46,-24 L42,-30 L18,-16Z',p['grey'],1);s.path('M40,-34 L54,-26 L50,-20 L37,-28Z',p['grey'],1);s.path('M-20,-20 C-44,-24 -44,16 -20,14','none',1,f'style="stroke:{p["grey"]};stroke-width:5"');s.rect(-20,-22,40,40,p['blue'],1.1,'rx="4"');s.rect(-20,-6,40,6,p['yel'],.8);[s.ell(52+a,-10+b,1.6,3,p['sky'] if s.k!='c' else p['blue'],0) for a,b in((0,0),(6,6),(-2,12),(5,18))];s.e()
def tool(s,n,x,y,z):
  p=s.p;s.g(f'translate({x},{y}) scale({z})',False)
  if n==0: s.path('M-12,-14 L0,-14 L1,4 C10,5 14,8 14,14 L-12,14Z',p['leaf'],1);s.rect(-13,-16,14,5,p['yel'],.8)
  elif n==1: s.ell(0,6,18,6,p['yel'],1);s.path('M-10,5 C-10,-14 10,-14 10,5Z',p['yel'],1);s.path('M-10,1 L10,1 L10,5 L-10,5Z',p['red'],.7)
  elif n==2: s.line('M0,-16 L0,2',p['wood'],4);s.path('M-8,0 L8,0 L7,10 L0,18 L-7,10Z',p['grey'],1);s.line('M-6,-16 L6,-16',p['wood'],4)
  elif n==3: s.add('<g transform="scale(.42)">');can(s,0,6,1);s.e()
  elif n==4: s.path('M-9,14 L-10,0 C-12,-10 -6,-12 -5,-4 L-4,-14 C-3,-18 1,-18 1,-14 L2,-5 L4,-12 C6,-16 9,-14 8,-10 L6,2 L13,-2 C16,0 14,4 11,6 L7,14Z',p['org'],1)
  else: s.path('M-14,0 L14,0 L10,14 L-10,14Z',p['wood'],1);s.path('M-13,0 C-12,-18 12,-18 13,0','none',1,f'style="stroke:{p["wood2"]};stroke-width:3"');s.ell(-5,-2,5,5,p['red'],.8);s.ell(5,-2,5,5,p['pur'],.8)
  s.e()
def sign(s,x,y,w,h,fill=None,m=1,rot=0):
  """A wooden sign with a paper face."""
  p=s.p;s.g(f'rotate({rot} {x} {y})');s.rect(x-w/2-4,y-h/2-4,w+8,h+8,p['wood'],1.1*m,'rx="5"');s.rect(x-w/2,y-h/2,w,h,fill or p['paper'],.8*m,'rx="3"');s.e()
def title(s,x,y,size,two=False):
  p=s.p;L=['TURNIP','TROUBLE'] if two else ['TURNIP TROUBLE']
  for i,t in enumerate(L):
    z=size*p['fz'];yy=y+i*size*1.0;b=f'x="{x}" y="{yy:.1f}" text-anchor="middle" font-family="{p["font"]}" font-size="{z:.1f}" letter-spacing="{z*.02:.1f}"'
    if s.k=='a': s.add(f'<text {b} dx="{z*.05:.1f}" dy="{z*.06:.1f}" fill="{p["red2"]}" stroke="{p["red2"]}" stroke-width="{z*.16:.1f}" stroke-linejoin="round">{t}</text><text {b} fill="{p["white"]}" stroke="{p["white"]}" stroke-width="{z*.13:.1f}" stroke-linejoin="round">{t}</text><text {b} fill="{s.grad([(0,p["red"],1),(1,p["red2"],1)])}">{t}</text>')
    elif s.k=='b': s.add(f'<text {b} dy="{z*.04:.1f}" fill="{p["red2"]}" stroke="{p["red2"]}" stroke-width="{z*.2:.1f}" stroke-linejoin="round">{t}</text><text {b} fill="{p["red"]}" stroke="{p["white"]}" stroke-width="{z*.05:.1f}" stroke-dasharray="{z*.09:.1f} {z*.06:.1f}">{t}</text>')
    else: s.add(f'<text {b} fill="{p["sky"]}" stroke="{p["sky"]}" stroke-width="{z*.22:.1f}" stroke-linejoin="round">{t}</text><text {b} fill="{s.grad([(0,p["yel2"],1),(1,p["org"],1)])}" stroke="{p["white"]}" stroke-width="{z*.015:.1f}">{t}</text>')
def lampring(s,l,Yf=Y):
  p=s.p;x,yv=l['pos'];z=l['size'];y=Yf(yv);dk='#0c0a08'
  if z<3: return
  if l.get('shape') in(None,'round'):
    if z>=8:
      for i in range(10): a=i*PI/5;s.ell(x+(z+3.4)*math.cos(a),y+(z+3.4)*math.sin(a),4.1,4.1,p['yel'] if s.k!='b' else p['red'],.5)
    s.ell(x,y,z+4,z+4,p['paper'],.8);s.ell(x,y,z+1.2,z+1.2,dk,0)
  else:
    s.add(f'<g transform="rotate({l.get("angle",0)} {x} {y})">')
    for c,w in((dark(p) if s.k!='b' else p['red2'],8.5),(p['paper'],6.4),(p['red'],3.4),(dk,1.6)): s.add(f'<polygon points="{x},{y-z*1.35} {x+z*.95},{y+z*.8} {x-z*.95},{y+z*.8}" fill="{c}" stroke="{c}" stroke-width="{w}" stroke-linejoin="round"/>')
    s.e()
# ------------------------------------------------------------------ the table
PATHS=[[(94,790),(113,716),(140,640)],[(140,836),(160,776),(182,700)],[(184,806),(185,752)],[(218,888),(217,838),(214,780)],[(283,828),(283,780)],[(366,880),(366,822),(352,770)],[(430,884),(412,830),(392,776)],[(66,676),(96,684),(150,664)]]
def playfield(k):
  s=A(k);p=s.p;ink=p['eye'] if k!='c' else p['white']
  sky(s,0,0,W,Y(860));sun(s,300,Y(1100),40);cloud(s,380,Y(1080),.8);cloud(s,240,Y(1010),.7);hills(s,0,Y(990),W,190)
  tent(s,304,Y(905),88,92,p['red']);tent(s,372,Y(880),64,62,p['blue']);tent(s,232,Y(900),60,60,p['yel']);bunting(s,196,Y(960),440,Y(950),20,12)
  ground(s,0,Y(860),W,860)
  # flower borders and the pond on the left
  s.path(f'M20,{Y(860)} C-10,{Y(810)} 10,{Y(700)} 58,{Y(700)} C76,{Y(740)} 60,{Y(840)} 60,{Y(860)}Z',p['blue'] if k!='c' else p['sky2'],1.2)
  for a,b in((30,800),(42,752),(22,770)): s.path(f'M{a},{Y(b)} a9,6 0 1 1 -2,-5 l2,5Z',p['leaf'],.8)
  daisy(s,40,Y(778),6,p['pur2'])
  # gravel paths to the shots
  for pts in PATHS:
    q=[pts[0]]+pts[1:];d=f'M{q[0][0]},{Y(q[0][1])}'+(f' Q{q[1][0]},{Y(q[1][1])} {q[2][0]},{Y(q[2][1])}' if len(q)==3 else f' L{q[1][0]},{Y(q[1][1])}')
    for c,w in((p['soil2'],33),(p['paper2'],29),(p['paper'] if k!='c' else p['wood'],24)): s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>')
  # the mole's tunnel, cut open
  d=f'M246,{Y(730)} Q318,{Y(806)} 394,{Y(700)}'
  for c,w in((p['soil2'],58),(p['soil'],52),(p['soil2'],30)): s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>')
  r=random.Random(6)
  for _ in range(46): t=r.random();o=r.choice((-1,1))*r.uniform(17,24);x=(1-t)**2*246+2*t*(1-t)*318+t*t*394;y=(1-t)**2*730+2*t*(1-t)*806+t*t*700;s.ell(x,Y(y+o),r.uniform(1.2,3),r.uniform(1,2.2),p['wood'] if r.random()<.6 else p['paper2'],0)
  s.g('translate(0,0)');worm(s,246,Y(706),.42);s.e()
  # a sign for the bells
  sign(s,302,Y(688),106,54);text(s,302,Y(667),'BELLS ON THE MOLE',8.6,p['red2'] if k!='c' else p['sky'])
  # the prize turnip with the five goals
  s.ell(232,Y(352),104,20,p['soil'],1);s.g(f'translate(232,{Y(428)})');s.add('<g transform="translate(0,-60)">');leafy(s,9,104,19,None,76);s.e()
  d='M0,92 C-4,78 -18,72 -46,66 C-108,46 -104,-46 -56,-62 C-24,-72 24,-72 56,-62 C104,-46 108,46 46,66 C18,72 4,78 0,92Z';s.path(d,p['white'],1.6);s.clip(f'<path d="{d}"/>');s.rect(-120,-90,240,74,p['pur'],0);s.path('M-120,-18 C-60,2 60,2 120,-18 L120,-6 C60,16 -60,16 -120,-6Z',p['pur2'],0)
  if k=='a': s.rect(44,-90,80,200,s.dots(p['line'],5,.7),0,'opacity=".28"')
  if k=='b': s.rect(-120,-90,240,74,s.cloth('spot',p['pur'],p['pur2'],7),0)
  s.ell(-74,-18,9,22,p['white'],0,'opacity=".4" transform="rotate(20 -74 -18)"');s.e();s.path(d,'none',1.6);s.e()
  arctext(s,232,Y(408),92,'THE FINEST TURNIP IN THE VILLAGE',9.5,p['paper'] if k!='a' else p['white'],False,.8)
  # pests in the leaves
  for f,x,y,z,q in((snail,140,548,.44,1),(rabbit,206,574,.36,1),(magpie,262,574,.44,1),(goat,322,556,.4,-1)): f(s,x,Y(y),z,q)
  # tool rack
  s.g('translate(0,0)');s.rect(152,Y(366),160,68,p['wood'],1.3,'rx="4"');[s.line(f'M152,{Y(366)+i*17} l160,0',p['wood2'],1) for i in(1,2,3)];s.e()
  for i in range(6): tool(s,i,(159,207,257)[i%3],Y(343 if i<3 else 312),.5)
  sign(s,232,Y(272),176,28);title(s,232,Y(266.5),{'a':16.6,'b':17.6,'c':17}[k])
  # little scenes
  scarecrow(s,350,Y(620),.5);cabbage(s,176,Y(640),.62);cabbage(s,200,Y(622),.5);carrot(s,158,Y(596),.44,12);tomato(s,176,Y(560),.44,'happy');bee(s,384,Y(742),.44,-1,-10);bee(s,440,Y(730),.4,1,14);sunflower(s,392,Y(470),19,None,34);sunflower(s,370,Y(440),14,None,24);can(s,336,Y(470),.5);daisy(s,250,Y(652),6);daisy(s,212,Y(676),5,p['pur2']);daisy(s,140,Y(430),6);daisy(s,126,Y(452),5,p['pur2']);daisy(s,330,Y(400),6,p['yel2']);gnome(s,113,Y(470),.36);treehouse(s,440,Y(540),.0001)
  # beds beside the flippers
  for q in(0,1):
    X=(lambda x:x) if not q else (lambda x:465-x);o=0 if not q else 474;pt=[(o,Y(272)),(X(38),Y(272)),(X(140),Y(212)),(X(188),Y(100)),(X(188),Y(40)),(o,Y(40))];ps=' '.join(f'{a},{b}' for a,b in pt)
    s.clip(f'<polygon points="{ps}"/>');x0=min(a for a,_ in pt);s.rect(x0,Y(280),204,250,p['soil'],0)
    for i in range(8): s.path(f'M{x0},{Y(262)+i*32} q25,-13 51,0 t51,0 t51,0 t51,0 l0,14 q-25,-12 -51,0 t-51,0 t-51,0 t-51,0Z',p['soil2'],0)
    if not q:
      carrot(s,30,Y(222),.8,-6,'happy');turnip(s,82,Y(176),.62,4,'happy');tomato(s,32,Y(146),.74,'oh');cabbage(s,126,Y(140),.8);carrot(s,156,Y(74),.5,8,'sleep');molebody(s,62,Y(96),.0001)
    else: gnome(s,X(34),Y(206),.8,-1);gnome(s,X(88),Y(164),.74,1,p['yel']);gnome(s,X(142),Y(140),.62,-1,p['leaf']);sunflower(s,X(34),Y(142),21,'happy',30)
    s.e();s.add(f'<polygon points="{ps}" fill="none" stroke="{p["wood2"]}" stroke-width="6"/><polygon points="{ps}" fill="none" stroke="{p["yel"]}" stroke-width="2"/>');sign(s,X(68),Y(100),104,20);text(s,X(68),Y(95.6),('GROW THE BIGGEST','WAKE THE GNOMES')[q],9.4,p['red2'] if k!='c' else p['sky'])
  # shoot again: a sunflower
  s.ell(232,Y(140),47,47,p['soil2'],1);sunflower(s,232,Y(140),46);s.ell(232,Y(140),39,39,p['paper'],1);s.ell(232,Y(140),19,19,p['yel'],1);arctext(s,232,Y(140),24,'DIG IN',12.5,p['red2']);arctext(s,232,Y(140),33.5,'AGAIN',12.5,p['red2'],True)
  # plant labels in the lanes
  for i,(a,b,t) in enumerate(((7,35,'RAKE'),(41,74,'SHEARS'),(391,424,'SHEARS'),(430,471,'RAKE'))):
    m=(a+b)/2;s.g('translate(0,0)');s.path(f'M{a},{Y(408)} L{b},{Y(408)} L{b},{Y(306)} L{m},{Y(284)} L{a},{Y(306)}Z',p['paper'],1.2);s.path(f'M{a},{Y(408)} L{b},{Y(408)} L{b},{Y(386)} L{a},{Y(386)}Z',p['red'] if i in(1,2) else p['blue'],1);s.e();text(s,m+3,Y(322),t,10.5,p['red2'] if k!='c' else p['sky'],-90)
  tx=p['red2'] if k!='c' else p['sky2']
  for x,y,t,z,ro in((104,752,'POND',8.5,-70),(150,806,'SLIDE',7.6,-68),(186,786,'WORMS',6.4,0),(218,866,'SWING',7,0),(283,816,'SCARE',6.6,0),(366,852,'HOSE',8,0),(420,858,'PLANK',7.4,66),(74,683,'CARROTS',6.4,4)):
    text(s,x,Y(y)+z*.35,t,z,tx if k!='c' else p['yel2'],ro,None if k!='c' else p['soil2'],.3,sp=.2)
  for x,y,t,ro in((146,600,'VEGETABLES',-84),(348,592,'RAKE',0),(400,612,'GATE',0)): text(s,x,Y(y),t,8.6,p['white'],ro,dark(p) if k!='b' else p['red2'],.34)
  for l in LAMPS: lampring(s,l)
  # launch lane: a bean that climbs
  s.rect(474,0,40,H,p['soil'] if k!='c' else p['soil2'],0);r=random.Random(1);d='M493,1168 '+' '.join(f'Q{493+(14 if i%2 else -14)},{1168-i*60-30} 493,{1168-i*60-60}' for i in range(20));s.line(d,p['leaf2'],5);s.line(d,p['leaf'],2.4)
  for i in range(20): y=1140-i*60;q=1 if i%2 else -1;s.path(f'M493,{y} c{q*4},-16 {q*20},-14 {q*18},2 c{-q*4},10 {-q*14},8 {-q*18},-2Z',p['leaf'],.9);(daisy(s,493-q*8,y-18,5,p['pur2']) if i%3 else s.path(f'M493,{y-12} q{-q*14},2 {-q*12},20 q{q*10},-4 {q*12},-20Z',p['red'],.8))
  return s.svg()
PLATES=[[(62,474),(58,621),(101,642),(112,541),(82,478)],[(474,634),(418,591),(418,502),(440,470),(474,458)],[(256,1100),(330,1034),(404,1034),(404,1160),(256,1160)],[(464,908),(508,852),(508,1160),(464,1160)],[(244,892),(244,862),(264,846),(300,846),(318,862),(318,892)]]
DECK=[(72,926),(60,984),(60,1070),(30,1070),(30,1110),(64,1160),(228,1160),(228,1008),(190,950),(134,926)]
def plastics(k):
  s=A(k);p=s.p;s.rect(0,0,W,H,p['leaf'],0)
  def clip(pts,f,w=2.6): q=' '.join(f'{x},{Y(y)}' for x,y in pts);s.clip(f'<polygon points="{q}"/>');f();s.e();s.add(f'<polygon points="{q}" fill="none" stroke="{p["wood2"]}" stroke-width="{w*2.6}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["yel"]}" stroke-width="{w}" stroke-linejoin="round"/>')
  clip([(78,398),(134,274),(77,310)],lambda:(ground(s,40,Y(420),140,170),carrot(s,91,Y(322),.52,-4,'happy')),3.4);clip([(387,398),(331,274),(388,310)],lambda:(ground(s,300,Y(420),140,170),gnome(s,374,Y(322),.46,-1)),3.4)
  def a(): s.rect(40,Y(660),90,200,p['soil'],0);[s.path(f'M50,{Y(640)+i*24} q12,-8 24,0 t24,0 t24,0 l0,9 q-12,-8 -24,0 t-24,0 t-24,0Z',p['soil2'],0) for i in range(8)];tomato(s,82,Y(612),.48,'happy');cabbage(s,84,Y(574),.52);carrot(s,82,Y(530),.44,0,'oh');text(s,71,Y(562),'VEGETABLES',9.4,p['yel2'],-88,p['soil2'],.35)
  def b(): ground(s,410,Y(650),80,220);sunflower(s,447,Y(566),24,'happy',60);bee(s,454,Y(610),.36,-1);text(s,452,Y(484),'GATE',11,p['white'],0,p['leaf2'],.35)
  def c(): sky(s,250,Y(1168),160,140);sun(s,374,Y(1130),16);hills(s,250,Y(1090),160,60);tent(s,300,Y(1046),56,60,p['red']);tent(s,356,Y(1042),46,46,p['blue']);bunting(s,256,Y(1128),404,Y(1124),12,9)
  def d(): sky(s,460,Y(1168),54,330);cloud(s,488,Y(1090),.5);magpie(s,492,Y(1010),.3,-1);sunflower(s,486,Y(930),20,'happy',90)
  def e(): [s.rect(240+i*10,Y(896),10,56,p['red'] if i%2 else p['red2'],.7) for i in range(9)];s.rect(240,Y(896),84,6,p['white'],.8)
  def tree():
    s.rect(20,Y(1168),220,250,p['wood'],0)
    for i in range(20): s.line(f'M20,{Y(1160)+i*13} L240,{Y(1160)+i*13}',p['wood2'],1.3);[s.line(f'M{30+((i*47+j*70)%200)},{Y(1160)+i*13} l0,13',p['wood2'],1) for j in range(3)]
    for a,b,r in((34,1150,26),(62,1168,28),(216,1166,30),(236,1130,22),(36,1088,16)): s.ell(a,Y(b),r,r*.8,p['leaf'],1);s.ell(a+6,Y(b)+4,r*.6,r*.5,p['leaf2'],0)
    s.ell(140,Y(1056),42,34,s.cloth('check',p['red'],p['white'],8) if k!='c' else p['red2'],1.2);turnip(s,140,Y(1054),.42,0,'happy');text(s,140,Y(1006),'TREE HOUSE',12,p['white'],0,p['wood2'],.35);text(s,203,Y(1082),'NEST',8,p['white'],0,p['wood2'],.35);text(s,97,Y(1050),'PERCH',7,p['white'],-90,p['wood2'],.35)
    for l in DECKLAMPS: lampring(s,l)
  for pts,fn in zip(PLATES+[DECK],(a,b,c,d,e,tree)): clip(pts,fn)
  return s.svg()
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p;sky(s,0,0,w,380);sun(s,846,196,54)
  for x,y,z in((150,190,1.4),(690,214,1),(330,240,.9)): cloud(s,x,y,z)
  hills(s,0,250,w,200);tent(s,150,372,150,150,p['red']);tent(s,330,356,110,104,p['yel']);tent(s,700,360,130,124,p['blue']);tent(s,880,372,110,110,p['red']);treehouse(s,520,318,1.0);bunting(s,20,196,480,214,30,16);bunting(s,520,214,980,190,30,16)
  ground(s,0,400,w,170,60)
  s.path(f'M330,{h} C360,440 640,440 670,{h}Z',p['soil'],1.4);molebody(s,500,430,1.72)
  turnip(s,268,452,1.1,-8,'oh',True);turnip(s,748,470,.0001)
  gnome(s,62,470,1.2);snail(s,168,508,1);rabbit(s,384,496,.98,-1);goat(s,664,490,1.1,-1);scarecrow(s,790,430,1.16);gnome(s,944,476,1.2,-1,p['yel']);magpie(s,874,372,1.05,-1);bee(s,420,270,.9,1,-10);bee(s,602,262,.8,-1,10);worm(s,590,524,1);carrot(s,880,506,.8,8,'happy');tomato(s,118,520,.0001);daisy(s,220,530,12);daisy(s,716,534,12,p['pur2']);daisy(s,30,420,11,p['yel2'])
  for t,c,q in((7,p['wood2'],15),(7,p['yel'],8),(18,p['red'],3)): s.add(f'<rect x="{t}" y="{t}" width="{w-2*t}" height="{h-2*t}" rx="6" fill="none" stroke="{c}" stroke-width="{q}"/>')
  for x,y in((26,26),(w-26,26),(26,h-26),(w-26,h-26)): sunflower(s,x,y,26)
  sign(s,500,92,{'a':790,'b':760,'c':700}[k],100,p['paper'] if k!='c' else p['sky'],1.4);title(s,500,{'a':113,'b':117,'c':119}[k],{'a':62,'b':78,'c':78}[k]);turnip(s,500-{'a':356,'b':344,'c':322}[k],96,.6,-10);turnip(s,500+{'a':356,'b':344,'c':322}[k],96,.6,10);return s.svg()
def ramps(k):
  """Three strips, 100 x 700 each: slide, swing and plank. The entrance is at the bottom."""
  s=A(k,300,700);p=s.p
  for i,t in enumerate(('SLIDE','SWING','PLANK')):
    x=i*100;s.clip(f'<rect x="{x}" y="0" width="100" height="700"/>')
    if i==0: s.rect(x,0,100,700,p['yel'],0);[s.rect(x,j*40,100,20,p['yel2'],.6) for j in range(18)]
    elif i==1: s.rect(x,0,100,700,p['sky'] if k!='c' else p['blue'],0);[daisy(s,x+26+(j%2)*48,30+j*52,13,p['white'] if j%3 else p['pur2']) for j in range(14)]
    else: [s.rect(x,j*50,100,50,p['wood'] if j%2 else p['wood2'],1) for j in range(14)];[s.line(f'M{x+10},{j*50+18} q30,-6 70,2 M{x+20},{j*50+34} q30,6 60,-2',p['soil2'],1.2) for j in range(14)];[s.ell(x+q,j*50+25,2.4,2.4,p['grey'],.6) for j in range(14) for q in(14,86)]
    for u in(0,91): s.rect(x+u,0,9,700,(p['red'],p['leaf'],p['yel'])[i],1)
    for j in range(3): s.path(f'M{x+20},{692-j*30} l30,-24 l30,24 l0,-11 l-30,-24 l-30,24Z',p['white'],1)
    sign(s,x+50,540,38,136);text(s,x+61,540,t,31,p['red2'] if k!='c' else p['sky'],-90,font=p['font']);s.e()
  return s.svg()
def cap(k):
  s=A(k,200,200);p=s.p;s.ell(100,100,98,98,p['wood2'],0)
  for r,c in((95,p['yel']),(78,p['org']),(64,p['yel']),(50,p['org']),(40,p['paper'])): s.ell(100,100,r,r,c,1.6)
  bee(s,100,106,1.35);arctext(s,100,100,66,'BUSY BEEHIVE',21,p['soil2'],sp=2);arctext(s,100,100,82,'BUSY BEEHIVE',21,p['soil2'],True,sp=2);return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p;s.rect(0,0,w,h,p['soil'],0);[s.path(f'M{i*60-20},18 q15,-10 30,0 t30,0 l0,10 q-15,-9 -30,0 t-30,0Z M{i*60-40},62 q15,-10 30,0 t30,0 l0,10 q-15,-9 -30,0 t-30,0Z',p['soil2'],0) for i in range(18)];s.rect(0,0,w,9,p['leaf'],1)
  for x,L in((20,('HOW TO PLAY','Hit the worm bucket, dig up worms.','Then hit the mole and shoot a ramp!')),(636,('PRIZE DAY','Visits, mole, pests, fair and tools.','Do all five, then go to the swing.'))):
    sign(s,x+146,57,276,78,'#fdf4d8');text(s,x+146,46,L[0],23,'#a62c20',font=p['font'])
    for i,t in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{66+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="#2a1812">{t}</text>')
  sign(s,474,57,240,62,p['paper'] if k!='c' else p['sky']);title(s,474,{'a':65,'b':67,'c':67}[k],{'a':20,'b':26,'c':26}[k]);return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p;sky(s,0,0,w,60);hills(s,0,22,w/2,40);hills(s,w/2,22,w/2,40);ground(s,0,58,w,40,30)
  for i in range(int(w/26)+1): x=i*26;s.path(f'M{x},90 L{x},46 L{x+9},37 L{x+18},46 L{x+18},90Z',p['white'] if k!='c' else p['paper2'],1)
  s.rect(0,56,w,6,p['white'] if k!='c' else p['paper2'],1);s.rect(0,74,w,6,p['white'] if k!='c' else p['paper2'],1)
  for x,f in((60,lambda x:sunflower(s,x,30,20,'happy',40)),(170,lambda x:gnome(s,x,44,.62)),(290,lambda x:magpie(s,x,34,.7)),(400,lambda x:sunflower(s,x,34,17,None,40)),(520,lambda x:molebody(s,x,50,.62)),(640,lambda x:tent(s,x,48,54,40,p['red'])),(740,lambda x:rabbit(s,x,48,.56)),(860,lambda x:sunflower(s,x,30,20,'happy',40)),(970,lambda x:goat(s,x,40,.62)),(1090,lambda x:gnome(s,x,44,.62,-1,p['yel']))): f(x)
  s.rect(-2,86,w+4,5,p['leaf2'],0);return s.svg()
ALL=dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,300,700,1.6),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8))
if __name__=='__main__':
  out=sys.argv[1] if len(sys.argv)>1 else 'svg';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n,(f,w,h,z) in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(f(k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
