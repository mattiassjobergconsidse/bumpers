import base64, json, math, os, random, sys
"""Draws all artwork of Saucer Siege as SVG. See README.md in this folder."""
H=1168;W=514
def f64(n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
FONT={n:f64(n) for n in('bangers','righteous','monoton','bungee')}
HERE=os.path.dirname(os.path.abspath(__file__))
LAMPS=json.load(open(os.path.join(HERE,'../../table.json')))['lamps']
LP={l['id']:l['pos'] for l in LAMPS}
LOOK={
'a':dict(ink='#17100f',sw=2.4,skyT='#c5281f',skyM='#f0641e',skyB='#ffc23a',ray1='#ff8a22',ray2='#e8431d',land='#1d5f73',bld=['#184a63','#23657d','#12384d','#2d7a8c'],win='#ffe27a',beam='#d9ff62',sau='#f4e9cf',sau2='#d23a2a',inv='#58b7a5',inv2='#2c7f78',dog='#e9a45b',pan='#fbe9c0',trk='#ffd23f',trk2='#c5281f',font='bangers',label='bangers',title='#ffe14a',tone=True),
'b':dict(ink='#070816',sw=1.2,skyT='#0a0b2a',skyM='#2a1660',skyB='#a02a7e',ray1='#3a1d78',ray2='#1c1250',land='#0b1030',bld=['#141a48','#1c2460','#0e1236','#27307a'],win='#ffd35c',beam='#6dffb0',sau='#8f9cc9',sau2='#ff4fa3',inv='#7dff9e',inv2='#1f9d6c',dog='#c98a5a',pan='#151a44',trk='#ff9440',trk2='#7a2be0',font='monoton',label='bungee',title='#ff6fc0',tone=False),
'c':dict(ink='none',sw=0,skyT='#f3e4c2',skyM='#f3e4c2',skyB='#f3e4c2',ray1='#f8edd3',ray2='#ecd8ab',land='#1f6f78',bld=['#e4573d','#f2a541','#1f6f78','#2f9c95'],win='#f8edd3',beam='#f9d65c',sau='#27424a',sau2='#e4573d',inv='#ef7d6b',inv2='#c4503f',dog='#b9764a',pan='#27424a',trk='#2f9c95',trk2='#e4573d',font='righteous',label='righteous',title='#e4573d',tone=False)}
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
    for i in range(n):
      a=a0+2*math.pi*i/n;b=a+math.pi/n
      s.add(f'<polygon points="{cx},{cy} {cx+r*math.cos(a):.1f},{cy+r*math.sin(a):.1f} {cx+r*math.cos(b):.1f},{cy+r*math.sin(b):.1f}" fill="{c1}"/>')
  def burst(s,x,y,r,n,c,m=1,inner=.55,rot=0):
    pts=[]
    for i in range(2*n):
      q=r*(1 if i%2==0 else inner)*(s.r.uniform(.85,1.1) if s.k!='c' else 1);a=rot+math.pi*i/n;pts.append((x+q*math.cos(a),y+q*math.sin(a)))
    s.poly(pts,c,m)
  def saucer(s,x,y,z,rot=0,beam=0,bw=1.0):
    p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})')
    if beam:
      f=s.grad([(0,p['beam'],.9),(1,p['beam'],.12 if s.k!='c' else .45)])
      s.add(f'<polygon points="-13,6 13,6 {40*bw},{beam/z} {-40*bw},{beam/z}" fill="{f}"/>')
    s.ell(0,7,16,5,p['beam'],.8/z**.5)
    s.path('M-50,0 C-34,-14 34,-14 50,0 C34,14 -34,14 -50,0Z',p['sau'],1/z**.5)
    s.path('M-50,0 C-30,6 30,6 50,0 C34,14 -34,14 -50,0Z',p['sau2'],1/z**.5)
    s.path('M-20,-9 C-20,-34 20,-34 20,-9 C10,-5 -10,-5 -20,-9Z',p['beam'] if s.k!='a' else '#8fe0d0',1/z**.5)
    s.path('M-20,-9 C-20,-34 20,-34 20,-9 C10,-5 -10,-5 -20,-9Z',s.sheen(0,.45),0,'style="stroke:none"')
    if s.k!='c': s.path('M-13,-14 C-13,-24 -7,-27 -2,-28','none',1,'style="stroke:#fff;stroke-opacity:.85;stroke-width:2.4"')
    for i in range(-3,4): s.ell(i*12.5,5.2-abs(i)*1.1,2.7,2.3,p['win'],.5/z**.5)
    s.path('M-50,0 C-34,-14 34,-14 50,0 C34,14 -34,14 -50,0Z',s.sheen(0,.3),0,'style="stroke:none"')
    s.e()
  def invader(s,x,y,z,flip=1,claw=True):
    # our own creature: snail eyes, one big grin, frilly collar, three-finger mitts
    p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');m=1/z**.6;q='#fff6d8'
    if claw:
      for sx in(-1,1):
        s.path(f'M{sx*20},34 C{sx*46},30 {sx*50},8 {sx*42},-6 C{sx*52},-10 {sx*52},-22 {sx*45},-22 C{sx*43},-30 {sx*34},-29 {sx*34},-21 C{sx*26},-24 {sx*22},-14 {sx*30},-7 C{sx*34},8 {sx*28},18 {sx*12},22Z',p['inv'],m)
    s.path('M-30,64 C-34,30 -22,18 0,18 C22,18 34,30 30,64Z',p['inv2'],m)
    s.poly([(-26,24),(-18,34),(-11,26),(-4,36),(4,26),(11,36),(18,26),(26,34),(22,16),(-22,16)],p['sau2'],m)
    for sx,h in((-1,-44),(1,-50)):
      s.path(f'M{sx*8},-14 C{sx*8},-26 {sx*16},-30 {sx*15},{h+8}','none',m,f'style="stroke:{p["ink"] if s.p["sw"] else p["inv2"]};stroke-width:{9 if s.p["sw"] else 6}"')
      if s.p['sw']: s.path(f'M{sx*8},-14 C{sx*8},-26 {sx*16},-30 {sx*15},{h+8}','none',m,f'style="stroke:{p["inv"]};stroke-width:5"')
    s.path('M-27,4 C-31,-22 -12,-24 0,-24 C12,-24 31,-22 27,4 C25,25 12,28 0,28 C-12,28 -25,25 -27,4Z',p['inv'],m)
    s.path('M-27,4 C-31,-22 -12,-24 0,-24 C12,-24 31,-22 27,4 C25,25 12,28 0,28 C-12,28 -25,25 -27,4Z',s.sheen(0,.28),0,'style="stroke:none"')
    for a,b,r in((-18,-10,3),(-12,-16,2),(17,-12,3.4),(20,-3,2)): s.ell(a,b,r,r*.8,p['inv2'],0,'style="stroke:none"')
    s.path('M-20,3 C-8,9 10,8 21,0 C20,18 8,22 0,22 C-10,22 -18,16 -20,3Z','#3a0d18' if s.k!='c' else p['pan'],m)
    for i in range(-2,3): s.poly([(i*7-3.4,6.6-abs(i)*1.2),(i*7+3.4,6.6-abs(i)*1.2),(i*7,12.6)],q,m*.5)
    s.path('M-9,20 C-5,14 7,14 10,19 C4,22 -4,22 -9,20Z',p['sau2'],m*.6)
    for sx,h in((-1,-44),(1,-50)):
      s.ell(sx*15,h,10.5,11,q,m);s.ell(sx*15+3,h+2,4.6,5.6,p['sau2'],m*.6);s.ell(sx*15+4,h+2,2.1,2.8,'#120a10',0,'style="stroke:none"');s.ell(sx*15+1,h-2,1.5,1.7,'#fff',0,'style="stroke:none"')
      s.path(f'M{sx*15-11},{h-4} C{sx*15-7},{h-14} {sx*15+7},{h-14} {sx*15+11},{h-3 if sx<0 else h-6} C{sx*15+4},{h-8} {sx*15-4},{h-8} {sx*15-11},{h-4}Z',p['inv2'],m*.8)
    s.e()
  def dog(s,x,y,z,flip=1):
    p=s.p;s.g(f'translate({x},{y}) scale({z*flip},{z})');m=1/z**.6;cr='#fff3dc'
    s.path('M-27,66 C-30,34 -18,24 0,24 C18,24 30,34 27,66Z',p['trk2'],m)
    s.path('M-20,30 C-8,42 10,42 21,29 L24,37 C10,50 -10,50 -23,38Z',p['trk'],m)
    s.path('M20,36 C34,34 42,44 48,40 C44,50 32,50 22,44Z',p['trk'],m)
    s.path('M-20,-18 C-38,-22 -42,2 -34,18 C-26,16 -20,4 -17,-6Z','#7a4a2c',m);s.path('M20,-18 C38,-22 42,2 34,18 C26,16 20,4 17,-6Z','#7a4a2c',m)
    s.path('M-24,-4 C-26,-26 -12,-34 0,-34 C12,-34 26,-26 24,-4 C24,18 12,30 0,30 C-12,30 -24,18 -24,-4Z',p['dog'],m)
    s.path('M-5,-33 C-3,-20 -8,-8 -14,4 C-18,18 -8,29 0,29 C8,29 18,18 14,4 C8,-8 3,-20 5,-33Z',cr,m*.5)
    s.path('M-25,-14 C-26,-30 -12,-39 0,-39 C12,-39 26,-30 25,-14 C12,-20 -12,-20 -25,-14Z',p['trk2'],m)
    s.path('M-26,-12 L26,-12 L25,-3 L-25,-3Z','#3a2a22',m*.7)
    for sx in(-1,1): s.ell(sx*10.5,-7,9.5,8.5,'#cfeff2' if s.k!='b' else '#8fe9ff',m);s.ell(sx*10.5+1,-6,3.3,4,'#1a1210',0,'style="stroke:none"');s.path(f'M{sx*10.5-6},-10 l5,-3','none',m,'style="stroke:#fff;stroke-width:2"')
    s.ell(0,7,6,4.4,'#241512',m);s.path('M0,11 C0,18 -8,19 -11,15 M0,11 C0,18 8,19 11,15','none',m)
    s.path('M-3,18 C-3,27 5,27 5,17Z','#e8636b',m*.7);s.e()
  def van(s,x,y,z,rot=0):
    p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})');m=1/z**.6
    s.path('M-34,10 L-34,-20 L10,-20 L10,-14 L24,-14 L34,0 L34,10Z',p['pan'] if s.k=='a' else '#f8edd3',m);s.path('M-34,2 L34,2 L34,10 L-34,10Z',p['trk2'],m);s.path('M13,-11 L22,-11 L29,0 L13,0Z','#8fd6e0',m*.8);s.rect(-27,-14,28,11,'#8fd6e0',m*.8)
    for i in range(5): s.rect(-30+i*7,-17,7,5,p['trk2'] if i%2==0 else '#fff',m*.5)
    s.path('M-16,-22 L-8,-42 L0,-22Z','#e0a052',m);s.ell(-8,-43,9,8,'#ff9fb8',m);s.ell(-8,-51,3,3,p['trk2'],m*.6)
    for q in(-20,20): s.ell(q,11,7,7,'#201a1c',m);s.ell(q,11,3,3,'#cfd3d6',m*.5)
    s.e()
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
def title(s,x,y,size,rot=0,two=True):
  p=s.p;L=['SAUCER','SIEGE'] if two else ['SAUCER SIEGE']
  for i,t in enumerate(L):
    yy=y+i*size*(.86 if s.k!='b' else 1.02);b=f'x="{x}" y="{yy}" text-anchor="middle" font-family="{p["font"]}" font-size="{size}" transform="rotate({rot} {x} {y})"'
    if s.k=='a':
      f=s.grad([(0,'#fff6a0',1),(.55,'#ffd21f',1),(1,'#ff7a1a',1)])
      s.add(f'<text {b} dx="{size*.05}" dy="{size*.06}" fill="#5a0d10" stroke="#17100f" stroke-width="{size*.2}" stroke-linejoin="round">{t}</text><text {b} fill="#fff" stroke="#17100f" stroke-width="{size*.13}" stroke-linejoin="round">{t}</text><text {b} fill="{f}">{t}</text>')
    elif s.k=='b':
      s.d.append('<filter id="gl" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>') if i==0 else None
      c=p['title'] if i==0 else '#6dffb0'
      s.add(f'<text {b} fill="{c}" filter="url(#gl)" opacity=".95">{t}</text><text {b} fill="{c}" filter="url(#gl)" opacity=".6">{t}</text><text {b} fill="#fff">{t}</text><text {b} fill="{c}" opacity=".55">{t}</text>')
    else: s.add(f'<text {b} fill="{p["title"] if i==0 else p["land"]}">{t}</text>')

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
def car(s,x,y,z,rot,c,flip=1):
  m=1/z**.6;s.g(f'translate({x},{y}) rotate({rot}) scale({z*flip},{z})')
  if s.k!='c': s.ell(0,9,24,3,'#000',0,'opacity=".28" style="stroke:none"')
  s.path('M-24,6 L-25,-2 C-24,-6 -16,-7 -13,-7 L-8,-15 L8,-15 L14,-7 C20,-7 24,-4 25,0 L25,6Z',c,m)
  s.path('M-9,-7 L-6,-13 L-1,-13 L-1,-7Z M1,-7 L1,-13 L7,-13 L11,-7Z','#bfe6ea',m*.6)
  s.path('M-25,-2 L-30,-7 L-24,-5Z',s.p['trk2'],m*.6);s.ell(24,-1,2,2.2,s.p['win'],m*.5);s.rect(-24,1,48,2,'#fff',0,'opacity=".7" style="stroke:none"')
  for q in(-14,14): s.ell(q,6,5,5,'#1c1618',m);s.ell(q,6,2.2,2.2,'#d9dde0',0,'style="stroke:none"')
  s.e()
