"""Build the two maps in the comparison lab from Larch's mesh bundle.
Usage: python3 tools/build-paired.py [directory containing exterior.npz, twin.npz, XL.npz]
Uses numpy and scipy. Only the disk of radius .53 is presented. The two
maps agree on the same refined seam and may use a common exterior.
"""
from pathlib import Path
from collections import Counter,defaultdict
from itertools import combinations
import sys,base64,json
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sl

root=Path(__file__).resolve().parents[1]
out=root/'play/spheres/four-sphere/between'
base=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'four-sphere/mesh4d/meshes'

def mesh(n):return np.load(base/(n+'.npz'))
E=mesh('exterior')
W,ix=np.unique(E['lab'][:,:2],return_inverse=True)
def incidence(edges,n):
 u,v=edges.T;i=np.arange(len(u))
 return sp.coo_matrix((np.r_[np.ones(len(i)),-np.ones(len(i))],(np.r_[i,i],np.r_[v,u])),shape=(len(i),n)).tocsr()
L=E['lab'][:,2:]
D=incidence(ix.reshape(-1,2),len(W))
p=np.zeros((len(W),3))
p[1:]=sl.spsolve((D.T@D)[1:,1:],(-D.T@L)[1:])
H=D@p+L
labs=np.sort(E['P'][E['tag']==9],1)[:,:4]

# Smooth the old meridian phase on the shared boundary as in Élie's
# sections.py. Refine long edges before taking straight chords of the circle.
def recipe(h,cut=.315):
 angles={int(a):v for a,v in zip(W,p@h)}
 w={tuple(sorted([a,b])):(v if a<b else -v) for (a,b),v in zip(E['lab'][:,:2],H@h)}
 cells=set(map(tuple,labs))
 ops=[]
 while True:
  (a,b),v=max(w.items(),key=lambda i:(abs(i[1]),i[0]))
  if abs(v)<cut:break
  group=[f for f in cells if a in f and b in f]
  assert group and len(ops)<5000
  j=4000000+len(ops);ops.append((a,b,j));angles[j]=angles[a]+v/2
  def step(x,y):return 0 if x==y else w[x,y] if x<y else -w[y,x]
  for k in {i for f in group for i in f}:w[k,j]=step(k,a)+v/2
  del w[a,b]
  for f in group:
   cells.remove(f)
   for i in (a,b):cells.add(tuple(x for x in f if x!=i)+(j,))
 B=np.asarray(sorted(angles.keys()))
 t=np.array([angles[i] for i in B])
 fixed=np.rint(1e8*np.c_[np.cos(2*np.pi*t),np.sin(2*np.pi*t)])
 print('split',len(ops),len(cells),'min radius',np.cos(np.pi*max(abs(x)for x in w.values())))
 assert len(ops)==246 and len(cells)==1976
 assert np.cos(np.pi*max(abs(x) for x in w.values()))>.54
 # Check the winding of the rounded boundary values against the inherited
 # lifts. At all edges the principal arc is now unambiguous.
 angle=dict(zip(B,np.arctan2(fixed[:,1],fixed[:,0])/(2*np.pi)))
 assert max(abs((angle[j]-angle[i]+.5)%1-.5-d) for (i,j),d in w.items())<1e-7
 return B,fixed,ops
def fill(key,ops):
 f=mesh(key)
 C=np.sort(f['P'][f['tag']==2],axis=1)
 for a,b,j in ops:
  mask=(C==a).any(1)&(C==b).any(1)
  T=C[mask]
  C=np.vstack((C[~mask],np.where(T==a,j,T),np.where(T==b,j,T)))
 return np.sort(C,axis=1)
