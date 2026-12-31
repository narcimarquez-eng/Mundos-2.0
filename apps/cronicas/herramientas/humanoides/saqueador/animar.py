"""Saqueador: cintura flexible, telas y escudo con hueso propio, y animaciones por IK (pies apoyados, hacha dirigida)."""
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
NUEVOS={'Falda_F1':('Hips',(-.214,.07,-.02)),'Falda_F2':('Falda_F1',(-.214,-.20,.0)),'Falda_L1':('Hips',(-.02,.05,-.24)),'Falda_L2':('Falda_L1',(.03,-.34,-.27)),
 'Falda_R1':('Hips',(-.408,.05,-.24)),'Falda_R2':('Falda_R1',(-.45,-.34,-.27)),'Escudo':('LeftHand',(.32,.22,.155)),'Hacha':('RightHand',(-.461,-.061,-.054))}
for n,(p,c) in NUEVOS.items():nm.append(n);BR.append(np.eye(3));Q.append(X(c));PAR[n]=p
Q=np.array(Q);NB=len(nm);par=[ix(PAR[n]) if PAR[n] else -1 for n in nm];REL=np.array([Q[i]-(Q[par[i]] if par[i]>=0 else 0) for i in range(NB)])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
w=np.zeros((len(P),NB));np.add.at(w,(np.repeat(np.arange(len(P)),4),J0.ravel()),W0.ravel())
def setw(m,d):
  w[m]=0
  for n,x in d.items():w[m,ix(n)]+=x[m]
dom=J0[:,0];y=P[:,1];de=lambda c:isla==isla_de(c)
def busca(lo,hi,h):   # isla por su caja
  r=[c for c in np.unique(isla) if nm[dom[isla==c][0]]==h and np.allclose(P0[isla==c].min(0),lo,atol=.012) and np.allclose(P0[isla==c].max(0),hi,atol=.012)]
  assert len(r)>=1,(lo,hi,r);return np.isin(isla,r)
FF=busca((-.35,-.53,-.07),(-.07,.12,.05),'Chest');FL=busca((-.21,-.81,-.42),(.1,.12,-.02),'Chest');FR=busca((-.52,-.82,-.43),(-.2,.12,0),'Chest')
c=ss(.14,.42,y);m=dom==ix('Chest');setw(m,{'Hips':1-c,'Chest':c})
for m,k,a,b in((FF,'F',.09,-.06),(FL,'L',.07,-.10),(FR,'R',.07,-.10)):
  t1=1-ss(b,a,y);t2=1-ss(-.32 if k=='F' else -.46,-.08 if k=='F' else -.22,y);setw(m,{'Hips':1-t1,f'Falda_{k}1':t1*(1-t2),f'Falda_{k}2':t1*t2})
for s in('Left','Right'):   # la caña de la bota acaba en el pie
  m=dom==ix(s+'Leg');k=1-ss(-.93,-.80,y);setw(m,{s+'Leg':1-k,s+'Foot':k})
ESC=np.zeros(len(P),bool);ARMA=np.zeros(len(P),bool)
for c in np.unique(isla):
  m=isla==c;h=nm[dom[m][0]];lo,hi=P0[m].min(0),P0[m].max(0)
  if h=='LeftHand' and m.sum()<40:
    ESC|=m
    if m.sum()!=30 and not(m.sum()==20 and hi[0]<.38):P[m]-=np.array([.7071,0,.7071])*.075   # el plato, pegado a su empuñadura
  if h=='RightHand' and (hi[1]>.1 or hi[1]<-.12):ARMA|=m
setw(ESC,{'Escudo':np.ones(len(P))})
P[ARMA]=B[ix('RightHand')][:3,3];VIEJA=ARMA.copy()   # el arma antigua se quita
js=np.argsort(-w,1)[:,:4];ws=np.take_along_axis(w,js,1);ws/=ws.sum(1,keepdims=True);XV=X(P);TELA=FF|FL|FR
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def R(p=0,y=0,r=0):return ry(y*D)@rx(p*D)@rz(r*D)      # p>0 se inclina adelante, y>0 gira a su izquierda
un=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def bis(d,h):d=un(d);h=un(h-d*(np.asarray(h)@d));return np.stack([d,h,np.cross(d,h)],1)
def mix(A,C,k):return A@Ro.from_rotvec(Ro.from_matrix(A.T@C).as_rotvec()*k).as_matrix()
U0=un(X((-.36,.80,.17))-X((-.475,-.18,-.085)));E0=un(np.array([-1,0,0])-U0*(-U0[0]))      # asta y filo del hacha en el enlace
AX0=np.stack([U0,E0,np.cross(U0,E0)],1)
HV=np.array(json.load(open('hacha.json'))['P']).reshape(-1,3);HM=np.stack([E0,U0,np.cross(E0,U0)],1);HX=HV@HM.T+Q[ix('Hacha')]   # vértices del hacha nueva, en metros, en la mano
BR[ix('Hacha')]=HM   # el hueso del hacha: X hacia el filo, Y a lo largo del asta
NP=len(XV);XV=np.r_[XV,HX];u_=len(HX);js=np.r_[js,np.full((u_,4),ix('Hacha'))];ws=np.r_[ws,np.tile([1.,0,0,0],(u_,1))];w=np.r_[w,np.eye(NB)[np.full(u_,ix('Hacha'))]];dom=np.r_[dom,np.full(u_,ix('Hacha'))]
TELA,ESC=(np.r_[a,np.zeros(u_,bool)] for a in(TELA,ESC));ARMA=np.r_[np.zeros(NP,bool),np.ones(u_,bool)]
N0=np.array([.7071,0,.7071]);SH0=bis(N0,[0,1,0])
def hacha(u,e):return bis(u,e)@AX0.T
def escudo(n,up=(0,1,0)):return bis(n,up)@SH0.T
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
  put('Escudo',f['hands']['Left'].get('E',f['hands']['Left']['R']));put('Hacha',G[ix('RightHand')])
  tl=f.get('tela',{});g0=G[0]
  for k in 'FLR':
    a1,b1,a2=tl.get(k,(0,0,0));base=ry(0) if f.get('telaLocal') else ry(np.arctan2(g0[0,2],g0[2,2]))
    put(f'Falda_{k}1',base@rx(-a1*D)@rz(b1*D));put(f'Falda_{k}2',base@rx(-a2*D)@rz(b1*D))
  return np.array(G),np.array(T)
