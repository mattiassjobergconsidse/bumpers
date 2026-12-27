"""Draws all artwork of Harbour Havoc as SVG. See README.md in this folder."""
import base64, json, math, os, random, sys
H=1168;W=514
def f64(n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
FONT={n:f64(n) for n in('knewave','lilita-one','rye','bungee')}
HERE=os.path.dirname(os.path.abspath(__file__))
LAMPS=json.load(open(os.path.join(HERE,'../../table.json')))['lamps']
LP={l['id']:l['pos'] for l in LAMPS}
# a = storm warning (a woodblock print), b = midnight harbour, c = sea chart
LOOK={
'a':dict(ink='#16213a',sw=1.6,skyT='#22335a',skyM='#5c8093',skyB='#dccfa8',ray1='none',ray2='none',sea='#24557f',sea2='#173b61',foam='#f3ead2',land='#173b61',bld=['#2f465d','#3d596f','#263c52','#54717f'],win='#f0d9a0',crab='#d2402a',crab2='#f0ab84',crab3='#8e2319',iron='#93a3a5',iron2='#4d5f68',trk='#dcaa48',trk2='#a32a22',pan='#f3ead2',hot='#d2402a',cool='#5f9c98',font='knewave',label='knewave',tone=False),
'b':dict(ink='#020c0b',sw=1.3,skyT='#02110f',skyM='#07332d',skyB='#0f5e4f',ray1='none',ray2='none',sea='#075246',sea2='#03312b',foam='#8affd0',land='#03312b',bld=['#0a2b27','#0f3a34','#072420','#15493f'],win='#ffcf5a',crab='#ff8038',crab2='#ffd9a0',crab3='#a8501a',iron='#7fb0a4',iron2='#335c55',trk='#7dffc4',trk2='#0e8f77',pan='#062a26',hot='#ffab3c',cool='#d6ff7a',font='bungee',label='bungee',tone=False),
'c':dict(ink='#1c2f4a',sw=1.7,skyT='#d3e2dc',skyM='#dfe9e0',skyB='#eceee0',ray1='none',ray2='none',sea='#bcd4cf',sea2='#8fb5b3',foam='#f9f2de',land='#1c2f4a',bld=['#d9c08a','#c9a86b','#e6d3a5','#b98f56'],win='#1c2f4a',crab='#c93a2b',crab2='#ecb08a',crab3='#8e2219',iron='#7d8f9b',iron2='#4b5f70',trk='#d99a2b',trk2='#c93a2b',pan='#fbf3dd',hot='#c93a2b',cool='#2f7f86',font='rye',label='rye',tone=False)}
class A:
  def __init__(s,k,w=W,h=H): s.k=k;s.p=LOOK[k];s.o=[];s.d=[];s.w=w;s.h=h;s.n=0;s.r=random.Random(7)
  def st(s,m=1): p=s.p;return f'stroke="{p["ink"]}" stroke-width="{p["sw"]*m:.2f}" stroke-linejoin="round" stroke-linecap="round"' if p['sw'] else ''
  def add(s,x): s.o.append(x)
  def grad(s,stops,x1=0,y1=0,x2=0,y2=1,rad=False,units=''):
    s.n+=1;i=f'g{s.n}';t='radialGradient' if rad else 'linearGradient'
    c='' if rad else f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"'
    s.d.append(f'<{t} id="{i}" {c} {units}>'+''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o,c,a in stops)+f'</{t}>');return f'url(#{i})'
  def poly(s,pts,fill,m=1,ex=''): s.add(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{fill}" {s.st(m)} {ex}/>')
  def path(s,d,fill,m=1,ex=''): s.add(f'<path d="{d}" fill="{fill}" {s.st(m)} {ex}/>')
  def ell(s,x,y,a,b,fill,m=1,ex=''): s.add(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def rect(s,x,y,w,h,fill,m=1,ex=''): s.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def g(s,t): s.add(f'<g transform="{t}">')
  def e(s): s.add('</g>')
  def sheen(s,c,l=.35):
    return s.grad([(0,'#ffffff',l),(.45,'#ffffff',0),(1,'#000000',l)]) if s.k!='c' else 'none'
  def rays(s,cx,cy,r,n,c1,c2=None,a0=0):
    if c1=='none': return
    for i in range(n):
      a=a0+2*math.pi*i/n;b=a+math.pi/n
      s.add(f'<polygon points="{cx},{cy} {cx+r*math.cos(a):.1f},{cy+r*math.sin(a):.1f} {cx+r*math.cos(b):.1f},{cy+r*math.sin(b):.1f}" fill="{c1}"/>')
  def burst(s,x,y,r,n,c,m=1,inner=.55,rot=0):
    if s.k=='a':
      # Spray instead of stars: a ring of round drops, as in a print of the sea.
      d='';q=r*.8
      for i in range(n): a=rot+2*math.pi*i/n;b=rot+2*math.pi*(i+1)/n;d+=(f'M{x+q*math.cos(a):.1f},{y+q*math.sin(a):.1f} ' if i==0 else '')+f'A{q*math.pi/n*.8:.1f},{q*math.pi/n*.95:.1f} {math.degrees(a):.0f} 0 1 {x+q*math.cos(b):.1f},{y+q*math.sin(b):.1f} '
      s.path(d+'Z',c,m);return
    pts=[]
    for i in range(2*n):
      q=r*(1 if i%2==0 else inner)*(s.r.uniform(.85,1.1) if s.k!='c' else 1);a=rot+math.pi*i/n;pts.append((x+q*math.cos(a),y+q*math.sin(a)))
    s.poly(pts,c,m)
  def city(s,x0,x1,base,hmin,hmax,seed,bw=(13,24),dark=0):
    r=random.Random(seed);p=s.p;x=x0
    while x<x1:
      w=min(r.uniform(*bw),x1-x);h=r.uniform(hmin,hmax);c=r.choice(p['bld']);t=r.random()
      if t<.25: s.poly([(x,base),(x,base-h),(x+w/2,base-h-w*.8),(x+w,base-h),(x+w,base)],c);s.path(f'M{x+w/2},{base-h-w*.8} v{-w*.6}','none',.8,'' if p['sw'] else f'stroke="{c}" stroke-width="1.6"')
      elif t<.45: s.poly([(x,base),(x,base-h),(x+w*.2,base-h),(x+w*.2,base-h-8),(x+w*.8,base-h-8),(x+w*.8,base-h),(x+w,base-h),(x+w,base)],c)
      else: s.rect(x,base-h,w,h,c)
      cols=max(2,int(w/5.2))
      for i in range(cols):
        yy=base-h+5
        while yy<base-5:
          if r.random()<.62: s.add(f'<rect x="{x+(i+.5)*w/cols-1.2:.1f}" y="{yy:.1f}" width="2.4" height="3.4" fill="{p["win"]}" opacity="{r.choice((1,.8,.45))}"/>')
          yy+=7
      if s.k!='c': s.add(f'<rect x="{x+w*.68:.1f}" y="{base-h:.1f}" width="{w*.32:.1f}" height="{h:.1f}" fill="#000" opacity=".22"/>')
      x+=w
  def svg(s):
    p=s.p;ex=''
    if p['tone']:
      s.d.append('<pattern id="dot" width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2.2" cy="2.2" r="1.05" fill="#5a0d10"/></pattern><linearGradient id="df" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#000"/></linearGradient><mask id="dm"><rect width="100%" height="100%" fill="url(#df)"/></mask>')
    fnt=''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{d})}}" for n,d in FONT.items() if n in(p['font'],p['label']))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}"><defs><style>{fnt}</style>{"".join(s.d)}</defs>{"".join(s.o)}{ex}</svg>'
