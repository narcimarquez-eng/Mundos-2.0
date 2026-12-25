"""Utilidades comunes para esculpir piedra con Blender (módulo bpy) y guardarla como datos de JavaScript.

Se trabaja en las coordenadas de Blender (Z arriba, el frente mira a -Y); al guardar se pasa a las de Three.js.
Cada pieza se esculpe con mucho detalle, se reduce y conserva las normales y la sombra (oclusión) de la detallada.
"""
import base64
import sys
RUTAS = list(sys.path)  # bpy añade las suyas, que estorban a los procesos hijos
import bpy  # noqa: E402
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


# --- ruido de gradiente 3D (vectorizado y repetible) ---
def _azar3(ix, iy, iz, sem):
    h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + sem * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return (h ^ (h >> 16)) & 0xFFFFFFFF


def ruido(p, escala, sem=0):
    q = p * escala + 1000.0
    i = np.floor(q).astype(np.int64)
    f = q - i
    u = f * f * f * (f * (f * 6 - 15) + 10)
    total = np.zeros(len(p))
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = _azar3(i[:, 0] + a, i[:, 1] + b, i[:, 2] + c, sem)
                t, z = (h & 0xFFFF) / 65535 * 2 * np.pi, (h >> 16) / 65535 * 2 - 1
                r = np.sqrt(1 - z * z)
                d = (f[:, 0] - a) * r * np.cos(t) + (f[:, 1] - b) * r * np.sin(t) + (f[:, 2] - c) * z
                w = (u[:, 0] if a else 1 - u[:, 0]) * (u[:, 1] if b else 1 - u[:, 1]) * (u[:, 2] if c else 1 - u[:, 2])
                total += w * d
    return total * 1.5


def fbm(p, escala, sem=0, octavas=4):
    return sum(ruido(p, escala * 2.03 ** k, sem + k * 17) * 0.5 ** k for k in range(octavas))


def grietas(p, escala, sem=0, ancho=0.05):
    """1 en el fondo de la grieta, 0 fuera: las líneas donde el ruido cambia de signo."""
    return np.clip(1 - np.abs(ruido(p, escala, sem) + 0.35 * ruido(p, escala * 2.7, sem + 5)) / ancho, 0, 1)


def celdas(p, tam, sem=0, azar=0.5):
    """Bloques de roca separados por diaclasas: (azar 0–1 del bloque, distancia a la junta en fracción de bloque)."""
    q = p / np.asarray(tam) + 1000.0
    base = np.floor(q).astype(np.int64)
    d1, d2, dueno = np.full(len(p), 9.0), np.full(len(p), 9.0), np.zeros(len(p))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                i = base + [a, b, c]
                h = _azar3(i[:, 0], i[:, 1], i[:, 2], sem)
                j = np.c_[h & 1023, (h >> 10) & 1023, (h >> 20) & 1023] / 1023 - 0.5
                d = np.abs(q - i - 0.5 - j * azar).max(1)  # distancia de caja: bloques de caras planas y no burbujas
                cerca = d < d1
                d2 = np.where(cerca, d1, np.minimum(d2, d))
                dueno = np.where(cerca, (_azar3(i[:, 0], i[:, 1], i[:, 2], sem + 7) & 1023) / 1023, dueno)
                d1 = np.minimum(d1, d)
    return dueno, d2 - d1


