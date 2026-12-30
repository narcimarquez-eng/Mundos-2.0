"""Modela en Blender lo que no estaba en los repositorios y exporta .glb con oclusión horneada en los vértices.
Coordenadas de Godot (x derecha, y arriba, z hacia la cámara), 1 unidad = 1 m, pivote en el suelo."""
import bpy, bmesh, os, sys, json, math
import numpy as np
from mathutils import Vector, noise as mn
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relieve import *
PROY = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); REPO = os.path.dirname(os.path.dirname(PROY))
OUT = SAL
SOLO = set(sys.argv[1:])
rng = np.random.default_rng(7)

def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.device = 'CPU'
    s.world = bpy.data.worlds.new('w'); s.world.light_settings.distance = 3.0
def mat(n):
    m = bpy.data.materials.get(n)
    if not m:
        m = bpy.data.materials.new(n)
    return m
def malla(nombre, v, f, uv=None, col=None, nor=None, m='mat', suave=True):
    v = np.asarray(v, float); me = bpy.data.meshes.new(nombre)
    me.from_pydata(np.c_[v[:, 0], -v[:, 2], v[:, 1]].tolist(), [], [list(map(int, q)) for q in f]); me.update()
    li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    if uv is not None:
        u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.asarray(uv, float)[li].ravel())
    if col is not None:
        c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.asarray(col, float).ravel())
    me.polygons.foreach_set('use_smooth', [suave] * len(me.polygons))
    if nor is not None:
        n = np.asarray(nor, float); me.normals_split_custom_set_from_vertices(np.c_[n[:, 0], -n[:, 2], n[:, 1]].tolist())
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o); me.materials.append(mat(m)); return o
def activa(*os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
def modif(o, tipo, **k):
    m = o.modifiers.new(tipo, tipo)
    for a, b in k.items(): setattr(m, a, b)
    activa(o); bpy.ops.object.modifier_apply(modifier=m.name)
def une(*os_):
    activa(*os_); bpy.ops.object.join(); return bpy.context.view_layer.objects.active
def prim(op, m, suave=True, **k):
    getattr(bpy.ops.mesh, 'primitive_' + op + '_add')(**k); o = bpy.context.object; o.data.materials.append(mat(m))
    o.data.polygons.foreach_set('use_smooth', [suave] * len(o.data.polygons)); return o
def P(x, y, z): return (x, -z, y)
def oclusion(objs, dist=1.0, suelo=False, solas=False):   # solas: cada pieza por su cuenta, aunque estén en el mismo sitio
    """AO de Cycles a color de vértice."""
    bpy.context.scene.world.light_settings.distance = dist; pl = None
    for o in objs:
        me = o.data
        for c in list(me.color_attributes): me.color_attributes.remove(c)
        c = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = c; me.color_attributes.render_color_index = 0
    if suelo: pl = prim('plane', 'tmp', size=30)
    for o in objs:
        if solas:
            for q in objs: q.hide_render = q is not o
        activa(o); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    for o in objs: o.hide_render = False
    if pl: bpy.data.objects.remove(pl)
def exporta(n, objs):
    activa(*objs)
    bpy.ops.export_scene.gltf(filepath=OUT + n + '.glb', use_selection=True, export_format='GLB', export_apply=True, export_yup=True,
        export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_normals=True, export_animations=False)
    print('>>', n, sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in objs))
def toca(n): return not SOLO or n in SOLO
def rejilla(nx, ny):  # caras cuya normal sale según orden (i derecha, j)
    i, j = np.meshgrid(np.arange(nx-1), np.arange(ny-1)); a = (j*nx + i).ravel()
    return np.c_[a, a+1, a+nx+1, a+nx]
def ruido3(p, e, oct=3, sem=0):
    return np.array([mn.fractal(Vector((q[0]*e+sem*7.3, q[1]*e+sem*3.1, q[2]*e)), 1.0, 2.0, oct) for q in p])
def celdas(p, esc, sem=0):  # distancia a la celda, su borde y un número al azar por celda
    d, idn, brd = [], [], []
    for q in p:
        w = Vector((q[0]*esc[0]+sem*9.1, q[1]*esc[1]+sem*5.7, q[2]*esc[2])); dd, pp = mn.voronoi(w)
        d.append(dd[0]); brd.append(dd[1]-dd[0]); idn.append(mn.cell(pp[0]*7.77))
    return np.array(d), np.array(brd), np.array(idn)

