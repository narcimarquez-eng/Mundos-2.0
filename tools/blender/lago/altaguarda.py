"""Piezas de las zonas nuevas de Altaguarda. uso: python altaguarda.py <pieza> <salida.glb>
pieza: barrera, barrera_palo, almenara, lapida_1, lapida_2, lapida_3, espada_1 … espada_5, antorcha, cuartel"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
PIEZA, SALE = sys.argv[1:3]; limpiar(len(PIEZA) * 7 + ord(PIEZA[-1])); r = random
def mover(o, en, eje='Z', a=0.0): o.data.transform(Matrix.Translation(en) @ Matrix.Rotation(a, 4, eje)); return o
def sillares(o, x0, x1, y, alto, grueso=.6, huecos=(), h=.5, a_lo_largo='X'):
    """Muro por hiladas entre x0 y x1. alto: función o número; huecos: [(x0, x1, z0, z1)…]"""
    f = 0
    while f * h < 9:
        x = x0 - (f % 2) * .4; z = h / 2 + f * h
        while x < x1 - .05:
            w = r.uniform(.75, 1.2); a, b = max(x, x0), min(x + w, x1); c = (a + b) / 2; x += w
            if b - a < .12 or z > (alto(c) if callable(alto) else alto) or any(p < c < q and s < z < t for p, q, s, t in huecos): continue
            m = "sillar_viejo" if r.random() < .22 else "sillar"; q = cubo(m, (0, 0, 0), (b - a - .015, grueso + r.uniform(-.03, .03), h - .012), .03, .025, 1)
            o.append(mover(q, (c, y, z) if a_lo_largo == 'X' else (y, c, z), 'Z', 0 if a_lo_largo == 'X' else math.pi / 2))
        f += 1

def barrera():
    """Puesto de guardia a los dos lados del camino: dos torretas de piedra con tejadillo. El palo va aparte."""
    o = []
    for s in (-1, 1):
        for f in range(8):
            for k, (dx, dy, w, d) in enumerate(((0, -.72, 1.9, .5), (0, .72, 1.9, .5), (-.7, 0, .5, .96), (.7, 0, .5, .96))):
                if not (k == 1 and f < 5): o.append(cubo("sillar_viejo" if r.random() < .2 else "sillar", (s * 4.1 + dx, dy, .2 + f * .46), (w - .02, d, .445), .035, .03, 1))
        o.append(cubo("trim", (s * 4.1, 0, 3.72), (2.25, 2.25, .2), .04))
        for x in (-.95, .95):
            for y in (-.95, .95): o.append(madera((s * 4.1 + x, y, 3.8), (s * 4.1 + x, y, 4.75), .09))
        ap = Vector((s * 4.1, 0, 6.35)); E = [Vector((s * 4.1 + x, y, 4.7)) for x, y in ((-1.5, -1.5), (1.5, -1.5), (1.5, 1.5), (-1.5, 1.5))]
        for i in range(4):
            a, b = E[i], E[(i + 1) % 4]; P, C = [], []; n = 7
            for q in range(n + 1):
                t = q / n; u = a.lerp(ap, t); v = b.lerp(ap, t); m = Vector((0, 0, -.16 * math.sin(math.pi * t))); P += [u + m, v + m, u + m - Vector((0, 0, .12)), v + m - Vector((0, 0, .12))]
            for q in range(n): C += [(q * 4, q * 4 + 1, q * 4 + 5, q * 4 + 4), (q * 4 + 3, q * 4 + 2, q * 4 + 6, q * 4 + 7)]
            C.append((0, 2, 3, 1)); o.append(objeto("teja", "pizarra", P, C, False))
        o.append(madera(ap - Vector((0, 0, .2)), ap + Vector((0, 0, .7)), .05, n=6))
    for x in (-3.0, 3.0): o += [madera((x, -.55, 0), (x, -.55, 1.45), .11), cubo("hierro", (x, -.55, 1.05), (.28, .28, .08), .02)]
    return unir(o, "barrera"), .8

def barrera_palo():
    """El palo que corta el camino. Gira en x = 0; hacia +X, 6 m."""
    o = [madera((-.9, 0, 0), (6.05, 0, 0), .105, n=12, tramos=14), cubo("sillar", (-.95, 0, -.05), (.55, .5, .6), .06, .05)]
    for i in range(6): o.append(torno("tela_roja", [(.122, 0), (.122, .42)], 14, tapas=False)); o[-1].data.transform(Matrix.Translation((.5 + i * .92, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    o += [torno("hierro", [(.135, 0), (.135, .07)], 14, tapas=False) for _ in (0, 1)]
    for q, x in zip(o[-2:], (.1, 5.9)): q.data.transform(Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    return unir(o, "barrera_palo"), .4

def almenara():
    """Fuego de aviso: basa de piedra redonda, tres pies de hierro y un gran cesto con leña. El fuego va a 2,0 m."""
    o = []; n = 14
    for f, (R, z, h) in enumerate(((1.55, .12, .5), (1.32, .55, .42))):
        for i in range(n):
            a = (i + .5 * f) / n * math.tau; o.append(mover(cubo("sillar_viejo" if r.random() < .25 else "sillar", (0, 0, 0), (.62, math.tau * R / n * .97, h), .04, .04, 1), (R * math.cos(a), R * math.sin(a), z), 'Z', a))
    o.append(torno("sillar", [(1.2, .0), (1.2, .72), (1.1, .78)], 24))
    aro = lambda R, z, g: barrer("hierro", [(R * math.cos(i / 28 * math.tau), R * math.sin(i / 28 * math.tau), z) for i in range(28)], [(-g, -.05), (g, -.05), (g, .05), (-g, .05)], cerrado=True)
    for i in range(3): a = i / 3 * math.tau; o.append(barrer("hierro", [(1.0 * math.cos(a), 1.0 * math.sin(a), .75), (.62 * math.cos(a), .62 * math.sin(a), 1.15), (.5 * math.cos(a), .5 * math.sin(a), 1.4)], redondo(.045, 7)))
    for i in range(14): a = i / 14 * math.tau; o.append(barrer("hierro", [(.2 * math.cos(a), .2 * math.sin(a), 1.36), (.5 * math.cos(a), .5 * math.sin(a), 1.42), (.72 * math.cos(a), .72 * math.sin(a), 1.7), (.86 * math.cos(a), .86 * math.sin(a), 2.12)], [(-.03, -.012), (.03, -.012), (.03, .012), (-.03, .012)]))
    o += [aro(.52, 1.42, .02), aro(.73, 1.72, .02), aro(.87, 2.1, .025)]
    for i in range(16): a = r.random() * math.tau; b = a + math.pi + r.gauss(0, .5); R = r.uniform(.35, .7); z = r.uniform(1.5, 2.0); o.append(madera((R * math.cos(a), R * math.sin(a), z), (R * math.cos(b), R * math.sin(b), z + r.uniform(-.05, .15)), r.uniform(.05, .08), n=7, tramos=3))
    for i in range(3): o.append(mover(madera((-.5, 0, 0), (.5, 0, 0), .08), (1.9, -.5 + i * .2, .1 + .13 * (i == 1)), 'Z', .3))
    return unir(o, "almenara"), .5

def lapida(k):
    o = []; W, H = ((.62, 1.25), (.52, 1.05), (.6, .95))[k]; P = []
    for i in range(13):
        a = math.pi * i / 12; P.append((W / 1.0 * math.cos(a) * (1 if k != 2 else 1), H + (.42 * math.sin(a) if k != 2 else (.5 * (1 - abs(math.cos(a)))))))
    S = [(W, -.3)] + P + [(-W, -.3)]; n = len(S); V = [Vector((x, y, z)) for y in (-.1, .1) for x, z in S]
    q = objeto("losa", "sillar_viejo" if k == 1 else "sillar", V, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], False); normales(q); aplicar(q, 'BEVEL', width=.035, segments=2, limit_method='ANGLE'); [setattr(v, "co", v.co + v.co.normalized() * .02 * noise.noise(v.co * 3)) for v in q.data.vertices]; o.append(q)
    o.append(cubo("sillar", (0, 0, .06), (W * 2 + .35, .55, .28), .05, .04)); o.append(cubo("trim", (0, .95, .04), (W * 1.9, 1.55, .16), .05, .04))
    for z in (.55, .72, .89): o.append(cubo("carbon", (r.uniform(-.03, .03), -.105, z), (W * r.uniform(1.0, 1.4), .014, .035), .004))
    if k == 0:      # escudo de los Vharek
        o.append(torno("trim", [(.2, -.03), (.22, 0), (.2, .03)], 20)); o[-1].data.transform(Matrix.Translation((0, -.1, 1.28)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    else: o.append(cubo("trim", (0, -.1, 1.12), (.07, .05, .34), .01)); o.append(cubo("trim", (0, -.1, 1.18), (.24, .05, .07), .01))
    return unir(o, "lapida"), .5

ESPADAS = {1: ("redondo", "tela_azul", 0), 2: ("cuadrado", "tela_roja", 0), 3: ("redondo", "tela_roja", 1), 4: ("redondo", "tela_roja", 0), 5: ("cuadrado", "tela_azul", 1)}
def espada(k):
    """Clavada en una piedra. pomo, cordón y mellas: lo que dicen las lápidas. La buena es la 4."""
    pomo, cordon, mella = ESPADAS[k]; o = []; Z0, Z1, W = .2, 1.32, .062
    borde = []; n = 34
    for i in range(n + 1): borde.append((Z0 + (Z1 - Z0) * i / n, W - (.026 if mella and i % 7 in (3,) else (.012 if mella and i % 5 == 1 else 0))))
    V = []; C = []
    for z, w in borde: V += [(-w, 0, z), (0, -.014, z), (w if not mella else w * 1.0, 0, z), (0, .014, z)]
    for i in range(n): C += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
    q = objeto("hoja", "acero", V, C + [tuple(range(n * 4, n * 4 + 4))], False); normales(q); o.append(q)
    o.append(barrer("bronce", [(-.24, 0, 1.30), (-.12, 0, 1.335), (0, 0, 1.34), (.12, 0, 1.335), (.24, 0, 1.30)], [(-.028, -.022), (.028, -.022), (.028, .022), (-.028, .022)], arriba=Vector((0, 1, 0))))
    o.append(torno("cuero", [(.026, 1.35), (.032, 1.45), (.027, 1.6)], 12))
    if pomo == "redondo": o.append(torno("bronce", [(.02, 1.59), (.055, 1.615), (.072, 1.66), (.055, 1.705), (.012, 1.73)], 18))
    else: o.append(cubo("bronce", (0, 0, 1.665), (.125, .1, .125), .012))
    for i in range(5): o.append(torno(cordon, [(.036, 0), (.041, .012), (.036, .024)], 12, tapas=False, en=(0, 0, 1.42 + i * .026)))
    for s in (-1, 1): o.append(barrer(cordon, [(0, -.04, 1.44), (s * .05, -.075, 1.36), (s * .07, -.07, 1.2), (s * .09, -.05, 1.05)], [(-.022, -.004), (.022, -.004), (.022, .004), (-.022, .004)], arriba=Vector((0, 1, 0))))
    o.append(cubo("pena", (0, 0, .02), (.85, .7, .5), .09, .22, 2))
    return unir(o, f"espada_{k}"), .35

def antorcha():
    o = [madera((0, 0, -.28), (0, 0, .30), .022, n=8, tramos=4), torno("carbon", [(.03, .26), (.055, .32), (.06, .42), (.04, .5), (.01, .52)], 10)]
    for z in (.3, .38, .45): o.append(torno("lona", [(.058, 0), (.066, .02), (.056, .04)], 10, tapas=False, en=(0, 0, z)))
    return unir(o, "antorcha"), .2

def cuartel():
    """Cuartel viejo sin tejado: sala de 13 x 18 m, puerta al frente (-Y), dos ventanas por lado y medio tejado al fondo."""
    o = []; X, Y = 6.8, 9.2
    ruina = lambda s: (lambda c: 2.7 + 1.1 * noise.noise((c * .28, s * 7.3, 0)) + .7 * noise.noise((c * .9, s, 3)))
    sillares(o, -X, X, -Y, lambda c: 3.9 - .8 * abs(noise.noise((c * .4, 1, 0))), .7, [(-1.3, 1.3, -1, 3.0)]); sillares(o, -X, X, Y, lambda c: 4.4 + .3 * noise.noise((c, 0, 0)), .7)
    for s in (-1, 1): sillares(o, -Y + .35, Y - .35, s * X, ruina(s), .7, [(-4.8, -3.3, 1.1, 2.7), (1.2, 2.7, 1.1, 2.7)], a_lo_largo='Y')
    o += [cubo("trim", (s * 1.42, -Y, 1.5), (.34, .95, 3.0), .04) for s in (-1, 1)]; o.append(cubo("trim", (0, -Y, 3.22), (3.5, .95, .45), .05, .03))
    for i in range(5): y = 8.4 - i * 1.6; roto = i > 2; o.append(madera((-X, y, 4.3), (X * (.2 if roto else 1), y, 4.25 - (1.6 if roto else 0)), .14)); 
    for i in range(16):
        x = -X + .4 + i * .85
        if r.random() < .75: o.append(cubo("madera", (0, 0, 0), (.7, r.uniform(2.4, 4.6), .05), .01)); mover(o[-1], (x, 7.2, 4.46 + r.uniform(0, .04)), 'Z', r.gauss(0, .03))
    for s, y in ((-1, -1.0), (1, -1.6), (-1, 5.4), (1, 5.2)):             # armeros con lanzas
        o += [madera((s * 6.2, y - .9, 0), (s * 6.2, y - .9, 1.7), .06), madera((s * 6.2, y + .9, 0), (s * 6.2, y + .9, 1.7), .06), madera((s * 6.2, y - 1.05, 1.5), (s * 6.2, y + 1.05, 1.5), .05)]
        for i in range(4):
            yy = y - .6 + i * .4; o.append(madera((s * 5.9, yy, 0), (s * 6.25, yy, 2.5), .022, n=6, tramos=3)); o.append(torno("acero", [(.001, .34), (.045, .1), (.02, 0)], 6)); mover(o[-1], (s * 6.25, yy, 2.48))
    for i in range(26): o.append(mover(cubo("sillar", (0, 0, 0), (r.uniform(.4, .8), .5, .42), .05, .06, 1), (r.choice((-1, 1)) * r.uniform(7.3, 9.2), r.uniform(-9, 9), r.uniform(0, .15)), 'Z', r.random() * 3))
    for i in range(3): o.append(barrer("tela_roja", [(-3.6 + i * 3.6, 8.8, 4.0), (-3.6 + i * 3.6, 8.74, 3.0), (-3.6 + i * 3.6, 8.8, 1.9 + .3 * (i % 2))], [(-.55, -.01), (.55, -.01), (.55, .01), (-.55, .01)], arriba=Vector((0, 1, 0))))
    return unir(o, "cuartel"), 1.0

b, _, k = PIEZA.partition("_"); o, ao = globals()[PIEZA]() if PIEZA in globals() else globals()[b](int(k) - (b == "lapida")); aligerar(o, {"cuartel": 22000, "barrera": 9000, "almenara": 6500, "barrera_palo": 1500}.get(PIEZA, 2600)); sombrear(o, ao, 32, .8); guardar(o, SALE)