# --- mallas ---
def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def activar(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    return o


def objeto(nombre, verts, caras):
    m = bpy.data.meshes.new(nombre)
    m.from_pydata([tuple(v) for v in verts], [], [tuple(int(i) for i in c) for c in caras])
    m.update()
    o = bpy.data.objects.new(nombre, m)
    bpy.context.scene.collection.objects.link(o)
    return o


def verts(o):
    a = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def poner_verts(o, v):
    o.data.vertices.foreach_set('co', np.asarray(v).ravel())
    o.data.update()


def normales(o):
    a = np.empty(len(o.data.vertices) * 3)
    o.data.vertex_normals.foreach_get('vector', a)
    return a.reshape(-1, 3)


def modificar(o, tipo, **ajustes):
    activar(o)
    m = o.modifiers.new('m', tipo)
    for k, v in ajustes.items():
        setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def caja(cx, cy, cz, lx, ly, lz, bisel=0.0, conico=1.0, seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object
    v = verts(o) * [lx, ly, lz]
    v[:, :2] *= np.where(v[:, 2:3] > 0, conico, 1.0)
    poner_verts(o, v + [cx, cy, cz])
    return modificar(o, 'BEVEL', width=bisel, segments=seg) if bisel else o


def prisma(cx, cy, z0, z1, r0, r1, lados=8, giro=0.0, bisel=0.0):
    bpy.ops.mesh.primitive_cone_add(vertices=lados, radius1=r0, radius2=r1, depth=z1 - z0)
    o = bpy.context.active_object
    v, c, s = verts(o), np.cos(giro), np.sin(giro)
    poner_verts(o, np.c_[v[:, 0] * c - v[:, 1] * s + cx, v[:, 0] * s + v[:, 1] * c + cy, v[:, 2] + (z0 + z1) / 2])
    return modificar(o, 'BEVEL', width=bisel, segments=2) if bisel else o


def juntar(objs):
    activar(objs[0])
    for o in objs:
        o.select_set(True)
    bpy.ops.object.join()
    return bpy.context.active_object


def voxel(o, paso):
    return modificar(o, 'REMESH', mode='VOXEL', voxel_size=paso)


def suavizar(o, veces, factor=0.5):
    return modificar(o, 'SMOOTH', iterations=veces, factor=factor) if veces else o


def desplazar(o, metros):
    poner_verts(o, verts(o) + normales(o) * np.asarray(metros)[:, None])
    return o


def bvh(o):
    m = o.data
    return BVHTree.FromPolygons([v.co[:] for v in m.vertices], [p.vertices[:] for p in m.polygons])


def desconchar(o, n, tam, hondo, sem):
    """Cantos rotos: planos que se llevan un poco de los salientes, como los golpes de siglos."""
    r = np.random.default_rng(sem)
    v, nor = verts(o), normales(o)
    for _ in range(n):
        for _ in range(12):  # solo en cantos y esquinas: en una cara plana dejaría un cráter
            i, radio = r.integers(len(v)), tam * r.uniform(0.6, 1.4)
            cerca = np.linalg.norm(v - v[i], axis=1) < radio
            medio = v[i] - v[cerca].mean(0)
            if np.linalg.norm(medio) > radio * 0.3 and medio @ nor[i] > 0:
                break
        else:
            continue
        d = medio / np.linalg.norm(medio) + r.normal(0, 0.18, 3)
        d /= np.linalg.norm(d)
        h = (v[cerca] - v[i]) @ d
        v[cerca] -= d * np.maximum(0, h + hondo * r.uniform(0.3, 1))[:, None]
    poner_verts(o, v)
    return o


# --- de la pieza detallada a la que se dibuja ---
def _esfera(n):
    k = np.arange(n) + 0.5
    f, t = np.arccos(1 - k / n), np.pi * (1 + 5 ** 0.5) * k
    return np.c_[np.cos(t) * np.sin(f), np.sin(t) * np.sin(f), np.cos(f)]


def sombra(arbol, p, n, alcance, rayos=40, suelo=None):
    """Cuánto cielo ve cada punto (1 = todo). `suelo`: altura de un suelo que también tapa."""
    H, out = _esfera(rayos), np.empty(len(p))
    for i in range(len(p)):
        w = n[i] / (np.linalg.norm(n[i]) or 1)
        a = np.cross(w, [0, 0, 1] if abs(w[2]) < 0.9 else [1, 0, 0])
        a /= np.linalg.norm(a)
        D = H[:, :1] * a + H[:, 1:2] * np.cross(w, a) + H[:, 2:] * w
        o = Vector(p[i] + w * alcance * 0.012)
        luz = peso = 0.0
        for d, c in zip(D, H[:, 2]):
            peso += c
            if suelo is not None and d[2] < 0 and p[i][2] > suelo and (p[i][2] - suelo) / -d[2] < alcance:
                luz += c * 0.35
                continue
            g = arbol.ray_cast(o, Vector(d), alcance)[3]
            luz += c if g is None else c * 0.6 * (g / alcance)
        out[i] = luz / peso
    return out


def reducir(o, triangulos):
    b = o.copy()
    b.data = o.data.copy()
    bpy.context.scene.collection.objects.link(b)
    modificar(b, 'TRIANGULATE')
    return modificar(b, 'DECIMATE', ratio=min(1.0, triangulos / len(b.data.polygons)))


def partir_aristas(v, alta, caras, grados):
    """Una normal por cada lado de las aristas vivas: si se redondean, la luz y la foto proyectada se estiran en ellas."""
    a, b, c = v[caras[:, 0]], v[caras[:, 1]], v[caras[:, 2]]
    area = np.cross(b - a, c - a)
    fn = area / (np.linalg.norm(area, axis=1)[:, None] + 1e-12)
    vecinas = [[] for _ in v]
    for k, t in enumerate(caras):
        for i in t:
            vecinas[i].append(k)
    lim, ya, vv, nn, cc = np.cos(np.radians(grados)), {}, [], [], np.empty_like(caras)
    for k, t in enumerate(caras):
        for j, i in enumerate(t):
            q = [m for m in vecinas[i] if fn[m] @ fn[k] >= lim]
            n = area[q].sum(0)
            n /= np.linalg.norm(n) + 1e-12
            if alta[i] @ n > .8:  # el detalle de la pieza original, donde no contradiga a la cara
                n = n * .45 + alta[i] * .55
                n /= np.linalg.norm(n)
            clave = (int(i), *np.round(n * 8).astype(int))
            if clave not in ya:
                ya[clave] = len(vv)
                vv.append(v[i])
                nn.append(n)
            cc[k, j] = ya[clave]
    return np.array(vv), np.array(nn), cc


def rematar(o, triangulos, alcance, suelo=None, caja_final=None, arista=40):
    """Reduce la pieza y le pasa las normales y la sombra de la detallada. Devuelve (vértices, normales, sombra, caras)."""
    b = reducir(o, triangulos)
    b.data.validate()
    arbol, nor_alta = bvh(o), normales(o)
    v, nb = verts(b), normales(b)
    caras = np.array([p.vertices[:] for p in b.data.polygons])
    usados = np.unique(caras)
    nuevo = np.full(len(v), -1)
    nuevo[usados] = np.arange(len(usados))
    v, nb, caras = v[usados], nb[usados], nuevo[caras]
    n = np.empty_like(v)
    for i, p in enumerate(v):
        _, _, cara, _ = arbol.find_nearest(Vector(p))
        n[i] = nor_alta[list(o.data.polygons[cara].vertices)].mean(0) if cara is not None else nb[i]
    v, n, caras = partir_aristas(v, n, caras, arista)
    s = sombra(arbol, v, n, alcance, suelo=suelo)
    if caja_final is not None:
        mn, mx = np.array(caja_final[:3]), np.array(caja_final[3:6])
        a, c = v.min(0), v.max(0)
        e = (mx - mn) / (c - a)
        v = (v - a) * e + mn
        n = n / e
        n /= np.linalg.norm(n, axis=1)[:, None]
    bpy.data.objects.remove(b)
    return v, n, s, caras


def a_three(v):
    return np.c_[v[:, 0], v[:, 2], -v[:, 1]]


def caja_de_three(c):
    return [c[0], -c[5], c[1], c[3], -c[2], c[4]]


# --- archivo de datos ---
def en_paralelo(hacer, claves):
    import multiprocessing as mp
    sys.path[:] = RUTAS
    with mp.get_context('spawn').Pool(min(4, mp.cpu_count())) as p:
        return dict(zip(claves, p.map(hacer, claves, chunksize=1)))


def guardar(ruta, nombre, comentario, piezas):
    lineas = []
    for k, (v, n, s, caras) in piezas.items():
        v, n = a_three(v), a_three(n)
        assert len(v) < 65536 and np.isfinite(v).all() and np.isfinite(n).all(), k
        paso = float(np.abs(v).max() / 32767)
        datos = (np.round(v / paso).astype('<i2').tobytes() + caras.astype('<u2').tobytes()
                 + np.round(n * 127).astype('i1').tobytes() + np.round(np.clip(s, 0, 1) * 255).astype('u1').tobytes())
        lineas.append(f"  {k}: [{len(v)}, {caras.size}, {paso:.9g}, '{base64.b64encode(datos).decode()}']")
        print(f'{k}: {len(caras)} triángulos, {len(datos) / 1024:.0f} KB')
    with open(ruta, 'w', encoding='utf8') as f:
        f.write(f'// {comentario}\n// nombre: [vértices, índices, paso, datos]: posición Int16 × 3 (× paso = metros), índices Uint16, normal Int8 × 3 y sombra Uint8\n')
        f.write(f'export const {nombre} = {{\n' + ',\n'.join(lineas) + '\n};\n')