def tank(s,x,y,z,flip=1):
  m=1/z**.6;c={'a':'#6f8a3c','b':'#3c4a8f','c':'#2f9c95'}[s.k];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M6,-14 L36,-30 L38,-26 L10,-9Z',c,m);s.path('M-14,-6 L-10,-18 L8,-18 L13,-6Z',c,m);s.path('M-28,-6 L26,-6 L32,2 L-32,2Z',c,m);s.path('M-32,2 L32,2 L25,12 L-25,12Z','#2a2422',m)
  for q in(-20,-10,0,10,20): s.ell(q,7,3.6,3.6,'#b9b2a4',m*.5)
  s.burst(-3,-12,3.6,5,'#fff',0,.45,-math.pi/2);s.e()
def tower(s,x,y,z):
  c=s.p['sau2'];s.g(f'translate({x},{y}) scale({z})')
  for a,b in((-9,-7),(9,7),(-3,-2),(3,2)): s.add(f'<line x1="{a}" y1="0" x2="{b}" y2="-24" stroke="{s.p["ink"] if s.p["sw"] else s.p["land"]}" stroke-width="2"/>')
  s.path('M-11,-24 L-11,-40 L11,-40 L11,-24Z',c);s.path('M-13,-40 L0,-51 L13,-40Z',s.p['trk']);s.e()
