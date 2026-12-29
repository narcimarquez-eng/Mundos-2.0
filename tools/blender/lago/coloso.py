"""El Guardián Colosal: nueve metros de piedra, hierro y bronce, con esqueleto y animaciones hechas aquí. uso: python coloso.py <salida.glb>
Cada pieza va entera a un hueso. Los huesos apuntan todos hacia arriba y sin giro: en cada pose, x cabecea (más = hacia delante lo que sube), y gira y z ladea."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
from mathutils import Euler
SALIDA = sys.argv[1]; limpiar(12); r = random; tau, pi = math.tau, math.pi; PIEZAS = []
H = {"cadera": (0, 0, 4.0, None), "torso": (0, .05, 4.7, "cadera"), "cabeza": (0, -.35, 7.55, "torso")}
for s, l in ((1, "i"), (-1, "d")):
    H |= {"brazo_" + l: (s * 2.05, .05, 6.85, "torso"), "codo_" + l: (s * 2.45, .1, 4.75, "brazo_" + l), "mano_" + l: (s * 2.5, 0, 2.85, "codo_" + l), "dedos_" + l: (s * 2.5, -.25, 2.1, "mano_" + l),
          "muslo_" + l: (s * .95, 0, 3.85, "cadera"), "pierna_" + l: (s * 1.05, -.05, 2.15, "muslo_" + l), "pie_" + l: (s * 1.08, .05, .55, "pierna_" + l)}

def a(h, o):
    g = o.vertex_groups.new(name=h); g.add(range(len(o.data.vertices)), 1.0, 'REPLACE'); PIEZAS.append(o); return o
def mover(o, en): o.location = Vector(o.location) + Vector(en); fijar(o); return o
def girar(o, ang, eje, en=(0, 0, 0)): o.matrix_world = Matrix.Translation(en) @ Matrix.Rotation(ang, 4, eje) @ o.matrix_world; fijar(o); return o
def bloque(h, c, m, mat="coloso", tosco=.10, bisel=.09, corte=3, punta=1.0, giro=None):
    """Un sillar grande y gastado; `punta` estrecha lo de arriba."""
    o = cubo(mat, (0, 0, 0), m, bisel, tosco, corte)
    for v in o.data.vertices: k = 1 + (punta - 1) * (v.co.z / m[2] + .5); v.co.x *= k; v.co.y *= k
    if giro: o.rotation_euler = giro; fijar(o)
    return a(h, mover(o, c))
def aro(h, c, R, g, mat="bronce", eje=None, ang=0, n=28, sec=8):
    o = barrer(mat, [(R * math.cos(i / n * tau), R * math.sin(i / n * tau), 0) for i in range(n)], redondo(g, sec), True)
    if eje: girar(o, ang, eje)
    return a(h, mover(o, c))
def bola(h, c, R, mat="bronce", n=16): return a(h, mover(torno(mat, [(R * math.sin(pi * i / 8) + .004, -R * math.cos(pi * i / 8)) for i in range(9)], n), c))
def eje_x(h, c, R, L, mat="hierro", n=18):
    return a(h, mover(girar(torno(mat, [(R * .8, -L / 2), (R, -L / 2 + .06), (R, L / 2 - .06), (R * .8, L / 2)], n), pi / 2, 'Y'), c))
def barra(h, p, q, g, mat="hierro", n=8): return a(h, barrer(mat, [p, q], redondo(g, n), arriba=Vector((0, 1, .01))))
def runa(h, c, u, t, k=.16, g=.022):
    c, u, t = Vector(c), Vector(u), Vector(t); F = [[(-1, -.7), (1, -.7)], [(-1, 0), (0, .6), (1, 0)], [(0, -.6), (0, .7)], [(-1, .7), (.2, .1), (-1, -.5)], [(1, .6), (-1, .6), (1, -.5)]]
    for z in r.sample(F, 2): a(h, barrer("runa", [c + u * p * k + t * q * k for p, q in z], [(-g, -g), (-g, g), (g, g), (g, -g)], arriba=u.cross(t)))
def remaches(h, pts, eje, ang, R=.055):
    for p in pts: a(h, mover(girar(torno("bronce", [(R, 0), (R * .9, .03), (R * .4, .055), (.004, .06)], 7), ang, eje), p))

# Cadera
bloque("cadera", (0, .05, 3.95), (2.1, 1.35, .85), punta=1.12); eje_x("cadera", (0, 0, 3.80), .40, 2.7); aro("cadera", (0, .05, 4.38), .95, .10)
for x in (-.62, 0, .62): bloque("cadera", (x, -.70, 3.35), (.52, .16, 1.15 - abs(x) * .4), "bronce", .02, .04, 1, 1.15); runa("cadera", (x, -.80, 3.45), (1, 0, 0), (0, 0, 1), .15)
bloque("cadera", (0, .78, 3.4), (1.5, .16, 1.0), "bronce", .02, .04, 1, 1.15)
# Torso: columna de hierro, costillas de bronce y, dentro, la luz de todo lo que guarda
a("torso", torno("hierro", curva([(.52, 4.3), (.42, 4.6), (.42, 4.9), (.60, 5.1)], 3), 16, (0, .25, 0))); aro("torso", (0, .2, 4.62), .56, .07); aro("torso", (0, .2, 4.88), .54, .07)
bloque("torso", (0, .78, 6.05), (2.9, .85, 2.3), punta=1.08); bloque("torso", (0, .30, 5.15), (1.9, 1.35, .42), "coloso_claro", punta=1.2)
for s in (-1, 1):
    bloque("torso", (s * 1.28, -.10, 6.10), (.72, 1.35, 1.75), "coloso_claro", punta=1.15); bloque("torso", (s * 1.02, -.18, 7.12), (1.75, 1.75, .62), punta=.82, giro=(0, s * .16, 0)); eje_x("torso", (s * 1.75, .05, 6.85), .42, .7)
    for z in (5.55, 6.05, 6.55): remaches("torso", [(s * 1.30, -.80, z)], 'X', pi / 2, .08)
for z, k in ((5.45, .82), (5.82, .97), (6.19, 1.0), (6.56, .9)):
    a("torso", barrer("bronce", [(.98 * math.cos(t), -.25 - .74 * k * math.sin(t), z + .06 * math.sin(t)) for t in [pi * i / 14 for i in range(15)]], [(-.05, -.085), (-.05, .085), (.05, .085), (.05, -.085)]))
barra("torso", (0, -.98, 5.35), (0, -1.0, 6.75), .07, "bronce"); bola("torso", (0, -.32, 6.0), .46, "corazon", 20)
for i in range(9): t = i * 2.4; bola("torso", (math.cos(t) * .62, -.34 + math.sin(t) * .30, 5.42 + i * .13), r.uniform(.06, .11), "corazon", 8)
# El collar: doce sellos, uno por cada guardián
aro("torso", (0, -.05, 7.42), 1.28, .10, "hierro")
for i in range(12):
    t = i / 12 * tau; u = Vector((math.cos(t), math.sin(t), 0)); c = u * 1.42 + Vector((0, -.05, 7.44)); o = girar(torno("bronce", [(.27, -.05), (.29, 0), (.25, .05), (.20, .05), (.17, .02), (.01, .02)], 14), pi / 2 - .35, 'Y'); a("torso", mover(girar(o, t, 'Z'), c))
    runa("torso", c + u * .06 + Vector((0, 0, .04)), (-u.y, u.x, 0), (-u.x * .35, -u.y * .35, .94), .10, .016)
# La espalda: el armario donde lo guarda
bloque("torso", (0, 1.38, 5.35), (2.3, .75, .22), "bronce", .02, .04, 1); bloque("torso", (0, 1.38, 7.30), (2.5, .85, .24), "bronce", .02, .04, 1)
for x in (-1.08, -.36, .36, 1.08): barra("torso", (x, 1.62, 5.4), (x, 1.62, 7.25), .075, "hierro")
bloque("torso", (0, 1.40, 6.32), (2.2, .60, .10), "bronce", .01, .02, 1)
for i, x in enumerate((-.78, -.12, .55, -.55, .20, .82)):
    z = 5.47 if i < 3 else 6.38; R = r.uniform(.17, .24); a("torso", mover(torno(("vaso_ambar", "vaso_azul")[i % 2], [(R * .7, 0), (R, .12), (R, .40), (R * .45, .55), (R * .5, .64)], 12), (x, 1.42, z)))
# Cabeza: un yelmo liso con dos rendijas y la rejilla de la voz
a("cabeza", torno("hierro", [(.42, 7.35), (.36, 7.5), (.40, 7.72)], 14, (0, -.12, 0)))
o = torno("coloso_claro", curva([(.56, 7.62), (.70, 7.85), (.76, 8.25), (.70, 8.65), (.44, 8.96), (.06, 9.06)], 3), 28, (0, -.2, 0))
for v in o.data.vertices:
    if v.co.y < -.55: v.co.y = -.55 + (v.co.y + .55) * .55; v.co.x *= .97
a("cabeza", o); a("cabeza", barrer("bronce", [(0, -.86, 7.95), (0, -.93, 8.35), (0, -.80, 8.78), (0, -.35, 9.12), (0, .35, 8.95), (0, .58, 8.3)], [(-.085, -.06), (-.085, .06), (.085, .06), (.085, -.06)], arriba=Vector((1, 0, 0))))
for s in (-1, 1):
    a("cabeza", barrer("corazon", [(s * .16, -.875, 8.30), (s * .34, -.845, 8.33), (s * .50, -.765, 8.40)], [(-.03, -.05), (-.03, .05), (.03, .05), (.03, -.05)])); a("cabeza", barrer("bronce", [(s * .12, -.92, 8.42), (s * .36, -.90, 8.45), (s * .60, -.76, 8.56)], redondo(.055, 6)))
    for i in range(3): barra("cabeza", (s * (.12 + .11 * i), -.85 + .02 * i, 7.80), (s * (.12 + .11 * i), -.88 + .03 * i, 8.10), .028, "hierro", 6)
    bloque("cabeza", (s * .72, -.15, 8.20), (.16, .55, .62), "bronce", .01, .03, 1); eje_x("cabeza", (s * .80, -.15, 8.20), .19, .16, "hierro")
for i in range(5): t = pi * (.18 + .16 * i); a("cabeza", girar(torno("bronce", [(.10, 0), (.085, .35), (.012, .75 if i == 2 else .55)], 6), 0, 'X', (math.cos(t) * .56, .02, 8.62 + .28 * math.sin(t))))
# Brazos
for s, l in ((1, "i"), (-1, "d")):
    b, c, m, d = "brazo_" + l, "codo_" + l, "mano_" + l, "dedos_" + l
    bola(b, (s * 2.15, .05, 6.85), .62, "bronce", 18); bloque(b, (s * 2.42, .05, 7.12), (1.35, 1.55, .85), punta=.68, giro=(0, s * .30, 0)); bloque(b, (s * 2.42, .08, 5.82), (.82, .92, 1.45), "coloso_claro", punta=1.12); aro(b, (s * 2.42, .08, 5.18), .50, .07); runa(b, (s * 2.42, -.44, 5.95), (1, 0, 0), (0, 0, 1), .22, .03); runa(b, (s * 2.60, -.78, 7.10), (1, 0, 0), (0, 0, 1), .20, .03)
    eje_x(c, (s * 2.45, .1, 4.75), .40, .95); bloque(c, (s * 2.48, .05, 3.95), (1.08, 1.15, 1.25), punta=.84); bloque(c, (s * 2.48, .02, 3.22), (.95, 1.0, .30), "bronce", .02, .04, 1)
    for q in (-1, 1): barra(c, (s * 2.45 + q * .30, .60, 4.70), (s * 2.45 + q * .34, .62, 3.35), .07)
    bola(m, (s * 2.5, 0, 2.85), .34, "hierro", 14); bloque(m, (s * 2.5, -.02, 2.38), (1.0, .62, .72), "coloso_claro", .06, .07, 2)
    for i in range(3): x = s * 2.5 + (i - 1) * .33; bola(d, (x, -.08, 2.0), .15, "bronce", 10); bloque(d, (x, -.12, 1.70), (.28, .34, .48), "coloso", .03, .05, 1); bloque(d, (x, -.22, 1.30), (.25, .30, .40), "coloso", .03, .05, 1, .8, (.35, 0, 0))
    bola(m, (s * 1.98, -.28, 2.45), .17, "bronce", 10); bloque(m, (s * 1.92, -.42, 2.12), (.28, .32, .52), "coloso", .03, .05, 1, .85, (.3, -s * .15, 0))
    # Piernas
    u, k, f = "muslo_" + l, "pierna_" + l, "pie_" + l
    bola(u, (s * .95, 0, 3.80), .52, "bronce", 16); bloque(u, (s * 1.02, 0, 3.0), (1.02, 1.12, 1.30), "coloso_claro", punta=1.1); aro(u, (s * 1.03, 0, 2.42), .52, .07)
    eje_x(k, (s * 1.05, -.05, 2.15), .38, 1.05); bloque(k, (s * 1.05, -.52, 2.18), (.72, .30, .72), "bronce", .03, .08, 1, .8); bloque(k, (s * 1.06, .02, 1.30), (1.12, 1.20, 1.20), punta=.82); runa(k, (s * 1.06, -.58, 1.30), (1, 0, 0), (0, 0, 1), .24, .03)
    bola(f, (s * 1.08, .05, .60), .36, "hierro", 12); bloque(f, (s * 1.08, -.22, .27), (1.25, 1.95, .54), "coloso", .07, .10, 2, .88); [bloque(f, (s * 1.08 + q * .40, -1.18, .22), (.36, .42, .40), "bronce", .02, .06, 1, .85) for q in (-1, 0, 1)]

for o in PIEZAS: o.data.validate()
cuerpo = unir(PIEZAS, "coloso"); aligerar(cuerpo, 17000); sombrear(cuerpo, 1.6, 24, .8)
ar = bpy.data.armatures.new("esqueleto"); A = bpy.data.objects.new("esqueleto", ar); bpy.context.collection.objects.link(A); activar(A); bpy.ops.object.mode_set(mode='EDIT')
for n, (x, y, z, p) in H.items():
    b = ar.edit_bones.new(n); b.head = (x, y, z); b.tail = (x, y, z + .4); b.roll = 0
    if p: b.parent = ar.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT'); cuerpo.parent = A; mod = cuerpo.modifiers.new("piel", 'ARMATURE'); mod.object = A
for b in A.pose.bones: b.rotation_mode = 'XYZ'

# --- Animaciones. Grados: {hueso: (cabeceo, giro, ladeo)}; `_x`: a los dos lados, con giro y ladeo en espejo ---
def pose(**k):
    q = {}
    for n, v in k.items():
        v = (tuple(v) + (0, 0, 0))[:3] if isinstance(v, (tuple, list)) else (v, 0, 0)
        if n.endswith("_x"): q[n[:-1] + "i"] = v; q[n[:-1] + "d"] = (v[0], -v[1], -v[2])
        else: q[n] = v
    return q
def con(p, **k): return {**p, **pose(**k)}
PIE = pose(torso=4, cabeza=6, brazo_x=(-8, 0, 7), codo_x=-22, mano_x=4, dedos_x=-22, muslo_x=(-6, 0, 3), pierna_x=12, pie_x=(-6, 0, -3))
SUENO = pose(cadera=6, torso=38, cabeza=36, brazo_x=(-62, 0, -6), codo_x=(-34, 0, -16), mano_x=20, dedos_x=-30, muslo_x=(-86, 0, 6), pierna_x=152, pie_x=30)
HINCA = pose(cadera=8, torso=26, cabeza=22, brazo_i=(-30, 0, 8), codo_i=-30, brazo_d=(-52, 0, -4), codo_d=-18, mano_d=14, dedos_x=-30, muslo_i=(-88, 0, 8), pierna_i=84, pie_i=-4, muslo_d=(2, 0, -4), pierna_d=86, pie_d=34)
RINDE = pose(cadera=4, torso=16, cabeza=30, brazo_x=(-40, 0, 10), codo_x=(-46, 0, -8), mano_x=(-30, 0, 0), dedos_x=26, muslo_x=(-86, 0, 8), pierna_x=152, pie_x=30)
def anda(f):
    k = {}; s = math.sin(f * tau)
    for l, q in (("i", s), ("d", -s)):
        v = math.cos(f * tau) * (1 if l == "i" else -1); k["muslo_" + l] = (-6 - 24 * q, 0, 3 if l == "i" else -3); k["pierna_" + l] = 14 + 34 * max(0, v); k["pie_" + l] = (-8 + 18 * q - 20 * max(0, v)) * .7
        k["brazo_" + l] = (-8 + 16 * q, 0, 7 if l == "i" else -7)
    return con(PIE, cadera=(0, 7 * s, 3 * math.cos(f * tau)), torso=(8, -9 * s, 0), **k)
FPS = 30
CLIPS = {   # nombre: [(segundo, pose, cuánto se levanta del suelo)]
    "Idle": [(0, PIE), (1.6, con(PIE, torso=7, cabeza=3, brazo_x=(-6, 0, 10), codo_x=-26)), (3.2, PIE)],
    "Walk": [(i * .2, anda(i / 8)) for i in range(9)],
    "Duerme": [(0, SUENO), (2.6, con(SUENO, torso=34, cabeza=38, brazo_x=(-58, 0, -5))), (5.2, SUENO)],
    "Despierta": [(0, SUENO), (.9, con(SUENO, torso=30, cabeza=4)), (1.9, HINCA), (3.0, con(PIE, torso=20, cabeza=-4, muslo_x=(-30, 0, 4), pierna_x=48, pie_x=-18)), (4.0, con(PIE, torso=-8, cabeza=-14, brazo_x=(6, 0, 26), codo_x=-40)), (4.8, PIE)],
    "Attack": [(0, PIE), (.75, con(PIE, cadera=(0, -14, 0), torso=(4, -46, 6), cabeza=(6, 30, 0), brazo_d=(-34, 0, -78), codo_d=-30, brazo_i=(10, 0, 14), muslo_d=(10, 0, -8), muslo_i=(-20, 0, 6), pierna_i=26)), (1.0, con(PIE, cadera=(0, -14, 0), torso=(6, -50, 6), cabeza=(6, 32, 0), brazo_d=(-38, 0, -80), codo_d=-26, brazo_i=(12, 0, 16), muslo_d=(10, 0, -8), muslo_i=(-20, 0, 6), pierna_i=26)),
               (1.25, con(PIE, cadera=(0, 8, 0), torso=(26, 10, 0), brazo_d=(-50, 0, -34), codo_d=-8, mano_d=8, muslo_d=(-12, 0, -4), muslo_i=(-26, 0, 6), pierna_i=34, pierna_d=20)), (1.5, con(PIE, cadera=(0, 16, 0), torso=(22, 52, 0), cabeza=(6, -26, 0), brazo_d=(-52, 0, 22), codo_d=-22, muslo_d=(-16, 0, -4), pierna_d=24)), (2.4, PIE)],
    "SpecialSkill": [(0, PIE), (.9, con(PIE, torso=-16, cabeza=-16, brazo_x=(-168, 0, 10), codo_x=-20, dedos_x=-60, muslo_x=(-10, 0, 6), pierna_x=20)), (1.25, con(PIE, torso=-20, cabeza=-18, brazo_x=(-176, 0, 10), codo_x=-24, dedos_x=-60, muslo_x=(-8, 0, 6), pierna_x=16)), (1.45, con(PIE, cadera=14, torso=48, cabeza=-10, brazo_x=(-66, 0, 2), codo_x=-6, dedos_x=-60, muslo_x=(-62, 0, 10), pierna_x=84, pie_x=-30)), (1.9, con(PIE, cadera=14, torso=50, cabeza=-6, brazo_x=(-66, 0, 2), codo_x=-6, dedos_x=-60, muslo_x=(-62, 0, 10), pierna_x=84, pie_x=-30)), (2.9, PIE)],
    "Llama": [(0, PIE), (.8, con(PIE, torso=-14, cabeza=-30, brazo_x=(-150, 0, 34), codo_x=-26, mano_x=-30, dedos_x=20)), (2.0, con(PIE, torso=-17, cabeza=-34, brazo_x=(-156, 0, 30), codo_x=-20, mano_x=-36, dedos_x=26)), (2.8, PIE)],
    "Guarda": [(0, PIE), (.9, con(PIE, torso=-10, cabeza=-6, brazo_x=(-52, 0, 74), codo_x=-16, mano_x=-10, dedos_x=16)), (2.6, con(PIE, torso=-6, cabeza=4, brazo_x=(-58, 0, 66), codo_x=-20, mano_x=-10, dedos_x=8)), (3.0, con(PIE, torso=24, cabeza=10, brazo_x=(-66, 0, -4), codo_x=(-50, 0, -30), dedos_x=-50)), (3.4, con(PIE, torso=24, cabeza=10, brazo_x=(-64, 0, -6), codo_x=(-52, 0, -32), dedos_x=-50)), (4.1, PIE)],
    "Rodilla": [(0, PIE), (.35, HINCA), (1.6, con(HINCA, torso=31, cabeza=28)), (2.9, HINCA)],
    "Hit": [(0, PIE), (.12, con(PIE, torso=(-10, 8, 0), cabeza=-12)), (.6, PIE)],
    "Death": [(0, PIE), (.5, HINCA), (1.6, con(HINCA, torso=30, cabeza=34)), (2.8, RINDE), (3.6, con(RINDE, torso=20, cabeza=24))],
    "Rendido": [(0, con(RINDE, torso=20, cabeza=24)), (2.4, con(RINDE, torso=17, cabeza=20)), (4.8, con(RINDE, torso=20, cabeza=24))],
}
def suelo():
    d = cuerpo.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = d.to_mesh(); z = min(v.co.z for v in m.vertices); d.to_mesh_clear(); return z
A.animation_data_create(); sc = bpy.context.scene; sc.render.fps = FPS
for nombre, claves in CLIPS.items():
    ac = bpy.data.actions.new(nombre); ac.use_fake_user = True; A.animation_data.action = ac
    for t, q in claves:
        for b in A.pose.bones: v = q.get(b.name, (0, 0, 0)); v = v if isinstance(v, tuple) else (v, 0, 0); b.rotation_euler = Euler([math.radians(x) for x in v], 'XYZ'); b.keyframe_insert("rotation_euler", frame=1 + t * FPS)
        c = A.pose.bones["cadera"]; c.location = (0, 0, 0); bpy.context.view_layer.update(); c.location = (0, -suelo(), 0); c.keyframe_insert("location", frame=1 + t * FPS)
    print(nombre, claves[-1][0])
A.animation_data.action = bpy.data.actions["Idle"]
for otro in list(bpy.data.objects):
    if otro not in (cuerpo, A): bpy.data.objects.remove(otro)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=SALIDA, export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_materials='EXPORT', export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=3, export_skins=True, export_def_bones=False)
print(sum(len(p.vertices) - 2 for p in cuerpo.data.polygons), "triángulos", [m.name for m in cuerpo.data.materials], os.path.getsize(SALIDA))
