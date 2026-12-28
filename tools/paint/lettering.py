"""Lettering, lamp rings and frames as SVG over painted backdrops. Shared by the tables."""
import base64,json,os
class Sheet:
  def __init__(s,table,bg,pal,title_font,label_font,width=514,weights=None):
    t=json.load(open(table));s.lamps=[l for l in t['lamps'] if not l.get('deck')];s.bg,s.P,s.tf,s.lf,s.W,s.H=bg,pal,title_font,label_font,width,1168;s.w=weights or {}
  def font(s,n): return base64.b64encode(open(f'node_modules/@fontsource/{n}/files/{n}-latin-{s.w.get(n,400)}-normal.woff2','rb').read()).decode()
  def Y(s,v): return s.H-v
  def text(s,x,y,t,size,c,edge=None,rot=0,font=None,ew=.3,sp=.2,anchor='middle'):
    e=f'stroke="{edge}" stroke-width="{size*ew:.2f}" stroke-linejoin="round" paint-order="stroke"' if edge else ''
    return f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" font-family="{font or s.lf}" font-size="{size}" letter-spacing="{sp}" fill="{c}" {e} transform="rotate({rot} {x:.1f} {y:.1f})">{t}</text>'
  def page(s,k,name,w,h,body):
    img=base64.b64encode(open(f'{s.bg}/{name}-{k}.jpg','rb').read()).decode();fnt=''.join(f'@font-face{{font-family:{n};src:url(data:font/woff2;base64,{s.font(n)})}}' for n in{s.tf,s.lf})
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><defs><style>{fnt}</style><filter id="r" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.5"/></filter></defs><image href="data:image/jpeg;base64,{img}" width="{w}" height="{h}" preserveAspectRatio="none"/>{body}</svg>'
  def title(s,x,y,size,t,fill,edge,shade=None,sp=.02): return f'<g filter="url(#r)">'+(s.text(x+size*.045,y+size*.06,t,size,shade,shade,0,s.tf,.22,size*sp) if shade else '')+s.text(x,y,t,size,fill,edge,0,s.tf,.2,size*sp)+'</g>'
  def ring(s,l,p):
    x,y,z=l['pos'][0],s.Y(l['pos'][1]),l.get('size',9);c=l.get('color','#ffffff');ink,rim=p['ink'],p['ring']
    if l.get('shape','round')=='round': return f'<circle cx="{x}" cy="{y}" r="{z+4.4}" fill="{ink}"/><circle cx="{x}" cy="{y}" r="{z+2.5}" fill="none" stroke="{rim}" stroke-width="1.9"/><circle cx="{x}" cy="{y}" r="{z+1}" fill="#0b0a0c"/>'
    if l.get('shape')=='bar': return f'<g transform="rotate({-l.get("angle",0)} {x} {y})">'+''.join(f'<rect x="{x-z*1.5-d}" y="{y-z*.55-d}" width="{z*3+2*d}" height="{z*1.1+2*d}" rx="2" fill="{col}"/>' for d,col in((3,ink),(1.6,rim),(.2,'#0b0a0c')))+'</g>'
    q=lambda k:f'{x},{y-z*1.35*k} {x+z*.95*k},{y+z*.8*k} {x-z*.95*k},{y+z*.8*k}';o=''
    for col,k,w in((ink,1,10),(rim,1,6),('#0b0a0c',1,2)): o+=f'<polygon points="{q(k)}" fill="{col}" stroke="{col}" stroke-width="{w}" stroke-linejoin="round"/>'
    return f'<g transform="rotate({-l.get("angle",0)} {x} {y})">{o}</g>'
  def rings(s,p,labels=True):
    o=''.join(s.ring(l,p) for l in s.lamps)
    if labels:
      for l in s.lamps:
        if l.get('label') and not l['label'].isdigit(): z=l.get('size',9);o+=s.text(l['pos'][0],s.Y(l['pos'][1])+z+11.4,l['label'],7,p['txt'],p['ink'],0,None,.4,.1)
    return o
  def names(s,p,rows): return ''.join(s.text(x,s.Y(y),t,z,p[c],p['ink'],r) for x,y,t,z,r,c in rows)
  def card(s,x,y,w,h,head,lines,p,fill=None,ink=None,accent=None,size=11.4):
    return f'<g filter="url(#r)"><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill or p["paper"]}"/><rect x="{x+4}" y="{y+4}" width="{w-8}" height="{h-8}" fill="none" stroke="{accent or p["red"]}" stroke-width="1.6"/></g>'+s.text(x+w/2,y+28,head,20,accent or p['red'])+''.join(s.text(x+w/2,y+48+i*17,t,size,ink or p['dark'],None,0,None,0,0) for i,t in enumerate(lines))
  def frames(s,plates,p,edge='red'):
    o=''
    for d in plates: q=' '.join(f'{x},{s.Y(y)}' for x,y in d);o+=f'<polygon points="{q}" fill="none" stroke="{p["ink"]}" stroke-width="6" stroke-linejoin="round"/><polygon points="{q}" fill="none" stroke="{p[edge]}" stroke-width="2.4" stroke-linejoin="round"/>'
    return o
  def write(s,out,pages,looks='abc'):
    os.makedirs(out,exist_ok=True)
    for k in looks:
      for n,(f,w,h,z) in pages.items(): open(f'{out}/{n}-{k}.svg','w').write(s.page(k,n,w,h,f(k)))
    json.dump({n:v[1:] for n,v in pages.items()},open(f'{out}/sizes.json','w'))
