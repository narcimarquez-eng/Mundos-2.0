"""Animaciones del lobo: ciclos de marcha con patas por IK, apoyo real de la planta y cola/orejas con inercia."""
import numpy as np,json,sys
z=np.load('rig.npz');P,J,W,K,Q=z['P'],z['J'],z['W'],z['K'],z['Q'];order=[str(x) for x in z['order']];par=z['par'];ix=order.index
NB=len(order);REL=np.array([Q[i]-(Q[par[i]] if par[i]>=0 else 0) for i in range(NB)]);D=np.pi/180
LEGS=['LeftFront','RightFront','LeftHind','RightHind']
def rx(a):c,s=np.cos(a),np.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def R(p=0,y=0,r=0):return ry(y*D)@rx(p*D)@rz(r*D)     # grados: p>0 baja el morro, y>0 a su izquierda, r ladeo
def rot(p,q,k=1):return R(p*k,q*k)
U=np.array(sorted({tuple(p) for p in P.round(5)}))
# plantas: vertices de cada zarpa respecto al nudillo
PAW={}
for n in LEGS:
  m=(K=='zarpa')&(np.sign(P[:,0])==(1 if n[0]=='L' else -1))&((P[:,2]>0)==('Front' in n));PAW[n]=np.unique((P[m]-Q[ix(n+'Toe')]).round(4),axis=0)
def paw_y(n,A):return -(PAW[n]@A.T)[:,1].min()    # altura del nudillo para que la planta roce el suelo
def frame(d,pole):
  d=d/np.linalg.norm(d);s=np.cross(d,pole);s/=np.linalg.norm(s);return np.stack([d,np.cross(s,d),s],1)
def bis(d,h):
  d=d/np.linalg.norm(d);h=h-d*(h@d);h/=np.linalg.norm(h);return np.stack([d,h,np.cross(d,h)],1)
def solve(f):
  """f: postura. body(x,y,z) y bodyR (p,y,r) giran alrededor de piv; el resto, giros locales; pies: posicion del nudillo."""
  L=[None]*NB;G=[None]*NB;T=[None]*NB
  Rb=f['Rb'] if 'Rb' in f else R(*f.get('bodyR',(0,0,0)));piv=np.array(f.get('piv',(0,.66,-.12)));b=np.array(f.get('body',(0,0,0)),float)
  def put(i,l=None,g=None):
    p=par[i];gp=G[p] if p>=0 else np.eye(3)
    G[i]=g if g is not None else gp@l
    T[i]=T[p]+gp@REL[i] if p>=0 else piv+b+Rb@(Q[0]-piv)
  put(0,g=Rb@R(*f.get('hips',(0,0,0))))
  for n in('Spine1','Spine2','Chest'):put(ix(n),R(*f.get(n,(0,0,0))))
  for n in('Neck','Head'):          # orientacion en el mundo, para que la cabeza vaya estable
    v=f.get(n,(0,0,0));k=f.get('sigue',0.0)
    put(ix(n),g=(R(*v) if k==0 else mix(R(*v),G[ix('Chest')]@R(*v),k)) if n=='Neck' or k==0 else mix(R(*v),G[ix('Neck')]@R(*v),k))
  put(ix('Jaw'),R(f.get('jaw',0)))
  e=f.get('ears',((0,0,0),(0,0,0)));put(ix('LeftEar'),R(*e[0]));put(ix('RightEar'),R(*e[1]))
  for i in range(4):put(ix('Tail%d'%(i+1)),R(*f['tail'][i]) if 'tail' in f else np.eye(3))
  ex={}
  for n in LEGS:
    front='Front' in n;i0,i1,i2,i3,i4=[ix(n+s) for s in('Shoulder','UpperLeg','LowerLeg','Foot','Toe')]
    q=f['feet'][n];tgt=np.array(q['p'],float);A=q['mat'] if 'mat' in q else R(q.get('toe',0),q.get('yaw',0),q.get('roll',0));mp=q.get('meta',0)
    pI=par[i0];Gp=G[pI];T[i0]=T[pI]+Gp@REL[i0]
    if front:   # el omoplato acompaña a la pata
      d=Gp.T@(tgt-T[i0]);r=Q[i4]-Q[i0];sw=np.arctan2(-d[1],d[2])-np.arctan2(-r[1],r[2]);ln=np.linalg.norm(d)/np.linalg.norm(r)
      S=rx(np.clip(.42*sw,-.42,.42)+f.get('scap',{}).get(n,0)*D)
    else:S=np.eye(3)
    S=S@np.eye(3) if 'abre' not in q else rz(q['abre']*D)@S
    put(i0,S);T[i1]=T[i0]+G[i0]@REL[i1]
    a=np.linalg.norm(REL[i2]);c=np.linalg.norm(REL[i3]);mv=-REL[i4]
    lim=(a+c)*.985;yw=q['mat'] if 'mat' in q else ry(q.get('yaw',0)*D)
    # si la pata no llega, levanta el talon lo justo
    def wr(m):return tgt+yw@rx(m*D)@mv
    m=mp
    if np.linalg.norm(wr(m)-T[i1])>lim:
      for dm in np.arange(0,75,.5):
        c2=[m2 for m2 in (mp+dm,mp-dm*(.75 if front else .3)) if np.linalg.norm(wr(m2)-T[i1])<=lim]
        if c2:m=c2[0];break
      else:m=min((mp+k for k in range(-45 if front else -20,75)),key=lambda q_:np.linalg.norm(wr(q_)-T[i1]))
    w=wr(m);d=w-T[i1];L_=np.linalg.norm(d)
    if L_>lim:
      ex[n]=L_-lim;w=T[i1]+d*lim/L_;d=w-T[i1];L_=lim
    L_=max(L_,abs(a-c)*1.05);u=d/np.linalg.norm(d)
    pole=np.cross(u,Gp[:,0])*(-1 if front else 1);pole/=np.linalg.norm(pole)
    ca=(a*a+L_*L_-c*c)/(2*a*L_);ca=np.clip(ca,-1,1);mid=T[i1]+u*a*ca+pole*a*np.sqrt(1-ca*ca)
    hz=np.cross(u,pole);rh=np.cross(np.array([0,-1.,0]),np.array([0,0,-1. if front else 1.]))
    F1=bis(mid-T[i1],hz)@bis(REL[i2],rh).T;F2=bis(w-mid,hz)@bis(REL[i3],rh).T
    G[i1]=F1;T[i2]=mid;G[i2]=F2;T[i3]=w;G[i3]=yw@rx(m*D) if n not in ex else bis(tgt-w,hz)@bis(REL[i4],rh).T;T[i4]=w+G[i3]@REL[i4];G[i4]=A
  loc=[G[i] if par[i]<0 else G[par[i]].T@G[i] for i in range(NB)]
  return np.array(loc),np.array(T),np.array(G),ex
