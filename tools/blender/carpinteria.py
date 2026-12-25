"""Talla los cofres y las piezas de los portones: js/esculturas/carpinteria-datos.js

Uso: python tools/blender/carpinteria.py   (ver tools/blender/README.md)
El cofre mide 1,36 × 0,84 m de planta y 0,66 m de caja; la tapa tiene el origen en su bisagra. Tablas y herrajes, en metros.
"""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *  # noqa: E402,F403

W, D, H, ALTO_TAPA = 1.36, .84, .66, .36
FLEJES = (-.46, -.17, .17, .46)  # fracción del ancho


def esfera(x, y, z, r, chata=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=r)
    o = bpy.context.active_object
    poner_verts(o, verts(o) * chata + [x, y, z])
    return o


def aro(x, y, z, r, grueso, eje='X', alto=1.0):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=grueso, major_segments=28, minor_segments=8)
    o = bpy.context.active_object
    v = verts(o)
    v = np.c_[v[:, 2], v[:, 0], v[:, 1] * alto] if eje == 'X' else np.c_[v[:, 0], v[:, 2], v[:, 1] * alto]
    poner_verts(o, v + [x, y, z])
    return o


def veta(o, eje, sem, hondo=.004):
    """Fibra de la madera: surcos finos y largos a lo largo de `eje`, y algún golpe."""
    v = verts(o)
    e = np.array([9., 9., 9.])
    e[eje] = .8
    return desplazar(o, -np.clip(ruido(v * e, 3.2, sem), 0, 1) * hondo + fbm(v, 3, sem + 3, 3) * hondo * .9)


def arco(a, crece=0.0):
    """Punto de la bóveda de la tapa (a: 0 en la bisagra, pi en el cierre)."""
    return -D / 2 + np.cos(a) * (D / 2 + crece), np.sin(a) * (ALTO_TAPA + crece)


def banda(x, ancho, dentro, fuera, tramos=18, a0=0.0, a1=np.pi):
    """Tira curva de x-ancho/2 a x+ancho/2 entre dos bóvedas."""
    vv, cc = [], []
    for k in range(tramos + 1):
        a = a0 + (a1 - a0) * k / tramos
        for c in (dentro, fuera):
            y, z = arco(a, c)
            vv += [(x - ancho / 2, y, z), (x + ancho / 2, y, z)]
        if k:
            p, q = (k - 1) * 4, k * 4
            cc += [(p, p + 1, q + 1, q), (p + 2, q + 2, q + 3, p + 3), (p, q, q + 2, p + 2), (p + 1, p + 3, q + 3, q + 1)]
    u = tramos * 4
    cc += [(0, 2, 3, 1), (u, u + 1, u + 3, u + 2)]
    o = objeto('banda', vv, cc)
    activar(o)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    return o


def cofre_madera(_):
    n, g, h, r = 3, .065, H / 3, np.random.default_rng(5)
    ps = [caja(0, 0, .05, W - .06, D - .06, .08)]
    for k in range(n):
        z = h * (k + .5)
        for s in (-1, 1):
            ps.append(caja(0, s * (D - g) / 2 + r.normal(0, .0012), z, W, g, h - .004, .009))
            ps.append(caja(s * (W - g) / 2, 0, z + r.normal(0, .002), g, D - g * 2 + .01, h - .014, .012))
    for s in (-1, 1):  # forro: tapa las rendijas
        ps.append(caja(0, s * (D / 2 - g + .012), H / 2, W - .1, .03, H - .03))
        ps.append(caja(s * (W / 2 - g + .012), 0, H / 2, .03, D - .1, H - .03))
    o = voxel(juntar(ps), .0085)
    veta(suavizar(o, 1), 0, 700)
    desconchar(o, 26, .06, .012, 702)
    return {'cofre_madera': rematar(o, 1500, .2, arista=30)}


