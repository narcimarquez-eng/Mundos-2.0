"""Aldric, el caballero sin guerra: un solo mandoble empuñado a dos manos (el puño y la mano izquierda se rehacen sobre su asta), pies con punta y animaciones por IK.
Lee original.json y espada.json (leer.mjs) y escribe nuevo.json, que monta montar.mjs."""
import json,numpy as np
from scipy.interpolate import PchipInterpolator as Pc
from scipy.spatial.transform import Rotation as Ro
from scipy.ndimage import gaussian_filter1d as gf
D=np.pi/180;o=json.load(open('original.json'));esp=json.load(open('espada.json'))
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def R(p=0,y=0,r=0):return ry(y*D)@rx(p*D)@rz(r*D)      # p>0 se inclina adelante, y>0 gira a su izquierda
un=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def mix(A,C,k):return A@Ro.from_rotvec(Ro.from_matrix(A.T@C).as_rotvec()*k).as_matrix()
def bis(d,h):d=un(d);h=un(h-d*(np.asarray(h)@d));return np.stack([d,h,np.cross(d,h)],1)
ORD=['Hips','Spine','Chest','Neck','Head','RightShoulder','RightArm','RightForeArm','RightHand','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightUpLeg','RightLeg','RightFoot','LeftUpLeg','LeftLeg','LeftFoot']
HU={h['n']:h for h in o['huesos']};nm=list(ORD);PAR={n:(HU[n]['p'] if HU[n]['p'] in HU else None) for n in nm};q0={n:np.array(HU[n]['M'][12:15]) for n in nm}
# las muñecas suben hasta el borde de los guanteletes, donde empieza de verdad la mano
FD={s:un(q0[s+'Hand']-q0[s+'ForeArm']) for s in('Left','Right')}
q0['RightHand']=q0['RightHand']-FD['Right']*.115;q0['LeftHand']=q0['LeftHand']-FD['Left']*.100
AS={s:un(np.array([0,0,1.])-FD[s]*FD[s][2]) for s in FD}                       # por dónde pasa el asta dentro de cada mano, hacia el pulgar
PAL={s:np.cross(AS[s],FD[s])*(1 if s=='Right' else -1) for s in FD}             # hacia dónde mira la palma
PU={'Right':q0['RightHand']+FD['Right']*.060,'Left':q0['LeftHand']+FD['Left']*.085+PAL['Left']*.032}   # centro del agarre
NUEVOS=dict(LeftToe=('Punta_I','LeftFoot',q0['LeftFoot']*[1,0,1]+[.01,.04,.10]),RightToe=('Punta_D','RightFoot',q0['RightFoot']*[1,0,1]+[-.01,.04,.10]),LeftDedos=('Dedos_I','LeftHand',q0['LeftHand']+FD['Left']*.072),Espada=('Mandoble','RightHand',PU['Right']))
real=list(nm)
for n,(r_,p,c) in NUEVOS.items():nm.append(n);real.append(r_);PAR[n]=p;q0[n]=np.array(c,float)
ix=nm.index;NB=len(nm);Q=np.array([q0[n] for n in nm]);par=[ix(PAR[n]) if PAR[n] else -1 for n in nm];REL=np.array([Q[i]-(Q[par[i]] if par[i]>=0 else 0) for i in range(NB)])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
SC=1.15;G0=-.02;GI=-.205;TIP=.97            # mandoble: tamaño, dónde agarra cada mano (a lo largo de su asta) y punta
P=[];Nn=[];UV=[];IX=[];w=[];mt=[];b0=0;nombres=[]
for p in o['prims']+esp['prims']:
  if 'Espada' in p['malla']:continue           # la espadita de antes
  a=np.array(p['POSITION']).reshape(-1,3);n=np.array(p['NORMAL']).reshape(-1,3);k=len(nombres);nombres.append(p['malla'])
  if p['malla'].startswith('Mandoble'):
    M=np.stack([-FD['Right'],AS['Right'],np.cross(-FD['Right'],AS['Right'])],1);a=PU['Right']+((a-[0,G0,0])*SC)@M.T;n=n@M.T;w_=np.zeros((len(a),NB));w_[:,ix('Espada')]=1
  elif '_Mano_' in p['malla']:                 # el puño se cierra de través, no a lo largo del brazo
    M=np.stack([PAL['Right'],AS['Right'],FD['Right']],1);a=PU['Right']+(a-[-.462,.86,.076])@M.T;n=n@M.T;w_=np.zeros((len(a),NB));w_[:,ix('RightHand')]=1
  else:
    j=np.array(p['JOINTS_0']).reshape(-1,4);q=np.array(p['WEIGHTS_0']).reshape(-1,4);w_=np.zeros((len(a),NB));tr=np.array([ix(h) for h in p['hu']]);np.add.at(w_,(np.repeat(np.arange(len(a)),4),tr[j].ravel()),q.ravel());w_/=w_.sum(1,keepdims=True)
  P.append(a);Nn.append(n);UV.append(np.array(p['TEXCOORD_0']).reshape(-1,2));IX.append(np.array(p['idx'])+b0);w.append(w_);mt.append(np.full(len(a),k));b0+=len(a)
