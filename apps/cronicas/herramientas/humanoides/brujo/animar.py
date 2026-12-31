"""Chamán: faldones, mangas, libro y bastón con hueso propio, y animaciones por IK (pies y bastón apoyados en el suelo)."""
import json,numpy as np,sys
from scipy.interpolate import PchipInterpolator as Pc
from scipy.spatial.transform import Rotation as Ro
o=json.load(open('original.json'));N=o['nodes'];D=np.pi/180
IB=np.array(o['ibm']).reshape(-1,4,4).transpose(0,2,1);B=np.linalg.inv(IB);nm=[N[j]['n'] for j in o['joints']];ix=lambda n:nm.index(n)
sc=np.linalg.norm(B[0][:3,0]);p0=o['prims'][0];P0=np.array(p0['POSITION']).reshape(-1,3);J0=np.array(p0['JOINTS_0']).reshape(-1,4);W0=np.array(p0['WEIGHTS_0']).reshape(-1,4)
OR=np.array([B[0][0,3],P0[:,1].min(),B[0][2,3]]);X=lambda p:(np.asarray(p,float)-OR)/sc      # espacio de enlace -> metros, pies en 0
BR=[b[:3,:3]/np.linalg.norm(b[:3,0]) for b in B];Q=[X(b[:3,3]) for b in B]
PAR={'Hips':None,'Chest':'Hips','Neck':'Chest','Head':'Neck'}
for s in('Left','Right'):PAR.update({s+'Arm':'Chest',s+'ForeArm':s+'Arm',s+'Hand':s+'ForeArm',s+'UpLeg':'Hips',s+'Leg':s+'UpLeg',s+'Foot':s+'Leg'})
# islas de la malla
u,inv=np.unique(P0.round(4),axis=0,return_inverse=True);inv=inv.ravel();q=list(range(len(u)))
def f_(a):
  while q[a]!=a:q[a]=q[q[a]];a=q[a]
  return a
for t in inv[np.array(p0['idx']).reshape(-1,3)]:
  for b in t[1:]:q[f_(b)]=f_(t[0])
isla=np.array([f_(i) for i in range(len(u))])[inv];P=P0.copy()
M_=lambda c:(-.214-c[0],c[1],c[2])
FALDA={'LD':((.10,.07,-.02),(.14,-.30,.05)),'LA':((.08,.07,-.27),(.12,-.30,-.40))};FALDA.update({'R'+k[1]:tuple(M_(c) for c in v) for k,v in list(FALDA.items())});FALDA['F']=((-.107,.07,.03),(-.107,-.24,.075))
NUEVOS={}
for k,(a_,b_) in FALDA.items():NUEVOS[f'Falda_{k}1']=('Hips',a_);NUEVOS[f'Falda_{k}2']=(f'Falda_{k}1',b_)
jt=lambda n:B[nm.index(n)][:3,3].copy()
EJE={s:(lambda a:a/np.linalg.norm(a))(jt(s+'Hand')-jt(s+'ForeArm')) for s in('Left','Right')}
for s in('Left','Right'):NUEVOS['Manga_'+s[0]]=(s+'ForeArm',tuple(jt(s+'ForeArm')+EJE[s]*.10))
NUEVOS['Libro']=('LeftHand',(.42,.21,.20));NUEVOS['Baston']=('RightHand',tuple(jt('RightHand')));NUEVOS['Cristal']=('Baston',(-.325,.82,.403))     # sin malla: de ahí sale el orbe
for n,(p,c) in NUEVOS.items():nm.append(n);BR.append(np.eye(3));Q.append(X(c));PAR[n]=p
Q=np.array(Q);NB=len(nm);par=[ix(PAR[n]) if PAR[n] else -1 for n in nm];REL=np.array([Q[i]-(Q[par[i]] if par[i]>=0 else 0) for i in range(NB)])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
w=np.zeros((len(P),NB));np.add.at(w,(np.repeat(np.arange(len(P)),4),J0.ravel()),W0.ravel())
def setw(m,d):
  w[m]=0
  for n,x in d.items():w[m,ix(n)]+=x[m]
dom=J0[:,0];y=P[:,1];z=P[:,2]
islas=[(c,isla==c) for c in np.unique(isla)];hd=lambda m:nm[dom[m][0]]
FF=np.zeros(len(P),bool);FL,FR,LIB,BAS,MAN=(FF.copy() for _ in range(5))
c_=ss(.14,.42,y);t_=dom==ix('Chest');setw(t_,{'Hips':1-c_,'Chest':c_})
for c,m in islas:
  lo,hi=P0[m].min(0),P0[m].max(0);h=hd(m)
  if h=='Chest' and hi[1]<.2 and lo[1]<-.15:(FF if lo[0]<-.2 and hi[0]>0 else FL if hi[0]>.2 else FR)[m]=1
  if h=='LeftHand' and m.sum()<200:LIB|=m       # la mano (261 vértices) no es libro
  if h=='RightHand' and m.sum()!=274:BAS|=m
  if h.endswith('ForeArm') and m.sum()==219:MAN|=m
assert FF.sum()==110 and FL.sum()==FR.sum()+5 or FL.sum()>150,(FF.sum(),FL.sum(),FR.sum())
def tira(m,k,parte):
  t1=1-ss(-.06,.08,y);t2=1-ss(-.40,-.14,y)
  return {f'Falda_{k}1':t1*(1-t2)*parte,f'Falda_{k}2':t1*t2*parte},(1-t1)*parte
for m,ks in((FF,('F',)),(FL,('LD','LA')),(FR,('RD','RA'))):
  dl=ss(-.27,-.07,z);pr=[np.ones(len(P))] if len(ks)==1 else [dl,1-dl];d={};hi_=0
  for k,pt in zip(ks,pr):a_,b_=tira(m,k,pt);d.update(a_);hi_=hi_+b_
  d['Hips']=hi_;setw(m,d)
