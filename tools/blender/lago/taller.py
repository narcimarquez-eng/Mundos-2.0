"""Lo común para modelar piezas con Blender (módulo bpy 4.5, Python 3.11). Aquí Z es arriba y -Y el frente; al exportar pasa a Y arriba y +Z.
El nombre del material decide la superficie en el juego (materiales/gestor_materiales.gd) y los UV van en metros."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise

def limpiar(semilla=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(semilla)
    bpy.context.scene.world = bpy.data.worlds.new("m")

def material(nombre):
    m = bpy.data.materials.get(nombre) or bpy.data.materials.new(nombre); m.use_nodes = True; m.use_backface_culling = False; return m

def objeto(nombre, mat, verts, caras, suave=True):
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(v) for v in verts], [], caras); me.update(); me.materials.append(material(mat))
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = suave
    return o

def activar(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o

def aplicar(o, tipo, **k):
    activar(o); m = o.modifiers.new("m", tipo)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier=m.name); return o

def fijar(o):
    activar(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

def torno(mat, perfil, n=32, en=(0, 0, 0), tapas=True):
    """Perfil [(radio, alto)…] de abajo arriba, girado sobre Z."""
    v, c = [], []
    for r, z in perfil: v += [(en[0] + r * math.cos(i / n * math.tau), en[1] + r * math.sin(i / n * math.tau), en[2] + z) for i in range(n)]
    for k in range(len(perfil) - 1): c += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    if tapas: c += [tuple(reversed(range(n))), tuple(range((len(perfil) - 1) * n, len(perfil) * n))]
    o = objeto("torno", mat, v, c); return o

def curva(perfil, k=5):
    """Suaviza un perfil con Catmull-Rom."""
    o = []; p = [perfil[0]] + list(perfil) + [perfil[-1]]
    for i in range(1, len(p) - 2):
        for s in range(k):
            t = s / k; o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p[i - 1], p[i], p[i + 1], p[i + 2])))
    return o + [tuple(perfil[-1])]

def barrer(mat, camino, seccion, cerrado=False, arriba=Vector((0, 0, 1))):
    """Lleva una sección [(x, y)…] a lo largo de un camino de puntos. El grano va a lo largo (UV en metros)."""
    P = [Vector(p) for p in camino]; n = len(P); m = len(seccion); v, c = [], []
    for i, p in enumerate(P):
        a = P[(i - 1) % n] if cerrado or i else p; b = P[(i + 1) % n] if cerrado or i < n - 1 else p
        t = (b - a).normalized(); x = t.cross(arriba); x = x.normalized() if x.length > 1e-4 else Vector((1, 0, 0)); y = x.cross(t)
        v += [p + x * s[0] + y * s[1] for s in seccion]
    for i in range(n if cerrado else n - 1): c += [(i * m + j, i * m + (j + 1) % m, (i + 1) % n * m + (j + 1) % m, (i + 1) % n * m + j) for j in range(m)]
    if not cerrado: c += [tuple(range(m)), tuple(reversed(range((n - 1) * m, n * m)))]
    o = objeto("barrido", mat, v, c); normales(o); L = [0.0]
    for i in range(n): L.append(L[-1] + (P[(i + 1) % n] - P[i]).length)
    per = [0.0]
    for j in range(m): per.append(per[-1] + math.dist(seccion[j], seccion[(j + 1) % m]))
    uv = o.data.uv_layers.new(name="UV")
    for f in o.data.polygons[: (n if cerrado else n - 1) * m]:
        i, j = divmod(f.index, m)
        for li in f.loop_indices:
            vi = o.data.loops[li].vertex_index; a, b = divmod(vi, m)
            uv.data[li].uv = (per[m] if b == 0 and j == m - 1 else per[b], L[n] if a == 0 and i == n - 1 and cerrado else L[a])
    o["uv"] = 1; return o

def redondo(r, n=10, chato=1.0): return [(r * math.cos(i / n * math.tau), r * chato * math.sin(i / n * math.tau)) for i in range(n)]

def normales(o):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o

def madera(a, b, r, chato=1.0, tuerce=.012, n=9, tramos=9):
    """Un palo de verdad: grueso desigual, algo torcido y con nudos."""
    a, b = Vector(a), Vector(b); s = random.random() * 90; L = (b - a).length
    o = barrer("madera", [a.lerp(b, t / tramos) + Vector((noise.noise((s, t * .5, 0)), noise.noise((s + 9, t * .5, 0)), 0)) * tuerce * math.sin(math.pi * t / tramos) * 3 for t in range(tramos + 1)], redondo(r, n, chato), arriba=Vector((0, 1, 0)))
    eje = (b - a).normalized()
    for v in o.data.vertices:
        t = (v.co - a).dot(eje); c = a + eje * t; v.co = c + (v.co - c) * (1.06 - .12 * t / L + .16 * noise.noise(v.co * 3.1 + Vector((s, 0, 0))))
    return o

def cubo(mat, centro, medidas, bisel=.012, tosco=0.0, corte=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=centro); o = bpy.context.object; o.scale = medidas; fijar(o); o.data.materials.append(material(mat))
    if tosco:
        aplicar(o, 'SUBSURF', levels=corte, render_levels=corte, subdivision_type='SIMPLE')
        for v in o.data.vertices: v.co += v.co.normalized() * tosco * noise.noise(v.co * 4)
    aplicar(o, 'BEVEL', width=bisel, segments=2, limit_method='ANGLE')
    for p in o.data.polygons: p.use_smooth = True
    return o

def uv_metros(o, giro=False):
    """Proyección por caras, en metros. La veta sigue el lado largo."""
    if "uv" in o: return o
    me = o.data; uv = me.uv_layers.active or me.uv_layers.new(name="UV"); d = o.dimensions; largo = max(range(3), key=lambda i: d[i])
    for f in me.polygons:
        e = max(range(3), key=lambda i: abs(f.normal[i])); ejes = [i for i in range(3) if i != e]
        if ejes[0] == largo and giro: ejes.reverse()
        elif not giro and ejes[0] == 2: ejes.reverse()
        for li in f.loop_indices:
            p = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (p[ejes[0]], p[ejes[1]])
    return o

def unir(objs, nombre):
    """Junta las piezas en una malla, con sus UV."""
    for o in objs: uv_metros(o, o.data.materials[0].name == "madera"); o.data.uv_layers[0].name = "UV"
    activar(objs[0])
    for o in objs: o.select_set(True)
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = o.data.name = nombre; return o

def sombrear(o, distancia=.6, muestras=48, fuerza=.75, sobre=()):
    """Cuece la oclusión en el color de los vértices. Lo pintado antes en `tono` (por esquina) se multiplica."""
    me = o.data; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = muestras; sc.world.light_settings.distance = distancia
    antes = me.color_attributes.get("tono"); previo = [tuple(c.color) for c in antes.data] if antes else None
    if antes: me.color_attributes.remove(antes)
    a = me.color_attributes.new("Color", 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = a; me.color_attributes.render_color_index = 0
    activar(o); sc.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
    a = me.color_attributes["Color"]
    for i, c in enumerate(a.data):
        k = 1 - fuerza + fuerza * min(1, c.color[0] * 1.15); p = previo[i] if previo else (1, 1, 1, 1); c.color = (k * p[0], k * p[1], k * p[2], p[3])
    return o

def aligerar(o, tris):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    return aplicar(o, 'DECIMATE', ratio=tris / n) if n > tris else o

def guardar(o, salida):
    for otro in list(bpy.data.objects):
        if otro != o: bpy.data.objects.remove(otro)
    activar(o); bpy.ops.export_scene.gltf(filepath=salida, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_vertex_color='ACTIVE', export_materials='EXPORT', export_normals=True, export_animations=False)
    print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), "triángulos", [m.name for m in o.data.materials])
