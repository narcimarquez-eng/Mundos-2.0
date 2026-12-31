import bpy,bmesh,json,numpy as np
from mathutils import Vector
o=json.load(open('lobo.json'));z=np.load('m.npz');u,inv,comp=z['u'],z['inv'],z['comp']
idx=np.array(o['idx']).reshape(-1,3);UV=np.array(o['TEXCOORD_0']).reshape(-1,2);C=z['C'][:,:3]
NO=['Hips','Spine1','Spine2','Chest','Neck','Head','Tail1','Tail2','Tail3','Tail4']
PA={'Hips':None,'Spine1':'Hips','Spine2':'Spine1','Chest':'Spine2','Neck':'Chest','Head':'Neck','Tail1':'Hips','Tail2':'Tail1','Tail3':'Tail2','Tail4':'Tail3','Jaw':'Head'}
Q={'Hips':(0,.69,-.42),'Spine1':(0,.70,-.25),'Spine2':(0,.69,-.08),'Chest':(0,.69,.07),'Neck':(0,.72,.24),'Head':(0,.79,.45),'Jaw':(0,.703,.545),
'Tail1':(0,.68,-.515),'Tail2':(0,.57,-.585),'Tail3':(0,.46,-.64),'Tail4':(0,.35,-.685)}
TIP={'Head':(0,.76,.70),'Jaw':(0,.65,.67),'Tail4':(0,.235,-.72)}
for l,s in(('Left',1),('Right',-1)):
  for f,pts,par in(('Front',[(.06,.74,.10),(.095,.52,.235),(.11,.40,.14),(.112,.155,.182),(.112,.045,.205)],'Chest'),('Hind',[(.05,.68,-.42),(.085,.60,-.45),(.11,.40,-.365),(.11,.185,-.515),(.11,.045,-.465)],'Hips')):
    p=par
    for n,q in zip(('Shoulder','UpperLeg','LowerLeg','Foot','Toe'),pts):
      k=l+f+n;Q[k]=(q[0]*s,q[1],q[2]);PA[k]=p;p=k
    TIP[p]=(pts[4][0]*s,.02,pts[4][2]+.08)
  Q[l+'Ear']=(.075*s,.86,.43);PA[l+'Ear']='Head';TIP[l+'Ear']=(.14*s,.96,.41)
order=[j['n'] for j in o['joints']]+['Jaw','LeftEar','RightEar']
bpy.ops.wm.read_factory_settings(use_empty=True);col=bpy.context.scene.collection
B=lambda p:(p[0],-p[2],p[1])   # glTF (Y arriba) -> Blender
# malla soldada, con UV y color por esquina; las patas y la cola se subdividen para que doblen suaves
bm=bmesh.new();cl=bm.verts.layers.int.new('c');vs=[bm.verts.new(B(p)) for p in u]
names={};ci=np.zeros(len(u),int);ci[inv]=comp
for v,c in zip(vs,ci):v[cl]=int(c)
uvl=bm.loops.layers.uv.new('uv');cc=bm.loops.layers.float_color.new('col');seen=set()
for t in idx:
  f=[vs[inv[i]] for i in t]
  if len(set(f))<3 or frozenset(f) in seen:continue
  seen.add(frozenset(f));fa=bm.faces.new(f);fa.smooth=True
  for l,i in zip(fa.loops,t):l[uvl].uv=UV[i];l[cc]=(*C[i],1)
kind={}
for c in np.unique(ci):
  m=u[ci==c];a,b=m.min(0),m.max(0);n=len(m)
  kind[int(c)]={145:'oreja',100:'zarpa',74:'pata',86:'pata',32:'diente',114:'cola',362:'mandibula',128:'boca',802:'cara',1514:'cuerpo'}[n]
bm.verts.ensure_lookup_table()
# la tapa de la grupa venia con las caras hacia dentro: parecia un agujero junto a la cola
bm.normal_update();n0={f:f.normal.copy() for f in bm.faces}
for q in np.unique(ci):
  if kind[int(q)]!='oreja':bmesh.ops.recalc_face_normals(bm,faces=[f for f in bm.faces if f.verts[0][cl]==q])
bm.normal_update();from collections import Counter
print('caras vueltas',Counter(kind[f.verts[0][cl]] for f in bm.faces if f.normal.dot(n0[f])<0))
# manchas claras sueltas de la textura (grupa y union de las patas): se oscurecen por vertice hasta el tono de alrededor
from PIL import Image
im=np.asarray(Image.open('tex.png').convert('L').convert('F'));H_,W_=im.shape
def lum(f):
  U=np.array([l[uvl].uv for l in f.loops]);b=np.random.default_rng(1).dirichlet([1,1,1],24)@U
  return im[np.clip((b[:,1]%1*H_).astype(int),0,H_-1),np.clip((b[:,0]%1*W_).astype(int),0,W_-1)].mean()
