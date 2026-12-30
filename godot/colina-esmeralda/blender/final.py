"""Ríos y saltos de agua, nenúfar, corazón y la meta (arco de cerezos)."""
def haz(g):
    globals().update(g); from relieve import RIOS, eje_rio, ancho_rio, baja, desnivel; limpia(); objs = []; r = np.random.default_rng(21)
    for i, R in enumerate(RIOS):
        if len(R) > 5 and not R[5]:   # charca sin salto de agua
            z = np.arange(R[3], Z1+.01, .4); w = np.linspace(-1, 1, 9); W, Z = np.meshgrid(w, z); X = eje_rio(R, Z)+W*(ancho_rio(R, Z)+.45); objs.append(malla('rio%d' % i, np.c_[X.ravel(), (R[2]+baja(Z)).ravel(), Z.ravel()], rejilla(9, len(z))[:, ::-1], m='agua')); continue
        z = np.arange(R[3]-.1, Z1+.01, .4); w = np.linspace(-1, 1, 9); W, Z = np.meshgrid(w, z); X = eje_rio(R, Z)+W*(ancho_rio(R, Z)+.45)
        rio = malla('rio%d' % i, np.c_[X.ravel(), (R[2]+baja(Z)).ravel(), Z.ravel()], rejilla(9, len(z))[:, ::-1], m='agua')
        z = np.arange(-37, R[3]-.55, .4); W, Z = np.meshgrid(w, z); X = eje_rio(R, Z)+W*(R[1]*.42+.25); Y = altura(eje_rio(R, Z), Z, False)-.10
        arr = malla('a', np.c_[X.ravel(), Y.ravel(), Z.ravel()], rejilla(9, len(z))[:, ::-1], m='agua'); n = une(rio, arr); n.name = 'rio%d' % i; objs.append(n)
        zc = R[3]; top = float(altura(np.array([eje_rio(R, zc-.8)]), np.array([zc-.8]), False)[0]); lv = R[2]-.1   # salto
        pr = [(top+.02, zc-1.7), (top+.02, zc-1.0), (top-.08, zc-.45), (top-.45, zc-.02), (top-1.1, zc+.22)]+[(y, zc+.30+.12*k/8) for k, y in enumerate(np.linspace(top-1.6, lv, 9))]
        C = np.array(pr); s = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; V, UV = [], []
        for (y, zz), d in zip(C, s):
            for u in np.linspace(0, 1, 13): t = d/s[-1]; V.append((eje_rio(R, zc)+(u-.5)*R[1]*(.95+.55*t), y, zz+.35*(1-(2*u-1)**2)*ss(.1, .4, t))); UV.append((u, d))
        q = malla('salto%d' % i, V, rejilla(13, len(C))[:, ::-1], uv=UV, m='salto'); objs.append(q); print('SALTO', i, round(top-lv, 2), round(float(s[-1]), 2))
    # nenúfar: hoja redonda con muesca y borde alzado, y una flor de loto al lado
    A = np.linspace(.22, 2*np.pi-.22, 37); V = [(0, 0, 0)]; F = []
    for j, (rr, y) in enumerate(((.35, .0), (.66, -.01), (.78, .07))): V += [(rr*math.cos(a), y+.012*math.sin(a*9), rr*math.sin(a)) for a in A]
    F += [(0, i+2, i+1) for i in range(36)]+[(1+j*37+i, 1+j*37+i+1, 38+j*37+i+1, 38+j*37+i) for j in range(2) for i in range(36)]
    h = malla('h', V, F, m='hoja'); modif(h, 'SOLIDIFY', thickness=.05, offset=-1); ps = [h]
    for a in np.linspace(.5, 2*np.pi-.5, 9): ps.append(rama([(.05*math.cos(a), .006, .05*math.sin(a)), (.4*math.cos(a), .012, .4*math.sin(a)), (.72*math.cos(a), .04, .72*math.sin(a))], .013, .005, 5, 'nervio'))
    for anillo, (n, inc, l) in enumerate(((8, .35, .26), (7, .8, .22), (5, 1.15, .17))):
        for k in range(n):
            a = k*2*math.pi/n+anillo*.4; U, W = np.meshgrid(np.linspace(-1, 1, 5), np.linspace(0, 1, 6)); an = .075*np.sin(np.clip(W*1.05+.08, 0, 1)*np.pi)+.004; L = W*l; y = .05+L*math.sin(inc)+.05*W**2+np.abs(U)*an*.35; q = L*math.cos(inc)+.02
            o = malla('p', np.c_[(.46+q*np.cos(a)-U*an*np.sin(a)).ravel(), y.ravel(), (-.42+q*np.sin(a)+U*an*np.cos(a)).ravel()], rejilla(5, 6), m='loto'); ps.append(o)
    c = prim('uv_sphere', 'motas_salto', segments=10, ring_count=6, radius=.055, location=P(.46, .10, -.42)); ps.append(c); n = une(*ps); n.name = 'nenufar'; oclusion([n], .3); objs.append(n)
    # corazón
    U, W = np.meshgrid(np.linspace(0, 2*np.pi, 41), np.linspace(0, np.pi, 17)); hx = np.sin(U)**3; hy = (13*np.cos(U)-5*np.cos(2*U)-2*np.cos(3*U)-np.cos(4*U))/16
    co = malla('corazon', np.c_[(hx*np.sin(W)*.34).ravel(), (.36+hy*np.sin(W)*.34).ravel(), (np.cos(W)*.17).ravel()], rejilla(41, 17), m='corazon'); modif(co, 'WELD', merge_threshold=.002)
    activa(co); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); oclusion([co], .2); objs.append(co)
    # meta: dos cerezos que se abrazan por arriba
    ps = []
    for d in (-1, 1):
        t = np.linspace(0, 1, 16); x = d*(2.3+.35*np.sin(t*np.pi*1.2)-2.1*ss(.45, 1, t)); y = -.3+4.6*np.sin(t*np.pi*.5); ps.append(rama(np.c_[x+.10*np.sin(t*14), y, -.75+.12*np.cos(t*14)*d], .30, .11, 11, 'corteza', True))
        ps.append(rama(np.c_[x+.26*np.sin(t*16+d), y, -.75+.26*np.cos(t*16+d)], .05, .03, 6, 'rabo'))
        for a, b in ((.55, .5), (.72, .62), (.9, .6)): ps.append(copa([(np.interp(a, t, x)+d*.25, np.interp(a, t, y)+.25, -.8, b)], int(150*b), .42, 'flor', r, .5))
        for k in range(7): a = k*2*math.pi/7; ps.append(caja(.42, .24, .30, d*2.3+.48*math.cos(a), .06, -.75+.48*math.sin(a), 'piedra', .05, 2))
    ps.append(copa([(0, 4.55, -.8, .62), (.7, 4.5, -.75, .5), (-.7, 4.5, -.75, .5)], 230, .42, 'flor', r, .5))
    ps += [rama([(-.55, 4.2, -.7), (-.35, 3.75, -.7), (0, 3.55, -.7)], .025, .02, 5, 'rabo'), rama([(.55, 4.2, -.7), (.35, 3.75, -.7), (0, 3.55, -.7)], .025, .02, 5, 'rabo')]
    m = une(*ps); m.name = 'meta'; oclusion([m], .8); objs.append(m); exporta('final', objs)
    json.dump([[*map(float, q)] for q in RIOS], open(SAL+'rios.json', 'w'))