def light(s,x,y,a,l,w):
  f=s.grad([(0,s.p['win'],.75),(1,s.p['win'],0)],0,1,0,0);s.g(f'translate({x},{y}) rotate({a})');s.add(f'<polygon points="-2,0 2,0 {w},{-l} {-w},{-l}" fill="{f}"/>');s.e()
def atom(s,x,y,r):
  for a in(0,60,120): s.add(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.36}" fill="none" stroke="{s.p["land"]}" stroke-width="{r*.07:.1f}" transform="rotate({a} {x} {y})"/>')
  s.ell(x,y,r*.17,r*.17,s.p['sau2'])
  for a in(20,140,260): q=math.radians(a);s.ell(x+r*.86*math.cos(q),y+r*.5*math.sin(q),r*.08,r*.08,s.p['trk'])
def spark(s,x,y,r,c):
  s.add(f'<path d="M{x},{y-r} Q{x},{y} {x+r*.62},{y} Q{x},{y} {x},{y+r} Q{x},{y} {x-r*.62},{y} Q{x},{y} {x},{y-r}Z" fill="{c}"/>')
def rocket(s,x,y,z,rot):
  m=1/z**.6;p=s.p;s.g(f'translate({x},{y}) rotate({rot}) scale({z})')
  s.path('M-6,22 C-9,34 -3,36 0,48 C3,36 9,34 6,22Z','#ffb52e',m);s.path('M-9,10 L-19,26 L-7,22Z M9,10 L19,26 L7,22Z',p['sau2'],m);s.path('M0,-34 C12,-18 12,8 7,23 L-7,23 C-12,8 -12,-18 0,-34Z',p['pan'] if s.k=='a' else '#f8edd3',m);s.path('M0,-34 C6,-26 8.5,-19 9.4,-12 L-9.4,-12 C-8.5,-19 -6,-26 0,-34Z',p['sau2'],m);s.ell(0,0,4.6,4.6,'#8fd6e0',m*.8);s.e()
def crater(s,x,y,r):
  s.ell(x,y,r,r*.92,{'a':'#5a1a14','b':'#05061a','c':'#e4573d'}[s.k]);s.ell(x,y,r*.74,r*.68,{'a':'#2b0d0c','b':'#000008','c':'#27424a'}[s.k],.7)
  for i in range(7):
    a=i*.9+.3;s.add(f'<path d="M{x+r*.95*math.cos(a):.1f},{y+r*.9*math.sin(a):.1f} l{r*.34*math.cos(a+.3):.1f},{r*.34*math.sin(a+.3):.1f} l{r*.28*math.cos(a-.4):.1f},{r*.28*math.sin(a-.4):.1f}" fill="none" stroke="{s.p["ink"] if s.p["sw"] else s.p["land"]}" stroke-width="1.8"/>')