FA=[f for f in bm.faces if kind[f.verts[0][cl]] in('cuerpo','pata')];ce=np.array([f.calc_center_median() for f in FA]);lu=np.array([lum(f) for f in FA]);nt=0
for f,c,l in zip(FA,ce,lu):
  zona=(c[1]>.40 and c[2]>.60) or (kind[f.verts[0][cl]]=='pata' and c[2]>.33)
  if not zona:continue
  d=np.linalg.norm(ce-c,axis=1);md_=np.median(lu[d<.13])
  if l>md_*1.25:
    k=float((md_*1.05/l)**2.2);nt+=1
    for q in f.loops:q[cc]=(k,k,k,1)
print('manchas',nt)
ed=[e for e in bm.edges if kind[e.verts[0][cl]] in('pata','cola')]
bmesh.ops.subdivide_edges(bm,edges=ed,cuts=1,use_grid_fill=True,smooth=.6)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
me=bpy.data.meshes.new('Cuerpo');bm.to_mesh(me);ob=bpy.data.objects.new('Cuerpo',me);col.objects.link(ob)
cv=np.array([v[cl] for v in bm.verts]);K=np.array([kind[c] for c in cv]);P=np.array([(v.co.x,v.co.z,-v.co.y) for v in bm.verts]);print(len(P),len(me.polygons))
# proxy voxel cerrado -> pesos por calor de Blender -> transferencia
keep=[i for i,k in enumerate(K) if k in('cuerpo','pata','zarpa','cara')]
pm=me.copy();px=bpy.data.objects.new('proxy',pm);col.objects.link(px)
b2=bmesh.new();b2.from_mesh(pm);b2.verts.ensure_lookup_table();S=set(keep);bmesh.ops.delete(b2,geom=[v for v in b2.verts if v.index not in S],context='VERTS');bmesh.ops.holes_fill(b2,edges=[e for e in b2.edges if e.is_boundary]);b2.to_mesh(pm)
md=px.modifiers.new('r','REMESH');md.mode='VOXEL';md.voxel_size=.011
ad=bpy.data.armatures.new('A');ao=bpy.data.objects.new('A',ad);col.objects.link(ao)
def sel(*q):
  bpy.ops.object.select_all(action='DESELECT')
  for x in q:x.select_set(True)
  bpy.context.view_layer.objects.active=q[-1]
sel(px);bpy.ops.object.modifier_apply(modifier='r');print('proxy',len(pm.vertices))
sel(ao);bpy.ops.object.mode_set(mode='EDIT')
ch={}
for n in order:ch.setdefault(PA[n],[]).append(n)
main={'Hips':'Spine1','Chest':'Neck','Neck':'Head'}
for n in order:
  e=ad.edit_bones.new(n);e.head=B(Q[n]);kids=ch.get(n,[]);e.tail=B(TIP[n] if n in TIP else Q[main.get(n) or kids[0]])
  if PA[n]:e.parent=ad.edit_bones[PA[n]]
  e.use_deform=not(n in('Jaw','LeftEar','RightEar','LeftHindShoulder','RightHindShoulder') or 'Tail' in n)
bpy.ops.object.mode_set(mode='OBJECT')
sel(px,ao);bpy.ops.object.parent_set(type='ARMATURE_AUTO')
def W(ob_):
  g={x.index:x.name for x in ob_.vertex_groups};w=np.zeros((len(ob_.data.vertices),len(order)))
  for v in ob_.data.vertices:
    for q in v.groups:w[v.index,order.index(g[q.group])]=q.weight
  return w
pw=W(px);print('sin peso',(pw.sum(1)<.01).sum())
pp=np.array([(v.co.x,v.co.z,-v.co.y) for v in px.data.vertices]);pt=[tuple(p.vertices) for p in px.data.polygons]
side=np.array([1 if n.startswith('Left') else -1 if n.startswith('Right') else 0 for n in order])
# suavizado del proxy por vecinos
ev=np.array([e.vertices[:] for e in px.data.edges]);
def smooth(w,ev,n):
  for _ in range(n):
    a=np.zeros_like(w);d=np.zeros(len(w));np.add.at(a,ev[:,0],w[ev[:,1]]);np.add.at(a,ev[:,1],w[ev[:,0]]);np.add.at(d,ev.ravel(),1);w=.5*w+.5*a/np.maximum(d,1)[:,None]
  return w
