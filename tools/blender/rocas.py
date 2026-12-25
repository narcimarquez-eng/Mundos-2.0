"""Esculpe las rocas del campo y las formaciones de los acantilados: js/esculturas/rocas-datos.js

Uso: python tools/blender/rocas.py   (necesita `pip install bpy`; ver tools/blender/README.md)
"""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *  # noqa: E402,F403
from comun import _azar3  # noqa: E402

# Caja de cada forma en Three.js (mín. y máx.): la que ya tenían. De ella dependen cómo se colocan, cuánto se entierran
# y sus choques, así que lo esculpido se ajusta a ella y los mapas guardados no cambian de sitio nada.
CAJAS = {
    'canto0': [-0.991, -0.299, -0.831, 0.926, 1.138, 0.891], 'canto1': [-0.99, -0.289, -1.022, 1.016, 1.098, 0.887], 'canto2': [-1.077, -0.291, -0.873, 1.05, 1.107, 0.887],
    'losa0': [-1.216, -0.131, -0.836, 1.032, 0.497, 0.99], 'losa1': [-1.3, -0.117, -0.957, 1.36, 0.445, 0.977], 'losa2': [-1.346, -0.125, -0.935, 1.427, 0.473, 0.829],
    'bloque0': [-0.951, -0.347, -0.799, 0.823, 1.319, 0.781], 'bloque1': [-0.847, -0.369, -0.93, 0.676, 1.401, 0.748], 'bloque2': [-0.859, -0.375, -0.768, 0.915, 1.426, 0.744],
    'aguja0': [-0.501, -0.875, -0.463, 0.477, 3.325, 0.469], 'aguja1': [-0.489, -0.693, -0.53, 0.473, 2.632, 0.502], 'aguja2': [-0.473, -0.752, -0.582, 0.49, 2.859, 0.492],
    'partida0': [-1.094, -0.264, -0.968, 1.067, 1.002, 0.998], 'partida1': [-1.192, -0.325, -0.602, 1.069, 1.237, 0.814], 'partida2': [-1.008, -0.312, -0.937, 1.228, 1.184, 0.667],
    'risco0': [-0.484, -0.816, -0.432, 0.442, 3.1, 0.383], 'risco1': [-0.586, -0.816, -0.45, 0.382, 3.1, 0.311], 'risco2': [-0.425, -0.806, -0.392, 0.519, 3.062, 0.314],
    'caliza_estratificada': [-1.244, -0.83, -0.848, 1.214, 0.843, 0.956], 'granito_anguloso': [-1.09, -1.402, -0.984, 1.298, 1.229, 1.062],
    'basalto_columnar': [-0.999, -1.242, -0.874, 0.961, 1.206, 0.892], 'volcanica_obsidiana': [-0.96, -1.781, -0.95, 1.14, 1.169, 0.788],
    'saliente': [-1.122, -0.831, -1.06, 0.963, 0.798, 0.873],
    # Lienzos: trozos de pared con repisas y grietas para pegar a un acantilado (z = 0 es la pared; el filo queda enterrado)
    'lienzo0': [-1, -1, -0.12, 1, 1, 0.24], 'lienzo1': [-1, -1, -0.12, 1, 1, 0.24],
    # Piedras caídas al pie: pequeñas y muchas, así que con muy pocas caras
    'cascote0': [-1.05, -0.35, -0.8, 1, 0.95, 0.85], 'cascote1': [-1, -0.3, -0.95, 1.1, 0.7, 0.8],
}
CARAS = {'basalto_columnar': 700, 'granito_anguloso': 1500, 'caliza_estratificada': 1500, 'lienzo': 1000, 'cascote': 130}  # triángulos
# Cómo es cada una: proporción, planos de rotura (cuántos, a qué distancia), bulto, estratos, grietas y desgaste
FORMAS = {
    'canto': dict(esc=(1, .86, .72), planos=4, d=(.88, .98), bulto=.1, detalle=.008, desgaste=24, golpes=0),
    'losa': dict(esc=(1.35, 1, .34), planos=9, d=(.66, .86), bulto=.04, estratos=(4.5, .045), detalle=.012, desgaste=2, grieta=.02, tumbados=.75, golpes=14),
    'bloque': dict(esc=(1, .85, .9), planos=12, d=(.55, .78), bulto=.05, detalle=.014, desgaste=3, grieta=.035, golpes=16),
    'aguja': dict(esc=(.5, .55, 1.9), planos=13, d=(.6, .85), bulto=.08, detalle=.014, desgaste=3, grieta=.035, tumbados=.9, golpes=14),
    'partida': dict(esc=(1.05, .9, .8), planos=7, d=(.66, .88), bulto=.06, detalle=.011, desgaste=5, grieta=.015, raja=True, golpes=8),
    'risco': dict(esc=(.62, .55, 2.1), planos=15, d=(.5, .72), bulto=.03, estratos=(1.3, .03), detalle=.014, desgaste=2, grieta=.04, tumbados=.95, golpes=16),
    'cascote': dict(esc=(1, .85, .75), planos=9, d=(.6, .82), bulto=.05, detalle=.008, desgaste=2, golpes=6),
    # bloques: tamaño de cada bloque y cuánto sobresale (grandes, pequeños)
    'caliza_estratificada': dict(esc=(1.4, 1.05, 1), planos=9, d=(.70, .88), bulto=.07, bloques=((.9, .9, .27), .17, (.34, .34, .10), .045), detalle=.012, desgaste=2, grieta=.03, tumbados=.96, golpes=22),
    'granito_anguloso': dict(esc=(1.24, 1.1, 1.38), planos=10, d=(.64, .86), bulto=.09, bloques=((.62, .62, .82), .20, (.27, .27, .33), .06), detalle=.014, desgaste=2, grieta=.045, tumbados=.7, golpes=26),
    'volcanica_obsidiana': dict(esc=(1.1, 1.05, 1.54), planos=24, d=(.46, .74), bulto=.08, detalle=.008, desgaste=0, grieta=.03, filo=True, golpes=30),
    'saliente': dict(esc=(1.18, .96, .86), planos=12, d=(.58, .82), bulto=.07, estratos=(2.2, .05), detalle=.014, desgaste=2, grieta=.035, golpes=16),
}


