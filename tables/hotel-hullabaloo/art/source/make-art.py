"""Draws all artwork of Hotel Hullabaloo as SVG. See README.md in this folder."""
import base64, json, math, os, random, sys
H=1168;W=514;PI=math.pi
def f64(n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
FONT={n:f64(n) for n in('limelight','federo','chonburi','griffy')}
HERE=os.path.dirname(os.path.abspath(__file__))
LAMPS=[l for l in json.load(open(os.path.join(HERE,'../../table.json')))['lamps'] if not l.get('deck')]
DECKLAMPS=[l for l in json.load(open(os.path.join(HERE,'../../table.json')))['lamps'] if l.get('deck')]
# a = art deco, b = pastel paper, c = pen and ink
LOOK={
'a':dict(line='#d8b25a',sw=.8,bg='#14121b',bg2='#231d2e',wall='#1b2a2c',wall2='#223638',floor='#efe3c8',floor2='#17151d',gold='#d8b25a',gold2='#f8e8b0',gold3='#8f6c2a',rose='#c9566f',rose2='#7d2a42',jade='#2f927c',jade2='#15534a',cream='#f4e8cf',dark='#0d0c12',ghost='#eef6ef',ghost2='#a9cdbf',win='#ffd98a',skin='#b9cdb0',mum='#ddcfa8',eye='#14121b',moon='#f6ecc8',strip='#14121b',txt='#f8e8b0',font='limelight',label='federo',fz=1,lz=1),
'b':dict(line='#8a4350',sw=.55,bg='#f3c6c4',bg2='#e9a9ac',wall='#f6d3cf',wall2='#f0bfbe',floor='#fff4e2',floor2='#e79aa0',gold='#c4533f',gold2='#f7dc8f',gold3='#9c3a2c',rose='#d4566a',rose2='#a63a50',jade='#7fc0aa',jade2='#4c9582',cream='#fff6e6',dark='#7a3546',ghost='#ffffff',ghost2='#c9d9ec',win='#fbe39a',skin='#cfe0c0',mum='#f5e6c4',eye='#5a2c3a',moon='#fff0b8',strip='#fff6e6',txt='#a63a50',font='chonburi',label='chonburi',fz=.92,lz=.92),
'c':dict(line='#1a191d',sw=1.25,bg='#e6e1d3',bg2='#d3cdbc',wall='#e6e1d3',wall2='#dad4c4',floor='#f1ede1',floor2='#2a292e',gold='#efbd2c',gold2='#ffe08a',gold3='#1a191d',rose='#8c8a86',rose2='#4a494d',jade='#b9b5a8',jade2='#76736c',cream='#f7f4ea',dark='#1a191d',ghost='#fffdf6',ghost2='#c9c5b8',win='#ffd23f',skin='#e3dfd0',mum='#ddd8c8',eye='#1a191d',moon='#ffe08a',strip='#f7f4ea',txt='#1a191d',font='griffy',label='griffy',fz=1,lz=1.1)}
class A:
  def __init__(s,k,w=W,h=H): s.k=k;s.p=LOOK[k];s.o=[];s.d=[];s.w=w;s.h=h;s.n=0
  def st(s,m=1): p=s.p;return f'stroke="{p["line"]}" stroke-width="{p["sw"]*m:.2f}" stroke-linejoin="round" stroke-linecap="round"' if m else ''
  def add(s,x): s.o.append(x)
  def grad(s,stops,x1=0,y1=0,x2=0,y2=1,rad=False):
    s.n+=1;i=f'g{s.n}';t='radialGradient' if rad else 'linearGradient';c='' if rad else f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"'
    s.d.append(f'<{t} id="{i}" {c}>'+''.join(f'<stop offset="{o}" stop-color="{q}" stop-opacity="{a}"/>' for o,q,a in stops)+f'</{t}>');return f'url(#{i})'
  def poly(s,pts,fill,m=1,ex=''): s.add(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{fill}" {s.st(m)} {ex}/>')
  def path(s,d,fill,m=1,ex=''): s.add(f'<path d="{d}" fill="{fill}" {s.st(m)} {ex}/>')
  def line(s,d,c,w,ex=''): s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w:.2f}" stroke-linecap="round" stroke-linejoin="round" {ex}/>')
  def ell(s,x,y,a,b,fill,m=1,ex=''): s.add(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def rect(s,x,y,w,h,fill,m=1,ex=''): s.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def g(s,t,shadow=False): s.add(f'<g transform="{t}"{" filter=%surl(#ds)%s"%(chr(34),chr(34)) if shadow and s.k=="b" else ""}>')
  def e(s): s.add('</g>')
  def clip(s,shape): s.n+=1;s.d.append(f'<clipPath id="k{s.n}">{shape}</clipPath>');s.add(f'<g clip-path="url(#k{s.n})">')
  def shiny(s): return s.grad([(0,s.p['gold2'],1),(.5,s.p['gold'],1),(1,s.p['gold3'],1)]) if s.k=='a' else s.p['gold']
  def hatch(s,step=3.2,a=45,w=.6,o=.8):
    s.n+=1;i=f'h{s.n}';s.d.append(f'<pattern id="{i}" width="{step}" height="{step}" patternUnits="userSpaceOnUse" patternTransform="rotate({a})"><path d="M0,0 L0,{step}" stroke="{s.p["line"]}" stroke-width="{w}" opacity="{o}"/></pattern>');return f'url(#{i})'
  def svg(s):
    p=s.p;fnt=''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{d})}}" for n,d in FONT.items() if n in(p['font'],p['label']))
    s.d.append('<filter id="ds" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="1.4" dy="2.4" stdDeviation="1.3" flood-color="#6a2436" flood-opacity=".42"/></filter>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}"><defs><style>{fnt}</style>{"".join(s.d)}</defs>{"".join(s.o)}</svg>'
Y=lambda v:H-v
# Letters read from below or from the side.
def text(s,x,y,t,size,fill,rot=0,edge=None,ew=.2,anchor='middle',font=None,sp=0):
  e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else '';z=size*(s.p['lz'] if font is None else s.p['fz'])
  s.add(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{font or s.p["label"]}" font-size="{z:.1f}" letter-spacing="{sp}" fill="{fill}" {e} transform="rotate({rot:.1f} {x:.1f} {y:.1f})">{t}</text>')
def arctext(s,cx,cy,r,t,size,fill,below=False,sp=1.5):
  s.n+=1;i=f't{s.n}';s.d.append(f'<path id="{i}" d="M{cx-r},{cy} A{r},{r} 0 0 {0 if below else 1} {cx+r},{cy}"/>')
  s.add(f'<text font-family="{s.p["label"]}" font-size="{size*s.p["lz"]:.1f}" fill="{fill}" letter-spacing="{sp}" text-anchor="middle"><textPath href="#{i}" startOffset="50%">{t}</textPath></text>')

# ------------------------------------------------------------------ ornament
def fans(s,x,y,w,h,q,c,c2,o=1):
  """Wallpaper of overlapping fans."""
  s.n+=1;i=f'f{s.n}';p=s.p
  def fan(a,b):
    r=''.join(f'<circle cx="{a}" cy="{b}" r="{q*z:.1f}" fill="{c if j%2==0 else c2}" stroke="{p["line"]}" stroke-width="{.7 if s.k!="b" else .4}"/>' for j,z in enumerate((1,.76,.52,.28)));
    return r+''.join(f'<path d="M{a},{b} L{a+q*math.cos(t):.1f},{b-q*math.sin(t):.1f}" stroke="{p["line"]}" stroke-width=".5" opacity=".55"/>' for t in(PI*.2,PI*.35,PI*.5,PI*.65,PI*.8))
  s.d.append(f'<pattern id="{i}" width="{2*q}" height="{q}" patternUnits="userSpaceOnUse">{fan(q,q*.5)}{fan(0,q)}{fan(2*q,q)}{fan(q,q*1.5)}{fan(0,2*q)}{fan(2*q,2*q)}</pattern>')
  s.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="url(#{i})" opacity="{o}"/>')
def stripes(s,x,y,w,h,c,c2,step=22):
  s.rect(x,y,w,h,c,0);i=0
  while i*step<w:
    if i%2: s.rect(x+i*step,y,step,h,c2,0)
    if s.k=='c':
      for j in range(3): s.line(f'M{x+i*step+j*2.5+1:.1f},{y} l0,{h}',s.p['line'],.5,'opacity=".45"')
    else: s.line(f'M{x+i*step},{y} l0,{h}',s.p['line'],.5,'opacity=".6"')
    i+=1
def damask(s,x,y,w,h,step=44):
  p=s.p;r=0;yy=y+step*.3
  while yy<y+h+step:
    xx=x+(step/2 if r%2 else 0)
    while xx<x+w+step:
      s.g(f'translate({xx:.0f},{yy:.0f}) scale({step/60:.2f})');s.path('M0,-22 C10,-12 14,-4 0,8 C-14,-4 -10,-12 0,-22Z M0,8 C8,8 16,14 10,22 M0,8 C-8,8 -16,14 -10,22 M0,8 L0,24','none',1.1,'opacity=".5"');s.ell(0,-6,2.4,2.4,p['gold'],0,'opacity=".6"');s.e();xx+=step
    yy+=step*.8;r+=1
def floor(s,x0,x1,y0,y1,vx,n=9):
  """A chequered lobby floor that runs away from the player."""
  p=s.p;s.rect(x0,y0,x1-x0,y1-y0,p['floor'],0);rows=13;top=y0-(y1-y0)*.55;ys=[y0+(y1-y0)*((i/rows)**1.55) for i in range(rows+1)];wid=(x1-x0)*1.5/n
  for r in range(rows):
    a,b=ys[r],ys[r+1];fa,fb=(a-top)/(y1-top),(b-top)/(y1-top)
    for c in range(-n,n+1):
      if (c+r)%2: continue
      s.poly([(vx+c*wid*fa,a),(vx+(c+1)*wid*fa,a),(vx+(c+1)*wid*fb,b),(vx+c*wid*fb,b)],p['floor2'],0)
  if s.k=='a': s.rect(x0,y0,x1-x0,y1-y0,s.grad([(0,p['bg'],.75),(.4,p['bg'],.1),(1,p['bg'],0)]),0)
def corner(s,x,y,q,fx=1,fy=1):
  """A fan of lines for corners."""
  p=s.p;s.g(f'translate({x},{y}) scale({fx},{fy})')
  for i,r in enumerate((q,q*.8,q*.6,q*.4)): s.path(f'M0,0 L{r:.1f},0 A{r:.1f},{r:.1f} 0 0 1 0,{r:.1f}Z',(p['jade2'],p['bg'],p['rose2'],p['gold'])[i] if s.k!='c' else (p['cream'],p['bg2'],p['cream'],p['gold'])[i],1)
  for i in range(1,6): a=PI/2*i/6;s.line(f'M{q*.4*math.cos(a):.1f},{q*.4*math.sin(a):.1f} L{q*math.cos(a):.1f},{q*math.sin(a):.1f}',p['line'],.8)
  s.e()
def plaque(s,x,y,w,h,fill=None,m=1):
  """A sign with stepped corners."""
  p=s.p;a=w/2;b=h/2;c=min(5,h*.2);sh=lambda q:f'M{x-a+2*c-q},{y-b-q} L{x+a-2*c+q},{y-b-q} L{x+a-2*c+q},{y-b+c-q} L{x+a-c+q},{y-b+c-q} L{x+a-c+q},{y-b+2*c-q} L{x+a+q},{y-b+2*c-q} L{x+a+q},{y+b-2*c+q} L{x+a-c+q},{y+b-2*c+q} L{x+a-c+q},{y+b-c+q} L{x+a-2*c+q},{y+b-c+q} L{x+a-2*c+q},{y+b+q} L{x-a+2*c-q},{y+b+q} L{x-a+2*c-q},{y+b-c+q} L{x-a+c-q},{y+b-c+q} L{x-a+c-q},{y+b-2*c+q} L{x-a-q},{y+b-2*c+q} L{x-a-q},{y-b+2*c-q} L{x-a+c-q},{y-b+2*c-q} L{x-a+c-q},{y-b+c-q} L{x-a+2*c-q},{y-b+c-q}Z'
  s.path(sh(3.4),s.shiny(),m);s.path(sh(1.6),p['dark'] if s.k=='a' else p['cream'],0);s.path(sh(0),fill or p['strip'],m*.8)
def shade(s,x,y,a,b,rot=0,o=.55):
  if s.k!='c': s.add(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#fff" opacity="{o}" transform="rotate({rot} {x} {y})"/>')

# ------------------------------------------------------------------ guests and staff, all our own
def body(s,d,m,side=1):
  """A ghost's sheet, with soft shadow on one side."""
  p=s.p;f=p['ghost'] if s.k=='c' else s.grad([(0,p['ghost'],1),(.6,p['ghost'],.97),(1,p['ghost2'],.86)]);s.path(d,f,m)
  if s.k=='c': s.clip(f'<path d="{d}"/>');s.rect(10,-60,40,140,s.hatch(3,30,.55,.55),0);s.e()
def face(s,m,mood='happy',y=0):
  p=s.p
  for q in(-1,1): s.ell(q*8.4,y-6,4.4,6.6,p['eye'],0);s.ell(q*8.4-1.3,y-8.6,1.4,1.9,'#fff',0)
  if mood=='happy': s.path(f'M-7,{y+5} C-4,{y+14} 4,{y+14} 7,{y+5}Z',p['eye'],0);s.path(f'M-4,{y+10} C-2,{y+13} 2,{y+13} 4,{y+10}Z',p['rose'],0)
  elif mood=='oh': s.ell(0,y+8,3.4,5,p['eye'],0)
  elif mood=='sleep': s.rect(-14,y-13,28,14,p['ghost'],0);[s.line(f'M{q*8.4-4.6},{y-5} q4.6,4.4 9.2,0',p['eye'],1.7) for q in(-1,1)];s.ell(0,y+7,2.6,3,p['eye'],0)
  if s.k!='c':
    for q in(-1,1): s.ell(q*15,y+2,3.8,2.5,p['rose'],0,'opacity=".45"')
def ghost(s,x,y,z,kind='bell',flip=1,rot=0):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) rotate({rot}) scale({z*flip},{z})',True)
  tail='C32,34 34,46 28,54 C22,46 16,46 12,55 C6,46 0,47 -4,56 C-10,46 -16,46 -20,53 C-26,44 -30,46 -34,40 C-28,34 -27,20 -26,2'
  body(s,f'M-26,2 C-28,-28 -14,-42 0,-42 C14,-42 28,-28 27,2 {tail}Z',m)
  if kind=='bell':
    face(s,m);s.path('M-18,-34 L18,-34 L16,-50 L-16,-50Z',p['rose'],m);s.rect(-19,-37,38,5,p['gold'],m*.8);s.ell(0,-52,3,2.6,p['gold'],m*.6);s.line('M-14,-32 C-10,-22 10,-22 14,-32',p['gold'],1.4)
    s.path('M-24,18 L26,18 L27,26 L-25,26Z',p['rose'],m*.8)
    for i in range(3): s.ell(-8+i*8,31,2,2,p['gold'],m*.4)
    s.path('M24,8 C38,6 44,14 42,24 L34,24 C34,18 30,18 24,20Z',p['ghost'],m);suitcase(s,42,38,.6,0,m)
  elif kind=='lady':
    face(s,m);s.path('M-26,-22 C-10,-30 10,-30 26,-22 L26,-15 C10,-23 -10,-23 -26,-15Z',p['jade'],m);s.ell(15,-23,5.4,5.4,p['gold'],m);s.path('M16,-26 C10,-48 22,-64 34,-66 C36,-50 30,-36 18,-24Z',p['rose'],m);s.line('M18,-28 C22,-42 26,-52 32,-62',p['cream'],1.2)
    for i in range(11): t=PI*(.1+.8*i/10);s.ell(-20*math.cos(t),12+15*math.sin(t),2.2,2.2,p['cream'] if s.k!='b' else p['gold2'],m*.5)
    s.path('M-26,6 C-44,2 -52,-10 -50,-24 L-42,-24 C-42,-12 -36,-6 -24,-4Z',p['ghost'],m);s.path('M-46,-26 L-60,-50 A28,28 0 0 1 -28,-46Z',p['gold'],m);[s.line(f'M-46,-26 L{-60+i*8},{-50-(3 if 0<i<4 else 0)}',p['line'],.8*m) for i in range(5)]
  elif kind=='gent':
    face(s,m);s.rect(-15,-68,30,30,p['dark'],m);s.ell(0,-38,25,5.4,p['dark'],m);s.rect(-15,-46,30,5.4,p['rose'],m*.6);s.ell(8.4,-6,8,8.6,'none',m,f'style="stroke:{p["gold"]};stroke-width:1.8"');s.line('M16,-2 C22,10 18,20 20,30',p['gold'],1)
    s.path('M-9,20 L0,25 L9,20 L9,31 L0,26 L-9,31Z',p['dark'],m*.8);s.path('M24,4 C40,0 48,-8 50,-20 L42,-22 C40,-12 34,-8 24,-8Z',p['ghost'],m);s.line('M46,-26 L52,28',p['gold3'],2.6);s.ell(46,-28,3,3,p['gold'],m*.6)
  elif kind=='sleep':
    face(s,m,'sleep');s.path('M-24,-22 C-22,-50 6,-60 30,-46 C44,-40 48,-28 46,-18 C38,-30 26,-34 20,-24 C6,-32 -12,-30 -24,-22Z',p['jade'],m);s.ell(46,-14,5.6,5.6,p['cream'],m);s.path('M-27,-22 C-10,-32 12,-30 26,-22 L25,-15 C10,-23 -10,-24 -26,-14Z',p['cream'],m)
    for q in(-1,1): s.path(f'M{q*24},10 C{q*32},10 {q*40},4 {q*46},-2 L{q*46},7 C{q*40},14 {q*32},18 {q*24},20Z',p['ghost'],m)
    for i,(a,b,t) in enumerate(((42,-40,11),(54,-54,14))): text(s,a,b,'z',t,p['gold2'] if s.k=='a' else p['line'])
  else: face(s,m,'oh')
  s.e()
def suitcase(s,x,y,z,rot=0,m=None,c=None):
  p=s.p;m=m or 1/z**.6;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');s.path('M-8,-16 C-8,-25 8,-25 8,-16','none',m,f'style="stroke:{p["gold3"]};stroke-width:3.4"');s.rect(-24,-16,48,32,c or p['jade2'],m,'rx="4"')
  for a in(-15,11): s.rect(a,-16,4.4,32,p['gold'],m*.6)
  s.ell(0,2,5.6,5.6,p['rose'],m*.6);s.poly([(-9,-12),(-1,-14),(1,-7),(-7,-5)],p['cream'],m*.5);s.e()
def bat(s,x,y,z,flip=1):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M0,-4 C-8,-16 -24,-18 -40,-8 C-32,-6 -30,2 -30,8 C-24,2 -18,4 -14,12 C-10,6 -4,6 0,12 C4,6 10,6 14,12 C18,4 24,2 30,8 C30,2 32,-6 40,-8 C24,-18 8,-16 0,-4Z',p['dark'] if s.k!='b' else p['rose2'],m);s.poly([(-6,-6),(-5,-15),(0,-9),(5,-15),(6,-6)],p['dark'] if s.k!='b' else p['rose2'],m*.7);s.ell(-2.4,-4,1.4,1.4,p['gold2'],0);s.ell(2.4,-4,1.4,1.4,p['gold2'],0);s.e()
def count(s,x,y,z,flip=1,legs=True):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) scale({z*flip},{z})',True);dk=p['dark'] if s.k!='b' else '#5a3550'
  s.path('M-14,-20 C-40,0 -48,60 -44,104 L44,104 C48,60 40,0 14,-20Z',p['rose2'],m);s.path('M-16,-16 C-34,10 -36,60 -30,104 L-8,104 L-4,10 L4,10 L8,104 L30,104 C36,60 34,10 16,-16Z',dk,m)
  s.path('M-9,-14 L9,-14 L6,34 L0,40 L-6,34Z',p['cream'],m*.8);s.poly([(-10,-10),(0,-5),(10,-10),(10,1),(0,-4),(-10,1)],p['rose'],m*.8);s.ell(0,10,1.4,1.4,dk,0);s.ell(0,19,1.4,1.4,dk,0)
  for q in(-1,1): s.path(f'M{q*6},-16 L{q*34},-46 C{q*36},-28 {q*30},-12 {q*18},0Z',p['rose'],m);s.path(f'M{q*20},-46 C{q*32},-54 {q*30},-36 {q*20},-34Z',p['skin'],m)
  s.path('M-22,-42 C-22,-66 22,-66 22,-42 C22,-26 10,-12 0,-10 C-10,-12 -22,-26 -22,-42Z',p['skin'],m);s.path('M-23,-40 C-26,-72 26,-72 23,-40 C20,-50 12,-54 4,-54 L0,-44 L-4,-54 C-12,-54 -20,-50 -23,-40Z',dk,m*.8);s.line('M-14,-60 C-6,-64 2,-64 8,-61',p['ghost2'],1.4)
  for q in(-1,1): s.path(f'M{q*3},-38 C{q*6},-44 {q*14},-44 {q*16},-37 C{q*12},-33 {q*6},-33 {q*3},-38Z',p['cream'],m*.7);s.ell(q*9,-38,2.4,2.8,p['eye'],0);s.line(f'M{q*3},-43 L{q*17},-46',dk,2.4)
  s.line('M0,-36 L-2,-28 L2,-28',p['line'] if s.k!='a' else dk,1*m);s.path('M-9,-22 C-4,-19 4,-19 9,-22 C6,-15 -6,-15 -9,-22Z',p['rose2'],m*.6);[s.poly([(q*6-1.7,-20.6),(q*6+1.7,-20.6),(q*6,-15)],'#fff',m*.3) for q in(-1,1)]
  # tray with a silver dome
  s.path('M20,12 C40,14 52,4 58,-10 L68,-6 C62,18 46,30 24,30Z',dk,m);s.ell(64,-12,7,6,p['cream'],m);s.ell(66,-20,30,5,p['ghost2'],m);s.path('M42,-22 C42,-50 90,-50 90,-22Z',p['ghost'] if s.k!='b' else p['ghost2'],m);s.ell(66,-46,3.4,3.4,p['gold'],m*.7);shade(s,54,-34,4,8,20,.7);s.e()
def chef(s,x,y,z,flip=1):
  """One eye, two spoons."""
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) scale({z*flip},{z})',True);sk=p['jade']
  s.path('M-34,60 C-42,20 -26,2 0,2 C26,2 42,20 34,60Z',p['cream'],m);[s.ell(-7,18+i*12,2.2,2.2,p['gold'],m*.4) for i in range(3)];[s.ell(7,18+i*12,2.2,2.2,p['gold'],m*.4) for i in range(3)]
  s.ell(0,-16,25,24,sk,m);s.ell(0,-18,12,12,p['cream'],m);s.ell(1,-17,6,6.6,p['eye'],0);s.ell(-1.4,-20,2,2,'#fff',0);s.line('M-13,-32 C-6,-37 6,-37 13,-32',p['jade2'],3.4);s.path('M-12,-1 C-6,6 6,6 12,-1 C8,9 -8,9 -12,-1Z',p['eye'],0);[s.rect(a,-.5,3.6,4,'#fff',0) for a in(-6,3)]
  s.path('M-22,-32 C-40,-44 -28,-66 -12,-58 C-8,-72 14,-72 14,-58 C32,-66 40,-44 22,-32 L22,-26 C8,-32 -8,-32 -22,-26Z',p['cream'],m);[s.line(f'M{a},-34 L{a*1.1},-50',p['ghost2'],1.4) for a in(-10,0,10)]
  s.path('M30,26 C46,22 52,8 52,-8 L43,-9 C42,6 38,12 28,14Z',p['cream'],m);s.ell(48,-12,6,6,sk,m);s.line('M49,-4 L44,-52',p['gold3'],3.6);s.ell(43,-60,8,11,p['gold'],m);s.e()