def mix(A,B,k):
  U_,_,V=np.linalg.svd((1-k)*A+k*B);return U_@V
def fk(loc,t0):
  G=[];T=[]
  for i in range(NB):
    p=par[i];G.append(loc[i] if p<0 else G[p]@loc[i]);T.append(t0 if p<0 else T[p]+G[p]@REL[i])
  return np.array(G),np.array(T)
def skin(T,G):
  A=np.einsum('bij,vj->bvi',G,P);O=T-np.einsum('bij,bj->bi',G,Q);X=A+O[:,None];return np.einsum('vk,vki->vi',W,X[J,np.arange(len(P))[:,None]])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
S=lambda ph,k=1,o=0:np.sin(2*np.pi*(k*ph+o))
def curve(t,keys):
  """interpolacion cubica monotona (PCHIP) entre poses clave: sin rebotes que no se pidan"""
  from scipy.interpolate import PchipInterpolator as Pc
  x=[k[0] for k in keys];y=np.array([k[1] for k in keys],float);return Pc(x,y)(np.clip(t,x[0],x[-1]))
def rest(n):return Q[ix(n+'Toe')].copy()
def ground(n,x,zv,h=0,toe=0,**k):
  A=R(toe,k.get('yaw',0),k.get('roll',0));return dict(p=(x,paw_y(n,A)+h,zv),toe=toe,**k)
def step(n,ph,duty,Ls,lift,x,z0,curl,push,reach=0,ease=.5):
  """una pata en la fase ph (0 = apoya). En el apoyo la planta va hacia atras a velocidad constante: no patina."""
  front='Front' in n;ph%=1
  if ph<duty:
    s=ph/duty;zv=z0+Ls*(.5-s);t=ss(.72,1,s)*push;t-=0
    return ground(n,x,zv,0,toe=t*.55,meta=t+(-6*(1-ss(0,.2,s)) if front else 0))
  s=(ph-duty)/(1-duty);k=Ls*(1-duty)/duty   # hermite con la misma velocidad que el suelo en los extremos
  a,b=z0-Ls/2,z0+Ls/2;h00=2*s**3-3*s**2+1;h10=s**3-2*s**2+s;h01=1-h00;h11=s**3-s**2
  zv=a*h00+b*h01-k*.55*h10-k*.55*h11
  up=np.sin(np.pi*s**(.78 if front else .85))**1.35*lift
  fl=np.sin(np.pi*min(1,s**.72))**1.2
  toe=push*.55*(1-ss(0,.25,s))+curl*fl-12*ss(.6,.85,s)*(1-ss(.88,1,s))
  meta=push*(1-ss(0,.3,s))+curl*1.05*fl-(6 if front else 0)*ss(.7,1,s)
  return ground(n,x*(1-.10*np.sin(np.pi*s)),zv,up,toe=toe,meta=meta)