def y_(v): return H-v
def text(s,x,y,t,size,fill,rot=0,edge=None,ew=.22,anchor='middle',font=None,sp=0):
  e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else ''
  s.add(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{font or s.p["label"]}" font-size="{size}" letter-spacing="{sp}" fill="{fill}" {e} transform="rotate({rot:.1f} {x:.1f} {y:.1f})">{t}</text>')
def arctext(s,cx,cy,r,t,size,fill,below=False,edge=None,sp=1,at='50%'):
  s.n+=1;i=f't{s.n}'
  d=f'M{cx-r},{cy} A{r},{r} 0 0 0 {cx+r},{cy}' if below else f'M{cx-r},{cy} A{r},{r} 0 0 1 {cx+r},{cy}'
  e=f'stroke="{edge}" stroke-width="{size*.22:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else ''
  s.d.append(f'<path id="{i}" d="{d}"/>')
  s.add(f'<text font-family="{s.p["label"]}" font-size="{size}" fill="{fill}" letter-spacing="{sp}" {e} text-anchor="middle"><textPath href="#{i}" startOffset="{at}">{t}</textPath></text>')
def light(s,x,y,a,l,w):
  f=s.grad([(0,s.p['win'],.75),(1,s.p['win'],0)],0,1,0,0);s.g(f'translate({x},{y}) rotate({a})');s.add(f'<polygon points="-2,0 2,0 {w},{-l} {-w},{-l}" fill="{f}"/>');s.e()
def spark(s,x,y,r,c):
  s.add(f'<path d="M{x},{y-r} Q{x},{y} {x+r*.62},{y} Q{x},{y} {x},{y+r} Q{x},{y} {x-r*.62},{y} Q{x},{y} {x},{y-r}Z" fill="{c}"/>')
def cloud(s,x,y,z,c,o=1):
  if s.k=='a':
    # Long drifting bands with rolled ends.
    s.g(f'translate({x},{y}) scale({z})');m=1/z**.6
    s.path('M-62,6 C-58,-4 -44,-6 -34,-4 C-34,-18 -12,-20 -8,-8 C0,-18 22,-16 22,-4 C36,-8 58,-6 64,2 C48,2 44,8 30,8 C10,8 6,14 -14,12 C-30,10 -44,12 -62,6Z',c,m,f'opacity="{o}"')
    for a,b,q in((-22,-5,6),(8,-4,6.5),(-44,3,3.6)): s.add(f'<path d="M{a+q},{b} A{q},{q} 0 1 0 {a},{b+q*.9} A{q*.6},{q*.6} 0 1 0 {a-q*.4},{b-q*.2}" fill="none" stroke="{s.p["ink"]}" stroke-width="{.9*m:.2f}" stroke-linecap="round" opacity=".75"/>')
    s.e();return
  s.g(f'translate({x},{y}) scale({z})');s.path('M-42,10 C-56,8 -52,-10 -36,-8 C-36,-24 -12,-28 -6,-14 C4,-28 28,-22 26,-6 C44,-10 52,8 38,10Z',c,1/z**.6,f'opacity="{o}"');s.e()

# ------------------------------------------------------------------ characters, all our own
NS='style="stroke:none"'
def shine(s,x,y,a,b,rot=0,o=.6):
  if s.k!='c': s.add(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#fff" opacity="{o}" transform="rotate({rot} {x} {y})"/>')
def eye(s,x,y,r,m,look=(0,.2),lid=0,red=False):
  s.ell(x,y,r,r*1.05,'#fff8e0' if not red else '#ff2a1a',m);s.ell(x+look[0]*r,y+look[1]*r,r*.5,r*.56,'#150b16' if not red else '#ffe27a',0,NS);s.ell(x+look[0]*r-r*.2,y+look[1]*r-r*.24,r*.17,r*.17,'#fff',0,NS)
  if lid: s.path(f'M{x-r*1.15},{y-r*.25*lid} Q{x},{y-r*1.7} {x+r*1.15},{y-r*(.9 if lid>0 else .1)} L{x+r*.9},{y-r*.55} Q{x},{y-r*.75} {x-r*.9},{y}Z',s.p['crab3'] if not red else s.p['iron2'],m*.8)
def claw(s,x,y,z,rot,flip,iron,m):
  p=s.p;c,c2,c3=(p['iron'],'#d9e4ec' if s.k!='b' else '#c4e0d6',p['iron2']) if iron else (p['crab'],p['crab2'],p['crab3'])
  s.g(f'translate({x},{y}) rotate({rot}) scale({z*flip},{z})')
  s.path('M-12,6 C-30,-6 -36,-34 -22,-58 C-16,-68 -8,-70 -4,-62 C-10,-50 -10,-40 -2,-30 C2,-42 12,-52 24,-52 C30,-34 24,-8 12,6Z',c,m)
  s.path('M-12,6 C-30,-6 -36,-34 -22,-58 C-26,-34 -20,-12 -2,4Z',c3,0,'opacity=".45" '+NS)
  # teeth along the gap
  for a,b,q in((-9,-52,3),(-10,-43,3),(-6,-34,3),(3,-37,3),(10,-45,3)): s.ell(a,b,q,q*.85,c2,m*.5)
  s.path('M-24,-50 C-18,-62 -12,-65 -8,-62','none',m,f'style="stroke:#fff;stroke-width:3;stroke-opacity:{.75 if s.k!="c" else 0}"')
  if iron:
    for a,b in((-20,-26),(-15,-10),(0,-12),(14,-22),(8,-4)): s.ell(a,b,2,2,c3,m*.4)
    s.path('M-14,2 L14,2 L12,10 L-12,10Z',c3,m)
  else:
    for a,b,q in((-21,-28,3.4),(-14,-15,2.6),(8,-20,3),(2,-8,2)): s.ell(a,b,q,q*.8,c2,0,'opacity=".8" '+NS)
  s.e()
def crab(s,x,y,z,iron=False,house=True,legs=True):
  p=s.p;m=1/z**.62;c,c2,c3=(p['iron'],'#d9e4ec' if s.k!='b' else '#c4e0d6',p['iron2']) if iron else (p['crab'],p['crab2'],p['crab3'])
  s.g(f'translate({x},{y}) scale({z})')
  if legs:
    for sx in(-1,1):
      for i in range(4):
        a=(52-i*3)*sx;yy=6+i*12;ex=(112-i*11)*sx;ey=20+i*21
        s.path(f'M{a},{yy-7} Q{ex*.86},{yy-26+i*5} {ex},{ey-6} L{ex+sx*5},{ey+22} L{ex-sx*7},{ey+2} Q{ex*.8},{yy-8+i*5} {a},{yy+8}Z',c if i%2==0 else c3,m)
        if iron: s.ell(ex-sx*3,ey-3,5,5,c2,m*.7)
        else: s.path(f'M{a+sx*8},{yy-6} Q{ex*.84},{yy-20+i*5} {ex-sx*5},{ey-5}','none',m,f'style="stroke:{c2};stroke-width:2.6;stroke-opacity:.8"')
  # arms
  for sx in(-1,1):
    s.path(f'M{sx*48},-8 C{sx*74},-6 {sx*92},-22 {sx*88},-52 L{sx*72},-54 C{sx*72},-36 {sx*62},-28 {sx*42},-28Z',c,m)
    s.ell(sx*82,-28,9,9,c2 if iron else c,m)
    if iron: s.ell(sx*82,-28,3.5,3.5,c3,m*.6)
    claw(s,sx*80,-56,1.02,sx*4,-sx,iron,m)
  if house and not iron: lighthouse(s,0,-44,.62,m)
  if iron:
    # smoking funnels
    for sx in(-1,1): s.path(f'M{sx*14-8},-34 L{sx*14-6},-66 L{sx*14+6},-66 L{sx*14+8},-34Z',c3,m);s.rect(sx*14-8,-70,16,6,p['hot'],m*.8);cloud(s,sx*20,-84,.32,'#8b8794' if s.k!='c' else '#cdbf9d',.9)
  # shell
  sh='M-66,6 C-72,-24 -40,-48 0,-48 C40,-48 72,-24 66,6 C62,34 32,48 0,48 C-32,48 -62,34 -66,6Z'
  s.path(sh,c,m);s.path('M-66,6 C-62,34 -32,48 0,48 C32,48 62,34 66,6 C48,24 24,30 0,30 C-24,30 -48,24 -66,6Z',c3,0,'opacity=".55" '+NS)
  if iron:
    s.path('M-60,-14 C-30,-26 30,-26 60,-14 M-34,-41 C-28,-20 -28,20 -34,40 M34,-41 C28,-20 28,20 34,40','none',m,f'style="stroke:{c3};stroke-width:3"')
    for a in range(-5,6): s.ell(a*11,-30+abs(a)*abs(a)*.55,2.5,2.5,c2,m*.5)
    s.ell(0,-34,8,8,p['hot'],m);s.ell(0,-34,4,4,'#ffe27a',0,NS)
  else:
    for a,b,q in((-44,-14,6),(-30,-30,5),(42,-16,6.5),(28,-31,4.6),(-52,2,3.6),(52,0,4),(-14,-36,3.2),(14,-37,3.6)): s.ell(a,b,q,q*.8,c2,m*.5)
    # barnacles
    for a,b in((-38,-2),(46,8)): s.path(f'M{a-7},{b+5} L{a-3},{b-5} L{a+4},{b-5} L{a+8},{b+5}Z',p['pan'] if s.k!='b' else '#8f9cc9',m*.7);s.ell(a+.5,b-5,3.6,1.7,'#2a2030',m*.4)
  shine(s,-22,-32,17,5,-16,.45)
  # stalks and eyes
  for sx in(-1,1):
    s.path(f'M{sx*12},-24 L{sx*15},-44 L{sx*24},-44 L{sx*22},-20Z',c,m)
    if iron: s.rect(sx*20-14,-62,28,20,c3,m,'rx="6"');eye(s,sx*20,-52,8.4,m,(0,0),0,True)
    else: eye(s,sx*20,-50,13,m,(sx*-.12,.18),sx*-1)
  # mouth
  if iron:
    s.path('M-34,4 L34,4 L26,26 L-26,26Z','#1a2030',m)
    for a in range(-3,4): s.rect(a*8.4-3,5,6,20,c2,m*.5)
  else:
    s.path('M-32,2 C-14,10 14,10 32,2 C30,24 14,32 0,32 C-14,32 -30,24 -32,2Z','#2b0a14',m);s.path('M-24,5.6 C-10,10 10,10 24,5.6 L22,12 C8,16 -8,16 -22,12Z','#fff8e0',m*.7)
    s.path('M-14,28 C-8,19 8,19 14,28 C6,32 -6,32 -14,28Z','#ff8a7a',m*.5)
    for sx in(-1,1): s.path(f'M{sx*10},33 C{sx*12},42 {sx*22},42 {sx*22},34','none',m,f'style="stroke:{c3};stroke-width:4"')
  s.e()
def lighthouse(s,x,y,z,m=None,beam=0):
  p=s.p;m=m or 1/z**.6;s.g(f'translate({x},{y}) scale({z})');r=p['hot'];w='#fff6e2' if s.k!='b' else '#e8fff4'
  if beam:
    f=s.grad([(0,p['win'] if s.k!='c' else p['trk'],.85),(1,p['win'] if s.k!='c' else p['trk'],0)],0,0,1,0);s.add(f'<polygon points="0,-92 {beam},{-92-beam*.22} {beam},{-92+beam*.16}" fill="{f}"/>')
    f=s.grad([(0,p['win'] if s.k!='c' else p['trk'],.7),(1,p['win'] if s.k!='c' else p['trk'],0)],1,0,0,0);s.add(f'<polygon points="0,-92 {-beam},{-92-beam*.2} {-beam},{-92+beam*.14}" fill="{f}"/>')
  s.path('M-19,0 L-12,-80 L12,-80 L19,0Z',w,m)
  for a in(0,2): t=.22*a+.06;q=lambda u:19-7*u;s.path(f'M{-q(t)},{-80*t} L{-q(t+.2)},{-80*(t+.2)} L{q(t+.2)},{-80*(t+.2)} L{q(t)},{-80*t}Z',r,m*.8)
  s.path('M4,0 L3,-80 L12,-80 L19,0Z','#000',0,'opacity=".16" '+NS);s.rect(-16,-86,32,6,p['iron2'],m);s.rect(-9,-100,18,14,p['win'] if s.k!='c' else p['trk'],m);s.path('M-13,-100 L0,-114 L13,-100Z',r,m);s.rect(-4,-14,8,14,p['iron2'],m*.7);s.e()
def eel(s,x,y,z,flip=1):
  p=s.p;m=1/z**.62;c={'a':'#5fa5a3','b':'#7dffc4','c':'#2f7f86'}[s.k];d={'a':'#2c5f74','b':'#0e8f77','c':'#1c4f5c'}[s.k];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  pts='M-52,56 C-10,70 40,58 34,30 C30,8 -28,22 -34,-6 C-38,-28 -10,-42 10,-38'
  s.add(f'<path d="{pts}" fill="none" stroke="{p["ink"]}" stroke-width="{27+p["sw"]*2*m:.1f}" stroke-linecap="round"/><path d="{pts}" fill="none" stroke="{c}" stroke-width="27" stroke-linecap="round"/><path d="{pts}" fill="none" stroke="{d}" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 14"/><path d="{pts}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-opacity=".5" transform="translate(-5,-7)"/>')
  s.path('M-4,-58 C18,-66 48,-56 58,-38 L40,-34 L58,-26 C44,-14 14,-12 -2,-22Z',c,m);s.path('M20,-35 L58,-38 L40,-34 L58,-26 L22,-29Z','#3a0d18',m*.7)
  for a,b in((30,-36),(39,-37),(48,-37.6)): s.poly([(a-3,b),(a+3,b),(a,b+5)],'#fff8e0',m*.4)
  s.path('M-4,-57 C4,-76 14,-70 18,-60','none',m,f'style="stroke:{d};stroke-width:6"');eye(s,18,-47,7,m,(.2,.1),1)
  for a,b,q,r in((-54,-34,15,20),(62,10,14,-24),(-58,20,12,40)): s.g(f'translate({a},{b}) rotate({r}) scale({q/14})');s.path('M2,-14 L-8,3 L-1,3 L-4,15 L9,-4 L1,-4Z',p['win'] if s.k!='c' else p['trk'],m*.8);s.e()
  s.e()
def mole(s,x,y,z,flip=1):
  p=s.p;m=1/z**.62;c={'a':'#8a5a3c','b':'#5a6a3a','c':'#a8764a'}[s.k];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M-60,58 C-50,40 -30,46 -20,38 C0,48 24,38 34,46 C48,42 58,50 62,58Z','#5a3a28' if s.k!='b' else '#10241c',m)
  s.path('M-40,52 C-46,4 -26,-34 2,-34 C30,-34 46,4 40,52Z',c,m);shine(s,-18,-12,5,16,18,.25)
  for sx in(-1,1):
    s.path(f'M{sx*30},22 C{sx*48},16 {sx*60},26 {sx*54},42 L{sx*32},44Z',c,m)
    for i in range(4): s.path(f'M{sx*(38+i*5.6)},{26+i*3} l{sx*8},{-15+i*3} l{sx*4},{16-i}Z','#fff3d8',m*.7)
  # helmet with a lamp
  s.path('M-30,-14 C-32,-46 -10,-56 2,-56 C16,-56 36,-46 34,-14 C16,-22 -14,-22 -30,-14Z',p['trk'] if s.k!='b' else p['hot'],m);s.path('M-36,-13 C-14,-24 18,-24 40,-13 L38,-8 C18,-17 -14,-17 -34,-8Z',p['iron2'],m*.8);s.ell(2,-36,10,10,p['iron2'],m);s.ell(2,-36,6.6,6.6,'#fff6b8',m*.5)
  for sx in(-1,1): s.ell(2+sx*13,-3,5,3.4,'#fff8e0',m*.7);s.ell(2+sx*13,-2.6,2,2,'#150b16',0,NS)
  s.path('M-14,12 C-12,2 16,2 18,12 C18,22 10,26 2,26 C-6,26 -14,22 -14,12Z','#f0a48c' if s.k!='b' else '#ffc890',m)
  for a in range(6): q=math.pi*(.1+a*.16);s.path(f'M{2+13*math.cos(q):.1f},{13-9*math.sin(q):.1f} L{2+21*math.cos(q):.1f},{12-16*math.sin(q):.1f}','none',m,f'style="stroke:{"#f0a48c" if s.k!="b" else "#ffc890"};stroke-width:4"')
  s.ell(-3,14,2,2.6,'#3a1210',0,NS);s.ell(7,14,2,2.6,'#3a1210',0,NS);s.path('M-8,30 C-2,36 8,36 14,30','none',m);s.path('M-2,33 L-2,40 L6,40 L6,33','#fff8e0',m*.6);s.e()
def squid(s,x,y,z,flip=1):
  p=s.p;m=1/z**.62;c={'a':'#8a5570','b':'#59d0a8','c':'#7d4a78'}[s.k];d={'a':'#543349','b':'#0f6b58','c':'#54304f'}[s.k];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  for i,(a,b,e1,f1) in enumerate(((-26,30,-58,34),(-16,36,-34,64),(-5,38,-8,68),(7,38,18,66),(18,35,42,58),(27,28,62,26))):
    q=f'M{a*.7},14 C{a},{b} {e1*.7},{f1+4} {e1},{f1} C{e1*1.15},{f1-14} {e1*.92},{f1-20} {e1*.82},{f1-12}'
    s.add(f'<path d="{q}" fill="none" stroke="{p["ink"]}" stroke-width="{10+p["sw"]*2*m:.1f}" stroke-linecap="round"/><path d="{q}" fill="none" stroke="{c if i%2 else d}" stroke-width="10" stroke-linecap="round"/>')
    for u in range(3): s.ell(a+(e1-a)*(.3+u*.22),b*.75+(f1-b*.75)*(.45+u*.22),2,2,'#ffd3ee' if s.k!='c' else '#ecb08a',0,NS)
  s.path('M-24,-44 L-48,-30 L-26,-16Z M24,-44 L48,-30 L26,-16Z',d,m)
  s.path('M-30,14 C-34,-20 -22,-62 0,-72 C22,-62 34,-20 30,14 C22,28 -22,28 -30,14Z',c,m);shine(s,-13,-32,5,20,12,.35)
  for a,b,q in((8,-46,4),(-4,-56,3),(16,-28,3.4),(-16,-6,2.6)): s.ell(a,b,q,q,d,0,'opacity=".7" '+NS)
  eye(s,-13,0,11,m,(.2,.1),-1);eye(s,13,0,11,m,(-.2,.1),1);s.path('M-9,17 C-4,13 4,13 9,17','none',m,f'style="stroke-width:3.2"')
  s.path('M-52,58 C-70,54 -74,74 -58,76 C-54,88 -34,84 -38,72 C-32,62 -44,54 -52,58Z','#17101f',m*.5);s.e()
def walrus(s,x,y,z,flip=1):
  p=s.p;m=1/z**.62;c={'a':'#8d7a92','b':'#5a8a7c','c':'#9a8c86'}[s.k];d={'a':'#5e4d69','b':'#2c5248','c':'#6b5d5c'}[s.k];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M-56,60 C-60,10 -36,-46 0,-46 C36,-46 60,10 56,60Z',c,m);s.path('M-56,60 C-58,40 -54,18 -46,0 C-44,30 -30,50 -10,60Z',d,0,'opacity=".6" '+NS)
  # sailor's cap
  s.path('M-30,-34 C-30,-54 30,-54 30,-34 L26,-26 C10,-32 -10,-32 -26,-26Z','#fdf6e6',m);s.path('M-30,-36 C-10,-44 10,-44 30,-36 L28,-28 C10,-35 -10,-35 -28,-28Z',p['trk2'],m*.8);s.ell(0,-52,5,4,p['trk2'],m*.7)
  for sx in(-1,1): eye(s,sx*17,-12,7,m,(sx*-.15,.2),sx*-1);s.path(f'M{sx*52},34 C{sx*70},36 {sx*76},50 {sx*68},60 L{sx*46},60Z',d,m)
  for sx in(-1,1): s.path(f'M{sx*7},18 L{sx*19},18 C{sx*20},38 {sx*17},50 {sx*13},58 C{sx*8},46 {sx*6},32 {sx*7},18Z','#fff8e0',m)
  for sx in(-1,1): s.ell(sx*13,12,17,13,'#d8c3b4' if s.k!='b' else '#b8dccc',m)
  s.ell(0,1,9,6,'#2a1a24',m)
  for sx in(-1,1):
    for i in range(3): s.path(f'M{sx*16},{10+i*4} L{sx*40},{6+i*8}','none',m*.7);s.ell(sx*(8+i*5),12+(i%2)*4,1.3,1.3,'#3a2630',0,NS)
  s.e()
def gull(s,x,y,z,c=None): s.g(f'translate({x},{y}) scale({z})');s.path('M-22,-4 C-14,-12 -6,-8 0,0 C6,-8 14,-12 22,-4 C14,-6 6,-2 0,6 C-6,-2 -14,-6 -22,-4Z',c or '#fff8e6',1/z**.5);s.e()
def boat(s,x,y,z,flip=1,rot=0):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) rotate({rot}) scale({z*flip},{z})')
  s.path('M4,-14 L4,-52 M-26,-14 L-26,-40','none',m,f'style="stroke:{p["ink"]};stroke-width:3"');s.path('M4,-50 L38,-14 M4,-50 L-26,-38','none',m*.6)
  s.rect(-18,-30,24,18,'#fdf6e6',m);s.rect(-14,-26,7,7,'#8fd6e0' if s.k!='c' else p['sea'],m*.7);s.rect(-4,-26,7,7,'#8fd6e0' if s.k!='c' else p['sea'],m*.7);s.rect(-21,-34,30,5,p['trk2'],m)
  s.rect(9,-24,8,12,p['iron2'],m);s.rect(8,-27,10,4,p['hot'],m*.7);s.path('M-44,-14 L50,-16 C46,0 38,8 32,10 L-36,10 C-42,4 -44,-6 -44,-14Z',p['trk2'] if s.k!='b' else p['hot'],m);s.path('M-43,-6 L47,-8 L45,-3 L-42,-1Z','#fdf6e6',m*.6);s.e()
def curl(s,x,y,z,c,flip=1,m=None):
  """One tall breaking wave with foam fingers."""
  p=s.p;m=m or 1/z**.6;s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M-90,60 C-60,30 -44,-36 6,-54 C36,-64 62,-46 66,-22 C52,-36 34,-34 26,-20 C14,4 36,40 90,60Z',c,m)
  for i in range(5): s.add(f'<path d="M{-74+i*13},{56-i*2} C{-46+i*13},{26-i*2} {-34+i*10},{-24+i*7} {8+i*4},{-42+i*8}" fill="none" stroke="{p["foam"]}" stroke-width="{2.6*m**.3:.2f}" opacity=".8" stroke-linecap="round"/>')
  d='M-14,-46 C2,-64 40,-70 60,-48 C68,-40 70,-28 66,-18 '
  for a,b in((60,-24),(58,-12),(52,-24),(48,-14),(44,-28),(36,-20),(34,-34),(24,-28),(22,-40),(10,-36),(4,-46)): d+=f'Q{a+4},{b-9} {a},{b} '
  s.path(d+'Z',p['foam'],m*.8)
  for a,b,q in((74,-10,3),(66,0,2.4),(78,-26,2.6),(70,-46,3),(52,-2,2),(84,-40,2),(40,-68,2.4)): s.ell(a,b,q,q,p['foam'],m*.5)
  s.e()
def waves(s,x0,x1,y,amp,wl,c,foam=True,h=60,m=1):
  if s.k=='a':
    wl*=1.5;d=f'M{x0},{y}';x=x0
    while x<x1: d+=f' q{wl*.25},{-amp*1.7} {wl*.5},0 t{wl*.5},0';x+=wl
    body=f'{d} L{x},{y+h} L{x0},{y+h}Z';s.add(f'<path d="{body}" fill="{c}"/>')
    for i in range(1,5): s.add(f'<path d="{d}" transform="translate(0,{i*amp*.62:.1f})" fill="none" stroke="{s.p["foam"]}" stroke-width="{max(.6,amp*.09):.1f}" opacity="{.62-i*.11:.2f}"/>')
    s.path(d,'none',m,f'style="stroke:{s.p["foam"]};stroke-width:{max(1.4,amp*.26):.1f}"')
    x=x0
    while foam and x<x1:
      for a,b,q in((.2,-1.02,.34),(.27,-1.06,.42),(.35,-.86,.32)): s.ell(x+wl*a,y+amp*b,amp*q,amp*q,s.p['foam'],m*.35)
      x+=wl
    return
  d=f'M{x0},{y+h} L{x0},{y}';x=x0
  while x<x1: d+=f' q{wl*.3},{-amp*1.6} {wl*.62},{-amp*.35} q{wl*.12},{amp*.9} {wl*.38},{amp*.35}';x+=wl
  s.add(f'<path d="{d} L{x},{y+h}Z" fill="{c}"/>')
  crest='M'+d.split('L',1)[1];s.path(crest,'none',m)
  if foam:
    d=f'M{x0},{y+4}';x=x0
    while x<x1: d+=f' q{wl*.3},{-amp*1.6} {wl*.62},{-amp*.35} q{wl*.12},{amp*.9} {wl*.38},{amp*.35}';x+=wl
    s.add(f'<path d="{d}" fill="none" stroke="{s.p["foam"]}" stroke-width="{max(1.6,amp*.22):.1f}" stroke-linecap="round" opacity=".9"/>')
def crane(s,x,y,z,flip=1):
  p=s.p;c=p['trk'] if s.k!='b' else p['trk2'];m=1/z**.6;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-10,0 L-7,-70 L7,-70 L10,0Z',c,m)
  for i in range(4): s.path(f'M-9,{-i*17} L8,{-i*17-17} M9,{-i*17} L-8,{-i*17-17}','none',m*.7)
  s.path('M-34,-70 L70,-82 L70,-76 L-34,-62Z',c,m);s.rect(-34,-72,16,14,p['iron2'],m);s.path('M58,-78 L58,-44','none',m);s.rect(48,-44,20,13,p['hot'],m);s.rect(-6,-84,14,16,p['pan'] if s.k!='b' else '#d8fff0',m);s.e()
def anchor(s,x,y,z,c,rot=0):
  m=1/z**.6;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');s.path('M-4,-26 L4,-26 L4,24 C14,22 20,14 21,6 L14,9 L23,-6 L31,9 L26,7 C25,24 13,34 0,36 C-13,34 -25,24 -26,7 L-31,9 L-23,-6 L-14,9 L-21,6 C-20,14 -14,22 -4,24Z M-15,-18 L15,-18 L15,-11 L-15,-11Z',c,m);s.ell(0,-32,7,7,'none',m,f'style="stroke:{c};stroke-width:5"');s.e()
def tram(s,x,y,z,flip=1):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) scale({z*flip},{z})');s.path('M-46,-34 C-46,-42 -40,-44 -34,-44 L34,-44 C42,-44 48,-36 48,-24 L48,6 L-46,6Z',p['cool'] if s.k!='c' else p['cool'],m);s.rect(-46,-10,94,6,'#fdf6e6',m*.5)
  for i in range(4): s.rect(-40+i*19,-36,14,18,'#ffe9a0' if s.k!='c' else p['pan'],m*.8)
  s.path('M36,-36 L42,-34 L45,-18 L36,-18Z','#bfe6ea',m*.7);s.ell(46,-3,4,4,'#fff6b8',m*.6)
  for q in(-30,-14,18,34): s.ell(q,8,6,6,'#201a28',m);s.ell(q,8,2.4,2.4,'#cfd3d6',0,NS)
  s.path('M-8,-44 L4,-56 L16,-44','none',m,'style="stroke-width:2.6"');s.e()