def skin(G,T):
  Y=np.einsum('bij,vj->bvi',G,XV)+(T-np.einsum('bij,bj->bi',G,Q))[:,None];return np.einsum('vk,vki->vi',ws,Y[js,np.arange(len(XV))[:,None]])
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
  """faldones: péndulo con inercia; nunca atraviesan el muslo que avanza o la pierna que se queda atrás"""
  n=len(fr);GT=[solve(f) for f in fr];hp=np.array([t[0] for _,t in GT]);yaw=np.array([np.arctan2(g[0][0,2],g[0][2,2]) for g,_ in GT])
  th=[[np.arctan2((t[ix(s+'Leg')]-t[ix(s+'UpLeg')])@ry(yw)[:,2],-(t[ix(s+'Leg')]-t[ix(s+'UpLeg')])[1])/D for s in('Left','Right')] for (g,t),yw in zip(GT,yaw)]
  if loop:ac=(np.roll(hp,-1,0)-2*hp+np.roll(hp,1,0))/dt**2
  else:ac=np.gradient(np.gradient(hp,dt,axis=0),dt,axis=0)
  ac=np.clip(ac,-25,25);st={q:np.zeros((3,2)) for q in 'FLR'};sub=4;h=dt/sub
  for ci in range(5 if loop else 1):
    for i in range(n):
      tl={};az=ac[i]@ry(yaw[i])[:,2];axx=ac[i]@ry(yaw[i])[:,0];pt=np.arcsin(np.clip(-GT[i][0][0][1,2],-1,1))/D
      for q_ in 'FLR':
        s_=st[q_];mus=max(th[i]) if q_=='F' else th[i][0 if q_=='L' else 1]
        for _ in range(sub):
          for j,(tg,dr) in enumerate(((-viento-pt*.3,-az*22),(0,-axx*14),(-viento*1.5,-az*34))):
            kk=k/(1 if j<2 else 1.8);s_[j,1]+=(kk*(tg-s_[j,0])+dr*4-c/(1 if j<2 else 1.3)*s_[j,1])*h;s_[j,0]+=s_[j,1]*h
          if q_=='F':
            m_=mus*.93-1
            if s_[0,0]<m_:s_[0,0]=m_;s_[0,1]=max(s_[0,1],0)
            m2=mus*.35-6
            if s_[2,0]<m2:s_[2,0]=m2;s_[2,1]=max(s_[2,1],0)
          else:
            m_=min(3.,mus*.55+3)
            if s_[0,0]>m_:s_[0,0]=m_;s_[0,1]=min(s_[0,1],0)
            m2=min(5.,mus*.9+4)
            if s_[2,0]>m2:s_[2,0]=m2;s_[2,1]=min(s_[2,1],0)
        lm=75 if q_=='F' else 55;s_[:,0]=np.clip(s_[:,0],-lm,lm);tl[q_]=tuple(s_[:,0])
      fr[i]['tela']=tl
  return fr
XL,XR=.13,-.13
def lazo(T,fn,**k):
  n=round(T*(60 if T<.6 else 30));fr=[fn(i/n) for i in range(n)];telas(fr,T/n,True,**k);return T,fr+[fr[0]]
def una(T,fn,fps=60,tela=True,**k):
  n=round(T*fps);fr=[fn(i*T/n) for i in range(n+1)]
  if tela:telas(fr,T/n,False,**k)
  return T,fr