# ------------------------------------------------------------------ terreno y acantilado
if toca('terreno'):
    limpia()
    paso = .28; xs = np.arange(X0, X1 + .01, paso); zs = np.arange(Z0, Z1 + .01, paso)
    X, Z = np.meshgrid(xs, zs); Y = altura(X, Z)
    v = np.c_[X.ravel(), Y.ravel(), Z.ravel()]; nx, nz = len(xs), len(zs)
    ter = malla('terreno', v, rejilla(nx, nz)[:, ::-1], m='terreno')
    # acantilado
    us = np.arange(X0-16, X1+22, .42); vs = np.linspace(-.12, 1.35, 84)
    U, V = np.meshgrid(us, vs); H = alto_pared(U); yb = -.8
    Yc = yb + np.clip(V, None, 1) * H
    zp = plano_pared(U)
    p0 = np.c_[U.ravel(), Yc.ravel(), zp.ravel()]
    _, b1, i1 = celdas(p0, (.17, .085, .1)); _, b2, i2 = celdas(p0, (.42, .23, .3), 3)
    n1 = ruido3(p0, .055, 3)
    sal = (i1*2.9 + i2*1.15 + n1*1.6).reshape(U.shape)
    grieta = (np.exp(-b1*14)*1.0 + np.exp(-b2*12)*.42).reshape(U.shape)
    rep = V*H/4.6 + .35*np.sin(U*.16); escalon = np.floor(rep) + ss(.55, .95, rep % 1)
    caida = np.exp(-((U - FX)/3.0)**2)
    zc = zp + (sal - grieta)*(1 - .75*caida) - escalon*1.05*(1-caida*.6) + 2.2
    atras = np.clip(V - 1, 0, None)
    Yc = Yc + (np.sin(U*.8)*.25 + np.sin(U*.31)*.6)*np.clip(V*2-1, 0, 1)*(1-caida) + atras*3
    zc = zc - atras*42
    cau = ss(1.9, 1.0, np.abs(U-FX)) * ss(.93, 1.0, V); Yc -= cau*1.0
    ac = malla('acantilado', np.c_[U.ravel(), Yc.ravel(), zc.ravel()], rejilla(len(us), len(vs)), m='roca')
    modif(ac, 'SMOOTH', factor=.35, iterations=1)
    oclusion([ter, ac], 5.0); exporta('terreno', [ter, ac])
    # borde del labio de la cascada, para colocarla en Godot
    q = np.array([[w.co.x, w.co.z, -w.co.y] for w in ac.data.vertices]).reshape(len(vs), len(us), 3)
    iu = int(np.argmin(abs(us-FX))); perfil = q[:, iu]; lb = q[int(np.argmin(abs(vs-.985)))]; json.dump(lb[::3].round(2).tolist(), open(SAL+'cornisa.json', 'w'))
    json.dump(perfil.tolist(), open(SAL+'perfil.json', 'w'))