def tail_sim(fr,dt,base,loop,stiff=130,damp=13,gain=1.0,follow=1.0):
  """cola: cuatro tramos con muelle que siguen con retraso a la grupa; base(i,frame)-> angulos de cada tramo"""
  n=len(fr);G0=np.array([solve(dict(f,tail=[(0,0,0)]*4)) [2][0] for f in fr]);Y=np.array([solve(dict(f,tail=[(0,0,0)]*4))[1][ix('Tail1')] for f in fr])
  pit=np.arcsin(np.clip(-G0[:,1,2],-1,1))/D;yaw=np.unwrap(np.arctan2(G0[:,0,2],G0[:,2,2]))/D
  if loop:ay=(np.roll(Y,-1,0)-2*Y+np.roll(Y,1,0))/dt**2
  else:ay=np.gradient(np.gradient(Y,dt,axis=0),dt,axis=0)
  st=np.zeros((4,2,2));out=np.zeros((n,4,2));sub=4;h=dt/sub
  for c in range(5 if loop else 1):
    if c==0:
      for i in range(4):st[i,0]=base(i,0)
    for k in range(n):
      pp,py=pit[k],yaw[k]
      for _ in range(sub):
        for i in range(4):
          tg=np.array(base(i,k),float);drv=(np.array([ay[k,1]*.9-ay[k,2]*.4,-ay[k,0]*1.6]))*gain*(.6+.35*i)
          if i==0 :tg=tg-np.array([pp,py])*.35*follow
          kf=stiff/(1+.55*i)
          a=kf*(tg-st[i,0])-damp/(1+.2*i)*st[i,1]+drv*3
          st[i,1]+=a*h;st[i,0]+=st[i,1]*h
      out[k]=np.clip(st[:,0],-80,80)
  for f,q in zip(fr,out):f['tail']=[(a,b,0) for a,b in q]
  return fr
FPS=30;RAPIDO=60
def loopclip(T,fn,tail,**k):
  n=round(T*(FPS if T>1 else RAPIDO));dt=T/n;fr=[fn(i/n) for i in range(n)];tail_sim(fr,dt,lambda i,q:tail(i,q/n),True,**k);fr.append(fr[0]);return T,fr
def onceclip(T,fn,tail,**k):
  n=round(T*(RAPIDO if T<1.9 else 40));fr=[fn(i*T/n) for i in range(n+1)];tail_sim(fr,T/n,lambda i,q:tail(i,q*T/n),False,**k);return T,fr
X={n:rest(n)[0] for n in LEGS};Z={n:rest(n)[2] for n in LEGS}
CIERRA=-24   # cierre de la mandibula (el modelo la trae abierta)
CL={}
# ---------- marcha ----------
V=dict(Walk=.85,Trot=1.37,Run=4.21)   # unidades/s a las que las patas no patinan
def walk(ph):
  # lateral en cuatro tiempos: trasera izq, delantera izq, trasera der, delantera der
  T,d=1.1,.62;Ls=V['Walk']*T*d;off=dict(LeftHind=0,LeftFront=-.23,RightHind=-.5,RightFront=-.73)
  ft={n:step(n,ph+off[n],d,Ls,.085 if 'Front' in n else .07,X[n]*.80,Z[n]+(-.03 if 'Front' in n else .03),58 if 'Front' in n else 34,34 if 'Front' in n else 40) for n in LEGS}
  y=S(ph,1,.02);w=S(ph,2,.10)
  return dict(body=(.012*S(ph,1,-.12),-.030+.008*w,0),bodyR=(.9*S(ph,2,.3),0,0),hips=(0,4.2*y,-3.2*S(ph,1,-.10)),Spine1=(0,-2.4*y,1.8*S(ph,1,-.12)),Spine2=(0,-2.6*y,1.2*S(ph,1,-.12)),Chest=(0,-2.8*S(ph,1,.06),2.4*S(ph,1,.17)),
   Neck=(13+1.8*S(ph,2,.32),1.5*S(ph,1,.2),0),Head=(9+1.5*S(ph,2,.22),1.2*S(ph,1,.1),0),jaw=CIERRA+3+1.5*S(ph,2),ears=((2*S(ph,2),0,0),(2*S(ph,2),0,0)),feet=ft)