def splash(s,x,y,r,m=1):
  s.burst(x,y,r*1.25,11,s.p['sea2'],m,.62);s.burst(x,y,r*.95,10,s.p['foam'],m*.8,.6);s.burst(x,y,r*.55,9,'#fff',m*.5,.6)
def boom(s,x,y,q,m=1):
  if s.k=='a':
    # Rolling smoke with a little fire in it.
    for a,b,c,f in((-.6,.1,.62,'#8f9a98'),(.6,0,.66,'#8f9a98'),(0,-.55,.72,'#b9bfb2'),(0,.2,.6,s.p['hot'])):
      s.ell(x+a*q,y+b*q,c*q,c*q*.9,f,m*.7);s.add(f'<path d="M{x+a*q+c*q*.45:.1f},{y+b*q:.1f} a{c*q*.45:.1f},{c*q*.45:.1f} 0 1 0 {-c*q*.45:.1f},{c*q*.4:.1f}" fill="none" stroke="{s.p["ink"]}" stroke-width=".8" opacity=".6"/>')
    return
  s.burst(x,y,q*1.35,12,s.p['hot'],m);s.burst(x,y,q*.95,10,s.p['trk'] if s.k!='b' else '#ffcf5a',.8*m);s.burst(x,y,q*.5,9,'#fff6c8',.6*m)

