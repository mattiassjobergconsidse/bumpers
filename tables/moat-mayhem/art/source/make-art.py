"""Draws all artwork of Moat Mayhem as SVG. See README.md in this folder."""
import base64, json, math, os, random, sys
H=1168;W=514;PI=math.pi
def f64(n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-400-normal.woff2','rb').read()).decode()
FONT={n:f64(n) for n in('pirata-one','new-rocker','uncial-antiqua','almendra-sc')}
HERE=os.path.dirname(os.path.abspath(__file__))
LAMPS=json.load(open(os.path.join(HERE,'../../table.json')))['lamps']
# a = manuscript, b = stained glass, c = tapestry
LOOK={
'a':dict(ink='#2a1a10',sw=1.5,paper='#e9cb8c',paper2='#cda35c',green='#5f7f3e',green2='#3a5529',purple='#6d3b76',purple2='#42234a',gold='#d6a432',gold2='#f8df8c',red='#a8352a',red2='#6f1f1a',stone='#cfc4a6',stone2='#9a8d6f',water='#4f8078',water2='#2e5953',cream='#fbf1d4',brown='#8a5c34',font='pirata-one',label='new-rocker',fz=1,lz=1),
'b':dict(ink='#0b0a12',sw=3,paper='#a3183a',paper2='#5a0c22',green='#22a86c',green2='#0d6342',purple='#3a6be0',purple2='#1b3488',gold='#ffc53d',gold2='#fff0a8',red='#e2324c',red2='#8e1630',stone='#b7c1dc',stone2='#6b78a0',water='#1f93b4',water2='#0d4d74',cream='#fff3cf',brown='#b8743a',font='uncial-antiqua',label='uncial-antiqua',fz=.74,lz=.8),
'c':dict(ink='#24120f',sw=1.3,paper='#22382f',paper2='#172821',green='#879a54',green2='#5c7440',purple='#80608c',purple2='#523d60',gold='#d0a44c',gold2='#efd592',red='#bb4d3e',red2='#7c2a26',stone='#cbbb9c',stone2='#978769',water='#45707c',water2='#2c4d58',cream='#f1e4c3',brown='#94683e',font='almendra-sc',label='almendra-sc',fz=.92,lz=1.12)}
NS='style="stroke:none"'
class A:
  def __init__(s,k,w=W,h=H): s.k=k;s.p=LOOK[k];s.o=[];s.d=[];s.w=w;s.h=h;s.n=0;s.r=random.Random(7)
  def st(s,m=1): p=s.p;return f'stroke="{p["ink"]}" stroke-width="{p["sw"]*m:.2f}" stroke-linejoin="round" stroke-linecap="round"' if m else ''
  def add(s,x): s.o.append(x)
  def grad(s,stops,x1=0,y1=0,x2=0,y2=1,rad=False):
    s.n+=1;i=f'g{s.n}';t='radialGradient' if rad else 'linearGradient';c='' if rad else f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"'
    s.d.append(f'<{t} id="{i}" {c}>'+''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o,c,a in stops)+f'</{t}>');return f'url(#{i})'
  def poly(s,pts,fill,m=1,ex=''): s.add(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x,y in pts)}" fill="{fill}" {s.st(m)} {ex}/>')
  def path(s,d,fill,m=1,ex=''): s.add(f'<path d="{d}" fill="{fill}" {s.st(m)} {ex}/>')
  def line(s,d,c,w,ex=''): s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w:.2f}" stroke-linecap="round" stroke-linejoin="round" {ex}/>')
  def ell(s,x,y,a,b,fill,m=1,ex=''): s.add(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def rect(s,x,y,w,h,fill,m=1,ex=''): s.add(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" {s.st(m)} {ex}/>')
  def g(s,t): s.add(f'<g transform="{t}">')
  def e(s): s.add('</g>')
  def gold(s): return s.grad([(0,s.p['gold2'],1),(.45,s.p['gold'],1),(.6,s.p['gold2'],1),(1,s.p['gold'],1)],0,0,1,1) if s.k!='c' else s.p['gold']
  def svg(s):
    p=s.p;fnt=''.join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{d})}}" for n,d in FONT.items() if n in(p['font'],p['label']));ex=''
    if s.k=='c':
      s.d.append('<pattern id="wv" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0,0.7 L3,0.7" stroke="#000" stroke-width=".7" stroke-opacity=".2"/><path d="M0.7,0 L0.7,3" stroke="#fff" stroke-width=".6" stroke-opacity=".13"/><path d="M2.2,1.6 L2.2,2.8" stroke="#000" stroke-width=".7" stroke-opacity=".2"/></pattern>');ex='<rect width="100%" height="100%" fill="url(#wv)"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}"><defs><style>{fnt}</style>{"".join(s.d)}</defs>{"".join(s.o)}{ex}</svg>'
