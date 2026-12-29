"""Toboganes, rampa y loops de tablas con barandas de enredadera, y la flor turbo. Escribe pistas.json, que usan la física y el montaje."""
def haz(g):
    globals().update(g); limpia(); LARGO = .30
    c2 = lambda s: .5*(1+np.cos(np.pi*s))
    PISTAS = {   # nombre: x0, x1, altura(s, x)  (absoluta)
        'tobogan': (8.35, 14.0, lambda s, x: y_juego(x)*(1-c2(s))+3.41*c2(s)+.07*(1-c2(s))),
        'rampa': (22.9, 26.0, lambda s, x: y_juego(x)+.05+1.75*s**1.7),
        'olas': (29.6, 38.2, lambda s, x: y_juego(x)+.07+2.5*(1-s)**1.15+.50*np.sin(4*np.pi*s)*(1-s**4)),
    }
    RULOS = [(18.4, 2.35), (42.4, 2.9)]; SEP = 1.5   # centro x, radio; separación en z entre la entrada y la salida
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
    r = np.random.default_rng(9); objs = []; dat = {'pistas': {}, 'rulos': [], 'sep': SEP}
    for n, (a, b, f) in PISTAS.items():
        x = np.linspace(a, b, int((b-a)/.05)+1); y = f((x-a)/(b-a), x); z = z_juego(x); dat['pistas'][n] = [a, b, y.round(4).tolist()]
        k = np.linspace(0, len(x)-1, int((b-a)/.16)).astype(int); ps = tira(np.c_[x, y, z][k])
        for xx in np.arange(a+.35, b, 1.25):   # patas
            h = np.interp(xx, x, y)-.08; s = float(y_juego(xx)[0])
            if h-s > .35:
                for d in (-.5, .5): ps.append(rama([(xx, s-.2, float(z_juego(xx))+d*1.15), (xx, (h+s)/2, float(z_juego(xx))+d*1.05), (xx, h, float(z_juego(xx))+d)], .085, .07, 8, 'corteza'))
        for i in range(5 if n == 'olas' else 3):   # flores en la baranda del fondo
            xx = a+(b-a)*(i+.5)/(5 if n == 'olas' else 3); ps.append(copa([(xx, np.interp(xx, x, y)-.05, float(z_juego(xx))-.74, .22)], 26, .24, 'flor', r, .5))
        o = une(*ps); o.name = n; objs.append(o)
    for i, (cx, R) in enumerate(RULOS):
        y0 = float(y_juego(cx)[0])+.07; zc = float(z_juego(cx)); th = np.linspace(0, 2*np.pi, 73); dat['rulos'].append([cx, y0, R])
        ps = tira(np.c_[cx+R*np.sin(th), y0+R*(1-np.cos(th)), zc+SEP*(th/(2*np.pi)-.5)])
        for d in (-1, 1):   # dos troncos que lo sujetan por fuera
            u = np.linspace(0, 1, 9); s = float(y_juego(cx+d*(R+.9))[0])
            ps.append(rama(np.c_[cx+d*(R+.95-.72*np.sin(u*np.pi*.62)), s-.25+u*(R*1.45), zc-.95+0*u], .20, .10, 10, 'corteza'))
            ps.append(copa([(cx+d*(R+.25), s+R*1.45-.1, zc-1.0, .5), (cx+d*(R+.55), s+R*1.45-.5, zc-.95, .34)], 85, .36, 'flor', r, .5))
        ps.append(copa([(cx, y0+2*R+.12, zc-.72, .40), (cx+.5, y0+2*R+.05, zc-.75, .30), (cx-.5, y0+2*R+.05, zc-.7, .30)], 110, .32, 'flor', r, .5))
        o = une(*ps); o.name = 'rulo%d' % i; objs.append(o)
    # flor turbo: aro dorado y ocho pétalos en aspa, tumbada
    aro = torno('aro', [(.44, 0), (.52, .03), (.52, .08), (.44, .10), (.38, .08), (.38, .03), (.44, 0)], 'oro', 32); bot = torno('boton', [(.17, .04), (.17, .12), (.10, .18), (0, .20)], 'motas_salto', 20); ps = [aro, bot]
    for i in range(8):
        a = i*math.pi/4; nx, ny = 5, 7; U, W = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, ny)); an = .15*np.sin(W*np.pi*.80+.35); L = .12+W*.62; tw = a+W*.55
        X, Z = L*np.cos(tw)-U*an*np.sin(tw), L*np.sin(tw)+U*an*np.cos(tw); Y = .11+.07*np.sin(W*np.pi)+U*.045
        o = malla('p', np.c_[X.ravel(), Y.ravel(), Z.ravel()], rejilla(nx, ny)[:, ::-1], m='turbo'); modif(o, 'SOLIDIFY', thickness=.02); ps.append(o)
    t = une(*ps); t.name = 'turbo'; objs.append(t)
    for o in objs:
        oclusion([o], .45); me = o.data; mi = [m.name for m in me.materials].index('madera') if 'madera' in me.materials else -1; col = me.color_attributes['Col'].data
        for q in me.polygons:   # el horneado ennegrece las tablas finas: tono propio, una a una
            if q.material_index == mi:
                for v in q.vertices: t = .84+.16*math.sin((v//24)*2.4); col[v].color = (t, t, t, 1)
    json.dump(dat, open(PROY+'/modelos/pistas.json', 'w')); exporta('pistas', objs)