if toca('cascada'):
    limpia(); q = np.array(json.load(open(SAL+'perfil.json'))); q = q[np.argsort(q[:, 1])]
    i = np.argmax(np.where(q[:, 1] > 9, q[:, 2], -99)); lab = q[(q[:, 1] > 9)]; ylab = np.interp(-41.5, *zip(*sorted((a[2], a[1]) for a in lab if a[2] > -46))) if len(lab) else 12
    frente = q[q[:, 1] < ylab-.3]; ys = np.linspace(ylab-.2, NIVEL-.25, 44); zf = np.interp(ys, frente[:, 1], frente[:, 2])
    zf = np.maximum.accumulate(zf+.35); zf = np.convolve(np.r_[[zf[0]]*4, zf, [zf[-1]]*4], np.ones(9)/9, 'valid')
    ent = [(ylab+.28, zf[0]-4.5), (ylab+.24, zf[0]-2.5), (ylab+.18, zf[0]-1.2), (ylab+.02, zf[0]-.35)]
    C = np.array(ent+[(a, b+.1) for a, b in zip(ys, zf)]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
    def lamina(n, x, w0, w1, dz, com):
        nu = 17; V, UV = [], []
        for (y, z), d in zip(C, s):
            t = d/s[-1]
            for i in range(nu):
                u = i/(nu-1); V.append((x+(u-.5)*(w0+(w1-w0)*t), y, z+dz*ss(.12, .3, t)+com*(1-(2*u-1)**2)*ss(.1, .3, t))); UV.append((u, d))
        return malla(n, V, rejilla(nu, len(C))[:, ::-1], uv=UV, m='cascada')
    ob = [lamina('caida', FX, 2.3, 4.0, .25, .5), lamina('velo_i', FX-1.7, .5, 1.1, .05, .1), lamina('velo_d', FX+1.9, .6, 1.2, .05, .1)]
    print('LABIO', ylab, 'PIE', C[-1]); json.dump({'pie': [FX, NIVEL, float(C[-1][1])], 'labio': [FX, float(ylab), float(C[3][1])]}, open(SAL+'cascada.json', 'w')); exporta('cascada', ob)

if toca('montes'):
    limpia(); objs = []
    for k, (z, h, s) in enumerate([(-105, 17, 1), (-150, 30, 5)]):
        us = np.linspace(-150, 150, 220); vs = np.linspace(0, 1, 26); U, V = np.meshgrid(us, vs)
        cre = np.array([abs(mn.fractal(Vector((u*.018+s, s*3.3, 0)), 1., 2., 5)) for u in us]); H = h*(.45 + 1.0*cre)
        p = np.c_[U.ravel(), (V*H).ravel(), np.zeros(U.size)]
        r = ruido3(p, .045, 4, s).reshape(U.shape); zz = z - V*24 + r*9*(1-V*.7)
        objs.append(malla('monte%d' % k, np.c_[U.ravel(), (V*H - 3).ravel(), zz.ravel()], rejilla(220, 26), m='monte'))
    exporta('montes', objs)

# ------------------------------------------------------------------ isla flotante
if toca('isla'):
    limpia()
    def isla(n, sx, sz, hondo, sem):
        o = prim('ico_sphere', 'roca', subdivisions=6, radius=1); me = o.data
        q = np.array([w.co[:] for w in me.vertices]); q = np.c_[q[:, 0], q[:, 2], -q[:, 1]]
        ang = np.arctan2(q[:, 2], q[:, 0]); y = q[:, 1]; rad = np.hypot(q[:, 0], q[:, 2])
        bor = 1 + .10*np.sin(ang*3+sem) + .06*np.sin(ang*5+sem*2)
        aba = np.clip(-y, 0, 1); arr = y > 0
        esc = np.where(arr, 1, (1-aba)**.62*.80 + .20*(1-aba**2)); dirx, dirz = q[:, 0]/(rad+1e-6), q[:, 2]/(rad+1e-6)
        rr = np.where(arr, np.minimum(rad*1.02, 1), esc) * np.where(arr, 1, np.minimum(1, rad*40)) * bor
        px, pz = dirx*rr*sx, dirz*rr*sz; py = np.where(arr, .10*(1-rad**2)*1.0, -aba**.85*hondo)
        p = np.c_[px, py, pz]; _, b, i = celdas(p, (1.0, .8, 1.0), sem); _, bb, ii = celdas(p, (2.4, 1.9, 2.4), sem+2)
        k = np.where(arr, 0, np.clip(aba*7, 0, 1)); dsp = ((i-.5)*.42 + (ii-.5)*.16 - np.exp(-b*13)*.20 - np.exp(-bb*13)*.07)*k
        p[:, 0] += dirx*dsp*np.minimum(1, rad*3); p[:, 2] += dirz*dsp*np.minimum(1, rad*3); p[:, 1] += (i-.5)*.45*k*aba
        for w, c in zip(me.vertices, p): w.co = P(*c)
        # labio de césped que cuelga
        A = np.linspace(0, 2*np.pi, 145)[:-1]; per = []
        fleco = .10 + .13*np.abs(np.sin(A*9+sem)) * (.6+.4*np.sin(A*4.3+1)) + .05*np.abs(np.sin(A*23))
        bA = 1 + .10*np.sin(A*3+sem) + .06*np.sin(A*5+sem*2)
        for r_, y_ in ((.0, .13), (.5, .12), (.85, .08), (.98, .035), (1.045, -.03), (1.06, None), (1.0, None)):
            yy = np.full(144, y_) if y_ is not None else (-fleco if r_ == 1.06 else -fleco+.05)
            per.append(np.c_[np.cos(A)*bA*r_*sx, yy, np.sin(A)*bA*r_*sz])
        L = np.vstack(per); F = [(j*144+i, j*144+(i+1) % 144, (j+1)*144+(i+1) % 144, (j+1)*144+i) for j in range(6) for i in range(144)]
        lab = malla('lab', L, F, m='cesped'); me.update(); modif(o, 'DECIMATE', ratio=.14)
        oclusion([o, lab], 1.2); r = une(o, lab); r.name = n; return r
    exporta('isla', [isla('isla', 1.75, 1.15, 1.75, 1.0)]); 
    limpia(); exporta('isla_lejos', [isla('isla_lejos', 1.5, 1.3, 2.3, 4.0)])

# ------------------------------------------------------------------ bloques, bandera, setas, piezas
def estrella(r, g, y0=0., k=.52, m='estrella'):
    bm = bmesh.new(); pts = [(math.sin(i*math.pi/5)*r*(1 if i % 2 == 0 else k), math.cos(i*math.pi/5)*r*(1 if i % 2 == 0 else k)) for i in range(10)]
    c = bm.verts.new(P(0, y0, g)); b0 = [bm.verts.new(P(x, y+y0, g*.42)) for x, y in pts]; b1 = [bm.verts.new(P(x, y+y0, 0)) for x, y in pts]
    for i in range(10):
        j = (i+1) % 10; bm.faces.new((c, b0[j], b0[i])); bm.faces.new((b0[i], b0[j], b1[j], b1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('e'); bm.to_mesh(me); o = bpy.data.objects.new('e', me)
    bpy.context.collection.objects.link(o); me.materials.append(mat(m)); modif(o, 'BEVEL', width=.012, segments=2, limit_method='ANGLE'); 
    me = o.data; me.polygons.foreach_set('use_smooth', [False]*len(me.polygons)); return o
def caja(sx, sy, sz, x, y, z, m, bis=.03, seg=2):
    o = prim('cube', m, size=1, location=P(x, y, z), scale=(sx, sz, sy)); bpy.ops.object.transform_apply(location=True, scale=True, rotation=False)
    modif(o, 'BEVEL', width=bis, segments=seg); modif(o, 'WEIGHTED_NORMAL'); return o
def uvcaja(o, e=1.):
    me = o.data; u = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n = p.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for l in p.loop_indices:
            c = me.vertices[me.loops[l].vertex_index].co; u.data[l].uv = {0: (c.y*e, c.z*e), 1: (c.x*e, c.z*e), 2: (c.x*e, c.y*e)}[a]
if toca('bloque'):
    limpia()
    def ladrillos(n, r):
        ps = [caja(.93, .93, .93, 0, .5, 0, 'mortero', .02)]; hil = 4; h = 1/hil; j = .022
        for k in range(hil):
            y = (k+.5)*h
            for cara in range(4):   # hilada de ladrillos alrededor, a matajunta
                largos = [(-.25, .5), (.25, .5)] if (k+cara) % 2 == 0 else [(-.375, .25), (0, .5), (.375, .25)]
                for c, l in largos:
                    gr = .10 + r.uniform(-.008, .012); ps_ = caja(l-j, h-j, gr, c, y, .5-gr/2+.012, 'ladrillo', .018)
                    ps_.rotation_euler[2] = cara*math.pi/2; activa(ps_); bpy.ops.object.transform_apply(rotation=True); ps.append(ps_)
        for yy in (.0, 1.):
            for i in range(4):
                for q in range(2): ps.append(caja(.5-j, .06, .25-j, -.25+q*.5, abs(yy-.018), -.375+i*.25, 'ladrillo', .015))
        o = une(*ps); o.name = n; uvcaja(o, .22); return o
    lad = ladrillos('ladrillos', rng); oclusion([lad], .25)
    ps = [caja(.90, .90, .90, 0, .5, 0, 'ambar', .03)]
    for a in (-1, 1):
        for b in (-1, 1):
            for w in (((1.02, .13, .13), (0, .5+a*.445, b*.445)), ((.13, 1.02, .13), (a*.445, .5, b*.445)), ((.13, .13, 1.02), (a*.445, .5+b*.445, 0))): ps.append(caja(*w[0], *w[1], 'oro', .028, 3))
            for c in (-1, 1): 
                s = prim('uv_sphere', 'oro', segments=14, ring_count=8, radius=.075, location=P(a*.445, .5+b*.445, c*.445)); ps.append(s)
    for i in range(4):
        e = estrella(.30, .085); e.location = P(0, .5, .45); activa(e); bpy.ops.object.transform_apply(location=True); e.rotation_euler[2] = i*math.pi/2; bpy.ops.object.transform_apply(rotation=True); ps.append(e)
    est = une(*ps); est.name = 'estrella'; uvcaja(est, .5); oclusion([est], .22); exporta('bloque', [lad, est])

def torno(n, perfil, m, seg=28):  # perfil: lista (r, y)
    k = len(perfil); A = np.linspace(0, 2*np.pi, seg+1)[:-1]
    v = np.vstack([np.c_[np.cos(A)*r, np.full(seg, y), np.sin(A)*r] for r, y in perfil]); uv = np.vstack([np.c_[A/6.283*2, np.full(seg, y)] for r, y in perfil])
    f = [(j*seg+i, (j+1)*seg+i, (j+1)*seg+(i+1) % seg, j*seg+(i+1) % seg) for j in range(k-1) for i in range(seg)]
    return malla(n, v, f, uv=uv, m=m)
if toca('bandera'):
    limpia()
    ps = [torno('poste', [(.055, .3), (.052, 1.2), (.046, 2.4), (.042, 3.36)], 'madera', 16)]
    for y in (.52, 1.42, 3.27): ps.append(torno('aro', [(.05, y-.04), (.072, y-.03), (.072, y+.03), (.05, y+.04)], 'oro', 20))
    ps += [torno('remate', [(.03, 3.34), (.075, 3.37), (.04, 3.41), (.105, 3.46), (.135, 3.55), (.105, 3.645), (.03, 3.69), (.0, 3.70)], 'oro', 24)]
    for k, (r, y, h) in enumerate(((.44, 0, .17), (.31, .16, .16))):   # base de sillares
        nn = 9 if k == 0 else 7
        for i in range(nn):
            o = caja(2*math.pi*r/nn*.93, h, r*.62, 0, y+h/2-.02, r*.68, 'piedra', .03, 2); o.rotation_euler[2] = i*2*math.pi/nn + k*.4
            activa(o); bpy.ops.object.transform_apply(rotation=True); ps.append(o)
    ps.append(torno('tapa', [(.33, .28), (.2, .325), (.0, .335)], 'piedra', 20))
    b = une(*ps); b.name = 'poste'; oclusion([b], .5, True)
    nx, ny = 44, 26; u, w = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny))
    tela = malla('tela', np.c_[(u*1.62+.05).ravel(), (2.16+w*1.07).ravel(), np.zeros(u.size)], rejilla(nx, ny), uv=np.c_[u.ravel(), w.ravel()], m='tela')
    exporta('bandera', [b, tela])

if toca('seta'):
    limpia()
    pie = torno('pie', [(.0, -.05), (.17, -.05), (.165, .04), (.125, .14), (.11, .28), (.125, .37), (.15, .42)], 'pie', 22)
    falda = torno('falda', [(.12, .30), (.20, .265), (.215, .275), (.13, .33)], 'pie', 28)
    lam = torno('laminas', [(.12, .40), (.26, .385), (.40, .395)], 'laminas', 40)
    for i, w in enumerate(lam.data.vertices): w.co.z += .012*(i % 2)
    pc = [(.40, .395), (.435, .40), (.45, .43), (.44, .49), (.39, .575), (.30, .655), (.18, .71), (.07, .735), (.0, .74)]
    som = torno('sombrero', pc, 'sombrero', 36); ps = [pie, falda, lam, som]
    for a, r_, t in [(0, .0, .095), (.5, .27, .08), (1.6, .25, .062), (2.6, .29, .085), (3.7, .24, .066), (4.6, .29, .08), (5.6, .26, .058), (.05, .405, .055), (1.1, .41, .06), (2.1, .41, .05), (3.1, .405, .06), (4.15, .41, .052), (5.1, .408, .06)]:
        y = np.interp(r_, [p[0] for p in pc[::-1][:-2]], [p[1] for p in pc[::-1][:-2]]); e = 1e-2
        dy = (np.interp(r_+e, [p[0] for p in pc[::-1][:-2]], [p[1] for p in pc[::-1][:-2]])-y)/e
        o = prim('uv_sphere', 'motas', segments=16, ring_count=8, radius=1); n = Vector(P(-dy*math.cos(a), 1, -dy*math.sin(a))).normalized()
        o.scale = (t, t, t*.34); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y'); o.location = P(math.cos(a)*r_, y, math.sin(a)*r_)
        activa(o); bpy.ops.object.transform_apply(); ps.append(o)
    s = une(*ps); s.name = 'seta'; oclusion([s], .4, True); exporta('seta', [s])

if toca('piezas'):
    limpia()
    # anillo con doble bisel
    n, k = 56, 10; A = np.linspace(0, 2*np.pi, n+1)[:-1]; B = np.linspace(0, 2*np.pi, k+1)[:-1]+.31
    v = np.array([[math.cos(a)*(.27+.062*math.cos(b)), .33+math.sin(a)*(.27+.062*math.cos(b)), .075*math.sin(b)] for a in A for b in B])
    an = malla('anillo', v, [(i*k+j, i*k+(j+1) % k, ((i+1) % n)*k+(j+1) % k, ((i+1) % n)*k+j) for i in range(n) for j in range(k)], m='oro')
    modif(an, 'BEVEL', width=.006, segments=1); 
    def tallada(nom, perfil, seg, m):   # facetas planas
        o = torno(nom, perfil, m, seg); o.data.polygons.foreach_set('use_smooth', [False]*len(o.data.polygons)); return o
    g = tallada('gema', [(.0, 0), (.17, .16), (.34, .40), (.36, .45), (.27, .57), (.0, .585)], 8, 'gema')
    for i, w in enumerate(g.data.vertices):
        if 8 <= i < 16 or 32 <= i < 40: a = math.pi/8; x, y = w.co.x, w.co.y; w.co.x, w.co.y = x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a)
    c = tallada('pieza', [(.0, 0), (.13, .17), (.155, .30), (.115, .47), (.0, .64)], 6, 'azul')
    for i, w in enumerate(c.data.vertices):
        if 12 <= i < 18: a = math.pi/6; x, y = w.co.x, w.co.y; w.co.x, w.co.y = x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a)
    exporta('piezas', [an, g, c])