def sky(s,w,h,cx,cy,n,seed=3):
  p=s.p;k=s.k
  s.rect(0,0,w,h,s.grad([(0,p['skyT'],1),(.42,p['skyM'],1),(.66 if h>w else .85,p['skyB'],1),(1,p['skyM'] if h>w else p['skyB'],1)]),0,'style="stroke:none"')
  s.add('<g opacity=".8">' if k!='c' else '<g>');s.rays(cx,cy,max(w,h)*1.25,n,p['ray1'] if k!='c' else p['ray2'],a0=.05);s.e()
  r=random.Random(seed)
  if k=='b':
    for _ in range(int(w*h/2100)):
      x,y=r.uniform(0,w),r.uniform(0,h*.66);s.add(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r.choice((.5,.8,1.4))}" fill="{r.choice(("#fff","#bfe9ff","#ffd3ee"))}" opacity="{r.uniform(.3,1):.2f}"/>')
    for _ in range(int(w*h/42000)): spark(s,r.uniform(0,w),r.uniform(0,h*.6),r.uniform(4,8),'#fff')
  if p['tone']: s.add(f'<rect width="{w}" height="{h}" fill="url(#dot)" mask="url(#dm)" opacity=".55"/>')
def cloud(s,x,y,z,c,o=1):
  s.g(f'translate({x},{y}) scale({z})');s.path('M-42,10 C-56,8 -52,-10 -36,-8 C-36,-24 -12,-28 -6,-14 C4,-28 28,-22 26,-6 C44,-10 52,8 38,10Z',c,1/z**.6,f'opacity="{o}"');s.e()
def moon(s,x,y,r):
  s.ell(x,y,r*1.5,r*1.5,s.grad([(0,'#ffd9a8',.55),(1,'#ff7ac0',0)],rad=True),0,'style="stroke:none"')
  s.ell(x,y,r,r,s.grad([(0,'#fff0c9',1),(.7,'#ffb27a',1),(1,'#e2598c',1)],rad=True),0,'style="stroke:none"')
  for a,b,c in((-.35,-.3,.2),(.3,.1,.27),(-.15,.45,.15),(.38,-.45,.11)): s.ell(x+a*r,y+b*r,c*r,c*r*.9,'#d9718a',0,'opacity=".4" style="stroke:none"')
def fire(s,x,y,q,m=1):
  k=s.k
  if k=='c': s.burst(x,y,q*1.1,12,s.p['trk'],0,.45);s.burst(x,y,q*.62,9,s.p['sau2'],0,.5);return
  s.burst(x,y,q*1.35,12,'#ff7a1a' if k=='a' else '#ff4fa3',m);s.burst(x,y,q*.95,10,'#ffd23f' if k=='a' else '#ffb35c',.8*m);s.burst(x,y,q*.5,9,'#fff6c8',.6*m)