# ------------------------------------------------------------------ the table
def title(s,x,y,size,rot=0,two=True):
  p=s.p;L=['HARBOUR','HAVOC'] if two else ['HARBOUR HAVOC']
  for i,t in enumerate(L):
    yy=y+i*size*(.88 if s.k!='b' else 1.04);b=f'x="{x}" y="{yy}" text-anchor="middle" font-family="{p["font"]}" font-size="{size}" transform="rotate({rot} {x} {y})"'
    if s.k=='a':
      f=p['pan'] if i==0 else '#ef6a48'
      s.add(f'<text {b} dx="{size*.04}" dy="{size*.05}" fill="{p["ink"]}" stroke="{p["ink"]}" stroke-width="{size*.17}" stroke-linejoin="round">{t}</text><text {b} fill="{f}" stroke="{p["ink"]}" stroke-width="{size*.05}" paint-order="stroke">{t}</text>')
    elif s.k=='b':
      if i==0: s.d.append('<filter id="gl" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>')
      c=p['trk'] if i==0 else p['hot'];s.add(f'<text {b} fill="{c}" filter="url(#gl)" opacity=".95">{t}</text><text {b} fill="{c}" filter="url(#gl)" opacity=".6">{t}</text><text {b} fill="#fff">{t}</text><text {b} fill="{c}" opacity=".55">{t}</text>')
    else: s.add(f'<text {b} fill="none" stroke="#fbf3dd" stroke-width="{size*.16}" stroke-linejoin="round">{t}</text><text {b} fill="{p["hot"] if i else p["ink"]}">{t}</text>')