Y=lambda v:H-v
def text(s,x,y,t,size,fill,rot=0,edge=None,ew=.2,anchor='middle',font=None,sp=0):
  e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else ''
  z=size*(s.p['lz'] if font is None else s.p['fz']);s.add(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{font or s.p["label"]}" font-size="{z:.1f}" letter-spacing="{sp}" fill="{fill}" {e} transform="rotate({rot:.1f} {x:.1f} {y:.1f})">{t}</text>')
def arctext(s,cx,cy,r,t,size,fill,below=False,sp=1):
  s.n+=1;i=f't{s.n}';f=0 if below else 1;s.d.append(f'<path id="{i}" d="M{cx-r},{cy} A{r},{r} 0 0 {f} {cx+r},{cy}"/>')
  s.add(f'<text font-family="{s.p["label"]}" font-size="{size*s.p["lz"]:.1f}" fill="{fill}" letter-spacing="{sp}" text-anchor="middle"><textPath href="#{i}" startOffset="50%">{t}</textPath></text>')

# ------------------------------------------------------------------ backgrounds and ornament
def flower(s,x,y,z,c,rot=0):
  p=s.p;s.g(f'translate({x:.1f},{y:.1f}) rotate({rot:.0f}) scale({z:.2f})')
  for i in range(5): a=2*PI*i/5;s.ell(5*math.cos(a),5*math.sin(a),3.6,3.6,c,.5)
  s.ell(0,0,2.6,2.6,p['gold2'],.4);s.e()
def sprig(s,x,y,z,rot,c):
  p=s.p;s.g(f'translate({x:.1f},{y:.1f}) rotate({rot:.0f}) scale({z:.2f})');s.line('M0,14 C2,4 -2,-4 0,-12',p['green'],1.5)
  for a,b,q in((4,5,35),(-4,1,-35),(4,-4,35)): s.g(f'translate({a},{b}) rotate({q})');s.ell(0,0,2.2,4.6,p['green'],.4);s.e()
  s.e();flower(s,x+12*z*math.sin(math.radians(rot)),y-12*z*math.cos(math.radians(rot)),z*.8,c,rot)
def ground(s,x,y,w,h,seed=1,plain=False):
  """What everything lies on: old parchment, coloured glass or a field of flowers."""
  p=s.p;k=s.k;r=random.Random(seed)
  if k=='a':
    s.rect(x,y,w,h,p['paper'],0)
    for _ in range(int(w*h/9000)+4):
      q=r.uniform(20,80);s.add(f'<ellipse cx="{r.uniform(x,x+w):.0f}" cy="{r.uniform(y,y+h):.0f}" rx="{q:.0f}" ry="{q*r.uniform(.5,1):.0f}" fill="{s.grad([(0,r.choice((p["paper2"],"#f8e2ae","#b98a45")),.5),(1,p["paper2"],0)],rad=True)}"/>')
    for _ in range(int(w*h/700)): s.add(f'<path d="M{r.uniform(x,x+w):.0f},{r.uniform(y,y+h):.0f} l{r.uniform(-7,7):.1f},{r.uniform(-3,3):.1f}" stroke="#8a6636" stroke-width=".5" opacity="{r.uniform(.12,.4):.2f}"/>')
  elif k=='b':
    s.rect(x,y,w,h,p['paper2'],0);d=26;row=0;yy=y-d
    cs=[p['paper'],p['paper2'],'#7c1230','#8c1230',p['paper2'],'#b8243c','#6a0f28',p['paper']]
    while yy<y+h+d:
      xx=x-d+(row%2)*d/2*1.2
      while xx<x+w+d:
        s.poly([(xx,yy-d),(xx+d*.6,yy),(xx,yy+d),(xx-d*.6,yy)],r.choice(cs) if r.random()>.09 else r.choice((p['purple2'],p['purple'],p['gold'],p['purple2'])),.55);xx+=d*1.2
      yy+=d;row+=1
    s.rect(x,y,w,h,s.grad([(0,'#fff',.16),(.5,'#fff',0),(1,'#000',.22)]),0)
  else:
    s.rect(x,y,w,h,p['paper'],0);n=int(w*h/(1500 if not plain else 2600))
    for i in range(n): sprig(s,r.uniform(x,x+w),r.uniform(y,y+h),r.uniform(.55,.95),r.uniform(-40,40),r.choice((p['cream'],p['red'],p['gold'],p['purple'],p['cream'])))
def diaper(s,pts,c,c2,step=22):
  """A panel of small lozenges with gold dots, as behind the figures in old books."""
  p=s.p;s.n+=1;i=f'd{s.n}';q=step;s.d.append(f'<pattern id="{i}" width="{q}" height="{q}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="{q}" height="{q}" fill="{c}"/><rect width="{q/2}" height="{q/2}" fill="{c2}"/><rect x="{q/2}" y="{q/2}" width="{q/2}" height="{q/2}" fill="{c2}"/><path d="M0,0 L{q},0 M0,0 L0,{q} M{q/2},0 L{q/2},{q} M0,{q/2} L{q},{q/2}" stroke="{p["gold"]}" stroke-width="1"/><circle cx="{q/4}" cy="{q/4}" r="1.9" fill="{p["gold2"]}"/><circle cx="{q*.75}" cy="{q*.75}" r="1.9" fill="{p["gold2"]}"/><circle cx="{q*.75}" cy="{q/4}" r="1.1" fill="{p["cream"]}"/><circle cx="{q/4}" cy="{q*.75}" r="1.1" fill="{p["cream"]}"/></pattern>');s.poly(pts,f'url(#{i})',1)
def leaf(s,x,y,z,rot,c):
  s.g(f'translate({x:.1f},{y:.1f}) rotate({rot:.0f}) scale({z:.2f})');s.path('M0,0 C-7,-4 -9,-10 -5,-13 C-4,-17 -1,-19 0,-22 C1,-19 4,-17 5,-13 C9,-10 7,-4 0,0Z',c,.7/max(.5,z)**.5);s.line('M0,-2 L0,-16',s.p['gold2'] if s.k!='c' else s.p['ink'],.8);s.e()
def vine(s,x0,y0,x1,y1,amp=9,step=34,z=.62,flip=1):
  """A climbing plant along a line, with curls, leaves and gold berries."""
  p=s.p;L=math.hypot(x1-x0,y1-y0);n=max(2,round(L/step));ux,uy=(x1-x0)/L,(y1-y0)/L;nx,ny=-uy,ux;d=f'M{x0:.1f},{y0:.1f}';q=L/n
  for i in range(n):
    a=(1 if i%2 else -1)*flip*amp*1.7;mx,my=x0+ux*q*(i+.5)+nx*a,y0+uy*q*(i+.5)+ny*a;d+=f' Q{mx:.1f},{my:.1f} {x0+ux*q*(i+1):.1f},{y0+uy*q*(i+1):.1f}'
  s.line(d,p['ink'],3+p['sw']*1.2);s.line(d,p['green2'] if s.k!='c' else p['gold'],3)
  ang=math.degrees(math.atan2(uy,ux));cs=(p['green'],p['red'],p['green'],p['purple'],p['green'],p['water'])
  for i in range(n):
    sg=(1 if i%2 else -1)*flip;cx,cy=x0+ux*q*(i+.5),y0+uy*q*(i+.5);bx,by=cx+nx*sg*amp*.8,cy+ny*sg*amp*.8
    leaf(s,bx,by,z,ang+(180 if sg>0 else 0)+sg*18*0,cs[i%6]);leaf(s,cx-ux*q*.2+nx*sg*amp*.4,cy-uy*q*.2+ny*sg*amp*.4,z*.7,ang+(0 if sg>0 else 180)+24*sg,cs[(i+1)%6])
    hx,hy=cx-nx*sg*amp*.75,cy-ny*sg*amp*.75;s.ell(hx,hy,2.7,2.7,s.p['gold'],.5);s.ell(hx-.7,hy-.8,.9,.9,p['gold2'],0)
def scroll(s,x,y,w,h,rot=0,c=None):
  p=s.p;c=c or p['cream'];s.g(f'translate({x},{y}) rotate({rot})');a=w/2;b=h/2
  for q in(-1,1): s.path(f'M{q*(a-10)},{-b+6} L{q*(a+17)},{-b+8} L{q*(a+9)},{7} L{q*(a+17)},{b+7} L{q*(a-10)},{b+5}Z',p['paper2'] if s.k!='c' else p['stone2'],1);s.path(f'M{q*a},{b} L{q*(a-10)},{b+5} L{q*(a-10)},{b}Z',p['ink'],.6)
  s.path(f'M{-a},{-b} Q0,{-b-7} {a},{-b} L{a},{b} Q0,{b-7} {-a},{b}Z',c,1);s.line(f'M{-a+4},{-b+3.4} Q0,{-b-3.4} {a-4},{-b+3.4} M{-a+4},{b-3.4} Q0,{b-10} {a-4},{b-3.4}',p['gold'],1);s.e()
def shine(s,x,y,a,b,rot=0,o=.5):
  if s.k!='c': s.add(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#fff" opacity="{o}" transform="rotate({rot} {x} {y})"/>')
def eye(s,x,y,r,m,look=(0,.1),lid=0,c=None):
  s.ell(x,y,r,r,s.p['cream'],m*.8);s.ell(x+look[0]*r,y+look[1]*r,r*.5,r*.55,s.p['ink'],0);s.ell(x+look[0]*r-r*.18,y+look[1]*r-r*.2,r*.17,r*.17,'#fff',0)
  if lid: s.path(f'M{x-r*1.1},{y-r*.1} A{r*1.1},{r*1.1} 0 0 1 {x+r*1.1},{y-r*.1} L{x+r*.9},{y-r*.1+lid*r*.3} L{x-r*.9},{y-r*.1-lid*r*.3}Z',c or s.p['green2'],m*.6)

# ------------------------------------------------------------------ characters, all our own
def tower(s,x,y,w,h,roof=None,flag=None,m=1,seed=1):
  p=s.p;r=random.Random(seed);s.rect(x-w/2,y-h,w,h,p['stone'],m);s.rect(x+w*.18,y-h,w*.32,h,p['stone2'],0,'opacity=".45"')
  for i in range(int(h/9)):
    yy=y-h+6+i*9
    if r.random()<.7: a=r.uniform(-w*.4,w*.15);s.line(f'M{x+a:.1f},{yy:.1f} l{w*.2:.1f},0',p['stone2'],1*m)
  n=max(3,int(w/9));q=(w+8)/(n*2-1);s.rect(x-w/2-4,y-h-6,w+8,8,p['stone'],m)
  for i in range(n): s.rect(x-w/2-4+i*2*q,y-h-13,q,8,p['stone'],m)
  if roof:
    s.poly([(x-w/2-1,y-h-13),(x,y-h-13-w*1.35),(x+w/2+1,y-h-13)],roof,m);s.poly([(x+w*.1,y-h-13),(x,y-h-13-w*1.35),(x+w/2+1,y-h-13)],'#000',0,'opacity=".18"')
    for j in(1,2): s.line(f'M{x-w*.5*(1-j*.3)},{y-h-13-w*1.35*j*.3} q{w*.5*(1-j*.3)},{4} {w*(1-j*.3)},0',p['ink'],.7*m)
    t=y-h-13-w*1.35
    if flag: s.line(f'M{x},{t} L{x},{t-20}',p['ink'],1.6*m);s.path(f'M{x},{t-20} C{x+8},{t-25} {x+12},{t-15} {x+22},{t-19} L{x+17},{t-13} L{x+22},{t-8} C{x+12},{t-5} {x+8},{t-14} {x},{t-9}Z',flag,m*.8)
    s.ell(x,t,2.2,2.2,p['gold'],m*.6)
  s.path(f'M{x-3.4},{y-h*.5} L{x-3.4},{y-h*.5-9} A3.4,4.4 0 0 1 {x+3.4},{y-h*.5-9} L{x+3.4},{y-h*.5}Z',p['ink'] if s.k!='b' else p['gold'],m*.5)
def castle(s,x,y,z,gate=True):
  p=s.p;m=1/z**.6;s.g(f'translate({x},{y}) scale({z})')
  tower(s,0,-26,44,86,p['purple'],p['gold'],m,3);tower(s,-34,-14,26,74,p['red'],p['green'],m,4);tower(s,34,-14,26,74,p['red'],p['green'],m,5)
  s.rect(-52,-44,104,44,p['stone'],m)
  for i in range(8): s.rect(-52+i*13.9,-52,7.5,9,p['stone'],m)
  r=random.Random(4)
  for _ in range(18): a,b=r.uniform(-48,38),r.uniform(-38,-4);s.line(f'M{a:.0f},{b:.0f} l{r.uniform(5,10):.0f},0',p['stone2'],1*m)
  tower(s,-60,0,24,70,p['purple'],p['gold'],m,6);tower(s,60,0,24,70,p['purple'],p['gold'],m,7)
  if gate:
    s.path('M-15,0 L-15,-22 A15,15 0 0 1 15,-22 L15,0Z',p['ink'],m)
    for i in range(5): s.line(f'M{-10+i*5},-2 L{-10+i*5},{-26-(3 if 0<i<4 else 0)}',p['stone2'],1.5*m)
    for i in(-10,-20): s.line(f'M-14,{i} L14,{i}',p['stone2'],1.5*m)
  s.e()
def snail(s,x,y,z,flip=1,rider=True,c=None):
  """The knights ride snails, as they do in the margins of old books."""
  p=s.p;m=1/z**.62;s.g(f'translate({x},{y}) scale({z*flip},{z})');sk=p['gold'] if s.k!='b' else p['green'];c=c or p['purple']
  s.path('M-52,20 C-40,10 -20,14 0,12 C22,10 28,2 30,-14 C32,-30 50,-30 52,-14 C54,4 44,22 22,22 L-46,23 C-54,23 -58,22 -52,20Z',sk,m)
  for a,b in((38,-26),(48,-25)): s.line(f'M{a},{b} l{(a-42)*.7},{-16}',p['ink'],4*m**.5+p['sw']);s.line(f'M{a},{b} l{(a-42)*.7},{-16}',sk,3.2);s.ell(a+(a-42)*.7,b-18,3.8,3.8,p['cream'],m*.7);s.ell(a+(a-42)*.7+1,b-18,1.8,1.8,p['ink'],0)
  s.line('M44,-8 q5,3 8,0',p['ink'],1.5*m)
  s.ell(-10,-12,29,27,c,m)
  d='M16,-10 ';
  for i in range(1,46): a=i*.34;q=26*(1-i/47);d+=f'L{-10+q*math.cos(a):.1f},{-11+q*.94*math.sin(a):.1f} '
  s.line(d,p['ink'],4.6*m**.4);s.line(d,p['gold2'],2)
  if rider: s.g('translate(-8,-40) scale(.66)');knight(s,0,0,1,'boar',m*1.3,lance=True);s.e()
  s.e()
def head(s,kind,m):
  """Faces inside the open helmets."""
  p=s.p;C={'boar':('#a8745a','#e0a08a'),'weasel':('#c98a4a',p['cream']),'badger':('#4c4650',p['cream']),'stoat':(p['cream'],'#e8b8a8'),'hamster':('#d9a25a',p['cream']),'hog':('#d98f86','#f0b8ac'),'rabbit':('#c9b08a',p['cream'])}[kind];c,c2=C
  s.ell(0,0,19,18,c,m)
  if kind=='badger': s.path('M-6,-17 C-8,-4 -7,8 -5,16 L5,16 C7,8 8,-4 6,-17Z',c2,m*.6)
  if kind=='hamster': s.ell(-13,7,9,8,c2,m*.7);s.ell(13,7,9,8,c2,m*.7)
  for q in(-1,1): eye(s,q*8,-3,4.6,m,(q*-.1,.15),q*-1.2,c)
  if kind in('boar','hog'):
    s.ell(0,8,10.5,7.5,c2,m);s.ell(-3.6,8,1.7,2.4,p['ink'],0);s.ell(3.6,8,1.7,2.4,p['ink'],0)
    if kind=='boar':
      for q in(-1,1): s.path(f'M{q*8},13 C{q*14},14 {q*16},8 {q*15},2 C{q*11},6 {q*9},8 {q*7},10Z',p['cream'],m*.7)
  else:
    s.ell(0,6,3.4,2.4,p['ink'],0);s.line('M0,8 q-4,6 -8,3 M0,8 q4,6 8,3',p['ink'],1.5*m)
    for q in(-1,1):
      for j in(0,3): s.line(f'M{q*7},{7+j} l{q*13},{-2+j*1.4}',p['ink'],.8*m)
def knight(s,x,y,z,kind='boar',m=None,lance=False,crown=False,shield=None,flip=1,sword=False):
  p=s.p;m=m or 1/z**.62;s.g(f'translate({x},{y}) scale({z*flip},{z})');steel=p['stone'];st2=p['stone2'];cloth={'boar':p['green'],'weasel':p['red'],'badger':p['purple'],'stoat':p['water'],'hamster':p['gold'],'hog':p['purple']}.get(kind,p['red'])
  if lance:
    for i in range(1): s.line('M-34,34 L96,-12',p['ink'],6*m**.5+p['sw']);s.line('M-34,34 L96,-12',p['cream'],5.4)
    for i in range(8): a=-26+i*15;s.line(f'M{a},{34-(a+34)*.354+2} l6,-7',p['red'],2.6)
    s.poly([(94,-16),(110,-17),(97,-6)],p['gold'],m)
  # body
  s.path('M-24,60 C-28,36 -22,20 0,20 C22,20 28,36 24,60Z',steel,m);s.path('M-17,60 C-20,40 -14,28 0,28 C14,28 20,40 17,60Z',cloth,m*.8)
  s.path('M0,34 L4,43 L13,43 L6,49 L9,58 L0,52 L-9,58 L-6,49 L-13,43 L-4,43Z',p['gold'] if cloth!=p['gold'] else p['red'],m*.5)
  for q in(-1,1): s.ell(q*25,30,10,9,steel,m);s.path(f'M{q*20},36 C{q*34},38 {q*36},48 {q*28},54 L{q*20},52Z',st2,m);s.ell(q*27,54,6.4,6.4,steel,m)
  # ears, helmet, face
  if kind in('boar','hog','badger','hamster','weasel','stoat'):
    for q in(-1,1): s.path(f'M{q*14},-20 C{q*20},-36 {q*31},-32 {q*26},-14Z' if kind in('boar','hog') else f'M{q*12},-20 A8,8 0 1 1 {q*25},-10Z',{'boar':'#a8745a','hog':'#d98f86','badger':'#4c4650','hamster':'#d9a25a','weasel':'#c98a4a','stoat':p['cream']}[kind],m)
  s.path('M-26,16 C-30,-20 -16,-32 0,-32 C16,-32 30,-20 26,16 C14,24 -14,24 -26,16Z',steel,m);shine(s,-16,-14,3.4,9,20,.6)
  head(s,kind,m)
  s.path('M-24,-8 C-22,-26 -10,-30 0,-30 C10,-30 22,-26 24,-8 C12,-14 -12,-14 -24,-8Z',steel,m)
  for q in(-14,-5,5,14): s.ell(q,-16-(3 if abs(q)<9 else 0),1.6,1.6,st2,m*.4)
  s.path('M-5,-30 L0,-14 L5,-30Z',p['gold'],m*.7)
  if crown: s.poly([(-20,-26),(-24,-46),(-11,-36),(0,-52),(11,-36),(24,-46),(20,-26)],s.gold(),m);[s.ell(a,b,2.8,2.8,p['red'],m*.4) for a,b in((-24,-47),(0,-53),(24,-47))];[s.ell(a,-31,2.2,2.2,c,m*.4) for a,c in((-10,p['green']),(0,p['red']),(10,p['green']))]
  else:
    c=cloth;s.path('M0,-30 C-6,-46 -24,-48 -34,-36 C-26,-38 -24,-34 -28,-28 C-18,-34 -8,-32 0,-30Z',c,m);s.line('M-4,-33 C-12,-42 -22,-42 -28,-36',p['cream'],1.4*m)
  if shield: s.g('translate(-26,46) scale(.62)');crest(s,0,0,1,shield,m*1.4);s.e()
  if sword: s.path('M30,54 L36,-6 L40,-14 L43,-6 L38,55Z',p['cream'],m);s.path('M24,42 L46,45 L45,50 L23,47Z',p['gold'],m)
  s.e()
def crest(s,x,y,z,n,m=None):
  """A shield; the picture on it depends on n."""
  p=s.p;m=m or 1/z**.62;s.g(f'translate({x},{y}) scale({z})');sh='M-26,-30 L26,-30 C28,-2 22,20 0,34 C-22,20 -28,-2 -26,-30Z';A1=[(p['red'],p['cream']),(p['green'],p['gold']),(p['purple'],p['gold']),(p['water'],p['cream']),(p['gold'],p['red']),(p['purple2'],p['red'])][n%6]
  s.path(sh,A1[0],m);s.n+=1;i=f's{s.n}';s.d.append(f'<clipPath id="{i}"><path d="{sh}"/></clipPath>');s.add(f'<g clip-path="url(#{i})">')
  if n%6==0: s.poly([(-30,0),(0,-20),(30,0),(30,16),(0,-4),(-30,16)],A1[1],m*.6)
  elif n%6==1: s.rect(-30,-30,30,34,A1[1],m*.6);s.rect(0,4,30,34,A1[1],m*.6)
  elif n%6==2: s.rect(-6,-34,12,70,A1[1],m*.6);s.rect(-30,-12,60,12,A1[1],m*.6)
  elif n%6==3: [s.rect(-30,-24+q*20,60,9,A1[1],m*.6) for q in range(3)]
  elif n%6==4: s.poly([(-34,-20),(-18,-34),(34,20),(20,36)],A1[1],m*.6)
  else: s.g('scale(.62)');head(s,'hog',m*1.4);s.e()
  s.e();s.path(sh,'none',m*1.1);s.line('M-23,-27 L23,-27',p['cream'],1,'opacity=".6"');s.e()
def croc(s,x,y,z,flip=1,m=None):
  p=s.p;m=m or 1/z**.62;c,c2=p['green'],p['green2'];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M-86,24 C-70,8 -50,6 -36,8 L-20,2 C-8,-8 8,-6 16,-2 L70,2 C82,4 84,14 78,18 L20,20 C0,30 -40,28 -86,24Z',c,m)
  s.path('M12,14 L78,17 C80,24 74,28 66,28 L16,28 C6,26 4,18 12,14Z',c2,m)
  for i in range(8): a=20+i*7;s.poly([(a,16),(a+5.4,16),(a+2.7,23)],p['cream'],m*.5)
  for i in range(7): a=-74+i*8.4;b=16-i*2-(i>2)*1;s.poly([(a,b),(a+4.4,b-9),(a+8.4,b-1)],p['gold'],m*.6)
  s.ell(2,-9,9,9,c,m);s.ell(16,-8,7,7,c,m);eye(s,3,-10,5.6,m,(.3,.1),1,c2);eye(s,17,-9,4.4,m,(.3,.1),1,c2)
  for a in(66,74): s.ell(a,2,2.6,2,c2,m*.5)
  for a,b in((-52,14),(-38,17),(-24,14),(-10,16)): s.ell(a,b,3,2,c2,0,'opacity=".6"')
  s.e()
def owl(s,x,y,z,m=None):
  p=s.p;m=m or 1/z**.62;s.g(f'translate({x},{y}) scale({z})');c=p['brown'];s.path('M-28,40 C-36,0 -30,-28 -24,-44 L-12,-34 C-6,-37 6,-37 12,-34 L24,-44 C30,-28 36,0 28,40 C16,50 -16,50 -28,40Z',c,m)
  s.path('M-16,42 C-20,16 -12,2 0,2 C12,2 20,16 16,42 C8,47 -8,47 -16,42Z',p['cream'],m*.7)
  for i in range(3):
    for j in range(3-i%2): s.line(f'M{-11+j*8+i%2*4},{14+i*9} q3.4,5 7,0',c,1.6*m)
  for q in(-1,1): s.path(f'M{q*26},-4 C{q*44},10 {q*42},32 {q*27},38Z',p['purple'],m);s.ell(q*10.5,-16,11,11,p['gold2'],m);s.ell(q*10.5,-16,6.4,6.4,p['ink'],0);s.ell(q*10.5-2,-18.4,2,2,'#fff',0);s.path(f'M{q*4},46 l{q*4},8 l{q*4},-8 l{q*4},7 l{q*2},-9Z',p['gold'],m*.6)
  s.path('M-4,-10 L4,-10 L0,1Z',p['gold'],m*.8)
  # a wizard's hat would do, but this one wears a scholar's cap
  s.poly([(-26,-42),(0,-54),(26,-42),(0,-32)],p['purple2'],m);s.line('M0,-43 L22,-38 L22,-26',p['gold'],2*m**.5);s.ell(22,-25,2.6,4,p['gold'],m*.5);s.e()
def dragon(s,x,y,z,flip=1,fire=False,m=None):
  p=s.p;m=m or 1/z**.62;c,c2=p['red'],p['red2'];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  if fire:
    s.path('M66,-40 C90,-52 100,-40 124,-48 C116,-38 128,-32 142,-30 C126,-26 124,-18 132,-8 C114,-14 96,-12 84,-20 C78,-26 70,-30 66,-34Z',p['gold'],m);s.path('M68,-37 C86,-42 98,-34 116,-32 C102,-28 88,-22 68,-34Z',p['gold2'],m*.5)
  s.path('M-20,18 C-60,30 -84,10 -74,-12 C-66,-28 -50,-20 -54,-10 C-60,2 -40,8 -16,2Z',c,m);s.path('M-76,-10 L-92,-22 L-72,-34 L-62,-20Z',p['gold'],m)
  s.path('M-16,-8 C-30,-44 -52,-62 -84,-66 C-70,-54 -72,-44 -66,-36 C-58,-40 -52,-34 -50,-26 C-42,-30 -36,-24 -34,-14 C-28,-16 -20,-8 -10,4Z',p['green'],m)
  for a,b in((-66,-36),(-50,-26),(-34,-14)): s.line(f'M-14,-4 L{a},{b}',p['ink'],1*m)
  s.path('M-28,20 C-30,-10 0,-20 14,-10 C22,-26 20,-44 34,-54 C46,-62 58,-56 62,-48 L76,-44 C80,-38 76,-32 68,-32 L52,-32 C46,-24 48,-8 40,8 C34,30 -20,44 -28,20Z',c,m)
  s.path('M-10,26 C4,24 24,12 28,-8 C30,-20 34,-28 42,-34 L52,-32 C46,-24 48,-8 40,8 C34,26 4,34 -10,26Z',p['gold2'],m*.7)
  for i in range(4): s.line(f'M{4+i*8},{22-i*8} q8,0 12,-6',c,1.6*m)
  eye(s,50,-47,5,m,(.3,.1),1,c2);s.path('M36,-54 C30,-66 24,-70 16,-70 C22,-64 24,-56 30,-50Z',p['cream'],m);s.ell(72,-41,1.7,1.7,p['ink'],0);s.line('M56,-36 C62,-34 68,-34 74,-36',p['ink'],1.5*m)
  for a,b in((26,-44),(18,-28),(6,-14),(-10,-12)): s.poly([(a,b),(a-9,b-7),(a-4,b+6)],p['gold'],m*.7)
  for a in(-14,18): s.path(f'M{a},20 C{a-4},34 {a-2},40 {a-6},44 L{a+14},44 C{a+16},36 {a+14},28 {a+12},20Z',c,m);[s.ell(a-3+j*6,45,3,2.4,p['cream'],m*.5) for j in range(3)]
  s.e()
def rabbit(s,x,y,z,flip=1,tool='fork',m=None):
  """A farmer. The rabbits in the margins are never on the knights' side."""
  p=s.p;m=m or 1/z**.62;s.g(f'translate({x},{y}) scale({z*flip},{z})');c='#c9b08a' if s.k!='b' else '#e6d2ac';t=p['green'] if tool=='fork' else p['red']
  s.line('M24,52 L36,-40',p['ink'],5*m**.5+p['sw']);s.line('M24,52 L36,-40',p['brown'],4.4)
  if tool=='fork':
    s.line('M26,-50 C24,-36 46,-34 47,-47 M36,-40 L38,-56',p['ink'],3+p['sw']*1.3);s.line('M26,-50 C24,-36 46,-34 47,-47 M36,-40 L38,-56',p['stone'],2.6)
  else: s.path('M30,-38 L40,-36 L50,-44 L48,-56 L22,-60Z' if tool!='flag' else 'M36,-42 L78,-52 L70,-40 L80,-28 L34,-20Z',p['stone'] if tool!='flag' else p['purple'],m)
  for q,r in((-1,-14),(1,8)): s.g(f'translate({q*7},-22) rotate({r})');s.ell(0,-16,6,18,c,m);s.ell(0,-15,2.8,13,'#e8b0a0',0);s.e()
  s.path('M-18,52 C-22,20 -14,6 0,6 C14,6 22,20 18,52Z',t,m);s.rect(-19,34,38,5,p['brown'],m*.7);s.path('M12,18 C24,16 30,20 29,28 L16,30Z',t,m);s.ell(28,26,5,5,c,m)
  s.ell(0,-8,17,16,c,m);s.ell(0,-1,9,7,p['cream'],m*.6);eye(s,-6.4,-11,4,m,(.2,.1),-1,c);eye(s,6.4,-11,4,m,(.2,.1),1,c);s.path('M-2.6,-5 L2.6,-5 L0,-2Z','#c4605a',m*.4);s.rect(-2.6,1,5.2,4.6,'#fff',m*.4)
  s.path('M-20,-18 C-14,-28 14,-28 20,-18 C10,-22 -10,-22 -20,-18Z',p['gold'],m);s.ell(-10,54,9,4,p['brown'],m);s.ell(10,54,9,4,p['brown'],m);s.e()
def catapult(s,x,y,z,flip=1,m=None,load='cheese'):
  p=s.p;m=m or 1/z**.62;b=p['brown'];s.g(f'translate({x},{y}) scale({z*flip},{z})')
  s.path('M-8,0 L6,-46 L12,-46 L20,0 L12,0 L8,-28 L0,0Z',b,m);s.path('M44,8 L-46,-54 L-42,-60 L48,0Z',b,m)
  s.path('M-60,-54 C-62,-70 -36,-74 -34,-58 C-40,-46 -54,-44 -60,-54Z',p['stone2'],m)
  if load=='cheese': s.path('M-62,-64 L-34,-78 L-30,-60 L-60,-54Z',p['gold'],m);[s.ell(a,bb,2.6,2.3,p['brown'],0) for a,bb in((-50,-64),(-40,-68),(-42,-61))]
  else: s.ell(-47,-66,14,13,p['green'],m);[s.line(f'M-47,-54 C{-47+q*8},-60 {-47+q*10},-70 {-47+q*4},-78',p['green2'],1.6*m) for q in(-1,0,1)]
  s.rect(-46,-4,96,10,b,m);s.rect(36,-6,14,14,p['stone2'],m)
  for a in(-32,34):
    s.ell(a,12,13,13,b,m);s.ell(a,12,4,4,p['gold'],m*.7)
    for i in range(4): q=PI*i/4;s.line(f'M{a+11*math.cos(q):.1f},{12+11*math.sin(q):.1f} L{a-11*math.cos(q):.1f},{12-11*math.sin(q):.1f}',p['ink'],1*m)
  s.e()
def water(s,x0,x1,y,h,rows=3,amp=4,wl=24):
  p=s.p
  for i in range(rows):
    d=f'M{x0},{y+i*h/rows:.1f}';x=x0-(i%2)*wl/2;d=f'M{x:.1f},{y+i*h/rows:.1f}';a=d
    while x<x1: a+=f' q{wl/2},{-amp*2} {wl},0';x+=wl
    s.add(f'<path d="{a} L{x},{y+h} L{x0-wl},{y+h}Z" fill="{p["water"] if i%2==0 else p["water2"]}"/>');s.line(a,p['ink'],p['sw']*.9);s.g('translate(0,3.4)');s.line(a,p['cream'],1.2,'opacity=".7"');s.e()
def title(s,x,y,size,two=True):
  p=s.p;L=['Moat','Mayhem'] if two else ['Moat Mayhem']
  if s.k!='a': L=[t.upper() if s.k=='c' else t for t in L]
  for i,t in enumerate(L):
    z=size*p['fz'];yy=y+i*size*.8;b=f'x="{x}" y="{yy:.1f}" text-anchor="middle" font-family="{p["font"]}" font-size="{z:.1f}"'
    c={'a':(p['red'],p['purple']),'b':(p['gold'],p['red']),'c':(p['red'],p['red'])}[s.k][i%2 if two else 0]
    if s.k=='a': s.add(f'<text {b} fill="{p["gold"]}" stroke="{p["ink"]}" stroke-width="{z*.17:.1f}" stroke-linejoin="round" paint-order="stroke">{t}</text><text {b} fill="{c}" stroke="{p["gold2"]}" stroke-width="{z*.1:.1f}" stroke-linejoin="round" paint-order="stroke">{t}</text>')
    elif s.k=='b': s.add(f'<text {b} fill="{c}" stroke="{p["ink"]}" stroke-width="{z*.2:.1f}" stroke-linejoin="round" paint-order="stroke">{t}</text><text {b} fill="{s.grad([(0,"#fff",.65),(.5,"#fff",.05),(1,"#fff",0)])}">{t}</text>')
    else: s.add(f'<text {b} fill="{c}" stroke="{p["ink"]}" stroke-width="{z*.1:.1f}" stroke-linejoin="round" paint-order="stroke">{t}</text><text {b} fill="none" stroke="{p["gold2"]}" stroke-width="{z*.02:.1f}" stroke-dasharray="{z*.05:.1f} {z*.035:.1f}">{t}</text>')

# ------------------------------------------------------------------ the table
TRACKS=[('Hurl',[(56,632),(88,590),(112,556),(136,520)],'catapult'),('Snails',[(94,770),(114,706),(128,662),(144,612)],'loopL'),('Village',[(146,800),(152,716),(159,668),(166,612)],'village'),('Door',[(190,850),(190,776),(188,716),(186,694)],'door'),('Castle',[(240,890),(240,836),(240,752)],'castle'),('Owl',[(293,850),(293,776),(300,716),(300,672)],'owl'),('Dragon',[(343,800),(335,714),(325,664),(318,612)],'dragon'),('Snails',[(398,772),(384,704),(370,644),(360,604)],'loopR')]
def playfield(k):
  s=A(k);p=s.p;ink=p['ink'];ground(s,0,0,W,H,1)
  # upper part: a patterned panel, the castle on its hill and the moat
  if k=='a': diaper(s,[(10,8),(464,8),(464,Y(884)),(10,Y(884))],p['purple'],p['purple2'],30)
  elif k=='b':
    for i,(x,y,q,c) in enumerate(((236,150,150,p['purple']),(236,150,112,p['water']),(236,150,74,p['gold']))):
      s.ell(x,y,q,q,c,1)
      for j in range(16): a=2*PI*j/16;s.line(f'M{x+q*.72*math.cos(a):.0f},{y+q*.72*math.sin(a):.0f} L{x+q*math.cos(a):.0f},{y+q*math.sin(a):.0f}',ink,2.4)
  hill={'a':p['green'],'b':p['green'],'c':p['green2']}[k];s.path(f'M-6,{Y(872)} C70,{Y(960)} 150,{Y(980)} 240,{Y(972)} C330,{Y(980)} 410,{Y(960)} 480,{Y(872)} L480,{Y(740)} L-6,{Y(740)}Z',hill,1)
  for x,y,q in((60,930,.8),(110,955,.7),(376,952,.7),(426,922,.8),(34,902,.7),(452,892,.6)):
    s.path(f'M{x},{Y(y)} l{-14*q},0 l{9*q},{-14*q} l{-6*q},0 l{11*q},{-18*q} l{11*q},{18*q} l{-6*q},0 l{9*q},{14*q}Z',p['green2'] if k!='c' else p['green'],.8)
  castle(s,240,Y(964),1.32,False)
  # the moat: a ring of water in front of the gate
  s.n+=1;s.d.append(f'<clipPath id="moat"><path d="M-6,{Y(800)} C60,{Y(905)} 160,{Y(936)} 240,{Y(936)} C320,{Y(936)} 420,{Y(905)} 480,{Y(800)} L480,{Y(716)} C420,{Y(800)} 330,{Y(842)} 240,{Y(842)} C150,{Y(842)} 60,{Y(800)} -6,{Y(716)}Z"/></clipPath>')
  s.add('<g clip-path="url(#moat)">');s.rect(-10,Y(950),500,260,p['water2'],0);water(s,-20,500,Y(940),240,9,4.5,30);s.e()
  s.line(f'M-6,{Y(800)} C60,{Y(905)} 160,{Y(936)} 240,{Y(936)} C320,{Y(936)} 420,{Y(905)} 480,{Y(800)} M-6,{Y(716)} C60,{Y(800)} 150,{Y(842)} 240,{Y(842)} C330,{Y(842)} 420,{Y(800)} 480,{Y(716)}',ink,p['sw']*1.6)
  # the meadow below, with a vine up each side
  if k!='c':
    c=p['green'] if k=='b' else None
    for q in(0,1): vine(s,12 if not q else 462,Y(470),12 if not q else 462,Y(690),6,30,.55,1 if not q else -1)
  # paths to the shots: strips of parchment with a rolled end
  tr={'a':p['cream'],'b':p['purple2'],'c':p['cream']}[k];ed={'a':p['gold'],'b':p['gold'],'c':p['gold']}[k];tx={'a':p['red'],'b':p['gold2'],'c':p['red2']}[k]
  for name,pts,_ in TRACKS:
    if name=='Castle': continue
    d='M'+' L'.join(f'{x},{Y(y)}' for x,y in pts)
    for c,w in((ink,27+p['sw']*1.4),(ed,27),(ink,22.6+p['sw']*.5),(tr,22)): s.add(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w:.1f}" stroke-linejoin="round" stroke-linecap="butt"/>')
    (x0,y0),(x1,y1)=pts[-1],pts[-2];a=math.degrees(math.atan2(x1-x0,y1-y0));s.g(f'translate({x0},{Y(y0)}) rotate({a:.1f})');s.rect(-16,-4,32,8,ed,1,'rx="4"');s.ell(-16,0,3.4,5,p['red'],.7);s.ell(16,0,3.4,5,p['red'],.7);s.e()
    if len(pts)>3:
      (xa,ya),(xb,yb)=pts[-2],pts[-1];ang=math.degrees(math.atan2(xa-xb,ya-yb));f=.5 if name!='Door' else .62
      if name in('Owl','Door'): continue
  # road to the drawbridge
  s.path(f'M212,{Y(906)} L268,{Y(906)} L276,{Y(730)} L262,{Y(664)} L218,{Y(664)} L204,{Y(730)}Z',p['stone'],1)
  r=random.Random(5)
  for i in range(16):
    y=Y(900)+i*15;n=4
    for j in range(n): x=212+(j+.5*(i%2))*15;s.rect(x,y,13,12,r.choice((p['stone'],p['stone2'],p['cream'])),.5,'rx="4" opacity=".8"') if x<262 else None
  # big shield with the six castles
  bx,by=240,Y(530);d=f'M{bx-86},{by-82} Q{bx},{by-104} {bx+86},{by-82} C{bx+92},{by+20} {bx+68},{by+128} {bx},{by+186} C{bx-68},{by+128} {bx-92},{by+20} {bx-86},{by-82}Z'
  s.d.append(f'<clipPath id="sh"><path d="{d}"/></clipPath>');s.line(d,ink,13+p['sw']*2);s.line(d,p['gold'],13);s.path(d,p['cream'],1);s.add('<g clip-path="url(#sh)">')
  cs=((p['green'],p['green2']),(p['red'],p['red2']),(p['red'],p['red2']),(p['green'],p['green2'])) if k!='c' else ((p['water'],p['water2']),(p['green'],p['green2']),(p['green'],p['green2']),(p['water'],p['water2']))
  for i,(xx,yy) in enumerate(((bx-100,by-110),(bx,by-110),(bx-100,by+62),(bx,by+62))): diaper(s,[(xx,yy),(xx+100,yy),(xx+100,yy+172),(xx,yy+172)],*cs[i],18) if k!='b' else s.rect(xx,yy,100,172,cs[i][0],1)
  if k=='b':
    for i in range(-8,9): s.line(f'M{bx+i*24},{by-120} L{bx+i*24+120},{by+200} M{bx+i*24},{by-120} L{bx+i*24-120},{by+200}',ink,1.6,'opacity=".75"')
  s.e();s.path(d,'none',1.3)
  s.ell(240,Y(540),66,54,p['cream'] if k!='b' else p['paper2'],1.2);s.ell(240,Y(540),60,48,'none',.8,f'style="stroke:{p["gold"]};stroke-width:2"')
  s.ell(240,Y(421),63,45,p['cream'] if k!='b' else p['paper2'],1.2);s.ell(240,Y(421),57,39,'none',.8,f'style="stroke:{p["gold"]};stroke-width:2"')
  scroll(s,240,Y(628),150,23,0,p['cream'] if k!='b' else p['red']);text(s,240,Y(628)+3,'Six castles to take',12.5,p['red2'] if k!='b' else p['cream'])
  # who is who in the meadow
  croc(s,58,Y(748),.42,1);croc(s,424,Y(752),.42,-1)
  rabbit(s,112,Y(470),.7,1,'fork');rabbit(s,364,Y(474),.7,-1,'flag');catapult(s,88,Y(652)+0,.36) if False else None
  dragon(s,418,Y(640),.5,-1);owl(s,330,Y(560),.44) if False else None
  snail(s,122,Y(402),.6,1);snail(s,352,Y(402),.6,-1,c=p['red'])
  # title
  scroll(s,232,Y(268),176,46,0,p['cream'] if k!='b' else p['purple2']);title(s,232,Y(262),36,False) if k=='a' else title(s,232,Y(262),30 if k=='b' else 25,False)
  # sides below the slingshots: farmers and knights on the march
  for q in(0,1):
    X=(lambda x:x) if not q else (lambda x:465-x);o=0 if not q else 474;pt=[(o,Y(272)),(X(38),Y(272)),(X(140),Y(212)),(X(188),Y(100)),(X(188),Y(40)),(o,Y(40))]
    if k=='a': diaper(s,pt,*((p['green'],p['green2']) if not q else (p['purple'],p['purple2'])),26)
    else: s.poly(pt,(p['green2'] if not q else p['purple2']) if k=='b' else (p['water2'] if not q else p['purple2']),1)
    s.d.append(f'<clipPath id="ap{q}"><polygon points="{" ".join(f"{a},{b}" for a,b in pt)}"/></clipPath>');s.add(f'<g clip-path="url(#ap{q})">')
    s.path(f'M{X(-20)},{Y(158)} Q{X(80)},{Y(176)} {X(220)},{Y(120)} L{X(220)},{Y(20)} L{X(-20)},{Y(20)}Z',p['green'] if q or k!='a' else p['paper2'],1)
    for i,(a,b) in enumerate(((34,202),(82,186),(126,158))):
      if not q: rabbit(s,X(a),Y(b),.62,1,('fork','flag','axe')[i])
      else: knight(s,X(a),Y(b),.6,('badger','weasel','stoat')[i],shield=i+1,flip=-1)
    s.e();scroll(s,X(82),Y(84),112,25,0,p['cream'] if k!='b' else p['red']);text(s,X(82),Y(84)+3,('Wake the farmers','Storm the crown')[q],12,p['red2'] if k!='b' else p['cream'])
  # wax seal
  r=random.Random(9);q='';cx,cy=232,Y(140)
  for i in range(22): a=2*PI*i/22;z=50+r.uniform(-4,5);q+=(f'M' if i==0 else 'L')+f'{cx+z*math.cos(a):.1f},{cy+z*math.sin(a):.1f} '
  s.path(q+'Z',p['red'],1.4,'style="stroke-linejoin:round"');s.ell(cx,cy,42,42,p['red2'],.8);s.ell(cx,cy,39.5,39.5,p['red'],.5);s.ell(cx,cy,19,19,p['red2'],.8)
  arctext(s,cx,cy,25,'Shoot',14,p['gold2']);arctext(s,cx,cy,34,'again',14,p['gold2'],True)
  # pennants in the side lanes
  for i,(a,b,t) in enumerate(((7,35,'M'),(41,74,'O'),(391,424,'A'),(430,471,'T'))):
    c=[p['purple'],p['green'],p['green'],p['purple']][i];m=(a+b)/2;s.path(f'M{a},{Y(410)} L{b},{Y(410)} L{b},{Y(284)} L{m},{Y(300)} L{a},{Y(284)}Z',c,1);s.path(f'M{a+3},{Y(406)} L{b-3},{Y(406)} L{b-3},{Y(289)} L{m},{Y(304)} L{a+3},{Y(289)}Z','none',.6,f'style="stroke:{p["gold"]};stroke-width:1.6"')
    text(s,m,Y(320),t,24,p['gold2'],edge=ink,ew=.14);s.rect(a-1,Y(414),b-a+2,6,p['gold'],.8,'rx="3"')
  # names on the strips, clear of the lamps
  for x,y,t,z,ro in((106,738,'Snails',9.6,68),(149,756,'Village',9.4,85),(190,812,'Door',11,90),(293,812,'Owl',11,90),(339,754,'Dragon',9.4,-83),(391,737,'Snails',9.6,-70),(73,606,'Hurl',9,51)):
    a=math.radians(ro);text(s,x-3.2*math.sin(a),Y(y)+3.2*math.cos(a),t,z*({'a':1,'b':.84,'c':.86}[k]),tx,ro)
  # a printed frame round every lamp
  for l in LAMPS:
    x,yv=l['pos'];z=l['size'];y=Y(yv)
    if z<3: continue
    dk=ink if k!='b' else '#05040a'
    if l.get('shape')in(None,'round'):
      if k=='b': s.ell(x,y,z+5,z+5,p['ink'],0);s.ell(x,y,z+3,z+3,p['gold'],0);s.ell(x,y,z+1,z+1,dk,0)
      else:
        s.ell(x,y,z+4.6,z+4.6,p['gold'],.8)
        for i in range(12): a=2*PI*i/12;s.ell(x+(z+4.6)*math.cos(a),y+(z+4.6)*math.sin(a),1.3,1.3,p['gold2'] if k=='a' else p['cream'],.35)
        s.ell(x,y,z+1.4,z+1.4,dk,0)
    elif l['shape']=='bar': h=min(9,z*.62);s.add(f'<g transform="rotate({l.get("angle",0)} {x} {y})"><rect x="{x-z-3.4}" y="{y-h-2.8}" width="{2*z+6.8}" height="{2*h+5.6}" rx="3" fill="{p["gold"]}" stroke="{ink}" stroke-width="1.2"/><rect x="{x-z-1.4}" y="{y-h-1.2}" width="{2*z+2.8}" height="{2*h+2.4}" rx="1.4" fill="{dk}"/></g>')
    else: s.add(f'<g transform="rotate({l.get("angle",0)} {x} {y})" stroke-linejoin="round">'+''.join(f'<polygon points="{x},{y-z*1.35} {x+z*.95},{y+z*.8} {x-z*.95},{y+z*.8}" fill="{c}" stroke="{c}" stroke-width="{w}"/>' for c,w in((ink,10.4),(p['gold'],8),(ink,4.4),(dk,3)))+'</g>')
  # launch lane: a ladder against the wall
  s.rect(474,0,40,H,p['stone2'],0);r=random.Random(8)
  for i in range(80):
    for j in range(3): s.rect(473+j*17-(i%2)*8,i*15,16,14,r.choice((p['stone'],p['stone2'],p['stone'])),.45,'rx="2" opacity=".8"')
  for u in(483,501): s.rect(u,60,4.6,H-200,p['brown'],.8)
  for i in range(34): s.rect(481,76+i*28,27,4.6,p['brown'],.7,'rx="2"')
  text(s,499,Y(200),'Climb',18,p['cream'],-90,ink,.24)
  return s.svg()
PLATES=[[(4,704),(62,688),(80,682),(64,768),(26,878),(4,944)],[(420,582),(443,680),(471,782),(471,458),(428,508),(420,548)],[(172,910),(208,910),(208,998),(222,1004),(222,1050),(196,1050),(172,1010)],[(272,910),(298,952),(298,1090),(250,1092),(250,1004),(272,998)],[(4,1000),(60,1110),(150,1164),(4,1164)],[(510,1000),(456,1106),(370,1164),(510,1164)]]
def plastics(k):
  s=A(k);p=s.p;s.rect(0,0,W,H,p['paper'],0)
  def clip(pts,f,w=3.2):
    q=' '.join(f'{x},{Y(y)}' for x,y in pts);s.n+=1;i=f'c{s.n}';s.d.append(f'<clipPath id="{i}"><polygon points="{q}"/></clipPath>');s.add(f'<g clip-path="url(#{i})">');f();s.e()
    s.add(f'<polygon points="{q}" fill="none" stroke="{p["ink"]}" stroke-width="{w*2.4}" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p["gold"]}" stroke-width="{w*1.6}" stroke-linejoin="round"/>')
  box=lambda x0,y0,x1,y1:[(x0,Y(y1)),(x1,Y(y1)),(x1,Y(y0)),(x0,Y(y0))]
  def back_(x0,y0,x1,y1,c,c2): diaper(s,box(x0,y0,x1,y1),c,c2,20) if k!='b' else ground(s,x0,Y(y1),x1-x0,y1-y0,x0)
  def slingL(): back_(40,250,170,420,p['green'],p['green2']);rabbit(s,93,Y(326),.72,1,'fork')
  def slingR(): back_(300,250,430,420,p['purple'],p['purple2']);knight(s,372,Y(326),.62,'boar',shield=0,flip=-1)
  clip([(78,398),(134,274),(77,310)],slingL,4);clip([(387,398),(331,274),(388,310)],slingR,4)
  def a(): back_(0,670,90,960,p['green'],p['green2']);tower(s,32,Y(700),30,96,p['red'],p['gold'],1,2);crest(s,46,Y(716),.55,4)
  def b(): back_(410,450,480,800,p['purple'],p['purple2']);vine(s,452,Y(470),452,Y(770),8,34,.7);crest(s,446,Y(560),.66,2);crest(s,452,Y(660),.5,1)
  def c(): s.rect(165,Y(1060),70,160,p['stone'],0);[s.rect(166+j*15-(i%2)*7,Y(1056)+i*11,14,10,p['stone'] if (i+j)%3 else p['stone2'],.5) for i in range(14) for j in range(5)]
  def d(): s.rect(245,Y(1100),60,200,p['stone'],0);[s.rect(246+j*15-(i%2)*7,Y(1096)+i*11,14,10,p['stone'] if (i+j)%3 else p['stone2'],.5) for i in range(18) for j in range(5)]
  def e(): back_(0,990,160,1168,p['purple'],p['purple2']);dragon(s,44,Y(1118),.42)
  def f(): back_(360,990,514,1168,p['green'],p['green2']);owl(s,476,Y(1118),.6)
  for pts,fn in zip(PLATES,(a,b,c,d,e,f)): clip(pts,fn,2.6)
  return s.svg()
def border(s,w,h,t):
  p=s.p
  for a,b,q in((ink_w:=p['sw']*1.5,0,p['ink']),): s.rect(t,t,w-2*t,h-2*t,'none',0,f'style="stroke:{p["ink"]};stroke-width:{8+p["sw"]*2}"');s.rect(t,t,w-2*t,h-2*t,'none',0,f'style="stroke:{p["gold"]};stroke-width:8"');s.rect(t,t,w-2*t,h-2*t,'none',0,f'style="stroke:{p["red"]};stroke-width:2"')
def back(k,w=1000,h=560):
  s=A(k,w,h);p=s.p;ground(s,0,0,w,h,3);t=44
  if k=='a': diaper(s,[(t,t),(w-t,t),(w-t,h-t),(t,h-t)],p['purple'],p['purple2'],44)
  elif k=='b':
    s.rect(t,t,w-2*t,h-2*t,p['paper2'],1)
    for q,c in((250,p['purple']),(196,p['water']),(140,p['gold'])):
      s.ell(500,230,q,q*.92,c,1.2)
      for j in range(20): a=2*PI*j/20;s.line(f'M{500+q*.74*math.cos(a):.0f},{230+q*.7*math.sin(a):.0f} L{500+q*math.cos(a):.0f},{230+q*.92*math.sin(a):.0f}',p['ink'],3.4)
  s.d.append(f'<clipPath id="bk"><rect x="{t}" y="{t}" width="{w-2*t}" height="{h-2*t}"/></clipPath>');s.add('<g clip-path="url(#bk)">')
  s.path(f'M0,400 C160,330 340,320 500,322 C660,320 840,330 1000,400 L1000,560 L0,560Z',p['green'],1.4)
  castle(s,500,382,2.1);dragon(s,196,262,1.05,1,True)
  water(s,20,980,418,70,3,7,46);s.path('M462,384 L538,384 L556,440 L444,440Z',p['brown'],1.4);[s.line(f'M{462+i*19},384 L{444+i*28},440',p['ink'],2) for i in range(1,4)]
  s.path('M0,474 C200,440 340,470 500,462 C680,454 820,446 1000,476 L1000,560 L0,560Z',p['green2'],1.4)
  croc(s,330,430,1.0);croc(s,690,436,.9,-1)
  catapult(s,150,414,1.5,-1,load='cabbage');rabbit(s,250,448,1.05,1,'fork');rabbit(s,90,470,1.0,1,'flag');snail(s,404,488,1.0,1,c=p['red'])
  knight(s,888,400,1.62,'hog',crown=True,shield=5,flip=1);knight(s,776,436,1.2,'badger',shield=2,flip=-1);knight(s,660,470,.95,'weasel',flip=-1,sword=True);owl(s,560,452,.7)
  s.e();border(s,w,h,t)
  for x0,y0,x1,y1,fl in((60,20,w-60,20,1),(60,h-20,w-60,h-20,-1),(20,60,20,h-60,-1),(w-20,60,w-20,h-60,1)): vine(s,x0,y0,x1,y1,8,42,.8,fl)
  for i,(x,y) in enumerate(((24,26),(w-24,26),(24,h-26),(w-24,h-26))): crest(s,x,y,.7,i)
  if k=='c': scroll(s,500,104,620,92);
  if k=='a': scroll(s,500,120,610,120)
  if k=='b': scroll(s,500,116,640,104,0,p['purple2'])
  title(s,500,{'a':152,'b':142,'c':124}[k],{'a':126,'b':112,'c':78}[k],False)
  return s.svg()
def ramps(k):
  """Two strips, 100 x 700 each: village and dragon. The entrance is at the bottom."""
  s=A(k,200,700);p=s.p
  for i,(c,c2,t) in enumerate(((p['green'],p['cream'],'Village'),(p['red'],p['gold2'],'Dragon'))):
    x=i*100;s.d.append(f'<clipPath id="r{i}"><rect x="{x}" y="0" width="100" height="700"/></clipPath>');s.add(f'<g clip-path="url(#r{i})">');s.rect(x,0,100,700,c,0)
    if i==0:
      s.rect(x+22,0,56,700,p['paper2'] if k!='b' else p['brown'],1);r=random.Random(2)
      for _ in range(70): s.ell(x+r.uniform(26,74),r.uniform(0,700),r.uniform(1.6,4),r.uniform(1.4,3),p['stone2'],.4)
      for yy in range(40,700,84): sprig(s,x+14,yy,.9,-8,p['red']);sprig(s,x+87,yy+40,.9,8,p['gold'])
      for yy in(80,250): rabbit(s,x+50,yy,.6,1,'fork')
    else:
      for row in range(36):
        for j in range(5): s.path(f'M{x+j*25-(row%2)*12.5},{row*20-6} q0,18 12.5,24 q12.5,-6 12.5,-24Z',p['red'] if (row+j)%3 else p['red2'],.6)
      for yy in range(30,480,60): s.poly([(x+50,yy-24),(x+62,yy+6),(x+38,yy+6)],p['gold'],.9)
    for u in(0,92): s.rect(x+u,0,8,700,p['gold'],1)
    for j in range(3): s.path(f'M{x+20},{690-j*30} l30,-24 l30,24 l0,-13 l-30,-24 l-30,24Z',c2,1.1)
    text(s,x+62,520,t,40,p['cream'],-90,p['ink'],.24);s.e()
  return s.svg()
def cap(k):
  """The bumpers are kitchen pots."""
  s=A(k,200,200);p=s.p;s.ell(100,100,99,99,p['ink'],0);s.ell(100,100,95,95,p['gold'],1);s.ell(100,100,72,72,p['brown'] if k!='b' else p['red'],1.4)
  r=random.Random(5)
  for i in range(7): a=2*PI*i/7;x,y=100+46*math.cos(a),100+46*math.sin(a);c=(p['gold'],p['green'],p['red'])[i%3];s.ell(x,y,11,10,c,1);s.ell(x-3,y-3,3,2.6,p['cream'],0,'opacity=".7"')
  s.g('translate(100,103) scale(1.0)');s.path('M-30,8 C-30,-20 30,-20 30,8 C24,18 -24,18 -30,8Z',p['cream'],1.2);s.path('M-8,-14 C-4,-30 4,-30 8,-14Z',p['cream'],1);[s.line(f'M{a},-6 q4,-8 0,-16',p['brown'],2.4) for a in(-16,14)];s.e()
  arctext(s,100,100,78,'Kitchen * Kitchen',22,p['ink'],sp=1.4);arctext(s,100,100,91,'Kitchen * Kitchen',22,p['ink'],True,sp=1.4);return s.svg()
def apron(k,w=948,h=112):
  s=A(k,w,h);p=s.p;ground(s,0,0,w,h,6)
  if k=='a': diaper(s,[(0,0),(w,0),(w,h),(0,h)],p['green'],p['green2'],26)
  for x,L in((20,('How to play','Hit the drawbridge, then the gate,','then shoot into the castle.')),(636,('Storm the crown','Finish all five feats, take four castles.','Then shoot the castle again.'))):
    s.rect(x,12,292,88,p['cream'],1.2,'rx="4"');s.rect(x+5,17,282,78,'none',.8,f'rx="3" style="stroke:{p["gold"]};stroke-width:2.4"');text(s,x+146,46,L[0],27,p['red2'])
    for i,t in enumerate(L[1:]): s.add(f'<text x="{x+146}" y="{66+i*17}" text-anchor="middle" font-family="DejaVu Sans,Arial,sans-serif" font-weight="700" font-size="11.5" fill="#24140c">{t}</text>')
  scroll(s,474,58,226,62,0,p['cream'] if k!='b' else p['purple2']);title(s,474,{'a':72,'b':68,'c':66}[k],{'a':46,'b':38,'c':29}[k],False);return s.svg()
def side(k,w=1168,h=90):
  s=A(k,w,h);p=s.p;ground(s,0,0,w,h,8)
  if k=='a': diaper(s,[(0,0),(w,0),(w,h),(0,h)],p['purple'],p['purple2'],24)
  s.path(f'M0,66 Q300,54 600,64 T{w},60 L{w},{h} L0,{h}Z',p['green'],1)
  for i,x in enumerate((60,150,240)): rabbit(s,x,46,.55,1,('fork','flag','axe')[i])
  catapult(s,350,60,.62,-1);castle(s,520,72,.5);snail(s,660,58,.56,1);snail(s,790,58,.56,-1,c=p['red'])
  for i,x in enumerate((890,960,1030)): knight(s,x,44,.5,('badger','weasel','stoat')[i],flip=-1,shield=i)
  dragon(s,1110,50,.5,-1);s.rect(-2,0,w+4,5,p['gold'],1);s.rect(-2,h-5,w+4,5,p['gold'],1);return s.svg()
ALL=dict(playfield=(playfield,514,1168,3.4),plastics=(plastics,514,1168,3.2),back=(back,1000,560,1.7),ramps=(ramps,200,700,1.6),cap=(cap,200,200,1.6),apron=(apron,948,112,1.9),side=(side,1168,90,1.8))
if __name__=='__main__':
  out=sys.argv[1] if len(sys.argv)>1 else 'svg';os.makedirs(out,exist_ok=True)
  for k in 'abc':
    for n,(f,w,h,z) in ALL.items(): open(f'{out}/{n}-{k}.svg','w').write(f(k))
  json.dump({n:v[1:] for n,v in ALL.items()},open(f'{out}/sizes.json','w'))