TRACKS=[('SEARCHLIGHT',[(33,836),(40,790),(62,709),(82,633),(98,570)],9.5,(41,783),(60,712)),('SKY HOOK',[(98,794),(107,729),(124,680),(148,588),(166,505)],10.5,(110,716),(133,645)),('LOCK',[(144,818),(155,775),(174,720),(187,648),(196,585)],0,None,None),('ROCKET ROAD',[(389,794),(371,722),(350,611),(328,521),(318,480)],10,(367,706),(353,626)),('THUNDER RUN',[(446,804),(436,752),(418,674),(396,603),(384,565)],9.5,(434,738),(421,688))]
def playfield(k):
  s=A(k);p=s.p;Y=y_;ink=p['ink'] if p['sw'] else p['land']
  sky(s,W,H,249,Y(900),30)
  # shock rings around the mothership
  for i,r in enumerate((62,84,108,136,168)): s.add(f'<circle cx="249" cy="{Y(930)}" r="{r}" fill="none" stroke="{p["beam"] if k!="c" else p["sau2"]}" stroke-width="{5-i*.8:.1f}" opacity="{.75-i*.12:.2f}"/>')
  if k=='a':
    for x,y,z in((60,1040,.8),(430,960,.7),(38,900,.6)): cloud(s,x,Y(y),z,'#ffcf6a')
  if k=='b': moon(s,122,Y(655),50)
  if k=='c':
    for x,y,q in((66,1050,28),(420,960,24)): atom(s,x,Y(y),q)
    r=random.Random(5)
    for x,y,q in((60,960,18),(438,1050,16),(300,744,12),(214,770,9),(420,560,12),(130,470,8)):
      for i in range(8): a=math.pi*i/8;s.add(f'<line x1="{x-q*math.cos(a):.1f}" y1="{Y(y)-q*math.sin(a):.1f}" x2="{x+q*math.cos(a):.1f}" y2="{Y(y)+q*math.sin(a):.1f}" stroke="{p["sau2"] if i%2 else p["bld"][3]}" stroke-width="1.6"/>')
      s.ell(x,Y(y),q*.18,q*.18,p['trk'])
  s.saucer(120,Y(985),1.0,-14);s.saucer(405,Y(1085),.8,10);s.saucer(60,Y(1110),.55,-20);s.saucer(210,Y(1125),.5,6)
  rocket(s,442,Y(930),.8,24);rocket(s,32,Y(940),.62,-14)
  # glow under the jets
  for x,y in((318,995),(404,1022),(384,948)): fire(s,x,Y(y),30)
  # beam from the saucer hole to the street
  f=s.grad([(0,p['beam'],.95),(.75,p['beam'],.4 if k!='c' else .9),(1,p['beam'],.05 if k!='c' else .9)])
  s.add(f'<polygon points="212,{Y(845)} 286,{Y(845)} 342,{Y(450)} 156,{Y(450)}" fill="{f}"/>')
  for i in range(9):
    yy=Y(830-i*43);w=37+i*7.5;s.add(f'<ellipse cx="249" cy="{yy}" rx="{w}" ry="{w*.16:.1f}" fill="none" stroke="{"#fff" if k!="c" else p["trk"]}" stroke-width="1.6" opacity="{.6-i*.05:.2f}"/>')
  if k!='b': s.add(f'<path d="M212,{Y(845)} L156,{Y(450)} M286,{Y(845)} L342,{Y(450)}" stroke="{ink}" stroke-width="2.2" fill="none"/>')
  crater(s,250,Y(918),30)
  # shot tracks
  tr={'a':'#fbe9c0','b':'#2c1b7c','c':'#fff8e6'}[k];edge={'a':'#17100f','b':'#ff4fa3','c':'#1f6f78'}[k];chev={'a':'#f4b942','b':'#5a34d6','c':'#f2a541'}[k]
  # wider letters need a smaller size to fit between the lamps
  fit={'a':1,'b':.68,'c':.8}[k]
  for name,pts,size,a,b in TRACKS+[('',[(345,812),(333,762),(313,674),(306,640)],0,None,None)]:
    d='M'+' L'.join(f'{x},{Y(y)}' for x,y in pts);fill=tr if name else p['trk']
    s.add(f'<path d="{d}" fill="none" stroke="{edge}" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{fill}" stroke-width="25" stroke-linejoin="round" stroke-linecap="round" {"" if name or k!="b" else 'opacity=".75"'}/><path d="{d}" fill="none" stroke="{ {"a":"#e0862a","b":"#7d5cff","c":"#e9cf98"}[k]}" stroke-width="20.5" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/><path d="{d}" fill="none" stroke="{fill}" stroke-width="18.5" stroke-linejoin="round" stroke-linecap="round"/>')
    # chevrons at the player's end
    (x0,y0),(x1,y1)=pts[-1],pts[-2];l=math.hypot(x1-x0,y1-y0);ux,uy=(x1-x0)/l,(y1-y0)/l
    for i in range(3):
      cx,cy=x0+ux*(i*8-3),y0+uy*(i*8-3);nx,ny=-uy,ux
      s.add(f'<path d="M{cx+nx*8-ux*4:.1f},{Y(cy+ny*8-uy*4):.1f} L{cx+ux*4:.1f},{Y(cy+uy*4):.1f} L{cx-nx*8-ux*4:.1f},{Y(cy-ny*8-uy*4):.1f}" fill="none" stroke="{chev}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>')
    if a:
      size*=fit
      mx,my=(a[0]+b[0])/2,(a[1]+b[1])/2;ang=math.degrees(math.atan2(a[1]-b[1],a[0]-b[0]));rot=-ang if a[0]>=b[0] else -ang
      n=(math.sin(math.radians(ang)),-math.cos(math.radians(ang)))
      text(s,mx+n[0]*size*.36,Y(my+n[1]*size*.36),name,size,{'a':'#c5281f','b':'#fff','c':'#1f6f78'}[k],rot,sp=.4)
  # street, city and battle
  base=Y(392)
  for x,a in((104,-24),(360,22),(150,-8),(330,9)):
    if k!='c': light(s,x,base-10,a,150,17)
  fire(s,114,Y(474),25);fire(s,356,Y(466),27)
  s.city(94,372,base,26,74,11);tower(s,122,base-46,.5);tower(s,336,base-44,.5)
  if k=='b':
    text(s,176,base-26,'DINER',8,'#ff4fa3',-90,font='bungee');text(s,296,base-24,'HOTEL',8,'#6dffb0',-90,font='bungee')
  if k=='a': text(s,114,Y(472),'POW!',18,'#c5281f',-12,'#fff8d8');text(s,357,Y(470),'ZAP!',18,'#c5281f',10,'#fff8d8')
  s.rect(88,base,290,14,{'a':'#3a2c2a','b':'#0a0c26','c':'#27424a'}[k],1)
  for i in range(12): s.rect(94+i*24.5,base+6,11,1.8,p['win'],0,'style="stroke:none"')
  for x,c,fl in((132,p['sau2'],1),(178,p['trk'],1),(286,p['inv'],-1),(330,p['sau2'],-1)): car(s,x,base+3,.36,0,c,fl)
  tank(s,232,base+3,.5)
  s.saucer(172,Y(520),.62,-8,86,.8);s.saucer(318,Y(500),.52,9,76,.8);s.van(232,Y(503),.56,-16)
  # ring with the six goals
  cx,cy=232,Y(272);R1={'a':'#1d5f73','b':'#0d1238','c':'#1f6f78'}[k];R2={'a':'#fbe9c0','b':'#1a2160','c':'#f3e4c2'}[k]
  s.ell(cx,cy,113,113,p['sau2'],1.3);s.ell(cx,cy,109,109,R1,.8);s.ell(cx,cy,101,101,R2,.8)
  s.d.append(f'<clipPath id="pc"><circle cx="{cx}" cy="{cy}" r="100"/></clipPath>');s.add('<g clip-path="url(#pc)">')
  s.rays(cx,cy,130,18,{'a':'#ffd98a','b':'#263088','c':'#ecd8ab'}[k],a0=.1);s.e()
  for i in range(36): a=math.pi*2*i/36;s.ell(cx+105*math.cos(a),cy+105*math.sin(a),1.8,1.8,p['win'],0,'style="stroke:none"')
  for t,o in(('LIGHT ALL SIX','25%'),('THEN THE SCOOP','76%')): arctext(s,cx,cy,79,t,{'a':10,'b':7.2,'c':8.2}[k],{'a':'#8d1d1a','b':'#6dffb0','c':'#1f6f78'}[k],True,sp=.5,at=o)
  s.ell(cx,cy,60,60,ink,0);s.ell(cx,cy,57,57,p['sau2'],1);s.ell(cx,cy,49,49,{'a':'#f0641e','b':'#3d1f8e','c':'#f2a541'}[k],.8)
  s.d.append(f'<clipPath id="pd"><circle cx="{cx}" cy="{cy}" r="48"/></clipPath>');s.add('<g clip-path="url(#pd)">');s.rays(cx,cy+20,80,14,{'a':'#ff8a22','b':'#5630b8','c':'#f6bd68'}[k]);s.invader(cx,Y(243),.52);s.e()
  # apron fields: traffic trying to leave town
  c1,c2={'a':('#c5281f','#ffc23a'),'b':('#26114f','#ff4fa3'),'c':('#1f6f78','#f2a541')}[k];road={'a':'#3a2c2a','b':'#0a0c26','c':'#27424a'}[k]
  for m in(0,1):
    X=(lambda x:x) if not m else (lambda x:465-x);o=0 if not m else 474
    s.poly([(o,Y(272)),(X(38),Y(272)),(X(140),Y(212)),(X(188),Y(100)),(X(188),Y(40)),(o,Y(40))],c1,1)
    s.poly([(o,Y(262)),(X(36),Y(262)),(X(140),Y(200)),(X(160),Y(150)),(X(158),Y(128)),(X(4),Y(236)),(o,Y(236))],road,.9)
    s.add(f'<path d="M{X(8)},{Y(248)} L{X(38)},{Y(244)} L{X(150)},{Y(166)}" fill="none" stroke="{p["win"]}" stroke-width="2" stroke-dasharray="9 7"/>')
    for i,(x,yv) in enumerate(((24,248),(62,228),(98,203),(132,179))): car(s,X(x),Y(yv)-3,.62,(12 if i==0 else 34)*(1 if not m else -1),[p['trk'],p['inv'],p['pan'] if k!='b' else '#8f9cc9',p['sau2'] if k!='a' else '#f0641e'][(i+m)%4],1 if not m else -1)
    for i in range(6):
      x,yv=16+i*27,192-i*18.5;s.poly([(X(x-7),Y(yv)),(X(x+4),Y(yv+6)),(X(x+9),Y(yv-8)),(X(x-2),Y(yv-14))],c2,.7)
    text(s,X(66),Y(92),['WATCH','LOOK'][m],15,c2,0);text(s,X(66),Y(76),['THE TARGETS','BEHIND YOU'][m],10,{'a':'#fbe9c0','b':'#fff','c':'#f8edd3'}[k],0)
  s.burst(231,Y(150),66,14,p['sau2'],1,.6);s.burst(231,Y(150),50,14,c2,1,.7,.13);s.ell(231,Y(154),30,30,{'a':'#17100f','b':'#04050f','c':'#27424a'}[k],0)
  arctext(s,231,Y(154),20.5,'SHOOT',8.6,'#fff',sp=1.4);arctext(s,231,Y(154),27,'AGAIN',8.6,'#fff',True,sp=1.4)
  # bottom lanes
  for i,(a,b) in enumerate(((7,35),(41,74),(391,424),(430,471))):
    s.rect(a,Y(402),b-a,122,{'a':'#ffc23a','b':'#1b1450','c':'#ecd8ab'}[k],.9);m=(a+b)/2
    for j in range(3): s.add(f'<path d="M{m-8},{Y(312-j*8)} l8,6 l8,-6" fill="none" stroke="{ {"a":"#c5281f","b":"#ff4fa3","c":"#e4573d"}[k]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')
    text(s,m,Y(388),'LUCK',9,{'a':'#c5281f','b':'#6dffb0','c':'#1f6f78'}[k])
  # words by the targets and the top lanes
  lab={'a':'#fff8d8','b':'#fff','c':'#e4573d'}[k];le=ink if k!='c' else None
  text(s,340,Y(1132),'SKILL SHOT',11,lab,0,le)
  text(s,249,Y(746),'SAUCER RAID',11,{'a':'#c5281f','b':'#04120c','c':'#1f6f78'}[k],0,{'a':'#fff8d8','b':None,'c':'#fff8e6'}[k]);text(s,249,Y(796),'BREAK THE SHIELD',7.6,{'a':'#17100f','b':'#04120c','c':'#1f6f78'}[k])
  r=random.Random(12)
  for _ in range(26):
    x,yv=r.uniform(20,450),r.uniform(560,830)
    if all(math.hypot(x-l['pos'][0],yv-l['pos'][1])>24 for l in LAMPS) and not 190<x<310: spark(s,x,Y(yv),r.uniform(3,6.5),{'a':'#fff6c8','b':'#bfe9ff','c':p['trk']}[k])
  # a printed ring round every lamp
  for l in LAMPS:
    x,yv=l['pos'];z=l['size'];c={'a':'#17100f','b':'#04050f','c':'#27424a'}[k];o={'a':'#d23a2a','b':'#8f6bff','c':'#e4573d'}[k];w='#fff8d8' if k!='b' else '#6dffb0'
    if l.get('shape')in(None,'round'): s.add(f'<circle cx="{x}" cy="{Y(yv)}" r="{z+5.2}" fill="{c}"/><circle cx="{x}" cy="{Y(yv)}" r="{z+4}" fill="{o}"/><circle cx="{x}" cy="{Y(yv)}" r="{z+2.4}" fill="{w}"/><circle cx="{x}" cy="{Y(yv)}" r="{z+1.2}" fill="{c}"/>')
    elif l['shape']=='bar': h=min(9,z*.62);s.add(f'<g transform="rotate({l.get("angle",0)} {x} {Y(yv)})"><rect x="{x-z-4.4}" y="{Y(yv)-h-4.4}" width="{2*z+8.8}" height="{2*h+8.8}" rx="5" fill="{o}" stroke="{c}" stroke-width="1.6"/><rect x="{x-z-2}" y="{Y(yv)-h-2}" width="{2*z+4}" height="{2*h+4}" rx="2.5" fill="{c}"/></g>')
    else: s.add(f'<g transform="rotate({l.get("angle",0)} {x} {Y(yv)})" stroke-linejoin="round"><polygon points="{x},{Y(yv)-z*1.35} {x+z*.95},{Y(yv)+z*.8} {x-z*.95},{Y(yv)+z*.8}" fill="{o}" stroke="{c}" stroke-width="10.5"/><polygon points="{x},{Y(yv)-z*1.35} {x+z*.95},{Y(yv)+z*.8} {x-z*.95},{Y(yv)+z*.8}" fill="{o}" stroke="{o}" stroke-width="7.6"/><polygon points="{x},{Y(yv)-z*1.35} {x+z*.95},{Y(yv)+z*.8} {x-z*.95},{Y(yv)+z*.8}" fill="{c}" stroke="{c}" stroke-width="3"/></g>')
  # launch lane
  s.rect(474,0,40,H,{'a':'#b9803f','b':'#231a4e','c':'#c99a62'}[k],0)
  r=random.Random(8)
  for i in range(13): x=476+i*3;s.add(f'<path d="M{x},0 C{x+r.uniform(-2,2):.1f},{H*.3:.0f} {x+r.uniform(-2,2):.1f},{H*.7:.0f} {x},{H}" fill="none" stroke="#000" stroke-opacity="{r.uniform(.06,.2):.2f}" stroke-width="{r.uniform(.6,1.6):.1f}"/>')
  for i in range(9): yv=250+i*70;s.add(f'<path d="M484,{Y(yv)} l9.5,-9 l9.5,9" fill="none" stroke="{c2}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>')
  text(s,497,Y(150),'LAUNCH',13,{'a':'#fff8d8','b':'#fff','c':'#fff8e6'}[k],-90,ink)
  return s.svg()