if toca('premio'):   # la estrella suelta, por las dos caras
    limpia(); a = estrella(.36, .15); b = estrella(.36, .15); b.rotation_euler[2] = math.pi; activa(b); bpy.ops.object.transform_apply(rotation=True)
    o = une(a, b); o.name = 'premio'; oclusion([o], .2); exporta('premio', [o])

# ------------------------------------------------------------------ hierba y flores
if toca('hierba'):
    limpia()
    def mata(n, briznas, alto, ancho, radio, seg, sem):
        r = np.random.default_rng(sem); V, F, UV, N = [], [], [], []
        for _ in range(briznas):
            a, d = r.uniform(0, 6.28), radio*math.sqrt(r.uniform()); x, z = math.cos(a)*d, math.sin(a)*d; gi = r.uniform(0, 6.28)
            h = alto*r.uniform(.55, 1.05); w = ancho*r.uniform(.7, 1.2); cur = r.uniform(.15, .75)*h; dx, dz = math.cos(gi), math.sin(gi); b0 = len(V); tono_ = r.uniform()
            for s in range(seg+1):
                t = s/seg; an_ = w*(1-t**1.7)*.5; cx, cz = x+dx*cur*t*t, z+dz*cur*t*t; y = h*(t-.18*t*t*cur/h)
                nn = np.array([dx*.35*0+math.cos(a)*.35, 1.0, math.sin(a)*.35]); nn /= np.linalg.norm(nn)
                for lado in ((-1, 1) if s < seg else (0,)):
                    V.append((cx-dz*an_*lado, y-.03, cz+dx*an_*lado)); UV.append((tono_, t)); N.append(nn+np.array([-dz, 0, dx])*lado*.35)
                if s: 
                    p = b0+2*(s-1); F += [(p, p+1, p+3, p+2)] if s < seg else [(p, p+1, p+2)]
        return malla(n, V, F, uv=UV, nor=N, m='hierba')
    ms = [mata('mata_a', 9, .42, .036, .13, 3, 1), mata('mata_b', 7, .60, .034, .10, 3, 2), mata('mata_lejos', 6, .50, .085, .20, 1, 3), mata('mata_media', 7, .44, .046, .15, 2, 4), mata('mata_fina', 7, .44, .056, .15, 1, 5)]
    def flor(n, pet, rp, ap, m, cen=.035, alto=.34, copa=.0):
        V, F, UV = [], [], []
        for s in range(4):
            t = s/3
            for q in range(3): V.append((math.cos(q*2.09)*.008+.05*t*t, alto*t-.03, math.sin(q*2.09)*.008)); UV.append((0, t))
        for s in range(3):
            for q in range(3): F.append((s*3+q, (s+1)*3+q, (s+1)*3+(q+1) % 3, s*3+(q+1) % 3))
        ta = malla('t', V, F, uv=UV, m='tallo'); V, F, UV = [], [], []
        for i in range(pet):
            a = i*6.283/pet; c, s_ = math.cos(a), math.sin(a); b = len(V)
            for rr, ww, yy in ((.02, .35, 0), (.55, 1., .012+copa*.5), (.9, .72, .01+copa), (1., .18, copa*1.05)):
                for l in (-1, 1): V.append((.05+c*rp*rr-s_*ap*ww*l*.5, alto-.03+yy, s_*rp*rr+c*ap*ww*l*.5)); UV.append((rr, 1))
            F += [(b+2*j, b+2*j+1, b+2*j+3, b+2*j+2) for j in range(3)]
        pe = malla('p', V, F, uv=UV, m=m)
        ce = torno('c', [(cen, 0), (cen*.8, cen*.5), (.0, cen*.65)], 'centro', 8)
        for w in ce.data.vertices: w.co.x += .05; w.co.z += alto-.025
        o = une(ta, pe, ce); o.name = n; return o
    ms += [flor('margarita', 9, .085, .042, 'petalo_blanco', .03), flor('amapola', 5, .085, .10, 'petalo_rosa', .02, .30, .035), flor('campanilla', 5, .07, .075, 'petalo_lila', .018, .26, .02)]
    exporta('hierba', ms)