def mummy(s,x,y,z,flip=1):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) scale({z*flip},{z})',True);d='M-20,64 L-22,18 C-24,0 -20,-6 -14,-10 C-24,-34 -14,-54 2,-54 C20,-54 28,-34 16,-10 C22,-6 26,2 24,18 L22,64 L6,64 L2,36 L-4,64Z'
  s.path(d,p['mum'],m);s.clip(f'<path d="{d}"/>')
  for i in range(14): yy=-52+i*9;s.line(f'M-30,{yy} L32,{yy+(-1)**i*7}',p['line'] if s.k!='a' else p['gold3'],.9*m)
  s.e();s.path('M-18,-32 L24,-36 L24,-22 L-18,-20Z',p['eye'],0)
  for a in(-5,11): s.ell(a,-28,4.4,4.6,p['gold2'],0);s.ell(a+1,-28,1.8,2.2,p['eye'],0)
  s.path('M20,6 C36,10 40,22 38,34 L29,34 C30,24 26,20 18,20Z',p['mum'],m);suitcase(s,38,50,.8,0,m,p['rose']);s.line('M-20,20 C-34,24 -32,40 -40,46',p['mum'],4);s.e()
def moon(s,x,y,r):
  p=s.p
  if s.k=='a':
    for i in range(5): s.ell(x,y,r*(1.5-i*.1),r*(1.5-i*.1),'none',1,f'opacity="{.25+i*.13:.2f}"')
  s.ell(x,y,r,r,s.grad([(0,'#fffbe6',1),(1,p['moon'],1)]) if s.k!='c' else p['moon'],1)
  for a,b,c in((-.3,-.3,.2),(.32,.05,.26),(-.1,.45,.15)): s.ell(x+a*r,y+b*r,c*r,c*r,p['gold'],0,'opacity=".28"')