s=np.clip(pp[:,0:1]*side[None]/.02+.5,0,1);s[:,side==0]=1;pw=pw*s;pw/=pw.sum(1,keepdims=True)+1e-9
pw=smooth(pw,ev,14)
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
tri=[t for q in pt for t in ([q] if len(q)==3 else [(q[0],q[1],q[2]),(q[0],q[2],q[3])])]
bv=BVHTree.FromPolygons([Vector(p) for p in pp],tri);w=np.zeros((len(P),len(order)))
for i,p in enumerate(P):
  h,_,f,_=bv.find_nearest(Vector(p));t=tri[f];A=np.array([[*pp[k],1] for k in t]).T
  b=np.clip(np.linalg.lstsq(A,np.array([*h,1]),rcond=None)[0],0,None);w[i]=(b/b.sum())@pw[list(t)]
ix=order.index;ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def setw(m,d):
  w[m]=0
  for n,x in d.items():w[m,ix(n)]=x[m] if hasattr(x,'__len__') else x
for k in('cara',):setw(K==k,{'Head':1})
m=K=='mandibula';j=ss(.527,.56,P[:,2]);setw(m,{'Jaw':j,'Head':1-j})
m=K=='boca';j=ss(.70,.672,P[:,1])if False else 1-ss(.672,.70,P[:,1]);setw(m,{'Jaw':j,'Head':1-j})
low={c for c in np.unique(cv) if kind[c]=='diente' and P[cv==c][:,1].max()<.69};lw=np.isin(cv,list(low))
setw((K=='diente')&lw,{'Jaw':1});setw((K=='diente')&~lw,{'Head':1})
for n,sg in(('LeftEar',1),('RightEar',-1)):
  j=ss(.03,.075,np.linalg.norm(P-np.array(Q[n])*[1,1,1],axis=1));setw((K=='oreja')&(P[:,0]*sg>0),{n:j,'Head':1-j})
# cuerpo bajo el craneo: pasa a la cabeza de forma gradual
m=K=='cuerpo';h=ss(.36,.49,P[:,2]+(P[:,1]-.75)*.25);w[m]=w[m]*(1-h[m,None]);w[m,ix('Head')]+=h[m]
# la mandibula no arrastra la garganta: el cuello bajo el menton cede un poco
c=(K=='cuerpo')&(P[:,2]>.5)&(P[:,1]<.70);w[c,ix('Jaw')]+=.35*w[c,ix('Head')];w[c,ix('Head')]*=.65
m=K=='cola';ts=np.array([Q['Tail%d'%i][1] for i in(1,2,3,4)]);
t1=1-ss(.62,.69,P[:,1]);t2=1-ss(.53,.61,P[:,1]);t3=1-ss(.42,.50,P[:,1]);t4=1-ss(.31,.39,P[:,1])
setw(m,{'Hips':1-t1,'Tail1':t1*(1-t2),'Tail2':t1*t2*(1-t3),'Tail3':t1*t2*t3*(1-t4),'Tail4':t1*t2*t3*t4})
for i,n in enumerate(('LeftFront','RightFront','LeftHind','RightHind')):
  sx=1 if n[0]=='L' else -1;m=(K=='zarpa')&(P[:,0]*sx>0)&((P[:,2]>0)==('Front' in n));a=ss(Q[n+'Toe'][2]-.03,Q[n+'Toe'][2]+.02,P[:,2]);setw(m,{n+'Toe':a,n+'Foot':1-a})
w[w<.02]=0
top=np.sort(w,1)[:,-4][:,None];w[w<top]=0;w/=w.sum(1,keepdims=True)
# esquinas -> vertices glTF
me.calc_loop_triangles();uvd=me.uv_layers[0].data;cd=me.color_attributes[0].data;cn=me.corner_normals
key={};V=[];I=[]
for t in me.loop_triangles:
  for li in t.loops:
    v=me.loops[li].vertex_index;a=uvd[li].uv;n=cn[li].vector;c=cd[li].color
    k=(v,round(a[0],5),round(a[1],5),tuple(round(x,2) for x in n))
    if k not in key:key[k]=len(V);V.append((v,a[0],a[1],n.x,n.z,-n.y,c[0],c[1],c[2]))
    I.append(key[k])
V=np.array(V);vi=V[:,0].astype(int)
js=np.argsort(-w,1)[:,:4];ws=np.take_along_axis(w,js,1)
np.savez('rig.npz',P=P[vi],uv=V[:,1:3],N=V[:,3:6],C=V[:,6:9],J=js[vi],W=ws[vi],I=np.array(I),K=K[vi],order=order,par=[order.index(PA[n]) if PA[n] else -1 for n in order],Q=np.array([Q[n] for n in order]))
print('verts',len(V),'tris',len(I)//3)
bpy.data.objects.remove(px);bpy.ops.wm.save_as_mainfile(filepath=''+__import__('os').getcwd()+'/rig.blend')