CL['Walk']=loopclip(1.1,walk,lambda i,ph:((-4,-3,-4,-5)[i],(2.0+1.6*i)*S(ph,1,-.12-.09*i)))
def trot(ph):
  T,d=.72,.50;Ls=V['Trot']*T*d;off=dict(LeftHind=0,RightFront=.015,RightHind=-.5,LeftFront=-.485)
  ft={n:step(n,ph+off[n],d,Ls,.125 if 'Front' in n else .10,X[n]*.70,Z[n]+(-.03 if 'Front' in n else .04),74 if 'Front' in n else 46,38 if 'Front' in n else 44) for n in LEGS}
  y=S(ph,1,.02);b=-np.cos(4*np.pi*(ph-.11))
  return dict(body=(.006*S(ph,1,-.1),-.028+.021*b,0),bodyR=(1.0*S(ph,2,.05),0,0),hips=(0,3.4*y,-2.6*S(ph,1,-.08)),Spine1=(0,-2.0*y,1.3*S(ph,1,-.1)),Spine2=(0,-2.2*y,1.0*S(ph,1,-.1)),Chest=(0,-1.8*y,1.5*S(ph,1,-.1)),
   Neck=(9-1.6*b,0,0),Head=(6+1.2*S(ph,2,-.05),0,0),jaw=CIERRA+9+2*S(ph,2),ears=((-9+3*b,0,0),(-9+3*b,0,0)),feet=ft)
CL['Trot']=loopclip(.72,trot,lambda i,ph:((13,2,-3,-4)[i],(1.8+1.5*i)*S(ph,1,-.12-.09*i)))
def run(ph):
  # galope rotatorio: apoyan casi a la par las traseras, estiron en el aire, delanteras y recogida en el aire
  T,d=.52,.25;Ls=V['Run']*T*d;off=dict(LeftHind=0,RightHind=-.09,RightFront=-.45,LeftFront=-.56)
  ft={}
  for n in LEGS:
    F='Front' in n;ft[n]=step(n,ph+off[n],d,Ls,.20 if F else .15,X[n]*(.66 if F else .74),Z[n]+(.02 if F else .09),92 if F else 60,40 if F else 52)
  # flexion del lomo: maxima recogida justo antes de apoyar las traseras (ph~.93), maximo estiron en ph~.42
  fx=np.cos(2*np.pi*(ph-.93));pt=np.cos(2*np.pi*(ph-.15))
  return dict(body=(0,-.058+.028*np.cos(4*np.pi*(ph-.40)) ,.03*S(ph,1,.1)),bodyR=(-5.5*np.cos(2*np.pi*(ph-.33)),0,0),hips=(-13*fx+2,2*S(ph),-2.0*S(ph)),Spine1=(8*fx,-1.*S(ph),1*S(ph)),Spine2=(9*fx-1,-1*S(ph),1*S(ph)),Chest=(7*fx-1,0,0),
   Neck=(17-5*np.cos(2*np.pi*(ph-.36)),0,0),Head=(9-3*np.cos(2*np.pi*(ph-.30)),0,0),jaw=CIERRA+13+4*S(ph,1,.2),ears=((-34+5*pt,-8,0),(-34+5*pt,8,0)),feet=ft,scap={})
CL['Run']=loopclip(.52,run,lambda i,ph:((44,0,-7,-7)[i],1.5*(i+1)*S(ph,1,-.1*i)),stiff=260,damp=20,gain=.5,follow=.5)
# ---------- reposo ----------
def stand(dx=0,**kw):
  return {n:ground(n,X[n]*.92+dx,Z[n]+kw.get(n,0)) for n in LEGS}
def bump(t,a,b,c,d):return ss(a,b,t)*(1-ss(c,d,t))
IT=6.0
def idle(ph):
  t=ph*IT;br=S(ph,4);wx=S(ph,1);mira=bump(t,.9,1.35,2.5,3.1);otra=bump(t,3.5,3.9,4.7,5.3);tic=bump(t,1.9,1.97,2.0,2.1)+.8*bump(t,2.16,2.22,2.25,2.36);tic2=bump(t,4.2,4.27,4.3,4.42)
  yw=24*mira-19*otra
  f=stand();f['RightFront']=ground('RightFront',X['RightFront']*.92,Z['RightFront']-.05);f['LeftHind']=ground('LeftHind',X['LeftHind']*.95,Z['LeftHind']-.07)
  return dict(body=(.011*wx,-.012-.004*br,.006*S(ph,2,.1)),bodyR=(.35*br,0,0),hips=(0,1.0*wx,-1.6*wx),Spine1=(-.7*br,0,.7*wx),Spine2=(-.6*br,0,.5*wx),Chest=(1.0*br,2*(mira-otra),.7*wx),
   Neck=(5-1.4*br-4*otra+4*mira,yw*.55,0),Head=(4-.8*br+4*mira-5*otra,yw,3.5*mira-3*otra),jaw=CIERRA+3+2.2*br+(-2)*otra,
   ears=((-3-22*tic,14*tic,0),(-3-20*tic2,-14*tic2,0)),feet=f)