V=dict(Walk=1.05,run=5.67);CL={}
# guardia: pie izquierdo delante, rodillas flexionadas, escudo a media altura y hacha baja, lista
GL=dict(L=(.13,.13,12),R=(-.17,-.17,-32))
def guardia(br=0,wx=0,mira=0):
  c=R(7+br*.8,-15+wx*1.2+mira*.12,wx*.8)
  return dict(hips=(np.array([.012*wx,-.060-.006*br,-.01]),R(3,-13+wx,wx*1.2)),chest=c,head=R(5-br*.5,2+mira,0),
   feet=dict(Left=pie('Left',*GL['L'][:2],yw=GL['L'][2]),Right=pie('Right',*GL['R'][:2],yw=GL['R'][2])),
   hands=dict(Left=dict(p=(.03+.004*br,-.29+.010*br,.31),codo=(.75,-.7,-.25),R=escudo((.30,-.02,.95),(-.05,1,0)),E=escudo((.30,-.02+.02*br,.95),(-.05,1,0))),
              Right=dict(p=(-.13,-.45+.010*br,.20),codo=(-.6,-.3,-.8),R=hacha((-.10+.02*wx,.50+.03*br,.86),(0,-.86,.5)))))
def idle(ph):
  t=ph*4.8;return guardia(S(ph,2),S(ph,1),20*bump(t,.7,1.1,1.8,2.3)-22*bump(t,2.9,3.3,4.0,4.5))
CL['Idle']=lazo(4.8,idle)
def zancada(s,ph,d,Ls,x,z0,lift,push,yw,talon):
  ph%=1
  if ph<d:
    q_=ph/d;z_=z0+Ls*(.5-q_);p=talon*(1-ss(0,.16,q_))+push*ss(.60,1,q_)
    return pie(s,x,z_,0,p,yw)
  q_=(ph-d)/(1-d);k=Ls*(1-d)/d;a,b=z0-Ls/2,z0+Ls/2;h00=2*q_**3-3*q_*q_+1;zz=a*h00+b*(1-h00)-k*.5*(q_**3-2*q_*q_+q_)-k*.5*(q_**3-q_*q_)
  p=push*(1-ss(0,.45,q_))+push*.35*np.sin(np.pi*min(1,q_*1.6))*(q_<.625)+talon*ss(.55,.95,q_);return pie(s,x,zz,lift*np.sin(np.pi*q_**.8)**1.3,p,yw)
def walk(ph):
  # andar pesado: la cadera cae y se ladea hacia la pierna que apoya; hombros en contra
  T,d=1.1,.62;Ls=V['Walk']*T*d;y_=S(ph,1,.25);sup=S(ph,1,-.06)
  return dict(hips=(np.array([.032*sup,-.046-.018*np.cos(4*np.pi*(ph-.06)),0]),R(4,-7*y_,-3.5*S(ph,1,.02))),chest=R(8+1.5*S(ph,2,.1),6*y_-3,2.2*S(ph,1,.02)),head=R(5-1.2*S(ph,2,.1),1.5*y_,0),
   feet=dict(Left=zancada('Left',ph,d,Ls,XL*.85,-.01,.085,38,7,-17),Right=zancada('Right',ph+.5,d,Ls,XR*.85,-.01,.085,38,-9,-17)),
   hands=dict(Left=dict(p=(.05,-.33+.012*S(ph,2,.2),.33-.03*y_),codo=(.75,-.7,-.3),R=escudo((.42,-.08,.9)),E=escudo((.42,-.05+.04*S(ph,2,.2),.9),(-.05,1,.03*S(ph,1)))),
     Right=dict(p=(-.13,-.52+.015*S(ph,2,.3),.05+.15*S(ph,1,.17)),codo=(-.5,-.2,-.9),R=hacha((-.14,.34+.16*S(ph,1,.12),.92),(0,-.92,.34)))))
CL['Walk']=lazo(1.1,walk,viento=3)
def carrera(s,ph,d,Ls,x,yw):
  """pie de quien corre: empuja hasta estirar la pierna atrás, sube el talón, lleva la rodilla delante y alarga la zancada"""
  ph%=1;zc=-.21
  if ph<d:q_=ph/d;return pie(s,x,zc+Ls*(.5-q_),0,-7*(1-ss(0,.25,q_))+48*ss(.45,1,q_)**1.2,yw)
  q_=(ph-d)/(1-d);a,b=zc-Ls/2,zc+Ls/2;k=Ls*(1-d)/d
  zz=curva(q_,[(0,a),(.03,a-.03*k),(.17,a-.33),(.36,a-.10),(.56,.0),(.76,b+.44),(.88,b+.42),(.97,b+.03*k),(1,b)])
  h=curva(q_,[(0,0),(.03,.025),(.17,.40),(.36,.66),(.56,.46),(.76,.30),(.88,.17),(1,0)]);p=curva(q_,[(0,48),(.17,84),(.36,96),(.56,42),(.76,4),(.90,-14),(1,-7)]);return pie(s,x,zz,h,p,yw)
