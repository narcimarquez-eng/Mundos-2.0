"""Espejo, lente, estante de frascos y nenúfar de Claraluz. uso: python ermita_piezas.py <espejo|lente|botellas|nenufar> <salida.glb>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
CUAL, SALIDA = sys.argv[1:3]; limpiar({"espejo": 3, "lente": 5, "botellas": 7, "nenufar": 11}[CUAL]); r = random
def circulo(c, R, n, plano='xz', a0=0, a1=math.tau): return [(c[0] + R * math.cos(a0 + (a1 - a0) * i / n), c[1], c[2] + R * math.sin(a0 + (a1 - a0) * i / n)) if plano == 'xz' else (c[0], c[1] + R * math.cos(a0 + (a1 - a0) * i / n), c[2] + R * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + (0 if a1 - a0 > 6.28 else 1))]
def bola(mat, en, R, chato=1): bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=R, location=en); o = bpy.context.object; o.scale.y = chato; fijar(o); o.data.materials.append(material(mat)); [setattr(f, "use_smooth", True) for f in o.data.polygons]; return o
def girar(o, ang, eje, en=(0, 0, 0)): o.matrix_world = Matrix.Translation(en) @ Matrix.Rotation(ang, 4, eje) @ o.matrix_world; fijar(o); return o
P = []
moldura = [(-.045, -.035), (-.050, 0), (-.045, .035), (-.020, .060), (.004, .066), (.022, .056), (.030, .036), (.046, .030), (.052, 0), (.046, -.030), (.030, -.036), (.022, -.056), (.004, -.066), (-.020, -.060)]
if CUAL == "espejo":
    pie = torno("talla", [(.46, -.3), (.46, .02), (.44, .05), (.40, .06), (.385, .09), (.40, .12), (.38, .15), (.30, .18), (.255, .24), (.24, .32), (.255, .39), (.30, .43), (.345, .45), (.35, .49), (.33, .52), (0.10, .525)], 28)
    for v in pie.data.vertices: v.co += Vector((v.co.x, v.co.y, 0)).normalized() * .014 * noise.noise(v.co * 6)      # piedra gastada
    P.append(pie); P.append(torno("bronce", curva([(.09, .50), (.10, .535), (.055, .56), (.042, .60), (.060, .635), (.045, .66), (.03, .70)], 2), 14))
    cy = 1.45; P.append(barrer("bronce", circulo((0, 0, cy), .625, 44), [(x, y) for x, y in moldura], cerrado=True, arriba=Vector((0, 1, 0))))
    P.append(barrer("bronce", circulo((0, 0, cy), .76, 26, a0=math.pi * .97, a1=math.pi * 2.03), redondo(.034, 9, 1.25), arriba=Vector((0, 1, 0))))
    for s in (-1, 1):
        P.append(girar(torno("bronce", [(.03, 0), (.05, .01), (.05, .03), (.034, .045), (.034, .10), (.052, .115), (.052, .135), (.02, .15)], 12), s * math.pi / 2, 'Y', (s * .655, 0, cy)))
        P.append(bola("bronce", (s * .825, 0, cy), .042))
        z = s * -.028; n = 40; V, C = [(0, z * 1.5, cy)], []                                # disco algo abombado
        for k in (.33, .66, 1): V += [(math.cos(i / n * math.tau) * .60 * k, z * (1.5 - .5 * k * k), cy + math.sin(i / n * math.tau) * .60 * k) for i in range(n)]
        C = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + k * n + i, 1 + (k + 1) * n + i, 1 + (k + 1) * n + (i + 1) % n, 1 + k * n + (i + 1) % n) for k in (0, 1) for i in range(n)]
        o = objeto("disco", "espejo", V, C); [f.flip() for f in o.data.polygons if f.normal.y * -s < 0]; P.append(o)
    for i in range(8): a = i / 8 * math.tau + .39; P.append(bola("bronce", (math.cos(a) * .628, 0, cy + math.sin(a) * .628), .024, 3.0))
elif CUAL == "lente":
    for i in range(3):
        a = i * 2.094 + .5; f = Vector((math.cos(a), math.sin(a), 0)); P.append(madera(f * .60 + Vector((0, 0, -.3)), f * .07 + Vector((0, 0, .98)), .046, tramos=8)); P.append(barrer("hierro", [f * .335 + Vector((.052 * math.cos(b / 10 * math.tau), .052 * math.sin(b / 10 * math.tau), .33)) for b in range(10)], [(-.006, -.03), (-.006, .03), (.006, .03), (.006, -.03)], cerrado=True))
    P.append(torno("bronce", curva([(.05, .84), (.13, .87), (.14, .92), (.09, .96), (.05, .99), (.045, 1.02)], 2), 18))
    P.append(barrer("bronce", circulo((0, 0, 1.45), .50, 44, 'yz'), [(x * .8, y * 1.35) for x, y in moldura], cerrado=True, arriba=Vector((1, 0, 0))))
    P.append(barrer("bronce", circulo((0, 0, 1.45), .60, 24, 'yz', math.pi * .97, math.pi * 2.03), redondo(.028, 8), arriba=Vector((1, 0, 0))))
    for s in (-1, 1): P.append(girar(torno("bronce", [(.026, 0), (.042, .01), (.042, .03), (.026, .05), (.026, .09), (.048, .10), (.048, .13), (.01, .14)], 12), s * -math.pi / 2, 'X', (0, s * .52, 1.45)))
    n = 36; V, C = [(.115, 0, 1.45), (-.115, 0, 1.45)], []
    for s in (1, -1):
        b = len(V)
        for k in range(1, 7): t = k / 6; V += [(s * (.115 - .10 * t * t), math.cos(i / n * math.tau) * .475 * t, 1.45 + math.sin(i / n * math.tau) * .475 * t) for i in range(n)]
        C += [(0 if s > 0 else 1, b + i, b + (i + 1) % n) for i in range(n)] + [(b + k * n + i, b + (k + 1) * n + i, b + (k + 1) * n + (i + 1) % n, b + k * n + (i + 1) % n) for k in range(5) for i in range(n)]
    P.append(normales(objeto("cristal", "lente", V, C)))
elif CUAL == "botellas":
    for x in (-1.12, 1.12):
        for y in (-.17, .17): P.append(madera((x, y, -.25), (x, y * .9, 1.86), .036, tramos=7))
        P.append(madera((x, -.2, .12), (x, .2, .12), .024, tramos=3))
    for z in (.45, 1.0, 1.55):
        for y in (-.115, .115): P.append(cubo("madera", (r.uniform(-.02, .02), y, z), (2.42, .215, .038), .007, .010, 2))
        P.append(madera((-1.2, .2, z + .20), (1.2, .2, z + .20), .016, tramos=6))
    F = [[(.80, 0), (1, .04), (1.0, .50), (.92, .60), (.40, .72), (.30, .78), (.29, .93), (.40, .95), (.40, 1), (.27, 1)],      # botella
         [(.55, 0), (.85, .08), (1.15, .30), (1.05, .52), (.55, .68), (.30, .76), (.28, .90), (.42, .95), (.40, 1), (.26, 1)],    # redoma
         [(.85, 0), (.95, .05), (.80, .40), (.52, .66), (.36, .78), (.34, .90), (.50, .94), (.50, 1), (.32, 1)],                 # matraz
         [(.90, 0), (1.0, .05), (1.0, .74), (.92, .82), (.72, .86), (.72, .92), (.84, .94), (.84, 1), (.68, 1)]]                 # tarro
    T = ["vaso_ambar", "vaso_verde", "vaso_azul", "vaso_violeta", "vaso_rojo"]
    for z in (.472, 1.022, 1.572):
        x = -.98
        while x < .98:
            t = r.randrange(4); h = [.38, .27, .30, .22][t] * r.uniform(.85, 1.12); R = [.066, .088, .092, .082][t] * r.uniform(.9, 1.1); x += R * 1.15; y = r.uniform(-.05, .05); perfil = [(a * R, b * h) for a, b in F[t]]
            o = torno(r.choice(T), curva(perfil, 1), 14, (x, y, z)); a = o.data.color_attributes.new("tono", 'BYTE_COLOR', 'CORNER')
            for l in o.data.loops: q = (o.data.vertices[l.vertex_index].co.z - z) / h; a.data[l.index].color = (1, 1, 1, .55 if q > .9 or q < .04 else 1)
            P.append(o)
            if r.random() < .8: b, c = perfil[-1]; P.append(torno("corcho", [(b * .95, c - .01), (b * 1.0, c + .012), (b * 1.12, c + .03), (b * .9, c + .036)], 9, (x, y, z)))
            x += R * 1.1 + r.uniform(.01, .06)
else:
    for i in range(4):          # hojas: redondas, con su corte y el borde algo levantado
        a = i * 1.9 + r.uniform(-.3, .3); d = (0 if i == 0 else r.uniform(.34, .52)); cx, cy = math.cos(a) * d, math.sin(a) * d; R = r.uniform(.20, .30); corte = r.uniform(0, 6.28); n = 16; V, C, UV = [(cx, cy, .004 + i * .003)], [], []
        for k in (.55, .92, 1.0): V += [(cx + math.cos(corte + .16 + t / n * 5.96) * R * k * (1 + .03 * math.sin(t * 2.1 + i)), cy + math.sin(corte + .16 + t / n * 5.96) * R * k, .004 + i * .003 + (.018 if k == 1 else .002) * (1 + math.sin(t * .8 + i)) * (k > .9)) for t in range(n + 1)]
        C = [(0, 1 + t, 2 + t) for t in range(n)] + [(1 + k * (n + 1) + t, 1 + (k + 1) * (n + 1) + t, 2 + (k + 1) * (n + 1) + t, 2 + k * (n + 1) + t) for k in (0, 1) for t in range(n)]
        o = objeto("hoja", "nenufar", V, C); ton = r.uniform(.75, 1.15); q = o.data.color_attributes.new("tono", 'BYTE_COLOR', 'CORNER')
        for l in o.data.loops: vi = l.vertex_index; k = 1.25 if vi == 0 else 1.0 + .22 * (vi % 2) if vi <= 17 else .80; k *= ton; q.data[l.index].color = ((k * 1.5, k, k * .8, 1) if vi > 34 else (k, k, k, 1))
        P.append(o)
    F = Vector((.16, -.13, .02))
    for capa, (m, L, w, abre) in enumerate([(8, .150, .036, .30), (8, .125, .034, .72), (6, .095, .028, 1.12)]):
        for i in range(m):          # pétalos en cuchara, redondeados
            a = (i + capa * .5) / m * math.tau; D, X = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); V = []
            for t, s in ((0, .35), (.4, 1), (.75, .85), (1, 0)):
                e = abre + .55 * t; q = F + D * (L * t * math.cos(abre) + .012) + Vector((0, 0, L * t * math.sin(e) * 1.0)); al = Vector((0, 0, .010 * s))
                V += [q - X * w * s + al, q, q + X * w * s + al] if s else [q]
            C = [(0, 1, 4, 3), (1, 2, 5, 4), (3, 4, 7, 6), (4, 5, 8, 7), (6, 7, 9), (7, 8, 9)]; o = objeto("petalo", "petalo", V, C); q = o.data.color_attributes.new("tono", 'BYTE_COLOR', 'CORNER')
            for l in o.data.loops: k = l.vertex_index; b = (1.0, .92, .95) if k < 3 else (1.0, .95, .97) if k < 6 else (1.0, .62, .80); q.data[l.index].color = (*b, 1)
            P.append(o)
    P.append(torno("polen", [(.012, 0), (.026, .02), (.030, .045), (.012, .055)], 8, F))
o = unir(P, CUAL); sombrear(o, .25, 48, .3 if CUAL == "nenufar" else .55); guardar(o, SALIDA)
