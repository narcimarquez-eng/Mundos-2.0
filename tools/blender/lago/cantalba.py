"""Piezas de las zonas nuevas de Cantalba. uso: python cantalba.py <pieza> <salida.glb>
pieza: corro, atril, nido, cesta, horca, jaula_colgada, polluelo, urraca, tocon"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
PIEZA, SALE = sys.argv[1:3]; limpiar(len(PIEZA) * 7 + ord(PIEZA[-1])); r = random
def mover(o, en, eje='Z', a=0.0): o.data.transform(Matrix.Translation(en) @ Matrix.Rotation(a, 4, eje)); return o
def bola(mat, en, radios, n=16, giro=(0, 0, 0), tosco=0.0):
    """Elipsoide; giro en radianes sobre X, Y, Z."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=max(6, n * 5 // 8), radius=1); o = bpy.context.object; o.data.materials.append(material(mat))
    M = Matrix.Translation(en) @ Matrix.Rotation(giro[2], 4, 'Z') @ Matrix.Rotation(giro[1], 4, 'Y') @ Matrix.Rotation(giro[0], 4, 'X') @ Matrix.Diagonal((*radios, 1)); o.data.transform(M)
    for v in o.data.vertices: v.co += v.co.normalized() * tosco * noise.noise(v.co * 9)
    for p in o.data.polygons: p.use_smooth = True
    return o
def rama(camino, grueso, fino, mat="corteza", n=9):
    """Tronco o rama que se afina a lo largo del camino."""
    P = [Vector(p) for p in curva(camino, 4)]; o = barrer(mat, P, redondo(1.0, n), arriba=Vector((.13, .97, .2)).normalized()); m = len(P); s = r.random() * 50
    for i, p in enumerate(P):
        g = grueso + (fino - grueso) * (i / (m - 1)) ** .8
        for j in range(n): v = o.data.vertices[i * n + j]; d = v.co - p; v.co = p + d * g * (1 + .28 * noise.noise(Vector((j * .9, i * .5, s))))
    normales(o); return o

def corro():
    """Corro de los músicos: suelo de losas redondo, siete piedras de pie con surcos de música y un arco al fondo (+Y). Radio 5 m."""
    o = []; o.append(torno("sillar_viejo", [(4.7, -.3), (4.7, .1), (4.55, .16), (0.02, .18)], 48, tapas=False))
    for R, n, w in ((4.35, 24, .74), (3.45, 19, .8), (2.5, 14, .8), (1.55, 9, .8), (.62, 4, .74)):
        for i in range(n):
            a = (i + r.uniform(-.06, .06)) / n * math.tau; o.append(mover(cubo("sillar_viejo" if r.random() < .3 else "sillar", (0, 0, 0), (w, math.tau * R / n * .95, .16), .03, .03, 1), (R * math.cos(a), R * math.sin(a), .16 + r.uniform(-.02, .02)), 'Z', a))
    for k in range(7):
        a = math.radians(142 + k * 256 / 6); h = 1.9 + .5 * math.sin(k * 2.1) ** 2 + (.9 if 2 <= k <= 4 else 0); x, y = 5.3 * math.cos(a), 5.3 * math.sin(a)
        q = cubo("pena", (0, 0, h / 2 - .25), (.5, .95, h + .5), .09, .16, 3)
        for v in q.data.vertices: t = max(0, v.co.z / h); v.co.y *= 1 - .3 * t * t; v.co.x *= 1 - .22 * t
        mover(q, (x, y, 0), 'Z', a + r.uniform(-.1, .1)); o.append(q)
        for j in range(5):          # el pentagrama grabado, por la cara que mira al centro
            b = barrer("carbon", [(-.24, -.3 + .1 * i, h * .42 + j * .11 + .03 * math.sin(i * 1.1 + k)) for i in range(7)], [(-.012, -.012), (.012, -.012), (.012, .012), (-.012, .012)]); mover(b, (x, y, 0), 'Z', a); o.append(b)
        for i in range(4): o.append(mover(bola("carbon", (-.25, -.24 + i * .16, h * .42 + r.randrange(5) * .11), (.02, .045, .035), 8), (x, y, 0), 'Z', a))
    for s in (-1, 1):
        for f in range(6): o.append(cubo("sillar", (s * 1.75, 6.3, .25 + f * .55), (.75 + r.uniform(-.05, .05), .75, .54), .05, .05, 1))
    n = 9
    for i in range(n): a = math.pi * (i + .5) / n; o.append(mover(cubo("sillar_viejo" if i % 3 == 0 else "sillar", (0, 0, 0), (.72, .72, .66), .05, .04, 1), (1.75 * math.cos(a), 6.3, 3.35 + 1.75 * math.sin(a)), 'Y', -a))
    return unir(o, "corro"), .7

