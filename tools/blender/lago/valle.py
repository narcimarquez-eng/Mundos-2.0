"""Piezas del Valle Quieto. uso: python valle.py <arco|sello|compuerta|compuerta_hoja|quemado_1|quemado_2|quemado_3|torre|aguja|losa_ola|losa_hoja|losa_muralla|losa_vidriera|salto|olla> <salida.glb>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
CUAL, SALIDA = sys.argv[1:3]; limpiar(sum(map(ord, CUAL))); r = random; P = []
pi, tau = math.pi, math.tau
def girar(o, ang, eje, en=(0, 0, 0)): o.matrix_world = Matrix.Translation(en) @ Matrix.Rotation(ang, 4, eje) @ o.matrix_world; fijar(o); return o
def mover(o, en): o.location = Vector(o.location) + Vector(en); fijar(o); return o
def dovela(mat, r0, r1, a0, a1, fondo, tosco=.03, bisel=.03, n=3):
    """Una piedra de arco, en el plano xz, entre dos radios y dos ángulos."""
    g = .012 / r0; V, C = [], []
    for y in (-fondo / 2, fondo / 2):
        for i in range(n + 1):
            a = a0 + g + (a1 - a0 - 2 * g) * i / n; V += [(math.cos(a) * r0, y, math.sin(a) * r0), (math.cos(a) * r1, y, math.sin(a) * r1)]
    m = 2 * (n + 1)
    for i in range(n): k = 2 * i; C += [(k, k + 1, k + 3, k + 2), (m + k, m + k + 2, m + k + 3, m + k + 1), (k, k + 2, m + k + 2, m + k), (k + 1, m + k + 1, m + k + 3, k + 3)]
    C += [(0, m, m + 1, 1), (2 * n, 2 * n + 1, m + 2 * n + 1, m + 2 * n)]; o = normales(objeto("dovela", mat, V, C)); aplicar(o, 'BEVEL', width=bisel, segments=1, limit_method='ANGLE'); s = r.random() * 50
    for v in o.data.vertices: v.co += v.normal * tosco * noise.noise(v.co * 1.9 + Vector((s, 0, 0)))
    return o
def piedra(c, m, mat="sillar", tosco=.05, bisel=.035): return cubo(mat, c, m, bisel, tosco, 2)
def ensarta(objs):
    for o in objs: P.append(o)
def runas(R, y, a0, a1, n, lado):
    """Trazos grabados que se encienden, repartidos por un arco."""
    for i in range(n):
        a = a0 + (a1 - a0) * (i + .5) / n; c = Vector((math.cos(a) * R, y, math.sin(a) * R)); u, t = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
        F = [[(-1, -.7), (1, -.7)], [(-1, 0), (0, .6), (1, 0)], [(0, -.6), (0, .7)], [(-1, .7), (.2, .1), (-1, -.5)], [(1, .6), (-1, .6), (1, -.5)]]
        for trazo in r.sample(F, 2): P.append(barrer("runa", [c + u * p * .085 + t * q * .075 for p, q in trazo], [(-.011, -.012), (-.011, .012), (.011, .012), (.011, -.012)], arriba=Vector((0, 1, 0))))
if CUAL == "arco":
    for s in (-1, 1):
        z = -.4
        for h in (.75, .52, .60, .48): P.append(piedra((s * 1.98 + r.uniform(-.03, .03), r.uniform(-.03, .03), z + h / 2), (.82 + r.uniform(-.05, .07), .92 + r.uniform(-.05, .05), h - .015))); z += h
        P.append(piedra((s * 1.98, 0, z + .09), (1.02, 1.08, .19), "talla", .02)); Z = z + .18
    n = 11
    for i in range(n):
        if i == 7: continue                                                                       # falta una: por ahí asoma el cielo
        a = i / n * pi; k = .10 if i == n // 2 else 0; o = dovela("talla" if k else "sillar", 1.58 - k * .6, 2.36 + k * 1.6 + r.uniform(-.03, .05), a, a + pi / n, .80 + k, .035); P.append(mover(o, (0, 0, Z)))
    for lado in (-1, 1):
        b = len(P); runas(1.97, lado * .415, .12, pi * .62, 7, lado); runas(1.97, lado * .415, pi * .75, pi * .97, 2, lado)
        for o in P[b:]: mover(o, (0, 0, Z))
    P.append(torno("sillar", [(3.05, -.5), (3.05, .02), (2.98, .09), (2.2, .10), (0, .10)][:4] + [(.02, .10)], 26))
    P.append(torno("sillar", [(2.55, .05), (2.55, .20), (2.49, .26), (.02, .27)], 26))
    for v in P[-1].data.vertices: v.co.z += .02 * noise.noise(v.co * 2)
    for (x, y, k) in ((2.75, -1.7, .42), (3.2, -.9, .26), (-2.9, 1.5, .3)): P.append(girar(piedra((0, 0, 0), (k * 1.5, k, k * .9), "sillar", .09), r.random() * 3, 'Z', (x, y, .1 + k * .3)))      # la que falta, y sus trozos
elif CUAL == "sello":
    for R, z0, z1 in ((1.55, -.4, .16), (1.18, .1, .38), (.86, .3, .60)): P.append(torno("talla", [(R, z0), (R, z1 - .06), (R - .05, z1), (.02, z1 + .005)], 30))
    for v in [v for o in P for v in o.data.vertices]: v.co += Vector((v.co.x, v.co.y, 0)) * .018 * noise.noise(v.co * 3)
    cz = 1.86; P.append(piedra((0, 0, .74), (.95, .42, .36), "talla", .02))
    for i in range(16): P.append(mover(dovela("talla", 1.02, 1.24, i / 16 * tau, (i + 1) / 16 * tau, .34, .012, .02, 2), (0, 0, cz)))
    for i in range(4):          # cuatro pétalos de tracería, uno por héroe
        a = pi / 4 + i * pi / 2; c = (math.cos(a) * .565, 0, cz + math.sin(a) * .565)
        P.append(barrer("talla", [(c[0] + .40 * math.cos(t / 22 * tau), 0, c[2] + .40 * math.sin(t / 22 * tau)) for t in range(22)], [(-.045, -.10), (-.045, .10), (.02, .13), (.055, .10), (.055, -.10), (.02, -.13)], cerrado=True, arriba=Vector((0, 1, 0))))
        for lado in (-1, 1): P.append(barrer("runa", [(c[0] + .30 * math.cos(t / 20 * tau), lado * .035, c[2] + .30 * math.sin(t / 20 * tau)) for t in range(20)], redondo(.016, 5), cerrado=True, arriba=Vector((0, 1, 0))))
    P.append(barrer("bronce", [(.17 * math.cos(t / 20 * tau), 0, cz + .17 * math.sin(t / 20 * tau)) for t in range(20)], redondo(.045, 8, 2.2), cerrado=True, arriba=Vector((0, 1, 0))))
    b = len(P); runas(1.13, -.176, 0, tau, 12, -1); runas(1.13, .176, 0, tau, 12, 1)
    for o in P[b:]: mover(o, (0, 0, cz))
elif CUAL == "compuerta":
    for s in (-1, 1):
        P.append(cubo("madera", (s * 1.05, 0, .75), (.24, .26, 3.5), .02, .02, 2)); P.append(madera((s * 1.05, .95, -.5), (s * 1.05, .12, 1.35), .07, tramos=6)); P.append(madera((s * 1.05, -.95, -.5), (s * 1.05, -.12, 1.35), .07, tramos=6))
        for z in (.35, 1.9): P.append(cubo("hierro", (s * 1.05, 0, z), (.265, .285, .07), .008))
        P.append(piedra((s * 1.55, 0, -.25), (.85, .95, 1.1), "piedra", .08))
    P.append(cubo("madera", (0, 0, 2.42), (2.7, .30, .24), .025, .02, 2)); P.append(cubo("madera", (0, 0, 1.72), (1.9, .10, .16), .015, .01, 2))
    n = 60; P.append(barrer("hierro", [(.052 * math.cos(i / 8 * tau), .052 * math.sin(i / 8 * tau), 1.45 + 1.75 * i / n) for i in range(n + 1)], redondo(.014, 4), arriba=Vector((0, 1, 0)))); P.append(torno("hierro", [(.045, 1.3), (.045, 3.25), (.02, 3.27)], 8))
    c = 2.86; P.append(barrer("hierro", [(.46 * math.cos(i / 26 * tau), .46 * math.sin(i / 26 * tau), c) for i in range(26)], redondo(.032, 7), cerrado=True)); P.append(torno("hierro", [(.10, c - .07), (.12, c - .03), (.12, c + .04), (.06, c + .08)], 12))
    for i in range(5): a = i / 5 * tau; P.append(barrer("hierro", [(0, 0, c), (.25 * math.cos(a), .25 * math.sin(a), c), (.46 * math.cos(a), .46 * math.sin(a), c)], redondo(.022, 6)))
    P.append(torno("hierro", [(.13, 2.54), (.13, 2.60), (.09, 2.66), (.09, 2.75)], 12))
elif CUAL == "compuerta_hoja":
    x = -.86
    while x < .85: w = r.uniform(.20, .27); w = min(w, .87 - x); P.append(cubo("madera", (x + w / 2, r.uniform(-.008, .008), .30 + r.uniform(-.02, .02)), (w - .012, .075, 1.75), .010, .012, 2)); x += w
    for z in (-.25, .35, .95): P.append(cubo("madera", (0, -.065, z), (1.70, .06, .15), .012, .010, 2)); [P.append(torno("hierro", [(.028, 0), (.022, .014), (.004, .018)], 7)) or girar(P[-1], pi / 2, 'X', (q, -.096, z)) for q in (-.7, -.35, 0, .35, .7)]
    P.append(cubo("hierro", (0, 0, 1.15), (.16, .13, .22), .012))
elif CUAL.startswith("quemado"):
    q = int(CUAL[-1]); H = (7.2, 5.4, 3.0)[q - 1]
    def rama(a, d, L, R, nivel):
        n = max(3, int(L / .55)); cam = [Vector(a)]; dd = Vector(d).normalized(); s = r.random() * 99
        for i in range(n):
            dd = (dd + Vector((noise.noise((s, i * .6, 0)), noise.noise((s, i * .6, 7)), noise.noise((s, i * .6, 13)) * .5 + (.10 if nivel else .04))) * (.34 if nivel else .10)).normalized(); cam.append(cam[-1] + dd * L / n)
        lados = (11, 6, 4)[nivel]; o = barrer("carbon", cam, redondo(1, lados)); m = lados
        for i, c in enumerate(cam):
            t = i / (len(cam) - 1); k = R * (1 - t * (.62 if nivel == 0 else .85)) * (1.0 + (.9 * math.exp(-i * 1.1) if nivel == 0 else 0))
            for j in range(m): v = o.data.vertices[i * m + j]; v.co = c + (v.co - c) * k * (1 + .30 * noise.noise(Vector((j * 1.7, i * .7, s))) * (nivel == 0))
        P.append(o)
        if nivel < 2:
            for i in range((9 if q == 1 else 6 if q == 2 else 2) if nivel == 0 else 3):
                t = r.uniform(.38 if nivel == 0 else .3, .96); k = min(int(t * n), n - 1); c = cam[k].lerp(cam[k + 1], t * n - k); g = r.random() * tau
                e = (Vector((math.cos(g), math.sin(g), r.uniform(.25, .8))) + dd * .3) if nivel == 0 else (dd + Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.2, .8))) * .9)
                rama(c, e, L * (r.uniform(.22, .40) if nivel == 0 else r.uniform(.3, .5)) * (1.25 - .6 * t), R * (1 - t * .6) * (.42 if nivel == 0 else .5), nivel + 1)
    rama((0, 0, -.35), (.06, .03, 1), H, (.33, .27, .36)[q - 1], 0)
    for i in range(5): g = i * 1.257 + r.random(); P.append(barrer("carbon", [(0, 0, .35), (.32 * math.cos(g), .32 * math.sin(g), .10), (.75 * math.cos(g + .2), .75 * math.sin(g + .2), -.12)], redondo(.10, 6)))
    if q > 1:                    # tronchado: la punta queda astillada
        c = max((v.co for v in P[0].data.vertices), key=lambda v: v.z).copy()
        for i in range(7): g = i / 7 * tau; P.append(barrer("madera", [c + Vector((.05 * math.cos(g), .05 * math.sin(g), -.15)), c + Vector((.07 * math.cos(g), .07 * math.sin(g), r.uniform(.12, .45)))], redondo(.022, 4)))
elif CUAL == "torre":
    H = 19.0; hil = 30; n = 26; V, C = [], []                       # el fuste: sillares a hiladas, con su talud y sus huecos
    perfil = [(4.55, -1.5), (4.50, .5), (4.05, 1.5), (3.72, 3.0), (3.45, 7.0), (3.25, 13.0), (3.15, 17.6), (3.30, 17.9)]
    fuste = torno("piedra", [tuple(a + (b - a) * t / 6 for a, b in zip(p, q)) for p, q in zip(perfil, perfil[1:]) for t in range(6)] + [perfil[-1]], 40); normales(fuste); P.append(fuste)
    for z, R in ((1.5, 4.12), (7.0, 3.55), (13.0, 3.34)): P.append(torno("trim", [(R, z - .13), (R + .13, z - .06), (R + .13, z + .08), (R - .1, z + .16)], 40))
    for i in range(20):          # ménsulas y matacán
        a = i / 20 * tau; o = cubo("trim", (0, 0, 0), (.62, .34, .55), .05); girar(o, a, 'Z', (math.cos(a) * 3.42, math.sin(a) * 3.42, 17.75)); P.append(o)
    P.append(torno("piedra", [(3.80, 18.0), (3.84, 18.1), (3.84, 18.75), (3.62, 18.8), (3.55, 18.45), (.05, 18.45)], 40))
    for i in range(14): a = i / 14 * tau; o = cubo("piedra", (0, 0, 0), (.30, .92, .72), .04, .02, 2); girar(o, a, 'Z', (math.cos(a) * 3.70, math.sin(a) * 3.70, 19.08)); P.append(o)
    for i in range(8):           # la linterna: ocho columnas y una cubierta en punta
        a = (i + .5) / 8 * tau; P.append(torno("trim", [(.22, 18.4), (.22, 18.6), (.15, 18.68), (.14, 21.2), (.22, 21.32), (.22, 21.5)], 10, (math.cos(a) * 2.05, math.sin(a) * 2.05, 0)))
    P.append(torno("trim", [(2.02, 21.45), (2.40, 21.5), (2.42, 21.78), (2.0, 21.8)], 32, tapas=False)); P.append(torno("pizarra", [(2.66, 21.62), (2.60, 21.72), (1.55, 23.6), (.62, 25.5), (.10, 27.2), (.02, 27.25)], 24))
    P.append(torno("bronce", [(.10, 27.1), (.16, 27.3), (.05, 27.45), (.04, 28.3), (.01, 28.5)], 8)); P.append(torno("luz_torre", [(.10, 18.7), (.62, 19.2), (.80, 19.9), (.62, 20.6), (.10, 21.1)], 12)); P.append(torno("bronce", [(.9, 18.4), (.9, 18.55), (.3, 18.7), (.2, 18.8)], 16))
    cz = 15.0; y = -3.30         # la esfera del reloj, al sur
    P.append(girar(torno("revoco", [(1.62, 0), (1.62, .16), (.02, .20)], 40), pi / 2, 'X', (0, y + .12, cz)))
    P.append(barrer("bronce", [(1.66 * math.cos(t / 44 * tau), y - .06, cz + 1.66 * math.sin(t / 44 * tau)) for t in range(44)], [(-.09, -.12), (-.09, .10), (.02, .16), (.09, .10), (.09, -.12)], cerrado=True, arriba=Vector((0, 1, 0))))
    for i in range(12): a = i / 12 * tau; L = .30 if i % 3 == 0 else .18; P.append(barrer("bronce", [(math.sin(a) * (1.46 - L), y - .09, cz + math.cos(a) * (1.46 - L)), (math.sin(a) * 1.46, y - .09, cz + math.cos(a) * 1.46)], [(-.035, -.02), (-.035, .02), (.035, .02), (.035, -.02)], arriba=Vector((0, 1, 0))))
    for i in range(7): P.append(mover(dovela("trim", 1.05, 1.42, i / 7 * pi, (i + 1) / 7 * pi, .7, .012, .03, 2), (0, -4.10, 2.35)))      # la puerta
    for s in (-1, 1):
        for z in (.30, .95, 1.60, 2.10): P.append(piedra((s * 1.24, -4.12, z), (.40 + .06 * (int(z * 3) % 2), .74, .62 if z < 2 else .46), "trim", .015))
    P.append(cubo("madera", (0, -4.02, 1.15), (2.12, .10, 2.5), .01)); P.append(girar(torno("madera", [(1.06, 0), (1.06, .10), (.02, .10)], 28), pi / 2, 'X', (0, -3.97, 2.35)))
    for z in (.7, 1.75, 2.6): P.append(cubo("hierro", (0, -4.09, z), (1.9, .05, .10), .01))
    for i in range(3): P.append(piedra((0, -4.6 - i * .42, .20 - i * .22), (2.9 + i * .5, .9, .30), "piedra", .02))
    for a, z in ((-.9, 5.0), (.8, 9.5), (2.2, 6.0), (-2.4, 10.8), (3.6, 4.2), (pi / 2, 12.0)):       # saeteras
        R = 3.62 - .03 * z; o = cubo("mOscuro", (0, 0, 0), (.30, .22, 1.35), .01); girar(o, a, 'Z', (math.cos(a) * R, math.sin(a) * R, z)); P.append(o)
        for s in (-1, 1): o = cubo("trim", (0, s * .22, 0), (.40, .20, 1.6), .03); girar(o, a, 'Z', (math.cos(a) * R, math.sin(a) * R, z)); P.append(o)
elif CUAL == "aguja":
    for a, L, w in ((0, 1.28, .075), (.0, .85, .11)):
        b = -.35 if L < 1 else -.12; pts = [(-w * .5, -.25), (-w, L * .55), (0, L), (w, L * .55), (w * .5, -.25)]; V = [(x, y, z) for y in (b - .02, b + .02) for x, z in pts]; k = 5
        o = normales(objeto("aguja", "hierro", V, [tuple(range(k)), tuple(reversed(range(k, 2 * k)))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)], False)); P.append(o)
    P = P[:1]
elif CUAL.startswith("losa"):
    P.append(torno("talla", [(1.05, -.3), (1.05, .05), (.99, .11), (.90, .11), (.88, .08), (.02, .08)], 40)); P.append(barrer("bronce", [(.93 * math.cos(t / 40 * tau), .93 * math.sin(t / 40 * tau), .105) for t in range(40)], redondo(.018, 6), cerrado=True)); T = []
    f = lambda pts, R=.026: T.append(barrer("bronce", [(x, y, .088) for x, y in pts], redondo(R, 6, .8)))
    e = CUAL[5:]
    if e == "ola":
        for k in range(3): f([(-.62 + t / 26 * 1.24, .30 - k * .30 + .10 * math.sin(t / 26 * tau * 2 + k)) for t in range(27)])
    elif e == "hoja":
        f([(0, -.62), (0, .60)]); [f([(s * .42 * math.sin(t / 14 * pi) ** .8, -.42 + t / 14 * 1.02) for t in range(15)]) for s in (-1, 1)]; [f([(0, -.25 + k * .2), (s * (.33 - .05 * k), -.08 + k * .2)], .016) for k in range(4) for s in (-1, 1)]
    elif e == "muralla":
        f([(-.60, -.42), (-.60, .12), (-.60, .36), (-.36, .36), (-.36, .14), (-.12, .14), (-.12, .36), (.12, .36), (.12, .14), (.36, .14), (.36, .36), (.60, .36), (.60, -.42)]); f([(-.70, -.42), (.70, -.42)]); f([(.17 * math.cos(pi - t / 10 * pi), -.18 + .17 * math.sin(t / 10 * pi)) for t in range(11)]); f([(-.17, -.42), (-.17, -.18)]); f([(.17, -.42), (.17, -.18)])
    else:
        f([(.60 * math.cos(t / 36 * tau), .60 * math.sin(t / 36 * tau)) for t in range(37)]); f([(.17 * math.cos(t / 20 * tau), .17 * math.sin(t / 20 * tau)) for t in range(21)]); [f([(.17 * math.cos(k / 8 * tau), .17 * math.sin(k / 8 * tau)), (.60 * math.cos(k / 8 * tau), .60 * math.sin(k / 8 * tau))], .018) for k in range(8)]
    ensarta(T)
elif CUAL == "salto":
    nx, nz = 14, 26; V, UV = [], []; H = 13.2
    for k in range(nz + 1):      # la lámina: resbala por el labio y cae separándose de la pared
        t = k / nz; z = H * (1 - t) if t > .06 else H; y = 2.2 - 2.0 * min(1, t / .06) - 2.3 * math.sqrt(max(0, t - .06)); w = 2.7 + .95 * t
        for i in range(nx + 1):
            u = i / nx * 2 - 1; g = .30 * noise.noise((u * 3.1, z * .22, 2)) + .16 * noise.noise((u * 7.3, z * .5, 5)); V.append((u * w + .12 * noise.noise((z * .6, u, 1)), y + g * min(1, t * 6) + .35 * u * u, z - .10)); UV.append(((u + 1) * w * .5, H * 1.1 * t))
    m = nx + 1; o = objeto("lamina", "cascada", V, [(k * m + i, k * m + i + 1, (k + 1) * m + i + 1, (k + 1) * m + i) for k in range(nz) for i in range(nx)])
    uv = o.data.uv_layers.new(name="UV"); [setattr(uv.data[l.index], "uv", UV[l.vertex_index]) for l in o.data.loops]; o["uv"] = 1; P.append(o)
    def pena(c, m):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=(0, 0, 0)); o = bpy.context.object; s = r.random() * 60
        for v in o.data.vertices:
            p = v.co.copy(); f = 1 + .34 * noise.noise(p * 1.1 + Vector((s, 0, 0))) + .16 * noise.noise(p * 2.7 + Vector((0, s, 0))); q = p * f; q = Vector([round(a * 3.2) / 3.2 * .45 + a * .55 for a in q]); v.co = (q.x * m[0], q.y * m[1], q.z * m[2])
        o.data.materials.append(material("pena")); [setattr(f, "use_smooth", True) for f in o.data.polygons]; mover(o, c); return o
    for c, k in (((-4.0, 1.3, 10.6), (1.6, 1.9, 3.0)), ((4.1, 1.2, 10.8), (1.7, 1.9, 3.1)), ((-4.7, .9, 5.2), (1.7, 1.8, 3.6)), ((4.9, .8, 4.8), (1.8, 1.9, 3.7)), ((-4.6, -.6, .6), (1.9, 1.6, 1.5)), ((4.9, -.9, .5), (2.1, 1.7, 1.4)), ((0, 2.6, 6.0), (4.6, 1.8, 6.6)), ((-1.6, -3.2, -.1), (1.0, .8, .7)), ((2.4, -3.8, -.2), (1.2, .9, .8))): P.append(pena(c, k))
elif CUAL == "olla":
    for i in range(3): a = i / 3 * tau + .4; P.append(madera((math.cos(a) * .85, math.sin(a) * .85, -.1), (math.cos(a) * -.05, math.sin(a) * -.05, 1.75), .032, tramos=7))
    P.append(torno("hierro", curva([(.05, .46), (.26, .50), (.36, .64), (.36, .82), (.31, .92), (.35, .95), (.33, .965), (.29, .92)], 3), 22, tapas=False)); P.append(torno("sopa", [(.315, .86), (.20, .868), (.01, .87)], 18))
    P.append(barrer("hierro", [(.33 * math.cos(t / 12 * pi), 0, .92 + .42 * math.sin(t / 12 * pi)) for t in range(13)], redondo(.012, 5), arriba=Vector((0, 1, 0)))); P.append(barrer("hierro", [(0, 0, 1.33), (0, 0, 1.70)], redondo(.012, 5), arriba=Vector((0, 1, 0))))
    P.append(barrer("madera", [(.10, .05, .80), (.26, .10, 1.18)], redondo(.016, 6), arriba=Vector((0, 1, 0))))
    for i in range(10): a = i / 10 * tau; k = r.uniform(.13, .19); P.append(girar(piedra((0, 0, 0), (k * 1.7, k * 1.2, k * 1.3), "piedra", .04, .03), a + r.random(), 'Z', (math.cos(a) * .62, math.sin(a) * .62, .03)))
    for i in range(5): a = i / 5 * tau; P.append(madera((math.cos(a) * .42, math.sin(a) * .42, .04), (math.cos(a + 2.7) * .16, math.sin(a + 2.7) * .16, .20), .045, tramos=4))
    P.append(torno("brasa", [(.30, .0), (.22, .05), (.02, .08)], 12))
TOPE = {"arco": 6500, "sello": 7000, "torre": 13000, "salto": 7000, "compuerta": 4200, "compuerta_hoja": 1600, "quemado_1": 2600, "quemado_2": 1900, "quemado_3": 1100, "olla": 3200}.get(CUAL, 2600)
o = unir(P, CUAL); aligerar(o, TOPE); sombrear(o, {"torre": 1.6, "salto": 2.2, "arco": .9}.get(CUAL, .4), 40, .35 if CUAL == "salto" else .65); guardar(o, SALIDA)
