"""Pueblo de Miko: tendedero, carro de heno, huerto, campanario, muralla con reja, losa, rueda de molino y, por nivel, las casas de tejado andable.
python blender/modelos.py pueblo (piezas) · NIVEL=n11 python blender/modelos.py tejados"""
import numpy as np, math
def saca(ruta, objs, ao=.6, suelo_=.66):
    activa(*objs); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); oclusion(objs, ao, solas=True)
    for o in objs:   # las caras grandes solo tienen vértices en las juntas: se aclara para que no queden negras
        a = o.data.color_attributes['Col'].data; c = np.zeros(len(a)*4, 'f'); a.foreach_get('color_srgb', c); c = c.reshape(-1, 4); c[:, :3] = suelo_+(1-suelo_)*c[:, :3]; a.foreach_set('color_srgb', c.ravel())
    bpy.ops.export_scene.gltf(filepath=ruta, use_selection=False, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_normals=True, export_animations=False)
def palo(a, b, w, m='madera', c=(0, 0, 0), n=5): return rama(curva(a, b, c, n), w, w*.92, 7, m)
def cu(*a, **k): o = caja(*a, **k); uvcaja(o, .5); return o
def ventana(x, y, z, w=.9, h=1.1, flor=True):
    ps = [cu(w, h, .06, x, y, z+.02, 'cCristal', .01, 1)]
    ps += [cu(w+.24, .12, .16, x, y+h/2+.04, z+.05, 'madera'), cu(w+.34, .12, .26, x, y-h/2-.04, z+.09, 'madera'), cu(.05, h, .10, x, y, z+.04, 'madera', .01, 1), cu(w, .05, .10, x, y, z+.04, 'madera', .01, 1)]
    for s in (-1, 1): ps += [cu(.12, h, .16, x+s*w/2, y, z+.05, 'madera'), cu(w*.46, h, .06, x+s*(w*.78+.03), y, z+.05, 'cPosta', .02, 1)]
    if flor:
        r = np.random.default_rng(int(abs(x*31+y*7))); ps.append(cu(w+.1, .18, .2, x, y-h/2+.06, z+.2, 'madera')); ps.append(copa([(x+d, y-h/2+.24, z+.22, .17) for d in np.linspace(-w*.36, w*.36, 4)], 34, .2, 'flor', r, .5))
    return ps
def puertecita(x, y, z):
    ps = [cu(1.0, 1.95, .1, x, y+.97, z+.03, 'cPosta', .02, 1), cu(1.35, .16, .2, x, y+2.05, z+.06, 'madera')]+[cu(.16, 2.1, .2, x+s*.6, y+1.05, z+.06, 'madera') for s in (-1, 1)]+[cu(.03, 1.9, .12, x+d, y+.97, z+.04, 'madera', .005, 1) for d in (-.25, 0, .25)]
    return ps+[prim('uv_sphere', 'oro', segments=8, ring_count=6, radius=.05, location=P(x+.36, y+1.0, z+.12)), cu(1.5, .14, .6, x, y+.05, z+.3, 'cPiedra')]