def atril():
    o = [cubo("sillar", (0, 0, .1), (.8, .7, .3), .05, .05), torno("sillar_viejo", curva([(.26, .2), (.17, .4), (.14, .7), (.2, .98)], 3), 14)]
    t = cubo("trim", (0, 0, 0), (.95, .62, .09), .025); t.data.transform(Matrix.Translation((0, 0, 1.08)) @ Matrix.Rotation(.45, 4, 'X')); o.append(t)
    l = cubo("trim", (0, -.3, .075), (.95, .05, .08), .015); l.data.transform(Matrix.Translation((0, 0, 1.08)) @ Matrix.Rotation(.45, 4, 'X')); o.append(l)
    return unir(o, "atril"), .4

def nido():
    """Árbol seco y viejo, con el nido de la urraca en la horquilla (a 3,1 m) lleno de cosas que brillan."""
    o = [rama([(0, 0, -.4), (.05, .05, .8), (-.12, .1, 2.0), (.05, .05, 2.9)], .62, .42, n=14)]
    for a in range(6): t = a / 6 * math.tau + .3; o.append(rama([(.3 * math.cos(t), .3 * math.sin(t), .55), (.75 * math.cos(t), .75 * math.sin(t), .12), (1.5 * math.cos(t + .2), 1.5 * math.sin(t + .2), -.2)], .24, .07))
    puntas = [((1.3, -.2, 4.1), (2.3, -.1, 5.7), (2.5, .5, 7.0)), ((-1.2, .1, 4.0), (-2.4, .5, 5.2), (-3.4, .3, 6.3)), ((.1, 1.2, 4.2), (.4, 2.0, 6.0), (.1, 2.2, 7.6)), ((-.3, -.9, 4.4), (-.7, -1.7, 5.6), (-.6, -2.6, 6.1))]
    for P in puntas:
        o.append(rama([(0, .05, 2.6), *P], .34, .05, n=10))
        for k in range(3):
            b = Vector(P[1]).lerp(Vector(P[2]), k * .3); d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.uniform(.2, .9))).normalized() * r.uniform(.7, 1.3); o.append(rama([b, b + d * .5, b + d + Vector((0, 0, .25))], .075, .018, n=6))
    for i in range(90):
        a = r.random() * math.tau; R = r.uniform(.42, .72); z = 3.08 + r.uniform(0, .34); q = a + math.pi / 2 + r.gauss(0, .3); L = r.uniform(.25, .5); c = Vector((R * math.cos(a), R * math.sin(a), z)); v = Vector((math.cos(q), math.sin(q), r.gauss(0, .15))) * L
        o.append(barrer("corteza", [c - v, c + Vector((math.cos(a), math.sin(a), 0)) * .07, c + v], redondo(r.uniform(.012, .022), 5)))
    for i in range(16):
        a = r.random() * math.tau; R = r.uniform(.1, .62); o.append(torno("oro" if i % 3 else "acero", [(.02, 0), (.065, .008), (.065, .022), (.02, .03)], 10)); mover(o[-1], (R * math.cos(a), R * math.sin(a) - .05, 3.36 + r.uniform(0, .06)), 'X', r.uniform(-1.2, 1.2))
    for i, (a, l) in enumerate(((-1.5, .5), (-2.1, .32), (-.9, .4), (.4, .45))):        # lo que cuelga del nido
        x, y = .68 * math.cos(a), .68 * math.sin(a); o.append(barrer("oro", [(x, y, 3.3), (x * 1.05, y * 1.05, 3.3 - l)], redondo(.008, 5))); o.append(bola(("oro", "tela_roja", "acero", "tela_azul")[i], (x * 1.05, y * 1.05, 3.27 - l), (.045, .045, .06), 10))
    return unir(o, "nido"), .5

def cesta():
    """Cesta de mimbre puesta boca abajo, 0,8 m de ancho."""
    o = []; R = lambda z: .42 - .1 * (z / .52) ** 2
    for i in range(24): a = i / 24 * math.tau; o.append(barrer("mimbre", [((R(z) + .012) * math.cos(a), (R(z) + .012) * math.sin(a), z) for z in (0, .13, .26, .39, .5)], [(-.02, -.008), (.02, -.008), (.02, .008), (-.02, .008)]))
    for f in range(13):
        z = .02 + f * .038; n = 48; o.append(barrer("mimbre", [((R(z) + .018 * math.cos(i * math.pi / 2 + f * math.pi)) * math.cos(i / n * math.tau), (R(z) + .018 * math.cos(i * math.pi / 2 + f * math.pi)) * math.sin(i / n * math.tau), z) for i in range(n)], redondo(.021, 5), cerrado=True))
    for z, g in ((.0, .035), (.5, .03)): o.append(barrer("mimbre", [(R(z) * math.cos(i / 32 * math.tau), R(z) * math.sin(i / 32 * math.tau), z + .02) for i in range(32)], redondo(g, 6), cerrado=True))
    for i in range(6): t = .3 * i / 6 + .03; o.append(barrer("mimbre", [(t * math.cos(j / 20 * math.tau), t * math.sin(j / 20 * math.tau), .515) for j in range(20)], redondo(.028, 5), cerrado=True))
    o.append(barrer("tela_roja", [(.435 * math.cos(i / 32 * math.tau), .435 * math.sin(i / 32 * math.tau), .17) for i in range(32)], [(-.012, -.035), (.012, -.035), (.012, .035), (-.012, .035)], cerrado=True))
    return unir(o, "cesta"), .25

