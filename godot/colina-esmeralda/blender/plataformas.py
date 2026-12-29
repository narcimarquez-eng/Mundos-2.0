"""Plataformas con vida: noria, cesta, nube de cerezo, tallo y hoja. Lo importa modelos.py (python modelos.py plataformas)."""
def haz(g):
    globals().update(g); limpia()
    def viga(a, b, gr, m='madera', an=None):   # listón entre dos puntos del plano x,y,z
        a, b = Vector(P(*a)), Vector(P(*b)); d = b-a
        o = prim('cube', m, size=1); o.scale = (gr, an or gr, d.length); activa(o); bpy.ops.object.transform_apply(scale=True); uvcaja(o, .8); modif(o, 'BEVEL', width=.018, segments=2)
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.location = (a+b)/2; activa(o); bpy.ops.object.transform_apply(); return o
    def disco(r, y0, y1, x, y, z, m):   # torno tumbado, con el eje hacia la cámara
        o = torno('d', [(0, y0), (r*.9, y0), (r, y0+.02), (r, y1-.02), (r*.9, y1), (0, y1)], m, 24); o.rotation_euler[0] = math.pi/2; o.location = P(x, y, z); activa(o); bpy.ops.object.transform_apply(); return o
    # rueda de doble llanta, centrada en el eje; radio 2
    ps = []; n = 16; c = lambda i, r: (math.cos(i*2*math.pi/n)*r, math.sin(i*2*math.pi/n)*r)
    for z in (-.20, .20):
        for i in range(n):
            a, b = c(i, 2.), c(i+1, 2.); ps.append(viga((*a, z), (*b, z), .10, an=.15))
            if i % 2 == 0: q = c(i, 1.9); ps.append(viga((0, 0, z), (*q, z), .075)); q2 = c(i+1, 1.02); q3 = c(i-1, 1.02); ps.append(viga((*q3, z), (*q2, z), .055))
    for i in range(0, n, 2): q = c(i, 2.); ps.append(viga((*q, -.24), (*q, .24), .07)); ps.append(disco(.085, -.03, .03, *q, .28, 'oro'))
    ps += [disco(.30, -.34, .34, 0, 0, 0, 'madera'), disco(.20, -.04, .04, 0, 0, .36, 'oro')]
    e = estrella(.17, .05); e.location = P(0, 0, .39); activa(e); bpy.ops.object.transform_apply(location=True); ps.append(e)
    rueda = une(*ps); rueda.name = 'rueda'; oclusion([rueda], .3)
    ps = []   # patas en A, solo por detrás para no tapar al héroe; origen en el eje
    for x in (-1, 1): ps.append(viga((x*.06, .1, -.42), (x*1.25, -4.3, -.62), .17))
    ps += [viga((-.72, -2.4, -.53), (.72, -2.4, -.53), .11), viga((0, 0, -.55), (0, 0, .3), .12, 'oro')]
    pata = une(*ps); pata.name = 'soporte'; oclusion([pata], .5)
    ps = [viga((-.60, -.05, z), (.60, -.05, z), .09, an=.17) for z in (-.38, -.19, 0, .19, .38)]   # cesta: tablas con el techo a ras de y=0
    ps += [viga((x, -.13, -.48), (x, -.13, .48), .08) for x in (-.42, .42)] + [disco(.07, -.02, .02, x, -.06, .49, 'oro') for x in (-.42, .42)]
    ps += [viga((x*.42, -.13, -.30), (0, -.52, -.12), .05) for x in (-1, 1)]
    cesta = une(*ps); cesta.name = 'cesta'; oclusion([cesta], .25)
    r = np.random.default_rng(41); nube = copa([(0, -.32, 0, .42), (.46, -.32, .05, .34), (-.46, -.32, 0, .35), (.2, -.30, .3, .32), (-.2, -.32, -.3, .32)], 250, .36, 'flor', r, .55); nube.name = 'nube'
    # tallo: sube en espiral desde detrás del camino y roza las tres hojas
    k = 60; s = np.linspace(0, 1, k); al = -.3+s*7.6; x = np.interp(al, [-.3, 2.2, 5.0, 6.1, 7.0, 7.3], [.2, .1, 1.0, 2.8, 4.5, 5.2]); x = np.convolve(np.pad(x, 6, 'edge'), np.ones(13)/13, 'valid')
    tallo = rama(np.c_[x+.16*np.sin(s*20), al, -.75+.16*np.cos(s*20)], .20, .05, 10, 'verde'); ps = [tallo]
    for i in range(5, k-4, 4):   # zarcillos y hojillas
        q = np.array([x[i]+.16*math.sin(s[i]*20), al[i], -.75+.16*math.cos(s[i]*20)]); d = 1 if i % 8 < 4 else -1; w = np.linspace(0, 1, 14); f = (1-w*.8)*.20
        ps.append(rama(q+np.c_[d*(w*.35+np.sin(w*9)*f*.6), w*.30+(1-np.cos(w*9))*f*.5, w*.2], .030, .008, 5, 'verde'))
    tallo = une(*ps); tallo.name = 'tallo'; oclusion([tallo], .3)
    a, b = 15, 9; U, W = np.meshgrid(np.linspace(-1, 1, a), np.linspace(-1, 1, b)); an = .46*np.sqrt(np.clip(1-np.abs(U)**2.4, 0, 1))+.015   # hoja: nervio a lo largo de x
    Y = -.05*np.abs(U)**3*2-.03*(1-np.abs(W))+.05*np.abs(W)**2-.03*np.sin(np.abs(U)*20)*np.abs(W)
    hoja = malla('hoja', np.c_[(U*.86).ravel(), Y.ravel(), (W*an).ravel()], [q[::-1] for q in rejilla(a, b)], uv=np.c_[U.ravel(), W.ravel()], m='hoja'); modif(hoja, 'SOLIDIFY', thickness=.05, offset=-1)
    ner = rama([(-.84, -.07, 0), (-.4, -.012, 0), (0, -.005, 0), (.4, -.012, 0), (.84, -.07, 0)], .022, .012, 6, 'nervio'); ps = [hoja, ner]
    for i in range(-3, 4):
        for d in (-1, 1): q = i*.21; e = .36*math.sqrt(max(0, 1-abs((q+.12)/.86)**2.4)); ps.append(rama([(q, -.004, 0), (q+.07, .008, d*e*.5), (q+.13, .032, d*e)], .011, .005, 5, 'nervio'))
    ps.append(rama([(0, -.05, -.02), (-.05, -.16, -.35), (-.1, -.30, -.70)], .05, .07, 7, 'verde'))
    hoja = une(*ps); hoja.name = 'hoja'; oclusion([hoja], .3)
    exporta('plataformas', [rueda, pata, cesta, nube, tallo, hoja])