def run(ph):
  T,d=.50,.29;Ls=V['run']*T*d;y_=S(ph,1,.27);b=np.cos(4*np.pi*(ph-.145));a=.5+.5*y_;c_=1-a      # a: brazo derecho delante (con la pierna izquierda)
  A=(18+58*a)*D
  return dict(hips=(np.array([.014*S(ph),-.056-.052*b,0]),R(13,-13*y_,-3*S(ph))),chest=R(19-2.5*b,17*y_,2*S(ph)),head=R(5+1.5*b,2*y_,0),
   feet=dict(Left=carrera('Left',ph,d,Ls,XL*.55,3),Right=carrera('Right',ph+.5,d,Ls,XR*.55,-5)),
   hands=dict(Left=dict(p=(.15-.10*c_,-.36+.16*c_,-.02+.38*c_),codo=(.55,-.45,-.8),R=escudo((.75-.35*c_,-.10+.14*c_,.55+.4*c_)),E=escudo((.75-.35*c_,-.16+.20*c_,.55+.4*c_),(-.12,1,.10))),
     Right=dict(p=(-.17+.05*a,-.43+.20*a,-.24+.58*a),codo=(-.40,-.35,-1),R=hacha((-.16,np.sin(A),np.cos(A)),(0,-np.cos(A),np.sin(A))))))
CL['run']=lazo(.50,run,viento=20)
g0=guardia();mR=g0['hands']['Right'];mL=g0['hands']['Left']
def attack(t):
  """tajo en diagonal: carga por encima del hombro, paso con la derecha y golpe entre 0,79 y 0,87 s"""
  c=lambda *k:curva(t,k)
  hp=c((0,(0,-.060,-.01)),(.30,(-.03,-.085,-.10)),(.52,(-.035,-.075,-.12)),(.74,(0,-.12,.13)),(.90,(.02,-.19,.20)),(1.08,(.02,-.185,.19)),(1.42,(0,-.10,.06)),(1.75,(0,-.060,-.01)))
  hr=rcurva(t,[(0,R(3,-13,0)),(.32,R(0,-34,-2)),(.54,R(-2,-42,-3)),(.78,R(8,8,2)),(.92,R(12,30,2)),(1.10,R(11,30,2)),(1.45,R(5,2,0)),(1.75,R(3,-13,0))])
  ch=rcurva(t,[(0,R(7,-15,0)),(.30,R(0,-46,-5)),(.56,R(-9,-62,-9)),(.72,R(8,-18,0)),(.84,R(27,30,6)),(.96,R(34,50,8)),(1.12,R(31,48,7)),(1.45,R(14,8,1)),(1.75,R(7,-15,0))])
  hd=rcurva(t,[(0,R(5,2,0)),(.35,R(3,2,4)),(.58,R(0,2,5)),(.86,R(16,3,-3)),(1.1,R(14,5,-2)),(1.5,R(6,2,0)),(1.75,R(5,2,0))])
  # derecha: del reposo pasa delante
  zR=c((0,-.17),(.50,-.17),(.76,.50),(1.22,.50),(1.52,-.17),(1.75,-.17));hR=.13*np.sin(np.pi*np.clip((t-.50)/.26,0,1))+.07*np.sin(np.pi*np.clip((t-1.22)/.30,0,1));yR=c((0,-32),(.5,-34),(.76,-6),(1.22,-6),(1.52,-32),(1.75,-32))
  pR=14*bump(t,.44,.52,.55,.66)-12*bump(t,.62,.72,.745,.79)+15*bump(t,1.16,1.24,1.30,1.45);xR=c((0,-.17),(.5,-.17),(.76,-.15),(1.22,-.15),(1.52,-.17),(1.75,-.17))
  pL=c((0,0),(.60,0),(.80,24),(.95,34),(1.12,32),(1.40,6),(1.55,0),(1.75,0))
  a0=np.array(mR['p']);hand=c((0,a0),(.22,(-.22,-.16,.10)),(.42,(-.24,.17,-.05)),(.58,(-.20,.26,-.12)),(.68,(-.16,.34,.18)),(.77,(-.04,.16,.52)),(.86,(.10,-.22,.54)),(.97,(.27,-.42,.30)),(1.12,(.27,-.41,.28)),(1.45,(-.02,-.42,.28)),(1.75,a0))
  cod=c((0,(-.6,-.3,-.8)),(.40,(-.9,-.1,-.4)),(.6,(-.9,.1,-.2)),(.86,(-.8,-.5,.0)),(1.1,(-.8,-.4,-.1)),(1.75,(-.6,-.3,-.8)))
  axe=rcurva(t,[(0,mR['R']),(.24,hacha((-.30,.92,.25),(.1,-.2,.95))),(.44,hacha((-.12,.75,-.66),(.1,.66,.75))),(.60,hacha((.10,.35,-.93),(.15,.92,.36))),(.69,hacha((-.20,.92,-.15),(.35,.15,.92))),(.77,hacha((-.12,.60,.80),(.35,-.75,.6))),(.85,hacha((.12,-.10,.98),(.5,-.85,-.15))),(.96,hacha((.62,-.50,.60),(.35,-.6,-.72))),(1.12,hacha((.62,-.50,.60),(.35,-.6,-.72))),(1.45,hacha((.05,.25,.95),(.1,-.95,.25))),(1.75,mR['R'])])
  l0=np.array(mL['p']);lh=c((0,l0),(.34,(-.02,-.13,.44)),(.58,(-.02,-.10,.45)),(.80,(.12,-.36,.22)),(.95,(.15,-.41,.12)),(1.12,(.15,-.41,.12)),(1.5,(.05,-.28,.33)),(1.75,l0))
  sh=rcurva(t,[(0,mL['E']),(.36,escudo((.02,.02,1),(-.12,1,0))),(.58,escudo((.0,.05,1),(-.12,1,0))),(.86,escudo((.86,.0,.5),(-.1,1,.1))),(1.12,escudo((.86,0,.5),(-.1,1,.1))),(1.5,escudo((.35,0,.94))),(1.75,mL['E'])])
  return dict(hips=(hp,hr),chest=ch,head=hd,feet=dict(Left=pie('Left',.13,.13,0,pL,12),Right=pie('Right',xR,zR,hR,pR,yR)),
   hands=dict(Left=dict(p=lh,codo=(.45,-.8,-.5),R=sh,E=sh),Right=dict(p=hand,codo=cod,R=axe)))