def sky(s,w,h,cx,cy,n,seed=3,sea=None):
  p=s.p;k=s.k;b=sea or h
  s.rect(0,0,w,h,s.grad([(0,p['skyT'],1),(.5*b/h,p['skyM'],1),(b/h,p['skyB'],1),(1,p['skyB'],1)]),0,NS)
  s.add('<g opacity=".8">');s.rays(cx,cy,max(w,h)*1.25,n,p['ray1'],a0=.05);s.e()
  r=random.Random(seed)
  if k=='a':
    # Slanting rain in fine lines, and the grain of the wood.
    for _ in range(int(w*b/900)): x,y,l=r.uniform(0,w*1.1),r.uniform(0,b*.92),r.uniform(20,60);s.add(f'<path d="M{x:.0f},{y:.0f} l{-l*.34:.1f},{l:.1f}" stroke="{r.choice((p["ink"],p["foam"],p["ink"]))}" stroke-width=".6" opacity="{r.uniform(.12,.4):.2f}"/>')
    for i in range(int(b/5)): s.add(f'<path d="M0,{i*5+r.uniform(-1,1):.1f} q{w*.25:.0f},{r.uniform(-3,3):.1f} {w*.5:.0f},0 t{w*.5:.0f},0" fill="none" stroke="{p["foam"]}" stroke-width=".5" opacity="{r.uniform(.03,.13):.2f}"/>')
  if k=='b':
    for _ in range(int(w*b/2400)): s.add(f'<circle cx="{r.uniform(0,w):.0f}" cy="{r.uniform(0,b*.8):.0f}" r="{r.choice((.5,.8,1.3))}" fill="#dff" opacity="{r.uniform(.3,1):.2f}"/>')
  if p['tone']: s.add(f'<rect width="{w}" height="{h}" fill="url(#dot)" mask="url(#dm)" opacity=".5"/>')
def rain(s,w,h,n,seed=5,o=.35):
  r=random.Random(seed)
  for _ in range(n): x,y,l=r.uniform(0,w),r.uniform(0,h),r.uniform(8,24);s.add(f'<path d="M{x:.0f},{y:.0f} l{-l*.32:.1f},{l:.1f}" stroke="#9fe8ff" stroke-width="1" opacity="{r.uniform(.3,1)*o:.2f}"/>')
def bolt(s,m):
  if s.k=='a':
    for w,c in((2.6,s.p['ink']),(1.3,s.p['foam'])): s.add(f'<path d="M6,-30 L-4,-14 L3,-10 L-8,8 L1,10 L-7,30 M-8,8 L-17,17 L-14,24 M3,-10 L13,0 L10,9" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="miter" stroke-linecap="round"/>')
  else: s.path('M4,-22 L-10,3 L-1,3 L-6,26 L12,-5 L2,-5 L8,-22Z','#c8ffe6',m)
def sun(s,x,y,r):
  p=s.p;k=s.k
  if k=='a':
    s.ell(x,y,r,r,s.grad([(0,'#f6ecd2',1),(.7,'#efdcae',1),(1,'#d9b88a',1)]),.8)
    for i in range(4): s.add(f'<path d="M{x-r*(1.5-i*.2):.0f},{y+r*(.1+i*.2):.0f} q{r*.5:.0f},{-r*.09:.0f} {r:.0f},0 t{r*(1.1-i*.25):.0f},0" fill="none" stroke="{p["skyM"]}" stroke-width="{r*.07:.1f}" stroke-linecap="round" opacity=".8"/>')
  elif k=='b':
    s.ell(x,y,r*1.7,r*1.7,s.grad([(0,'#7df0ff',.5),(1,'#7dffc4',0)],rad=True),0,NS);s.ell(x,y,r,r,s.grad([(0,'#f4feff',1),(1,'#8ed6f2',1)]),0,NS)
    for a,b,c in((-.35,-.3,.2),(.3,.1,.26),(-.1,.45,.15)): s.ell(x+a*r,y+b*r,c*r,c*r*.9,'#5fb4d6',0,'opacity=".45" '+NS)
  else:
    for i in range(32): a=math.pi*2*i/32;q=r*(1.5 if i%2 else 1.3);s.add(f'<line x1="{x+r*1.08*math.cos(a):.1f}" y1="{y+r*1.08*math.sin(a):.1f}" x2="{x+q*math.cos(a):.1f}" y2="{y+q*math.sin(a):.1f}" stroke="{p["trk"]}" stroke-width="{r*.05:.1f}"/>')
    s.ell(x,y,r,r,p['trk'],1);s.ell(x,y,r*.84,r*.84,'#f6dfa4',.7)
def chart(s,x0,y0,x1,y1,step=40,seed=2):
  """Lines and depths of an old sea chart."""
  p=s.p;r=random.Random(seed);g=lambda *a:s.add(f'<line x1="{a[0]:.0f}" y1="{a[1]:.0f}" x2="{a[2]:.0f}" y2="{a[3]:.0f}" stroke="{p["ink"]}" stroke-width=".7" opacity=".35"/>')
  x=x0
  while x<=x1: g(x,y0,x,y1);x+=step
  y=y0
  while y<=y1: g(x0,y,x1,y);y+=step
  for _ in range(int((x1-x0)*(y1-y0)/2600)): s.add(f'<text x="{r.uniform(x0,x1):.0f}" y="{r.uniform(y0,y1):.0f}" font-family="Georgia,serif" font-style="italic" font-size="8" fill="{p["ink"]}" opacity=".55">{r.randint(3,48)}</text>')
def compass(s,cx,cy,r):
  p=s.p;k=s.k;c1={'a':'#173b61','b':'#04201d','c':'#fbf3dd'}[k];c2={'a':'#f3ead2','b':'#0b4038','c':'#f2e6c9'}[k]
  s.ell(cx,cy,r+9,r+9,p['trk'] if k!='c' else p['ink'],1.3);s.ell(cx,cy,r+5,r+5,c1,.8);s.ell(cx,cy,r-4,r-4,c2,.8)
  for i in range(48):
    a=math.pi*2*i/48;q=r-3 if i%4 else r-8;s.add(f'<line x1="{cx+(r+4)*math.cos(a):.1f}" y1="{cy+(r+4)*math.sin(a):.1f}" x2="{cx+q*math.cos(a):.1f}" y2="{cy+q*math.sin(a):.1f}" stroke="{p["ink"] if k!="b" else p["trk"]}" stroke-width="{1.6 if i%4==0 else .8}"/>')
  for off,l,w,ca,cb in((math.pi/4,r*.66,r*.13,p['cool'],p['sea2']),(0,r*.9,r*.17,p['hot'],p['trk'])):
    for i in range(4):
      a=off+math.pi/2*i;t=(cx+l*math.cos(a),cy+l*math.sin(a))
      for sg,c in((-1,ca),(1,cb)): q=a+sg*math.pi/4;s.poly([(cx,cy),(cx+w*1.4*math.cos(q),cy+w*1.4*math.sin(q)),t],c,.7,'opacity=".85"')