def plastics(k):
  s=A(k);p=s.p;Y=y_
  bg={'a':'#1d5f73','b':'#1a1050','c':'#2f9c95'}[k];b2={'a':'#ffc23a','b':'#ff4fa3','c':'#f2a541'}[k];ry=b2 if k!='b' else '#3b1f8e'
  s.rect(0,0,W,H,bg,0)
  s.rays(98,Y(330),150,16,ry);s.rays(370,Y(330),130,16,ry)
  s.invader(98,Y(322),.62,1,False);s.dog(368,Y(322),.6,-1)
  def frame(pts,w=4.4):
    q=' '.join(f'{x},{Y(y)}' for x,y in pts)
    s.add(f'<polygon points="{q}" fill="none" stroke="{p["ink"] if p["sw"] else p["land"]}" stroke-width="{w*2}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{b2}" stroke-width="{w*1.4}" stroke-linejoin="round"/>')
  frame([(78,398),(134,274),(77,310)]);frame([(387,398),(331,274),(388,310)])
  # beside the loops
  for x,fl in((30,1),(444,-1)):
    s.rect(x-44,Y(790),96,352,s.grad([(0,p['skyT'],1),(1,p['skyB'],1)]) if k!='c' else p['ray2'],0);s.rays(x,Y(610),260,22,p['ray1'] if k!='c' else p['ray1'])
    fire(s,x+4*fl,Y(560),21);s.saucer(x+2*fl,Y(612),.5,-12*fl,64,.7);s.saucer(x-8*fl,Y(684),.3,8*fl)
    s.city(x-40,x+44,Y(470),24,56,int(x),(11,17));tank(s,x+4,Y(478),.42,fl)
    text(s,x+(-15 if fl>0 else 17),Y(662),'RUN!',13,p['title'] if k!='b' else '#6dffb0',-78*fl,p['ink'] if p['sw'] else '#fff8e6')
  frame([(4,440),(50,477),(68,570),(36,628),(12,770),(4,770)],3.4);frame([(472,448),(419,499),(406,571),(431,642),(464,760),(472,760)],3.4)
  # corners at the back, plates beside the saucer
  for pts,cx,cy in(([(4,1000),(4,1164),(150,1164),(60,1110)],45,1125),([(510,1000),(510,1164),(370,1164),(456,1106)],470,1125)):
    s.d.append(f'<clipPath id="k{cx}"><polygon points="{" ".join(f"{x},{Y(y)}" for x,y in pts)}"/></clipPath>');s.add(f'<g clip-path="url(#k{cx})">');s.rect(cx-60,Y(1168),130,180,p['skyM'] if k!='c' else p['ray2'],0);s.rays(cx,Y(cy),200,16,p['ray1']);s.saucer(cx,Y(cy)+6,.62,0);s.e();frame(pts,3)
  for x0,x1,fl in((160,226,1),(273,334,-1)):
    cx=(x0+x1)/2;s.rect(x0,Y(945),x1-x0,100,p['sau2'],0);s.rays(cx,Y(880),90,14,{'a':'#f0641e','b':'#ff86c2','c':'#ef7d6b'}[k])
    for i in range(3): s.path(f'M{cx-14},{Y(908-i*13)} l14,-9 l14,9','none',1,f'style="stroke:{p["trk"]};stroke-width:4"')
  frame([(178,850),(202,850),(226,902),(226,938),(178,938)],2.6);frame([(298,850),(322,850),(330,884),(330,904),(273,928),(273,902)],2.6)
  return s.svg()
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p;sky(s,w,h,w*.5,h*.34,26)
  if k=='a':
    for x,y,z in((60,250,1.3),(930,290,1.5),(330,235,.8),(700,330,.9)): cloud(s,x,y,z,'#ffcf6a')
  if k=='b': moon(s,500,215,120)
  if k=='c':
    atom(s,70,300,48);atom(s,930,300,44)
    for x,y,q in((90,92,40),(925,96,36),(330,330,22),(690,318,24)):
      for i in range(8): a=math.pi*i/8;s.add(f'<line x1="{x-q*math.cos(a):.1f}" y1="{y-q*math.sin(a):.1f}" x2="{x+q*math.cos(a):.1f}" y2="{y+q*math.sin(a):.1f}" stroke="{p["sau2"] if i%2 else p["bld"][3]}" stroke-width="3.2"/>')
      s.ell(x,y,q*.15,q*.15,p['trk'])
  for x,a in((90,18),(400,-26),(610,24),(930,-20)):
    if k!='c': light(s,x,h-120,a,420,46)
  s.saucer(300,60,.5,-8);s.saucer(700,52,.46,8);s.saucer(60,170,.45,-16)
  rocket(s,905,230,1.2,-22);rocket(s,325,320,.9,16)
  s.city(0,w,h,70,160,21,(34,62));tower(s,250,h-150,1.3);tower(s,905,h-140,1.2)
  for x,q in((290,58),(735,64),(395,34)): fire(s,x,h-112,q)
  s.saucer(165,160,1.9,-10,320,.8);s.saucer(845,130,1.6,9,330,.8);s.van(178,312,1.05,-18);car(s,850,300,1.1,14,p['trk'],-1)
  s.city(0,w,h+30,46,104,4,(40,80))
  if k=='a': text(s,735,h-98,'BLAM!',40,'#c5281f',-10,'#fff8d8')
  s.invader(500,h-92,1.95);s.dog(832,h-86,1.5,-1);s.invader(140,h-50,1.2,-1);s.invader(655,h-34,.85)
  tank(s,330,h-14,1.25);car(s,232,h-10,1,0,p['sau2']);car(s,960,h-10,1,0,p['inv'],-1)
  title(s,500,{'a':196,'b':172,'c':176}[k],{'a':150,'b':104,'c':112}[k],-4 if k=='a' else 0)
  return s.svg()