def chandelier(s,x,y,z):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) scale({z})');s.line('M0,-60 L0,-22',p['gold'],2);g=s.shiny()
  for w,yy in((44,0),(30,-12),(16,-22)): s.path(f'M{-w},{yy} L{w},{yy} L{w-8},{yy+8} L{-w+8},{yy+8}Z',g,m)
  for i in range(9): a=-40+i*10;L=22-abs(a)*.32;s.path(f'M{a-2.6},9 L{a+2.6},9 L{a},{9+L}Z',p['cream'],m*.5)
  for i in range(5): a=-36+i*18;s.path(f'M{a-3},-1 C{a-5},-8 {a},-10 {a},-16 C{a},-10 {a+5},-8 {a+3},-1Z',p['win'],m*.4)
  s.e()
def hotel(s,x,y,w,h,seed=3,sign=True):
  """The hotel itself: a stepped front with a guest in every other window."""
  p=s.p;r=random.Random(seed);c,c2=(('#2a2438','#3a3049') if s.k=='a' else ('#fbe3dc','#f3c3bf') if s.k=='b' else (p['cream'],p['bg2']))
  steps=((1,0,.46),(.74,.46,.72),(.48,.72,.9),(.24,.9,1))
  for i,(ww,a,b) in enumerate(steps):
    W2=w*ww;x0=x-W2/2;yt=y-h*b;hh=h*(b-a);s.rect(x0,yt,W2,hh+1,c,1.2);s.rect(x0-3,yt-4,W2+6,6,s.shiny(),1)
    if s.k=='c': s.rect(x0+W2*.72,yt,W2*.28,hh,s.hatch(3,45,.6,.5),0)
    n=max(2,int(W2/26))
    for j in range(n+1): s.line(f'M{x0+j*W2/n:.1f},{yt+2} L{x0+j*W2/n:.1f},{yt+hh}',p['line'],.7,'opacity=".6"')
    rows=max(1,int(hh/27))
    for q in range(rows):
      for j in range(n):
        cx=x0+(j+.5)*W2/n;cy=yt+hh*(q+.55)/rows;t=r.random();lit=t<.62;a2,b2=min(6.4,W2/n*.3),9
        s.path(f'M{cx-a2:.1f},{cy+b2:.1f} L{cx-a2:.1f},{cy-b2*.4:.1f} L{cx-a2*.5:.1f},{cy-b2:.1f} L{cx+a2*.5:.1f},{cy-b2:.1f} L{cx+a2:.1f},{cy-b2*.4:.1f} L{cx+a2:.1f},{cy+b2:.1f}Z',p['win'] if lit else (p['bg'] if s.k!='c' else p['dark']),.8)
        if t<.22: s.path(f'M{cx-4:.1f},{cy+b2:.1f} C{cx-5:.1f},{cy-5:.1f} {cx+5:.1f},{cy-5:.1f} {cx+4:.1f},{cy+b2:.1f}Z',p['ghost'],.4);s.ell(cx-1.5,cy+1,.8,1.1,p['eye'],0);s.ell(cx+1.5,cy+1,.8,1.1,p['eye'],0)
        elif t<.3: s.line(f'M{cx},{cy-b2} l0,{2*b2} M{cx-a2},{cy} l{2*a2},0',p['line'],.7)
  t=y-h;s.path(f'M{x-w*.1},{t-4} L{x},{t-h*.12} L{x+w*.1},{t-4}Z',p['jade'],1.2);s.line(f'M{x},{t-h*.12} L{x},{t-h*.2}',p['line'] if s.k!='a' else p['gold'],1.6);s.path(f'M{x},{t-h*.2} l{w*.09},{h*.022} l{-w*.09},{h*.022}Z',p['rose'],.8)
  if sign:
    s.path(f'M{x-w*.17},{y} L{x-w*.17},{y-h*.17} A{w*.17},{w*.17} 0 0 1 {x+w*.17},{y-h*.17} L{x+w*.17},{y}Z',p['rose2'],1.2);s.path(f'M{x-w*.12},{y} L{x-w*.12},{y-h*.16} A{w*.12},{w*.12} 0 0 1 {x+w*.12},{y-h*.16} L{x+w*.12},{y}Z',p['win'],1);s.line(f'M{x},{y} L{x},{y-h*.16-w*.12}',p['line'],1)