CU={}
for s in('Left','Right'):
  m=dom==ix(s+'Leg');k=1-ss(-.93,-.80,y);setw(m,{s+'Leg':1-k,s+'Foot':k})
  m=MAN&(dom==ix(s+'ForeArm'));r_=P-jt(s+'ForeArm');t=r_@EJE[s];k=ss(.02,.20,t);setw(m,{s+'ForeArm':1-k,'Manga_'+s[0]:k})
  e=r_[m&(t>.28)];e=(e-np.outer(e@EJE[s],EJE[s])).mean(0);CU[s]=e/np.linalg.norm(e)       # hacia dónde cuelga la boca de la manga
setw(LIB,{'Libro':np.ones(len(P))});setw(BAS,{'Baston':np.ones(len(P))})
js=np.argsort(-w,1)[:,:4];ws=np.take_along_axis(w,js,1);ws/=ws.sum(1,keepdims=True);XV=X(P);TELA=FF|FL|FR|MAN
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def R(p=0,y=0,r=0):return ry(y*D)@rx(p*D)@rz(r*D)      # p>0 se inclina adelante, y>0 gira a su izquierda
un=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def bis(d,h):d=un(d);h=un(h-d*(np.asarray(h)@d));return np.stack([d,h,np.cross(d,h)],1)
def mix(A,C,k):return A@Ro.from_rotvec(Ro.from_matrix(A.T@C).as_rotvec()*k).as_matrix()
A_=XV[BAS];c0=A_.mean(0);U0=np.linalg.svd(A_-c0)[2][0];U0*=np.sign(U0[1]);E0=un(np.array([0,0,1.])-U0*U0[2]);AX0=np.stack([U0,E0,np.cross(U0,E0)],1)
G0_=Q[ix('Baston')];PUNTA=A_[((A_-c0)@U0).argmin()]-G0_;PUNTA=U0*(PUNTA@U0)+0*PUNTA;LB=np.linalg.norm(PUNTA)     # de la mano a la contera
AR=c0-G0_;AR=AR-U0*(AR@U0);PUNTA=PUNTA+AR                                                                     # el asta no pasa justo por la muñeca
N0=un([.7071,0,.7071]);SH0=bis(N0,[0,1,0])
def baston(u,f=(0,0,1)):return bis(u,f)@AX0.T
def libro(n,up=(0,1,0)):return bis(n,up)@SH0.T
def apoya(punta,mano,f=(0,0,1)):
  """bastón con la contera en `punta`; la mano se pone donde diga el asta sobre (x,z)=`mano`"""
  punta=np.asarray(punta,float);d=np.array([mano[0]-punta[0],0,mano[1]-punta[2]]);u=np.array([d[0],np.sqrt(max(LB**2-d@d,.2)),d[2]])
  for _ in range(6):
    A=baston(u,f);w_=punta-A@PUNTA;e=np.array([mano[0]-w_[0],0,mano[1]-w_[2]]);d=d+e;u=np.array([d[0],np.sqrt(max(LB**2-d@d,.2)),d[2]])
  A=baston(u,f);return dict(w=punta-A@PUNTA,R=A)
def nodo(n):return Ro.from_quat(next(k for k in N if k['n']==n)['r']).as_matrix()
NEU={s:BR[ix(s+'ForeArm')]@nodo(s+'Hand')@BR[ix(s+'Hand')].T for s in('Left','Right')}
BO={s:np.unique((XV[w[:,ix(s+'Foot')]>.9]-Q[ix(s+'Foot')]).round(4),axis=0) for s in('Left','Right')}
def pie(s,x,zv,h=0,p=0,yw=0,ro=0):
  """pie en el suelo: con p>0 gira sobre la punta, con p<0 sobre el talón; el punto de apoyo no se mueve"""
  A=ry(yw*D)@rx(p*D)@rz(ro*D);A0=ry(yw*D);v=BO[s];b=np.array([0,-Q[ix(s+'Foot')][1],.13 if p>0 else -.05]);d=A0@b-A@b
  return dict(p=np.array([x+d[0],-(v@A.T)[:,1].min()+h,zv+d[2]]),A=A,yw=yw)