def fracturas(v, sem, grande, g, chico, c, giro=.16, alabeo=.10, junta=1):
    """Cuánto sale (o se hunde, en las juntas) cada bloque de una roca cuarteada."""
    w = v + np.c_[ruido(v, 1.3, sem + 21), ruido(v, 1.3, sem + 22), ruido(v, 1.3, sem + 23)] * alabeo
    w = np.c_[w[:, 0], w[:, 1], w[:, 2] + w[:, 0] * giro]  # las capas buzan un poco
    a, ja = celdas(w, grande, sem + 31)
    b, jb = celdas(w + .37, chico, sem + 32)
    return (a - .5) * 2 * g + (b - .5) * 2 * c - (np.clip(1 - ja / .10, 0, 1) * g * .45 + np.clip(1 - jb / .10, 0, 1) * c * .8) * junta


def cuartear(o, v, sem, grande, g, chico, c):
    f = v / np.linalg.norm(v, axis=1)[:, None] * [1, 1, .55]
    poner_verts(o, v + f * fracturas(v, sem, grande, g, chico, c)[:, None])


def lienzo(sem):
    """Un trozo de pared de 2 × 2 (luego mide lo que se quiera): repisas, bloques salidos y grietas que mueren en los bordes."""
    n = 340
    x, z = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    p = np.c_[x.ravel(), np.zeros(n * n), z.ravel()]
    i = np.arange(n * n).reshape(n, n)
    o = objeto('lienzo', p, np.c_[i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()])
    alto = .035 + fracturas(p, sem, (.80, .5, .50), .10, (.40, .4, .27), .022, .22, .34, .25) + fbm(p, 1.2, sem + 3, 3) * .10
    alto += fbm(p, 7, sem + 5, 3) * .010 - grietas(p * [1, 1, .4], 2.0, sem + 9, .05) * .05
    r = np.maximum(np.abs(p[:, 0]), np.abs(p[:, 2])) + ruido(p, 2.6, sem + 12) * .16 + .10 * (p[:, 0] ** 2 + p[:, 2] ** 2)
    f = np.clip((1.04 - r) / .34, 0, 1)
    f = f * f * (3 - 2 * f)
    p[:, 1] = -(np.maximum(alto, -.05) * f - .12 * (1 - f))
    p[:, 2] += np.maximum(alto, 0) * f * .12
    poner_verts(o, p)
    return desconchar(suavizar(o, 2), 24, .14, .03, sem)