def keyshape(s,x,y,z,rot=0,c=None):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');g=c or s.shiny();s.path('M-3,8 L3,8 L3,40 L12,40 L12,33 L8,33 L8,30 L3,30Z',g,m);s.ell(0,0,10,10,g,m);s.ell(0,0,4,4,p['strip'],m*.7);s.e()
def palm(s,x,y,z,flip=1):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) scale({z*flip},{z})')
  for i,a in enumerate((-70,-42,-16,12,40,68)): s.g(f'rotate({a})');s.path('M0,0 C-9,-22 -8,-44 0,-58 C8,-44 9,-22 0,0Z',p['jade'] if i%2 else p['jade2'],m);s.line('M0,-4 L0,-50',p['line'],.8*m);s.e()
  s.path('M-15,-2 L15,-2 L11,24 L-11,24Z',p['rose'],m);s.rect(-17,-6,34,6,s.shiny(),m);s.e()
def title(s,x,y,size,two=True):
  p=s.p;L=['HOTEL','HULLABALOO'] if two else ['HOTEL HULLABALOO']
  for i,t in enumerate(L):
    if s.k=='c': t=t.title()
    z=size*p['fz']*(1.0 if i or not two else .8);yy=y+(i*size*.98 if two else 0);b=f'x="{x}" y="{yy:.1f}" text-anchor="middle" font-family="{p["font"]}" font-size="{z:.1f}" letter-spacing="{z*.03:.1f}"'
    if s.k=='a': s.add(f'<text {b} fill="{p["dark"]}" stroke="{p["dark"]}" stroke-width="{z*.17:.1f}" stroke-linejoin="round">{t}</text><text {b} fill="{s.grad([(0,"#fff8d8",1),(.45,"#e8c670",1),(.55,"#b98a38",1),(1,"#f4dc98",1)])}" stroke="{p["gold2"]}" stroke-width="{z*.012:.2f}">{t}</text>')
    elif s.k=='b': s.add(f'<text {b} dx="{z*.03:.1f}" dy="{z*.045:.1f}" fill="{p["rose2"]}" stroke="{p["rose2"]}" stroke-width="{z*.12:.1f}" stroke-linejoin="round" opacity=".55">{t}</text><text {b} fill="{p["cream"]}" stroke="{p["cream"]}" stroke-width="{z*.13:.1f}" stroke-linejoin="round">{t}</text><text {b} fill="{p["rose"] if i==0 else p["jade2"]}">{t}</text>')
    else: s.add(f'<text {b} fill="{p["dark"]}" stroke="{p["cream"]}" stroke-width="{z*.16:.1f}" stroke-linejoin="round" paint-order="stroke">{t}</text>')