CL['Idle']=loopclip(IT,idle,lambda i,ph:((-5,-3,-3,-2)[i]+.8*S(ph,4,-.1*i),(2+2.2*i)*S(ph,2,-.07*i)))
# ---------- mordisco: carga atras, estocada, cierre a los 0,42 s, sacudida y vuelta ----------
def bite(t):
  c=lambda *k:curve(t,k)
  zb=c((0,0),(.20,-.085),(.38,.16),(.46,.175),(.68,.06),(.95,0));yb=c((0,-.012),(.20,-.085),(.36,-.03),(.46,-.055),(.70,-.03),(.95,-.012))
  sh=np.sin(2*np.pi*(t-.46)/.17)*bump(t,.44,.49,.60,.76)
  ft={}
  for n in LEGS:
    F='Front' in n;x=X[n]*.92
    if F:
      a,b=(.18,.36) if n[0]=='R' else (.20,.40);r0,r1=(.66,.84) if n[0]=='R' else (.74,.93)
      g=ss(a,b,t)*(1-ss(r0,r1,t));h=.09*np.sin(np.pi*np.clip((t-a)/(b-a),0,1))+.05*np.sin(np.pi*np.clip((t-r0)/(r1-r0),0,1));z0=-.05 if n[0]=='R' else 0
      ft[n]=ground(n,x,Z[n]+z0+g*(.24-z0 if n[0]=='R' else .15),h,toe=300*h,meta=380*h)
    else:
      z0=-.07 if n[0]=='L' else 0;pu=bump(t,.24,.40,.50,.72)*26;ft[n]=ground(n,x,Z[n]+z0,0,toe=pu*.5,meta=pu)
  return dict(body=(0,yb,zb),bodyR=(c((0,0),(.20,3),(.36,-3),(.46,5),(.70,1),(.95,0)),0,0),hips=(c((0,0),(.2,-5),(.38,5),(.7,0),(.95,0)),0,0),Spine1=(c((0,0),(.2,5),(.38,-4),(.7,0),(.95,0)),0,0),Spine2=(c((0,0),(.2,6),(.38,-5),(.7,0),(.95,0)),2*sh,0),Chest=(c((0,0),(.2,4),(.38,-3),(.7,0),(.95,0)),4*sh,0),
   Neck=(c((0,5),(.18,-13),(.36,20),(.44,30),(.70,12),(.95,5)),9*sh,0),Head=(c((0,4),(.18,14),(.34,-12),(.42,18),(.70,8),(.95,4)),17*sh,11*sh),
   jaw=c((0,CIERRA+3),(.16,-6),(.33,14),(.385,14),(.42,CIERRA+4),(.66,CIERRA+4),(.95,CIERRA+3)),ears=((c((0,-3),(.18,-42),(.6,-42),(.95,-3)),0,0),)*2,feet=ft)