CL['Attack']=una(1.75,attack)
SUELTA=.80;SACA=1.42
def lanza(t):
  """lanzamiento de hacha: apunta con el escudo, carga el peso atrás, da un paso, la suelta por encima del hombro a los 0,80 s y saca otra de la espalda"""
  c=lambda *k:curva(t,k)
  hp=c((0,(0,-.060,-.01)),(.28,(-.03,-.09,-.13)),(.52,(-.04,-.10,-.19)),(.74,(0,-.10,.10)),(.92,(.02,-.15,.20)),(1.12,(.02,-.14,.18)),(1.55,(0,-.075,.04)),(2.0,(0,-.060,-.01)))
  hr=rcurva(t,[(0,R(3,-13,0)),(.30,R(-3,-40,-3)),(.54,R(-6,-48,-4)),(.72,R(4,-6,1)),(.84,R(12,20,2)),(1.0,R(13,26,2)),(1.35,R(6,-2,0)),(2.0,R(3,-13,0))])
  ch=rcurva(t,[(0,R(7,-15,0)),(.30,R(-8,-54,-6)),(.56,R(-19,-68,-10)),(.70,R(-10,-24,-3)),(.80,R(16,14,4)),(.94,R(36,40,8)),(1.10,R(31,38,6)),(1.42,R(8,-26,-2)),(1.65,R(5,-24,0)),(2.0,R(7,-15,0))])
  hd=rcurva(t,[(0,R(5,2,0)),(.30,R(0,0,3)),(.56,R(-4,0,5)),(.82,R(10,2,-2)),(1.0,R(16,4,-3)),(1.4,R(4,0,0)),(2.0,R(5,2,0))])
  zL=c((0,.13),(.42,.13),(.66,.40),(1.45,.40),(1.75,.13),(2.0,.13));hL=.13*np.sin(np.pi*np.clip((t-.42)/.24,0,1))+.05*np.sin(np.pi*np.clip((t-1.45)/.30,0,1));pL=-14*bump(t,.50,.62,.64,.71)
  pR=c((0,0),(.60,0),(.80,34),(.95,46),(1.15,40),(1.40,8),(1.52,0),(2.0,0))
  a0=np.array(mR['p']);hand=c((0,a0),(.20,(-.24,-.20,.08)),(.38,(-.26,.14,-.08)),(.56,(-.16,.24,-.24)),(.68,(-.16,.36,-.02)),(.76,(-.10,.42,.30)),(.80,(-.05,.33,.46)),(.88,(.05,.02,.54)),(1.0,(.20,-.38,.34)),(1.12,(.14,-.44,.22)),(1.28,(-.18,-.42,-.02)),(1.42,(-.05,-.40,-.27)),(1.56,(-.22,-.40,-.14)),(1.75,(-.20,-.36,.14)),(2.0,a0))
  cod=c((0,(-.6,-.3,-.8)),(.36,(-.9,-.1,-.4)),(.58,(-.9,.2,.1)),(.80,(-.8,-.4,.1)),(1.0,(-.8,-.4,-.1)),(1.3,(-.9,.1,-.6)),(1.45,(-.9,.1,-.6)),(2.0,(-.6,-.3,-.8)))
  axe=rcurva(t,[(0,mR['R']),(.22,hacha((-.30,.90,.30),(0,-.3,.95))),(.40,hacha((-.12,.86,-.50),(0,.5,.86))),(.58,hacha((.05,.15,-.99),(0,.99,.15))),(.70,hacha((-.02,.70,-.71),(0,.71,.70))),(.80,hacha((-.05,.93,.36),(0,-.36,.93))),(.88,hacha((0,.1,1),(0,-1,.1))),(1.0,hacha((.35,-.6,.7),(.2,-.7,-.6))),(1.14,hacha((.2,-.5,.8),(0,-.8,-.5))),(1.30,hacha((-.3,-.8,.3),(0,-.3,-.9))),(1.42,hacha((.25,-.95,-.10),(-.9,-.2,0))),(1.56,hacha((-.45,-.75,.45),(-.3,-.4,-.8))),(1.76,hacha((-.35,.05,.93),(0,-1,.05))),(2.0,mR['R'])])
  l0=np.array(mL['p']);lh=c((0,l0),(.32,(-.03,-.06,.47)),(.58,(-.03,-.02,.49)),(.80,(.13,-.34,.24)),(.95,(.15,-.41,.12)),(1.12,(.15,-.40,.14)),(1.45,(.02,-.22,.38)),(2.0,l0))
  sh=rcurva(t,[(0,mL['E']),(.34,escudo((.0,.06,1),(-.10,1,0))),(.60,escudo((.0,.10,1),(-.10,1,0))),(.84,escudo((.86,0,.5),(-.1,1,.1))),(1.12,escudo((.84,0,.54),(-.1,1,.1))),(1.48,escudo((.12,0,1))),(2.0,mL['E'])])
  return dict(hips=(hp,hr),chest=ch,head=hd,feet=dict(Left=pie('Left',.13,zL,hL,pL,12-6*bump(t,.45,.65,1.45,1.75)),Right=pie('Right',-.17,-.17,0,pR,-32+10*bump(t,.62,.85,1.15,1.5))),
   hands=dict(Left=dict(p=lh,codo=(.45,-.8,-.5),R=sh,E=sh),Right=dict(p=hand,codo=cod,R=axe)),hacha=0 if SUELTA+1e-6<t<SACA else 1)