# ------------------------------------------------------------------ the table
TRACKS=[('LIFT',[(110,626),(122,584),(135,540)],(141,572),-73),('CORRIDOR',[(138,792),(156,752),(168,724)],None,0),('COUNT',[(189,784),(189,690)],None,0),('BALCONY',[(230,836),(230,748)],(230,755),0),('LOBBY',[(279,832),(279,786)],None,0),('STAIRS',[(331,836),(328,786)],None,0),('CORRIDOR',[(393,806),(380,772),(374,752)],None,0),('DESK',[(386,556),(364,522),(338,482)],None,0),('CLOCK',[(438,596),(424,540),(412,496)],None,0)]
def playfield(k):
  s=A(k);p=s.p
  # upper half: the night outside and the hotel's front
  if k=='a': s.rect(0,0,W,H,p['bg'],0);fans(s,0,0,W,Y(700),26,p['bg'],p['bg2'],.9)
  elif k=='b': stripes(s,0,0,W,Y(690),p['wall'],p['wall2'],20);damask(s,0,0,W,Y(690),52)
  else:
    s.rect(0,0,W,H,p['bg'],0);r=random.Random(4)
    for _ in range(420): x,y,l=r.uniform(0,474),r.uniform(0,Y(700)),r.uniform(14,60);s.line(f'M{x:.0f},{y:.0f} l{l:.0f},{r.uniform(-1.5,1.5):.1f}',p['line'],.55,f'opacity="{r.uniform(.15,.55):.2f}"')
  moon(s,404,Y(1050),46);hotel(s,268,Y(760),300,360)
  for x,y,z in((330,1120,.6),(440,970,.5),(60,960,.5),(372,960,.4)): bat(s,x,Y(y),z)
  palm(s,96,Y(836),.9);palm(s,440,Y(836),.9,-1)
  # lower half: the lobby
  floor(s,-4,478,Y(770),H,236)
  # carpet from the stairs to the player
  c=[(204,Y(770)),(268,Y(770)),(330,H),(142,H)];s.poly(c,p['rose2'],1);s.poly([(211,Y(770)),(261,Y(770)),(314,H),(158,H)],p['rose'],1);
  for i in range(16):
    f=(i/16)**1.35;yy=Y(752)+f*730;q=5+f*9;s.poly([(236,yy-q),(236+q*.8,yy),(236,yy+q),(236-q*.8,yy)],p['gold'],.6,'opacity=".55"')
  # strips to the shots
  for name,pts,_,_ in TRACKS:
    d='M'+' L'.join(f'{x},{Y(y)}' for x,y in pts)
    for col,w in((p['dark'] if k!='b' else p['rose2'],29),(s.p['gold'],27),(p['strip'],24),(p['gold'],20.4),(p['strip'],19)): s.add(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="square"/>')
  # dial over the lift: which way the stairs lead
  s.path(f'M273,{Y(674)} L273,{Y(758)} L291,{Y(778)} L349,{Y(778)} L367,{Y(758)} L367,{Y(674)}Z',s.shiny(),1);s.path(f'M276,{Y(677)} L276,{Y(757)} L292,{Y(775)} L348,{Y(775)} L364,{Y(757)} L364,{Y(677)}Z',p['strip'],1);text(s,320,Y(682)-.6,'THE STAIRS LEAD TO',5.6,p['txt'],sp=.4);[s.line(f'M320,{Y(738)} L{a},{Y(b)}',p['gold'],1.4) for a,b in((296,738),(344,738),(320,752),(320,724),(296,703),(344,703))]
  # goals on a clock face; the nights in an arch below it
  cx,cy=232,Y(566);g=s.shiny();s.ell(cx,cy,74,74,p['dark'] if k!='b' else p['rose2'],0);s.ell(cx,cy,72,72,g,1);s.ell(cx,cy,66,66,p['strip'],1);s.ell(cx,cy,61,61,'none',1)
  for i in range(60):
    a=2*PI*i/60;q=57 if i%5 else 52;s.line(f'M{cx+61*math.cos(a):.1f},{cy+61*math.sin(a):.1f} L{cx+q*math.cos(a):.1f},{cy+q*math.sin(a):.1f}',p['gold'] if k!='c' else p['line'],1.4 if i%5==0 else .7)
  for i in range(12): a=2*PI*i/12;s.line(f'M{cx+26*math.cos(a):.1f},{cy+10+26*math.sin(a):.1f} L{cx+34*math.cos(a):.1f},{cy+10+34*math.sin(a):.1f}',p['gold'],.8,'opacity=".7"')
  arch=lambda r1,r2:f'M{232-r1},{Y(392)} L{232-r1},{Y(414)} A{r1},{r2} 0 0 1 {232+r1},{Y(414)} L{232+r1},{Y(392)}Z'
  s.path(arch(128,92),p['dark'] if k!='b' else p['rose2'],0);s.path(arch(126,90),g,1);s.path(arch(122,86),p['jade2'] if k!='c' else p['bg2'],1);s.path(arch(84,50),g,1);s.path(arch(81,47),p['bg'] if k!='b' else p['jade'],1)
  for i in range(1,6): a=PI*i/6;s.line(f'M{232+86*math.cos(a):.1f},{Y(414)-51*math.sin(a):.1f} L{232+120*math.cos(a):.1f},{Y(414)-84*math.sin(a):.1f}',p['gold'],1)
  s.n+=1;s.d.append(f'<path id="nt" d="M{232-70},{Y(410)} A70,38 0 0 1 {232+70},{Y(410)}"/>');s.add(f'<text font-family="{p["label"]}" font-size="{11.5*p["lz"]:.1f}" fill="{p["gold2"] if k!="c" else p["txt"]}" letter-spacing="1.6" text-anchor="middle"><textPath href="#nt" startOffset="50%">SIX NIGHTS TO STAY</textPath></text>')
  ghost(s,202,Y(352),.92,'lady',1,-6);ghost(s,268,Y(350),.92,'gent',1,6)
  # guests in the lobby
  mummy(s,120,Y(478),.62);ghost(s,352,Y(440),.62,'bell',-1);suitcase(s,140,Y(420),.62,-6);suitcase(s,156,Y(408),.44,4,None,p['rose2']);chef(s,436,Y(425),.42,-1)
  plaque(s,232,Y(273),180,32);title(s,232,Y(267.5),{'a':15.6,'b':15.2,'c':19.5}[k],False)
  # either side of the flippers: the ballroom and the kitchen
  for q in(0,1):
    X=(lambda x:x) if not q else (lambda x:465-x);o=0 if not q else 474;pt=[(o,Y(272)),(X(38),Y(272)),(X(140),Y(212)),(X(188),Y(100)),(X(188),Y(40)),(o,Y(40))];ps=' '.join(f'{a},{b}' for a,b in pt)
    s.clip(f'<polygon points="{ps}"/>');x0=min(a for a,_ in pt)
    if k=='a': fans(s,x0,Y(280),204,250,18,p['jade2'] if not q else p['rose2'],p['bg'],.8)
    else: stripes(s,x0,Y(280),204,250,(p['jade'] if not q else p['bg2']) if k=='b' else p['cream'],(p['wall'] if k=='b' else p['bg2']),16)
    if not q: ghost(s,36,Y(206),.7,'sleep',1);ghost(s,92,Y(168),.72,'lady',-1,4);ghost(s,146,Y(120),.6,'gent')
    else: count(s,X(52),Y(218),.62,-1);chef(s,X(120),Y(150),.68,-1)
    s.e();s.add(f'<polygon points="{ps}" fill="none" stroke="{p["dark"] if k!="b" else p["rose2"]}" stroke-width="5"/><polygon points="{ps}" fill="none" stroke="{p["gold"]}" stroke-width="2.6"/>');plaque(s,X(70),Y(76),110,24);text(s,X(70),Y(72),('STAY SIX NIGHTS','MIND THE COUNT')[q],{'a':10.5,'b':9.4,'c':10}[k],p['txt'],sp=.5)
  # shoot again: the bell on the desk
  bx,by=232,Y(140);s.ell(bx,by,45,45,p['dark'] if k!='b' else p['rose2'],0);s.ell(bx,by,43,43,g,1);s.ell(bx,by,39,39,p['rose2'] if k!='c' else p['strip'],1);s.ell(bx,by,18,18,g,1);tc=p['gold2'] if k!='c' else p['txt'];arctext(s,bx,by,24,'SHOOT',12.5,tc);arctext(s,bx,by,33,'AGAIN',12.5,tc,True)
  # door hangers in the side lanes
  for i,(a,b,t) in enumerate(((7,35,'R'),(41,74,'O'),(391,424,'O'),(430,471,'M'))):
    c=(p['rose2'],p['jade2'],p['jade2'],p['rose2'])[i] if k!='c' else p['cream'];m=(a+b)/2;s.g('translate(0,0)',True);s.rect(a,Y(410),b-a,126,c,1.2,'rx="9"');s.rect(a+3,Y(407),b-a-6,120,'none',1,f'rx="7" style="stroke:{p["gold"]};stroke-width:1.3"');s.e();text(s,m,Y(318),t,27,p['gold2'] if k!='c' else p['txt'],font=p['font']);text(s,m,Y(296),('DO NOT','WELCOME','WELCOME','DISTURB')[i],4.6 if i else 5.4,p['cream'] if k!='c' else p['txt'],sp=.2)
  # labels
  tx=p['txt'];sm={'a':1,'b':.8,'c':1}[k]
  for x,y,t,z,ro in((134,551,'LIFT',9.4,-73),(165,732,'LOOP',7.5,-68),(189,777,'COUNT',5.6,0),(230,772,'BALCONY',0,0),(230,753,'ROOF',7.6,0),(279,822,'LOBBY',6,0),(330,822,'STAIRS',5.8,0),(389,792,'LOOP',6.6,64),(376,542,'DESK',7.5,57),(417,512,'CLOCK',7,76)):
    if z: text(s,x,Y(y)+z*.35,t,z*sm,tx,ro,sp=.3)
  for x,y,t,ro in((82,512,'KEYS',-74),(172,684,'BELLS',84)): text(s,x+(28 if t=='KEYS' else 0),Y(y),t,10*sm,p['gold2'] if k=='a' else p['txt'],ro,p['dark'] if k=='a' else p['cream'],.3)
  # a metal frame round every lamp
  for l in LAMPS:
    x,yv=l['pos'];z=l['size'];y=Y(yv);dk='#08070b' if k!='c' else '#1a191d'
    if z<3: continue
    if l.get('shape')in(None,'round'):
      n=8;R=lambda q,o=PI/8:[(x+q*math.cos(o+2*PI*i/n),y+q*math.sin(o+2*PI*i/n)) for i in range(n)]
      s.poly(R(z+6),p['dark'] if k!='b' else p['rose2'],0);s.poly(R(z+5),g,.8);s.ell(x,y,z+2.2,z+2.2,p['strip'],0);s.ell(x,y,z+1.1,z+1.1,dk,0)
    elif l['shape']=='bar': h=min(9,z*.62);s.rect(x-z-3.4,y-h-2.8,2*z+6.8,2*h+5.6,p['gold'],.8);s.rect(x-z-1.3,y-h-1.1,2*z+2.6,2*h+2.2,dk,0)
    else: s.add(f'<g transform="rotate({l.get("angle",0)} {x} {y})">'+''.join(f'<polygon points="{x},{y-z*1.35} {x+z*.95},{y+z*.8} {x-z*.95},{y+z*.8}" fill="{c}" stroke="{c}" stroke-width="{w}" stroke-linejoin="miter"/>' for c,w in((p['dark'] if k!='b' else p['rose2'],8),(p['gold'],6),(p['strip'],3.4),(dk,2)))+'</g>')
  # launch lane: the lift shaft with its floors
  s.rect(474,0,40,H,p['dark'] if k=='a' else p['jade'] if k=='b' else p['bg2'],0)
  if k=='c': s.rect(474,0,40,H,s.hatch(3.2,90,.6,.5),0)
  for u in(480,506): s.line(f'M{u},0 L{u},{H}',p['gold'],2)
  s.line(f'M493,0 L493,{H}',p['gold3'],1.2)
  for i in range(13):
    yy=Y(150+i*78);s.path(f'M474,{yy} L514,{yy} L514,{yy+4} L474,{yy+4}Z',p['gold'],.8);s.ell(493,yy-22,9.6,9.6,p['strip'],1.2);text(s,493,yy-18.2,str(i+1) if i<12 else '13',11 if i<9 else 9.4,p['txt'])
  return s.svg()
PLATES=[[(4,470),(44,470),(66,560),(80,626),(60,700),(50,800),(40,930),(4,930)],[(122,898),(166,812),(170,867),(204,867),(204,940),(160,985),(92,958)],[(422,696),(472,670),(472,912),(451,846),(424,760)],[(366,587),(398,607),(416,640),(416,612),(412,558),(385,532)],[(510,1000),(456,1106),(370,1164),(510,1164)]]
DECK=[(8,1006),(8,1160),(206,1160),(206,1040),(140,984),(140,966),(84,966),(84,984),(30,1000)]
def plastics(k):
  s=A(k);p=s.p;s.rect(0,0,W,H,p['bg'],0)
  def clip(pts,f,w=2.6):
    q=' '.join(f'{x},{Y(y)}' for x,y in pts);s.clip(f'<polygon points="{q}"/>');f();s.e();s.add(f'<polygon points="{q}" fill="none" stroke="{p["dark"] if k!="b" else p["rose2"]}" stroke-width="{w*2.6}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["gold"]}" stroke-width="{w*1.5}" stroke-linejoin="round"/>')
  def wall(x0,y0,x1,y1,c,c2):
    if k=='a': fans(s,x0,Y(y1),x1-x0,y1-y0,15,c,c2,.9)
    else: stripes(s,x0,Y(y1),x1-x0,y1-y0,c if k=='b' else p['cream'],p['wall'] if k=='b' else p['bg2'],12)
  clip([(78,398),(134,274),(77,310)],lambda:(wall(40,250,170,420,p['jade2'],p['bg']),ghost(s,94,Y(322),.62,'sleep')),3.4);clip([(387,398),(331,274),(388,310)],lambda:(wall(300,250,430,420,p['rose2'],p['bg']),ghost(s,371,Y(322),.62,'bell',-1)),3.4)
  def a():
    wall(0,460,100,940,p['jade2'],p['bg'])
    for i in range(3):
      for j in range(3): xx,yy=16+j*17,Y(640)+i*44;s.rect(xx-7,yy-9,14,36,p['strip'],.8);keyshape(s,xx,yy,.52)
    ghost(s,26,Y(740),.5,'gent');ghost(s,22,Y(850),.42,'bell');text(s,32,Y(668),'KEYS',11,p['txt'],0,p['strip'],.4)
  def b(): wall(80,790,220,1000,p['rose2'],p['bg']);chandelier(s,150,Y(930),.6)
  def c(): wall(410,650,490,930,p['jade2'],p['bg']);s.ell(450,Y(722),17,17,s.shiny(),1);s.ell(450,Y(722),14,14,p['cream'],1);s.line(f'M450,{Y(722)} l0,-10 M450,{Y(722)} l7,3',p['dark'],1.8);bat(s,452,Y(772),.4);ghost(s,460,Y(830),.36,'x')
  def d(): s.rect(360,Y(650),70,140,p['jade2'] if k!='c' else p['cream'],0);text(s,400,Y(580),'DESK',9.5,p['gold2'] if k!='c' else p['txt'],54)
  def e(): wall(360,990,514,1168,p['rose2'],p['bg']);moon(s,482,Y(1124),20);bat(s,440,Y(1146),.5)
  def roof():
    s.rect(0,Y(1168),220,210,p['jade2'] if k=='a' else p['jade'] if k=='b' else p['cream'],0)
    for i in range(-3,14): s.line(f'M{i*20},{Y(1168)} L{i*20+60},{Y(960)}',p['gold'],.7,'opacity=".4"');s.line(f'M{i*20+60},{Y(1168)} L{i*20},{Y(960)}',p['gold'],.7,'opacity=".4"')
    s.ell(108,Y(1070),58,42,'none',1.4,f'style="stroke:{p["cream"] if k!="c" else p["line"]};stroke-width:2"');s.line(f'M10,{Y(1070)} L206,{Y(1070)}',p['cream'] if k!='c' else p['line'],2)
    s.path(f'M84,{Y(1158)} L84,{Y(1120)} A28,28 0 0 0 140,{Y(1120)} L140,{Y(1158)}Z',p['rose2'],1.4);text(s,112,Y(1106),'GOAL',9,p['gold2'] if k!='c' else p['txt']);text(s,40,Y(1132),'BATS',7.6,p['cream'] if k!='c' else p['txt'],-38);text(s,176,Y(1078),'VANE',7.6,p['cream'] if k!='c' else p['txt'])
    bat(s,46,Y(1104),.42);bat(s,170,Y(1050),.36);ghost(s,112,Y(1034),.34,'gent')
    for l in DECKLAMPS:
      x,yv=l['pos'];z=l['size'];yy=Y(yv)
      if l['shape']=='arrow': s.poly([(x,yy-z*1.35-4),(x+z*.95+4,yy+z*.8+2.6),(x-z*.95-4,yy+z*.8+2.6)],p['gold'],.8);s.poly([(x,yy-z*1.35),(x+z*.95,yy+z*.8),(x-z*.95,yy+z*.8)],'#08070b',0)
      else: s.ell(x,yy,z+4,z+4,p['gold'],.8);s.ell(x,yy,z+1,z+1,'#08070b',0)
  for pts,fn in zip(PLATES+[DECK],(a,b,c,d,e,roof)): clip(pts,fn)
  return s.svg()
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p
  if k=='a': fans(s,0,0,w,h,46,p['bg'],p['bg2'],.95)
  elif k=='b': stripes(s,0,0,w,h,p['wall'],p['wall2'],40);damask(s,0,0,w,h,96)
  else:
    s.rect(0,0,w,h,p['bg'],0);r=random.Random(9)
    for _ in range(700): x,y,l=r.uniform(0,w),r.uniform(0,h*.8),r.uniform(30,120);s.line(f'M{x:.0f},{y:.0f} l{l:.0f},{r.uniform(-2,2):.1f}',p['line'],.8,f'opacity="{r.uniform(.12,.5):.2f}"')
  moon(s,846,220,58);hotel(s,500,430,430,300,11)
  for x,y,z in((240,150,1.1),(700,180,.8),(920,300,.8),(130,260,.8)): bat(s,x,y,z)
  # the street in front, and everybody who lives here
  s.path(f'M0,430 L{w},430 L{w},{h} L0,{h}Z',p['bg2'] if k!='b' else p['rose2'],1)
  for i in range(24): a=i*44-20;s.poly([(a,430),(a+22,430),(a*1.3-150+28,h),(a*1.3-150,h)],p['floor'] if k!='c' else p['cream'],0,'opacity=".9"')
  s.poly([(462,430),(538,430),(610,h),(390,h)],p['rose'],1.2);s.line(f'M470,430 L404,{h} M530,430 L596,{h}',p['gold'],3)
  palm(s,330,420,1.2);palm(s,670,420,1.2,-1)
  count(s,190,366,1.62);chef(s,836,430,1.5,-1);mummy(s,706,438,1.12,-1);ghost(s,408,446,1.35,'lady',1,-5);ghost(s,588,446,1.3,'gent',1,5);ghost(s,318,470,1.02,'bell',-1);ghost(s,946,470,1.12,'sleep',-1);ghost(s,60,470,1.12,'sleep');suitcase(s,498,520,1.2,-4);suitcase(s,512,486,.8,5,None,p['rose2'])
  # frame
  for t,c,q in((8,p['dark'] if k!='b' else p['rose2'],14),(8,p['gold'],9),(18,p['gold'],2),(24,p['gold'],1)): s.add(f'<rect x="{t}" y="{t}" width="{w-2*t}" height="{h-2*t}" fill="none" stroke="{c}" stroke-width="{q}"/>')
  for x,y,a,b in((10,10,1,1),(w-10,10,-1,1),(10,h-10,1,-1),(w-10,h-10,-1,-1)): corner(s,x,y,70,a,b)
  plaque(s,500,84,{'a':800,'b':800,'c':690}[k],96,None,1.4);title(s,500,{'a':112,'b':110,'c':114}[k],{'a':72,'b':68,'c':86}[k],False)
  return s.svg()
def ramps(k):
  """Three strips, 100 x 700 each: lift, balcony and stairs. The entrance is at the bottom."""
  s=A(k,300,700);p=s.p
  for i,(c,t) in enumerate(((p['jade2'] if k!='c' else p['cream'],'LIFT'),(p['bg'] if k!='b' else p['jade'],'ROOF'),(p['rose2'],'STAIRS'))):
    x=i*100;s.clip(f'<rect x="{x}" y="0" width="100" height="700"/>');s.rect(x,0,100,700,c,0)
    if i==0:
      for j in range(14): yy=j*52+8;s.rect(x+16,yy,68,44,p['gold'],1);s.rect(x+19,yy+3,30,38,p['strip'],1);s.rect(x+51,yy+3,30,38,p['strip'],1);[s.line(f'M{x+34},{yy+q} l-10,8 M{x+66},{yy+q} l10,8',p['gold'],1.6) for q in(8,18,28)]
    elif i==1:
      if k=='a': fans(s,x,0,100,700,22,p['bg'],p['jade2'],.9)
      else: damask(s,x,0,100,700,50)
      for j in range(5): bat(s,x+30+(j%2)*40,60+j*88,.7)
    else:
      for j in range(36): s.rect(x,j*20,100,10,p['rose'] if k!='c' else p['bg2'],.7);s.rect(x,j*20+10,100,10,p['rose2'] if k!='c' else p['cream'],.7)
      s.rect(x+22,0,56,700,p['jade2'] if k!='c' else p['rose2'],1);[s.poly([(x+50,j*44),(x+62,j*44+20),(x+50,j*44+40),(x+38,j*44+20)],p['gold'],1) for j in range(11)]
    for u in(0,92): s.rect(x+u,0,8,700,s.shiny(),1)
    for j in range(3): s.path(f'M{x+20},{690-j*30} l30,-24 l30,24 l0,-10 l-30,-24 l-30,24Z',p['gold2'],1)
    plaque(s,x+50,548,44,118 if i!=2 else 134);text(s,x+61,548,t,30,p['txt'],-90,font=p['font']);s.e()
  return s.svg()
def cap(k):
  s=A(k,200,200);p=s.p;s.ell(100,100,99,99,p['dark'] if k!='b' else p['rose2'],0);s.ell(100,100,95,95,s.shiny(),1);s.ell(100,100,72,72,p['rose2'] if k!='c' else p['cream'],1.4)
  for i in range(24): a=2*PI*i/24;s.line(f'M{100+48*math.cos(a):.1f},{100+48*math.sin(a):.1f} L{100+70*math.cos(a):.1f},{100+70*math.sin(a):.1f}',p['gold'],1.6)
  s.ell(100,100,46,46,s.shiny(),1.4);s.ell(100,100,34,34,'none',1,f'style="stroke:{p["gold3"]};stroke-width:2"');ghost(s,100,100,.62,'x');arctext(s,100,100,78,'DINNER GONG',21,p['dark'],sp=3);arctext(s,100,100,92,'DINNER GONG',21,p['dark'],True,sp=3);return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p
  if k=='a': fans(s,0,0,w,h,20,p['bg'],p['jade2'],.9)
  else: stripes(s,0,0,w,h,p['jade'] if k=='b' else p['cream'],p['wall'] if k=='b' else p['bg2'],18)
  for x,L in((20,('HOW TO PLAY','Go to the front desk to start a night.','Do what the display asks in time.')),(636,('CHECKOUT','Win nights, floors, soup, count and roof.','Then go to the lobby. Everybody out!'))):
    plaque(s,x+146,56,284,82,p['cream']);text(s,x+146,46,L[0],22,p['rose2'],font=p['font'])
    for i,t in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{66+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="#24161c">{t}</text>')
  plaque(s,474,56,258,60);title(s,474,{'a':64,'b':64,'c':66}[k],{'a':23,'b':22,'c':30}[k],False);return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p
  if k=='a': fans(s,0,0,w,h,17,p['bg'],p['rose2'],.8)
  else: stripes(s,0,0,w,h,p['wall'],p['wall2'],14)
  s.rect(0,62,w,28,p['dark'] if k!='b' else p['jade2'],1)
  for i,(x,kd,f) in enumerate(((60,'bell',1),(180,'lady',1),(250,'gent',1),(430,'sleep',-1),(720,'bell',-1),(860,'gent',1),(930,'lady',-1),(1090,'sleep',1))): ghost(s,x,46,.58,kd,f)
  count(s,340,36,.5);chef(s,560,44,.62);mummy(s,640,46,.6,-1);count(s,1010,36,.5,-1)
  for x in(120,490,790): chandelier(s,x,28,.5)
  s.rect(-2,0,w+4,4,p['gold'],1);s.rect(-2,h-5,w+4,5,p['gold'],1);return s.svg()
ALL=dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,300,700,1.6),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8))
if __name__=='__main__':
  out=sys.argv[1] if len(sys.argv)>1 else 'svg';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n,(f,w,h,z) in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(f(k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