def cofre_hierro(_):
    t, ps = .016, []
    for f in FLEJES:
        x = f * W * .985
        for s in (-1, 1):
            ps.append(caja(x, s * (D / 2 + t / 2), H / 2 - .01, .085, t * 2, H + .02, .005))
            ps += [esfera(x, s * (D / 2 + t * 1.4), z, .017, (1, .7, 1)) for z in (.09, .33, .55)]
    for s in (-1, 1):  # cercos de abajo y de arriba
        for z, a in ((.045, .09), (H - .03, .05)):
            ps.append(caja(0, s * (D / 2 + t * .6), z, W + t * 3, t * 2, a, .005))
            ps.append(caja(s * (W / 2 + t * .6), 0, z, t * 2, D + t * 3, a, .005))
        for y in (-1, 1):  # cantoneras
            ps.append(caja(s * (W / 2 + t * .6), y * (D / 2 - .05), H / 2, t * 2, .13, H, .005))
            ps += [esfera(s * (W / 2 + t * 1.5), y * (D / 2 - .05), z, .017, (.7, 1, 1)) for z in (.17, .33, .5)]
        ps.append(caja(s * (W / 2 + t), 0, .44, t * 2.4, .24, .07, .008))  # asa que cuelga
        ps += [esfera(s * (W / 2 + .035), y * .085, .44, .026) for y in (-1, 1)]
        ps.append(aro(s * (W / 2 + .045), 0, .43, .085, .014, 'X', 1.15))
    y = -D / 2 - t
    ps += [caja(0, y - .008, H - .15, .23, .035, .25, .014), caja(0, y - .024, H - .15, .16, .03, .18, .01)]
    ps += [esfera(sx * .092, y - .026, H - .15 + sz * .1, .015) for sx in (-1, 1) for sz in (-1, 1)]
    o = voxel(juntar(ps), .0075)
    v = verts(o)
    ojo = (np.hypot(v[:, 0], (v[:, 2] - H + .13)) < .022) | ((np.abs(v[:, 0]) < .011) & (np.abs(v[:, 2] - H + .165) < .04))
    v[(v[:, 1] < y - .02) & ojo, 1] += .03
    poner_verts(o, v)
    desplazar(o, fbm(v, 9, 710, 3) * .003)
    return {'cofre_hierro': rematar(o, 2600, .2, arista=38)}


def tapa_madera(_):
    n, r, ps = 7, np.random.default_rng(6), []
    for k in range(n):
        m = .02
        ps.append(banda(0, W, -.055 + r.normal(0, .002), r.normal(0, .003), 4, np.pi * k / n + m, np.pi * (k + 1) / n - m))
    ps.append(banda(0, W - .04, -.06, -.025))
    for s in (-1, 1):  # testeros
        vv = [(s * W / 2 - s * q, *arco(a, -.012)) for q in (0, .055) for a in np.linspace(0, np.pi, 20)]
        ps.append(objeto('testero', vv, [tuple(range(20)), tuple(range(20, 40))[::-1]] + [(i, (i + 1) % 20, 20 + (i + 1) % 20, 20 + i) for i in range(20)]))
        activar(ps[-1])
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode='OBJECT')
    o = voxel(juntar(ps), .0085)
    veta(suavizar(o, 1), 0, 720)
    desconchar(o, 16, .06, .012, 722)
    return {'tapa_madera': rematar(o, 1000, .35, arista=34)}


def tapa_hierro(_):
    t, ps = .016, []
    for f in FLEJES:
        x = f * W * .985
        ps.append(banda(x, .085, -.012, t * 1.3))
        for a in np.linspace(.12, .88, 6) * np.pi:
            y, z = arco(a, t * 1.3)
            ps.append(esfera(x, y, z, .017))
    for y in (0, -D):  # cerco del borde
        ps.append(caja(0, y - (t * .6 if y else -t * .6), .025, W + t * 3, t * 2, .05, .005))
    for s in (-1, 1):
        ps.append(caja(s * (W / 2 + t * .6), -D / 2, .025, t * 2, D + t * 3, .05, .005))
        ps.append(caja(s * .3 * W, .03, 0, .16, .05, .05, .015))  # bisagras
    ps += [caja(0, -D - t * 2.2, -.03, .1, .022, .2, .01), esfera(0, -D - t * 3, -.1, .024)]  # pestillo
    o = voxel(juntar(ps), .0075)
    desplazar(o, fbm(verts(o), 9, 730, 3) * .003)
    return {'tapa_hierro': rematar(o, 2200, .2, arista=38)}


def tabla(k):
    """Tablón de portón de 0,3 × 2,4 m: cantos gastados, testa mellada, una raja."""
    o = voxel(caja(0, 0, 0, .3, .1, 2.4, .016), .0125)
    v = verts(o)
    veta(suavizar(o, 1), 2, 740 + k * 9, .006)
    e = v * [1, 1, .16]
    desplazar(o, -grietas(e, 4.2, 744 + k, .05) * .012 * (np.abs(v[:, 2]) > .3))
    desconchar(o, 14, .07, .014, 747 + k)
    v, n, s, c = rematar(o, 190, .2, arista=36)
    return {f'tabla{k}': (v / [.3, .1, 2.4], n * [.3, .1, 2.4] / np.linalg.norm(n * [.3, .1, 2.4], axis=1)[:, None], s, c)}