CL['AxeThrow']=una(2.0,lanza)
def hit(t):
  c=lambda *k:curva(t,k);k=c((0,0),(.08,1),(.20,.95),(.42,.35),(.72,.06),(1.1,0))
  hp=c((0,(0,-.060,-.01)),(.10,(-.02,-.085,-.11)),(.24,(-.02,-.13,-.19)),(.50,(0,-.09,-.11)),(.85,(0,-.063,-.015)),(1.1,(0,-.060,-.01)))
  gR=ss(.05,.20,t)*(1-ss(.52,.80,t));hR=.07*np.sin(np.pi*np.clip((t-.05)/.15,0,1))+.05*np.sin(np.pi*np.clip((t-.52)/.28,0,1))
  a0=np.array(mR['p']);l0=np.array(mL['p'])
  return dict(hips=(hp,rcurva(t,[(0,R(3,-13,0)),(.12,R(-6,-24,-3)),(.26,R(1,-22,-2)),(.6,R(4,-13,0)),(1.1,R(3,-13,0))])),
   chest=rcurva(t,[(0,R(7,-15,0)),(.09,R(-17,-38,-9)),(.20,R(-9,-34,-6)),(.44,R(15,-16,0)),(.75,R(9,-14,0)),(1.1,R(7,-15,0))]),head=rcurva(t,[(0,R(5,2,0)),(.10,R(-22,-34,-12)),(.24,R(4,-20,-6)),(.46,R(14,2,0)),(.8,R(6,2,0)),(1.1,R(5,2,0))]),
   feet=dict(Left=pie('Left',.13,.13,0,-13*bump(t,.06,.15,.24,.42),12),Right=pie('Right',-.17-.02*gR,-.17-.26*gR,hR,120*hR,-32)),
   hands=dict(Left=dict(p=c((0,l0),(.12,(.16,-.24,.32)),(.34,(-.04,-.10,.40)),(.62,(-.03,-.14,.41)),(1.1,l0)),codo=(.8,-.6,-.2),R=mL['R'],E=rcurva(t,[(0,mL['E']),(.12,escudo((.55,.25,.8),(-.35,1,0))),(.36,escudo((.05,.05,1),(-.12,1,0))),(.65,escudo((.1,.02,1),(-.1,1,0))),(1.1,mL['E'])])),
     Right=dict(p=c((0,a0),(.13,(-.30,-.36,.14)),(.32,(-.24,-.42,.05)),(.62,(-.16,-.44,.16)),(1.1,a0)),codo=(-.7,-.2,-.7),R=rcurva(t,[(0,mR['R']),(.13,hacha((-.55,.70,.45),(-.2,-.6,.75))),(.34,hacha((-.30,.30,.9),(0,-.95,.3))),(1.1,mR['R'])]))))
CL['Hit']=una(1.1,hit)
def death(t,sube=0.):
  """se dobla, le fallan las rodillas, se sienta y cae de espaldas; brazos y armas quedan en el suelo"""
  c=lambda *k:curva(t,k);k=ss(.42,.95,t)
  hp=c((0,(0,-.060,-.01)),(.12,(0,-.09,-.07)),(.34,(0,-.20,-.10)),(.60,(-.01,-.70,-.30)),(.78,(-.02,-1.05,-.46)),(.98,(-.03,-1.24,-.55)),(1.5,(-.03,-1.24,-.55)))
  hr=rcurva(t,[(0,R(3,-13,0)),(.14,R(-3,-15,0)),(.36,R(8,-10,0)),(.62,R(-24,-6,2)),(.80,R(-55,-4,3)),(.98,R(-88,-3,2)),(1.08,R(-85,-3,2)),(1.5,R(-87,-3,2))])
  ch=rcurva(t,[(0,R(7,-15,0)),(.12,R(-12,-22,-4)),(.36,R(30,-10,3)),(.62,R(2,-6,4)),(.82,R(-46,-4,5)),(1.0,R(-90,-4,3)),(1.09,R(-85,-4,3)),(1.2,R(-88,-4,3)),(1.5,R(-88,-4,3))])
  hd=rcurva(t,[(0,R(5,2,0)),(.10,R(-20,8,-8)),(.38,R(42,-4,4)),(.65,R(22,0,8)),(.86,R(-18,4,10)),(1.03,R(-94,10,8)),(1.12,R(-78,14,8)),(1.25,R(-86,20,8)),(1.5,R(-86,22,8))])
  fL=pie('Left',.13+.05*ss(.4,.9,t),.13+.0*t,0,-0*k,12+12*k);fR_=pie('Right',-.17-.06*ss(.5,1.0,t),-.17+.62*ss(.50,.92,t),.03*np.sin(np.pi*np.clip((t-.5)/.42,0,1)),-38*ss(.66,1.02,t),-32-6*k)
  g=guardia()['hands'];return g,hp,hr,ch,hd,fL,fR_