H0=Q[0][1];aviso={}
def solve(f,nota=None,st=None):
  G=[None]*NB;T=[None]*NB
  def put(n,g,t=None):i=ix(n);G[i]=g;p=par[i];T[i]=(T[p]+G[p]@REL[i]) if t is None else np.asarray(t,float)
  h=f['hips'];put('Hips',h[1],np.array([0,H0,0])+h[0]);put('Chest',f['chest']);put('Neck',mix(f['chest'],f['head'],.45));put('Head',f['head'])
  for s in('Left','Right'):
    sg=1 if s=='Left' else -1
    # pierna
    a,b,c=[ix(s+k) for k in('UpLeg','Leg','Foot')];T[a]=T[0]+G[0]@REL[a];ft=f['feet'][s];d=ft['p']-T[a];L=np.linalg.norm(d);l1,l2=np.linalg.norm(REL[b]),np.linalg.norm(REL[c]);lim=(l1+l2)*.997
    if L>lim:
      if nota is not None and f.get('mide',1):nota[s+'Pie']=max(nota.get(s+'Pie',0),L-lim)
      d=d*lim/L;L=lim
    uu=d/L;hx=mix(G[0],ry(ft['yw']*D),.6)[:,0]+np.array([0,0,-sg*f.get('abre',.12)]);pole=np.cross(hx,uu)*1.;pole=un(pole-uu*(pole@uu));pole*=1 if pole@(ry(ft['yw']*D)[:,2]+[0,.3,0])>0 else -1
    ca=np.clip((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1);mid=T[a]+uu*l1*ca+pole*l1*np.sqrt(1-ca*ca);w_=T[a]+d;hz=np.cross(uu,pole);rh=np.cross([0,-1.,0],[0,0,1.])
    G[a]=bis(mid-T[a],hz)@bis(REL[b],rh).T;T[b]=mid;G[b]=bis(w_-mid,hz)@bis(REL[c],rh).T;T[c]=w_;G[c]=ft['A']
    # brazo: mano respecto al hombro, en el marco del pecho (o en el mundo)
    a,b,c=[ix(s+k) for k in('Arm','ForeArm','Hand')];Gc=G[ix('Chest')];T[a]=T[ix('Chest')]+Gc@(REL[a]+np.array(f.get('hombro',{}).get(s,(0,0,0))));m=f['hands'][s]
    tg=np.array(m['w'],float) if 'w' in m else T[a]+Gc@np.array(m['p'],float);d=tg-T[a];L=np.linalg.norm(d);l1,l2=np.linalg.norm(REL[b]),np.linalg.norm(REL[c]);l_=np.clip(L,.22,(l1+l2)*.985);d=d*l_/L;L=l_;uu=d/L
    pole=Gc@np.array(m.get('codo',(sg*.5,-.6,-.7)),float);pole=un(pole-uu*(pole@uu));ca=np.clip((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1);mid=T[a]+uu*l1*ca+pole*l1*np.sqrt(1-ca*ca);w_=T[a]+d;hz=np.cross(uu,pole)
    b1=REL[b];b2=REL[c];rh=np.cross(b1,b2);rh=rh if np.linalg.norm(rh)>1e-3 else np.array([1.,0,0]);
    fa=un(w_-mid);G[a]=bis(mid-T[a],hz)@bis(b1,-rh if False else rh).T;Fo=bis(fa,hz)@bis(b2,rh).T;T[b]=mid
    H=m['R'];rel=Ro.from_matrix(Fo.T@H@NEU[s].T).as_quat();ax=un(b2);tw=2*np.arctan2(rel[:3]@ax,rel[3]);ct=(st or {}).get(s,0);tw=(tw-ct+np.pi)%(2*np.pi)-np.pi+ct
    if 'tw' in f:tw=f['tw'][s]
    if st is not None:st[s]=tw
    Fo=Fo@Ro.from_rotvec(ax*tw).as_matrix();G[a]=G[a]@Ro.from_rotvec(un(b1)*np.clip(tw*.25,-.6,.6)).as_matrix()
    G[b]=Fo;r=Ro.from_matrix(Fo.T@H@NEU[s].T).as_rotvec();an=np.linalg.norm(r);mx=m.get('mx',75 if s=='Right' else 45)*D
    if nota is not None:nota[s+'Muñeca']=max(nota.get(s+'Muñeca',0),an/D)
    if an>mx:r=r*mx/an
    T[c]=w_;G[c]=Fo@Ro.from_rotvec(r).as_matrix()@NEU[s]
  put('Libro',f['hands']['Left']['R']);put('Baston',f['hands']['Right'].get('E',f['hands']['Right']['R']));put('Cristal',G[ix('Baston')])
  for s in('Left','Right'):put('Manga_'+s[0],G[ix(s+'ForeArm')]@Ro.from_rotvec(EJE[s]*f.get('manga',{}).get(s,0)).as_matrix())
  tl=f.get('tela',{});g0=G[0]
  for k in FALDA:
    a1,b1,a2=tl.get(k,(0,0,0));base=ry(0) if f.get('telaLocal') else ry(np.arctan2(g0[0,2],g0[2,2]))
    put(f'Falda_{k}1',base@rx(-a1*D)@rz(b1*D));put(f'Falda_{k}2',base@rx(-a2*D)@rz(b1*D))
  return np.array(G),np.array(T)
def skin(G,T):
  t=T-np.einsum('bij,bj->bi',G,Q);r=0
  for k in range(4):q=js[:,k];r=r+ws[:,k,None]*(np.einsum('vij,vj->vi',G[q],XV)+t[q])
  return r
def curva(t,k):return Pc([a[0] for a in k],np.array([a[1] for a in k],float))(np.clip(t,k[0][0],k[-1][0]))
def rcurva(t,k):   # giros clave con interpolación esférica suave
  ts=[a[0] for a in k];i=int(np.clip(np.searchsorted(ts,t,side='right')-1,0,len(k)-2));s=np.clip((t-ts[i])/(ts[i+1]-ts[i]),0,1)
  # catmull-rom en espacio tangente: velocidad continua en las claves
  V_=[np.zeros(3)]
  A=k[i][1];lg=lambda M:Ro.from_matrix(A.T@M).as_rotvec();b=lg(k[i+1][1]);h=ts[i+1]-ts[i]
  a0=lg(k[i-1][1]) if i>0 else None;c0=lg(k[i+2][1]) if i+2<len(k) else None
  def lim(m,x,y_):return np.where(x*y_>0,np.sign(x)*np.minimum(np.abs(m),2.5*np.minimum(np.abs(x),np.abs(y_))),0)
  m0=lim((b-a0)/(ts[i+1]-ts[i-1]),-a0/(ts[i]-ts[i-1]),b/h) if a0 is not None else np.zeros(3)
  m1=lim(c0/(ts[i+2]-ts[i]),b/h,(c0-b)/(ts[i+2]-ts[i+1])) if c0 is not None else np.zeros(3)
  v=(s**3-2*s*s+s)*h*m0+(3*s*s-2*s**3)*b+(s**3-s*s)*h*m1;return A@Ro.from_rotvec(v).as_matrix()
S=lambda ph,k=1,o_=0:np.sin(2*np.pi*(k*ph+o_))
def bump(t,a,b,c,d):return ss(a,b,t)*(1-ss(c,d,t))
def telas(fr,dt,loop,viento=0,k=95,c=9):
  """faldones: péndulo con inercia. Los de delante no dejan pasar el muslo que avanza; los de detrás, la pierna que se queda"""
  n=len(fr);GT=[solve(f) for f in fr];hp=np.array([t[0] for _,t in GT]);yaw=np.array([np.arctan2(g[0][0,2],g[0][2,2]) for g,_ in GT])
  def ang(t,yw,a,b):v=t[ix(b)]-t[ix(a)];return np.arctan2(v@ry(yw)[:,2],-v[1])/D
  mu=np.array([[ang(t,yw,s+'UpLeg',s+'Leg') for s in('Left','Right')] for (g,t),yw in zip(GT,yaw)]);es=np.array([[ang(t,yw,s+'Leg',s+'Foot') for s in('Left','Right')] for (g,t),yw in zip(GT,yaw)])
  if loop:ac=(np.roll(hp,-1,0)-2*hp+np.roll(hp,1,0))/dt**2
  else:ac=np.gradient(np.gradient(hp,dt,axis=0),dt,axis=0)
  ac=np.clip(ac,-20,20);st={q:np.zeros((3,2)) for q in FALDA};sub=4;h=dt/sub
  def tope(s_,j,v,mayor):
    if (s_[j,0]<v) if mayor else (s_[j,0]>v):s_[j,0]=v;s_[j,1]=max(s_[j,1],0) if mayor else min(s_[j,1],0)
  for ci in range(6 if loop else 1):
    for i in range(n):
      tl={};R_=ry(yaw[i]);az=ac[i]@R_[:,2];axx=ac[i]@R_[:,0];pt=np.arcsin(np.clip(-GT[i][0][0][1,2],-1,1))/D
      for q_ in FALDA:
        s_=st[q_];l=0 if q_[0]=='L' else 1;m,e=(mu[i].max(),es[i][mu[i].argmax()]) if q_=='F' else (mu[i,l],es[i,l])
        for _ in range(sub):
          for j,(tg,dr) in enumerate(((-viento-pt*.3,-az*22),(0,-axx*10),(-viento*1.5,-az*34))):
            kk=k/(1 if j<2 else 1.8);s_[j,1]+=(kk*(tg-s_[j,0])+dr*4-c/(1 if j<2 else 1.3)*s_[j,1])*h;s_[j,0]+=s_[j,1]*h
          if q_=='F' or q_[1]=='D':tope(s_,0,m*(.92 if q_=='F' else 1.)+(0 if m>0 else -2),True);tope(s_,2,min(e,m)*.9+2 if e>0 else e*.35-4,True)
          else:tope(s_,0,min(4.,m*1.+3),False);tope(s_,2,min(7.,e*.62+6),False)
        s_[:,0]=np.clip(s_[:,0],-75,75);tl[q_]=(s_[0,0],s_[1,0],s_[2,0])
      fr[i]['tela']=tl
  return fr
def mangas(fr,dt,loop):
  """la boca de la manga cuelga hacia el suelo aunque el antebrazo gire, con algo de retraso"""
  from scipy.ndimage import gaussian_filter1d as gf
  for s in('Left','Right'):
    a=[];ant=0
    for f in fr:
      f['manga']={};G,_=solve(f);g=G[ix(s+'ForeArm')];dn=g.T@np.array([0,-1.,0]);dn=dn-EJE[s]*(dn@EJE[s]);m=np.linalg.norm(dn);v=np.arctan2(np.cross(CU[s],dn)@EJE[s],CU[s]@dn)
      v=(v-ant+np.pi)%(2*np.pi)-np.pi+ant;v=ant+(v-ant)*min(1,m*2.5);ant=v;a.append(v)
    a=np.clip(np.array(a),-1.9,1.9);a=np.r_[gf(a[:-1],.05/dt,mode='wrap'),0] if loop else gf(a,.05/dt,mode='nearest')
    if loop:a[-1]=a[0]
    for f,v in zip(fr,a):f.setdefault('mg',{})[s]=v
  for f in fr:
    if 'mg' in f:f['manga']=f.pop('mg')      # en los bucles el último fotograma es el primero
XL,XR=.13,-.13
def lazo(T,fn,**k):
  n=round(T*(60 if T<.6 else 30));fr=[fn(i/n) for i in range(n)];telas(fr,T/n,True,**k);return T,fr+[fr[0]]
def una(T,fn,fps=60,tela=True,**k):
  n=round(T*fps);fr=[fn(i*T/n) for i in range(n+1)]
  if tela:telas(fr,T/n,False,**k)
  return T,fr
V=dict(Walk=1.05,run=3.7);CL={}
# en reposo se apoya en el bastón: algo encorvado, el libro contra el cuerpo
PB=np.array([-.44,.0,.30]);GL=dict(L=(.13,.10,12),R=(-.15,-.12,-26));LN=libro((.28,.10,.95),(.05,1,-.1))
def guardia(br=0,wx=0,mira=0):
  return dict(hips=(np.array([.014*wx-.01,-.045-.006*br,0]),R(3,-6+wx,-1+wx*1.2)),chest=R(10+br*1.0,-6+wx*1.2+mira*.12,-1.5+wx*.8),head=R(4-br*.6,2+mira,0),
   feet=dict(Left=pie('Left',*GL['L'][:2],yw=GL['L'][2]),Right=pie('Right',*GL['R'][:2],yw=GL['R'][2])),
   hands=dict(Left=dict(p=(.0,-.33+.010*br,.27),codo=(.8,-.7,-.4),R=LN),Right=dict(apoya(PB,(-.37+.008*wx,.33)),codo=(-.7,-.6,-.5))))
def idle(ph):t=ph*4.8;return guardia(S(ph,2),S(ph,1),20*bump(t,.7,1.1,1.8,2.3)-22*bump(t,2.9,3.3,4.0,4.5))
CL['Idle']=lazo(4.8,idle)
def zancada(s,ph,d,Ls,x,z0,lift,push,yw,talon):
  ph%=1
  if ph<d:
    q_=ph/d;z_=z0+Ls*(.5-q_);p=talon*(1-ss(0,.16,q_))+push*ss(.60,1,q_)
    return pie(s,x,z_,0,p,yw)
  q_=(ph-d)/(1-d);k=Ls*(1-d)/d;a,b=z0-Ls/2,z0+Ls/2;h00=2*q_**3-3*q_*q_+1;zz=a*h00+b*(1-h00)-k*.5*(q_**3-2*q_*q_+q_)-k*.5*(q_**3-q_*q_)
  p=push*(1-ss(0,.45,q_))+push*.35*np.sin(np.pi*min(1,q_*1.6))*(q_<.625)+talon*ss(.55,.95,q_);return pie(s,x,zz,lift*np.sin(np.pi*q_**.8)**1.3,p,yw)
def walk(ph):
  # el bastón pisa con el pie izquierdo, se queda clavado mientras el cuerpo pasa y vuelve por el aire
  T,d=1.1,.62;Ls=V['Walk']*T*d;y_=S(ph,1,.25);sup=S(ph,1,-.06);q=(ph+.02)%1;db=.60;Lb=V['Walk']*T*db;a,b=.04,.04+Lb
  if q<db:tz,ty=b-Lb*q/db,0
  else:u=(q-db)/(1-db);k=Lb*(1-db)/db;h0=2*u**3-3*u*u+1;tz=a*h0+b*(1-h0)-k*.6*(u**3-2*u*u+u)-k*.6*(u**3-u*u);ty=.13*np.sin(np.pi*u)**1.2
  return dict(hips=(np.array([.028*sup,-.050-.016*np.cos(4*np.pi*(ph-.06)),0]),R(5,-6*y_,-3*S(ph,1,.02))),chest=R(13+1.5*S(ph,2,.1),5*y_,2*S(ph,1,.02)),head=R(3-1.2*S(ph,2,.1),1.5*y_,0),
   feet=dict(Left=zancada('Left',ph,d,Ls,XL*.85,-.01,.075,36,7,-16),Right=zancada('Right',ph+.5,d,Ls,XR*.85,-.01,.075,36,-9,-16)),
   hands=dict(Left=dict(p=(.0,-.34+.010*S(ph,2,.2),.26-.03*y_),codo=(.8,-.7,-.4),R=libro((.30,.10,.95),(.05,1,-.1+.03*S(ph,2)))),
     Right=dict(apoya((-.43,ty,tz),(-.38,.31+.10*(tz-(a+b)/2)/Lb*2)),codo=(-.7,-.6,-.5))))
CL['Walk']=lazo(1.1,walk,viento=3)
def carrera(s,ph,d,Ls,x,yw):
  ph%=1;zc=-.13
  if ph<d:q_=ph/d;return pie(s,x,zc+Ls*(.5-q_),0,-9*(1-ss(0,.22,q_))+44*ss(.50,1,q_)**1.2,yw)
  q_=(ph-d)/(1-d);a,b=zc-Ls/2,zc+Ls/2;k=Ls*(1-d)/d
  zz=curva(q_,[(0,a),(.03,a-.03*k),(.17,a-.20),(.38,a-.04),(.58,.06),(.78,b+.20),(.88,b+.20),(.97,b+.03*k),(1,b)])
  h=curva(q_,[(0,0),(.03,.02),(.17,.23),(.38,.40),(.58,.30),(.78,.17),(.88,.10),(1,0)]);p=curva(q_,[(0,44),(.17,70),(.38,74),(.58,34),(.78,2),(.90,-14),(1,-9)]);return pie(s,x,zz,h,p,yw)
def run(ph):
  # huye o se acerca con prisa: el libro apretado al pecho y el bastón en vilo, la cabeza por delante
  T,d=.62,.36;Ls=V['run']*T*d;y_=S(ph,1,.27);b=np.cos(4*np.pi*(ph-.17));a=.5+.5*y_;u=np.array([-.10,.42+.10*b*.5+.10*a,.90])
  return dict(hips=(np.array([.014*S(ph),-.060-.036*b,0]),R(10,-10*y_,-3*S(ph))),chest=R(20-2*b,11*y_-3,2*S(ph)),head=R(3+1.5*b,2*y_,0),
   feet=dict(Left=carrera('Left',ph,d,Ls,XL*.6,3),Right=carrera('Right',ph+.5,d,Ls,XR*.6,-5)),
   hands=dict(Left=dict(p=(-.03,-.24+.012*b,.24),codo=(.8,-.7,-.3),R=libro((.25,.12,.95),(.12,1,-.1))),
     Right=dict(p=(-.17+.02*a,-.46+.05*a,-.04+.26*a),codo=(-.6,-.3,-.9),R=baston(u,(0,-.9,.42)))))
CL['run']=lazo(.62,run,viento=16)
# de aquí en adelante las manos parten de donde las tiene en reposo
g0=guardia();G_,T_g=solve(g0);C=ix('Chest');pL0=np.array(g0['hands']['Left']['p']);pR0=G_[C].T@(T_g[ix('RightHand')]-T_g[ix('RightArm')]);RR0=g0['hands']['Right']['R'];cR0=(-.7,-.6,-.5);cL0=(.8,-.7,-.4)
H0_,HR0=g0['hips'];CH0,HD0=g0['chest'],g0['head']
def orbe(t):
  """conjuro: alza el bastón y el libro, junta fuerza atrás y lo descarga al frente con un paso; el orbe sale a 1,0 s"""
  c=lambda *k:curva(t,k);tb=.012*np.sin(t*70)*bump(t,.45,.6,.86,.94)
  hp=c((0,H0_),(.34,(-.03,-.07,-.09)),(.70,(-.035,-.055,-.13)),(.86,(-.03,-.08,-.10)),(1.02,(.01,-.13,.15)),(1.20,(.015,-.135,.17)),(1.65,(0,-.075,.06)),(2.4,H0_))
  hr=rcurva(t,[(0,HR0),(.36,R(-2,-24,-2)),(.74,R(-5,-34,-3)),(.88,R(-3,-30,-2)),(1.02,R(9,10,1)),(1.20,R(10,14,1)),(1.7,R(5,0,0)),(2.4,HR0)])
  ch=rcurva(t,[(0,CH0),(.34,R(-3,-34,-5)),(.72,R(-15,-46,-7)),(.88,R(-14,-42,-7)),(1.02,R(20,20,5)),(1.16,R(27,29,6)),(1.34,R(23,25,5)),(1.8,R(13,0,0)),(2.4,CH0)])
  hd=rcurva(t,[(0,HD0),(.34,R(-6,0,0)),(.72,R(-14,0,3)),(.90,R(-8,0,3)),(1.04,R(10,2,-2)),(1.34,R(8,3,-2)),(1.8,R(5,0,0)),(2.4,HD0)])
  zL=c((0,.10),(.76,.10),(.98,.42),(1.55,.42),(1.90,.10),(2.4,.10));hL=.10*np.sin(np.pi*np.clip((t-.76)/.22,0,1))+.05*np.sin(np.pi*np.clip((t-1.55)/.35,0,1));pR=c((0,0),(.84,0),(1.02,28),(1.2,36),(1.5,22),(1.75,0),(2.4,0))
  hand=c((0,pR0),(.18,(-.17,-.10,.34)),(.42,(-.20,.12,.26)),(.72,(-.20,.27,.05)),(.88,(-.20,.28,.02)),(.96,(-.13,.20,.32)),(1.03,(-.03,.02,.54)),(1.18,(.02,-.08,.55)),(1.40,(-.02,-.10,.50)),(1.85,(-.14,-.12,.36)),(2.4,pR0))+[tb,0,tb]
  cod=c((0,cR0),(.5,(-.9,-.5,-.2)),(.9,(-1,-.3,.1)),(1.05,(-.8,-.6,-.1)),(1.5,(-.8,-.6,-.2)),(2.4,cR0))
  st=rcurva(t,[(0,RR0),(.22,baston((-.10,.99,.10))),(.46,baston((-.16,.97,-.05))),(.74,baston((-.16,.86,-.48),(0,.48,.86))),(.88,baston((-.14,.84,-.52),(0,.52,.84))),(1.03,baston((.0,.42,.91),(0,-.91,.42))),(1.18,baston((.05,.22,.97),(0,-.97,.22))),(1.40,baston((.02,.34,.94),(0,-.94,.34))),(1.85,baston((-.08,.97,.22))),(2.4,RR0)])
  lh=c((0,pL0),(.34,(.05,-.18,.38)),(.72,(.07,-.02,.45)),(.90,(.07,-.01,.45)),(1.04,(.17,-.24,.26)),(1.20,(.20,-.32,.16)),(1.40,(.18,-.32,.18)),(1.9,(.02,-.32,.27)),(2.4,pL0))
  lb=rcurva(t,[(0,LN),(.36,libro((.15,-.30,.95),(0,1,.3))),(.74,libro((.10,-.55,.83),(0,.83,.55))),(.90,libro((.10,-.55,.83),(0,.83,.55))),(1.10,libro((.75,.1,.65),(0,1,-.1))),(1.4,libro((.70,.1,.7),(0,1,-.1))),(1.9,LN),(2.4,LN)])
  return dict(hips=(hp,hr),chest=ch,head=hd,feet=dict(Left=pie('Left',.13,zL,hL,-14*bump(t,.84,.94,.97,1.04),12),Right=pie('Right',-.15,-.12,0,pR,-26)),
   hands=dict(Left=dict(p=lh,codo=(.8,-.7,-.3),R=lb),Right=dict(p=hand,codo=cod,R=st)))
CL['ElementalShot']=una(2.4,orbe)
def hit(t):
  # el golpe le dobla, da un paso atrás y se sostiene en el bastón, que no se mueve del sitio
  c=lambda *k:curva(t,k);hp=c((0,H0_),(.10,(-.02,-.07,-.09)),(.24,(-.03,-.12,-.17)),(.50,(-.01,-.09,-.09)),(.85,(-.01,-.05,-.01)),(1.1,H0_))
  gR=ss(.05,.20,t)*(1-ss(.52,.80,t));hR=.07*np.sin(np.pi*np.clip((t-.05)/.15,0,1))+.05*np.sin(np.pi*np.clip((t-.52)/.28,0,1))
  return dict(hips=(hp,rcurva(t,[(0,HR0),(.12,R(-5,-14,-3)),(.26,R(2,-12,-2)),(.6,R(4,-6,0)),(1.1,HR0)])),
   chest=rcurva(t,[(0,CH0),(.09,R(-13,-24,-7)),(.20,R(-4,-20,-5)),(.44,R(22,-4,0)),(.75,R(13,-5,0)),(1.1,CH0)]),head=rcurva(t,[(0,HD0),(.10,R(-20,-26,-10)),(.24,R(4,-14,-5)),(.46,R(16,2,0)),(.8,R(6,2,0)),(1.1,HD0)]),
   feet=dict(Left=pie('Left',.13,.10,0,-13*bump(t,.06,.15,.24,.42),12),Right=pie('Right',-.15-.02*gR,-.12-.24*gR,hR,120*hR,-26)),
   hands=dict(Left=dict(p=c((0,pL0),(.12,(.14,-.30,.28)),(.34,(.0,-.20,.29)),(.62,(-.02,-.25,.27)),(1.1,pL0)),codo=cL0,R=rcurva(t,[(0,LN),(.12,libro((.6,.1,.8),(-.3,1,0))),(.38,libro((.12,.1,1),(-.05,1,-.1))),(1.1,LN)])),
     Right=dict(apoya(PB,(c((0,-.37),(.12,-.41),(.30,-.42),(.6,-.38),(1.1,-.37)),c((0,.33),(.12,.22),(.26,.16),(.55,.27),(1.1,.33)))),codo=cR0)))
CL['Hit']=una(1.1,hit)
GIRO=-2.2
def death(t,sube=0.):
  """se dobla, le fallan las rodillas, se sienta y cae de espaldas; brazos y armas quedan en el suelo"""
  c=lambda *k:curva(t,k);k=ss(.42,.95,t)
  hp=c((0,H0_),(.12,(0,-.09,-.07)),(.34,(0,-.20,-.10)),(.60,(-.01,-.70,-.30)),(.78,(-.02,-1.05,-.46)),(.98,(-.03,-1.24,-.55)),(1.5,(-.03,-1.24,-.55)))
  hr=rcurva(t,[(0,HR0),(.14,R(-3,-15,0)),(.36,R(8,-10,0)),(.62,R(-24,-6,2)),(.80,R(-55,-4,3)),(.98,R(-88,-3,2)),(1.08,R(-85,-3,2)),(1.5,R(-87,-3,2))])
  ch=rcurva(t,[(0,CH0),(.12,R(-12,-22,-4)),(.36,R(30,-10,3)),(.62,R(2,-6,4)),(.82,R(-46,-4,5)),(1.0,R(-90,-4,3)),(1.09,R(-85,-4,3)),(1.2,R(-88,-4,3)),(1.5,R(-88,-4,3))])
  hd=rcurva(t,[(0,HD0),(.10,R(-20,8,-8)),(.38,R(42,-4,4)),(.65,R(22,0,8)),(.86,R(-18,4,10)),(1.03,R(-94,10,8)),(1.12,R(-78,14,8)),(1.25,R(-86,20,8)),(1.5,R(-86,22,8))])
  fL=pie('Left',.13+.05*ss(.4,.9,t),.10+.16*ss(.55,1.02,t),0,-0*k,12+12*k);fR_=pie('Right',-.15-.08*ss(.5,1.0,t),-.12+.57*ss(.50,.92,t),.03*np.sin(np.pi*np.clip((t-.5)/.42,0,1)),-38*ss(.66,1.02,t),-26-12*k)
  g=guardia()['hands'];return g,hp,hr,ch,hd,fL,fR_
def muerte(t):
  g,hp,hr,ch,hd,fL,fR_=death(t);c=lambda *k:curva(t,k)
  f=dict(hips=(hp,hr),chest=ch,head=hd,feet=dict(Left=fL,Right=fR_),telaLocal=1,mide=0,abre=.3)
  s=ss(.55,1.0,t);f['hands']=g
  # el tronco se apoya en el suelo
  for _ in range(3):
    f['hands']=dict(Left=dict(p=pL0,codo=(.8,-.6,-.2),R=LN),Right=dict(p=pR0,codo=(-.6,-.3,-.8),R=RR0))
    G,T=solve(f);v=skin(G,T);m=v[CUERPO][:,1].min()
    lo=-m if m<0 or t>.98 else 0;f['hips']=(f['hips'][0]+[0,lo,0],hr)
  G,T=solve(f);C=ix('Chest')
  def mano(s_,p0,p1,wfin,k0,k1):
    a=ix(s_+'Arm');h=T[a]+G[C]@curva(t,[(0,p0),(.16,p1[0]),(.42,p1[1]),(.75,p1[2]),(1.5,p1[2])]);e=ss(k0,k1,t);w_=np.array(wfin);h=h*(1-e)+w_*e;h[1]=max(h[1],.075);return h
  hL=mano('Left',pL0,((.10,-.30,.30),(.05,-.36,.30),(.28,-.20,.30)),(.66,.105,-1.00),.62,1.02)
  hRr=mano('Right',pR0,((-.17,-.22,.32),(-.16,-.06,.35),(-.26,-.08,.26)),(-.86,.13,-.72),.62,1.02)
  f['hands']=dict(Left=dict(w=hL,mx=110,codo=c((0,cL0),(.5,(.8,-.4,-.3)),(1,(1,-.3,.35)),(1.5,(1,-.3,.35))),R=rcurva(t,[(0,LN),(.18,libro((.6,.1,.8),(-.2,1,0))),(.60,libro((.6,.6,.5),(0,.5,-.8))),(1.0,libro((.15,1,0),(.3,0,-1))),(1.5,libro((.05,1,0),(.3,0,-1)))])),
     Right=dict(w=hRr,mx=float(c((0,75),(.45,60),(.72,8),(1.5,8))),codo=c((0,cR0),(.5,(-.8,-.5,-.3)),(1,(-1,-.3,.35)),(1.5,(-1,-.3,.35)))))
  E=rcurva(t,[(0,RR0),(.20,baston((-.08,.99,.06))),(.48,baston((-.14,.98,.02))),(.75,baston((-.42,.80,-.42),(0,.5,.85))),(1.0,baston((-.38,.03,-.92),(0,1,.03))),(1.5,baston((-.38,.02,-.92),(0,1,.02)))])
  f['hands']['Right'].update(E=E,R=E@Ro.from_rotvec(U0*GIRO*ss(.45,1.0,t)).as_matrix())      # el asta rueda dentro del puño
  # telas: cuelgan hasta que tocan el suelo, y entonces se tienden hacia los pies; la de delante descansa en los muslos
  cae=lambda h,l:np.degrees(np.arccos(np.clip((h-.05)/l,0,1)));tl={}
  G,T=solve(f)
  for k in('LA','RA'):
    i,j=ix(f'Falda_{k}1'),ix(f'Falda_{k}2');l=-REL[j][1];h=T[i][1];a1=cae(h,l+.18);h2=h-l*np.cos(a1*D);a2=max(a1*.6,cae(h2,.42));tl[k]=(a1-3*(1-ss(.3,.6,t)),0,a2-4*(1-ss(.3,.6,t)))
  for k,ss_ in(('LD',('Left',)),('RD',('Right',)),('F',('Left','Right'))):
    mu=max(np.degrees(np.arctan2(e_[2],-e_[1])) for e_ in (T[ix(s_+'Leg')]-T[ix(s_+'UpLeg')] for s_ in ss_));es=max(np.degrees(np.arctan2(e_[2],-e_[1])) for e_ in (T[ix(s_+'Foot')]-T[ix(s_+'Leg')] for s_ in ss_));tl[k]=(max(0,mu*.97),0,max(3,min(mu*.9,es+38*ss(.4,.9,t))))
  f['tela']=tl
  for _ in range(30):
    G,T=solve(f);v=skin(G,T);mal=0
    for k in FALDA:
      a1,b1,a2=f['tela'][k];z1=w[:,ix(f'Falda_{k}1')]>.5;z2=w[:,ix(f'Falda_{k}2')]>.5
      m1,m2=v[z1][:,1].min(),v[z2][:,1].min()
      if m1<0:a1+=3;a2+=1;mal=1
      if m2<0:
        if a2<108:a2+=3
        else:a1+=3
        mal=1
      f['tela'][k]=(a1,b1,a2)
    if not mal:break
  return f
CUERPO=~(TELA|LIB|BAS)&np.isin(dom,[ix(n) for n in('Hips','Chest','Head','Neck','LeftUpLeg','RightUpLeg')])
CL['Death']=una(1.5,muerte,fps=40,tela=False)
out=[];RB=[BR[i] for i in range(NB)];raiz=np.array(N[0]['t'])
from scipy.ndimage import gaussian_filter1d as gf
for name in ['Idle','Walk','run','ElementalShot','Hit','Death']:
  T_,fr=CL[name];nota={};st={}
  h=[]          # el giro del antebrazo se reparte en el tiempo: sin latigazos
  for f in fr:solve(f,None,st);h.append((st['Left'],st['Right']))
  h=np.array(h);h0=h;loop=name in('Idle','Walk','run')
  h=np.vstack([gf(h[:-1],.03*(len(fr)-1)/T_,axis=0,mode='wrap')]*1+[np.zeros((1,2))]) if loop else gf(h,.075*(len(fr)-1)/T_,axis=0,mode='nearest')
  if loop:h[-1]=h[0]
  for f,q_ in zip(fr[:-1] if loop else fr,h):f['tw']=dict(Left=q_[0],Right=q_[1])
  rot=[];pos=[];lo={k:[] for k in('cuerpo','tela','libro','baston')};pies=[]
  if name=='ElementalShot':   # la contera no se clava en el suelo al levantarlo ni al posarlo
    for f in fr:
      for _ in range(5):
        G,T=solve(f);m_=skin(G,T)[BAS][:,1].min()
        if m_>-.002:break
        f['hands']['Right']['p']=np.array(f['hands']['Right']['p'])+G[C].T@[0,-m_+.001,0]
  if name=='Death':
    mangas(fr,T_/(len(fr)-1),False)
    for s_ in('Left','Right'):          # en el suelo, la boca de la manga se vence hacia un lado
      zm=MAN&(dom==ix(s_+'ForeArm'));gr=np.linspace(-2.4,2.4,33);C_=[]
      for f in fr:
        a0=f['manga'][s_];fila=[]
        for a in gr:f['manga'][s_]=a;G,T=solve(f);fila.append(300*max(0,-skin(G,T)[zm][:,1].min())+.6*abs(a-a0))
        f['manga'][s_]=a0;C_.append(fila)
      C_=np.array(C_);cam=C_[0];ant=[];sal=6*np.abs(gr[:,None]-gr)          # el camino más barato, sin saltos
      for fila in C_[1:]:m_=cam[None]+sal;k=m_.argmin(1);ant.append(k);cam=m_.min(1)+fila
      k=int(cam.argmin());ca=[k]
      for a in ant[::-1]:k=int(a[k]);ca.append(k)
      ca=gf(gr[ca[::-1]],2.,mode='nearest')
      for f,a in zip(fr,ca):f['manga'][s_]=a
   # brazos y armas descansan encima del suelo, no dentro
    for f in fr:
      for s_ in('Left','Right'):
        zona=(LIB if s_=='Left' else BAS)|np.isin(dom,[ix(s_+k) for k in('Hand','ForeArm','Arm')])
        for _ in range(12):
          G,T=solve(f);m_=skin(G,T)[zona][:,1].min()
          if m_>-.003:break
          f['hands'][s_]['w'][1]+=min(-m_,.05)+.002
  mangas(fr,T_/(len(fr)-1),loop) if name!='Death' else None
  for f in fr:
    G,T=solve(f,nota,st);v=skin(G,T)
    for k,m in(('cuerpo',~(TELA|LIB|BAS)),('tela',TELA),('libro',LIB),('baston',BAS)):lo[k].append(v[m][:,1].min())
    WR=[G[i]@RB[i] for i in range(NB)];rot.append([Ro.from_matrix(WR[i] if par[i]<0 else WR[par[i]].T@WR[i]).as_quat() for i in range(NB)]);pos.append(T[0]-raiz)
    pies.append([[v[(dom==ix(s+'Foot'))][:,1].min(),T[ix(s+'Foot')][2]] for s in('Left','Right')])
  q_=np.array(rot)
  for i in range(1,len(q_)):s_=np.sign((q_[i]*q_[i-1]).sum(-1));s_[s_==0]=1;q_[i]*=s_[:,None]
  dq=2*np.arccos(np.clip(np.abs((q_[1:]*q_[:-1]).sum(-1)),0,1))/D;j=np.unravel_index(dq.argmax(),dq.shape);ts=np.linspace(0,T_,len(fr))
  print(name,T_,'min',{k:round(float(min(x)),3) for k,x in lo.items()},{k:round(float(x),3) for k,x in nota.items()},'giro',nm[j[1]],round(dq.max()/(ts[1])),'°/s en',round(ts[j[0]],2))
  out.append(dict(name=name,t=ts.tolist(),rot=q_.transpose(1,0,2).reshape(NB,-1).tolist(),pos=np.array(pos).ravel().tolist()))
json.dump(dict(nm=nm,nuevos=[dict(n=n,p=NUEVOS[n][0],t=(BR[ix(NUEVOS[n][0])].T@REL[ix(n)]).tolist(),q=list(map(float,NUEVOS[n][1])),r=Ro.from_matrix(BR[ix(NUEVOS[n][0])].T@BR[ix(n)]).as_quat().tolist(),m=BR[ix(n)].tolist()) for n in NUEVOS],sc=float(sc),P=P.ravel().tolist(),J=js.ravel().tolist(),W=ws.ravel().tolist(),sueloY=float(H0-raiz[1]),anims=out),open('nuevo.json','w'))