TRACKS=[('QUAY',[(58,800),(88,722),(112,662),(132,612)],10,(118,650),(130,620)),('TRAM',[(140,800),(141,726),(147,664),(154,612)],10,(143,704),(150,646)),('',[(179,805),(174,752),(176,708)],0,None,None),('MARKET',[(302,900),(302,786),(293,712),(284,650)],10,(298,754),(288,682)),('BRIDGE',[(356,840),(342,770),(324,698),(311,640)],10,(334,740),(317,668)),('',[(412,850),(376,770),(350,742)],0,None,None),('IRON GATE',[(384,668),(336,586),(318,552)],0,None,None),('DOCKS',[(402,590),(352,540),(322,500)],0,None,None)]
def playfield(k):
  s=A(k);p=s.p;Y=y_;ink=p['ink'];hz=Y(604)
  sky(s,W,H,240,Y(960),30,sea=hz);sun(s,236,Y(968),70)
  if k=='c': chart(s,0,0,W,H,46)
  for x,y,z in((70,1080,1.1),(420,1090,1.2),(330,1010,.7),(120,1000,.6),(440,900,.7),(30,900,.6)): cloud(s,x,Y(y),z,{'a':'#c9cdbd','b':'#0f4a42','c':'#fbf3dd'}[k],.95)
  if k!='c':
    for x,y,q,r in((60,1040,2.0,8),(438,1040,2.2,-10),(300,1080,1.4,14)): s.g(f'translate({x},{Y(y)}) rotate({r}) scale({q})');bolt(s,.6);s.e()
  for x,y,z in((160,1120,.8),(196,1132,.6),(360,1130,.7),(270,1050,.5)): gull(s,x,Y(y),z,None if k!='c' else p['ink'])
  # the city behind the harbour, with the iron crab on its way through it
  s.city(0,474,hz,70,170,9,(18,34));crab(s,408,Y(760),.82,iron=True);s.city(300,474,hz,30,84,5,(16,28))
  for x,y,q in((40,700,20),(446,690,18),(120,745,13)): boom(s,x,Y(y),q)
  lighthouse(s,34,hz+6,1.5,beam=210);crane(s,86,hz+4,.95);crane(s,438,hz+2,.85,-1)
  # sea
  s.rect(0,hz-2,W,H-hz+2,s.grad([(0,p['sea'],1),(1,p['sea2'],1)]),0,NS)
  if k=='c': chart(s,0,hz,W,H,46,4)
  for i in range(11): waves(s,-20-(i*17)%40,W+40,hz+12+i*44,5+i*.75,34+i*3,p['sea'] if i%2 else p['sea2'],h=50,m=.7)
  if k=='c': chart(s,0,hz+20,W,Y(420),46,6)
  if k=='a': curl(s,64,Y(500),1.0,p['sea']);curl(s,418,Y(372),.9,p['sea2'],-1)
  # tower street and the front of the tower with its eight windows
  f=s.grad([(0,p['hot'],.85),(1,p['trk'],.25)]);s.poly([(205,Y(860)),(265,Y(860)),(286,Y(690)),(184,Y(690))],f,1)
  b1={'a':'#2f465d','b':'#05211e','c':'#c9a86b'}[k];s.rect(199,Y(792),72,104,b1,1.3);s.rect(195,Y(797),80,9,p['iron2'],1);s.rect(199,Y(792),13,104,'#fff',0,'opacity=".12" '+NS)
  text(s,235,Y(692)+1,'BREAK IT DOWN',7.6 if k!='b' else 5.6,{'a':'#f0d9a0','b':'#7dffc4','c':'#1c2f4a'}[k])
  boom(s,197,Y(784),11,.8);boom(s,275,Y(706),12,.8)
  # paths to the shots
  tr={'a':'#f3ead2','b':'#073630','c':'#fbf3dd'}[k];edge={'a':ink,'b':p['trk'],'c':ink}[k];mid={'a':'#5f9c98','b':'#0e8f77','c':'#d9a77a'}[k];chev={'a':'#d2402a','b':'#d6ff7a','c':'#c93a2b'}[k];fit={'a':1,'b':.68,'c':.86}[k]
  for name,pts,size,a,b in TRACKS:
    d='M'+' L'.join(f'{x},{Y(y)}' for x,y in pts)
    s.add(f'<path d="{d}" fill="none" stroke="{edge}" stroke-width="29" stroke-linejoin="round" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{tr}" stroke-width="24.5" stroke-linejoin="round" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{mid}" stroke-width="20.5" stroke-linejoin="round" stroke-linecap="round" opacity=".7"/><path d="{d}" fill="none" stroke="{tr}" stroke-width="17.5" stroke-linejoin="round" stroke-linecap="round"/>')
    (x0,y0),(x1,y1)=pts[-1],pts[-2];l=math.hypot(x1-x0,y1-y0);ux,uy=(x1-x0)/l,(y1-y0)/l
    for i in range(2 if size else 1):
      cx,cy=x0+ux*(i*8-3),y0+uy*(i*8-3);nx,ny=-uy,ux
      s.add(f'<path d="M{cx+nx*7-ux*4:.1f},{Y(cy+ny*7-uy*4):.1f} L{cx+ux*4:.1f},{Y(cy+uy*4):.1f} L{cx-nx*7-ux*4:.1f},{Y(cy-ny*7-uy*4):.1f}" fill="none" stroke="{chev}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>')
    if a:
      ang=math.degrees(math.atan2(a[1]-b[1],a[0]-b[0]));n=(math.sin(math.radians(ang)),-math.cos(math.radians(ang)));z=size*fit
      text(s,(a[0]+b[0])/2+n[0]*z*.36,Y((a[1]+b[1])/2+n[1]*z*.36),name,z,{'a':'#a32a22','b':'#fff','c':'#1c2f4a'}[k],-ang,sp=.4)
  anchor(s,150,Y(770),.36,p['iron'],-14) if False else None
  # iron gate: steel deck with warning stripes; the small loop behind it
  s.poly([(352,Y(646)),(404,Y(620)),(402,Y(664)),(420,Y(690)),(434,Y(676)),(434,Y(556)),(472,Y(556)),(472,Y(690)),(452,Y(724)),(418,Y(740)),(380,Y(730)),(352,Y(700)),(342,Y(664))],{'a':'#8b9c9e','b':'#1f4a48','c':'#b8c2bf'}[k],1.2)
  r=random.Random(3)
  for x,y in((360,690),(376,714),(400,726),(424,730),(446,716),(462,694),(464,650),(464,610),(444,650),(444,610)): s.ell(x,Y(y),2.6,2.6,p['iron2'],.5)
  for i in range(9): x=338+i*7.4;y=645-i*3.7;s.poly([(x,Y(y)),(x+4,Y(y-2)),(x+1,Y(y-14)),(x-3,Y(y-12))],p['trk'] if i%2 else ink,.4)
  # docks: planks
  for i in range(6): s.g(f'translate({372+i*8},{Y(604-i*2)}) rotate(38)');s.rect(-4,-16,7,34,{'a':'#93704c','b':'#2a3a20','c':'#b98f56'}[k],.6);s.e()
  # whirlpool round the bumper
  for i in range(5): s.add(f'<path d="M{414+(52-i*8)},{Y(488)} A{52-i*8},{(52-i*8)*.94} 0 1 1 {414-(52-i*8)*.4:.1f},{Y(488)-(52-i*8)*.86:.1f}" fill="none" stroke="{p["foam"] if i%2==0 else p["sea2"]}" stroke-width="{6-i*.6}" stroke-linecap="round" opacity=".95" transform="rotate({i*52} 414 {Y(488)})"/>')
  # magnet
  for i in range(3): s.add(f'<circle cx="50" cy="{Y(790)}" r="{22+i*8}" fill="none" stroke="{p["trk"]}" stroke-width="{3-i*.7}" opacity="{.9-i*.25}" stroke-dasharray="9 5"/>')
  # rivals watching from the water
  splash(s,98,Y(470),24);eel(s,96,Y(492),.6);splash(s,352,Y(446),20);squid(s,366,Y(478),.5)
  # compass with rivals and goals, held up by the hero
  compass(s,237,Y(520),90)
  crab(s,232,Y(322),1.2)
  mole(s,96,Y(432),.5);walrus(s,376,Y(430),.48,-1)
  for i in range(6): waves(s,-20-i*13,W+40,Y(268-i*40),7,36+i*2,[p['sea'],p['sea2']][i%2],h=46 if i<5 else 200,m=.9)
  title(s,232,Y(258),{'a':32,'b':22,'c':29}[k],0)
  # apron fields: boats on their way out
  c1={'a':'#a32a22','b':'#03241f','c':'#1c2f4a'}[k];c2={'a':'#dcaa48','b':'#ffab3c','c':'#d99a2b'}[k]
  for q in(0,1):
    X=(lambda x:x) if not q else (lambda x:465-x);o=0 if not q else 474
    s.poly([(o,Y(272)),(X(38),Y(272)),(X(140),Y(212)),(X(188),Y(100)),(X(188),Y(40)),(o,Y(40))],c1,1)
    s.d.append(f'<clipPath id="ap{q}"><polygon points="{o},{Y(272)} {X(38)},{Y(272)} {X(140)},{Y(212)} {X(188)},{Y(100)} {X(188)},{Y(40)} {o},{Y(40)}"/></clipPath>');s.add(f'<g clip-path="url(#ap{q})">')
    for i in range(4): waves(s,-30 if not q else 260,220 if not q else 490,Y(212-i*38),6,34,[p['sea'],p['sea2']][i%2] if k!='c' else ['#33507a','#1c2f4a'][i%2],h=60,m=.7)
    boat(s,X(44),Y(214),.82,1 if not q else -1,8 if not q else -8);boat(s,X(104),Y(158),.62,1 if not q else -1,-7 if not q else 7);s.e()
    text(s,X(66),Y(94),['BEAT FOUR','USE ALL'][q],{'a':15,'b':10.5,'c':12.5}[k],c2);text(s,X(66),Y(77),['RIVALS','THREE FLIPPERS'][q],{'a':12,'b':8,'c':9.6}[k],{'a':'#f3ead2','b':'#fff','c':'#fbf3dd'}[k])
  s.burst(232,Y(146),62,14,p['hot'],1,.62);s.burst(232,Y(146),48,14,c2,1,.7,.13);s.ell(232,Y(140),31,31,{'a':'#16213a','b':'#04050f','c':'#1c2f4a'}[k],0,NS)
  arctext(s,232,Y(140),21,'SHOOT',{'a':9.4,'b':6.6,'c':8}[k],'#fff',sp=1.2);arctext(s,232,Y(140),28,'AGAIN',{'a':9.4,'b':6.6,'c':8}[k],'#fff',True,sp=1.2)
  for i,(a,b,t) in enumerate(((7,35,'LIFEBOAT'),(41,74,'HOME'),(391,424,'HOME'),(430,471,'LIFEBOAT'))):
    s.rect(a,Y(404),b-a,126,{'a':['#dcaa48','#9dbfb6'],'b':['#3a2a0c','#0a4a40'],'c':['#ecd9a8','#cfe0da']}[k][0 if t[0]=='L' else 1],.9);m=(a+b)/2
    for j in range(3): s.add(f'<path d="M{m-8},{Y(306-j*8)} l8,6 l8,-6" fill="none" stroke="{p["hot"]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')
    text(s,m,Y(388),t,({'a':7.2,'b':4.6,'c':5.6} if t[0]=='L' else {'a':10,'b':7,'c':8.4})[k],{'a':'#16213a','b':'#d6ff7a','c':'#1c2f4a'}[k])
  lab={'a':'#fff8d8','b':'#fff','c':p['hot']}[k];le=ink if k!='c' else '#fbf3dd'
  for x,y,t,z,ro in((78,528,'CANNON',8.4,-76),(300,598,'IRON GATE',9.4,-58),(384,528,'DOCKS',9.4,-40),): text(s,x,Y(y),t,z*({'a':1,'b':.72,'c':.88}[k]),lab,ro,le)
  # a printed ring round every lamp
  for l in LAMPS:
    x,yv=l['pos'];z=l['size']
    if z<3: continue
    c={'a':'#16213a','b':'#04050f','c':'#1c2f4a'}[k];o={'a':'#24557f','b':'#0e8f77','c':'#c93a2b'}[k];w={'a':'#fff8d8','b':'#7dffc4','c':'#fbf3dd'}[k]
    if l.get('shape')in(None,'round'): s.add(f'<circle cx="{x}" cy="{Y(yv)}" r="{z+4.6}" fill="{c}"/><circle cx="{x}" cy="{Y(yv)}" r="{z+3.6}" fill="{o}"/><circle cx="{x}" cy="{Y(yv)}" r="{z+2.2}" fill="{w}"/><circle cx="{x}" cy="{Y(yv)}" r="{z+1.1}" fill="{c}"/>')
    elif l['shape']=='bar': h=min(9,z*.62);s.add(f'<rect x="{x-z-3.6}" y="{Y(yv)-h-3}" width="{2*z+7.2}" height="{2*h+6}" rx="2" fill="{w}" stroke="{c}" stroke-width="1.4"/><rect x="{x-z-1.6}" y="{Y(yv)-h-1.4}" width="{2*z+3.2}" height="{2*h+2.8}" rx="1" fill="{c}"/>')
    else: s.add(f'<g transform="rotate({l.get("angle",0)} {x} {Y(yv)})" stroke-linejoin="round"><polygon points="{x},{Y(yv)-z*1.35} {x+z*.95},{Y(yv)+z*.8} {x-z*.95},{Y(yv)+z*.8}" fill="{o}" stroke="{c}" stroke-width="10"/><polygon points="{x},{Y(yv)-z*1.35} {x+z*.95},{Y(yv)+z*.8} {x-z*.95},{Y(yv)+z*.8}" fill="{o}" stroke="{o}" stroke-width="7.2"/><polygon points="{x},{Y(yv)-z*1.35} {x+z*.95},{Y(yv)+z*.8} {x-z*.95},{Y(yv)+z*.8}" fill="{c}" stroke="{c}" stroke-width="3"/></g>')
  # launch lane
  s.rect(474,0,40,H,{'a':'#8b7355','b':'#12332c','c':'#c9a068'}[k],0);r=random.Random(8)
  for i in range(13): x=476+i*3;s.add(f'<path d="M{x},0 C{x+r.uniform(-2,2):.1f},{H*.3:.0f} {x+r.uniform(-2,2):.1f},{H*.7:.0f} {x},{H}" fill="none" stroke="#000" stroke-opacity="{r.uniform(.06,.2):.2f}" stroke-width="{r.uniform(.6,1.6):.1f}"/>')
  for i in range(9): yv=250+i*70;s.add(f'<path d="M484,{Y(yv)} l9.5,-9 l9.5,9" fill="none" stroke="{c2}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>')
  text(s,497,Y(150),'SET SAIL',{'a':12,'b':8.4,'c':10}[k],'#fff8e6',-90,ink)
  if k=='b': rain(s,474,Y(300),150)
  return s.svg()