# ------------------------------------------------------------------ árboles y arbustos
def rama(pts, r0, r1, seg=9, m='corteza', raiz=False):
    pts = np.array(pts, float); n = len(pts); t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    v, uv = [], []; largo = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; ref = np.array([.0, .1, 1.])
    for i in range(n):
        a = np.cross(t[i], ref); a /= np.linalg.norm(a); b = np.cross(t[i], a); r = r0+(r1-r0)*(i/(n-1))**.8
        for j in range(seg+1):
            an_ = j*2*np.pi/seg; rr = r*(1+(.75*math.exp(-largo[i]*2.6)*(1+.6*math.cos(an_*4+1)) if raiz else 0)+.07*math.sin(an_*3+i))
            v.append(pts[i]+(a*math.cos(an_)+b*math.sin(an_))*rr); uv.append((j/seg*max(1, round(r0*5)), largo[i]*.45))
    return malla('r', v, [(i*(seg+1)+j, i*(seg+1)+j+1, (i+1)*(seg+1)+j+1, (i+1)*(seg+1)+j) for i in range(n-1) for j in range(seg)], uv=uv, m=m)
def curva(a, b, comba, n=8, r=None):
    a, b = np.array(a, float), np.array(b, float); t = np.linspace(0, 1, n)[:, None]; return a+(b-a)*t+np.array(comba)*np.sin(t*np.pi)
