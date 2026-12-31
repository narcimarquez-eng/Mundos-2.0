import json,numpy as np
from collections import defaultdict
o=json.load(open('lobo.json'));P=np.array(o['POSITION']).reshape(-1,3);J=np.array(o['JOINTS_0']).reshape(-1,4);W=np.array(o['WEIGHTS_0']).reshape(-1,4);I=np.array(o['ibm']).reshape(-1,4,4).transpose(0,2,1)
G=[]
for j in o['joints']:G.append(np.array(j['t'])+(G[j['p']] if j['p']>=0 else 0))
G=np.array(G);V=np.einsum('nij,nj->ni',I[J[:,0]],np.c_[P,np.ones(len(P))])[:,:3]+G[J[:,0]]
C=np.array(o['COLOR_0']).reshape(len(V),-1)
u,inv=np.unique(V.round(4),axis=0,return_inverse=True);inv=inv.ravel();F=inv[np.array(o['idx'])].reshape(-1,3)
p=list(range(len(u)))
def f(a):
  while p[a]!=a:p[a]=p[p[a]];a=p[a]
  return a
for t in F:
  a=f(t[0])
  for b in t[1:]:p[f(b)]=a
r=np.array([f(i) for i in range(len(u))])
for k in np.unique(r):
  m=r==k; c=C[r[inv]==k]
np.savez('m.npz',V=V,u=u,inv=inv,F=F,comp=r[inv],C=C)