CL['Bite']=onceclip(.95,bite,lambda i,t:(curve(t,[(0,(-5,-3,-3,-2)[i]),(.2,(26,6,2,0)[i]),(.6,(30,4,0,0)[i]),(.95,(-5,-3,-3,-2)[i])]),0))
# ---------- salto: agazapa (0-.55), despega (.69), vuela, muerde y cae (.96), amortigua y vuelve ----------
def pounce(t):
  c=lambda *k:curve(t,k)
  yb=c((0,-.012),(.30,-.15),(.55,-.185),(.62,-.13),(.70,.05),(.82,.13),(.93,.03),(1.03,-.13),(1.22,-.06),(1.55,-.012))
  zb=c((0,0),(.30,-.06),(.55,-.10),(.70,.12),(.82,.15),(1.0,.10),(1.25,.03),(1.55,0))
  wig=np.sin(2*np.pi*(t-.28)/.15)*bump(t,.27,.33,.45,.54)      # culeo de cazador antes de saltar
  ft={}
  for n in LEGS:
    F='Front' in n;Lf=n[0]=='L';x=X[n]*.92;z0=(0 if Lf else -.05) if F else (-.07 if Lf else 0)
    if F:
      a=.585+(.02 if Lf else 0)
      zz=c((0,z0),(.12,z0),(.28,.05),(a,.05),(.72,.20),(.84,.34),(.96+(.02 if Lf else 0),.23),(1.12,.21),(1.18+(.1 if Lf else 0),.20),(1.36+(.12 if Lf else 0),z0),(1.55,z0))
      hh=c((0,0),(.12,0),(.20,.03),(.28,0),(a,0),(.70,.24),(.82,.26),(.955+(.02 if Lf else 0),0),(1.18+(.1 if Lf else 0),0),(1.27+(.11 if Lf else 0),.045),(1.36+(.12 if Lf else 0),0),(1.55,0))
      fl=c((0,0),(a,0),(.67,75),(.78,20),(.90,-14),(.98,0),(1.18+(.1 if Lf else 0),0),(1.26+(.1 if Lf else 0),35),(1.36+(.12 if Lf else 0),0),(1.55,0))
      ft[n]=ground(n,x,Z[n]+zz,hh,toe=fl*.85,meta=fl)
    else:
      zz=c((0,z0),(.10,z0),(.26,.07),(.70,.07),(.84,-.17),(.95,.06),(1.05,.19),(1.22,.18),(1.42,z0),(1.55,z0))
      hh=c((0,0),(.10,0),(.18,.03),(.26,0),(.70,0),(.84,.20),(.95,.15),(1.04+(.02 if Lf else 0),0),(1.24,0),(1.33,.04),(1.42,0),(1.55,0))
      fl=c((0,0),(.55,0),(.70,52),(.82,62),(.95,25),(1.05,0),(1.24,0),(1.33,24),(1.42,0),(1.55,0))
      ft[n]=ground(n,x,Z[n]+zz,hh,toe=fl*.7,meta=fl)
  p=c((0,0),(.30,3),(.55,5),(.68,-17),(.80,-6),(.93,13),(1.04,6),(1.25,0),(1.55,0))
  g=c((0,0),(.3,1),(.55,1.1),(.72,-1),(.82,-1),(.97,.9),(1.08,.6),(1.3,0),(1.55,0))   # lomo: + recogido, - estirado
  return dict(body=(.012*wig,yb,zb),bodyR=(p,0,0),hips=(-9*g,5*wig,-3*wig),Spine1=(6*g,-2*wig,1*wig),Spine2=(7*g,-2*wig,1*wig),Chest=(4*g,-1*wig,1*wig),
   Neck=(c((0,5),(.30,17),(.55,20),(.68,-8),(.84,4),(.94,30),(1.10,22),(1.55,5)),0,0),Head=(c((0,4),(.3,2),(.55,0),(.70,-14),(.86,-14),(.955,20),(1.1,14),(1.55,4)),0,0),
   jaw=c((0,CIERRA+3),(.3,CIERRA+8),(.62,CIERRA+8),(.80,14),(.91,14),(.955,CIERRA+4),(1.3,CIERRA+4),(1.55,CIERRA+3)),ears=((c((0,-3),(.25,-30),(.6,-30),(.75,-48),(1.1,-42),(1.55,-3)),0,0),)*2,feet=ft)
CL['Pounce']=onceclip(1.55,pounce,lambda i,t:(curve(t,[(0,(-5,-3,-3,-2)[i]),(.4,(16,4,0,0)[i]),(.7,(48,2,-4,-4)[i]),(.95,(44,8,4,4)[i]),(1.55,(-5,-3,-3,-2)[i])]),0))
# ---------- golpe recibido: encoge y vuelve ----------
def hit(t):
  c=lambda *k:curve(t,k)
  ft={}
  for n in LEGS:
    F='Front' in n;Lf=n[0]=='L';z0=(0 if Lf else -.05) if F else (-.07 if Lf else 0);x=X[n]*.92
    if n in('RightFront','LeftHind'):
      g=bump(t,.05,.17,.36,.52);h=.06*np.sin(np.pi*np.clip((t-.04)/.13,0,1))+.04*np.sin(np.pi*np.clip((t-.36)/.16,0,1));ft[n]=ground(n,x-.035*g*(1 if Lf else -1)*(-1),Z[n]+z0-.10*g,h,toe=300*h,meta=360*h)
    else:ft[n]=ground(n,x,Z[n]+z0)
  k=c((0,0),(.09,1),(.20,.72),(.40,.18),(.6,0))
  return dict(body=(-.035*k,-.012-.075*c((0,0),(.12,1),(.24,.8),(.42,.2),(.6,0)),-.10*c((0,0),(.10,.9),(.18,1),(.40,.25),(.6,0))),bodyR=(-3*k,3*k,4*k),hips=(-7*k,-5*k,0),Spine1=(6*k,4*k,2*k),Spine2=(6*k,5*k,2*k),Chest=(3*k,4*k,2*k),
   Neck=(c((0,5),(.09,-14),(.22,-4),(.42,8),(.6,5)),c((0,0),(.10,20),(.26,9),(.42,-3),(.6,0)),0),Head=(c((0,4),(.09,-18),(.22,8),(.42,9),(.6,4)),c((0,0),(.11,32),(.27,11),(.42,-4),(.6,0)),c((0,0),(.12,-16),(.3,5),(.6,0))),
   jaw=c((0,CIERRA+3),(.08,8),(.22,2),(.42,CIERRA+6),(.6,CIERRA+3)),ears=((c((0,-3),(.08,-50),(.35,-44),(.6,-3)),0,0),)*2,feet=ft)