def horca():
    """Poste torcido con un brazo del que cuelga una jaula. El gancho queda en (0, -1.5, 4.55)."""
    o = [rama([(0, 0, -.4), (.04, .05, 1.4), (-.06, .02, 3.0), (0, -.1, 4.3), (0, -.7, 4.75), (0, -1.55, 4.7)], .15, .07, n=10), madera((0, .02, 3.3), (0, -.75, 4.62), .05)]
    for i in range(7): a = i / 7 * math.tau; o.append(mover(cubo("pena", (0, 0, 0), (.36, .3, .26), .05, .1, 2), (.33 * math.cos(a), .33 * math.sin(a), .06), 'Z', a + r.random()))
    o.append(barrer("hierro", [(0, -1.5, 4.68), (0, -1.5, 4.6), (0, -1.45, 4.55), (0, -1.5, 4.5), (0, -1.55, 4.55)], redondo(.014, 6)))
    for i in range(6): o.append(torno("soga", [(.105, 0), (.12, .02), (.105, .04)], 12, tapas=False, en=(0, -.02, 3.1 + i * .035)))
    return unir(o, "horca"), .4

def jaula_colgada():
    """Origen en el gancho; la jaula cuelga 0,9 m más abajo, con un mirlo dentro."""
    o = [barrer("soga", [(0, 0, 0), (0, 0, -.45), (0, 0, -.9)], redondo(.018, 7))]; z0 = -1.85; R = .38
    for i in range(16): a = i / 16 * math.tau; o.append(barrer("mimbre", curva([(R * math.cos(a), R * math.sin(a), z0), (R * 1.04 * math.cos(a), R * 1.04 * math.sin(a), z0 + .5), (R * .7 * math.cos(a), R * .7 * math.sin(a), z0 + .82), (.02 * math.cos(a), .02 * math.sin(a), z0 + .95)], 3), redondo(.011, 5)))
    for z, k in ((0, 1), (.25, 1.03), (.5, 1.04), (.74, .86)): o.append(barrer("mimbre", [(R * k * math.cos(i / 28 * math.tau), R * k * math.sin(i / 28 * math.tau), z0 + z) for i in range(28)], redondo(.016 if z else .03, 6), cerrado=True))
    o.append(torno("madera", [(R, z0 - .03), (R, z0 + .02)], 24)); o.append(madera((-R, 0, z0 + .26), (R, 0, z0 + .26), .014, n=6, tramos=2))
    o += pajaro(.62, "pluma_negra", "pluma_negra", (0, 0, z0 + .27)); return unir(o, "jaula_colgada"), .25

def pajaro(k, negro, vientre, en, cola=.5):
    """Pájaro posado que mira a -Y. k: tamaño."""
    p = lambda x, y, z: (en[0] + x * k, en[1] + y * k, en[2] + z * k); R = lambda *q: tuple(a * k for a in q); o = []
    o.append(bola(negro, p(0, .02, .2), R(.115, .19, .125), 18, (.5, 0, 0))); o.append(bola(vientre, p(0, -.035, .175), R(.1, .14, .105), 16, (.6, 0, 0)))
    o.append(bola(negro, p(0, -.14, .37), R(.085, .095, .085), 16)); o.append(bola("pico", p(0, -.255, .36), R(.02, .06, .022), 8))
    for s in (-1, 1):
        o.append(bola(negro, p(s * .105, .06, .21), R(.03, .2, .085), 12, (.42, 0, 0))); o.append(bola("mOscuro", p(s * .066, -.185, .39), R(.017, .017, .017), 8))
        o.append(barrer("pico", [p(s * .045, .0, .1), p(s * .045, -.01, .0)], redondo(.01 * k, 5)))
        for d in (-.35, 0, .35): o.append(barrer("pico", [p(s * .045, -.01, .008), p(s * .045 + .05 * math.sin(d), -.07 * math.cos(d), .004)], redondo(.008 * k, 4)))
    for i in (-1, 0, 1): o.append(bola(negro, p(i * .03, .19 + cola * .3, .1 - cola * .12), R(.03, .05 + cola * .32, .012), 8, (-.35, 0, i * .1)))
    return o

