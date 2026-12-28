"""Turns a sculpture into a small 3D model for the game.
mesh.py <figure.c> <out.mesh> x0 y0 z0 x1 y1 z1 [triangles] [grid] [-DNAME=VALUE ...]
File: "BMSH", vertices, triangles (uint32), box (6 float32), then int16 x3 positions, uint8 material, uint8 shade, uint16 x3 corners."""
import sys,subprocess,os,numpy as np,struct
from skimage.measure import marching_cubes
import fast_simplification as fs
def build(src,out,box,tris=9000,n=150,defs=()):
  x='/tmp/mesh.x';subprocess.run(['gcc','-O3','-march=native','-ffast-math','-w','-I'+os.path.dirname(os.path.abspath(__file__)),*defs,src,'-o',x,'-lm','-lpthread'],check=True)
  subprocess.run([x,'grid','/tmp/g.bin',str(n),*map(str,box)],check=True);d=np.fromfile('/tmp/g.bin','i4',3);g=np.fromfile('/tmp/g.bin','f4',offset=12).reshape(d[2],d[1],d[0])
  g=np.pad(g,1,constant_values=9.);V,F,_,_=marching_cubes(g,0.);V=V[:,::-1]-1;b=np.float32(box);V=b[:3]+V*(b[3:]-b[:3])/(d-1)
  if len(F)>tris: V,F=fs.simplify(V.astype('f4'),F.astype('u4'),target_count=tris)
  t=V[F];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);N=np.zeros_like(V)
  for i in range(3): np.add.at(N,F[:,i],fn)
  N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
  # which way is out? the shape itself knows
  np.hstack([V+N*.03,N]).astype('f4').tofile('/tmp/p.bin')
  if np.mean(np.einsum('ij,ij->i',N,V-V.mean(0)))<0: N=-N;F=F[:,::-1]
  np.hstack([V,N]).astype('f4').tofile('/tmp/p.bin');subprocess.run([x,'at','/tmp/p.bin','/tmp/q.bin'],check=True);q=np.fromfile('/tmp/q.bin','f4').reshape(-1,2)
  lo,hi=V.min(0),V.max(0);p=np.round((V-lo)/(hi-lo)*65534-32767).astype('i2');assert len(V)<65536
  open(out,'wb').write(b'BMSH'+struct.pack('<II',len(V),len(F))+np.float32([*lo,*hi]).tobytes()+p.tobytes()+q[:,0].astype('u1').tobytes()+(q[:,1]*255).astype('u1').tobytes()+F.astype('u2').tobytes())
  print(os.path.basename(out),len(V),len(F),os.path.getsize(out)//1024,'KB',lo.round(2),hi.round(2),'materials',sorted(set(q[:,0].astype(int))))
if __name__=='__main__':
  a=[x for x in sys.argv[1:] if not x.startswith('-D')];d=[x for x in sys.argv if x.startswith('-D')]
  build(a[0],a[1],[float(x) for x in a[2:8]],int(a[8]) if len(a)>8 else 9000,int(a[9]) if len(a)>9 else 150,d)
