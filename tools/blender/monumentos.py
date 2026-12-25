"""Esculpe la estatua del guardián, los menhires, el altar y el obelisco: js/esculturas/monumentos-datos.js

Uso: python tools/blender/monumentos.py <caballero.glb sin comprimir>   (ver tools/blender/README.md)
Medidas en unidades de `tam` (js/geo/ruinas-monumentos.js las multiplica por él). Lo que se llama «…_runas» o «…_mirada» brilla.
"""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *  # noqa: E402,F403
from mathutils import Matrix  # noqa: E402

RUNAS = [  # trazos en un cuadro de 1 × 1,6
    [(.2, 0, .2, 1.6), (.2, 1.6, .8, 1.1), (.8, 1.1, .2, .7)], [(.5, 0, .5, 1.6), (.5, 1.6, .1, 1.1), (.5, 1.6, .9, 1.1)],
    [(.2, 0, .2, 1.6), (.8, 0, .8, 1.6), (.2, 1.1, .8, .5)], [(.2, 0, .2, 1.6), (.2, 1.6, .75, 1.25), (.2, 1.15, .75, .8)],
    [(.5, 0, .5, 1.6), (.1, .5, .9, 1.1)], [(.1, 0, .9, 1.6), (.9, 0, .1, 1.6)],
    [(.5, .5, .9, 1.05), (.9, 1.05, .5, 1.6), (.5, 1.6, .1, 1.05), (.1, 1.05, .5, .5), (.5, .5, .1, 0), (.5, .5, .9, 0)],
]


def runas(o, origen, derecha, fuera, tam, cuales, paso, grueso=.055):
    """Talla una columna de runas en la piedra `o` y devuelve sus trazos (caras pegadas al fondo del surco)."""
    der, fue = np.array(derecha, float), np.array(fuera, float)
    origen, arbol = np.array(origen, float), bvh(o)
    v, hondo, vv, cc = verts(o), 0, [], []
    hondo = np.zeros(len(v))
    nor = normales(o)
    for k, c in enumerate(cuales):
        base = origen + np.array([0, 0, k * paso])
        for x0, y0, x1, y1 in RUNAS[c]:
            A = base + der * (x0 - .5) * tam + np.array([0, 0, y0 * tam])
            B = base + der * (x1 - .5) * tam + np.array([0, 0, y1 * tam])
            d = (B - A) / np.linalg.norm(B - A)
            lado = np.cross(d, fue)
            w, n = grueso * tam * 1.6, max(3, int(np.linalg.norm(B - A) / .09))
            # surco
            rel = v - A
            t = np.clip(rel @ d, 0, np.linalg.norm(B - A))
            r = rel - t[:, None] * d
            r -= (r @ fue)[:, None] * fue
            surco = np.clip(1.6 - np.linalg.norm(r, axis=1) / w, 0, 1) * (nor @ fue > .3)
            hondo = np.maximum(hondo, surco)
            # trazo: una tira que sigue la superficie
            q = len(vv)
            for i in range(n + 1):
                for s in (-1, 1):
                    p = A + (B - A) * i / n + lado * s * w * .62
                    g = arbol.ray_cast(Vector(p + fue * 3), Vector(-fue), 6)[0]
                    vv.append((np.array(g) if g is not None else p) + fue * .004)
                if i:
                    j = q + i * 2
                    cc += [(j - 2, j - 1, j + 1), (j - 2, j + 1, j)]
    poner_verts(o, v - fue * (hondo * tam * .05)[:, None])
    vv, cc = np.array(vv), np.array(cc)
    f = np.cross(vv[cc[:, 1]] - vv[cc[:, 0]], vv[cc[:, 2]] - vv[cc[:, 0]]) @ fue
    cc[f < 0] = cc[f < 0][:, ::-1]
    return vv, np.tile(fue, (len(vv), 1)), np.ones(len(vv)), cc


def unir_trazos(partes):
    n, V, N, C = 0, [], [], []
    for v, nn, _, c in partes:
        V.append(v), N.append(nn), C.append(c + n)
        n += len(v)
    return np.concatenate(V), np.concatenate(N), np.ones(n), np.concatenate(C)


def curtir(o, sem, detalle=.012, golpes=20, tam=.2, hondo=.03, grieta=.02):
    v = verts(o)
    desplazar(o, fbm(v, 2.6, sem, 4) * detalle - grietas(v, .7, sem + 5, .025) * grieta)
    return desconchar(o, golpes, tam, hondo, sem) if golpes else o