def piezas(g):
    globals().update(g); limpia(); r = np.random.default_rng(11); O = []
    def fin(n, ps): o = une(*ps); o.name = n; O.append(o)
    # tendedero: la lona tensa se pisa en y = 0 y te lanza
    ps = [palo((s*1.0, -1.35, z), (s*.86, .14, z), .055) for s in (-1, 1) for z in (-.62, .62)]+[palo((s*.86, .02, -.7), (s*.86, .02, .7), .045) for s in (-1, 1)]
    U, W = np.meshgrid(np.linspace(-.84, .84, 15), np.linspace(-.58, .58, 5)); B = -.10*(1-(U/.84)**2); o = malla('l', np.c_[U.ravel(), B.ravel(), W.ravel()], rejilla(15, 5)[:, ::-1], uv=np.c_[U.ravel(), W.ravel()], m='sabana'); modif(o, 'SOLIDIFY', thickness=.03, offset=0); ps.append(o)
    ps += [palo((-1.0, -.35, -.62), (1.0, -.35, -.62), .012, 'pie', (0, -.08, 0))]
    for k, (x, w, h, m) in enumerate(((-.55, .36, .5, 'cPosta'), (-.05, .42, .38, 'pie'), (.45, .34, .55, 'sabana'))):
        U, W = np.meshgrid(np.linspace(-w/2, w/2, 5), np.linspace(0, h, 5)); o = malla('t', np.c_[(x+U).ravel(), (-.42-W).ravel(), (-.62+.04*np.sin(U*14+k)*W/h).ravel()], rejilla(5, 5), uv=np.c_[U.ravel(), W.ravel()], m=m); modif(o, 'SOLIDIFY', thickness=.015, offset=0); ps.append(o)
    fin('tendedero', ps)
    # carro de heno: se pisa en y = 0
    ps = [cu(2.1, .10, 1.3, 0, -.78, 0, 'madera')]+[cu(2.1, .22, .07, 0, -.60, s*.64, 'madera') for s in (-1, 1)]+[palo((1.0, -.8, s*.4), (1.95, -1.15, s*.32), .045) for s in (-1, 1)]
    for s in (-1, 1): ps += [prim('torus', 'madera', major_radius=.44, minor_radius=.05, major_segments=20, minor_segments=6, location=P(-.15, -.87, s*.76), rotation=(math.pi/2, 0, 0))]+[palo((-.15-.42*math.cos(a), -.87-.42*math.sin(a), s*.76), (-.15+.42*math.cos(a), -.87+.42*math.sin(a), s*.76), .026) for a in (0, .785, 1.57, 2.36)]
    U, W = np.meshgrid(np.linspace(-1, 1, 19), np.linspace(-1, 1, 11)); q = np.clip(1-np.abs(U)**5, 0, 1)*np.clip(1-np.abs(W)**4, 0, 1); ps.append(malla('h', np.c_[(U*1.02).ravel(), (-.72+.76*q**.4+r.normal(0, .025, U.shape)).ravel(), (W*.66).ravel()], rejilla(19, 11)[:, ::-1], uv=np.c_[U.ravel(), W.ravel()], m='heno'))
    for k in range(150): x, z = r.uniform(-1, 1), r.uniform(-.62, .62); a = r.uniform(0, 6.3); y = -.70+.72*((1-abs(x)**5)*(1-abs(z/.66)**4))**.4; d = np.array([math.cos(a), r.uniform(-.5, .6), math.sin(a)])*.20; ps.append(malla('p', [np.array([x, y, z])-d, np.array([x, y+.035, z]), np.array([x, y, z])+d, np.array([x+.03, y-.01, z+.02])], [(0, 1, 2), (0, 2, 3), (2, 1, 0), (3, 2, 0)], uv=[(0, 0), (0, 1), (1, 1), (1, 0)], m='heno', suave=False))
    fin('heno', ps)
    # huerto
    ps = []
    for k in range(16):
        a = k*2.4; R = .05+.021*k; e = .5-.022*k; c, s = math.cos(a), math.sin(a); L = [(0, .05, 0), (R+.05, .12+e*.42, .13), (R+.05, .12+e*.42, -.13), (R+.20, .10+e*.34, .10), (R+.20, .10+e*.34, -.10), (R+.24, .06+e*.2, 0)]; ps.append(malla('c', [(c*u-s*w, v, s*u+c*w) for u, v, w in L], [(0, 1, 2), (1, 3, 4, 2), (3, 5, 4), (2, 1, 0), (2, 4, 3, 1), (4, 5, 3)], m='col'))
    ps.append(prim('ico_sphere', 'col', subdivisions=2, radius=.17, location=P(0, .20, 0))); fin('col', ps)
    V, F = [], []; n, h = 40, 12
    for j in range(h+1):
        f = math.pi*j/h
        for i in range(n): a = 2*math.pi*i/n; R = .30*(1+.11*abs(math.cos(a*5)))*math.sin(f)**.8; V.append((R*math.cos(a), .24-.23*math.cos(f)-.05*math.exp(-((h-j)/1.6)**2), R*math.sin(a)))
    F = [(j*n+i, (j+1)*n+i, (j+1)*n+(i+1) % n, j*n+(i+1) % n) for j in range(h) for i in range(n)]; fin('calabaza', [malla('c', V, F, m='calabaza'), palo((0, .40, 0), (.07, .58, .03), .032, 'rabo')])
    fin('valla', [palo((x, -.4, 0), (x+.02, .82+.05*(x > 0), 0), .055) for x in (-.9, 0, .9)]+[palo((-1.15, y, .05), (1.15, y+.03, .05), .038, c=(0, -.03, 0)) for y in (.36, .66)])
    ps = [palo((0, -.3, 0), (0, 1.75, 0), .05), palo((-.75, 1.25, 0), (.75, 1.32, 0), .04), cu(.62, .72, .26, 0, 1.0, 0, 'cPosta', .1, 3), prim('uv_sphere', 'heno', segments=14, ring_count=10, radius=.23, location=P(0, 1.68, 0)), prim('cylinder', 'heno', vertices=18, radius=.42, depth=.04, location=P(0, 1.82, 0)), prim('cone', 'heno', vertices=16, radius1=.24, radius2=.10, depth=.32, location=P(0, 1.98, 0))]
    for s in (-1, 1): ps += [cu(.42, .22, .2, s*.42, 1.28, 0, 'cPosta', .07, 2)]+[palo((s*.7, 1.3, 0), (s*(.95+.05*k), 1.3+.1*(k-1), .05*(k-1)), .018, 'heno') for k in range(3)]
    fin('espantapajaros', ps)
    # campanario: torre de piedra con arcos arriba; el pie en y = 0 y la campana en y = 7.6
    ps = [cu(2.8, 6.4, 2.8, 0, 3.0, 0, 'cPiedra', .08), cu(3.1, .3, 3.1, 0, .0, 0, 'cPiedra', .08), cu(3.2, .28, 3.2, 0, 6.3, 0, 'cPiedra', .06), cu(3.2, .3, 3.2, 0, 9.0, 0, 'cPiedra', .06)]
    ps += [cu(.55, 2.6, .55, sx*1.12, 7.6, sz*1.12, 'cPiedra', .05) for sx in (-1, 1) for sz in (-1, 1)]+[cu(2.4, .14, .14, 0, 8.72, 0, 'madera')]
    o = prim('cone', 'cTeja0', suave=False, vertices=4, radius1=2.55, radius2=.05, depth=2.1, location=P(0, 10.2, 0), rotation=(0, 0, math.pi/4)); activa(o); bpy.ops.object.transform_apply(rotation=True); uvcaja(o, .5); ps += [o, prim('uv_sphere', 'oro', segments=12, ring_count=8, radius=.14, location=P(0, 11.35, 0)), palo((0, 11.2, 0), (0, 12.0, 0), .03, 'oro')]
    ps += puertecita(0, .1, 1.4)+ventana(0, 4.2, 1.4, .7, 1.1); fin('campanario', ps)
    pf = [(0, .52), (.16, .50), (.24, .40), (.29, .20), (.34, -.05), (.44, -.30), (.52, -.40), (.50, -.44), (.40, -.36), (.0, -.30)]; n = 28; V = [(p[0]*math.cos(a), p[1], p[0]*math.sin(a)) for p in pf for a in np.linspace(0, 2*np.pi, n+1)[:-1]]
    fin('campana', [malla('c', V, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(len(pf)-1) for i in range(n)], m='oro'), prim('torus', 'oro', major_radius=.12, minor_radius=.035, major_segments=14, minor_segments=6, location=P(0, .60, 0), rotation=(math.pi/2, 0, 0)), prim('uv_sphere', 'madera', segments=10, ring_count=8, radius=.10, location=P(0, -.46, 0))])
    # muralla con arco: el hueco va de z = -1.05 a 1.05 y el paso es a lo largo de x; la reja sube
    ps = [cu(.9, 6.0, 5.2, 0, 2.6, -3.75, 'cPiedra', .06), cu(.9, 2.7, 2.6, 0, 4.25, 0, 'cPiedra', .06), cu(1.05, .24, 7.6, 0, 5.62, -2.5, 'cPiedra', .05)]
    ps += [cu(.95, .55, .62, 0, 5.98, -5.9+k*1.05, 'cPiedra', .05) for k in range(7)]+[cu(1.06, .34, .4, 0, 2.85+.18*math.cos(a), 1.05*math.sin(a), 'cPiedra', .05) for a in np.linspace(-1.4, 1.4, 7)]
    ps.append(copa([(0, 5.7, -4, .7), (.2, 4.9, -2.2, .5), (0, 5.9, -.4, .5)], 90, .42, 'hiedra', r, .6)); fin('muralla', ps)
    ps = [cu(.26, 2.9, .30, 0, 1.45, z, 'cPosta', .03) for z in np.linspace(-.9, .9, 7)]+[cu(.36, .16, 2.2, 0, y, 0, 'hierro', .03) for y in (.35, 1.45, 2.6)]
    ps += [prim('cone', 'hierro', vertices=6, radius1=.10, radius2=.0, depth=.22, location=P(0, -.08, z), rotation=(math.pi, 0, 0)) for z in np.linspace(-.9, .9, 7)]; e = estrella(.15, .05, 0, .52, 'motas_salto'); e.location = P(0, 1.95, 1.06); ps.append(e); fin('reja', ps)
    ps = [cu(1.5, .16, 1.5, 0, .04, 0, 'losa', .05, 3)]; e = estrella(.42, .03, 0, .52, 'motas_salto'); e.rotation_euler[0] = -math.pi/2; e.location = P(0, .13, 0); ps.append(e); fin('losa', ps)
    # rueda de molino de radio 1: dos aros, radios y palas
    ps = [prim('cylinder', 'madera', vertices=14, radius=.09, depth=.9, location=P(0, 0, -.35), rotation=(math.pi/2, 0, 0))]
    for z in (-.62, -.30):
        ps += [prim('torus', 'madera', major_radius=R, minor_radius=.028, major_segments=36, minor_segments=6, location=P(0, 0, z), rotation=(math.pi/2, 0, 0)) for R in (.97, .72)]+[palo((0, 0, z), (.97*math.cos(a), .97*math.sin(a), z), .024) for a in np.arange(8)*math.pi/4]
    for a in np.arange(16)*math.pi/8:
        c, s = math.cos(a), math.sin(a); V = [(c*u, s*u, z) for u in (.72, 1.02) for z in (-.62, -.30)]; o = malla('p', V, [(0, 1, 3, 2)], m='madera'); modif(o, 'SOLIDIFY', thickness=.02, offset=0); ps.append(o)
    fin('rueda', ps); saca(PROY+'/modelos/pueblo.glb', O)