def copa(globos, cuantas, tam, m, r, dentro=.72):
    V, F, UV, C, N = [], [], [], [], []; G = np.array(globos, float); cen = (G[:, :3]*G[:, 3:4]**2).sum(0)/(G[:, 3]**2).sum()
    ymin, ymax = (G[:, 1]-G[:, 3]*.8).min(), (G[:, 1]+G[:, 3]*.8).max(); pes = G[:, 3]**2/(G[:, 3]**2).sum()
    k = 0
    while k < cuantas:
        g = G[r.choice(len(G), p=pes)]; d = r.normal(size=3); d /= np.linalg.norm(d); rad = r.uniform(dentro, 1.02)
        p = g[:3]+d*g[3]*rad*np.array([1, .8, 1])
        hon = min(np.linalg.norm((p-q[:3])/np.array([1, .8, 1]))/q[3] for q in G)   # cuánto se hunde en otro globo
        if hon < .55: continue
        n = d*.65+(p-cen)/np.linalg.norm(p-cen)*.5+np.array([0, .25, 0]); n /= np.linalg.norm(n)
        f = d+r.normal(size=3)*.55; f /= np.linalg.norm(f); up = np.array([0, 1, 0])*.6+d*.5+r.normal(size=3)*.5; s = np.cross(up, f); s /= np.linalg.norm(s); up = np.cross(f, s)
        t = tam*r.uniform(.75, 1.25); ao = np.clip((hon-.5)/.5, 0, 1)*.55+.45*np.clip((p[1]-ymin)/(ymax-ymin), 0, 1); b = len(V); al = r.uniform()
        for u, w in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)):
            c = p+s*u*t+up*w*t-f*(.10*t if u*w > 0 else 0); V.append(c); UV.append((u+.5, w+.5)); C.append((ao, al, np.clip(p[1]/ymax, 0, 1), 1)); 
            nn = n+(c-p)/t*.5; N.append(nn/np.linalg.norm(nn))
        F.append((b, b+1, b+2, b+3)); k += 1
    return malla('copa', V, F, uv=UV, col=C, nor=N, m=m)