def muerte(t):
  g,hp,hr,ch,hd,fL,fR_=death(t);c=lambda *k:curva(t,k)
  f=dict(hips=(hp,hr),chest=ch,head=hd,feet=dict(Left=fL,Right=fR_),telaLocal=1,mide=0,abre=.3)
  s=ss(.55,1.0,t);f['hands']=g
  # el tronco se apoya en el suelo
  for _ in range(3):
    f['hands']=dict(Left=dict(p=mL['p'],codo=(.8,-.6,-.2),R=mL['R'],E=mL['E']),Right=dict(p=mR['p'],codo=(-.6,-.3,-.8),R=mR['R']))
    G,T=solve(f);v=skin(G,T);m=v[CUERPO][:,1].min()
    lo=-m if m<0 or t>.98 else 0;f['hips']=(f['hips'][0]+[0,lo,0],hr)
  G,T=solve(f);C=ix('Chest')
  def mano(s_,p0,p1,wfin,k0,k1):
    a=ix(s_+'Arm');h=T[a]+G[C]@curva(t,[(0,p0),(.16,p1[0]),(.42,p1[1]),(.75,p1[2]),(1.5,p1[2])]);e=ss(k0,k1,t);w_=np.array(wfin);h=h*(1-e)+w_*e;h[1]=max(h[1],.075);return h
  hL=mano('Left',mL['p'],((.10,-.30,.30),(.05,-.36,.30),(.28,-.20,.30)),(.66,.105,-1.00),.62,1.02)
  hRr=mano('Right',mR['p'],((-.26,-.40,.10),(-.12,-.50,.16),(-.30,-.24,.20)),(-.72,.085,-.78),.60,.98)
  f['hands']=dict(Left=dict(w=hL,mx=100,codo=c((0,(.75,-.7,-.25)),(.5,(.8,-.4,-.3)),(1,(1,-.3,.35)),(1.5,(1,-.3,.35))),R=rcurva(t,[(0,mL['R']),(.6,escudo((.8,.2,.6))),(1.02,escudo((.85,.5,0),(0,0,-1))),(1.5,escudo((.85,.5,0),(0,0,-1)))]),E=rcurva(t,[(0,mL['E']),(.18,escudo((.5,-.1,.85),(-.2,1,0))),(.60,escudo((.85,.3,.45),(-.2,1,.1))),(1.0,escudo((.93,.36,0),(0,0,-1))),(1.12,escudo((.80,.60,0),(0,0,-1))),(1.24,escudo((.85,.52,0),(0,0,-1))),(1.5,escudo((.85,.52,0),(0,0,-1)))])),
     Right=dict(w=hRr,mx=130,codo=c((0,(-.6,-.3,-.8)),(.5,(-.8,-.3,-.3)),(1,(-1,-.3,.35)),(1.5,(-1,-.3,.35))),R=rcurva(t,[(0,mR['R']),(.18,hacha((-.4,.5,.77),(0,-.85,.5))),(.60,hacha((-.62,.45,.62),(-.5,-.7,.3))),(.98,hacha((-.72,.0,.69),(-.69,0,-.72))),(1.5,hacha((-.72,-.02,.69),(-.69,0,-.72)))])))
  # telas: cuelgan hasta que tocan el suelo, y entonces se tienden hacia los pies; la de delante descansa en los muslos
  cae=lambda h,l:np.degrees(np.arccos(np.clip((h-.05)/l,0,1)));tl={}
  G,T=solve(f)
  for k in 'LR':
    i,j=ix(f'Falda_{k}1'),ix(f'Falda_{k}2');l=-REL[j][1];h=T[i][1];a1=cae(h,l+.18);h2=h-l*np.cos(a1*D);a2=max(a1*.6,cae(h2,.62));tl[k]=(a1-4*(1-ss(.3,.6,t)),0,a2-6*(1-ss(.3,.6,t)))
  mu=max(np.degrees(np.arctan2(e_[2],-e_[1])) for e_ in (T[ix(s_+'Leg')]-T[ix(s_+'UpLeg')] for s_ in('Left','Right')))
  tl['F']=(max(0,mu*.93-1),0,max(4,mu*.45,cae(T[ix('Falda_F2')][1],.42)));f['tela']=tl
  for _ in range(30):
    G,T=solve(f);v=skin(G,T);mal=0
    for k in 'FLR':
      a1,b1,a2=f['tela'][k];z1=w[:,ix(f'Falda_{k}1')]>.5;z2=w[:,ix(f'Falda_{k}2')]>.5
      m1,m2=v[z1][:,1].min(),v[z2][:,1].min()
      if m1<0:a1+=3;a2+=1;mal=1
      if m2<0:a2+=3;mal=1
      f['tela'][k]=(a1,b1,a2)
    if not mal:break
  return f