def casas(g):
    """Casa cuyo tejado es el camino alto: se anda por y = perfil, el paso de abajo queda libre delante de la pared."""
    globals().update(g); import plantilla; limpia(); O = []
    for i, (x0, x1, y0, al, sube, est) in enumerate(N['tejados']):
        L = x1-x0; xs, hs = plantilla.tejado(L, sube); xs = xs-L/2; hs = hs+al; te = ['cTeja0', 'cTeja1'][est % 2]; mu = ['cMuroA', 'cMuroB', 'cMuroC'][est % 3]; zp = -1.05; za = -4.6; r = np.random.default_rng(i); m_ = len(xs)
        V = [(x, h-d, z) for z in (za-.3, .95) for d in (0, .20) for x, h in zip(xs, hs)]; I = lambda z, d, k: (z*2+d)*m_+k; F = []
        for k in range(m_-1): F += [(I(0, 0, k), I(1, 0, k), I(1, 0, k+1), I(0, 0, k+1)), (I(1, 1, k), I(0, 1, k), I(0, 1, k+1), I(1, 1, k+1)), (I(1, 0, k), I(1, 1, k), I(1, 1, k+1), I(1, 0, k+1))]
        F += [(I(0, 0, 0), I(0, 1, 0), I(1, 1, 0), I(1, 0, 0)), (I(1, 0, m_-1), I(1, 1, m_-1), I(0, 1, m_-1), I(0, 0, m_-1))]; o = malla('t', V, F, m=te, suave=False); uvcaja(o, .42); ps = [o]
        # tejas curvas del alero y del borde, que dan relieve
        for x in np.arange(xs[0]+.14, xs[-1], .27): h = float(np.interp(x, xs, hs)); a = math.atan2(float(np.interp(x+.1, xs, hs))-h, .1); ps.append(prim('cylinder', te, vertices=10, radius=.115, depth=.55, location=P(x, h-.03, .80), rotation=(math.pi/2, 0, 0)))
        ps.append(rama([(x, h-.24, .90) for x, h in list(zip(xs, hs))[::3]+[(xs[-1], hs[-1])]], .09, .09, 6, 'madera'))
        w0, w1 = xs[0]+.55, xs[-1]-.55; q = np.linspace(w0, w1, 16); tope = np.interp(q, xs, hs)-.15
        V = [(a, -1.2, zp) for a in q]+[(a, b, zp) for a, b in zip(q, tope)]; o = malla('p', V, [(k, k+1, k+17, k+16) for k in range(15)], m=mu, suave=False); uvcaja(o, .3); ps.append(o)
        for s, a in ((0, w0), (1, w1)): b = float(np.interp(a, xs, hs))-.15; f = (0, 1, 2, 3) if s == 0 else (3, 2, 1, 0); o = malla('p', [(a, -1.2, za), (a, -1.2, zp), (a, b, zp), (a, b, za)], [f], m=mu, suave=False); uvcaja(o, .3); ps.append(o)
        ps += [cu(w1-w0+.12, 1.75, .16, 0, -.35, zp+.03, 'cPiedra', .03)]+[cu(.18, al+1.1, .18, a, al/2-.6, zp+.03, 'madera') for a in (w0+.05, w1-.05)]+[cu(w1-w0, .17, .15, 0, al-.12, zp+.04, 'madera')]
        for a in np.linspace(w0+.12, w1-.12, max(3, int(L/2.2))): h = float(np.interp(a, xs, hs)); ps += [palo((a, h-1.05, zp), (a, h-.24, .55), .06), palo((a, h-.23, zp), (a, h-.23, .85), .055)]
        pd = w0+1.1 if est % 2 else w1-1.1; ps += puertecita(pd, 0, zp+.05); n = int((w1-w0-2.4)//1.9); libre = [a for a in np.linspace(w0+.95, w1-.95, max(2, n+2)) if abs(a-pd) > 1.25]
        for a in libre: ps += ventana(a, 1.55, zp+.05, .72, .95)
        if L > 7: ch = -L*.18; h = float(np.interp(ch, xs, hs)); ps += [cu(.7, 1.7, .7, ch, h+.6, -2.6, 'cPiedra', .05), cu(.86, .16, .86, ch, h+1.5, -2.6, 'cPiedra', .04)]
        o = une(*ps); o.name = 'casaT%d' % i; O.append(o)
    saca(SAL+'tejados.glb', O, 1.0, .82)