CL['Hit']=onceclip(.6,hit,lambda i,t:(curve(t,[(0,(-5,-3,-3,-2)[i]),(.12,(-16,-12,-10,-8)[i]),(.35,(-12,-8,-6,-4)[i]),(.6,(-5,-3,-3,-2)[i])]),0))
# ---------- sentarse ----------
def sit(t):
  c=lambda *k:curve(t,k);br=np.sin(2*np.pi*t/1.6)*.0
  s=ss(.22,1.05,t);kk=c((0,0),(.25,.04),(1.02,1.03),(1.2,1),(1.6,1))
  ft={}
  for n in LEGS:
    F='Front' in n;Lf=n[0]=='L';z0=(0 if Lf else -.05) if F else (-.07 if Lf else 0);x=X[n]*.92
    a,b=((.10,.34) if Lf else (.36,.62)) if F else ((.30,.52) if Lf else (.16,.38))
    g=ss(a,b,t);h=.035*np.sin(np.pi*np.clip((t-a)/(b-a),0,1));zt=(-.075 if Lf else -.085) if F else .15
    # las traseras acaban con todo el metatarso en el suelo, como un perro sentado
    m=0 if F else -62*ss(.55,1.05,t)
    ft[n]=ground(n,x*(1 if F else 1+.12*g),Z[n]+z0+(zt-z0)*g,h,toe=250*h,meta=300*h+m)
  return dict(piv=(0,.69,.07),body=(0,-.012*(1-kk)-.178*kk,-.06*kk),bodyR=(-32*kk,0,0),hips=(-22*kk,0,0),Spine1=(3*kk,0,0),Spine2=(5*kk,0,0),Chest=(5*kk,0,0),
   Neck=(c((0,5),(.35,14),(1.05,-12),(1.6,-9)),0,0),Head=(c((0,4),(.35,14),(1.05,2),(1.6,4)),0,0),jaw=CIERRA+3,ears=((c((0,-3),(.4,-16),(1.2,0),(1.6,2)),0,0),)*2,feet=ft)
CL['Sit']=onceclip(1.6,sit,lambda i,t:(curve(t,[(0,(-5,-3,-3,-2)[i]),(.55,(38,14,4,2)[i]),(.8,(72,32,10,5)[i]),(1.05,(74,38,12,6)[i]),(1.6,(76,38,12,6)[i])]),(3,5,6,6)[i]*ss(.8,1.5,t)))
# ---------- muerte: le fallan las manos, cae de lado, rebota y se afloja ----------
def death(t):
  c=lambda *k:curve(t,k)
  ro=c((0,0),(.20,-3),(.42,10),(.62,38),(.80,82),(.90,93),(1.0,87),(1.12,90),(1.9,90));lim=ss(.45,.85,t)
  Rb=R(c((0,0),(.14,-4),(.38,9),(.60,8),(.85,0),(1.9,0)),0,ro)
  body=np.array((c((0,0),(.4,-.02),(.85,-.22),(1.9,-.24)),c((0,-.012),(.13,0),(.40,-.17),(.62,-.30),(.84,-.47),(1.9,-.47)),c((0,0),(.12,-.05),(.40,.03),(1.9,.05))));piv=np.array((0,.62,-.12))
  ft={}
  for i,n in enumerate(LEGS):
    F='Front' in n;Lf=n[0]=='L';z0=(0 if Lf else -.05) if F else (-.07 if Lf else 0)
    g=ground(n,X[n]*.92,Z[n]+z0-(.10 if F else -.03)*ss(.18,.42,t))
    # postura tendida, en el espacio del cuerpo: patas estiradas hacia delante/atras y algo encogidas
    fin=np.array(((.07 if Lf else -.07),(.17 if F else .19)+(.03 if Lf else 0),(.33 if F else -.24)+(-.07 if Lf else .05)))
    kick=np.array((0,.035,-.05))*np.sin(2*np.pi*(t-1.0)/.42)*bump(t,1.0,1.1,1.25,1.5)*(0 if F else 1)
    q=piv+body+Rb@(fin+kick-piv);k=ss(.40+(.04*i%.1),.80,t);A=Rb@R(38*lim if F else 30*lim)
    ft[n]=dict(p=(1-k)*np.array(g['p'])+k*q,mat=mix(np.eye(3),A,k),k=k,meta=0)
  s=ss(.4,.85,t)
  return dict(piv=piv,body=body,Rb=Rb,hips=(6*s,0,0),Spine1=(3*s,3*s,0),Spine2=(4*s,3*s,0),Chest=(4*s,3*s,0),
   sigue=ss(.40,.80,t),Neck=(c((0,5),(.12,-10),(.40,22),(.66,2),(.9,6),(1.9,8)),c((0,0),(.12,12),(.6,-6),(.84,-10),(.95,8),(1.1,4),(1.9,5)),0),Head=(c((0,4),(.12,-12),(.40,16),(.8,-6),(1.9,2)),c((0,0),(.8,-9),(.95,7),(1.1,3),(1.9,4)),0),
   jaw=c((0,CIERRA+3),(.12,6),(.5,-4),(.88,2),(1.0,-8),(1.9,-9)),ears=((c((0,-3),(.12,-45),(.8,-30),(1.9,-22)),0,0),)*2,feet=ft)
