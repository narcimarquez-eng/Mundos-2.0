"""Piezas de la Escalera del Umbral. uso: python umbral.py <peldanos|pretil|muro|columna|columna_rota|silla|rosa|portal|portal_hoja|prisma|losa_hora|isla_1|isla_2|peana|quicio> <salida.glb>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
CUAL, SALIDA = sys.argv[1:3]; limpiar(sum(map(ord, CUAL))); r = random; P = []; TOPE = 9000; pi, tau = math.pi, math.tau
def mover(o, en): o.location = Vector(o.location) + Vector(en); fijar(o); return o
def girar(o, ang, eje, en=(0, 0, 0)): o.matrix_world = Matrix.Translation(en) @ Matrix.Rotation(ang, 4, eje) @ o.matrix_world; fijar(o); return o
def piedra(c, m, mat="sillar", tosco=.05, bisel=.035, corte=2): P.append(cubo(mat, c, m, bisel, tosco, corte)); return P[-1]
def tira(mat, cam, sec, cerrado=False, arriba=(0, 1, 0)): P.append(barrer(mat, cam, sec, cerrado, Vector(arriba))); return P[-1]
def rect(a, b): return [(-a, -b), (-a, b), (a, b), (a, -b)]
def runa(c, u, t, k=.08, g=.012):
    """Un signo grabado en el plano que forman u y t."""
    c, u, t = Vector(c), Vector(u), Vector(t); n = u.cross(t); F = [[(-1, -.7), (1, -.7)], [(-1, 0), (0, .6), (1, 0)], [(0, -.6), (0, .7)], [(-1, .7), (.2, .1), (-1, -.5)], [(1, .6), (-1, .6), (1, -.5)]]
    for trazo in r.sample(F, 2): tira("runa", [c + u * p * k + t * q * k for p, q in trazo], rect(g, g), arriba=n)
def ojiva(a, h, n=8):
    """Contorno de un arco apuntado de media anchura a que arranca en h: de izquierda a derecha."""
    R = 2 * a * .92; cx = R - a; t = math.acos(cx / R); izq = [(cx - R * math.cos(t * i / n), h + R * math.sin(t * i / n)) for i in range(n + 1)]
    return izq + [(-x, z) for x, z in reversed(izq[:-1])]
def roca(c, k, mat="pena_umbral", s=None, corte=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=corte, radius=1, location=(0, 0, 0)); o = bpy.context.object; o.data.materials.append(material(mat)); s = r.random() * 99 if s is None else s
    for v in o.data.vertices: d = v.co.normalized(); v.co = Vector((d.x * k[0], d.y * k[1], d.z * k[2])) * (1 + .55 * noise.noise(d * 1.7 + Vector((s, 0, 0))) + .22 * noise.noise(d * 4.3 + Vector((0, s, 0))))
    for p in o.data.polygons: p.use_smooth = False
    o.rotation_euler = (0, 0, r.random() * 6); o.location = c; fijar(o); P.append(o); return o
if CUAL == "peldanos":                     # 6 m de ancho, 4 de fondo, sube 2; 12 escalones gastados por el centro
    for i in range(12):
        x = -2.9
        for w in (lambda a, b: (a, b - a, 5.8 - b))(r.uniform(1.5, 2.2), r.uniform(3.5, 4.3)):
            o = piedra((x + w / 2, -2 + (i + .5) / 3, (i + 1) / 6 - .22), (w - .012, .36, .44), "sillar_viejo" if r.random() < .3 else "sillar", .012, .022, 1); x += w
            for v in o.data.vertices:
                if v.co.z > (i + 1) / 6 - .1: v.co.z -= .035 * math.exp(-(v.co.x / 1.3) ** 2)
    for s in (-1, 1):
        for i in range(3): y = -2 + (i + .5) * 4 / 3; o = piedra((0, 0, 0), (.34, 4 / 3 - .015, .62), "talla", .02, .03, 1); [setattr(v.co, 'z', v.co.z + v.co.y * .5) for v in o.data.vertices]; mover(o, (s * 3.03, y, (y + 2) / 2 + .06))
    TOPE = 2600
elif CUAL == "pretil":                     # antepecho de 4 m con arquillos ciegos
    piedra((0, 0, -.1), (4, .52, .5), "sillar", .02); piedra((0, 0, .5), (3.98, .28, .75), "sillar", .015)
    x = -2
    for w in (1.1, 1.6, 1.3): piedra((x + w / 2, 0, .95), (w - .015, .46, .17), "talla", .02, .03, 1); x += w
    for k in range(4):
        for s in (-1, 1): c = -1.5 + k; tira("talla", [(c + a, s * .15, .18 + b) for a, b in [(-.36, 0)] + ojiva(.36, .28, 4) + [(.36, 0)]], rect(.035, .035))
    TOPE = 1000
elif CUAL == "muro":                       # 4 m, con un arco ciego y lo alto derrumbado
    z = -.4; alto = [4.6, 5.2, 4.9, 3.6]
    while z < 5.0:
        h = r.uniform(.42, .60); x = -2 - r.choice((0, .35))
        while x < 1.98:
            w = r.uniform(.7, 1.25); a, b = max(x, -2), min(x + w, 2); b = 2 if 2 - b < .3 else b; m = (a + b) / 2
            if z + h < alto[min(3, int(m + 2))] + r.uniform(-.3, .2): piedra((m, r.uniform(-.02, .02), z + h / 2), (b - a - .014, .78 + r.uniform(-.03, .04), h - .014), r.choice(("sillar", "sillar", "sillar_viejo")), .03, .03, 1)
            x = b
        z += h
    for s in (-1, 1):
        B = [(-1.15, 0)] + ojiva(1.15, 1.75, 7) + [(1.15, 0)]; tira("talla", [(a, s * .44, b) for a, b in B], [(-.10, -.07), (-.10, .05), (0, .10), (.10, .05), (.10, -.07)])
        for q in (-1.15, 1.15): piedra((q, s * .44, .1), (.34, .26, .5), "talla", .01, .02, 1); piedra((q, s * .44, 1.78), (.36, .27, .16), "talla", .01, .02, 1)
        for i in range(5): a = pi * (.2 + .15 * i); runa((math.cos(a) * .62, s * .41, 1.75 + math.sin(a) * .75), (math.sin(a), 0, -math.cos(a)), (math.cos(a), 0, math.sin(a)), .075)
    TOPE = 2600
elif CUAL.startswith("columna"):           # ocho cañas, basa y capitel
    rota = CUAL.endswith("rota"); H = 2.5 if rota else 6.0
    piedra((0, 0, -.05), (1.35, 1.35, .7), "sillar", .02); P.append(torno("talla", curva([(.66, .28), (.66, .40), (.54, .48), (.58, .58), (.44, .68)], 2), 16))
    z = .66; k = 0
    while z < H - .01:
        h = min(r.uniform(1.0, 1.5), H - z); n = 48; V = []; C = []
        for q in range(4):
            for i in range(n): a = i / n * tau; R = (.42 - .012 * k) * (1 - .085 * abs(math.cos(a * 4)) ** 3 * -1) - .035 + (.0 if q in (1, 2) else -.02); V.append((R * math.cos(a), R * math.sin(a), z + (0, .03, h - .03, h - .004)[q] + (.30 * noise.noise((math.cos(a) * 1.2, math.sin(a) * 1.2, 3)) + .16 * math.cos(a) if rota and q >= 2 and z + h >= H - .02 else 0)))
        for q in range(3): C += [(q * n + i, q * n + (i + 1) % n, (q + 1) * n + (i + 1) % n, (q + 1) * n + i) for i in range(n)]
        C += [tuple(range(3 * n, 4 * n))]; P.append(objeto("cana", "sillar", V, C)); z += h; k += 1
    if rota:
        o = piedra((0, 0, 0), (.74, .74, 1.0), "sillar", .06, .14); girar(o, pi / 2, 'Y'); girar(o, .7, 'Z', (1.0, -.5, .33)); roca((-.8, .7, .1), (.26, .2, .18), "sillar_viejo"); roca((.5, 1.0, .08), (.18, .15, .13), "sillar_viejo")
    else:
        P.append(torno("talla", curva([(.42, H - .02), (.50, H + .04), (.44, H + .12), (.50, H + .42), (.74, H + .62)], 3), 16)); piedra((0, 0, H + .72), (1.35, 1.35, .24), "talla", .01)
        for i in range(8): a = i / 8 * tau; tira("talla", [(math.cos(a) * q, math.sin(a) * q, H + w) for q, w in ((.46, .12), (.55, .32), (.70, .50), (.80, .50), (.78, .42))], [(-.07, 0), (0, .035), (.07, 0), (0, -.02)], arriba=(math.cos(a), math.sin(a), 0))
    TOPE = 1500
elif CUAL == "silla":                      # una de las doce: alta, de piedra, con el asiento gastado
    piedra((0, .05, .06), (1.5, 1.5, .34), "sillar", .02); o = piedra((0, -.05, .52), (.98, .92, .62), "talla", .015, .03, 3)
    for v in o.data.vertices:
        if v.co.z > .75: v.co.z -= .06 * math.exp(-((v.co.x / .3) ** 2 + ((v.co.y + .15) / .3) ** 2))
    B = ojiva(.60, 2.1, 6); V = []; n = len(B) + 2; cont = [(-.60, .2)] + B + [(.60, .2)]
    for y in (.30, .52): V += [(x, y, z) for x, z in cont]
    o = objeto("respaldo", "talla", V, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], False); aplicar(normales(o), 'BEVEL', width=.02, segments=1, limit_method='ANGLE'); P.append(o)
    tira("sillar", [(x * .86, .27, z if z < 1 else 1.2 + (z - 1.2) * .94) for x, z in cont], [(-.04, -.05), (-.04, .03), (0, .06), (.04, .03), (.04, -.05)])
    for s in (-1, 1): piedra((s * .56, -.02, .78), (.17, .96, .86), "talla", .012, .03, 1); P.append(mover(torno("talla", [(.02, -.11), (.11, -.05), (.13, .03), (.08, .10), (.01, .13)], 10), (s * .56, -.46, 1.30))); piedra((s * .62, .42, 1.3), (.20, .30, 2.5), "sillar", .015, .03, 1); P.append(torno("talla", [(.13, 2.5), (.13, 2.62), (.07, 2.72), (.05, 3.0), (.02, 3.1)], 6, (s * .62, .42, 0)))
    for i in range(3): runa((0, .285, 1.35 + i * .33), (1, 0, 0), (0, 0, 1), .10)
    TOPE = 1500
elif CUAL == "rosa":                       # el medallón del suelo: doce pétalos
    for a, b, h in ((4.6, 4.15, .03), (2.35, 2.05, .035), (.85, 0.02, .06)):
        n = 72; V = []; [V.extend([(q * math.cos(i / n * tau), q * math.sin(i / n * tau), z) for i in range(n)]) for q, z in ((a, -.2), (a, h - .012), (a - .03, h), (b + .02, h), (b, h - .012), (b, -.05))]
        P.append(normales(objeto("aro", "talla", V, [(q * n + i, q * n + (i + 1) % n, (q + 1) * n + (i + 1) % n, (q + 1) * n + i) for q in range(5) for i in range(n)], False)))
    P.append(torno("sillar_viejo", [(4.2, -.2), (4.2, -.004), (.8, -.002)], 72, tapas=False))
    for i in range(12):
        a = i / 12 * tau; u = Vector((math.cos(a), math.sin(a), 0)); t = Vector((-u.y, u.x, 0)); L = [u * (2.4 + 1.6 * q) + t * w * .42 for q, w in ((0, 0), (.25, .7), (.5, 1), (.75, .7), (1, 0), (.75, -.7), (.5, -1), (.25, -.7))]
        tira("talla", [p + Vector((0, 0, .008)) for p in L], rect(.05, .02), True, (0, 0, 1)); runa(u * 3.2 + Vector((0, 0, .008)), t, u, .17, .016); runa(u * 1.45 + Vector((0, 0, .008)), t, u, .13, .016)
        tira("bronce", [u * 2.42 + t * -.18 + Vector((0, 0, .02)), u * 2.62 + Vector((0, 0, .02)), u * 2.42 + t * .18 + Vector((0, 0, .02))], rect(.02, .012), arriba=(0, 0, 1))
    TOPE = 7000
elif CUAL == "portal":                     # hueco de 4 m por 6; cuatro huecos para cuatro esquirlas
    for s in (-1, 1):
        z = -.5
        while z < 3.6: h = r.uniform(.5, .7); piedra((s * 2.62, r.uniform(-.02, .02), z + h / 2), (1.2 + r.uniform(-.04, .06), 1.3 + r.uniform(-.04, .06), h - .015), "sillar", .03); z += h
        piedra((s * 2.62, 0, 3.72), (1.38, 1.46, .2), "talla", .015); P.append(torno("talla", [(.30, -.1), (.30, .3), (.22, .4), (.20, 3.4), (.30, 3.6)], 14, (s * 2.05, -.62, 0))); P.append(torno("talla", [(.30, -.1), (.30, .3), (.22, .4), (.20, 3.4), (.30, 3.6)], 14, (s * 2.05, .62, 0)))
        piedra((s * 3.0, 0, 4.9), (.7, 1.1, 2.4), "sillar", .04); P.append(torno("talla", [(.42, 6.05), (.42, 6.2), (.26, 6.35), (.12, 7.3), (.02, 7.6)], 8, (s * 3.0, 0, 0)))
    for k, (a, y) in enumerate(((2.25, 1.25), (2.62, 1.0))):
        B = ojiva(a, 3.8, 9); n = 13; L = [0]; [L.append(L[-1] + math.dist(B[i], B[i + 1])) for i in range(len(B) - 1)]
        def en(q): i = max(j for j in range(len(L) - 1) if L[j] <= q + 1e-6); f = (q - L[i]) / (L[i + 1] - L[i]); return Vector((B[i][0] * (1 - f) + B[i + 1][0] * f, 0, B[i][1] * (1 - f) + B[i + 1][1] * f))
        for j in range(n):
            p, q = en(L[-1] * j / n), en(L[-1] * (j + 1) / n); c = (p + q) / 2; o = cubo("talla" if (j + k) % 2 else "sillar", (0, 0, 0), ((q - p).length + .05, y, .46), .03, .02, 1); P.append(girar(o, -math.atan2(q.z - p.z, q.x - p.x), 'Y', c))
    for i, (x, z) in enumerate(((-2.62, 1.9), (-1.35, 6.35), (1.35, 6.35), (2.62, 1.9))):      # los cuatro huecos
        y = -.78 if i in (0, 3) else -.70; P.append(girar(torno("bronce", [(.30, 0), (.34, .05), (.28, .12), (.20, .12), (.17, .03), (.01, .02)], 20), pi / 2, 'X', (x, y + .06, z)))
        for j in range(6): a = j / 6 * tau; runa((x + math.cos(a) * .46, y + .10, z + math.sin(a) * .46), (-math.sin(a), 0, math.cos(a)), (math.cos(a), 0, math.sin(a)), .06)
    piedra((0, 0, -.18), (4.4, 1.5, .4), "talla", .02); TOPE = 9000
elif CUAL == "portal_hoja":                # una hoja; la otra es la misma girada. El gozne, en x = 0
    B = [(x + 2.02, z) for x, z in ojiva(2.02, 3.78, 9) if x <= .001]; cont = [(0, .02)] + B + [(2.0, .02)]; n = len(cont); V = []
    for y in (-.09, .09): V += [(x, y, z) for x, z in cont]
    P.append(normales(objeto("hoja", "bronce", V, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], False)))
    for s in (-1, 1):
        for z in (.35, 1.5, 2.65, 3.8): P.append(cubo("hierro", (1.0, s * .11, z), (1.94, .05, .16), .012)); [P.append(girar(torno("hierro", [(.05, 0), (.045, .02), (.02, .045), (.004, .05)], 8), s * -pi / 2, 'X', (x, s * -.135 * -1, z))) for x in (.2, .6, 1.0, 1.4, 1.8)]
        for c, h in ((.52, .52), (1.45, .52), (.52, 1.67), (1.45, 1.67), (.52, 2.82), (1.45, 2.82)): tira("bronce", [(c + a, s * .10, h + b) for a, b in [(-.33, 0)] + ojiva(.33, .42, 5) + [(.33, 0)]], rect(.03, .04), True)
        P.append(cubo("bronce", (1.92, s * .12, 2.4), (.16, .08, 4.6), .02))
    tira("hierro", [(1.72 + .17 * math.cos(a / 16 * tau), -.20, 2.12 + .17 * math.sin(a / 16 * tau)) for a in range(16)], redondo(.028, 7), True); TOPE = 5000
elif CUAL == "prisma":                     # el cristal que se bebe el color, sobre su pie
    for R, a, b in ((.72, -.3, .22), (.50, .15, .46)): P.append(torno("talla", [(R, a), (R, b - .05), (R - .05, b), (.02, b)], 8))
    for i in range(7):
        a = i * 2.4; k = 1.9 if i == 0 else r.uniform(.5, 1.0); R = .22 if i == 0 else r.uniform(.09, .13); o = torno("cristal_umbra", [(R * .7, 0), (R, k * .25), (R * .82, k * .74), (.01, k)], 6); [setattr(p, 'use_smooth', False) for p in o.data.polygons]
        aplicar(o, 'BEVEL', width=.008, segments=1, limit_method='ANGLE'); girar(o, 0 if i == 0 else r.uniform(.3, .75), 'X'); P.append(girar(o, a, 'Z', (math.sin(a) * -.1 * (i > 0), math.cos(a) * .1 * (i > 0), .40)))
    for i in range(8): a = (i + .5) / 8 * tau; runa((math.cos(a) * .672, math.sin(a) * .672, .06), (-math.sin(a), math.cos(a), 0), (0, 0, 1), .07)
    TOPE = 1600
elif CUAL == "losa_hora":                  # losa suelta de 2,6 m, con la esfera de un reloj
    o = piedra((0, 0, -.16), (2.6, 2.6, .32), "sillar", .04, .04, 3); tira("talla", [(1.02 * math.cos(i / 40 * tau), 1.02 * math.sin(i / 40 * tau), .0) for i in range(40)], rect(.05, .025), True, (0, 0, 1))
    for i in range(12): a = i / 12 * tau; u = Vector((math.cos(a), math.sin(a), 0)); tira("runa", [u * .76 + Vector((0, 0, .004)), u * (.92 if i % 3 else .96) + Vector((0, 0, .004))], rect(.03 if i % 3 == 0 else .016, .012), arriba=(0, 0, 1))
    for a, L in ((1.1, .62), (2.6, .42)): tira("bronce", [Vector((0, 0, .015)), Vector((math.cos(a) * L, math.sin(a) * L, .015))], rect(.028, .012), arriba=(0, 0, 1))
    for i in range(5): roca((r.uniform(-.8, .8), r.uniform(-.8, .8), -.42), (r.uniform(.35, .6), r.uniform(.35, .6), r.uniform(.25, .5)), "pena_umbral")
    TOPE = 1500
elif CUAL.startswith("isla"):              # un trozo de tierra arrancado, con raíces de roca hacia abajo
    q = int(CUAL[-1]); s = 7.7 * q; n, m = 30, 9; V, C = [], []; H = (9.0, 13.0)[q - 1]; R0 = (5.0, 4.2)[q - 1]
    for k in range(m + 1):
        t = k / m
        for i in range(n):
            a = i / n * tau; d = Vector((math.cos(a), math.sin(a), 0)); R = R0 * (1 - t) ** (.62 if q == 1 else .8) * (1 + .34 * noise.noise(d * 1.6 + Vector((s, 0, t * 1.4))) + .20 * noise.noise(d * 4 + Vector((0, s, t * 4)))) + .02; V.append((d.x * R, d.y * R, -H * t * (1 + .25 * noise.noise(d * 2.2 + Vector((s, s, 0)))) - (0 if k else -.05)))
    for k in range(m): C += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    V.append((0, 0, .35)); C += [(len(V) - 1, i, (i + 1) % n) for i in range(n)]; P.append(normales(objeto("isla", "pena_umbral", V, C, False)))
    for i in range(5): a = r.random() * tau; roca((math.cos(a) * R0 * .55, math.sin(a) * R0 * .55, .1), (r.uniform(.4, .9), r.uniform(.4, .9), r.uniform(.3, .8)))
    TOPE = 1500
elif CUAL == "peana":
    for R, a, b in ((1.25, -.3, .16), (1.0, .1, .34), (.78, .3, .72)): P.append(torno("talla", [(R, a), (R, b - .05), (R - .05, b), (.02, b)], 24))
    for i in range(12): a = i / 12 * tau; runa((math.cos(a) * .79, math.sin(a) * .79, .50), (-math.sin(a), math.cos(a), 0), (0, 0, 1), .075)
    TOPE = 2200
elif CUAL == "quicio":                     # las piedras que la grieta levanta a su alrededor: hueco de 2,8 por 5,4
    for i in range(16):
        a = i / 16 * tau + .1
        if .60 * pi * 2 < a < .90 * pi * 2: continue
        roca((math.cos(a) * 1.95, r.uniform(-.25, .25), 2.5 + math.sin(a) * 3.0), (r.uniform(.28, .5), r.uniform(.25, .45), r.uniform(.35, .7)), corte=2)
    for s in (-1, 1): roca((s * 1.9, 0, .1), (.8, .8, .9)); roca((s * 2.7, .2, -.1), (.7, .8, .5)); [roca((s * r.uniform(2.6, 3.6), r.uniform(-.6, .6), r.uniform(1.5, 5)), (r.uniform(.12, .24),) * 3, corte=1) for _ in range(4)]
    TOPE = 3200
for o in P: o.data.validate()
o = unir(P, CUAL); aligerar(o, TOPE); sombrear(o, .9 if CUAL in ("muro", "portal", "columna", "silla") else .6, 32); guardar(o, SALIDA)