def ramps(k):
  """Three strips, 100 x 700 each: left ramp, lock ramp, right ramp. The entrance is at the bottom."""
  s=A(k,300,700);p=s.p
  for i,(c,c2,t) in enumerate((({'a':'#ff8a22','b':'#c22a86','c':'#f2a541'}[k],{'a':'#ffd23f','b':'#ff86c2','c':'#f9d65c'}[k],'SKY HOOK'),({'a':'#e9dcb8','b':'#23a06c','c':'#fff8e6'}[k],{'a':'#c5281f','b':'#6dffb0','c':'#e4573d'}[k],'LOCK'),({'a':'#23657d','b':'#1f79b8','c':'#2f9c95'}[k],{'a':'#8fe0d0','b':'#8fe9ff','c':'#f8edd3'}[k],'ROCKET ROAD'))):
    x=i*100;s.d.append(f'<clipPath id="r{i}"><rect x="{x}" y="0" width="100" height="700"/></clipPath>');s.add(f'<g clip-path="url(#r{i})">')
    s.rect(x,0,100,700,c,0);s.rays(x+50,760,900,34,c2) if i!=1 else None
    if i!=1: s.rect(x,0,100,700,c,0,'opacity=".55" style="stroke:none"')
    for j in range(7): s.path(f'M{x+16},{640-j*92} l34,-34 l34,34 l0,22 l-34,-34 l-34,34Z',c2,1.6)
    s.rect(x,0,7,700,p['ink'] if p['sw'] else p['land'],0);s.rect(x+93,0,7,700,p['ink'] if p['sw'] else p['land'],0)
    if i==0: s.saucer(x+50,330,.72,-6,90,.7)
    if i==2: rocket(s,x+50,330,1.25,0)
    if i==1: s.invader(x+50,330,.8)
    text(s,x+60,505,t,30 if len(t)<9 else 25,'#fff',-90,p['ink'] if p['sw'] else p['land']);s.e()
  return s.svg()