PLATES=[[(4,500),(46,500),(57,530),(60,640),(57,690),(8,838),(4,838)],[(398,775),(430,793),(471,912),(471,692),(455,725),(420,745),(380,736),(352,703)],[(400,656),(409,684),(423,690),(431,676),(431,556),(413,549),(425,574),(425,608),(406,627)],[(152,872),(204,872),(206,938),(264,940),(262,1005),(232,1054),(205,1084),(158,1036)],[(4,1000),(60,1110),(150,1164),(4,1164)],[(510,1000),(456,1106),(370,1164),(510,1164)]]
def plastics(k):
  s=A(k);p=s.p;Y=y_;s.rect(0,0,W,H,p['sea2'] if k!='c' else p['sea'],0)
  def clip(pts,f,w=3.4):
    q=' '.join(f'{x},{Y(y)}' for x,y in pts);s.n+=1;i=f'c{s.n}';s.d.append(f'<clipPath id="{i}"><polygon points="{q}"/></clipPath>');s.add(f'<g clip-path="url(#{i})">');f();s.e()
    s.add(f'<polygon points="{q}" fill="none" stroke="{p["ink"]}" stroke-width="{w*2}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["trk"]}" stroke-width="{w*1.3}" stroke-linejoin="round"/>')
  def slingL(): s.rect(40,Y(420),130,170,p['skyM'],0);s.rays(98,Y(330),160,16,p['ray1']);crab(s,95,Y(318),.42,legs=False)
  def slingR(): s.rect(300,Y(420),130,170,p['sea'],0);s.rays(370,Y(330),160,16,p['sea2']);crab(s,370,Y(318),.42,iron=True,legs=False)
  clip([(78,398),(134,274),(77,310)],slingL,4.4);clip([(387,398),(331,274),(388,310)],slingR,4.4)
  def a(): s.rect(0,Y(850),70,360,s.grad([(0,p['skyT'],1),(1,p['skyB'],1)]),0);s.rays(30,Y(600),300,22,p['ray1']);lighthouse(s,30,Y(560),1.15,beam=70);boom(s,24,Y(740),20);gull(s,30,Y(702),.6);waves(s,-10,80,Y(556),6,24,p['sea'],h=70)
  def b(): s.rect(340,Y(920),140,260,s.grad([(0,p['skyT'],1),(1,p['skyM'],1)]),0);s.rays(430,Y(770),200,20,p['ray1']);s.city(396,474,Y(750),50,110,4,(12,20));boom(s,452,Y(850),16);boom(s,400,Y(752),14)
  def c(): s.rect(396,Y(694),40,150,p['iron2'],0);[s.rect(396,Y(690-i*22),40,11,p['trk'],0,f'transform="rotate(-24 416 {Y(690-i*22)})"') for i in range(8)]
  def d(): s.rect(140,Y(1090),130,230,s.grad([(0,p['skyM'],1),(1,p['skyB'],1)]),0);s.city(146,270,Y(872),40,96,7,(16,26));crane(s,176,Y(958),.6);squid(s,222,Y(1010),.42);boom(s,240,Y(960),13)
  def e(): s.rect(0,Y(1168),160,180,p['skyT'],0);s.rays(40,Y(1120),200,16,p['ray1']);cloud(s,50,Y(1130),1,{'a':'#c9cdbd','b':'#0f4a42','c':'#fbf3dd'}[k]);gull(s,30,Y(1090),.9)
  def f(): s.rect(360,Y(1168),160,180,p['skyT'],0);s.rays(470,Y(1120),200,16,p['ray1']);eel(s,474,Y(1120),.6,-1)
  for pts,fn in zip(PLATES,(a,b,c,d,e,f)): clip(pts,fn,2.8)
  return s.svg()
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p;hz=h-120;sky(s,w,h,500,h*.42,28,sea=hz);sun(s,500,212,118)
  if k=='c': chart(s,0,0,w,h,70)
  for x,y,z in((90,90,2),(900,80,2.2),(250,50,1.3),(740,46,1.4),(40,230,1.2),(960,250,1.3)): cloud(s,x,y,z,{'a':'#c9cdbd','b':'#0f4a42','c':'#fbf3dd'}[k],.95)
  if k!='c':
    for x,y,q,r in((150,150,3.4,8),(862,160,3.6,-10)): s.g(f'translate({x},{y}) rotate({r}) scale({q})');bolt(s,.5);s.e()
  for x,y,z in((300,150,1.3),(352,128,.9),(690,140,1.1),(640,118,.8)): gull(s,x,y,z,None if k!='c' else p['ink'])
  s.city(0,w,hz+10,60,170,21,(34,62))
  for x,q in((250,40),(760,46),(430,24)): boom(s,x,hz-60,q)
  crab(s,800,332,1.35,iron=True);s.city(640,960,hz+14,30,70,8,(28,50))
  crane(s,60,hz+8,2);crane(s,952,hz+8,1.7,-1);lighthouse(s,160,hz+12,2,beam=330)
  waves(s,-20,w+40,hz+4,13,62,p['sea2'],h=140);boat(s,610,hz+6,1.5,-1,-6);tram(s,400,hz-34,.9) if False else None
  if k=='a': curl(s,96,hz-10,2.3,p['sea2']);curl(s,930,hz+10,1.9,p['sea'],-1)
  crab(s,262,372,1.72);waves(s,-50,w+60,hz+44,15,76,p['sea'],h=120);boat(s,70,hz+58,1.15,1,7)
  eel(s,492,474,.98);squid(s,612,486,.92);walrus(s,900,496,1.05,-1);mole(s,730,500,.8)
  waves(s,-30,w+60,hz+92,14,84,p['sea2'],h=80)
  title(s,540,{'a':150,'b':160,'c':164}[k],{'a':118,'b':78,'c':104}[k],0)
  if k=='b': rain(s,w,h,260,o=.45)
  return s.svg()