CUERPO=~(TELA|ESC|ARMA)&np.isin(dom,[ix(n) for n in('Hips','Chest','Head','Neck','LeftUpLeg','RightUpLeg')])
CL['Death']=una(1.5,muerte,fps=40,tela=False)
# telas de la muerte: parten de donde cuelgan en guardia
out=[]
orden=[n['n'] for n in N]
tN={n['n']:n for n in N};RB=[BR[i] for i in range(NB)];raiz=np.array(N[0]['t'])
ONLY=sys.argv[1:] 
for name in ['Idle','Walk','run','Attack','AxeThrow','Hit','Death']:
  T_,fr=CL[name];nota={};st={}
  from scipy.ndimage import gaussian_filter1d as gf
  h=[]          # el giro del antebrazo se reparte en el tiempo: sin latigazos
  for f in fr:solve(f,None,st);h.append((st['Left'],st['Right']))
  h=np.array(h);h0=h;loop=name in('Idle','Walk','run')
  h=np.vstack([gf(h[:-1],.03*(len(fr)-1)/T_,axis=0,mode='wrap')]*1+[np.zeros((1,2))]) if loop else gf(h,.075*(len(fr)-1)/T_,axis=0,mode='nearest')
  if loop:h[-1]=h[0]
  for f,q_ in zip(fr[:-1] if loop else fr,h):f['tw']=dict(Left=q_[0],Right=q_[1])
  rot=[];pos=[];lo={k:[] for k in('cuerpo','tela','escudo','arma')};pies=[]
  if name=='Death':   # brazos y armas descansan encima del suelo, no dentro
    for f in fr:
      for s_ in('Left','Right'):
        zona=(ESC if s_=='Left' else ARMA)|np.isin(dom,[ix(s_+k) for k in('Hand','ForeArm','Arm')])
        for _ in range(12):
          G,T=solve(f);m_=skin(G,T)[zona][:,1].min()
          if m_>-.003:break
          f['hands'][s_]['w'][1]+=min(-m_,.05)+.002
  for f in fr:
    G,T=solve(f,nota,st);v=skin(G,T)
    for k,m in(('cuerpo',~(TELA|ESC|ARMA)),('tela',TELA),('escudo',ESC),('arma',ARMA)):lo[k].append(v[m][:,1].min())
    WR=[G[i]@RB[i] for i in range(NB)];rot.append([Ro.from_matrix(WR[i] if par[i]<0 else WR[par[i]].T@WR[i]).as_quat() for i in range(NB)]);pos.append(T[0]-raiz)
    pies.append([[v[(dom==ix(s+'Foot'))][:,1].min(),T[ix(s+'Foot')][2]] for s in('Left','Right')])
  q_=np.array(rot)
  for i in range(1,len(q_)):s_=np.sign((q_[i]*q_[i-1]).sum(-1));s_[s_==0]=1;q_[i]*=s_[:,None]
  dq=2*np.arccos(np.clip(np.abs((q_[1:]*q_[:-1]).sum(-1)),0,1))/D;j=np.unravel_index(dq.argmax(),dq.shape);ts=np.linspace(0,T_,len(fr))
  print(name,T_,'min',{k:round(float(min(x)),3) for k,x in lo.items()},{k:round(float(x),3) for k,x in nota.items()},'giro',nm[j[1]],round(dq.max()/(ts[1])),'°/s en',round(ts[j[0]],2))
  out.append(dict(name=name,t=ts.tolist(),rot=q_.transpose(1,0,2).reshape(NB,-1).tolist(),pos=np.array(pos).ravel().tolist(),hacha=[f.get('hacha',1) for f in fr]))
WP=[RB[i] for i in range(NB)]
json.dump(dict(nm=nm,nuevos=[dict(n=n,p=NUEVOS[n][0],t=(BR[ix(NUEVOS[n][0])].T@REL[ix(n)]).tolist(),q=NUEVOS[n][1],r=Ro.from_matrix(BR[ix(NUEVOS[n][0])].T@BR[ix(n)]).as_quat().tolist(),m=BR[ix(n)].tolist()) for n in NUEVOS],sc=float(sc),P=P.ravel().tolist(),J=js[:NP].ravel().tolist(),W=ws[:NP].ravel().tolist(),idx=np.array(p0['idx']).reshape(-1,3)[~VIEJA[np.array(p0['idx']).reshape(-1,3)[:,0]]].ravel().tolist(),HP=(HX*sc+OR).ravel().tolist(),HR=HM.tolist(),ih=ix('Hacha'),sueloY=float(H0-raiz[1]),anims=out),open('nuevo.json','w'))
