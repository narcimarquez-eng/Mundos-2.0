"""Barco encallado: la cubierta se anda y la bodega, abierta hacia la cámara, se cruza por dentro. También la gaviota y el cartel. python blender/modelos.py barco
Medidas de la ficha: 13,8 de largo, cubierta de 2,6 a 4,6 sobre el mar, arena a 0,9. Origen: la popa, en el mar."""
import numpy as np, math
def piezas(g):
    globals().update(g); import pueblo; pueblo.__dict__.update(g); palo, cu = pueblo.palo, pueblo.cu; limpia(); r = np.random.default_rng(5); O = []
    L, y0, y1, F = 13.8, 2.6, 4.6, .55; cub = lambda x: y0+(y1-y0)*x/L; man = lambda x: 1.95*(1-max(x/L-.35, 0)**2.4*2.55)*(.86+.14*min(x/2.5, 1)); fon = lambda x: F+.0*x+max(x/L-.62, 0)**2*13.
    def cos(x, v, s):   # costado: v = 0 quilla … 1 cubierta … 1.25 borda; s = lado
        q = min(v, 1.); w = man(x)*(.30+.70*q**.55)*(1+.05*(v-1)*(v > 1)); return (x, fon(x)+(cub(x)-fon(x))*v if v <= 1 else cub(x)+(v-1)*3.0, s*w-.15)
    ps = []; xs = np.linspace(.1, L-.35, 24)
    def tabla(s, v0, v1, a, b, m='cMadera', gr=.07):
        X = [x for x in np.linspace(a, b, max(3, int((b-a)/.6)+2))]; V = [cos(x, v, s) for v in (v0, v1) for x in X]; n = len(X); o = malla('t', V, [(k, k+1, k+1+n, k+n) if s > 0 else (k+n, k+1+n, k+1, k) for k in range(n-1)], uv=[(q[0]*.45, q[1]*.45+v0) for q in V], m=m, suave=False); modif(o, 'SOLIDIFY', thickness=gr, offset=0); ps.append(o)
    for k in range(9):   # costado del fondo, entero salvo algún boquete
        a = k/9; hue = {3: (5.2, 6.7), 4: (4.8, 7.0), 5: (5.4, 6.6)}.get(k)
        for x0, x1 in ([(.1, hue[0]+r.uniform(-.2, .2)), (hue[1], L-.35)] if hue else [(.1, L-.35)]): tabla(-1, a+.006, a+.105, x0, x1)
    for k in range(3): tabla(-1, 1.02+k*.085, 1.095+k*.085, .1, L-.3, 'cPosta' if k == 1 else 'cMadera')
    for k, (x0, x1) in {0: (.1, 12.6), 1: (.1, 9.8), 7: (.1, 3.2), 8: (.1, L-.35)}.items(): tabla(1, k/9+.006, k/9+.105, x0+r.uniform(0, .2), x1)   # el de delante, casi perdido
    tabla(1, 6/9, 7/9-.01, 9.4, L-.4); tabla(1, 7/9, 8/9-.01, 8.6, L-.4); tabla(1, 1.0, 1.07, .1, 3.4, 'cPosta'); tabla(1, 1.0, 1.07, 9.8, L-.4, 'cPosta')
    for x in np.arange(.5, L-.6, 1.12):   # cuadernas
        for s in (-1, 1):
            p = [cos(x, v, s) for v in np.linspace(0, 1.18 if s < 0 else (1.0 if 2 < x < 11 else 1.1), 7)]; ps.append(rama(p, .085, .07, 6, 'madera'))
        a, b = cos(x, 1, -1), cos(x, 1, 1); ps.append(palo((x, cub(x)-.17, a[2]), (x, cub(x)-.17, b[2]), .065))
    ps.append(rama([(x, fon(x)-.05, -.15) for x in np.linspace(-.1, L-.2, 14)]+[(L+.15, y1+.75, -.15)], .13, .10, 7, 'madera'))
    for k, z in enumerate(np.arange(-1.75, 1.5, .34)):   # tablas de cubierta: su cara de arriba es la línea que se pisa
        X = [x for x in np.linspace(.05, L-.1, 30) if -man(x)-.12 < z-.0 < man(x)-.22]
        if len(X) < 3: continue
        falta = {8: (3.2, 4.6), 9: (6.8, 8.9), 1: (9., 10.)}.get(k)
        for lo, hi in ([(X[0], falta[0]), (falta[1], X[-1])] if falta else [(X[0], X[-1])]):
            q = np.linspace(lo, hi, 8); V = [(x, cub(x)-.02, zz) for zz in (z+.325, z) for x in q]; o = malla('d', V, [(i, i+1, i+9, i+8) for i in range(7)], uv=[(v[0]*.45, v[2]*.9+k*.31) for v in V], m='cMadera', suave=False); modif(o, 'SOLIDIFY', thickness=.06, offset=-1); ps.append(o)
    # espejo de popa y castillo
    ps += [cu(.12, 1.9, 3.1, .02, y0-1.05, -.15, 'cMadera'), cu(.16, .16, 3.5, .0, y0-.02, -.15, 'cPosta')]
    # palo mayor con dos vergas que se pisan (5,6 y 7,75), jirones de vela y obenques
    xm = 5.9; ps += [rama([(xm, .7, -.75), (xm+.02, 4, -.75), (xm-.05, 9.9, -.75)], .17, .09, 9, 'madera')]
    for y, w in ((5.6, 1.62), (7.75, 1.06)):
        ps += [cu(w*2, .11, .62, xm, y-.055, -.12, 'cMadera'), palo((xm-w-.25, y-.17, -.45), (xm+w+.25, y-.17, -.45), .075), palo((xm-w-.25, y-.17, .10), (xm+w+.25, y-.17, .10), .05)]
    for (y, w, h, m) in ((7.5, .95, 1.55, 11), (5.35, 1.5, 1.25, 15)):
        U, W = np.meshgrid(np.linspace(-w, w, m), np.linspace(0, 1, 8)); la = h*(.55+.45*np.abs(np.sin(U*3.1+y))); o = malla('v', np.c_[(xm+U).ravel(), (y-.1-W*la).ravel(), (-.62-.35*np.sin(W*2.6)*(1-.4*(U/w)**2)).ravel()], rejilla(m, 8), uv=np.c_[U.ravel(), W.ravel()], m='sabana'); modif(o, 'SOLIDIFY', thickness=.02, offset=0); ps.append(o)
    for x in (3.6, 8.2): ps.append(palo((x, cub(x)+.6, -1.95), (xm, 9.2, -.75), .018, 'pie'))
    ps += [palo((L-.4, y1+.55, -.15), (L+2.0, y1+1.5, -.15), .09), palo((L+1.9, y1+1.45, -.15), (xm, 9.6, -.75), .016, 'pie')]
    # carga: barriles y cajones en la bodega y sobre la cubierta, detrás del paso
    def barril(x, y, z, tumbado=False):
        pf = [(0, .30), (.18, .36), (.4, .40), (.62, .36), (.8, .30)]; b = [prim('cone', 'cMadera', vertices=14, radius1=pf[i][1], radius2=pf[i+1][1], depth=pf[i+1][0]-pf[i][0], location=P(0, (pf[i][0]+pf[i+1][0])/2, 0)) for i in range(4)]+[prim('torus', 'hierro', major_radius=q, minor_radius=.018, major_segments=16, minor_segments=5, location=P(0, h, 0)) for h, q in ((.14, .345), (.66, .345))]
        o = une(*b); uvcaja(o, .8); o.rotation_euler = (math.pi/2, 0, .3) if tumbado else (0, 0, 0); o.location = P(x, y+(.38 if tumbado else 0), z+(-.4 if tumbado else 0)); activa(o); bpy.ops.object.transform_apply(location=True, rotation=True); return o
    ps += [barril(1.6, .85, -1.0), barril(2.4, .85, -1.15), barril(9.0, 1.1, -.95, True), barril(1.2, cub(1.2), -1.25), cu(.8, .7, .7, 3.4, 1.2, -1.15, 'cMadera'), cu(.6, .5, .6, 10.7, cub(10.7)+.25, -1.0, 'cMadera')]
    o = une(*ps); o.name = 'barco'; O.append(o)
    # gaviota: cuerpo y dos alas; el sombreador las bate según |x|
    ps = [prim('uv_sphere', 'sabana', segments=10, ring_count=8, radius=.11, location=P(0, 0, 0))]; ps[0].scale = (.8, 2.6, .8); activa(ps[0]); bpy.ops.object.transform_apply(scale=True)
    ps += [prim('cone', 'oro', vertices=6, radius1=.03, radius2=.0, depth=.12, location=P(0, .01, .33), rotation=(math.pi/2, 0, 0))]
    for s in (-1, 1): ps.append(malla('a', [(0, .03, .12), (0, .03, -.12), (s*.38, .10, .15), (s*.38, .10, -.10), (s*.85, .05, -.12), (s*.70, .05, -.17)], [(0, 1, 3, 2), (2, 3, 5, 4)] if s < 0 else [(2, 3, 1, 0), (4, 5, 3, 2)], m='sabana'))
    o = une(*ps); o.name = 'gaviota'; O.append(o)
    # poste con la flecha del faro
    ps = [palo((0, -.4, 0), (.03, 1.75, 0), .07), cu(1.25, .34, .07, .18, 1.42, .07, 'cMadera'), malla('f', [(.80, 1.18, .035), (.80, 1.66, .035), (1.12, 1.42, .035), (.80, 1.18, .105), (.80, 1.66, .105), (1.12, 1.42, .105)], [(3, 5, 4), (0, 1, 2), (0, 2, 5, 3), (2, 1, 4, 5)], m='madera', suave=False), cu(.16, .34, .03, .05, 1.42, .115, 'cPosta', .01, 1), cu(.10, .12, .035, .05, 1.63, .115, 'oro', .01, 1)]
    o = une(*ps); o.name = 'cartel'; O.append(o)
    pueblo.saca(PROY+'/modelos/barco.glb', O, 1.0, .5)
