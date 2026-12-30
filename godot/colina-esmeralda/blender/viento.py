"""Piezas del nivel del viento: poste y polea de tirolina, y molino (torre, rotor de tela y cesto que se pisa). python blender/modelos.py viento"""
def piezas(g):
    globals().update(g); limpia(); r = np.random.default_rng(9); objs = []
    def palo(a, b, w, m='madera'): return rama([a, tuple((np.array(a)+b)/2), b], w, w*.9, 7, m)
    # poste: el cable sale de y = 0
    ps = [palo((0, -4.2, -.75), (0, .28, -.75), .13), palo((-.55, -4.2, -1.1), (-.03, -.7, -.78), .09), palo((0, 0, -1.0), (0, .02, .22), .075), palo((0, -.85, -.75), (0, -.05, -.1), .05), caja(.34, .12, .34, 0, .32, -.75, 'tierra', .03)]
    for k in range(6): a = k*math.pi/3; ps.append(caja(.34, .26, .28, .32*math.cos(a), -3.02, -.75+.32*math.sin(a), 'piedra', .06, 2))
    for y in (-.12, .02, -.7): ps.append(prim('torus', 'centro', major_radius=.14, minor_radius=.03, major_segments=14, minor_segments=6, location=P(0, y, -.75)))
    o = une(*ps); o.name = 'poste'; objs.append(o)
    # polea: rueda sobre el cable y una barra para las manos
    ps = [prim('cylinder', 'oro', radius=.13, depth=.07, vertices=18, location=P(0, .10, 0), rotation=(math.pi/2, 0, 0)), palo((0, .08, .06), (0, -.24, .06), .025, 'oro'), palo((-.26, -.24, .06), (.26, -.24, .06), .035)]
    o = une(*ps); o.name = 'polea'; objs.append(o)
    # torre: piedra abajo, madera arriba y tejado de tierra; el eje queda en (0, 0) y el pie en y = -1 (se estira)
    A = np.linspace(0, 2*np.pi, 13)[:-1]+.13; V = [(np.cos(a)*R, y, -2.1+np.sin(a)*R) for y, R in ((-1, 1.45), (-.62, 1.24), (-.6, 1.32), (-.55, 1.2), (.12, .92)) for a in A]; F = [(j*12+i, j*12+(i+1) % 12, (j+1)*12+(i+1) % 12, (j+1)*12+i)[::-1] for j in range(4) for i in range(12)]
    uv = [(a*1.2, y*3) for y in (-1, -.62, -.6, -.55, .12) for a in A]; o = malla('torre', V, F, uv=uv, m='piedra', suave=False); objs.append(o)
    ps = [prim('cone', 'sombrero', suave=False, vertices=12, radius1=1.12, radius2=.10, depth=1.5, location=P(0, 1.0, -2.1)), prim('cylinder', 'madera', vertices=10, radius=.17, depth=1.6, location=P(0, 0, -1.4), rotation=(math.pi/2, 0, 0)), prim('uv_sphere', 'motas', segments=12, ring_count=8, radius=.14, location=P(0, 1.8, -2.1))]
    ps += [caja(.34, .42, .12, 0, -.62, -1.04, 'centro', .03), caja(.44, .07, .2, 0, -.86, -1.02, 'madera', .02)]
    o = une(*ps); o.name = 'gorro'; objs.append(o)
    # rotor de radio 1: cuatro brazos con vela
    ps = [prim('cylinder', 'madera', vertices=16, radius=.10, depth=.14, location=P(0, 0, -.62), rotation=(math.pi/2, 0, 0)), prim('uv_sphere', 'centro', segments=12, ring_count=8, radius=.07, location=P(0, 0, -.52))]
    for k in range(4):
        c, s = math.cos(k*math.pi/2), math.sin(k*math.pi/2); R = lambda u, v, z=-.62: (c*u-s*v, s*u+c*v, z)
        ps.append(palo(R(0, 0), R(1.0, 0), .020)); ps.append(palo(R(.24, .24, -.64), R(.94, .24, -.64), .010))
        for u in np.linspace(.24, .94, 6): ps.append(palo(R(u, -.0, -.64), R(u, .24, -.64), .009))
        U, W = np.meshgrid(np.linspace(.24, .94, 9), np.linspace(.0, .24, 4)); B = .035*np.sin((U-.24)/.7*np.pi)*np.sin(W/.24*np.pi)
        v = malla('v', np.c_[(c*U-s*W).ravel(), (s*U+c*W).ravel(), (-.60+B).ravel()], rejilla(9, 4), m='sombrero' if k % 2 else 'pie'); modif(v, 'SOLIDIFY', thickness=.006, offset=0); ps.append(v)
    o = une(*ps); o.name = 'rotor'; objs.append(o)
    # cesto que cuelga de cada aspa: se pisa en y = 0
    ps = [caja(1.56, .10, 1.0, 0, -.05, 0, 'madera', .03), palo((0, .0, -.52), (0, .35, -.62), .05)]
    for x in np.linspace(-.65, .65, 5): ps.append(caja(.20, .05, 1.06, x, .0-.02, 0, 'madera', .02))
    for x, z in ((-.74, .5), (.74, .5), (-.74, -.5), (.74, -.5)): ps.append(rama([(x, 0, z), (x*.6, -.42, z*.6), (0, -.62, 0)], .035, .03, 6, 'madera'))
    ps.append(prim('uv_sphere', 'sombrero', segments=12, ring_count=8, radius=.13, location=P(0, -.64, 0))); o = une(*ps); o.name = 'cesto'; objs.append(o)
    # tira para el rayo (3 m) y para el viento: dos planos cruzados
    Z = [0, .28, -.18, .22, -.25, .12, 0]; V, F = [], []
    for w, d in ((.05, .06), (.14, .0)):
        B = len(V)
        for i, q in enumerate(Z): V += [(q-w, 3-i*.5, d), (q+w, 3-i*.5, d)]
        F += [(B+2*i, B+2*i+2, B+2*i+3, B+2*i+1) for i in range(6)]
    objs.append(malla('rayo', V, F, m='luz_rayo'))
    activa(*objs); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    oclusion(objs, .6); globals()['OUT'] = PROY+'/modelos/'; activa(*objs)
    bpy.ops.export_scene.gltf(filepath=PROY+'/modelos/viento.glb', use_selection=True, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_normals=True, export_animations=False)
