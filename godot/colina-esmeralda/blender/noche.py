"""Piezas del bosque nocturno y del ruedo de Cornelio. python blender/modelos.py noche"""
def piezas(g):
    globals().update(g); limpia(); r = np.random.default_rng(15); objs = []
    def palo(a, b, w, m='corteza', c=(0, 0, 0)): return rama(curva(a, b, c, 7), w, w*.75, 8, m)
    # farol: rama retorcida con un farolillo de cristal
    ps = [rama([(0, -.2, -.35), (.05, .7, -.38), (-.06, 1.4, -.34), (.04, 2.0, -.32), (.28, 2.35, -.28), (.55, 2.3, -.25), (.62, 2.08, -.25)], .11, .045, 9, 'corteza')]
    for k in range(5): a = k*1.26; ps.append(caja(.26, .18, .22, .26*math.cos(a), .02, -.35+.26*math.sin(a), 'piedra', .05, 2))
    ps += [prim('cone', 'madera', suave=False, vertices=6, radius1=.24, radius2=.05, depth=.16, location=P(.62, 2.0, -.25)), prim('cylinder', 'madera', suave=False, vertices=6, radius=.19, depth=.06, location=P(.62, 1.53, -.25))]
    for k in range(6): a = k*math.pi/3+.0; ps.append(palo((.62+.17*math.cos(a), 1.55, -.25+.17*math.sin(a)), (.62+.17*math.cos(a), 1.93, -.25+.17*math.sin(a)), .014, 'madera'))
    o = une(*ps); o.name = 'farol'; objs.append(o)
    objs.append(prim('uv_sphere', 'farol_luz', segments=14, ring_count=10, radius=.135, location=P(.62, 1.74, -.25))); objs[-1].name = 'llama'
    # plataforma de luz: seta plana traslúcida
    ps = [malla('d', *torno_(((0, .02), (.35, .025), (.66, .0), (.86, -.05), (.92, -.12), (.84, -.17), (.55, -.15), (.2, -.22), (.08, -.42), (0, -.5)), 28), m='luz_plat')]
    for k in range(9): a = k*2.4; R = .25+.055*k; ps.append(prim('uv_sphere', 'luz_plat', segments=8, ring_count=5, radius=.05+.015*(k % 3), location=P(R*math.cos(a), .0, R*math.sin(a))))
    o = une(*ps); o.name = 'luz'; objs.append(o)
    # asidero al final de la liana larga: nudo con hojas y flor
    ps = [prim('uv_sphere', 'rabo', segments=12, ring_count=8, radius=.13, location=P(0, 0, 0))]
    for k in range(7):
        a = k*.9; V = [(0, 0, 0), (.16, .03, .06), (.16, .03, -.06), (.34, -.09, 0)]; c, s = math.cos(a), math.sin(a); ps.append(malla('h', [(c*u-s*w, v-.02*k, s*u+c*w) for u, v, w in V], [(0, 1, 2), (1, 3, 2)], m='hoja'))
    for k in range(6): a = k*math.pi/3; ps.append(prim('uv_sphere', 'loto', segments=8, ring_count=5, radius=.07, location=P(.09*math.cos(a), -.13, .09*math.sin(a))))
    o = une(*ps); o.name = 'nudo'; objs.append(o)
    # muro de zarzas del ruedo: troncos trenzados con púas
    ps = []
    for k in range(5):
        t = np.linspace(0, 1, 14); a = k*1.3; pts = np.c_[.32*np.sin(t*7+a), -.5+7.*t, -.9+1.8*k/4+.3*np.cos(t*6+a)]; ps.append(rama(pts, .22, .10, 8, 'corteza'))
        for u in range(1, 13):
            p = pts[u]; b = r.uniform(0, 6.28); d = np.array([math.cos(b), .35, math.sin(b)]); ps.append(rama([p, p+d*.24, p+d*.46], .055, .006, 5, 'pua'))
        ps.append(copa([(float(pts[-1][0]), 6.4, float(pts[-1][2]), .55)], 40, .4, 'roble', r, .5))
    o = une(*ps); o.name = 'zarza'; objs.append(o)
    # onda: cresta de tierra y piedras que avanza
    ps = []
    for k in range(9): h = .72*(1-abs(k-3)/8)*r.uniform(.8, 1.1); ps.append(prim('cone', 'piedra', suave=False, vertices=5, radius1=.20, radius2=.02, depth=h, location=P(-.55+k*.14, h/2-.06, r.uniform(-.5, .5)), rotation=(r.uniform(-.2, .2), .35, r.uniform(0, 3))))
    for k in range(7): ps.append(prim('ico_sphere', 'tierra', suave=False, subdivisions=1, radius=r.uniform(.10, .2), location=P(r.uniform(-.6, .4), .06, r.uniform(-.6, .6))))
    o = une(*ps); o.name = 'onda'; objs.append(o)
    activa(*objs); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); oclusion(objs, .5, solas=True)
    bpy.ops.export_scene.gltf(filepath=PROY+'/modelos/noche.glb', use_selection=False, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_normals=True, export_animations=False)
def torno_(perfil, n):
    V = [(p[0]*math.cos(a), p[1], p[0]*math.sin(a)) for p in perfil for a in np.linspace(0, 2*np.pi, n+1)[:-1]]
    return V, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i)[::1] for j in range(len(perfil)-1) for i in range(n)]
