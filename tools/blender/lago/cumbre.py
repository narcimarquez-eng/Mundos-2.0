"""Piezas de La Cumbre. uso: python cumbre.py <relicario|monton|puente|balanza|balanza_brazo|balanza_plato|pesa|prision|aro_sello> <salida.glb>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
CUAL, SALIDA = sys.argv[1:3]; limpiar(sum(map(ord, CUAL))); r = random; P = []; TOPE = 3000; pi, tau = math.pi, math.tau
def mover(o, en): o.location = Vector(o.location) + Vector(en); fijar(o); return o
def girar(o, ang, eje, en=(0, 0, 0)): o.matrix_world = Matrix.Translation(en) @ Matrix.Rotation(ang, 4, eje) @ o.matrix_world; fijar(o); return o
def pon(o): P.append(o); return o
def piedra(c, m, mat="sillar", tosco=.03, bisel=.03, corte=1): return pon(cubo(mat, c, m, bisel, tosco, corte))
def tira(mat, cam, sec, cerrado=False, arriba=(0, 1, 0)): return pon(barrer(mat, cam, sec, cerrado, Vector(arriba)))
def rect(a, b): return [(-a, -b), (-a, b), (a, b), (a, -b)]
def aro(mat, c, R, g, n=16, eje=None, ang=0, sec=6):
    o = barrer(mat, [(R * math.cos(i / n * tau), R * math.sin(i / n * tau), 0) for i in range(n)], redondo(g, sec), True)
    return pon(mover(girar(o, ang, eje) if eje else o, c))
def ojiva(a, h, n=6):
    R = 2 * a * .92; cx = R - a; t = math.acos(cx / R); izq = [(cx - R * math.cos(t * i / n), h + R * math.sin(t * i / n)) for i in range(n + 1)]
    return izq + [(-x, z) for x, z in reversed(izq[:-1])]
def runa(c, u, t, k=.08, g=.012):
    c, u, t = Vector(c), Vector(u), Vector(t); F = [[(-1, -.7), (1, -.7)], [(-1, 0), (0, .6), (1, 0)], [(0, -.6), (0, .7)], [(-1, .7), (.2, .1), (-1, -.5)], [(1, .6), (-1, .6), (1, -.5)]]
    for z in r.sample(F, 2): tira("runa", [c + u * p * k + t * q * k for p, q in z], rect(g, g), arriba=u.cross(t))
def cosa(q, c, k=1.0, giro=0.0, tumba=0.0):
    """Una de las cosas que guarda."""
    L = []; V = r.choice(("vaso_ambar", "vaso_azul"))
    if q == "tarro": L = [torno(V, [(.11, 0), (.17, .08), (.17, .30), (.08, .40), (.09, .46)], 12), torno("corcho", [(.075, .43), (.075, .52)], 8)]
    elif q == "libros":
        z = 0
        for i in range(r.randint(2, 4)): h = r.uniform(.06, .11); L.append(girar(cubo(r.choice(("madera", "bronce", "madera")), (0, 0, z + h / 2), (.40, .30, h), .012), r.uniform(-.3, .3), 'Z')); L.append(cubo("papel", (.01, 0, z + h / 2), (.37, .31, h * .7), .004)); z += h
    elif q == "campana": L = [torno("bronce", curva([(.20, 0), (.17, .10), (.13, .24), (.05, .32), (.03, .38)], 2), 14)]
    elif q == "farol": L = [torno("hierro", [(.13, 0), (.13, .05)], 6), torno("vaso_ambar", [(.09, .05), (.11, .2), (.08, .34)], 8), torno("hierro", [(.14, .34), (.03, .48)], 6)]
    elif q == "jaula": L = [torno("madera", [(.17, 0), (.17, .04)], 12)] + [barrer("bronce", [(math.cos(a) * .16, math.sin(a) * .16, .03), (math.cos(a) * .16, math.sin(a) * .16, .30), (math.cos(a) * .07, math.sin(a) * .07, .44), (0, 0, .47)], redondo(.009, 4)) for a in [i / 8 * tau for i in range(8)]]
    elif q == "reloj": L = [cubo("madera", (0, 0, .26), (.32, .18, .52), .02), girar(torno("papel", [(.12, 0), (.12, .02)], 14), pi / 2, 'X', (0, -.09, .32))]
    elif q == "caracola": L = [torno("papel", curva([(.02, 0), (.15, .08), (.12, .18), (.08, .24), (.05, .31), (.01, .38)], 2), 10)]
    elif q == "silla":
        L = [madera((x, y, 0), (x, y, .9 if y > 0 else .45), .025) for x in (-.2, .2) for y in (-.2, .2)] + [cubo("madera", (0, 0, .46), (.46, .46, .05), .01), cubo("madera", (0, .2, .82), (.44, .04, .14), .01)]
    elif q == "remo": L = [madera((0, 0, 0), (0, 0, 2.0), .03), cubo("madera", (0, 0, 2.2), (.17, .035, .6), .015)]
    elif q == "yelmo": L = [torno("hierro", curva([(.17, 0), (.18, .16), (.14, .30), (.01, .36)], 2), 14)]
    elif q == "rueda": L = [barrer("madera", [(.5 * math.cos(i / 16 * tau), 0, .5 + .5 * math.sin(i / 16 * tau)) for i in range(16)], rect(.045, .045), True, Vector((0, 1, 0)))] + [madera((0, 0, .5), (.48 * math.cos(a), 0, .5 + .48 * math.sin(a)), .02) for a in [i / 6 * tau for i in range(6)]]
    for o in L:
        for v in o.data.vertices: v.co *= k
        if tumba: girar(o, tumba, 'X')
        girar(o, giro, 'Z', c); P.append(o)

if CUAL == "relicario":                    # estantería de piedra: tres por tres huecos, y en cada uno algo de alguien
    piedra((0, 0, -.05), (3.5, 1.15, .5), tosco=.02)
    for x in (-1.62, -.54, .54, 1.62): piedra((x, 0, 2.2), (.20, .86, 4.2), "talla", .015, .025, 2)
    for i in range(4): piedra((0, 0, .24 + i * 1.33), (3.42, .96, .15), "talla" if i in (0, 3) else "sillar", .012, .025, 2); piedra((0, -.50, .24 + i * 1.33), (3.36, .05, .07), "bronce", 0, .015)
    piedra((0, .40, 2.2), (3.3, .12, 4.1), "sillar_viejo", .02, .02, 2); piedra((0, 0, 4.46), (3.0, .8, .3), tosco=.03); piedra((0, 0, 4.72), (1.7, .6, .28), "talla", .02)
    for a in range(3):
        for b in range(3):
            x, z = (a - 1) * 1.08, .33 + b * 1.33; tira("talla", [(x + p, -.40, z + q) for p, q in [(-.42, 0)] + ojiva(.42, .55, 4) + [(.42, 0)]], rect(.045, .04))
            for q, d in zip(r.sample(["tarro", "libros", "campana", "farol", "jaula", "reloj", "caracola", "yelmo", "tarro"], 2), (-.20, .20)): cosa(q, (x + d, r.uniform(-.12, .08), z), r.uniform(1.0, 1.35), r.uniform(-.5, .5))
    for i in range(3): runa(((i - 1) * .55, -.42, 4.47), (1, 0, 0), (0, 0, 1), .10)
    TOPE = 3800
elif CUAL == "monton":                     # lo que ya no cabe en las estanterías
    for i in range(34):
        a = r.random() * tau; d = r.random() ** .7 * 1.9; h = max(0, 1.15 * (1 - (d / 2.0) ** 1.4)) + r.uniform(-.1, .05); cosa(r.choice(("tarro", "libros", "campana", "farol", "jaula", "reloj", "yelmo", "silla", "rueda", "libros", "caracola")), (math.cos(a) * d, math.sin(a) * d * .8, h), r.uniform(1.0, 1.5), r.random() * tau, r.uniform(-1.2, 1.2) if r.random() < .6 else 0)
    for i in range(3): cosa("remo", (r.uniform(-.8, .8), r.uniform(-.3, .5), .1), 1.0, r.random() * 6, r.uniform(-.5, .5))
    o = objeto("lecho", "bronce", [(0, 0, 1.05)] + [(math.cos(i / 20 * tau) * R * (1 + .2 * noise.noise((i, R, 0))), math.sin(i / 20 * tau) * R * .8, h) for R, h in ((1.0, .75), (1.7, .18), (2.0, -.15)) for i in range(20)], [(0, 1 + i, 1 + (i + 1) % 20) for i in range(20)] + [(1 + k * 20 + i, 21 + k * 20 + i, 21 + k * 20 + (i + 1) % 20, 1 + k * 20 + (i + 1) % 20) for k in range(2) for i in range(20)]); pon(normales(o)); TOPE = 5200
elif CUAL == "puente":                     # tramo de 6 m de ancho por 12 de largo, de losas
    for j in range(12):
        x = -2.8
        for w in (lambda a, b: (a, b - a, 5.6 - b))(r.uniform(1.4, 2.2), r.uniform(3.4, 4.3)): piedra((x + w / 2, -5.5 + j, -.17), (w - .02, .98, .34), "sillar_viejo" if r.random() < .3 else "sillar", .015); x += w
    for s in (-1, 1):
        for j in range(4): piedra((s * 2.95, -4.5 + j * 3, .12), (.36, 2.98, .72), "talla", .02, .04)
        for j in range(5): piedra((s * 2.95, -6 + j * 3, .42), (.46, .46, 1.0), "sillar", .015); pon(mover(torno("bronce", [(.02, 0), (.16, .05), (.20, .16), (.12, .28), (.01, .36)], 10), (s * 2.95, -6 + j * 3, .92)))
        tira("bronce", [(s * 1.9, -6 + i, -.45 - .9 * math.sin(pi * i / 12)) for i in range(13)], rect(.14, .10), arriba=(1, 0, 0))
        for i in range(1, 12, 2): tira("hierro", [(s * 1.9, -6 + i, -.3), (s * 1.9, -6 + i, -.45 - .9 * math.sin(pi * i / 12))], redondo(.05, 6), arriba=(1, 0, 0))
    TOPE = 3000
elif CUAL == "balanza":                    # el pie: columna de bronce sobre tres gradas. El eje queda a 4,2 m
    for R, a, b in ((1.7, -.3, .18), (1.35, .1, .36), (1.0, .3, .56)): pon(torno("talla", [(R, a), (R, b - .05), (R - .05, b), (.02, b)], 24))
    pon(torno("bronce", curva([(.62, .55), (.55, .70), (.30, .85), (.24, 1.1), (.28, 1.3), (.20, 1.5), (.17, 3.3), (.26, 3.5), (.20, 3.65)], 3), 18))
    for s in (-1, 1): piedra((s * .17, 0, 3.98), (.09, .30, .85), "bronce", 0, .02)
    pon(mover(girar(torno("hierro", [(.10, -.28), (.10, .28)], 14), pi / 2, 'Y'), (0, 0, 4.2)))
    for i in range(12): a = i / 12 * tau; runa((math.cos(a) * 1.355, math.sin(a) * 1.355, .24), (-math.sin(a), math.cos(a), 0), (0, 0, 1), .08)
    TOPE = 2600
elif CUAL == "balanza_brazo":              # el astil, con el fiel; el eje en el origen y los ganchos a 2,3 m
    for s in (-1, 1):
        tira("bronce", [(0, 0, .05), (s * .7, 0, .16), (s * 1.5, 0, .14), (s * 2.1, 0, .02), (s * 2.3, 0, -.10)], rect(.085, .06)); aro("bronce", (s * 2.3, 0, -.17), .09, .025, 12, 'X', pi / 2)
        tira("bronce", [(s * .35, 0, .10), (s * .7, 0, -.10), (s * 1.1, 0, .13)], redondo(.03, 6))
    pon(girar(torno("bronce", [(.24, -.07), (.26, 0), (.24, .07)], 18), pi / 2, 'X')); tira("hierro", [(0, 0, .2), (0, 0, 1.05)], redondo(.03, 6), arriba=(0, 1, 0)); pon(torno("bronce", [(.02, 1.0), (.09, 1.08), (.01, 1.3)], 8)); TOPE = 1400
elif CUAL == "balanza_plato":              # cuelga del origen: tres cadenas y el plato, 2,6 m más abajo
    for i in range(3):
        a = i / 3 * tau + .5; A, B = Vector((0, 0, -.05)), Vector((math.cos(a) * .98, math.sin(a) * .98, -2.5)); n = 15
        for k in range(n): p, q = A.lerp(B, k / n), A.lerp(B, (k + 1) / n); u = (q - p).normalized(); v = (u.cross(Vector((-u.y, u.x, 0))) if k % 2 else Vector((-u.y, u.x, 0))).normalized(); c = (p + q) / 2; L = (q - p).length * .62; tira("hierro", [c + u * L * math.cos(t) + v * .045 * math.sin(t) for t in [j / 8 * tau for j in range(8)]], redondo(.014, 4), True, tuple(u.cross(v)))
    pon(torno("bronce", curva([(.02, -2.74), (.55, -2.72), (.90, -2.60), (1.05, -2.45), (1.09, -2.43), (1.05, -2.40), (.88, -2.54), (.50, -2.64), (.02, -2.66)], 2), 28, tapas=False)); TOPE = 2400
elif CUAL == "pesa":
    pon(torno("bronce", curva([(.24, 0), (.27, .04), (.27, .10), (.22, .14), (.20, .36), (.25, .42), (.25, .48), (.12, .54), (.07, .60)], 2), 20)); aro("bronce", (0, 0, .70), .11, .028, 14, 'X', pi / 2)
    for i in range(6): a = i / 6 * tau; runa((math.cos(a) * .212, math.sin(a) * .212, .25), (-math.sin(a), math.cos(a), 0), (0, 0, 1), .06, .009)
    TOPE = 900
elif CUAL == "prision":                    # cristal que se cierra alrededor de alguien
    for i in range(11):
        a = i / 11 * tau + r.uniform(-.1, .1); k = r.uniform(1.7, 2.9); R = r.uniform(.15, .24); o = torno("cristal_umbra", [(R * .6, 0), (R, k * .3), (R * .8, k * .75), (.01, k)], 6); [setattr(p, 'use_smooth', False) for p in o.data.polygons]; girar(o, -r.uniform(.02, .16), 'Y'); pon(girar(o, a, 'Z', (math.cos(a) * .95, math.sin(a) * .95, -.1)))
    for i in range(12): a = r.random() * tau; k = r.uniform(.3, .8); o = torno("cristal_umbra", [(.05, 0), (.08, k * .3), (.01, k)], 5); girar(o, r.uniform(.3, .9), 'Y'); pon(girar(o, a, 'Z', (math.cos(a) * 1.1, math.sin(a) * 1.1, -.05)))
    TOPE = 1200
elif CUAL == "aro_sello":                  # un doceavo de un aro de 21 m de radio, con el sello de un guardián en medio; de canto, mirando a -Y
    R0 = 21; n = 5
    for i in range(n):
        a = (i + .5 - n / 2) / n * tau / 12; o = cubo("sillar_viejo" if i % 2 else "sillar", (0, 0, 0), (2.10, 1.6, 2.4 + r.uniform(-.25, .25)), .08, .10, 2); pon(girar(o, -a, 'Y', (math.sin(a) * R0, 0, math.cos(a) * R0)))
    for q in (-1.3, 1.3): tira("bronce", [(math.sin(a) * (R0 + q), 0, math.cos(a) * (R0 + q)) for a in [(i / 8 - .5) * tau / 12 * .97 for i in range(9)]], rect(.12, .9), arriba=(0, 1, 0))
    o = torno("bronce", [(1.05, -.15), (1.12, 0), (1.0, .14), (.80, .14), (.72, .04), (.02, .04)], 24); pon(mover(girar(o, pi / 2, 'X'), (0, -.85, R0)))
    for i in range(6): a = i / 6 * tau; runa((math.cos(a) * .42, -.92, R0 + math.sin(a) * .42), (-math.sin(a), 0, math.cos(a)), (math.cos(a), 0, math.sin(a)), .20, .035)
    TOPE = 1500
for o in P: o.data.validate()
o = unir(P, CUAL); aligerar(o, TOPE); sombrear(o, .5 if CUAL in ("relicario", "monton") else .8, 32); guardar(o, SALIDA)