P,Nn,UV,w,mt=[np.concatenate(x) for x in(P,Nn,UV,w,mt)];CU,BI,BD=[nombres.index(n) for n in('ES_Cuerpo','ES_Brazo_I','ES_Brazo_D')];ARMA=w[:,ix('Espada')]>.5
# en los costados de la falda venían pintadas las manos de la pose de fábrica: esos paños pasan a la tela de la espalda
fald=(mt==CU)&(P[:,1]>.50)&(P[:,1]<1.17);esq=fald&(UV[:,0]>.45)&(UV[:,0]<.75);aju=lambda x,y:np.polyfit(x,y,1);uB,vB=aju(P[esq,0],UV[esq,0]),aju(P[esq,1],UV[esq,1])
lado=((UV[:,0]>.303)&(UV[:,0]<.448))|((UV[:,0]>.752)&(UV[:,0]<.896));cost=fald&lado;zc=np.median(P[cost,2]);UV[cost]=np.stack([np.polyval(uB,np.clip((P[cost,2]-zc)*.75,-.16,.16)),np.polyval(vB,np.clip(P[cost,1],.62,1.2))],1);print('falda',cost.sum(),'ajuste',uB,vB,np.abs(np.polyval(uB,P[esq,0])-UV[esq,0]).max().round(4))
def pasa(m,de,a_):w[:,ix(a_)]+=w[:,ix(de)]*m;w[:,ix(de)]*=1-m
for s,b in(('Left',BI),('Right',BD)):          # guantelete rígido; la mano izquierda, con los dedos articulados
  e=q0[s+'ForeArm'];l=np.linalg.norm(q0[s+'Hand']-e);t=(P-e)@FD[s];m=mt==b;pasa(np.where(m,1.,0),s+'Hand',s+'ForeArm');pasa(np.where(m,ss(.02,.10,t),0),s+'Arm',s+'ForeArm')
  if s=='Left':pasa(np.where(m,ss(l-.012,l+.022,t),0),'LeftForeArm','LeftHand');pulgar=((P-q0['LeftHand'])@AS['Left']>.02)&((P-q0['LeftHand'])@PAL['Left']>.03);pasa(np.where(m&~pulgar,ss(l+.058,l+.092,t),0),'LeftHand','LeftDedos')
for s in('Left','Right'):pasa(np.where(P[:,1]<.2,ss(.055,.125,P[:,2]),0),s+'Foot',s+'Toe')
jo=np.argsort(-w,1)[:,:4];wo=np.take_along_axis(w,jo,1);wo/=wo.sum(1,keepdims=True);js,ws,dom,XV=jo,wo,w.argmax(1),P
print('manos',np.linalg.norm(q0['RightHand']-q0['RightForeArm']).round(3),np.linalg.norm(q0['LeftHand']-q0['LeftForeArm']).round(3),'mandoble de',round((P[ARMA]@AS['Right']).max()-(P[ARMA]@AS['Right']).min(),2))
AX0=bis(AS['Right'],FD['Right'])
def espada(u,e):return bis(u,e)@AX0.T
BO={s:tuple(np.unique((P[m]-Q[ix(s+'Foot')]).round(3),axis=0) for m in((w[:,ix(s+'Foot')]>.5),(w[:,ix(s+'Toe')]>.5))) for s in('Left','Right')}
def pie(s,x,zv,h=0,p=0,yw=0,ro=0):
  """pie en el suelo: con p>0 levanta el talón y dobla la punta, con p<0 apoya el talón; el punto de apoyo no se mueve"""
  A=ry(yw*D)@rx(p*D)@rz(ro*D);At=ry(yw*D)@rx((p if p<0 else p*.75*ss(.03,.16,h))*D)@rz(ro*D);A0=ry(yw*D);v,vt=BO[s];tq=REL[ix(s+'Toe')]
  b=np.array([0,-Q[ix(s+'Foot')][1],tq[2] if p>0 else -.10]);d=A0@b-A@b;lo=min((v@A.T)[:,1].min(),((vt-tq)@At.T+A@tq)[:,1].min())
  return dict(p=np.array([x+d[0],-lo+h,zv+d[2]]),A=A,At=At,yw=yw)