def menhir(k):
    """Piedra hincada: más ancha abajo, de lados desiguales, con la cara de las runas mirando al altar (-Y)."""
    sem = 300 + k * 31
    r = np.random.default_rng(sem)
    alto, ancho, fondo = [4.3, 5.1, 3.7][k], [.98, .84, 1.12][k], [.62, .58, .66][k]
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=1)
    o = bpy.context.active_object
    v = verts(o)
    v = np.sign(v) * np.abs(v) ** .62  # casi un bloque
    v *= (1 + fbm(v, .9, sem, 3) * .14)[:, None]
    for i in range(13):
        t = r.uniform(0, 2 * np.pi)
        z = r.uniform(-.12, .12) if i < 9 else r.uniform(.6, .95)
        n = np.array([np.cos(t) * np.sqrt(1 - z * z), np.sin(t) * np.sqrt(1 - z * z), z])
        v -= n * np.maximum(0, v @ n - r.uniform(.8, .98) - fbm(v, 1.8, sem + i, 3) * .03)[:, None]
    z = np.clip((v[:, 2] - v[:, 2].min()) / np.ptp(v[:, 2]), 0, 1)
    estrecha = 1.06 - .42 * z ** 1.7
    v = np.c_[v[:, 0] * ancho * estrecha + .16 * np.sin(z * 2.2 + k) * z, v[:, 1] * fondo * estrecha, z * (alto + .9) - .9]
    poner_verts(o, v)
    voxel(o, .035)
    suavizar(o, 3)
    curtir(o, sem, .022, 22, .34, .05, .04)
    n = 3 if alto > 4 else 2
    x = float(np.median(verts(o)[np.abs(verts(o)[:, 2] - alto * .45) < .2][:, 0]))
    brillo = runas(o, (x, 0, alto * .24), (1, 0, 0), (0, -1, 0), .42, list(r.permutation(7)[:n]), .82)
    return {f'menhir{k}': rematar(o, 1500, 1.6, suelo=0.0), f'menhir{k}_runas': brillo}


def altar(_=0):
    base = prisma(0, 0, -.65, .72, 1.62, 1.36, 8, np.pi / 8, .06)
    losa = prisma(0, 0, .72, 1.05, 1.5, 1.58, 8, np.pi / 8, .05)
    o = voxel(juntar([base, losa]), .03)
    v = verts(o)
    aro = np.abs(np.hypot(v[:, 0], v[:, 1]) - .74)
    v[:, 2] -= np.where(v[:, 2] > 1.0, np.clip(1.5 - aro / .13, 0, 1) * .03, 0)
    poner_verts(o, v)
    curtir(suavizar(o, 2), 77, .012, 26, .22, .05, .03)
    return {'altar': rematar(o, 1600, 1.2, suelo=0.0)}


def obelisco(_=0):
    g1 = prisma(0, 0, -.7, .42, 2.2, 1.98, 8, np.pi / 8, .06)
    g2 = prisma(0, 0, .42, .98, 1.55, 1.38, 8, np.pi / 8, .05)
    basa = caja(0, 0, 1.12, 1.62, 1.62, .34, .05)
    base = curtir(suavizar(voxel(juntar([g1, g2, basa]), .036), 2), 51, .014, 34, .3, .06, .035)
    fuste = caja(0, 0, 3.75, 1.3, 1.3, 5.3, .035, conico=.56)
    punta = caja(0, 0, 6.85, .73, .73, .95, .02, conico=.03)
    o = curtir(suavizar(voxel(juntar([fuste, punta]), .022), 1), 52, .008, 30, .24, .035, .02)
    r, trazos = np.random.default_rng(9), []
    for d, f in [((1, 0, 0), (0, -1, 0)), ((0, 1, 0), (1, 0, 0)), ((-1, 0, 0), (0, 1, 0)), ((0, -1, 0), (-1, 0, 0))]:
        trazos.append(runas(o, (0, 0, 1.75), d, f, .4, list(r.permutation(7)[:5]), .84))
    return {'obelisco_base': rematar(base, 1700, 1.2, suelo=0.0), 'obelisco': rematar(o, 2600, .8), 'obelisco_runas': unir_trazos(trazos)}