def urraca():
    """Urraca grande y presumida, 0,6 m de alto y con la cola larga: negra, blanca y azul, con un collar."""
    N, B, A = "pluma_negra", "pluma_blanca", "pluma_azul"; o = []
    o.append(bola(N, (0, -.02, .36), (.125, .23, .13), 20, (.35, 0, 0))); o.append(bola(B, (0, -.03, .31), (.112, .19, .105), 18, (.35, 0, 0))); o.append(bola(N, (0, -.17, .46), (.095, .11, .12), 16, (.5, 0, 0)))
    o.append(bola(N, (0, -.23, .585), (.082, .1, .078), 18)); o.append(rama([(0, -.3, .585), (0, -.39, .58), (0, -.455, .555)], .034, .008, N, 8))
    for s in (-1, 1):
        o.append(bola("pico", (s * .062, -.275, .605), (.02, .022, .022), 10)); o.append(bola("mOscuro", (s * .072, -.281, .607), (.013, .015, .015), 8))
        o.append(bola(B, (s * .112, -.05, .42), (.035, .1, .06), 12, (.3, 0, s * .1))); o.append(bola(A, (s * .118, .12, .37), (.03, .21, .065), 12, (.2, 0, -s * .12))); o.append(bola(N, (s * .085, .27, .37), (.022, .16, .035), 10, (.05, 0, -s * .15)))
        o.append(rama([(s * .055, .0, .25), (s * .06, .03, .13), (s * .06, -.01, .0)], .02, .012, N, 6))
        for d in (-.45, 0, .45): o.append(barrer(N, [(s * .06, -.01, .01), (s * .06 + .08 * math.sin(d), -.01 - .09 * math.cos(d), .006)], redondo(.01, 5)))
    for i in range(5): j = i - 2; o.append(bola(A if abs(j) == 1 else N, (j * .022, .42 - abs(j) * .035, .47 - abs(j) * .008), (.026, .3 - abs(j) * .035, .01), 10, (.42, 0, -j * .07)))
    o.append(barrer("oro", [(.1 * math.cos(i / 22 * math.tau), -.205 + .1 * math.sin(i / 22 * math.tau), .505 + .035 * math.sin(i / 22 * math.tau)) for i in range(22)], redondo(.012, 6), cerrado=True)); o.append(bola("oro", (0, -.312, .45), (.026, .012, .03), 10))
    return unir(o, "urraca"), .2

def polluelo():
    """Polluelo redondo de 0,42 m. Mira a -Y."""
    o = [bola("pluma_pollo", (0, .01, .17), (.14, .155, .135), 20, tosco=.02), bola("pluma_pollo", (0, -.07, .335), (.105, .105, .1), 18, tosco=.015), bola("pico", (0, -.185, .325), (.026, .04, .018), 8)]
    for s in (-1, 1): o += [bola("mOscuro", (s * .06, -.15, .355), (.016, .012, .018), 8), bola("pluma_pollo", (s * .14, .03, .18), (.028, .085, .06), 10, (.3, 0, 0)), barrer("pico", [(s * .055, .0, .06), (s * .055, -.01, .0)], redondo(.011, 5))] + [barrer("pico", [(s * .055, -.01, .008), (s * .055 + .05 * math.sin(d), -.07, .004)], redondo(.009, 4)) for d in (-.5, 0, .5)]
    for i in range(3): o.append(barrer("pluma_pollo", [(0, -.06, .42), ((i - 1) * .03, -.05 + .02 * i, .47), ((i - 1) * .055, -.06, .5)], redondo(.008, 5)))
    o.append(bola("pluma_pollo", (0, .16, .19), (.04, .06, .035), 8, (.5, 0, 0))); return unir(o, "polluelo"), .15

def tocon():
    o = [rama([(0, 0, -.2), (0, 0, .2), (.02, .01, .62)], .5, .44, n=18), torno("madera", [(.43, .6), (.41, .64), (.01, .645)], 18)]
    for a in range(5): t = a / 5 * math.tau; o.append(rama([(.35 * math.cos(t), .35 * math.sin(t), .25), (.7 * math.cos(t), .7 * math.sin(t), .05), (1.05 * math.cos(t), 1.05 * math.sin(t), -.15)], .16, .05))
    return unir(o, "tocon"), .4

o, ao = globals()[PIEZA](); aligerar(o, {"corro": 14000, "nido": 9000, "cesta": 3600, "jaula_colgada": 3200, "horca": 1800, "atril": 900, "tocon": 1200, "urraca": 2600}.get(PIEZA, 1700)); sombrear(o, ao, 32, .4 if PIEZA == 'nido' else .75); guardar(o, SALE)