def arbol(n, alto, inc, globos, cuantas, tam, m, sem, grosor=.26, seg=9):
    r = np.random.default_rng(sem); hor = np.array([inc[0], alto, inc[1]]); ps = [rama(curva((0, -.25, 0), hor, (-inc[0]*.5+.12, 0, .1), 9), grosor, grosor*.55, seg+3, raiz=True)]
    for g in globos:
        t0 = r.uniform(.62, .95); a = curva((0, -.25, 0), hor, (-inc[0]*.5+.12, 0, .1), 21)[int(t0*20)]
        fin = np.array(g[:3])+r.normal(size=3)*.1; ps.append(rama(curva(a, fin, (0, -.12*g[3], 0), 6), grosor*.42, .035, 7))
        for _ in range(3): 
            d = r.normal(size=3); d[1] = abs(d[1])*.5; ps.append(rama(curva(a+(fin-a)*.6, fin+d/np.linalg.norm(d)*g[3]*.75, (0, .1, 0), 4), grosor*.16, .015, 5))
    tr = une(*ps); 
    c = tr.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); yy = np.array([w.co.z for w in tr.data.vertices]); ao = np.clip(1.15-yy/alto*.55, .35, 1); ao[yy < .25] *= .75
    c.data.foreach_set('color', np.c_[ao, ao, np.clip(yy/alto*.4, 0, 1), np.ones(len(yy))].ravel().astype('f'))
    h = copa(globos, cuantas, tam, m, r); o = une(h, tr); o.name = n; return o
if toca('arboles'):
    limpia(); T = []
    T.append(arbol('cerezo', 2.5, (.5, .1), [(.6, 3.9, 0, 1.55), (-1.15, 3.35, .2, 1.25), (2.2, 3.35, .1, 1.2), (.3, 3.2, 1.1, 1.05), (.5, 3.3, -1.2, 1.1), (1.4, 4.7, -.1, 1.05), (-.5, 4.6, -.2, 1.05), (-2.1, 2.75, .1, .75), (3.1, 2.8, .2, .7)], 1500, .72, 'flor', 3, .27))
    T.append(arbol('roble', 3.0, (-.3, .2), [(-.3, 4.9, 0, 1.75), (1.25, 4.2, .2, 1.35), (-1.75, 4.15, .1, 1.35), (0, 4.0, 1.25, 1.2), (-.2, 4.1, -1.3, 1.3), (.4, 6.05, -.1, 1.15), (-1.1, 5.7, 0, 1.0), (2.2, 3.6, 0, .8)], 1500, .95, 'roble', 5, .33))
    T.append(arbol('fresno', 3.6, (.2, 0), [(.2, 4.7, 0, 1.3), (.1, 5.9, .1, 1.15), (-.7, 4.2, .3, 1.0), (1.05, 4.2, -.2, 1.0), (.2, 6.95, 0, .8), (.1, 4.2, .9, .85)], 1000, .95, 'fresno', 8, .21))
    r = np.random.default_rng(12)
    for n, m, t in (('mata_roble', 'roble', .62), ('mata_flor', 'flor', .42)):
        c = copa([(0, .42, 0, .55), (.5, .33, .1, .42), (-.48, .32, .05, .44), (.1, .32, .42, .38), (0, .34, -.4, .4)], 230, t, m, r, .6); c.name = n; T.append(c)
    V, F, UV, C, N = [], [], [], [], []   # cortina de hiedra
    for i in range(3):
        a = -.5+i*.5; b = len(V)
        for u, w in ((-.5, 0), (.5, 0), (.5, -1.3), (-.5, -1.3)): V.append((u+a*.8, w-.15*i, .12*i+.15*abs(u))); UV.append((u+.5, 1+w/1.3)); C.append((.9, i/3, .15, 1)); N.append((0, .5, .85))
        F.append((b+3, b+2, b+1, b))
    T.append(malla('hiedra', V, F, uv=UV, col=C, nor=N, m='hiedra')); exporta('arboles', T)