CL['Death']=onceclip(1.9,death,lambda i,t:(curve(t,[(0,(-5,-3,-3,-2)[i]),(.2,(-14,-8,-6,-4)[i]),(.7,(10,5,5,4)[i]),(1.0,(6,-4,-4,-4)[i]),(1.9,(4,-4,-4,-3)[i])]),(4*(i+1)*np.sin(9*(t-.8))*np.exp(-5*max(0,t-.8))*(t>.8))))
# ---------- hornear ----------
from scipy.spatial.transform import Rotation as Ro
out=[];sm=[]
for name in ['Idle','Walk','Trot','Run','Pounce','Bite','Hit','Death','Sit']:
  T,fr=CL[name];cola=[];rows=[];ts=np.linspace(0,T,len(fr));low=[];exm={};hist={n:[] for n in LEGS}
  for f in fr:
    loc,t,G,ex=solve(f);v=skin(t,G);m=v[K!='cola'][:,1].min();mc=v[K=='cola'][:,1].min();cola.append(mc)
    if name=='Death' or (name=='Sit'):
      # lo que toca el suelo es el cuerpo: se apoya justo encima
      if name=='Sit':sm.append(m)
      elif m<0:t=t+[0,-m,0]
      elif name=='Death' and f is not fr[0] and m>0:t=t-[0,m,0]
      m=min(m,0) if name=='Sit' else 0
    low.append(m);rows.append((loc,t[0]))
    for n in LEGS:hist[n].append(skin_paw(n,t,G) if False else t[ix(n+'Toe')])
    for n,e in ex.items():
      if f['feet'][n]['p'][1]<Q[ix(n+'Toe')][1]+.03 and name!='Death':exm[n]=max(exm.get(n,0),e)
  q=np.array([Ro.from_matrix(r[0]).as_quat() for r in rows])
  for i in range(1,len(q)):
    s_=np.sign((q[i]*q[i-1]).sum(-1));s_[s_==0]=1;q[i]*=s_[:,None]
  if name in('Idle','Walk','Trot','Run'):q[-1]=q[0]*np.sign((q[0]*q[-1]).sum(-1))[:,None]
  dq=2*np.arccos(np.clip(np.abs((q[1:]*q[:-1]).sum(-1)),0,1))/D
  j=np.unravel_index(dq.argmax(),dq.shape);print(name,'T',T,'n',len(fr),'suelo min/max',np.round([min(low),max(low)],3),'apoyado' if name!='Sit' else np.round(sm[-1],3),'cola',round(min(cola),3),'no llega',{k:round(v,3) for k,v in exm.items()},'giro max/fot',order[j[1]],round(dq.max(),1),'en',round(ts[j[0]],2))
  if name in V:
    for n in LEGS:
      h=np.array(hist[n]);c=h[:,1]<Q[ix(n+'Toe')][1]+.004;vz=np.diff(h[:,2])/np.diff(ts);k=c[1:]&c[:-1];print('   ',n,'vel apoyo',np.round([vz[k].min(),vz[k].max()],2) if k.any() else None)
  out.append(dict(name=name,t=ts.tolist(),rot=q.transpose(1,0,2).reshape(NB,-1).tolist(),pos=np.array([r[1] for r in rows]).ravel().tolist()))
json.dump(dict(order=order,par=par.tolist(),rel=REL.tolist(),Q=Q.tolist(),P=P.ravel().tolist(),N=z['N'].ravel().tolist(),uv=z['uv'].ravel().tolist(),C=z['C'].ravel().tolist(),J=J.ravel().tolist(),W=W.ravel().tolist(),I=z['I'].tolist(),anims=out),open('lobo_nuevo.json','w'))