def cap(k):
  s=A(k,200,200);p=s.p;s.ell(100,100,99,99,{'a':'#d23a2a','b':'#4a1fa8','c':'#1f6f78'}[k],0);s.d.append('<clipPath id="cc"><circle cx="100" cy="100" r="96"/></clipPath>');s.add('<g clip-path="url(#cc)">');s.rays(100,100,120,16,{'a':'#ffb52e','b':'#ff4fa3','c':'#f2a541'}[k]);s.e()
  s.ell(100,100,66,66,{'a':'#fbe9c0','b':'#0d1238','c':'#f8edd3'}[k],2);s.saucer(100,108,1.05,-8);arctext(s,100,100,74,'BUMP  BUMP  BUMP',17,'#fff',edge=p['ink'] if p['sw'] else p['land'],sp=3)
  return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p;s.rect(0,0,w,h,{'a':'#c5281f','b':'#160c3a','c':'#1f6f78'}[k],0);s.rays(w/2,h*1.4,700,44,{'a':'#a81f19','b':'#2a1457','c':'#2a7f87'}[k])
  for x,L in((20,('HOW TO PLAY','Break the shield, then sink five saucers.','Light LOCK three times for multiball.')),(636,('LAST STAND','Light all six goals above the flippers.','Shoot the scoop. Save the city!'))):
    s.rect(x,14,292,84,{'a':'#fbe9c0','b':'#0a0c26','c':'#f8edd3'}[k],1.2,'rx="6"');s.rect(x+5,19,282,74,'none',.8,f'rx="4" style="stroke:{p["sau2"]};stroke-width:2"')
    text(s,x+146,46,L[0],25,p['sau2']);c={'a':'#17100f','b':'#cfd8ff','c':'#27424a'}[k]
    for i,t in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{65+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="{c}">{t}</text>')
  title(s,474,72,{'a':50,'b':34,'c':38}[k],0,False);s.saucer(356,38,.4,-10);s.saucer(592,38,.4,10)
  return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p;s.rect(0,0,w,h,s.grad([(0,p['skyT'],1),(.55,p['skyM'],1),(1,p['skyB'],1)]) if k!='c' else p['ray2'],0)
  if k=='b':
    r=random.Random(4)
    for _ in range(160): s.add(f'<circle cx="{r.uniform(0,w):.0f}" cy="{r.uniform(0,60):.0f}" r="{r.choice((.5,.9))}" fill="#fff" opacity="{r.uniform(.4,1):.2f}"/>')
  else: s.rays(w/2,h*1.6,900,60,p['ray1'])
  for x,z,a in((90,.5,-8),(330,.62,6),(560,.45,-5),(800,.6,8),(1050,.5,-6)): s.saucer(x,28,z,a,44,.7)
  s.city(0,w,h,14,42,9,(16,30))
  for x in(210,680,930): fire(s,x,h-26,15)
  for x in(150,450,740,1000): s.invader(x,h-13,.42,1 if x%4 else -1)
  return s.svg()
ALL=dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,300,700,1.6),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8))
if __name__=='__main__':
  out=sys.argv[1] if len(sys.argv)>1 else 'svg';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n,(f,w,h,z) in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(f(k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
