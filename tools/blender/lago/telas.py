"""Tendedero de la tintorera: ocho lienzos con caída simulada. uso: python telas.py <salida.glb>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
limpiar(109)
ANCHO, N = .92, 8
def cuerda(x, z): t = ((x + 3.3) % 3.3) / 3.3 if x < 3.29 else 1; return 2.60 - .16 * 4 * t * (1 - t)      # cede entre poste y poste

def lienzo(i):
    lado = .42 if i % 2 else -.42; x0 = -2.98 + i * .85 + (.14 if i > 3 else -.12); delante, detras = random.uniform(1.45, 1.85), random.uniform(.35, .75)
    nu, paso = 30, ANCHO / 30; nv = round((delante + detras) / paso); kv = round(detras / paso); cierra = random.uniform(.56, .68); fase = random.random() * 6
    v, c = [], []
    for b in range(nv + 1):
        s = (b - kv) * paso; y = lado - .045 * (1 if s > 0 else -1) * min(1, abs(s) / .05); z = -abs(s)       # s>0: cara de delante
        for a in range(nu + 1): x = x0 + (a - nu / 2) * paso; v.append((x, y, cuerda(x, 0) + .02 + z))
    c = [(b * (nu + 1) + a, b * (nu + 1) + a + 1, (b + 1) * (nu + 1) + a + 1, (b + 1) * (nu + 1) + a) for b in range(nv) for a in range(nu)]
    o = objeto("lienzo", "tela", v, c); me = o.data
    uv = me.uv_layers.new(name="UV")
    for f in me.polygons:
        for li in f.loop_indices: b, a = divmod(me.loops[li].vertex_index, nu + 1); uv.data[li].uv = ((i + .02 + .96 * a / nu) / N, 1 - b / nv)
    # El borde de arriba se recoge en la cuerda: de ahí nacen los pliegues
    g = o.vertex_groups.new(name="fijo"); fila = [kv * (nu + 1) + a for a in range(nu + 1)]; g.add(fila, 1.0, 'REPLACE')
    o.shape_key_add(name="b"); k = o.shape_key_add(name="recoge")
    for a, vi in enumerate(fila):
        u = a / nu; x = x0 + (u - .5) * ANCHO * cierra + .018 * math.sin(u * 19 + fase); k.data[vi].co = (x, lado + .05 * math.sin(u * 25 + fase * 2) * (.5 + .5 * math.sin(u * 9 + fase)), cuerda(x, 0) + .02)
    k.value = 0; k.keyframe_insert("value", frame=1); k.value = 1; k.keyframe_insert("value", frame=30)
    m = o.modifiers.new("tela", 'CLOTH'); q = m.settings; q.quality = 8; q.mass = .32; q.air_damping = 1.2; q.vertex_group_mass = "fijo"; q.tension_stiffness = q.compression_stiffness = 18; q.shear_stiffness = 6; q.bending_stiffness = .12
    m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .006; m.point_cache.frame_end = 95
    return o
L = [lienzo(i) for i in range(N)]
bpy.ops.object.effector_add(type='WIND', location=(0, -4, 1.6), rotation=(math.radians(-82), 0, .3)); w = bpy.context.object.field; w.strength = 34; w.noise = 3; w.flow = .4
sc = bpy.context.scene; sc.frame_end = 95
for f in range(1, 96): sc.frame_set(f)
d = bpy.context.evaluated_depsgraph_get(); telas = []
for o in L:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); t = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(t); t["uv"] = 1; aplicar(t, 'SMOOTH', factor=.5, iterations=5); aligerar(t, 1350)
    for p in me.polygons: p.use_smooth = True
    telas.append(t)
for o in L: bpy.data.objects.remove(o)
P = []
for x in (-3.3, 0, 3.3):
    P.append(madera((x, 0, -.4), (x + random.uniform(-.04, .04), 0, 2.82), .068, tramos=12)); P.append(madera((x, -.56, 2.60), (x, .56, 2.62), .042, .85, tramos=5)); P.append(madera((x, -.34, 2.18), (x, -.02, 2.52), .024, n=7, tramos=3)); P.append(madera((x, .34, 2.18), (x, .02, 2.52), .024, n=7, tramos=3))
    for z in (2.52, 2.555, 2.59, 2.625): P.append(barrer("soga", [(x + .083 * math.cos(a / 14 * math.tau), .083 * math.sin(a / 14 * math.tau), z + .02 * math.sin(a / 14 * math.tau)) for a in range(14)], redondo(.014, 5), cerrado=True))
for y in (-.42, .42):
    P.append(barrer("soga", [(x / 10, y, cuerda(x / 10, 0)) for x in range(-34, 35)], redondo(.013, 6)))
    for x in (-3.3, 0, 3.3): P.append(barrer("soga", [(x + .055 * math.cos(a / 10 * math.tau), y, 2.61 + .055 * math.sin(a / 10 * math.tau)) for a in range(10)], redondo(.013, 5), cerrado=True, arriba=Vector((0, 1, 0))))
o = unir(telas + P, "telas"); sombrear(o, .16, 64, .5); guardar(o, sys.argv[1])