# ------------------------------------------------------------------ rocas del repositorio, aligeradas
if toca('rocas'):
    limpia(); objs = []
    for f in ('boulder_01', 'namaqualand_boulder_02', 'rock_moss_set_01', 'rock_moss_set_02'):
        bpy.ops.import_scene.gltf(filepath=REPO + '/assets/models/cc0/' + f + '.glb')
        nue = [o for o in bpy.context.selected_objects if o.type == 'MESH']
        nue.sort(key=lambda o: -max(o.dimensions)); quedan = nue[:3]
        for o in list(bpy.context.selected_objects):
            if o not in quedan: bpy.data.objects.remove(o)
        for i, o in enumerate(quedan):
            activa(o); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply()
            t = len(o.data.polygons); 
            if t > 1500: modif(o, 'DECIMATE', ratio=1500/t)
            q = np.array([w.co[:] for w in o.data.vertices]); a, b = q.min(0), q.max(0); s = 1/max((b-a)[:2]); c = (a+b)/2; c[2] = a[2]
            for w, z in zip(o.data.vertices, (q-c)*s): w.co = z
            o.data.materials.clear(); o.data.materials.append(mat('roca')); o.name = 'roca%d' % len(objs); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
            if o.data.has_custom_normals: activa(o); bpy.ops.mesh.customdata_custom_splitnormals_clear()
            objs.append(o)
    for o in objs: o.hide_render = True
    for o in objs: o.hide_render = False; oclusion([o], .5, True); o.hide_render = True
    exporta('rocas', objs)

# ------------------------------------------------------------------ luna
if toca('luna'):
    limpia(); o = prim('uv_sphere', 'luna', segments=768, ring_count=384, radius=1); me = o.data
    q = np.array([w.co[:] for w in me.vertices]); h = np.zeros(len(q)); r = np.random.default_rng(21)
    for _ in range(420):
        c = r.normal(size=3); c /= np.linalg.norm(c); ra = .02+.16*r.power(.35)**3; d = np.linalg.norm(q-c, axis=1)/ra
        h += ra*.16*np.where(d < 1, d**2*1.3-1.0, .3*np.exp(-(d-1)*5))
    mar = np.array([mn.fractal(Vector((*(x*1.25),))+Vector((3, 1, 7)), 1, 2, 4) for x in q]); fino = ruido3(q, 7, 3)
    for w, x, k, g in zip(me.vertices, q, h, fino): w.co = x*(1+k*.55+g*.0035)
    c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); m_ = np.clip(.88-.42*ss(-.05, .4, mar)+fino*.05, 0, 1); c.data.foreach_set('color', np.c_[m_*1.0, m_*.97, m_*.93, np.ones(len(q))].ravel().astype('f'))
    M = mat('luna'); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'; nt.links.new(at.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 1
    s = bpy.context.scene; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.12; co = bpy.data.objects.new('c', cam); co.location = (0, -5, 0); co.rotation_euler = (math.pi/2, 0, 0); s.collection.objects.link(co); s.camera = co
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.4; l.angle = .02; lo = bpy.data.objects.new('s', l); lo.rotation_euler = (math.radians(58), 0, math.radians(38)); s.collection.objects.link(lo)
    s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 768; s.view_settings.view_transform = 'Standard'; s.render.filepath = PROY+'/texturas/luna.png'; s.cycles.samples = 24; bpy.ops.render.render(write_still=True)
# ------------------------------------------------------------------ plataformas con vida
if toca('plataformas'):
    import plataformas; plataformas.haz(globals())
if toca('pistas'):
    import pistas; pistas.haz(globals())
if toca('cuevas') and os.environ.get('NIVEL'):
  from relieve import N
  if N['cuevas']:
    import cueva; cueva.losas(globals())
if 'pueblo' in SOLO:
    import pueblo; pueblo.piezas(globals())
if 'barco' in SOLO:
    import barco; barco.piezas(globals())
if 'tejados' in SOLO:
    from relieve import N
    if N.get('tejados'): import pueblo; globals()['N'] = N; pueblo.casas(globals())
if 'noche' in SOLO:
    import noche; noche.piezas(globals())
if 'viento' in SOLO:
    import viento; viento.piezas(globals())
if 'plantilla' in SOLO:
    import cueva; cueva.piezas(globals())
if toca('final'):
    import final; final.haz(globals())