# --- El guardián: el Caballero Rúnico del juego (CC0, apps/cronicas/herramientas/caballero), posado y pasado a piedra ---
def apuntar(arm, hueso, desde, hasta, meta):
    """Gira un hueso para que lo que va de `desde` a `hasta` (articulaciones) apunte a `meta`."""
    P = lambda n: (arm.matrix_world @ arm.pose.bones[n].matrix).translation
    a = P(desde)
    giro = (P(hasta) - a).rotation_difference(Vector(meta) - a).to_matrix().to_4x4()
    pb = arm.pose.bones[hueso]
    T, mw = Matrix.Translation(a), arm.matrix_world
    pb.matrix = mw.inverted() @ T @ giro @ T.inverted() @ mw @ pb.matrix
    bpy.context.view_layer.update()


def codo(h, w, a, b, hacia):
    """Dónde cae el codo de un brazo de tramos a y b entre el hombro h y la muñeca w."""
    d = w - h
    l = min(d.length, (a + b) * .999)
    d.normalize()
    x = (a * a - b * b + l * l) / (2 * l)
    p = Vector(hacia)
    p = (p - d * p.dot(d)).normalized()
    return h + d * x + p * max(0, a * a - x * x) ** .5


def guardian(glb):
    bpy.ops.import_scene.gltf(filepath=glb)
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    arm.animation_data_clear()
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
    bpy.context.view_layer.update()
    piezas = []
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name != 'Icosphere']:
        # fuera la espada y el escudo que lleva el personaje: son las piezas rígidas de las manos
        if o.name != 'Body':
            activar(o)
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.mesh.remove_doubles(threshold=1e-4)
            bpy.ops.mesh.separate(type='LOOSE')
            bpy.ops.object.mode_set(mode='OBJECT')
            for q in list(bpy.context.selected_objects):
                peso = {}
                for v in q.data.vertices:
                    for g in v.groups:
                        n = q.vertex_groups[g.group].name
                        peso[n] = peso.get(n, 0) + g.weight
                if 'Hand' in max(peso, key=peso.get):
                    bpy.data.objects.remove(q)
                else:
                    piezas.append(q)
        else:
            piezas.append(o)
    P = lambda n: (arm.matrix_world @ arm.pose.bones[n].matrix).translation.copy()
    cx, suelo = P('Hips').x, -1.565
    punos = {'Right': Vector((cx + .005, -.355, -.44)), 'Left': Vector((cx - .005, -.355, -.34))}  # sobre la empuñadura
    for l, s in (('Right', -1), ('Left', 1)):
        h, c, m = P(l + 'Arm'), P(l + 'ForeArm'), P(l + 'Hand')
        w = punos[l] + Vector((s * .02, .05, .01))
        e = codo(h, w, (c - h).length, (m - c).length, (s * .9, .1, -.6))
        apuntar(arm, l + 'Arm', l + 'Arm', l + 'ForeArm', e)
        apuntar(arm, l + 'ForeArm', l + 'ForeArm', l + 'Hand', w)
    # la cabeza, un poco inclinada, velando
    pb, a = arm.pose.bones['Head'], P('Head')
    T, mw = Matrix.Translation(a), arm.matrix_world
    pb.matrix = mw.inverted() @ T @ Matrix.Rotation(.2, 4, 'X') @ T.inverted() @ mw @ pb.matrix
    bpy.context.view_layer.update()
    dep = bpy.context.evaluated_depsgraph_get()
    partes = []
    for o in piezas:
        ev = o.evaluated_get(dep)
        m = ev.to_mesh()
        v = np.array([(o.matrix_world @ q.co)[:] for q in m.vertices])
        c = [tuple(p.vertices) for p in m.polygons]
        ev.to_mesh_clear()
        partes.append((o.name, v, c))
    limpiar()
    E = 2.12
    cuerpo = []
    for nombre, v, c in partes:
        v = (v - [cx, .08, suelo]) * E + [0, 0, 1.3]
        o = objeto(nombre, v, c)
        if nombre != 'Body':
            modificar(o, 'SOLIDIFY', thickness=.05, offset=0)
        cuerpo.append(o)
    ojos = np.concatenate([v for n, v, _ in partes if n.startswith('Visera')])
    ojos = (ojos - [cx, .08, suelo]) * E + [0, 0, 1.3]
    fig = juntar(cuerpo)
    # mandoble hincado en el pedestal, a la medida de la figura
    y = (-.365 - .08) * E
    zp = lambda z: (z - suelo) * E + 1.3
    hoja = caja(0, y, (1.28 + zp(-.54)) / 2, .25, .085, zp(-.54) - 1.28, .03, conico=1.18, seg=1)
    cruz = caja(0, y, zp(-.53), 1.05, .15, .13, .04)
    puntas = [caja(s * .54, y, zp(-.53), .15, .2, .2, .05) for s in (-1, 1)]
    puno = prisma(0, y, zp(-.51), zp(-.22), .06, .055, 10)
    pomo = prisma(0, y, zp(-.24), zp(-.17), .11, .11, 10, 0, .03)
    # capa: cae de los hombros con pliegues que se abren hacia abajo
    nu, nv, cv, cc = 90, 90, [], []
    for j in range(nv + 1):
        t = j / nv
        for i in range(nu + 1):
            u = i / nu * 2 - 1
            medio = .74 + .34 * t
            pl = np.sin(u * 15 + 1.2 * np.sin(t * 2 + u)) * (.03 + .085 * t) * (1 - .3 * abs(u))
            cv.append((u * medio, .42 + .26 * t ** 1.4 - .34 * u * u * (1 - .45 * t) + pl, zp(.13) - t * (zp(.13) - 1.36 - .1 * np.sin(u * 7) ** 2)))
            if i < nu and j < nv:
                a = j * (nu + 1) + i
                cc.append((a, a + 1, a + nu + 2, a + nu + 1))
    capa = modificar(objeto('capa', cv, cc), 'SOLIDIFY', thickness=.11, offset=0)
    fig = voxel(juntar([fig, hoja, cruz, *puntas, puno, pomo, capa]), .02)
    suavizar(fig, 1)
    curtir(fig, 71, .009, 34, .13, .022, .012)
    # la mirada encendida: dos tiras pegadas a la ranura del yelmo
    arbol, mirada, caras, medio = bvh(fig), [], [], (ojos.min(0) + ojos.max(0)) / 2
    for s in (-1, 1):
        q = len(mirada)
        for i in range(6):
            x, ancho = medio[0] + s * (.035 + .024 * i), .017 * np.sin(np.pi * (i + .6) / 6.2)
            for z in (-ancho, ancho):
                g = arbol.ray_cast(Vector((x, -3, medio[2] + z + .003 * i)), Vector((0, 1, 0)), 6)[0]
                mirada.append((g.x, g.y - .008, g.z))
            if i:
                j = q + i * 2
                caras += [(j - 2, j, j + 1), (j - 2, j + 1, j - 1)] if s > 0 else [(j - 2, j + 1, j), (j - 2, j - 1, j + 1)]
    mirada = np.array(mirada), np.tile([0., -1, 0], (len(mirada), 1)), np.ones(len(mirada)), np.array(caras)
    # pedestal con molduras y sillares
    p = [caja(0, 0, -.18, 2.72, 2.72, 1.3, .06), caja(0, 0, .5, 2.42, 2.42, .16, .05), caja(0, 0, .8, 2.0, 2.0, .7, .025), caja(0, 0, 1.17, 2.24, 2.24, .26, .06)]
    ped = voxel(juntar(p), .03)
    v = verts(ped)
    fila = v[:, 2] < .44
    lados = np.where(np.abs(v[:, 0]) > np.abs(v[:, 1]), v[:, 1], v[:, 0])
    junta = np.clip(1.5 - np.minimum(np.abs(np.abs(lados) - .45), np.abs(v[:, 2] - .02) + .02) / .028, 0, 1) * fila
    # cartela rehundida en cada cara del dado
    marco = np.clip(1 - np.abs(np.maximum(np.abs(lados) - .72, np.abs(v[:, 2] - .8) - .2)) / .035, 0, 1) * (np.abs(v[:, 2] - .8) < .3)
    desplazar(ped, -junta * .035 - marco * .03)
    curtir(suavizar(ped, 1), 72, .012, 40, .2, .045, .025)
    return {'guardian': rematar(fig, 9000, .9, suelo=1.3), 'guardian_mirada': mirada, 'pedestal': rematar(ped, 1800, 1.0, suelo=0.0)}


def hacer(q):
    limpiar()
    f, x = q
    return globals()[f](x)


if __name__ == '__main__':
    raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    tareas = [('guardian', sys.argv[1]), ('menhir', 0), ('menhir', 1), ('menhir', 2), ('altar', 0), ('obelisco', 0)]
    piezas = {}
    for r in en_paralelo(hacer, tareas).values():
        piezas.update(r)
    guardar(os.path.join(raiz, 'js/esculturas/monumentos-datos.js'), 'MONUMENTOS',
            'Monumentos esculpidos con Blender. No se edita a mano: sale de tools/blender/monumentos.py', piezas)
