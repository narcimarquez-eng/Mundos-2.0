"""Pétalo caído del rosetón: vidrios emplomados rotos y esquirlas sueltas, con el canto vivo. uso: python cristales.py <salida.glb>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from taller import *
import numpy as np
from scipy.spatial import Voronoi
from shapely.geometry import Polygon, LineString, Point
from shapely.affinity import translate
limpiar(127); r = random
def celdas(forma, n):
    x0, y0, x1, y1 = forma.bounds; p = []
    while len(p) < n:
        q = (r.uniform(x0, x1), r.uniform(y0, y1))
        if forma.contains(Point(q)) and all(math.dist(q, w) > .085 for w in p): p.append(q)
    p += [(a, b) for a in (-9, 9) for b in (-9, 9)]; v = Voronoi(np.array(p)); o = []
    for i in range(n):
        g = Polygon(v.vertices[v.regions[v.point_region[i]]]).intersection(forma)
        if g.geom_type == 'Polygon' and g.area > .0012: o.append(g)
    return o
def quebrar(g, mella=.006):
    """Borde de vidrio roto: puntos cada 2 cm movidos al azar, con conchas."""
    a = g.exterior; n = max(5, int(a.length / .028)); p = [a.interpolate(i / n, normalized=True) for i in range(n)]
    q = Polygon([(b.x + r.gauss(0, mella), b.y + r.gauss(0, mella)) for b in p]); return q if q.is_valid else g
def vidrio(g, grueso, tono, ondas=.0035):
    """Lámina con bisel irregular y caras onduladas, como el vidrio soplado."""
    b = [tuple(c) for c in g.exterior.coords[:-1]]; n = len(b); cx, cy = g.representative_point().coords[0]; s = r.random() * 50
    if not g.exterior.is_ccw: b.reverse()
    aro = lambda k: [(cx + (x - cx) * k, cy + (y - cy) * k) for x, y in b]
    V, C, K = [], [], []
    def fila(pts, z, k, onda=True):
        for x, y in pts: V.append((x, y, z + (ondas * noise.noise((x * 9 + s, y * 9, z * 40)) if onda else 0))); K.append(k)
    h = grueso / 2; fila(aro(.55), h * 1.12, .0); fila(aro(1 - min(.16, .007 / math.sqrt(g.area))), h, .15); fila(b, h * .45, 1.0); fila(b, -h * .5, 1.0); fila(aro(1 - min(.16, .006 / math.sqrt(g.area))), -h, .15); fila(aro(.55), -h * 1.12, .0)
    for a in range(5): C += [(a * n + i, (a + 1) * n + i, (a + 1) * n + (i + 1) % n, a * n + (i + 1) % n) for i in range(n)]
    V += [(cx, cy, h * 1.15), (cx, cy, -h * 1.15)]; K += [0, 0]; C += [(6 * n, i, (i + 1) % n) for i in range(n)] + [(6 * n + 1, 5 * n + (i + 1) % n, 5 * n + i) for i in range(n)]
    o = objeto("v", "cristal", V, C); normales(o); a = o.data.color_attributes.new("tono", 'BYTE_COLOR', 'CORNER')
    for l in o.data.loops: a.data[l.index].color = (tono, tono, tono, 1 - K[l.vertex_index] * .9)      # alfa bajo: canto
    return o
def pinta(o, k=1.0):
    a = o.data.color_attributes.new("tono", 'BYTE_COLOR', 'CORNER')
    for l in a.data: l.color = (k, k, k, 1)
    return o
# El pétalo: sector de 34 grados, con el arco arriba
arco = lambda R, n=14: [(R * math.sin(math.radians(-17 + 34 * i / n)), R * math.cos(math.radians(-17 + 34 * i / n)) - .52) for i in range(n + 1)]
petalo = Polygon(arco(1.55) + arco(.50, 6)[::-1]); rota = LineString([(-.6, .28), (-.30, .16), (-.12, .40), (.02, .30), (.16, .62), (.28, .52), (.7, .95)]); cel = celdas(petalo, 15)
limite = Polygon(list(rota.coords) + [(.9, -1), (-.9, -1)]); piezas = []
for g in cel:
    dentro = g.buffer(-.007, join_style=2)
    if dentro.is_empty or dentro.geom_type != 'Polygon': continue
    cae = dentro.intersection(limite)
    if cae.area < .25 * dentro.area or cae.geom_type != 'Polygon': continue
    if cae.area < .97 * dentro.area: cae = quebrar(cae, .004)
    piezas.append(vidrio(cae, .011, r.uniform(.62, 1.15)))
# El plomo, en H, sigue las juntas; donde se partió queda retorcido
vistas = set(); H = [(-.011, .004), (-.006, .009), (.006, .009), (.011, .004), (.011, -.004), (.006, -.009), (-.006, -.009), (-.011, -.004)]
for g in cel:
    b = list(g.exterior.coords)
    for p, q in zip(b, b[1:]):
        k = tuple(sorted([(round(p[0], 2), round(p[1], 2)), (round(q[0], 2), round(q[1], 2))])); m = Point((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        if k in vistas or k[0] == k[1] or not limite.contains(m): continue
        vistas.add(k); fuera = not limite.contains(Point(q)); f = lambda t: Vector((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (.05 * t * t * r.uniform(.6, 1) if fuera else 0)))
        gordo = 1.5 if petalo.exterior.distance(m) < .004 else 1.0; piezas.append(pinta(barrer("plomo", [f(t / 3) for t in range(4)], [(x * gordo, y * gordo) for x, y in H], arriba=Vector((0, 0, 1)))))
    for x, y in b[:-1]:
        if limite.contains(Point(x, y)): bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=5, radius=.0135, location=(x, y, 0)); s = bpy.context.object; s.data.materials.append(material("plomo")); [setattr(f, "use_smooth", True) for f in s.data.polygons]; fijar(s); piezas.append(pinta(s))
panel = unir(piezas, "panel"); panel.matrix_world = Matrix.Translation((.02, .02, .11)) @ Matrix.Rotation(.16, 4, 'Y') @ Matrix.Rotation(math.radians(66), 4, 'X') @ Matrix.Rotation(.12, 4, 'Z'); fijar(panel)
# Esquirlas: unas clavadas de pie, otras caídas
sueltas = []
for i in range(17):
    clavada = i < 6; t = r.uniform(.08, .135) if clavada else r.uniform(.03, .09); g = Polygon([(math.cos(a) * t * r.uniform(.45, 1), math.sin(a) * t * (2.0 if clavada else 1) * r.uniform(.6, 1.1)) for a in sorted(r.uniform(0, math.tau) for _ in range(6))])
    if not g.is_valid or g.area < .0008: continue
    o = vidrio(quebrar(g.convex_hull, .003), .011, r.uniform(.6, 1.2)); a = r.uniform(0, 6.28); d = r.uniform(.16, .46) if clavada else r.uniform(.2, .75)
    o.matrix_world = Matrix.Translation((math.cos(a) * d, math.sin(a) * d - .12, t * .55 if clavada else .012)) @ Matrix.Rotation(r.uniform(0, 6.28), 4, 'Z') @ Matrix.Rotation(math.radians(r.uniform(58, 100) if clavada else r.uniform(-14, 14)), 4, 'X') @ Matrix.Rotation(r.uniform(-.7, .7), 4, 'Z'); fijar(o); sueltas.append(o)
o = unir([panel] + sueltas, "cristal"); sombrear(o, .15, 48, .55); guardar(o, sys.argv[1])