def esculpir(clave, forma, sem):
    f, r = FORMAS[forma], np.random.default_rng(sem)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=1)
    o = bpy.context.active_object
    v = verts(o)
    v *= (1 + fbm(v, 1.1, sem, 3) * f['bulto'] * 2.4)[:, None]
    # Planos de rotura. Ninguno es un corte perfecto: cada cara lleva su propio alabeo
    for k in range(f['planos']):
        t = r.uniform(0, 2 * np.pi)
        alto = r.uniform(-.28, .28) if r.random() < f.get('tumbados', 0) else r.uniform(-.5, .95)
        n = np.array([np.cos(t) * np.sqrt(1 - alto ** 2), np.sin(t) * np.sqrt(1 - alto ** 2), alto])
        h = v @ n - r.uniform(*f['d']) - fbm(v, 2.2, sem + 40 + k, 3) * .022
        v -= n * np.maximum(0, h)[:, None]
    if f.get('raja'):  # la piedra partida en dos, con una mitad algo caída
        n = np.array([np.cos(sem), np.sin(sem), .12])
        d = v @ n + fbm(v, 1.6, sem + 9, 3) * .06
        lado = np.sign(d)[:, None]
        v += lado * n * .04
        v[:, 2] -= (d > 0) * .07
        fuera = v / np.linalg.norm(v, axis=1)[:, None]
        v -= fuera * (.34 * np.clip(1 - np.abs(d) / .07, 0, 1) * np.clip(v[:, 2] + .45, 0, 1))[:, None]
    v *= f['esc']
    if 'estratos' in f:  # capas que sobresalen y se comen unas a otras
        paso, hondo = f['estratos']
        z = v[:, 2] * paso + fbm(v, .8, sem + 3, 2) * .5 + v[:, 0] * .12
        capa = np.floor(z)
        borde = z - capa
        sale = ((_azar3(capa.astype(np.int64), 0 * capa.astype(np.int64), 0 * capa.astype(np.int64), sem) & 255) / 255 - .5)
        junta = np.clip(1 - np.minimum(borde, 1 - borde) / .1, 0, 1)
        plano = np.linalg.norm(v[:, :2], axis=1)[:, None] + 1e-6
        v[:, :2] += v[:, :2] / plano * (sale * hondo * 2 - junta * hondo * .9)[:, None]
    poner_verts(o, v)
    if 'bloques' in f:
        cuartear(o, v, sem, *f['bloques'])
    voxel(o, (.018 if 'bloques' in f else .024) * max(f['esc']))
    suavizar(o, f['desgaste'])
    v = verts(o)
    d = fbm(v, 3.4, sem + 60, 4) * f['detalle'] - grietas(v, 1.1, sem + 70, .035) * f.get('grieta', 0)
    if f.get('filo'):
        d += np.abs(ruido(v * [1, 1, .4], 2.6, sem + 80)) * .05
    desplazar(o, d)
    desconchar(o, f['golpes'], .24, .035, sem)
    return o


def basalto(sem):
    """Haz de columnas hexagonales juntas, de distinta altura, con las juntas de enfriamiento marcadas."""
    r, piezas = np.random.default_rng(sem), []
    R = .235
    for i in range(-3, 4):
        for j in range(-3, 4):
            x, y = R * 1.76 * (i + j * .5), R * 1.53 * j
            q = np.hypot(x / 1.0, y / .88)
            if q > .92:
                continue
            alto = 1.2 - q * .85 - r.uniform(0, .42)
            c = prisma(x + r.normal(0, .012), y + r.normal(0, .012), -1.25, alto, R * 1.03, R * .985, 6, np.pi / 6 + r.normal(0, .05), .022)
            v = verts(c)
            arriba = v[:, 2] > alto - .06
            v[arriba, 2] += (v[arriba, :2] - [x, y]) @ r.normal(0, .07, 2)
            v[:, :2] += (v[:, 2:3] + 1.25) * r.normal(0, .012, 2)
            poner_verts(c, v)
            piezas.append(c)
    o = voxel(juntar(piezas), .022)
    v = verts(o)
    junta = np.clip(1 - np.abs((v[:, 2] * 2.3 + ruido(v * [1, 1, .01], 2.4, 5) * 1.5) % 1 - .5) / .05, 0, 1)
    desplazar(o, fbm(v, 4, sem, 3) * .008 - junta * .014)
    return desconchar(o, 24, .11, .02, sem)


def hacer(clave):
    limpiar()
    forma = clave.rstrip('012')
    sem = 101 + list(CAJAS).index(clave) * 13
    o = basalto(sem) if clave == 'basalto_columnar' else lienzo(sem) if forma == 'lienzo' else esculpir(clave, forma, sem)
    pared = forma == clave or forma == 'lienzo'
    c = caja_de_three(CAJAS[clave])
    v = verts(o)
    a, b = v.min(0), v.max(0)
    poner_verts(o, (v - a) / (b - a) * (np.array(c[3:]) - c[:3]) + c[:3])  # ya a su tamaño: el suelo queda en 0
    return rematar(o, CARAS.get(forma, 560 if pared else 720), .9, suelo=None if pared else 0.0, caja_final=c)


if __name__ == '__main__':
    raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    guardar(os.path.join(raiz, 'js/esculturas/rocas-datos.js'), 'ROCAS',
            'Rocas esculpidas con Blender. No se edita a mano: sale de tools/blender/rocas.py', en_paralelo(hacer, list(CAJAS)))
