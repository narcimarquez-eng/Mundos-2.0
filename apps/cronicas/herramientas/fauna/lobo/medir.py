# mide sobre un GLB decodificado (dec.mjs): suelo y deslizamiento de las zarpas
import json,sys,numpy as np
from scipy.spatial.transform import Rotation as Ro,Slerp
V=dict(Walk=.85,Trot=1.37,Run=4.21)
for f in sys.argv[1:]:
  o=json.load(open(f));P=np.array(o['POSITION']).reshape(-1,3);J=np.array(o['JOINTS_0']).reshape(-1,4);W=np.array(o['WEIGHTS_0']).reshape(-1,4);I=np.array(o['ibm']).reshape(-1,4,4).transpose(0,2,1);js=o['joints'];nm=[j['n'] for j in js]
  toe=[nm.index(a+'Toe') for a in('LeftFront','RightFront','LeftHind','RightHind')]
  dom=J[np.arange(len(J)),W.argmax(1)]
  print(f,len(js),'huesos')
  for a in o['anims']:
    ch={(c[0],c[1]):(np.array(c[2]),np.array(c[3])) for c in a['ch']};T=max(c[2][-1] for c in a['ch']);ts=np.linspace(0,T,97);R={}
    for k,(t,v) in ch.items():
      if k[1]=='rotation':
        q=Ro.from_quat(v.reshape(-1,4));R[k[0]]=(Slerp(t,q)(np.clip(ts,t[0],t[-1])) if len(t)>1 else Ro.from_quat(np.repeat(q.as_quat(),97,0))).as_matrix()
      else:v=v.reshape(-1,3);R[k[0]+'t']=np.stack([np.interp(ts,t,v[:,i]) for i in range(3)],1)
    lows=[];pw=[]
    for n in range(97):
      M=[]
      for j in js:
        m=np.eye(4);m[:3,:3]=R[j['n']][n] if j['n'] in R else np.eye(3);m[:3,3]=R[j['n']+'t'][n] if j['n']+'t' in R else j['t'];M.append(m if j['p']<0 else M[j['p']]@m)
      S=np.array(M)@I;X=np.einsum('vkij,vj->vki',S[J],np.c_[P,np.ones(len(P))])[...,:3];X=np.einsum('vk,vki->vi',W,X);lows.append(X[:,1].min());pw.append([[X[dom==t][:,1].min(),X[dom==t][:,2].mean()] for t in toe])
    pw=np.array(pw);s=''
    if a['n'] in V:
      dz=np.diff(pw[:,:,1],axis=0)/(T/96);c=(pw[1:,:,0]<.012)&(pw[:-1,:,0]<.012);sl=dz[c];s=f"apoyo {c.mean():.2f}, velocidad de la planta {-np.median(sl):.2f} ± {sl.std():.2f}"
    print(f"  {a['n']:7s}{T:5.2f}s  punto más bajo {min(lows):+.3f}  {s}")