def extend(C,B,fixed):
 V,idx=np.unique(C,return_inverse=True)
 C=idx.reshape(-1,5)
 b=np.searchsorted(V,B);u=np.setdiff1d(np.arange(len(V)),b)
 edges=C[:,list(combinations(range(5),2))].reshape(-1,2)
 unique=np.unique(edges[:,0]*len(V)+edges[:,1])
 e=np.c_[unique//len(V),unique%len(V)]
 G=incidence(e,len(V));A=G.T@G
 y=np.zeros((len(V),2));y[b]=fixed
 y[u]=sl.spsolve(A[u,:][:,u],-A[u,:][:,b]@fixed)
 Y=np.rint(y).astype(np.int64)
 print('mesh',len(C),len(V),'unique',len(np.unique(Y,axis=0)),'min mean max r',np.percentile(np.linalg.norm(Y,axis=1)/1e8,[0,25,50,75,100]))
 return V,C,Y,e

# Extend the two marked integer cocycles over each filling, then check
# all triangle sums and boundary restrictions exactly.
def solve(V,C,edges,coeff,B,ops):
 # prescribe seam classes. Inserted midpoint takes value at smaller endpoint.
 n=len(V);NE=len(edges)
 A=incidence(edges,n)
 f={tuple(sorted((a,b))):(x if a<b else -x) for (a,b),x in zip(E['lab'][:,:2],L@coeff)}
 src={i:i for i in W}
 for a,b,w in ops:src[w]=src[a]
 def get(a,b):return np.zeros(2,int) if a==b else f[a,b] if a<b else -f[b,a]
 seam=np.isin(V,B);fixed=seam[edges].all(1)
 # Check if there are any non-boundary edges connecting two seam vertices
 p=np.zeros((NE,2),int)
 for e in np.flatnonzero(fixed):
  i,j=V[edges[e]]
  p[e]=get(src[i],src[j])
 F=np.unique(C[:,list(combinations(range(5),3))].reshape(-1,3),axis=0)
 edgecode=edges[:,0]*n+edges[:,1]
 a,b,c=F.T
 ids=np.searchsorted(edgecode,np.stack([a*n+b,b*n+c,a*n+c],axis=1))
 D=sp.coo_matrix((np.tile([1.,1.,-1.],len(F)),(np.arange(len(F)).repeat(3),ids.ravel())),shape=(len(F),NE)).tocsr()
 R=sp.vstack([D,A[:,~seam].T]).tocsr()
 rhs=-(R@p);M=R[:,~fixed];S=(M.T@M).tocsr()
 print(len(V),S.shape,S.nnz,flush=True)
 h=p.astype(float); h[~fixed]=np.column_stack([sl.cg(S,v,rtol=1e-11,maxiter=2500)[0]for v in (M.T@rhs).T])
 print('harmonic residual',np.max(abs(R@h),0),flush=True)
 # gauge to zero on a tree rooted at all marked boundary vertices
 tree=np.zeros((n,2));seen=set(np.flatnonzero(seam));q=list(seen)
 adj=[[] for v in V]
 for i,(a,b) in enumerate(edges):
  adj[a].append((b,i,1));adj[b].append((a,i,-1))
 for a in q:
  for b,i,sgn in adj[a]:
   if b in seen:continue
   q.append(b);seen.add(b);tree[b]=tree[a]-sgn*h[i]
 U=h+A@tree
 print('max dist to int',abs(U-np.rint(U)).max(0))
 K=np.rint(U).astype(int)
 print('triangle error',(abs(D@K)>0).sum(0))
 assert (D@K==0).all() and np.array_equal(K[fixed],p[fixed])
 return K,h

def orient(C):
 facets={};adj=[[] for _ in C]
 for i,t in enumerate(map(tuple,C.tolist())):
  for j in range(5):
   face=t[:j]+t[j+1:]
   if face not in facets:facets[face]=(i,j)
   else:
    k,l=facets.pop(face);sgn=1 if (j-l)%2 else -1
    adj[i].append((k,sgn));adj[k].append((i,sgn))
 sign=np.zeros(len(C),np.int8)
 sign[0]=1;q=[0]
 for v in q:
  for w,s in adj[v]:
   if not sign[w]:sign[w]=sign[v]*s;q.append(w)
   assert sign[v]*s==sign[w]
 assert sign.all()
 return sign

def critical(Y,cells):
 C=[tuple(row) for row in cells.tolist()]
 T=Counter(f for c in C for f in combinations(c,4))
 boundary=set(e for f,n in T.items() if n==1 for e in combinations(f,2))
 B=set(i for e in boundary for i in e)
 E=defaultdict(list)
 for c in C:
  for a,b in combinations(c,2):
   if (a,b) not in boundary:E[a,b].append(tuple(i for i in c if i!=a and i!=b))
 xy=Y.tolist()
 def sign(a,b,c):
  x,y=xy[a];X,Y=xy[b];s,t=xy[c]
  return (X-x)*(t-y)-(Y-y)*(s-x)
 def crit(a,b,tri):
  where={v:sign(a,b,v) for f in tri for v in f}
  assert 0 not in where.values()
  nbr=defaultdict(set)
  for f in tri:
   e=[(i,j) for i,j in combinations(f,2) if (where[i]>0)!=(where[j]>0)]
   if e:
    i,j=e;nbr[i].add(j);nbr[j].add(i)
  k=0
  while nbr:
   k+=1;q=[next(iter(nbr))]
   for i in q:
    if i in nbr:q.extend(nbr.pop(i))
  return k
 assert all(sum(t*t for t in xy[i]) > 53000000**2 for i in B)
 return [(a,b,r) for (a,b),tri in E.items() if (r:=crit(a,b,tri))!=1]

def build(key,B,fixed,ops):
 V,C,Y,e=extend(fill(key,ops),B,fixed)
 # Label columns in this build use (z, -delta, mu). The forms kill
 # (1,0,0) in the standard piece and (3,1,0) in the X_L piece.
 coeff=np.array([[0,-1,0] if key=='twin' else [1,-3,0],[0,0,1]]).T
 K,_=solve(V,C,e,coeff,B,ops)
 # Spectral coordinates are only for drawing. They enter no measurement.
 A=incidence(e,len(V))
 M=(A.T@A).astype(float)
 _,z=sl.eigsh(M,k=7,M=sp.diags(M.diagonal()),sigma=-.00000001,tol=1e-10,v0=np.ones(len(V)))
 z=(z[:,1:4]-z[:,1:4].mean(0))/z[:,1:4].std(0)
 arcs=critical(Y,C)
 print(key,len(arcs),'critical edges')
 def pack(x):return base64.b64encode(x.tobytes()).decode()
 return dict(labels=V.tolist(),xy=Y.tolist(),z=np.rint(z*10000).astype(int).tolist(),
             orient=pack(orient(C)),cocycles=np.c_[e,K][K.any(1)].tolist(),
             packed=pack(C.astype('<u2')),critical=arcs,dots=[])

if __name__=='__main__':
 outside=np.sort(E['P'][E['tag']<2],1)
 for name in ('XL','twin'):
  data=mesh(name)
  assert np.array_equal(outside,np.sort(data['P'][data['tag']<2],1))
  assert np.array_equal(W,np.intersect1d(outside,data['P'][data['tag']==2]))
 B,fixed,ops=recipe([1,0,0])
 pair=[build(name,B,fixed,ops) for name in ('twin','XL')]
 (out/'paired-data.js').write_text('// Generated by tools/build-paired.py. Coordinates are in units of 1e-8.\nwindow.PAIR_DATA='+json.dumps(pair,separators=(',',':'))+';\n')
