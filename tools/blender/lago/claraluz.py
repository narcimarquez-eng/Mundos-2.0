"""Piezas de las zonas nuevas de Claraluz. uso: python claraluz.py <pieza> <salida.glb>
pieza: tina, cobertizo, pano, hoja_gigante, boya, fanal, frasco, cana_vidrio, remos"""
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


def aro(mat, R, z, g, n=36, en=(0, 0)): return barrer(mat, [(en[0] + R * math.cos(i / n * math.tau), en[1] + R * math.sin(i / n * math.tau), z) for i in range(n)], redondo(g, 6), cerrado=True)

def tina():
    """Tina de teñir: duelas, dos aros de hierro y el tinte dentro. 1,7 m de ancho y 0,9 de alto."""
    o = []; n = 22
    for i in range(n):
        a = i / n * math.tau; h = .92 + r.uniform(-.02, .03); q = cubo("madera", (0, 0, 0), (.065, math.tau * .8 / n * .97, h), .012, .008, 1)
        for v in q.data.vertices: v.co.x += .09 * (v.co.z / h)
        o.append(mover(mover(q, (.79, 0, h / 2)), (0, 0, 0), 'Z', a))
    o += [aro("hierro", .79, .2, .022), aro("hierro", .855, .7, .022), torno("tinte", [(.01, .74), (.8, .74)], 32, tapas=False), torno("madera", [(.74, .04), (.01, .04)], 22, tapas=False)]
    o.append(madera((-.3, -.35, .5), (.35, .55, 1.55), .035)); return unir(o, "tina"), .4

def cobertizo():
    """Tintorería abierta: seis postes, tejado de pizarra a un agua y madejas colgadas de tres colores. 8 por 4,6 m; el frente, a -Y."""
    o = []
    for x in (-3.8, 0, 3.8):
        o += [madera((x, -2.1, -.3), (x, -2.1, 3.45), .12), madera((x, 2.1, -.3), (x, 2.1, 2.55), .12), madera((x, -2.6, 3.62), (x, 2.7, 2.44), .1), madera((x, -1.9, 2.5), (x, -.9, 3.2), .06)]
        o.append(cubo("sillar", (x, -2.1, 0), (.42, .42, .36), .04, .03, 1)); o.append(cubo("sillar", (x, 2.1, 0), (.42, .42, .36), .04, .03, 1))
    for y, z in ((-2.1, 3.5), (0, 3.04), (2.1, 2.57)): o.append(madera((-4.3, y, z), (4.3, y, z), .09, tramos=14))
    for f in range(9):
        x = -4.45
        while x < 4.4:
            w = r.uniform(.34, .52); y = -2.55 + f * .62; z = 3.76 - f * .138; q = cubo("pizarra", (0, 0, 0), (min(w, 4.5 - x) - .015, .76, .035), .008, .01, 1); mover(q, (0, 0, 0), 'X', -.17 + r.uniform(-.02, .02)); o.append(mover(q, (x + w / 2, y, z + r.uniform(0, .015)))); x += w
    for i, c in enumerate(("tela_roja", "oro_viejo", "tela_azul") * 3):          # madejas
        x = -3.3 + i * .82 + (.15 if i > 3 else 0)
        for k in range(3): o.append(barrer(c, [(x + (k - 1) * .07, -2.1 + .05 * math.sin(k * 2), 3.42), (x + (k - 1) * .1 - .05, -2.12, 2.75), (x + (k - 1) * .08, -2.1, 2.35 - .05 * k), (x + (k - 1) * .1 + .05, -2.06, 2.75), (x + (k - 1) * .07, -2.08, 3.42)], redondo(.045, 6)))
    o += [cubo("madera", (0, 1.75, .85), (6.4, .6, .07), .02, .02, 2)]
    for x in (-3, 0, 3): o.append(madera((x, 1.75, -.1), (x, 1.75, .82), .06))
    for i in range(9): h = r.uniform(.16, .3); o.append(torno(("trim", "sillar", "teja")[i % 3], [(.07, .885), (.11, .92), (.1, .885 + h * .7), (.055, .885 + h), (.07, .9 + h)], 12, (-2.8 + i * .68, 1.75 + r.uniform(-.12, .12), 0)))
    return unir(o, "cobertizo"), .8

