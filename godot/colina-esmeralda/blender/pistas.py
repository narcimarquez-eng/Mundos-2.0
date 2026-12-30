"""Tobogán de tablas; rampa, lomas y loops hechos del propio terreno (camino, hierba y roca), y la flor turbo. Escribe pistas.json, que usan la física y el montaje."""
import relieve
def haz(g):
    globals().update(g); limpia(); LARGO = .30
    c2 = lambda s: .5*(1+np.cos(np.pi*s))
    y_juego = lambda x: relieve.y_juego(x, False)   # las pistas pasan por encima de los arroyos
    PISTAS = {   # nombre: x0, x1, altura(s, x)  (absoluta)
        'tobogan': (8.35, 14.0, lambda s, x: y_juego(x)*(1-c2(s))+3.41*c2(s)+.07*(1-c2(s))),
        'rampa': (22.9, 26.0, lambda s, x: y_juego(x)+.05+1.75*s**1.7),
        'olas': (29.6, 38.2, lambda s, x: y_juego(x)+.07+1.9*(1-s)**1.15+.50*np.sin(4*np.pi*s)*(1-s**4)),
    }
    if hasattr(relieve, "PISTAS_NIVEL"): PISTAS = {}
    RULOS = relieve.N["rulos"] if hasattr(relieve, "N") else [(18.4, 2.35), (42.4, 2.9)]; SEP = 1.5   # centro x, radio; separación en z entre la entrada y la salida
    def tabla(p, tx, ty, ancho=1.24, giro=0.):   # tabla cruzada, con la cara de arriba en p
        o = prim('cube', 'madera', False, size=1); o.scale = (LARGO*.88, ancho, .07); activa(o); bpy.ops.object.transform_apply(scale=True); uvcaja(o, .8); modif(o, 'BEVEL', width=.014, segments=1)
        a = math.atan2(ty, tx); o.rotation_euler = (0, -a, giro); o.location = P(p[0]+math.sin(a)*.035, p[1]-math.cos(a)*.035, p[2]); activa(o); bpy.ops.object.transform_apply(); return o
    def tira(pts):   # tablas a paso fijo y dos barandas
        pts = np.array(pts); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; n = int(l[-1]/LARGO); ps = []
        for i in range(n+1):
            q = lambda u: np.array([np.interp(u, l, pts[:, k]) for k in range(3)]); u = l[-1]*i/n; a, b = q(max(u-.05, 0)), q(min(u+.05, l[-1])); ps.append(tabla(q(u), *(b-a)[:2], 1.24+.05*math.sin(i*2.4)))
        t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; nor = np.c_[-t[:, 1], t[:, 0], 0*t[:, 0]]; w = np.arange(len(pts))
        for d in (-1, 1): ps.append(rama(pts+nor*(.02+.035*np.sin(w*.9))[:, None]+np.array([0, 0, d*.64])+np.c_[0*w, 0*w, .03*np.cos(w*.9)], .075, .07, 8, 'rabo'))
        return ps
    r = np.random.default_rng(9); objs = []; dat = {'pistas': {}, 'rulos': [], 'sep': SEP, 'muros': [], 'hierba': []}
    def banda(n, pts, m, uv=None):   # pts[i, j]: malla de filas; la normal sale hacia fuera según el orden de j
        a, b = pts.shape[:2]; return malla(n, pts.reshape(-1, 3), rejilla(b, a), uv=None if uv is None else uv.reshape(-1, 2), m=m)
    def mata(p, n, s): dat['hierba'].append([*np.round(p, 3).tolist(), *np.round(n, 3).tolist(), round(float(s), 2)])
    def terreno_vivo(nom, C, N, fondo, sem):
        """Camino que sigue la curva C (n, 3) con normal N: tierra arriba, labio de hierba y roca hasta `fondo(i, lado)` (vector desde la curva)."""
        k = len(C); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; zz = np.array([0, 0, 1.]); ps = []; w = np.linspace(-.60, .60, 7)
        ond = lambda d: .05*np.sin(l*2.3+d*2+sem)+.035*np.sin(l*5.1+d+sem)
        T = np.stack([C+zz*(q*(1+0*l))[:, None]+N*(.015*np.cos(q*5)) for q in w], 1); ps.append(banda('t', T, 'tierra', np.stack([np.c_[l*.23, 0*l+q*.23] for q in w], 1)))
        for d in (-1, 1):
            fle = .13+.13*np.abs(np.sin(l*3.1+sem+d))*(.6+.4*np.sin(l*1.7))+.05*np.abs(np.sin(l*9)); e = ond(d)
            P_ = [(.53+e, 0*l+.012), (.62+e*.6, 0*l+.055), (.76+e*.5, 0*l+.05), (.85+e*.5, 0*l-.03), (.87+e*.5, -fle), (.80+e*.5, -fle+.04)]
            L = np.stack([C+zz*(d*a)[:, None]+N*b[:, None] for a, b in P_], 1); ps.append(banda('l', L if d > 0 else L[:, ::-1], 'cesped'))
            v = np.linspace(0, 1, 9); F = np.array([fondo(q, d) for q in range(k)])
            S = np.stack([(C+zz*(d*.80))*(1-u)+F*u+N*(-.03*(1-u)) for u in v], 1); q = S.reshape(-1, 3); _, b, ii = celdas(q, (.75, .85, .75), sem); _, b2, i2 = celdas(q, (1.9, 1.7, 1.9), sem+4)
            emp = ((ii*.34+i2*.13-np.exp(-b*13)*.13-np.exp(-b2*12)*.05).reshape(S.shape[:2]))*np.sin(v*np.pi)**.6; S = S+zz*d*np.maximum(emp+.05*np.sin(v*np.pi), .0)[..., None]
            ps.append(banda('r', S if d > 0 else S[:, ::-1], 'roca'))
            for _ in range(int(l[-1]*9)):   # hierba en los dos bordes
                u = r.uniform(0, l[-1]); g_ = lambda A: np.array([np.interp(u, l, A[:, c]) for c in range(3)]); mata(g_(C)+zz*d*r.uniform(.62, .82)+g_(N)*.03, g_(N)+zz*d*.45, r.uniform(.28, .48))
        return ps
    for n, (a, b, f) in PISTAS.items():
        x = np.linspace(a, b, int((b-a)/.05)+1); y = f((x-a)/(b-a), x); z = z_juego(x); dat['pistas'][n] = [a, b, y.round(4).tolist()]
        k = np.linspace(0, len(x)-1, int((b-a)/.16)).astype(int); C = np.c_[x, y, z]
        if n == 'tobogan':
            ps = tira(C[k])
            for xx in np.arange(a+.35, b, 1.25):   # patas
                h = np.interp(xx, x, y)-.08; s = float(y_juego(xx)[0])
                if h-s > .35:
                    for d in (-.5, .5): ps.append(rama([(xx, s-.2, float(z_juego(xx))+d*1.15), (xx, (h+s)/2, float(z_juego(xx))+d*1.05), (xx, h, float(z_juego(xx))+d)], .085, .07, 8, 'corteza'))
            for i in range(3): xx = a+(b-a)*(i+.5)/3; ps.append(copa([(xx, np.interp(xx, x, y)-.05, float(z_juego(xx))-.74, .22)], 26, .24, 'flor', r, .5))
        else:
            C = C[k]; t = np.gradient(C, axis=0); t[:, 2] = 0; t /= np.linalg.norm(t, axis=1)[:, None]; N = np.c_[-t[:, 1], t[:, 0], 0*t[:, 0]]; sue = y_juego(C[:, 0])
            fondo = lambda i, d: np.array([C[i, 0], sue[i]-.35, C[i, 2]+d*(.95+.30*(C[i, 1]-sue[i]))]); ps = terreno_vivo(n, C, N, fondo, 2. if n == 'rampa' else 5.)
            i = -1 if n == 'rampa' else 0; sg = 1 if n == 'rampa' else -1   # el corte vertical, de roca
            u = np.linspace(0, 1, 9); w = np.linspace(-1, 1, 9); W, U = np.meshgrid(w, u); A = np.array(fondo(i, 1)); q = np.stack([0*W+C[i, 0], C[i, 1]-.02+(A[1]-C[i, 1])*U, C[i, 2]+W*(.80*(1-U)+(A[2]-C[i, 2])*U)], -1)
            _, b_, ii = celdas(q.reshape(-1, 3), (.75, .85, .75), 3); q[..., 0] += sg*((ii*.30-np.exp(-b_*13)*.12).reshape(W.shape)*np.sin(U*np.pi)**.6*(1-np.abs(W)**6)); ps.append(banda('c', q if sg > 0 else q[:, ::-1], 'roca'))
            lab = np.stack([np.stack([C[i, 0]+sg*(0*w+o_), C[i, 1]+h_+0*w-(.10+.12*np.abs(np.sin(w*7)) if h_ < -.05 else 0), C[i, 2]+w*.86], -1) for o_, h_ in ((-.16, .03), (.0, .05), (.07, .0), (.08, -.06))], 0); ps.append(banda('g', lab[:, ::-1] if sg > 0 else lab, 'cesped'))
            hh = lambda q: float(np.interp(q, x, y))
            if n == 'rampa': dat['muros'].append([b-.40, b, float(y_juego(b)[0])-1, hh(b-.70)])
            else: dat['muros'].append([a, a+.7, float(y_juego(a)[0])-1, float(min(y[:21]))])
        o = une(*ps); o.name = n; objs.append(o)
    for i, (cx, R) in enumerate(RULOS):
        y0 = float(y_juego(cx)[0])+.045; zc = float(z_juego(cx)); th = np.linspace(0, 2*np.pi, 121 if R < 2.5 else 145); dat['rulos'].append([cx, y0, R])
        C = np.c_[cx+R*np.sin(th), y0+R*(1-np.cos(th)), zc+SEP*(th/(2*np.pi)-.5)]; N = np.c_[-np.sin(th), np.cos(th), 0*th]
        abajo = np.minimum(th, 2*np.pi-th); G = .50+.42*(1-np.cos(th))/2+.10*np.sin(th*7+i)+.35*np.exp(-((abajo-.7)/.35)**2)   # grosor: más arriba y en el arranque
        ps = terreno_vivo('rulo', C, N, lambda q, d: C[q]-N[q]*G[q]+np.array([0, 0, d*.58]), 7.+i*3)
        w = np.linspace(-.66, .66, 7); lomo = np.stack([C+np.array([0, 0, 1.])*q-N*(G+.10*np.cos(q*2.2)-(.16+.10*np.abs(np.sin(th*17+q)) if abs(q) > .6 else 0))[:, None] for q in w], 1); ps.append(banda('lomo', lomo[:, ::-1], 'cesped'))
        for _ in range(int(R*150)):   # hierba por fuera, donde da el sol
            t = r.uniform(.9, 2*np.pi-.9); g_ = lambda A: np.array([np.interp(t, th, A[:, c]) for c in range(3)]); n_ = -g_(N)
            if n_[1] > -.25: mata(g_(C)+n_*(np.interp(t, th, G)+.06)+np.array([0, 0, r.uniform(-.6, .6)]), n_*.6+np.array([0, .5, 0]), r.uniform(.4, .75))
        p = lambda t, e, z: (cx+(R+e)*math.sin(t), y0+R-(R+e)*math.cos(t), zc+z)
        ps.append(copa([(*p(2.7, 1.05, -.3), .42), (*p(2.95, 1.1, -.2), .34), (*p(3.75, 1.05, 0), .36)], 120, .32, 'flor', r, .5)); ps.append(copa([(*p(1.75, .8, -.4), .34), (*p(4.6, .8, 0), .30)], 70, .34, 'roble', r, .5))
        o = une(*ps); o.name = 'rulo%d' % i; objs.append(o)
    # flor turbo: aro dorado y ocho pétalos en aspa, tumbada
    aro = torno('aro', [(.44, 0), (.52, .03), (.52, .08), (.44, .10), (.38, .08), (.38, .03), (.44, 0)], 'oro', 32); bot = torno('boton', [(.17, .04), (.17, .12), (.10, .18), (0, .20)], 'motas_salto', 20); ps = [aro, bot]
    for i in range(8):
        a = i*math.pi/4; nx, ny = 5, 7; U, W = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, ny)); an = .15*np.sin(W*np.pi*.80+.35); L = .12+W*.62; tw = a+W*.55
        X, Z = L*np.cos(tw)-U*an*np.sin(tw), L*np.sin(tw)+U*an*np.cos(tw); Y = .11+.07*np.sin(W*np.pi)+U*.045
        o = malla('p', np.c_[X.ravel(), Y.ravel(), Z.ravel()], rejilla(nx, ny)[:, ::-1], m='turbo'); modif(o, 'SOLIDIFY', thickness=.02); ps.append(o)
    t = une(*ps); t.name = 'turbo'; objs.append(t)
    for o in objs:
        oclusion([o], .45 if o.name in ('tobogan', 'turbo') else 1.3, False); me = o.data; mi = [m.name for m in me.materials].index('madera') if 'madera' in me.materials else -1; col = me.color_attributes['Col'].data
        for q in me.polygons:   # el horneado ennegrece las tablas finas: tono propio, una a una
            if q.material_index == mi:
                for v in q.vertices: t = .84+.16*math.sin((v//24)*2.4); col[v].color = (t, t, t, 1)
    json.dump(dat, open(SAL+'pistas.json', 'w')); exporta('pistas', objs)
