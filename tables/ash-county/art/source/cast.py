"""Sculpts and prints the figures of Ash County. usage: cast8.py <out> [q|x] [names]"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../tools/paint')]
from paint import render,half,save;from advert import advert,terminal
SK=('#c87a4a','#f0b88a','#fce0c0');NA=('#0c1c44','#24488c','#5a8ad0');YE=('#c88a10','#f8c82a','#fff0a0');RE=('#7a1410','#d0382a','#f88a6a');CR=('#c8b890','#f4ead0','#fffcf0');TE=('#14504c','#3a9a90','#a0dcc8');ST=('#4a6478','#9ab4c0','#f0f8f8');DK=('#0c1428','#1c2844','#4a5a80');BR=('#4a2414','#8a4a28','#c8865a')
BASE={1:SK,2:('#f8c82a','#fff0a0','#ffffff'),3:CR,4:DK,5:ST,6:BR,7:NA,8:TE,9:('#0c1c34','#1c3a5a','#6ab0c8'),10:RE,11:YE,12:CR}
Z=('#4a5a30','#8a9a58','#c8d098')
F={
'wife':(0,dict(SHOT='1.45f,-.02f,-.05f',VIEW='.30f,-.04f,0',KEYL='-.35f,-1.0f,.02f'),{7:YE,8:('#4a5a30','#8a9a58','#c8d098')}),
'seller':(1,dict(SHOT='1.35f,-.05f,.05f',VIEW='.28f,-.03f,0'),{6:('#1c1420','#3a2c40','#6a5a78')}),
'suit':(2,dict(SHOT='1.30f,0,-.0f',VIEW='.35f,-.05f,0'),{}),
'lazarus':(3,dict(SHOT='1.25f,0,.12f',VIEW='.30f,-.04f,0'),{1:('#6a4a34','#a8805a','#dcb890'),7:DK,8:BR}),
'bertha':(4,dict(SHOT='1.45f,.0f,.02f',VIEW='.24f,-.10f,0',KEYL='-.35f,-.95f,.35f'),{1:('#8a4a44','#c88278','#f0c0b0'),8:Z,6:('#2c1c18','#5a3a30','#9a7060')}),
'roach':(5,dict(SHOT='1.35f,0,-.05f',VIEW='.65f,-.75f,0'),{1:BR,8:('#6a3a1c','#b87840','#e8b880'),11:('#5a2c14','#a05a2c','#d8965a')}),
'tex':(6,dict(SHOT='1.35f,0,-.03f',VIEW='.35f,-.10f,0'),{6:BR,8:('#a8682c','#e0a85a','#f8dca0'),7:BR}),
'bottle':(7,dict(SHOT='1.25f,0,0',VIEW='.10f,-.06f,.12f'),{9:('#4a1c10','#a8481c','#f0a05a'),11:CR,10:RE,12:YE}),
'bomb':(8,dict(SHOT='1.10f,0,0',VIEW='.12f,-.03f,.35f'),{11:('#3a5a4a','#6a9478','#b8d8b8')}),
}
WARM=lambda p,f=.72:{m:tuple('#%02x%02x%02x'%tuple(int(min(255,(int(c[i:i+2],16)*.62+k*.38)*t)) for i,k,t in((1,190,1.06),(3,110,.90),(5,60,.70))) for c in q) for m,q in p.items()}
if __name__=='__main__':
  OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);Q=len(sys.argv)>2 and sys.argv[2]=='q';only=sys.argv[3].split(',') if len(sys.argv)>3 else F
  for n in only:
    w,d,p=F[n];b=render('ash','c8'+n,WHAT=w,SIZE=(560 if Q else 1800 if n in('wife','seller','suit') else 1300),**{'KEYL':'-.55f,-.80f,.45f',**d});fin=(lambda a:a) if Q else half;pal={**BASE,**p}
    save(fin(advert(b,pal,'#101c3c',len(n))),f'{OUT}/{n}-a.png')
    if not Q: save(fin(terminal(b)),f'{OUT}/{n}-b.png');save(fin(advert(b,WARM(pal),'#1c0c08',len(n),edge='#ffc060')),f'{OUT}/{n}-c.png')
    print(n,flush=True)
