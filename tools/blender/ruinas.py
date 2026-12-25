"""Talla el juego de piezas con que se levantan las ruinas, piedra a piedra: js/esculturas/ruinas-datos.js

Uso: python tools/blender/ruinas.py   (ver tools/blender/README.md)
Cada pieza mide 1 en los tres ejes y está centrada (el motor la estira a su tamaño), salvo la columna, de radio 1.
"""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *  # noqa: E402,F403


def acabar(o, triangulos, medida, suelo=None, alcance=.5):
    v, n, s, c = rematar(o, triangulos, alcance, suelo=suelo, arista=36)
    m = np.array(medida)
    n = n * m
    return v / m, n / np.linalg.norm(n, axis=1)[:, None], s, c


def sillar(k):
    """Sillar gastado: aristas romas, alguna esquina perdida, caras algo abombadas."""
    m = (1.0, .85, .55)
    o = voxel(caja(0, 0, 0, *m, .035), .014)
    suavizar(o, 5)
    v = verts(o)
    desplazar(o, fbm(v, 2.2, 400 + k * 7, 4) * .022 - grietas(v, 1.3, 440 + k, .03) * (.02 if k % 2 else 0))
    desconchar(o, [7, 11, 9, 16][k], [.13, .16, .2, .26][k], [.02, .03, .035, .06][k], 450 + k)
    return {f'sillar{k}': acabar(o, 116, m)}


def dovela(_):
    m = (1.0, .85, .55)  # Z: a lo largo del arco, más estrecha por dentro (-X)
    o = caja(0, 0, 0, *m, 0)
    v = verts(o)
    v[:, 2] *= np.where(v[:, 0] < 0, .8, 1)
    poner_verts(o, v)
    o = voxel(modificar(o, 'BEVEL', width=.03, segments=2), .014)
    v = verts(o)
    desplazar(suavizar(o, 4), fbm(v, 2.4, 470, 4) * .018)
    desconchar(o, 9, .15, .025, 471)
    return {'dovela': acabar(o, 130, m)}


def cornisa(_):
    """Moldura corrida: listel, caveto y filete. Sobresale hacia -Y (el frente) y hacia los lados."""
    capas = [caja(0, 0, .16, 1.0, 1.0, .1, .015), caja(0, 0, .06, .94, .94, .12, .03), caja(0, 0, -.04, .88, .88, .12, .02), caja(0, 0, -.15, .82, .82, .12, .012)]
    o = voxel(juntar(capas), .014)
    desplazar(suavizar(o, 2), fbm(verts(o), 2.6, 480, 3) * .014)
    desconchar(o, 14, .15, .03, 481)
    return {'cornisa': acabar(o, 420, (1, 1, .42))}


def tambor(k):
    """Tambor acanalado de columna (k = 1: el último, partido en bisel)."""
    n, alto, h = 16, 72, 1.0
    vv, cc, N = [], [], n * 9
    for j in range(alto + 1):
        z = j / alto - .5
        for i in range(N):
            a = i / N * 2 * np.pi
            r = 1 - .085 * abs(np.sin(a * n / 2)) ** .55 - .02 * np.exp(-((abs(z) - .5) / .025) ** 2)
            vv.append((np.cos(a) * r, np.sin(a) * r, z * h * 1.4))
            if j < alto:
                a0, b0 = j * N + i, j * N + (i + 1) % N
                cc.append((a0, b0, b0 + N, a0 + N))
    vv += [(0, 0, -.7), (0, 0, .7)]
    for i in range(N):
        cc += [(len(vv) - 2, (i + 1) % N, i), (len(vv) - 1, alto * N + i, alto * N + (i + 1) % N)]
    o = voxel(objeto('tambor', vv, cc), .022)
    v = verts(o)
    if k:
        plano = .28 - v[:, 0] * .42 + v[:, 1] * .15 + fbm(v, 1.5, 490, 4) * .34
        v[:, 2] = np.minimum(v[:, 2], np.maximum(plano, -.45))
        poner_verts(o, v)
    desplazar(o, fbm(v, 2, 491 + k, 3) * .02)
    desconchar(o, 16, .3, .05, 495 + k)
    return {'tambor_roto' if k else 'tambor': acabar(o, 620 if k else 520, (1, 1, 1.4), alcance=.6)}


def basa(k):
    """Basa ática (k = 0) y capitel con su ábaco (k = 1), para una columna de radio 1; altura 1 → se estira."""
    if k:
        perfil = [(-.5, .9), (-.42, .98), (-.36, .92), (-.2, .96), (0, 1.12), (.12, 1.24), (.2, 1.26)]
        plinto = caja(0, 0, .36, 2.6, 2.6, .28, .04)
    else:
        perfil = [(-.2, 1.24), (-.12, 1.32), (0, 1.3), (.06, 1.12), (.16, 1.06), (.22, 1.16), (.32, 1.16), (.38, 1.02), (.5, .96)]
        plinto = caja(0, 0, -.35, 2.7, 2.7, .3, .04)
    N, vv, cc = 40, [], []
    for j, (z, r) in enumerate(perfil):
        for i in range(N):
            a = i / N * 2 * np.pi
            vv.append((np.cos(a) * r, np.sin(a) * r, z))
            if j:
                a0, b0 = (j - 1) * N + i, (j - 1) * N + (i + 1) % N
                cc.append((a0, b0, b0 + N, a0 + N))
    cc += [tuple(range(N))[::-1], tuple((len(perfil) - 1) * N + i for i in range(N))]
    o = voxel(juntar([objeto('torno', vv, cc), plinto]), .034)
    desplazar(suavizar(o, 1), fbm(verts(o), 1.6, 500 + k, 3) * .02)
    desconchar(o, 14, .36, .07, 505 + k)
    return {'capitel' if k else 'basa': acabar(o, 640, (1, 1, 1), alcance=.7)}


def hacer(q):
    limpiar()
    return globals()[q[0]](q[1])


if __name__ == '__main__':
    raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    tareas = [('tambor', 0), ('tambor', 1), ('basa', 0), ('basa', 1), ('sillar', 0), ('sillar', 1), ('sillar', 2), ('sillar', 3), ('dovela', 0), ('cornisa', 0)]
    piezas = {}
    for r in en_paralelo(hacer, tareas).values():
        piezas.update(r)
    guardar(os.path.join(raiz, 'js/esculturas/ruinas-datos.js'), 'RUINAS',
            'Piezas de ruina talladas con Blender. No se edita a mano: sale de tools/blender/ruinas.py', piezas)