def pano():
    """Tela tendida de una cuerda, con pliegues. 1,5 por 1,7 m; cuelga de Z = 0."""
    n, m = 26, 18; v = []; c = []
    for j in range(m + 1):
        t = j / m
        for i in range(n + 1): s = i / n; v.append(((s - .5) * 1.5 * (1 - .06 * t), (.05 + .09 * t) * math.sin(s * 15 + .6 * math.sin(t * 3)) + .05 * t, -1.7 * t - .05 * math.sin(s * math.pi) * (1 - t)))
    for j in range(m): c += [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for i in range(n)]
    o = [objeto("pano", "tinte", v, c)]
    for x in (-.62, 0, .62): o.append(cubo("madera", (x, 0, -.02), (.035, .07, .13), .008))
    return unir(o, "pano"), .3

def hoja_gigante():
    """Nenúfar gigante: 2,6 m de diámetro, con el borde levantado y nervios por debajo y por encima. Se pisa en Z = 0,05."""
    n, v, c = 48, [(0, 0, .05)], []; P = [(.35, .055), (.7, .05), (1.0, .05), (1.18, .055), (1.27, .1), (1.3, .2), (1.27, .21), (1.22, .12)]
    for q, z in P: v += [(q * (1 + .012 * math.sin(i * 1.7)) * math.cos(i / n * math.tau), q * (1 + .012 * math.sin(i * 1.7)) * math.sin(i / n * math.tau), z + (.02 * math.sin(i * 2.3) if q > 1.2 else .008 * math.sin(i * 3))) for i in range(n)]
    c += [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for k in range(len(P) - 1): c += [(1 + k * n + i, 1 + (k + 1) * n + i, 1 + (k + 1) * n + (i + 1) % n, 1 + k * n + (i + 1) % n) for i in range(n)]
    o = [normales(objeto("hoja", "hoja_agua", v, c))]
    for a in range(12): t = a / 12 * math.tau + .1; o.append(barrer("nervio", [(q * math.cos(t + .05 * q), q * math.sin(t + .05 * q), .062 + (.05 if q > 1.24 else 0)) for q in (.08, .5, .9, 1.25)], [(-.022, 0), (0, .012), (.022, 0)]))
    o.append(torno("nervio", [(.09, .05), (.05, .075), (.01, .08)], 12)); o.append(barrer("nervio", [(0, 0, .04), (.05, .03, -.6), (.02, 0, -1.6)], redondo(.05, 7)))
    return unir(o, "hoja_gigante"), .3

def boya():
    """Farol del agua: balsa redonda de troncos con un farol. Flota en Z = 0. El cristal es de «vidrio_boya»."""
    o = []
    for i in range(7): x = (i - 3) * .24; L = math.sqrt(max(.1, .85 ** 2 - x * x)); o.append(mover(madera((0, -L, 0), (0, L, 0), .13), (x, 0, .04)))
    o += [madera((-.8, -.3, .19), (.8, -.3, .19), .05), madera((-.8, .3, .19), (.8, .3, .19), .05), torno("hierro", [(.2, .2), (.2, .26), (.05, .28), (.05, .8), (.24, .84), (.24, .88)], 8)]
    for i in range(6): a = i / 6 * math.tau; o.append(barrer("hierro", [(.2 * math.cos(a), .2 * math.sin(a), .86), (.2 * math.cos(a), .2 * math.sin(a), 1.42)], redondo(.014, 5)))
    o += [torno("vidrio_boya", [(.17, .88), (.185, 1.1), (.17, 1.4)], 6), torno("bronce", [(.3, 1.4), (.26, 1.46), (.08, 1.66), (.05, 1.74), (.07, 1.78), (.01, 1.83)], 8), aro("hierro", .07, 1.88, .012, 12)]
    return unir(o, "boya"), .3

def fanal():
    """Fanal viejo del islote: torre baja de piedra, rota, con su farol arriba. 5,6 m."""
    o = []
    for f in range(9):
        R = 1.25 - f * .05; n = 11
        for i in range(n):
            a = (i + (f % 2) * .5) / n * math.tau
            if f == 8 and math.cos(a - 1) > .2 or f in (0, 1, 2, 3) and abs(math.atan2(math.sin(a + math.pi / 2), math.cos(a + math.pi / 2))) < .33: continue
            o.append(mover(cubo("sillar_viejo" if r.random() < .25 else "sillar", (0, 0, 0), (.42, math.tau * R / n * .97, .475), .035, .035, 1), (R * math.cos(a), R * math.sin(a), .1 + f * .48), 'Z', a))
    o += [torno("trim", [(1.1, 3.95), (1.12, 4.05), (.3, 4.1)], 22), torno("mOscuro", [(.95, -.1), (.95, 2.0), (.0, 2.05)], 14, tapas=False)]
    for i in range(6): a = i / 6 * math.tau; o.append(barrer("bronce", [(.5 * math.cos(a), .5 * math.sin(a), 4.05), (.5 * math.cos(a), .5 * math.sin(a), 5.0)], redondo(.03, 6)))
    o += [torno("vidrio_boya", [(.42, 4.1), (.45, 4.6), (.42, 4.98)], 12), torno("bronce", [(.72, 4.98), (.66, 5.08), (.2, 5.5), (.08, 5.6), (.1, 5.68), (.02, 5.78)], 12)]
    for i in range(7): a = 1 + r.uniform(-.8, .8); d = r.uniform(1.7, 2.7); o.append(mover(cubo("sillar", (0, 0, 0), (.45, .6, .42), .05, .05, 1), (d * math.cos(a), d * math.sin(a), .06), 'Z', r.uniform(0, 3)))
    return unir(o, "fanal"), .6

def frasco():
    """Frasco de vidrio con corcho y cordel. 0,34 m."""
    o = [torno("vidrio_boya", [(.02, .0), (.1, .005), (.12, .04), (.12, .18), (.06, .24), (.055, .28), (.07, .29)], 20), torno("corcho", [(.05, .26), (.055, .33), (.05, .345), (.01, .345)], 12), aro("soga", .065, .25, .012, 14)]
    return unir(o, "frasco"), .15

def cana_vidrio():
    """Banco del vidriero: mesa de piedra, dos horquillas y la caña de soplar. La punta sale a +X, en (1.3, 0, 1.12)."""
    o = [cubo("trim", (0, 0, .78), (1.9, .8, .1), .03, .015, 2)] + [cubo("sillar", (x, 0, .36), (.34, .66, .74), .04, .03, 1) for x in (-.66, .66)]
    for x in (-.55, .6): o += [barrer("hierro", [(x, 0, .8), (x, 0, 1.0), (x, -.06, 1.1), (x, -.06, 1.18)], redondo(.018, 6)), barrer("hierro", [(x, 0, 1.0), (x, .06, 1.1), (x, .06, 1.18)], redondo(.018, 6))]
    o += [barrer("hierro", [(-1.25, 0, 1.12), (1.2, 0, 1.12)], redondo(.022, 8)), barrer("madera", [(-1.3, 0, 1.12), (-.75, 0, 1.12)], redondo(.034, 8)), torno("mOscuro", [(.16, .83), (.19, .95), (.02, .96)], 12, (0, .2, 0))]
    o += [barrer("hierro", [(-.3, -.25, .85), (.1, -.2, .85), (.32, -.25, .86)], redondo(.014, 5)), barrer("hierro", [(-.3, -.2, .85), (.1, -.22, .85), (.32, -.16, .86)], redondo(.014, 5))]
    return unir(o, "cana_vidrio"), .3

def remos():
    """Los dos remos de la barca de Casto, fuera del agua, y un farolillo en la proa."""
    o = []
    for s in (-1, 1):
        o.append(madera((s * .3, -.1, .66), (s * 2.15, .25, .3), .028)); q = cubo("madera", (0, 0, 0), (.62, .16, .025), .01, .004, 1); mover(q, (0, 0, 0), 'Y', s * .2); o.append(mover(q, (s * 2.4, .3, .25), 'Z', s * .19)); o.append(aro("hierro", .05, .6, .012, 10, (s * .8, -.02)))
    return unir(o, "remos"), .3

o, ao = globals()[PIEZA](); aligerar(o, {"cobertizo": 11000, "fanal": 5200, "tina": 2400, "pano": 1000, "hoja_gigante": 1500, "boya": 2600, "frasco": 700}.get(PIEZA, 1500)); sombrear(o, ao, 32, .75); guardar(o, SALE)