def ramps(k):
  """Two strips, 100 x 700 each: tram and bridge. The entrance is at the bottom."""
  s=A(k,200,700);p=s.p
  for i,(c,c2,t) in enumerate((({'a':'#2f6b86','b':'#0f6b58','c':'#2f7f86'}[k],{'a':'#f3ead2','b':'#d6ff7a','c':'#d5e8e2'}[k],'NIGHT TRAM'),({'a':'#3f4d5c','b':'#1c3f3d','c':'#8b98a0'}[k],{'a':'#f3ead2','b':'#7dffc4','c':'#fbf3dd'}[k],'BRIDGE'))):
    x=i*100;s.d.append(f'<clipPath id="r{i}"><rect x="{x}" y="0" width="100" height="700"/></clipPath>');s.add(f'<g clip-path="url(#r{i})">');s.rect(x,0,100,700,c,0,NS)
    if i==0:
      for j in range(24): s.rect(x+18,j*30+4,64,11,{'a':'#7a4a2c','b':'#26402c','c':'#a8764a'}[k],.8)
      for u in(27,65): s.rect(x+u,0,8,700,{'a':'#dfe6ea','b':'#a8dcc8','c':'#4b5f70'}[k],.8)
      s.g(f'translate({x+50},330) rotate(-90)');tram(s,0,20,.98);s.e()
    else:
      for j in range(12): s.rect(x+46,j*62+8,8,34,c2,0,NS)
      for j,(u,cc) in enumerate(((26,p['hot']),(74,p['cool']),(26,p['trk']),(74,p['pan'] if k!='b' else '#e8fff4'),(26,p['cool']))):
        yy=90+j*108;s.rect(x+u-11,yy,22,44,cc,1.2,'rx="6"');s.rect(x+u-8,yy+8,16,9,'#bfe6ea',.8,'rx="2"');s.rect(x+u-8,yy+28,16,6,'#bfe6ea',.8,'rx="2"')
    s.rect(x,0,8,700,p['hot'] if i==0 else p['trk2'],1);s.rect(x+92,0,8,700,p['hot'] if i==0 else p['trk2'],1)
    for j in range(3): s.path(f'M{x+20},{690-j*34} l30,-26 l30,26 l0,-14 l-30,-26 l-30,26Z',c2,1.2)
    s.rect(x+34,470,32,112,p['ink'],0,'opacity=".7" rx="6"') if False else None
    text(s,x+60,530,t,{'a':25,'b':17,'c':20}[k] if i==0 else {'a':32,'b':22,'c':26}[k],'#fff',-90,p['ink'],.3);s.e()
  return s.svg()
def cap(k):
  s=A(k,200,200);p=s.p;s.ell(100,100,99,99,p['sea2'],0);s.d.append('<clipPath id="cc"><circle cx="100" cy="100" r="97"/></clipPath>');s.add('<g clip-path="url(#cc)">');s.rays(100,100,120,14,p['sea'])
  for i in range(6): R=88-i*13;s.add(f'<path d="M{100+R},100 A{R},{R} 0 1 1 {100+R*math.cos(5.1):.1f},{100+R*math.sin(5.1):.1f}" fill="none" stroke="{p["foam"] if i%2==0 else p["cool"]}" stroke-width="{8-i*.8}" stroke-linecap="round" transform="rotate({i*58} 100 100)"/>')
  s.e();boat(s,100,112,.95,1,-16);arctext(s,100,100,78,'WHIRLPOOL  WHIRLPOOL',{'a':17,'b':11.5,'c':14}[k],'#fff',edge=p['ink'],sp=2);return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p;s.rect(0,0,w,h,p['sea2'] if k!='c' else p['ink'],0);waves(s,-20,w+30,26,9,58,p['sea'] if k!='c' else '#33507a',h=110);waves(s,-50,w+30,74,8,50,p['sea2'] if k!='c' else p['ink'],h=60)
  for x,L in((20,('HOW TO PLAY','Break all windows, then hit the tower.','Both ramps wake a rival at the docks.')),(636,('KING TIDE','Beat four rivals and light five goals.','Then shoot the docks. Hold on!'))):
    s.rect(x,12,292,88,p['pan'],1.2,'rx="6"');s.rect(x+5,17,282,78,'none',.8,f'rx="4" style="stroke:{p["hot"]};stroke-width:2"')
    text(s,x+146,46,L[0],{'a':26,'b':18,'c':21}[k],p['hot']);c={'a':'#16213a','b':'#d8fff0','c':'#1c2f4a'}[k]
    for i,t in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{66+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="{c}">{t}</text>')
  title(s,474,78,{'a':38,'b':22,'c':30}[k],0,False);gull(s,372,26,.7);gull(s,580,24,.6);return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p;sky(s,w,h,w/2,h*1.5,60,sea=64)
  for x,z in((70,.7),(260,.5),(520,.6),(760,.5),(1000,.7)): cloud(s,x,20,z,{'a':'#c9cdbd','b':'#0f4a42','c':'#fbf3dd'}[k],.95)
  s.city(0,w,70,16,44,9,(16,30))
  for x in(190,640,930): boom(s,x,44,13)
  lighthouse(s,90,72,.6,beam=80);lighthouse(s,1080,72,.6,beam=80);crane(s,420,72,.6);crane(s,820,72,.6,-1)
  crab(s,300,52,.4,legs=False);crab(s,730,50,.4,iron=True,legs=False);waves(s,-10,w+20,70,6,34,p['sea'],h=40);boat(s,560,72,.5);boat(s,980,72,.5,-1);squid(s,1010,60,.3) if False else None;eel(s,150,66,.32);return s.svg()
ALL=dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,200,700,1.6),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8))
if __name__=='__main__':
  out=sys.argv[1] if len(sys.argv)>1 else 'svg';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n,(f,w,h,z) in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(f(k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