H0=Q[0][1]
FALDA={}
def solve(f,nota=None,st=None):
  G=[None]*NB;T=[None]*NB
  def put(n,g,t=None):i=ix(n);G[i]=g;p=par[i];T[i]=(T[p]+G[p]@REL[i]) if t is None else np.asarray(t,float)
  h=f['hips'];put('Hips',h[1],np.array([0,H0,0])+h[0]);put('Spine',mix(h[1],f['chest'],.5));put('Chest',f['chest']);put('Neck',mix(f['chest'],f['head'],.45));put('Head',f['head'])
  for s in('Right','Left'):
    sg=1 if s=='Left' else -1
    # pierna
    a,b,c=[ix(s+k) for k in('UpLeg','Leg','Foot')];T[a]=T[0]+G[0]@REL[a];ft=f['feet'][s];d=ft['p']-T[a];L=np.linalg.norm(d);l1,l2=np.linalg.norm(REL[b]),np.linalg.norm(REL[c]);lim=(l1+l2)*.997
    if L>lim:
      if nota is not None and f.get('mide',1):nota[s+'Pie']=max(nota.get(s+'Pie',0),L-lim)
      d=d*lim/L;L=lim
    uu=d/L;hx=mix(G[0],ry(ft['yw']*D),.6)[:,0]+np.array([0,0,-sg*f.get('abre',.16)]);pole=np.cross(hx,uu)*1.;pole=un(pole-uu*(pole@uu));pole*=1 if pole@(ry(ft['yw']*D)[:,2]+[0,.3,0])>0 else -1
    ca=np.clip((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1);mid=T[a]+uu*l1*ca+pole*l1*np.sqrt(1-ca*ca);w_=T[a]+d;hz=np.cross(uu,pole);rh=np.cross([0,-1.,0],[0,0,1.])
    G[a]=bis(mid-T[a],hz)@bis(REL[b],rh).T;T[b]=mid;G[b]=bis(w_-mid,hz)@bis(REL[c],rh).T;T[c]=w_;G[c]=ft['A'];put(s+'Toe',ft['At'])
    # brazo: el puño respecto al hombro, en el marco del pecho (o en el mundo); la izquierda va al asta del mandoble con peso `dos`
    a,b,c=[ix(s+k) for k in('Arm','ForeArm','Hand')];Gc=G[ix('Chest')];cl=np.array(f.get('hombro',{}).get(s,(0,0,0)));put(s+'Shoulder',Gc);T[a]=T[ix(s+'Shoulder')]+Gc@(REL[a]+cl);m=f['hands'][s]
    tg=np.array(m['w'],float) if 'w' in m else T[a]+Gc@np.array(m['p'],float);u=m['R']@AS['Right'] if s=='Right' else None
    if s=='Left':
      u=un(Gc@np.array(m.get('eje',(0,0,1)),float)) if not m.get('mundo') else un(np.array(m['eje'],float));k2=f.get('dos',1)
      if k2>0:u=un(u*(1-k2)+PE[1]*k2+1e-9);tg=tg*(1-k2)+PE[0]*k2
    of=PU[s]-Q[c]                                # del hueso de la muñeca al centro del agarre
    l1,l2=np.linalg.norm(REL[b]),np.linalg.norm(REL[c]);pole=Gc@np.array(m.get('codo',(sg*.6,-.7,-.4)),float);wr=tg.copy();b1=REL[b];b2=REL[c];rh=np.cross(b1,b2);rh=rh if np.linalg.norm(rh)>1e-3 else np.array([1.,0,0]);ct=(st or {}).get(s,0);n_=np.zeros(3)
    for vez in range(4):                         # la muñeca se busca hacia atrás desde el agarre
      d=wr-T[a];L=np.linalg.norm(d);l_=np.clip(L,.24,(l1+l2)*.992);d=d*l_/L;uu=d/l_;po=un(pole-uu*(pole@uu));ca=np.clip((l1*l1+l_*l_-l2*l2)/(2*l1*l_),-1,1);mid=T[a]+uu*l1*ca+po*l1*np.sqrt(1-ca*ca);w_=T[a]+d;hz=np.cross(uu,po);fa=un(w_-mid)
      Ga=bis(mid-T[a],hz)@bis(b1,-rh).T;Fo=bis(fa,hz)@bis(b2,-rh).T;a0=Fo@AS[s];pa=a0-fa*(a0@fa);pu=u-fa*(u@fa);tw=np.arctan2(np.cross(pa,pu)@fa,pa@pu);tw=(tw-ct+np.pi)%(2*np.pi)-np.pi+ct
      if 'tw' in f:tw=f['tw'][s]
      Fr=Fo@Ro.from_rotvec(un(b2)*tw).as_matrix();a0=Fr@AS[s];an=np.arccos(np.clip(a0@u,-1,1));k=min(an,m.get('mx',62)*D);Gh=Ro.from_rotvec(un(np.cross(a0,u)+1e-9)*k).as_matrix()@Fr;wr=tg-Gh@of
    if st is not None:st[s]=tw
    if nota is not None:
      e_=np.linalg.norm(w_+Gh@of-tg)
      for n1,v1 in(('Giro',abs(tw)/D),('Muñeca',an/D),('Suelta',e_*100)):nota[s[0]+n1]=max(nota.get(s[0]+n1,0),v1)
    G[a]=Ga@Ro.from_rotvec(un(b1)*np.clip(tw*.25,-.5,.5)).as_matrix();T[b]=mid;G[b]=Fr;T[c]=w_;G[c]=Gh
    if s=='Right':
      pu=T[c]+G[c]@of;g=f.get('g',G0);G[ix('Espada')]=m['R'];T[ix('Espada')]=pu+u*(G0-g)*SC;PE=(pu+u*(f.get('gi',GI)-g)*SC,u)
    else:put('LeftDedos',Gh@Ro.from_rotvec(AS['Left']*-m.get('puno',95*max(f.get('dos',1),.25))*D).as_matrix())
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
def telas(*a,**k):pass
def lazo(T,fn,**k):
  n=round(T*(60 if T<.6 else 30));fr=[fn(i/n) for i in range(n)];telas(fr,T/n,True,**k);return T,fr+[fr[0]]
def una(T,fn,fps=60,tela=True,**k):
  n=round(T*fps);fr=[fn(i*T/n) for i in range(n+1)]
  if tela:telas(fr,T/n,False,**k)
  return T,fr
V=dict(Walk=1.25,run=3.6);CL={};XL,XR=.16,-.16
E=espada;c_=lambda t:(lambda *k:curva(t,k));arco=lambda t,a,b:np.sin(np.pi*np.clip((t-a)/(b-a),0,1))
GL=dict(L=(.17,.20,8),R=(-.20,-.20,-40))
def FEET(L={},R_={}):return dict(Left=pie('Left',**{**dict(x=.17,zv=.20,yw=8),**L}),Right=pie('Right',**{**dict(x=-.20,zv=-.20,yw=-40),**R_}))
# --- en guardia: mandoble al centro, punta a la cara del rival; se mece despacio, como quien lleva cien años de pie
def guardia(a=0,b=0,cab=0,lad=0):
  return dict(hips=(np.array([.014*b,-.070-.008*a,0]),R(3,-20+b,b)),chest=R(7-1.2*a,-16+1.5*b,.8*b),head=R(3+a,-2+cab,2*b+lad),feet=FEET(),
   hands=dict(Right=dict(p=(.13,-.40+.012*a,.34),codo=(-.9,-.7,-.3),R=E((.10+.02*b,.50+.025*a,.86),(0,-.86,.50))),Left=dict(p=(0,0,0),codo=(.7,-.8,-.2))))
def idle(ph):t=ph*5.2;return guardia(S(ph,2),S(ph,1),9*bump(t,1.0,1.25,1.8,2.1),7*bump(t,3.0,3.12,3.5,3.9))
CL['Idle']=lazo(5.2,idle)
g0=guardia();MR,ML=g0['hands']['Right'],g0['hands']['Left'];H0_,HR0=g0['hips'];CH0,HD0=g0['chest'],g0['head'];pr=np.array(MR['p']);RE=MR['R'];cr=MR['codo']
# --- de centinela: el mandoble clavado delante y las dos manos en el pomo
GC=dict(L=(.17,.03,16),R=(-.17,.03,-16));SUELO=-.13
def clavado(x=0,z=.42,uz=0,ux=0,hondo=SUELO):   # agarre en el mundo con la punta en el suelo
  u=un(np.array([ux,-1,uz]));g=-.225;punta=np.array([x,hondo,z]);return dict(w=punta-u*(TIP-g)*SC,codo=(-1,-.25,.0),R=E(u,(1,0,0)),mx=80)
def firme(a=0,b=0,yaw=0,cab=(0,0,0),br=0):
  h=clavado()
  return dict(g=-.225,gi=-.30,dos=0,hips=(np.array([.010*b,-.012-.002*a,.0]),R(1,yaw*.15,.8*b)),chest=R(6-.9*a+br,yaw*.4,-.6*b),head=R(6+cab[0]+a*.6,yaw+cab[1],cab[2]),feet=dict(Left=pie('Left',.17,.03,yw=16),Right=pie('Right',-.17,.03,yw=-16)),
   hands=dict(Right=h,Left=dict(w=POMO(h),mundo=1,eje=(-.55,0,-.84),codo=(1,-.25,.0),puno=48,mx=80)))
def POMO(h,sube=.035):u=h['R']@AS['Right'];return h['w']-u*(.085*SC)-u*sube+np.array([.012,0,0])
def fguardia(ph):t=ph*7.2;return firme(S(ph,3),S(ph,1),6*S(ph,1,.1),(2*bump(t,4.2,4.6,5.4,6.2),0,3*bump(t,2.0,2.2,2.7,3.2)))
CL['Guardia']=lazo(7.2,fguardia)
def habla(ph):
  """habla: asiente y señala el camino con la izquierda, sin soltar el mandoble"""
  t=ph*5.0;s_=bump(t,.5,1.05,2.3,2.95);n=5*bump(t,.15,.35,.4,.6)+5*bump(t,3.2,3.4,3.45,3.7)+4*bump(t,3.9,4.05,4.1,4.35);f=firme(S(ph,2),S(ph,1),20*s_,(n-3*s_,6*s_,3*S(ph,2,.2)))
  h=f['hands']['Left'];q0_=np.array(h['w']);q1_=np.array([.70,1.46,.42]);m_=np.array([.40,1.44,.60]);h['w']=q0_*(1-s_)**2+2*m_*s_*(1-s_)+q1_*s_*s_
  h['eje']=un(np.array(h['eje'])*(1-s_)+np.array([.25,.95,-.2])*s_);h['puno']=48-30*s_;h['mx']=80;return f
CL['Habla']=lazo(5.0,habla)
def vigila(ph):
  """mira el camino a un lado y a otro, con la mano de visera"""
  t=ph*6.0;s_=bump(t,.4,1.1,4.6,5.4);y_=-34*bump(t,.8,1.5,2.4,3.1)+36*bump(t,2.4,3.1,4.3,5.1);f=firme(S(ph,2),S(ph,1),y_,(-6*s_,0,0),br=-3*s_)
  h=f['hands']['Left'];y=ry(y_*D);v_=y@np.array([.10,1.875,.235])+[0,0,0];q0_=np.array(h['w']);m_=np.array([.34,1.60,.46]);h['w']=q0_*(1-s_)**2+2*m_*s_*(1-s_)+v_*s_*s_;h['eje']=un(np.array(h['eje'])*(1-s_)+(y@np.array([.1,-.25,-1]))*s_);h['puno']=48-36*s_;h['codo']=(1,-.25+.1*s_,.2*s_);return f
CL['Vigila']=lazo(6.0,vigila)
def saluda(t):
  """saludo de caballero: desclava el mandoble, lo alza ante la cara, inclina la cabeza y se pone en guardia"""
  c=c_(t);F0=firme();k=ss(1.05,1.65,t);d=ss(.10,.42,t);r0=clavado()
  hips=(c((0,F0['hips'][0]),(.9,(0,-.012,0)),(1.7,H0_)),rcurva(t,[(0,F0['hips'][1]),(.9,R(0,0,0)),(1.15,R(1,-4,0)),(1.7,HR0)]));ch=rcurva(t,[(0,F0['chest']),(.35,R(3,0,0)),(.6,R(-2,0,0)),(.9,R(4,0,0)),(1.1,R(2,-2,0)),(1.45,R(9,-18,0)),(1.7,CH0)])
  hd=rcurva(t,[(0,F0['head']),(.45,R(0,0,0)),(.62,R(0,0,0)),(.88,R(20,0,0)),(1.0,R(20,0,0)),(1.25,R(2,0,0)),(1.7,HD0)])
  w0=np.array(r0['w']);axe=rcurva(t,[(0,r0['R']),(.16,E((0,-1,.10),(1,0,0))),(.38,E((-.75,-.1,.65),(.65,0,.75))),(.60,E((0,.99,.10),(1,0,0))),(1.0,E((0,.99,.08),(1,0,0))),(1.32,E((.12,.80,.60),(.4,-.55,.7))),(1.7,RE)])
  w=c((0,w0),(.16,w0+[0,.13,.01]),(.38,(-.10,1.36,.42)),(.60,(-.01,1.33,.36)),(1.0,(-.01,1.36,.33)),(1.35,(-.06,1.26,.42)),(1.7,WG));z1=c((0,.03),(1.10,.03),(1.42,.20),(1.7,.20));z2=c((0,.03),(1.22,.03),(1.55,-.20),(1.7,-.20))
  L0=F0['hands']['Left'];dos=ss(.36,.60,t);lw=np.array(L0['w'])*(1-d)+np.array([.10,1.18,.42])*d
  return dict(g=-.225+(G0+.225)*ss(.2,.5,t),dos=dos,hips=hips,chest=ch,head=hd,feet=dict(Left=pie('Left',.17,z1,.05*arco(t,1.10,1.42),0,16-8*k),Right=pie('Right',-.17-.03*k,z2,.05*arco(t,1.22,1.55),0,-16-24*k)),
   hands=dict(Right=dict(w=w,codo=c((0,(-1,-.25,0)),(.6,(-1,-.5,.1)),(1.7,cr)),R=axe,mx=80),Left=dict(w=lw,mundo=1,eje=un(np.array(L0['eje'])*(1-dos)+np.array([0,.9,.1])*dos),codo=c((0,(1,-.25,0)),(.6,(1,-.5,.1)),(1.7,ML['codo'])),puno=48+47*dos,mx=80)))
_G,_T=solve(g0);WG=_T[ix('RightHand')]+_G[ix('RightHand')]@(PU['Right']-Q[ix('RightHand')])
CL['Saluda']=una(1.7,saluda)
def zancada(s,ph,d,Ls,x,z0,lift,push,yw,talon):
  ph%=1
  if ph<d:
    q_=ph/d;z_=z0+Ls*(.5-q_);p=talon*(1-ss(0,.16,q_))+push*ss(.60,1,q_)
    return pie(s,x,z_,0,p,yw)
  q_=(ph-d)/(1-d);k=Ls*(1-d)/d;a,b=z0-Ls/2,z0+Ls/2;h00=2*q_**3-3*q_*q_+1;zz=a*h00+b*(1-h00)-k*.5*(q_**3-2*q_*q_+q_)-k*.5*(q_**3-q_*q_)
  p=push*(1-ss(0,.45,q_))+push*.35*np.sin(np.pi*min(1,q_*1.6))*(q_<.625)+talon*ss(.55,.95,q_);return pie(s,x,zz,lift*np.sin(np.pi*q_**.8)**1.3,p,yw)
def walk(ph):
  # avanza de frente, medido, sin bajar la punta
  T,d=1.18,.62;Ls=V['Walk']*T*d;y_=S(ph,1,.25);sup=S(ph,1,-.06)
  return dict(hips=(np.array([.026*sup,-.060-.017*np.cos(4*np.pi*(ph-.06)),0]),R(4,-7*y_-4,-2.6*S(ph,1,.02))),chest=R(8+1.2*S(ph,2,.1),5*y_-8,1.6*S(ph,1,.02)),head=R(3-S(ph,2,.1),y_,-S(ph,1,.02)),
   feet=dict(Left=zancada('Left',ph,d,Ls,XL*.85,.0,.095,40,6,-18),Right=zancada('Right',ph+.5,d,Ls,XR*.85,.0,.095,40,-9,-18)),
   hands=dict(Right=dict(p=(.12+.02*y_,-.42+.012*S(ph,2,.2),.33+.02*y_),codo=cr,R=E((.08+.05*S(ph,1,.2),.52+.03*S(ph,2,.2),.85),(0,-.85,.52))),Left=dict(p=(0,0,0),codo=ML['codo'])))
CL['Walk']=lazo(1.18,walk)
def carrera(s,ph,d,Ls,x,yw):
  ph%=1;zc=-.10
  if ph<d:q_=ph/d;return pie(s,x,zc+Ls*(.5-q_),0,-8*(1-ss(0,.22,q_))+42*ss(.50,1,q_)**1.2,yw)
  q_=(ph-d)/(1-d);a,b=zc-Ls/2,zc+Ls/2;k=Ls*(1-d)/d
  zz=curva(q_,[(0,a),(.03,a-.03*k),(.17,a-.16),(.38,a+.02),(.58,.10),(.78,b+.15),(.88,b+.16),(.97,b+.03*k),(1,b)])
  h=curva(q_,[(0,0),(.03,.02),(.17,.18),(.38,.32),(.58,.27),(.78,.17),(.88,.10),(1,0)]);p=curva(q_,[(0,42),(.17,62),(.38,62),(.58,28),(.78,0),(.90,-14),(1,-8)]);return pie(s,x,zz,h,p,yw)
def run(ph):
  # carrera larga con el mandoble recogido sobre el hombro derecho, listo para caer
  T,d=.68,.36;Ls=V['run']*T*d;y_=S(ph,1,.27);b=np.cos(4*np.pi*(ph-.18))
  return dict(hips=(np.array([.020*S(ph),-.070-.036*b,0]),R(9,-9*y_,-3*S(ph))),chest=R(19-2*b,7*y_-14,2*S(ph)),head=R(-1+1.5*b,2*y_,0),
   feet=dict(Left=carrera('Left',ph,d,Ls,XL*.65,3),Right=carrera('Right',ph+.5,d,Ls,XR*.65,-4)),
   hands=dict(Right=dict(p=(.05+.03*y_,-.21-.025*b,.27+.06*y_),codo=(-1,-.5,-.35),R=E((-.32,.62-.05*b,-.70),(.1,.75,.62))),Left=dict(p=(0,0,0),codo=(.8,-.8,.1))))
CL['run']=lazo(.68,run)
def tajo(t,im,fin,z0=0):
  """tajo a dos manos desde el hombro derecho con paso largo de la derecha; el filo llega en `im`"""
  s=t-im;c=lambda *k:curva(s,k);rc=lambda k:rcurva(s,k);a=-im
  zR=c((a,-.20),(-.42,-.20),(-.06,.46),(.42,.46),(.80,-.20),(fin-im,-.20));hR=.11*arco(s,-.42,-.06)+.06*arco(s,.42,.80);yR=c((a,-40),(-.42,-40),(-.06,-6),(.42,-6),(.80,-40),(fin-im,-40))
  return dict(hips=(c((a,H0_),(-.45,(-.02,-.085,-.09)),(-.20,(0,-.09,.05)),(.02,(.01,-.19,.18)),(.26,(.01,-.20,.18)),(.75,(0,-.09,.03)),(fin-im,H0_)),rc([(a,HR0),(-.45,R(0,-34,-2)),(-.18,R(5,-12,0)),(.03,R(11,18,2)),(.24,R(11,22,2)),(.75,R(4,-12,0)),(fin-im,HR0)])),
   chest=rc([(a,CH0),(-.45,R(-7,-46,-5)),(-.20,R(-3,-30,-3)),(-.02,R(22,14,4)),(.10,R(30,32,6)),(.28,R(28,32,5)),(.75,R(10,-6,0)),(fin-im,CH0)]),head=rc([(a,HD0),(-.45,R(0,0,2)),(0,R(10,3,0)),(.28,R(8,5,0)),(fin-im,HD0)]),
   feet=FEET(dict(p=c((a,0),(-.25,0),(-.02,26),(.28,30),(.60,6),(.80,0),(fin-im,0))),dict(x=c((a,-.20),(-.42,-.20),(-.06,-.14),(.42,-.14),(.80,-.20),(fin-im,-.20)),zv=zR,h=hR,p=12*bump(s,-.48,-.40,-.36,-.24)-13*bump(s,-.22,-.12,-.09,-.03),yw=yR)),
   hands=dict(Right=dict(p=c((a,pr),(-.50,(.04,.00,.26)),(-.30,(.06,.10,.20)),(-.14,(.08,.12,.38)),(-.02,(.18,-.16,.52)),(.10,(.32,-.44,.40)),(.28,(.36,-.48,.34)),(.72,(.18,-.46,.32)),(fin-im,pr)),codo=c((a,cr),(-.4,(-1,-.1,-.4)),(0,(-.9,-.5,.1)),(fin-im,cr)),
      R=rc([(a,RE),(-.62,E((-.10,.98,.10),(.1,-.1,.98))),(-.32,E((-.22,.42,-.88),(.1,.88,.42))),(-.14,E((-.22,.92,-.10),(.25,.15,.95))),(-.04,E((-.02,.42,.91),(.32,-.86,.4))),(.04,E((.16,-.22,.96),(.42,-.86,-.27))),(.13,E((.50,-.62,.60),(.35,-.5,-.78))),(.30,E((.56,-.66,.50),(.35,-.42,-.83))),(.72,E((.20,.10,.97),(0,-.99,.1))),(fin-im,RE)])),
     Left=dict(p=(0,0,0),codo=c((a,ML['codo']),(-.4,(1,-.6,.3)),(0,(1,-.6,-.2)),(fin-im,ML['codo'])))))
CL['StunCombo']=una(1.75,lambda t:tajo(t,.80,1.75));CL['Attack']=una(2.51,lambda t:tajo(t,1.38,2.51))
def gira(f,a):
  A=ry(a*D);f['hips']=(A@f['hips'][0],A@f['hips'][1]);f['chest']=A@f['chest'];f['head']=A@f['head'];f['hands']['Right']['R']=A@f['hands']['Right']['R']
  for k in('Left','Right'):q=f['feet'][k];q['p']=A@q['p'];q['A']=A@q['A'];q['At']=A@q['At'];q['yw']+=a
  return f
def torbellino(t):
  """avisa (se enrosca con el mandoble atrás) y barre todo el círculo entre 0,80 y 1,40 s"""
  c=c_(t);a=c((0,0),(.78,0),(.90,24),(1.10,168),(1.30,320),(1.42,352),(1.55,360),(2.1,360));u=np.clip((t-.80)/.62,0,1);e=bump(t,.70,.88,1.30,1.55)
  f=dict(hips=(c((0,H0_),(.45,(-.02,-.15,-.05)),(.75,(-.02,-.17,-.05)),(.95,(0,-.13,0)),(1.30,(0,-.13,0)),(1.50,(0,-.18,.03)),(2.1,H0_)),rcurva(t,[(0,HR0),(.45,R(6,-40,-3)),(.75,R(6,-44,-3)),(.95,R(5,-14,2)),(1.30,R(5,-8,2)),(1.50,R(9,14,1)),(2.1,HR0)])),
   chest=rcurva(t,[(0,CH0),(.45,R(12,-62,-5)),(.76,R(13,-68,-6)),(.95,R(10,-22,5)),(1.30,R(10,-8,5)),(1.52,R(17,28,3)),(1.7,R(14,22,2)),(2.1,CH0)]),head=rcurva(t,[(0,HD0),(.45,R(4,-4,0)),(.76,R(4,0,0)),(.95,R(3,14,0)),(1.30,R(3,12,0)),(1.55,R(6,2,0)),(2.1,HD0)]),
   feet=FEET(dict(zv=.20*(1-.5*e),h=.075*abs(np.sin(2*np.pi*u))*(u<1),p=14*e),dict(zv=-.20*(1-.5*e),h=.075*abs(np.cos(2*np.pi*u))*bump(u,0,.12,.88,1),p=14*e)),
   hands=dict(Right=dict(p=c((0,pr),(.42,(-.04,-.40,.20)),(.76,(-.06,-.40,.14)),(.95,(.10,-.30,.46)),(1.30,(.14,-.30,.48)),(1.52,(.34,-.40,.36)),(1.7,(.34,-.42,.34)),(2.1,pr)),codo=c((0,cr),(.5,(-1,-.4,-.4)),(1.1,(-.9,-.7,-.1)),(2.1,cr)),
      R=rcurva(t,[(0,RE),(.42,E((-.80,.10,-.60),(-.55,0,.80))),(.76,E((-.72,.05,-.70),(-.70,0,.72))),(.95,E((-.55,.03,.83),(.83,0,.55))),(1.30,E((-.25,.03,.97),(.97,0,.25))),(1.52,E((.72,-.05,.69),(.69,0,-.72))),(1.70,E((.70,.05,.70),(.60,-.3,-.65))),(2.1,RE)])),Left=dict(p=(0,0,0),codo=(.8,-.7,.1))))
  return gira(f,a)
CL['WhirlwindSpin']=una(2.1,torbellino,fps=80)
def hit(t):
  c=c_(t)
  return dict(hips=(c((0,H0_),(.09,(-.02,-.085,-.09)),(.22,(-.02,-.12,-.12)),(.45,(0,-.09,-.04)),(.75,H0_)),rcurva(t,[(0,HR0),(.10,R(-4,-30,-3)),(.25,R(3,-27,-2)),(.75,HR0)])),chest=rcurva(t,[(0,CH0),(.08,R(-12,-34,-8)),(.20,R(-2,-32,-5)),(.40,R(14,-18,0)),(.75,CH0)]),
   head=rcurva(t,[(0,HD0),(.09,R(-20,-22,-12)),(.17,R(-6,-10,9)),(.27,R(8,-8,-6)),(.40,R(6,0,3)),(.75,HD0)]),feet=FEET(dict(p=-9*bump(t,.05,.12,.18,.32))),
   hands=dict(Right=dict(p=c((0,pr),(.11,(.02,-.36,.28)),(.28,(.05,-.44,.27)),(.75,pr)),codo=cr,R=rcurva(t,[(0,RE),(.12,E((-.32,.80,.50),(0,-.5,.8))),(.30,E((-.05,.62,.78),(0,-.78,.62))),(.75,RE)])),Left=dict(p=(0,0,0),codo=ML['codo'])))
CL['Hit']=una(.75,hit)
def relevo(t):
  """no cae como un vencido: clava el mandoble, hinca la rodilla, mira una vez más el camino y descansa la frente en las manos"""
  c=c_(t);r0=clavado(.02,.40,.06,hondo=-.13);u0=r0['R']@AS['Right'];w1=np.array(r0['w'])+u0*curva(t,[(0,0),(.62,0),(.72,.10),(.95,.13),(1.30,.37),(4,.37)]);k=ss(.75,1.35,t);dos=1-ss(.62,.86,t);G_=lambda s_:s_
  hp=c((0,H0_),(.10,(-.02,-.09,-.10)),(.30,(0,-.13,-.10)),(.62,(0,-.11,-.02)),(.90,(0,-.22,-.02)),(1.28,(0,-.520,-.03)),(1.40,(0,-.535,-.03)),(1.8,(0,-.525,-.03)),(4,(0,-.535,-.03)))
  ch=rcurva(t,[(0,CH0),(.09,R(-13,-30,-7)),(.30,R(12,-16,0)),(.62,R(8,-6,0)),(.95,R(20,-2,2)),(1.32,R(17,0,0)),(1.8,R(7,0,0)),(2.4,R(7,2,0)),(3.05,R(20,0,0)),(3.3,R(21,0,0)),(4,R(21,0,0))])
  hd=rcurva(t,[(0,HD0),(.09,R(-22,-18,-10)),(.32,R(14,-4,0)),(.62,R(10,0,0)),(1.0,R(24,0,0)),(1.35,R(20,0,0)),(1.75,R(-6,0,0)),(2.0,R(-7,14,0)),(2.4,R(-6,16,0)),(2.75,R(4,4,0)),(3.10,R(44,0,0)),(3.35,R(41,0,2)),(4,R(42,0,2))])
  hR=np.array([-.20,0,0]);z=c((0,-.20),(.62,-.20),(1.28,-.50),(4,-.50))
  sL=dict(x=.17,zv=c((0,.20),(.70,.20),(1.05,.26),(4,.26)),h=.03*arco(t,.70,1.05),yw=8)
  w=c((0,WG),(.10,WG+[-.03,.03,-.10]),(.30,(-.02,1.32,.34)),(.50,w1+[0,.10,.0]),(.62,w1),(4,w1))
  axe=rcurva(t,[(0,RE),(.12,E((-.32,.80,.50),(0,-.5,.8))),(.30,E((-.70,-.10,.70),(.6,.1,.7))),(.50,E((-.05,-.99,.10),(1,0,0))),(.62,r0['R']),(4,r0['R'])]);u=r0['R']@AS['Right'];pom=w1-u*(.085*SC)-u*.035+[.012,0,0]
  return dict(g=G0+(-.225-G0)*ss(.25,.60,t),dos=dos,hips=(hp,rcurva(t,[(0,HR0),(.10,R(-3,-26,0)),(.35,R(4,-14,0)),(.65,R(2,-4,0)),(1.28,R(5,0,0)),(4,R(4,0,0))])),chest=ch,head=hd,mide=0,
   feet=dict(Left=pie('Left',**sL),Right=pie('Right',c((0,-.20),(.62,-.20),(1.28,-.15),(4,-.15)),z,.05*arco(t,.62,1.28),c((0,0),(.62,0),(1.0,52),(1.30,74),(4,74)),c((0,-40),(.62,-40),(1.28,-6),(4,-6)))),
   hands=dict(Right=dict(w=w,mx=85,codo=c((0,cr),(.6,(-1,-.25,0)),(4,(-1,-.35,0))),R=axe),Left=dict(w=pom,mundo=1,eje=(-.55,0,-.84),puno=48+47*dos,mx=85,codo=c((0,ML['codo']),(.6,(1,-.25,0)),(4,(1,-.35,0))))))
CL['Death']=una(3.6,relevo)
def salto(t):
  """salto con el mandoble en alto; cae partiendo a 0,85 s"""
  c=c_(t);al=.42*np.clip(1-((t-.62)/.20)**2,0,1);ava=.40*ss(.40,.80,t)*(1-ss(1.28,1.66,t));enc=.20*bump(t,.46,.60,.66,.80);pn=50*bump(t,.34,.46,.58,.78);ret=lambda a,b:.07*arco(t,a,b);aL=.40*(ss(.44,.80,t)-ss(1.24,1.46,t));aR=.40*(ss(.44,.80,t)-ss(1.42,1.66,t))
  return dict(hips=(c((0,H0_),(.30,(0,-.24,-.05)),(.44,(0,-.02,0)),(.62,(0,0,0)),(.80,(0,-.09,.02)),(.92,(0,-.30,.05)),(1.15,(0,-.27,.05)),(1.85,H0_))+[0,al,ava],rcurva(t,[(0,HR0),(.30,R(12,-20,0)),(.60,R(-6,-14,0)),(.86,R(15,-2,0)),(1.15,R(13,-4,0)),(1.85,HR0)])),
   chest=rcurva(t,[(0,CH0),(.30,R(26,-18,0)),(.60,R(-18,-14,0)),(.74,R(-8,-10,0)),(.86,R(34,-2,0)),(1.0,R(40,0,0)),(1.2,R(35,-2,0)),(1.85,CH0)]),head=rcurva(t,[(0,HD0),(.30,R(-8,0,0)),(.62,R(2,0,0)),(.88,R(10,0,0)),(1.85,HD0)]),
   feet=FEET(dict(zv=.20+aL,h=al+enc+ret(1.24,1.46),p=pn),dict(zv=-.20+aR,h=al+enc*1.1+ret(1.42,1.66),p=pn)),
   hands=dict(Right=dict(p=c((0,pr),(.28,(.10,-.44,.24)),(.50,(.12,.14,.34)),(.66,(.12,.26,.16)),(.76,(.16,.22,.40)),(.86,(.20,-.18,.54)),(.96,(.20,-.42,.46)),(1.2,(.20,-.42,.44)),(1.85,pr)),codo=c((0,cr),(.6,(-1,-.2,.1)),(1.85,cr)),
      R=rcurva(t,[(0,RE),(.28,E((0,.10,.99),(0,-.99,.1))),(.50,E((0,.98,.18),(0,-.18,.98))),(.66,E((0,.40,-.91),(0,.91,.4))),(.76,E((0,.88,.47),(0,-.47,.88))),(.86,E((0,-.10,.99),(0,-.99,-.1))),(.96,E((0,-.42,.90),(0,-.9,-.42))),(1.2,E((0,-.42,.90),(0,-.9,-.42))),(1.85,RE)])),Left=dict(p=(0,0,0),codo=c((0,ML['codo']),(.6,(1,-.2,.2)),(1.85,ML['codo'])))))
CL['JumpBite']=una(1.85,salto)
def conjuro(t):
  """alza el mandoble, lo clava y suelta la fuerza hacia delante con la izquierda a 0,95 s"""
  c=c_(t);s_=bump(t,.55,.80,1.45,1.80);f=guardia();cl=clavado(-.05,.44);w1=np.array(cl['w']);f['g']=G0+(-.225-G0)*bump(t,.2,.5,1.55,1.95);f['dos']=1-s_
  f['chest']=rcurva(t,[(0,CH0),(.35,R(-6,-10,0)),(.55,R(12,-10,0)),(.75,R(4,-34,0)),(.95,R(12,14,0)),(1.35,R(10,12,0)),(2.1,CH0)])
  f['hands']['Right']=dict(w=c((0,WG),(.32,(-.05,1.52,.34)),(.55,w1),(1.55,w1),(1.85,(-.05,1.30,.36)),(2.1,WG)),codo=(-1,-.4,-.1),mx=85,R=rcurva(t,[(0,RE),(.32,E((-.55,-.2,.8),(.8,0,.55))),(.52,cl['R']),(1.55,cl['R']),(1.85,E((-.45,.25,.85),(.5,-.6,.5))),(2.1,RE)]))
  f['hands']['Left']=dict(w=c((0,(.1,1.2,.3)),(.55,(.22,1.30,.30)),(.78,(.36,1.28,.38)),(.95,(.20,1.45,.72)),(1.40,(.20,1.45,.70)),(1.8,(.1,1.25,.4)),(2.1,(.1,1.2,.3))),mundo=1,eje=c((0,(-.6,0,-.8)),(.70,(-.6,0,-.8)),(.95,(-.2,.95,-.1)),(1.40,(-.2,.95,-.1)),(1.62,(-.6,0,-.8)),(2.1,(-.6,0,-.8))),puno=95-70*bump(t,.80,.95,1.35,1.6),codo=(.8,-.7,-.2),mx=85);return f
CL['ElementalShot']=una(2.1,conjuro)
CUERPO=~ARMA;out=[]
LOOPS=('Idle','Walk','run','Guardia','Habla','Vigila');ORDEN=['Idle','Walk','run','Attack','StunCombo','WhirlwindSpin','Hit','Death','Guardia','Habla','Vigila','Saluda','JumpBite','ElementalShot']
for name in ORDEN:
  T_,fr=CL[name];nota={};st={}
  h=[]          # el giro del antebrazo se reparte en el tiempo: sin latigazos
  for f in fr:solve(f,None,st);h.append((st['Left'],st['Right']))
  h=np.array(h);h0=h;loop=name in LOOPS
  h=np.vstack([gf(h[:-1],.03*(len(fr)-1)/T_,axis=0,mode='wrap')]*1+[np.zeros((1,2))]) if loop else gf(h,.075*(len(fr)-1)/T_,axis=0,mode='nearest')
  if loop:h[-1]=h[0]
  for f,q_ in zip(fr[:-1] if loop else fr,h):f['tw']=dict(Left=q_[0],Right=q_[1])
  rot=[];pos=[];pe=[];lo={k:[] for k in('cuerpo','arma')};pies=[]
  if name in('Attack','StunCombo','WhirlwindSpin','JumpBite','run','Hit'):   # el filo no entra en la tierra
    for f in fr:
      for _ in range(6):
        G,T=solve(f);m_=(P[ARMA]-Q[ix('Espada')])@G[ix('Espada')].T;m_=(m_+T[ix('Espada')])[:,1].min()
        if m_>-.002:break
        f['hands']['Right']['p']=np.array(f['hands']['Right']['p'])+G[ix('Chest')].T@[0,-m_+.001,0]
  for f in fr:
    G,T=solve(f,nota,st);v=skin(G,T)
    for k,m in(('cuerpo',~ARMA),('arma',ARMA)):lo[k].append(v[m][:,1].min())
    WR=G;iE,iM=ix('Espada'),ix('RightHand');pe.append(G[iM].T@(T[iE]-T[iM]));rot.append([Ro.from_matrix(WR[i] if par[i]<0 else WR[par[i]].T@WR[i]).as_quat() for i in range(NB)]);pos.append(T[0])
    pies.append([[v[(dom==ix(s+'Foot'))][:,1].min(),T[ix(s+'Foot')][2]] for s in('Left','Right')])
  q_=np.array(rot)
  for i in range(1,len(q_)):s_=np.sign((q_[i]*q_[i-1]).sum(-1));s_[s_==0]=1;q_[i]*=s_[:,None]
  dq=2*np.arccos(np.clip(np.abs((q_[1:]*q_[:-1]).sum(-1)),0,1))/D;j=np.unravel_index(dq.argmax(),dq.shape);ts=np.linspace(0,T_,len(fr))
  print(name,T_,'min',{k:round(float(min(x)),3) for k,x in lo.items()},{k:round(float(x),3) for k,x in nota.items()},'giro',nm[j[1]],round(dq.max()/(ts[1])),'°/s en',round(ts[j[0]],2))
  out.append(dict(name=name,t=ts.tolist(),rot=q_.transpose(1,0,2).reshape(NB,-1).tolist(),pos=np.array(pos).ravel().tolist(),pe=np.array(pe).ravel().tolist()))
# las dos poses fijas del original
for n in('TPose','APose'):
  G=np.repeat(np.eye(3)[None],NB,0)
  if n=='TPose':
    for sd,x in(('Left',1),('Right',-1)):
      for h in('Arm','ForeArm','Hand'):G[ix(sd+h)]=Ro.align_vectors([[x,0,0]],[FD[sd]])[0].as_matrix()
      for i in range(NB):
        if par[i]==ix(sd+'Hand'):G[i]=G[par[i]]
      if sd=='Right':G[ix('Espada')]=G[ix('RightHand')]
  q_=[Ro.from_matrix(G[i] if par[i]<0 else G[par[i]].T@G[i]).as_quat() for i in range(NB)];out.append(dict(name=n,t=[0,.1],rot=[list(q)*2 for q in q_],pos=Q[0].tolist()*2,pe=REL[ix('Espada')].tolist()*2))
json.dump(dict(huesos=[dict(n=real[i],p=real[par[i]] if par[i]>=0 else None,t=REL[i].tolist(),q=Q[i].tolist()) for i in range(NB)],P=P.ravel().tolist(),N=Nn.ravel().tolist(),UV=UV.ravel().tolist(),J=jo.ravel().tolist(),W=wo.ravel().tolist(),idx=[i.tolist() for i in IX],mallas=nombres,anims=out),open('nuevo.json','w'))
