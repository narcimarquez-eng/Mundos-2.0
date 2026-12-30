"""Piezas nuevas del cruce. uso: python cruce2.py <troncos|tronco|totem|garita|carreta|almiar|espantapajaros|cancela> <salida.glb>
El frente mira a -Y. Los troncos sueltos van tumbados a lo largo de X, con el eje en el origen; la carreta lleva las varas hacia -Y."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
CUAL, SALIDA = sys.argv[1:3]; limpiar(sum(map(ord, CUAL))); r = random; P = []; TOPE = 9000; pi, tau = math.pi, math.tau
def mover(o, en): o.location = Vector(o.location) + Vector(en); fijar(o); return o
def girar(o, ang, eje, en=(0, 0, 0)): bpy.context.view_layer.update(); o.matrix_world = Matrix.Translation(en) @ Matrix.Rotation(ang, 4, eje) @ Matrix.Translation(-Vector(en)) @ o.matrix_world; fijar(o); return o
def tabla(c, m, mat="madera", tosco=.02, bisel=.01, corte=2): P.append(cubo(mat, c, m, bisel, tosco, corte)); return P[-1]
def tira(mat, cam, sec, cerrado=False, arriba=(0, 1, 0)): P.append(barrer(mat, cam, sec, cerrado, Vector(arriba))); return P[-1]
def palo(a, b, g, **k): P.append(madera(a, b, g, **k)); return P[-1]
def rect(a, b): return [(-a, -b), (-a, b), (a, b), (a, -b)]
def soga(cam, g=.022, cerrado=False): return tira("mimbre", cam, redondo(g, 7), cerrado, (0, 0, 1))
def leno(en, L, R, s=None):
    """Un tronco tumbado en X, con corteza desigual, muñones y los cortes claros con sus anillos."""
    s = r.random() * 90 if s is None else s; n = 16; q = []
    o = barrer("corteza", [(-L / 2 + L * i / 9, .03 * math.sin(i * .9 + s), .03 * math.cos(i * .7 + s)) for i in range(10)], redondo(R, n))
    for v in o.data.vertices:
        if abs(v.co.x) < L / 2 - .01: v.co.y *= 1 + .16 * noise.noise(v.co * 2.6 + Vector((s, 0, 0))); v.co.z *= 1 + .16 * noise.noise(v.co * 2.6 + Vector((0, s, 0)))
    q.append(o)
    for l in (-1, 1):
        q.append(torno("miga", [(R * .93, 0), (R * .90, .012), (R * .62, .008), (R * .60, .014), (R * .32, .010), (R * .30, .016), (.004, .012)], n)); girar(q[-1], l * pi / 2, 'Y'); mover(q[-1], (l * (L / 2 - .004), .03 * math.sin(s + (8.1 if l > 0 else 0)), .03 * math.cos(s + (6.3 if l > 0 else 0))))
    for i in range(3):
        a, x = r.random() * tau, r.uniform(-L * .4, L * .4); u = Vector((.25, math.cos(a), math.sin(a))); q.append(barrer("corteza", [Vector((x, 0, 0)) + u * R * .7, Vector((x, 0, 0)) + u * R * 1.35], redondo(R * .2, 7)))
    for o in q: mover(o, en)
    P.extend(q)

OSC = .6
if CUAL == "tronco": leno((0, 0, 0), 4.6, .33, 3.0); TOPE = 620
elif CUAL == "troncos":                    # siete troncos apilados contra cuatro estacas, atados con dos sogas; ruedan hacia -Y
    R = .33
    for f, m in enumerate((4, 3)):
        for i in range(m - 0 if f == 0 else m): leno((r.uniform(-.12, .12), (i - (m - 1) / 2) * R * 2.06, R + f * R * 1.76), 4.6 + r.uniform(-.2, .2), R * r.uniform(.94, 1.04))
    for x in (-1.55, 1.55):
        palo((x, -1.62, -.4), (x, -1.46, 1.35), .085); palo((x, 1.62, -.4), (x, 1.5, 1.6), .095); palo((x, -2.3, -.1), (x, -1.55, .8), .06)
        c = [(x + .2, y, z) for y, z in ((-1.5, .30), (-1.32, .82), (-.98, 1.20), (-.35, 1.31), (.35, 1.31), (.98, 1.20), (1.36, .8), (1.5, .3))]; soga(c, .03); soga([(p[0] + .07, p[1], p[2] + .012) for p in c], .03)
        for k in range(3): soga([(x + .115 * math.cos(i / 12 * tau), -1.5 + .115 * math.sin(i / 12 * tau), .9 + k * .055) for i in range(12)], .026, True)
    TOPE = 5200
elif CUAL == "totem":                      # tres caras talladas en un tronco, cuernos, trapos y un ojo que arde
    P.append(torno("carbon", curva([(.34, -.3), (.36, .05), (.31, .30), (.34, .55), (.33, .95), (.27, 1.02), (.33, 1.1), (.35, 1.5), (.33, 1.85), (.26, 1.93), (.32, 2.0), (.34, 2.4), (.27, 2.75), (.02, 2.85)], 3), 20))
    for v in P[0].data.vertices: v.co += Vector((v.co.x, v.co.y, 0)) * .14 * noise.noise(v.co * 4)
    for h, k in ((.62, 1.0), (1.50, 1.05), (2.36, 1.1)):
        for s in (-1, 1):
            o = tabla((s * .125 * k, -.31, h + .16), (.17 * k, .09, .05), "madera", .02, .012); girar(o, s * .38, 'Y', (s * .125 * k, -.31, h + .16))
            P.append(torno("runa", [(.045 * k, 0), (.04 * k, .02), (.01, .03)], 10)); girar(P[-1], pi / 2, 'X'); mover(P[-1], (s * .125 * k, -.325, h + .075))
            o = tabla((s * .35, -.05, h + .04), (.1, .2, .3), "madera", .03, .02)
        tabla((0, -.36, h), (.09 * k, .14, .2), "madera", .02, .015)
        tira("mOscuro", [(x, -.325 - .02 * math.cos(x * 8), h - .19 + .05 * abs(x) * 6) for x in (-.17, -.09, 0, .09, .17)], rect(.05, .02), arriba=(0, 1, 0))
        for x in (-.12, -.04, .04, .12): P.append(torno("cal", [(.02, 0), (.004, .085)], 6)); mover(P[-1], (x, -.35, h - .235))
    for s in (-1, 1): tira("cal", [(s * (.24 + .42 * math.sin(i / 8 * 1.9)), -.02, 2.52 + .62 * (i / 8) ** 1.5) for i in range(9)], redondo(.055, 8)); o = P[-1]; [setattr(v, "co", v.co) for v in o.data.vertices]
    P.append(torno("runa", [(.03, 2.84), (.11, 2.90), (.13, 3.0), (.09, 3.1), (.01, 3.2)], 12))
    for i in range(7):
        a = i / 7 * tau + .3; x, y = .36 * math.cos(a), .36 * math.sin(a); tira("tela_roja" if i % 2 else "cuero", [(x, y, 1.98), (x * 1.15, y * 1.15, 1.8), (x * 1.08, y * 1.08, 1.62 - r.random() * .15)], rect(.05, .006), arriba=(x, y, 0))
    soga([(.345 * math.cos(i / 20 * tau), .345 * math.sin(i / 20 * tau), 1.98) for i in range(20)], .028, True); soga([(.34 * math.cos(i / 20 * tau), .34 * math.sin(i / 20 * tau), 1.06) for i in range(20)], .028, True)
    for i in range(9):
        a = i / 9 * tau; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.17, location=(.5 * math.cos(a), .5 * math.sin(a), .03)); o = bpy.context.object; o.scale = (r.uniform(.8, 1.4), r.uniform(.8, 1.3), r.uniform(.6, .9)); o.rotation_euler = (0, 0, a); o.data.materials.append(material("pena")); fijar(o); P.append(o)
    TOPE = 5200
elif CUAL == "garita":                     # caseta de guardia de 1,6 m, vieja, con su banco, su gancho y su tejadillo de tablas
    for x in (-.8, .8):
        for y in (-.7, .7): palo((x, y, -.3), (x * .96, y * .96, 2.55), .085)
    for l in (-1, 1):
        for i in range(9):
            if (l, i) in ((1, 6), (-1, 3)): continue
            o = tabla((l * .86, 0, .16 + i * .245), (.045, 1.55, .225), "madera", .015, .01, 1); girar(o, r.uniform(-.025, .025), 'X', (0, 0, .2 + i * .25))
    for i in range(7): o = tabla((-.69 + i * .23, .78, 1.12), (.215, .045, 2.2 + r.uniform(-.08, .06)), "madera", .015, .01, 1); girar(o, r.uniform(-.02, .02), 'Y', (0, 0, 1))
    for i in range(6): tabla((-.68 + i * .27, 0, .05), (.25, 1.5, .06), "madera", .015, .01, 1)
    for l in (-1, 1):
        for f in range(4):
            for i in range(5):
                o = tabla((-.95 + i * .475, 0, 0), (.45, .40, .035), "madera", .02, .008, 1); girar(o, l * .62, 'X'); mover(o, (0, l * (.17 + f * .27), 3.02 - f * .195 + .02 * (i % 2)))
    palo((-1.2, 0, 3.10), (1.2, 0, 3.12), .06); tabla((0, .48, .55), (1.45, .34, .06)); tabla((-.5, .5, .28), (.08, .28, .5)); tabla((.5, .5, .28), (.08, .28, .5))
    P.append(torno("bronce", curva([(.02, .34), (.07, .33), (.10, .24), (.12, .10), (.17, 0), (.15, 0), (.10, .1), (.02, .30)], 3), 18)); mover(P[-1], (.0, -.82, 2.12)); tira("hierro", [(0, -.70, 2.5), (0, -.82, 2.55), (0, -.82, 2.44)], rect(.02, .02), arriba=(1, 0, 0)); soga([(0, -.82, 2.15), (.01, -.83, 1.75)], .012)
    palo((-1.02, -.95, -.05), (-.88, -.62, 2.6), .03, tramos=5); P.append(torno("acero", [(.045, 0), (.05, .06), (.075, .10), (.01, .42)], 4)); mover(P[-1], (-.88, -.62, 2.58))
    TOPE = 5200
elif CUAL == "carreta":                    # de dos ruedas, con sacos, un barril y la lona recogida
    for i in range(5): tabla((-.56 + i * .28, .35, .86), (.265, 2.5, .06), "madera", .015, .01, 2)
    for l in (-1, 1):
        palo((l * .62, 1.7, .80), (l * .46, -2.75, .98), .055, tuerce=.006); 
        for h in (1.08, 1.34): tabla((l * .74, .35, h), (.05, 2.5, .15), "madera", .015, .01, 2)
        for y in (-.75, .35, 1.45): palo((l * .74, y, .75), (l * .80, y, 1.55), .04, tramos=4)
        cx = l * 1.0; Rr = .62
        tira("madera", [(cx, .45 + Rr * math.cos(i / 26 * tau), .62 + Rr * math.sin(i / 26 * tau)) for i in range(26)], rect(.045, .05), True, (1, 0, 0)); tira("hierro", [(cx, .45 + (Rr + .055) * math.cos(i / 26 * tau), .62 + (Rr + .055) * math.sin(i / 26 * tau)) for i in range(26)], rect(.01, .05), True, (1, 0, 0))
        for i in range(8): a = i / 8 * tau + .2; palo((cx, .45, .62), (cx, .45 + Rr * math.cos(a), .62 + Rr * math.sin(a)), .03, tuerce=0, n=7, tramos=2)
        P.append(torno("madera", [(.10, -.13), (.12, -.05), (.12, .05), (.09, .14), (.03, .16)], 14)); girar(P[-1], l * pi / 2, 'Y'); mover(P[-1], (cx, .45, .62))
    palo((-1.05, .45, .62), (1.05, .45, .62), .055); tabla((0, 1.6, 1.12), (1.45, .05, .5)); tabla((0, -.9, 1.02), (1.45, .05, .28)); tabla((0, -.62, 1.36), (1.4, .34, .05))
    palo((-.52, -2.3, .97), (.52, -2.3, .97), .035)
    for x, y, z, k in ((-.32, .1, 1.08, 1), (.34, .25, 1.08, 1.05), (-.3, .8, 1.08, .95), (.02, .45, 1.42, 1)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.32, location=(0, 0, 0)); o = bpy.context.object; o.scale = (1.05 * k, 1.3 * k, .72 * k)
        fijar(o); [setattr(v, "co", v.co * (1 + .16 * noise.noise(v.co * 5 + Vector((x * 9, y * 9, 0))))) for v in o.data.vertices]; o.rotation_euler = (0, 0, r.uniform(-.5, .5)); o.location = (x, y, z); o.data.materials.append(material("lona")); fijar(o); P.append(o)
        for p in o.data.polygons: p.use_smooth = True
    P.append(torno("madera", curva([(.21, 0), (.26, .16), (.275, .3), (.26, .44), (.21, .6)], 3), 16)); mover(P[-1], (.36, 1.2, .9))
    for z in (.98, 1.12, 1.30, 1.42): P.append(torno("hierro", [(.268, 0), (.283, .005), (.283, .035), (.268, .04)], 16, tapas=False)); mover(P[-1], (.36, 1.2, z))
    tira("tela_roja", [(-.78, -.2, 1.48), (-.86, .3, 1.42), (-.84, .9, 1.47)], redondo(.09, 8), arriba=(0, 0, 1)); TOPE = 6500
elif CUAL == "almiar":                     # montón de paja alrededor de un palo, algo comido por un lado
    P.append(torno("paja", curva([(1.25, -.1), (1.42, .25), (1.45, .8), (1.32, 1.3), (1.0, 1.85), (.55, 2.35), (.12, 2.72), (.02, 2.75)], 3), 30)); palo((0, 0, 2.3), (.05, 0, 3.3), .05)
    for v in P[0].data.vertices: d = Vector((v.co.x, v.co.y, 0)); a = math.atan2(v.co.y, v.co.x); v.co += d * (.10 * noise.noise(v.co * 2.2) - .22 * math.exp(-((a + 1.3) / .5) ** 2) * max(0, 1 - v.co.z / 1.5))
    for i in range(230):
        a = r.random() * tau; h = r.uniform(.05, 2.4); R = 1.45 if h < .8 else 1.45 - (h - .8) * .30 if h < 1.3 else 1.30 - (h - 1.3) * .58 if h < 1.85 else .98 - (h - 1.85) * .9; L = r.uniform(.3, .6); u = Vector((math.cos(a), math.sin(a), 0)); w = Vector((-u.y, u.x, 0)) * r.uniform(-.2, .2)
        p = u * R * .95 + Vector((0, 0, h)); tira("paja", [p, p + u * .10 + w * .5 - Vector((0, 0, L * .4)), p + u * .20 + w - Vector((0, 0, L))], rect(.035, .006), arriba=tuple(u))
    soga([(1.12 * math.cos(i / 24 * tau), 1.12 * math.sin(i / 24 * tau), 1.82) for i in range(24)], .03, True); TOPE = 4600; OSC = .4
elif CUAL == "espantapajaros":             # chaqueta vieja, sombrero de ala y un cuervo de trapo que no asusta a nadie
    palo((0, 0, -.4), (0, 0, 2.0), .045); palo((-.85, 0, 1.45), (.85, 0, 1.5), .035)
    P.append(torno("lona", curva([(.30, .72), (.27, .95), (.24, 1.2), (.27, 1.42), (.17, 1.56), (.06, 1.6)], 3), 16)); P[-1].scale = (1, .62, 1); fijar(P[-1])
    for l in (-1, 1): tira("tela_azul" if l < 0 else "lona", [(l * .18, 0, 1.46), (l * .48, .02, 1.45), (l * .74, 0, 1.44 + .02 * l)], redondo(.10, 9, .8), arriba=(0, 0, 1))
    P.append(torno("tela_azul", curva([(.315, .68), (.285, .95), (.25, 1.2), (.28, 1.42), (.18, 1.55)], 3), 16, tapas=False)); P[-1].scale = (1.03, .68, 1); fijar(P[-1])
    b = bmesh.new(); b.from_mesh(P[-1].data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.calc_center_median().y < 0 and abs(f.calc_center_median().x) < .09], context='FACES'); b.to_mesh(P[-1].data); b.free(); aplicar(P[-1], 'SOLIDIFY', thickness=.018)
    P.append(torno("lona", curva([(.05, 1.58), (.13, 1.64), (.165, 1.78), (.15, 1.92), (.05, 2.0)], 3), 14)); soga([(.075 * math.cos(i / 12 * tau), .075 * math.sin(i / 12 * tau), 1.6) for i in range(12)], .016, True)
    P.append(torno("paja", curva([(.40, 1.90), (.38, 1.93), (.17, 1.95), (.15, 2.05), (.09, 2.2), (.02, 2.26)], 3), 18)); girar(P[-1], .12, 'X', (0, 0, 1.9))
    for s in (-1, 1): tira("mOscuro", [(s * .06 - .02, -.155, 1.83), (s * .06 + .02, -.155, 1.79)], rect(.008, .006)); tira("mOscuro", [(s * .06 + .02, -.155, 1.83), (s * .06 - .02, -.155, 1.79)], rect(.008, .006))
    tira("mOscuro", [(x, -.163 + abs(x) * .1, 1.70 + abs(x) * .3) for x in (-.07, -.03, 0, .03, .07)], rect(.007, .006))
    for (x, z, dx, dz) in [(l * .84, 1.46, l, 0) for l in (-1, 1)] * 7 + [(0, .72, 0, -1)] * 16:
        q = Vector((x + (r.uniform(-.2, .2) if dz else 0), r.uniform(-.1, .1), z + (0 if dz else r.uniform(-.04, .04)))); L = r.uniform(.12, .26); tira("paja", [q, q + Vector((dx * L + r.uniform(-.05, .05), r.uniform(-.05, .05), dz * L + r.uniform(-.05, .05)))], rect(.012, .005))
    TOPE = 4200
elif CUAL == "cancela":                    # puerta de redil de 2,4 m; gira por el extremo -X
    palo((0, 0, -.1), (0, 0, 1.45), .06, tuerce=.004); palo((2.4, 0, .12), (2.4, 0, 1.3), .045, tuerce=.004)
    for z in (.25, .55, .85, 1.18): palo((0, 0, z), (2.4, 0, z + .02), .035, tuerce=.008)
    palo((.05, .05, .25), (2.35, .05, 1.16), .032); TOPE = 1100
for o in P: o.data.validate()
o = unir(P, CUAL); aligerar(o, TOPE); sombrear(o, OSC, 32); guardar(o, SALIDA)