def bisagra(_):
    """Bisagra de hoja de 1,6 m: pletina que se afina y acaba en flor de lis, con clavos. El gozne, en x = 0."""
    xs = np.linspace(0, 1.3, 14)
    vv = [(x, y, s * (.105 - .045 * x / 1.3)) for y in (-.018, .018) for s in (-1, 1) for x in xs]
    N = len(xs)
    cc = []
    for i in range(N - 1):
        a, b, c, d = i, N + i, 2 * N + i, 3 * N + i
        cc += [(a, a + 1, b + 1, b), (c, d, d + 1, c + 1), (a, c, c + 1, a + 1), (b, b + 1, d + 1, d)]
    cc += [(0, N, 3 * N, 2 * N), (N - 1, 3 * N - 1, 4 * N - 1, 2 * N - 1)]
    cc[-1] = (N - 1, 3 * N - 1, 4 * N - 1, 2 * N - 1)
    ps = [objeto('pletina', vv, cc)]
    ps += [esfera(1.44, 0, 0, .1, (1.6, .18, .62)), esfera(1.33, 0, .1, .08, (.8, .22, 1.1)), esfera(1.33, 0, -.1, .08, (.8, .22, 1.1)), caja(1.29, 0, 0, .06, .05, .2, .01)]
    ps += [esfera(x, -.02, 0, .034, (1, .8, 1)) for x in (.14, .42, .7, .98, 1.34)]
    ps.append(prisma(0, 0, -.15, .15, .045, .045, 14, bisel=.008))
    o = voxel(juntar(ps), .0085)
    desplazar(o, fbm(verts(o), 7, 760, 3) * .005)
    return {'bisagra': rematar(o, 620, .2, arista=38)}


def aldaba(_):
    """Aldaba: placa octogonal con clavos, cabeza y anilla de 0,2 m de radio. Centrada en la cabeza; sobresale hacia el frente."""
    ps = [prisma(0, 0, 0, .035, .19, .17, 8, np.pi / 8, .008), prisma(0, 0, .03, .06, .13, .11, 8, np.pi / 8, .008)]
    for p in ps:
        v = verts(p)
        poner_verts(p, np.c_[v[:, 0], -v[:, 2], v[:, 1]])
    ps += [esfera(np.cos(a) * .145, -.04, np.sin(a) * .145, .018) for a in np.arange(8) * np.pi / 4]
    ps += [esfera(0, -.08, 0, .07, (1, .9, 1)), aro(0, -.12, 0, .036, .017, 'X'), aro(0, -.12, -.2, .2, .026, 'Y'), esfera(0, -.12, -.4, .046)]
    o = voxel(juntar(ps), .0085)
    desplazar(o, fbm(verts(o), 9, 770, 3) * .004)
    return {'aldaba': rematar(o, 900, .18, arista=42)}


def clavo(_):
    """Clavo de portón: cabeza de punta de diamante de 1 × 1, para estirar."""
    vv = [(-.5, 0, -.5), (.5, 0, -.5), (.5, 0, .5), (-.5, 0, .5), (-.42, -.25, -.42), (.42, -.25, -.42), (.42, -.25, .42), (-.42, -.25, .42), (0, -.7, 0)]
    cc = [(0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)]
    v, c = np.array([vv[i] for t in cc for i in t], float), np.arange(36).reshape(-1, 3)
    f = np.cross(v[1::3] - v[::3], v[2::3] - v[::3])
    n = np.repeat(f / np.linalg.norm(f, axis=1)[:, None], 3, 0)
    return {'clavo': (v, n, np.where(v[:, 1] > -.1, .45, 1.0), c)}


def hacer(q):
    limpiar()
    return globals()[q[0]](q[1])


if __name__ == '__main__':
    raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    tareas = [('cofre_hierro', 0), ('tapa_hierro', 0), ('cofre_madera', 0), ('tapa_madera', 0), ('tabla', 0), ('tabla', 1), ('bisagra', 0), ('aldaba', 0), ('clavo', 0)]
    piezas = {}
    for r in en_paralelo(hacer, tareas).values():
        piezas.update(r)
    guardar(os.path.join(raiz, 'js/esculturas/carpinteria-datos.js'), 'CARPINTERIA',
            'Cofres, tablones y herrajes tallados con Blender. No se edita a mano: sale de tools/blender/carpinteria.py', piezas)
