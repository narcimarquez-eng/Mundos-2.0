# mide sobre el GLB ya montado (glb.mjs): penetración en el suelo y deslizamiento de las botas
import json,sys,numpy as np
from scipy.spatial.transform import Rotation as Ro,Slerp
V=dict(Walk=1.25,run=3.6)
for f in sys.argv[1:]:
  o=json.load(open(f));I=np.array(o['ibm']).reshape(-1,4,4).transpose(0,2,1);N=o['nodes'];P,J,W=(np.concatenate([np.array(p[k]).reshape(-1,d) for p in o['prims']]) for k,d in(('POSITION',3),('JOINTS_0',4),('WEIGHTS_0',4)));J=J.astype(int)
  nm=[N[j]['n'] for j in o['joints']];dom=J[np.arange(len(J)),W.argmax(1)];orden=[];
  def prof(i):return 0 if N[i]['p']<0 else 1+prof(N[i]['p'])
  orden=sorted(range(len(N)),key=prof);print(f,len(nm),'huesos')
  for a in o['anims']:
    ch={(c[0],c[1]):(np.array(c[2]),np.array(c[3])) for c in a['ch']};T=max(c[2][-1] for c in a['ch']);n=61;ts=np.linspace(0,T,n);L=np.zeros((len(N),n,4,4));G=L.copy()
    for i,k in enumerate(N):
      q=ch.get((k['n'],'rotation'));t=ch.get((k['n'],'translation'));s=ch.get((k['n'],'scale'))
      R=np.repeat(Ro.from_quat(k['r']).as_matrix()[None],n,0) if q is None else (Slerp(q[0],Ro.from_quat(q[1].reshape(-1,4)))(np.clip(ts,q[0][0],q[0][-1])).as_matrix() if len(q[0])>1 else np.repeat(Ro.from_quat(q[1]).as_matrix()[None],n,0))
      iv=lambda c,d:np.repeat(np.array(d)[None],n,0) if c is None else np.stack([np.interp(ts,c[0],c[1].reshape(-1,3)[:,j]) for j in range(3)],1)
      L[i,:,:3,:3]=R*iv(s,k['s'])[:,None,:];L[i,:,:3,3]=iv(t,k['t']);L[i,:,3,3]=1
    for i in orden:G[i]=L[i] if N[i]['p']<0 else G[N[i]['p']]@L[i]
    lo=[];pi=[];pj=[nm.index(s+'Foot') for s in('Left','Right')]
    for t in range(n):
      M=G[o['joints'],t]@I;Y=np.einsum('bij,vj->bvi',M[:,:3,:3],P)+M[:,None,:3,3];X=sum(W[:,k,None]*Y[J[:,k],np.arange(len(P))] for k in range(4));lo.append(X[:,1].min())
      if t==0:pun=[np.where((dom==j)&(X[:,1]<X[dom==j][:,1].min()+.3))[0] for j in pj]
      pi.append([X[q] for q in pun])
    s=''
    if a['n'] in V:
      sl=[]
      for k in(0,1):
        A=np.array([x[k] for x in pi]);b=A[:,:,1].argmin(1)
        for t in range(n-1):
          if A[t,b[t],1]<.012 and A[t+1,b[t],1]<.02:sl.append(-(A[t+1,b[t],2]-A[t,b[t],2])/(T/(n-1)))
      if sl:s=f"planta {np.median(sl):.2f} u/s (debe ser {V[a['n']]}), apoyo {len(sl)/2/(n-1):.2f}"
    print(f"  {a['n']:14s}{T:5.2f}s  punto más bajo {min(lo):+.3f}  inicio {lo[0]:+.3f}  {s}")
