"""Reparte hierba, flores, árboles y rocas, y pinta la máscara del suelo (camino, agua, sombra de contacto)."""
import os, sys, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relieve import *
PROY = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); rng = np.random.default_rng(11)
sitios = {  # x, z, giro, escala
 'cerezo': [(-10.4, -6.2, .4, 1.12), (16.5, -13, 2.4, 1.15), (-17, -17, 1.2, 1.0)],
 'roble': [(12.8, -5.6, 1.3, 1.02), (-15.5, -10.5, 2.0, 1.2), (21, -17, .3, 1.3), (-7.5, -14.2, 3.3, .9), (-24, -14, 5, 1.4), (17.5, -24, 4, 1.25), (-19, -27, 2.2, 1.2)],
 'fresno': [(-13.2, -15.5, .5, 1.05), (14.4, -18.5, 2.5, 1.1), (-10, -26.5, 1, 1.1), (-22, -21, 4, 1.35), (22, -26, 3, 1.35), (17.4, -29.5, 5, 1.0), (-28, -24, 5, 1.4), (28, -21, 0, 1.4), (-5.6, -31.5, .2, .95)],
 'mata_roble': [(-7.6, -4.0, 0, 1.0), (-6.7, -4.7, 2, .8), (9.4, -4.3, 1, 1.05), (10.8, -3.4, 3, 1.2), (4.6, -6.2, 4, .8), (8.6, -16.5, 0, 1.2), (-3.5, -9.5, 2, .9), (-13, -4.6, 1, 1.3), (-6.2, -16.2, 4, 1.1), (12, -12.5, 1, 1.3), (10.4, 4.1, 5, 1.0), (5.0, 7.0, 1, .72), (-9.4, 6.6, 2, .8), (1.4, -8.4, 5, .7)],
 'mata_flor': [(8.4, -3.7, 1, 1.0), (-4.7, 7.1, 1, .66), (9.6, 6.4, 1, .8), (-8.8, -3.4, 2, .9), (-2.6, -8.9, 0, .8), (12.3, -2.6, 4, 1.2), (9.8, -17.0, 2, 1.1), (-5.2, -15.6, 1, 1.0), (13.1, -13.4, 3, 1.2)],
 'roca': [(-6.9, -.5, .3, .95, 0), (-6.1, -.9, 2.2, .5, 7), (1.9, -2.3, 1.2, .8, 3), (1.2, -2.0, 4, .4, 8), (8.6, 1.6, 2.0, 1.15, 1), (-3.95, 7.0, 1, .5, 3), (4.25, 7.2, 3, .42, 7), (7.7, 2.1, .7, .5, 6), (-8.6, 6.2, 1.7, 1.2, 2), (-1.6, 3.0, 4.1, .42, 9), (3.6, 1.7, .8, .4, 4),
          (11.5, -6.8, 5, 1.9, 0), (-3.9, -7.4, 3, 1.1, 5), (5.6, -13.0, 1.1, 1.3, 3), (-4.6, -19.2, 2.1, 1.5, 1), (5.4, -19.4, .4, 1.3, 2), (6.6, -19.0, 3, .7, 8), (15.0, -24.6, 3.1, 2.3, 0), (14.6, -30, 1.1, 3.2, 1), (1.6, -35.0, 2.4, 3.6, 2), (4.0, -36.2, 0, 2.2, 4), (11.4, -35.8, 4, 2.8, 5), (4.6, -33.6, 1, 1.1, 3), (10.4, -33.4, 2, 1.3, 8), (2.2, -28.5, 2, 1.3, 6), (11.6, -25.0, 1, 1.1, 9), (-8, -17.2, 2, 1.2, 6)],
 'seta': [(4.2, -2.25, 0, 1.0), (5.1, -2.75, 2, 1.32), (5.95, -2.55, 4, .86)],
 'bandera': [(-5.0, .25, 0, 1)],
}
# lo que se añadió al alargar el tramo por la izquierda (aparte, para no mover lo ya sembrado)
IZQ = {
 'cerezo': [(-24.5, -3.2, 1.0, 1.1)], 'roble': [(-20.5, -7.5, .8, 1.15), (-29.5, -2.5, 2, 1.2)], 'fresno': [(-31, -10, 1, 1.3), (-17.3, -12.0, 3, .9)],
 'mata_roble': [(-17.5, 1.2, 1, 1.0), (-22.6, 1.6, 2, 1.2), (-27.5, 4.5, 4, 1.2), (-14.5, -.6, 3, .8)], 'mata_flor': [(-16.4, .8, 1, .9), (-21.6, .6, 3, 1.1), (-26.0, 1.0, 2, 1.1)],
 'roca': [(-19.2, 2.6, 1, 1.0, 1), (-18.3, 2.2, 3, .5, 7), (-23.6, 3.6, 2, 1.3, 2), (-12.0, 1.4, 1, .6, 3)], 'seta': [(-20.3, 2.7, 1, 1.1), (-19.9, 3.1, 3, .7)],
}
# y lo de la derecha: el tramo de toboganes y loops
DER = {
 'cerezo': [(24.0, -6.8, 1.0, 1.1), (35.0, -8.0, 2.6, 1.15), (47.5, -6.2, .3, 1.1), (60, -13, 1, 1.2)], 'roble': [(29.5, -9.5, .8, 1.2), (40.5, -10.5, 2, 1.25), (54.0, -8.5, 3, 1.25)],
 'fresno': [(26.0, -14.5, 1, 1.1), (33.0, -15.5, 3, 1.15), (37.5, -20.5, 2, 1.3), (45.0, -16.0, 0, 1.2), (50.0, -21.5, 4, 1.35), (57.5, -17, 1, 1.3), (64, -21, 2, 1.4), (30.5, -25, 5, 1.2), (43, -26, 1, 1.3)],
 'mata_roble': [(15.2, -4.6, 1, 1.0), (21.0, -4.2, 2, 1.1), (27.0, -4.4, 3, .9), (32.0, -5.0, 1, 1.2), (39.0, -4.6, 4, 1.1), (22.5, 5.6, 1, .8), (37.0, 5.8, 3, .8)],
 'mata_flor': [(18.6, -4.8, 1, 1.1), (30.0, -4.0, 2, 1.0), (44.0, -4.2, 3, 1.1), (29.5, 6.2, 2, .75), (44.5, 5.4, 1, .8)],
 'roca': [(16.6, -3.6, 1, 1.0, 1), (25.4, -3.4, 2, .7, 7), (36.6, -3.6, 3, 1.1, 0), (41.0, 3.4, 2, .9, 1), (20.0, 3.4, 4, .5, 9), (34.0, -13, 2, 2.2, 1), (46.0, -12.5, 1, 2.4, 2)], 'seta': [],
}
# colina, desfiladero, ladera y valle
FIN = {
 'cerezo': [(53.0, -6.4, 1, 1.1), (61.0, -6.6, 2, 1.15), (76.5, -6.2, 0, 1.1), (87.5, -7.0, 3, 1.15), (102.5, -6.0, 1, 1.15), (111.5, -5.2, 4, 1.2), (119, -9, 2, 1.2)], 'roble': [(57.0, -9.5, 2, 1.2), (80.5, -9.0, 1, 1.25), (85.0, -12.5, 0, 1.3), (106.5, -9.5, 3, 1.3), (115.0, -12.5, 1, 1.35)],
 'fresno': [(74.8, -12.0, 3, 1.2), (78.5, -16.5, 1, 1.3), (70.5, -20.0, 2, 1.25), (88.5, -17.0, 4, 1.3), (100.5, -13.5, 0, 1.25), (104.0, -18.0, 2, 1.35), (110.0, -17.0, 5, 1.3), (97.5, -23.0, 1, 1.35), (120.0, -18.5, 3, 1.4), (83, -22, 2, 1.35), (91, -25, 1, 1.35), (127, -22, 1, 1.4), (64.5, -28, 2, 1.3)],
 'mata_roble': [(50.5, -4.4, 2, 1.1), (56.0, -4.6, 1, 1.0), (62.4, -4.0, 3, 1.0), (73.8, -4.2, 2, 1.1), (79.0, -4.6, 1, 1.0), (84.0, -4.4, 4, 1.1), (89.0, -4.6, 2, 1.0), (100.2, -4.4, 1, 1.2), (109.5, -4.8, 3, 1.1), (116.5, -3.0, 1, 1.5), (59.0, 5.8, 1, .8), (77.5, 5.6, 3, .8), (104.0, 5.8, 2, .8), (62.8, -10.2, 1, 1.2), (99.8, -11.8, 1, 1.3)],
 'mata_flor': [(48.5, -4.6, 1, 1.0), (63.0, 5.8, 2, .7), (74.6, -7.5, 1, 1.2), (81.5, -5.2, 3, 1.1), (99.9, -7.6, 1, 1.2), (105.5, -4.2, 2, 1.0), (115.4, -3.4, 1, 1.5), (117.0, 3.0, 4, 1.2), (86.0, 5.8, 1, .8), (107.5, 5.6, 2, .8)],
 'roca': [(51.8, -3.4, 1, .8, 1), (62.2, -2.6, 2, 1.0, 3), (73.9, -2.6, 4, 1.1, 0), (73.6, 3.0, 1, .8, 2), (62.3, 3.2, 2, .9, 7), (88.9, -2.8, 3, 1.0, 1), (100.3, -2.6, 1, 1.1, 2), (100.2, 3.0, 5, .8, 0), (26.0, -9.6, 1, 1.2, 1), (30.2, -9.8, 3, 1.4, 3), (62.4, -12.6, 2, 2.2, 0), (73.9, -12.8, 4, 2.0, 1), (89.0, -14.4, 1, 2.2, 2), (100.0, -14.6, 3, 2.4, 3), (92.0, -1.9, 1, .7, 7), (71.2, -3.2, 2, .9, 8)], 'seta': [], 'bandera': [(59.2, -2.0, 0, 1)],
}
TODO = {t: l+IZQ.get(t, [])+DER.get(t, [])+FIN.get(t, []) for t, l in sitios.items()}
TODO = {t: [s for s in l if t in ('roca', 'bandera') or s[0] < 14 or dist_rios(np.array(s[0]), np.array(s[1])) > .7] for t, l in TODO.items()}
# máscara: R camino, G distancia al agua (−4..4 m), B sombra de contacto, sobre X0..X1, Z0..Z1
W = 3600; Hh = int(W*(Z1-Z0)/(X1-X0)); x, z = np.meshgrid(np.linspace(X0, X1, W), np.linspace(Z0, Z1, Hh))
con = np.ones(x.shape)
for t, lista in TODO.items():
    ra = {'cerezo': .75, 'roble': .85, 'fresno': .7, 'mata_roble': .75, 'mata_flor': .7, 'roca': .60, 'seta': .34, 'bandera': .62}[t]
    for s in lista:
        r = ra*s[3]; d = np.hypot(x-s[0], z-s[1])/r; con *= 1-.62*np.exp(-np.clip(d-.45, 0, None)**2*3.2)
Image.fromarray((np.dstack([mascara_camino(x, z), np.clip(dist_agua(x, z)/8+.5, 0, 1), con])*255).astype('uint8')).save(PROY+'/texturas/mascara.png')
# rejilla de alturas para el juego
paso = .25; gx = np.arange(X0, X1+.01, paso); gz = np.arange(Z0, Z1+.01, paso); A, B = np.meshgrid(gx, gz)
altura(A, B).astype('<f4').tofile(PROY+'/modelos/alturas.bin')
cx = np.arange(-23, 114, .25); carril = np.c_[cx, z_juego(cx)]; json.dump({'x0': X0, 'z0': Z0, 'paso': paso, 'nx': len(gx), 'nz': len(gz), 'nivel': NIVEL, 'poza': POZA,
  'carril': carril.round(3).tolist(), 'sitios': {t: [[float(s[0]), float(altura(np.array([s[0]]), np.array([s[1]]))[0]), *map(float, s[1:])] for s in l] for t, l in TODO.items()}}, open(PROY+'/modelos/valle.json', 'w'))
def ruido(x, z, e, s): return np.sin(x*e+s)*np.cos(z*e*1.13+s*2)+.6*np.sin(x*e*2.3+z*e*1.7+s)+.4*np.cos(z*e*3.1-x*e*2.2+s)
def estorbo(px, pz, sitios=sitios):
    m = np.ones(px.shape, bool)
    for t, r in (('roca', .40), ('seta', .17), ('bandera', .50), ('cerezo', .33), ('roble', .36), ('fresno', .3)):
        for s in sitios[t]: m &= np.hypot(px-s[0], pz-s[1]) > r*s[3]
    return m
def siembra(n, dens, xa, xb, za, zb, borde, pred=None, esc=(.75, 1.2), izq=0):
    c = int(dens*(xb-xa)*(zb-za)); px, pz = rng.uniform(xa, xb, c), rng.uniform(za, zb, c); d = dist_camino(px, pz)
    k = (d+rng.normal(0, .07, c) > borde) & (dist_agua(px, pz) > .45) & estorbo(px, pz, TODO if izq else sitios)
    ve = np.abs(px) < 6+(15-pz)*.80                 # solo lo que la cámara puede llegar a ver
    k &= ((np.abs(px+16.8) < 1.5+(19.5-pz)*.62) & (px < 0) & ~(ve & (px > -xa_ya[n[2:-4]]))) if izq == 1 else ((np.abs(px-np.clip(px, 5, 44)) < 1.5+(19.5-pz)*.62) & (px > 0) & ~(ve & (px < xa_ya[n[2:-4]]))) if izq == 2 else ((np.abs(px-np.clip(px, 44, 104)) < 1.5+(19.5-pz)*.62) & ~(np.abs(px-np.clip(px, 5, 44)) < 1.5+(19.5-pz)*.62) & (px > 44)) if izq else ve
    if pred is not None: k &= pred(px, pz)
    px, pz, d = px[k], pz[k], d[k]; s = rng.uniform(*esc, len(px))*(.50+.50*ss(borde, borde+.85, d))
    np.c_[px, altura(px, pz), pz, rng.uniform(0, 6.283, len(px)), s, rng.uniform(0, 1, len(px))].astype('<f4').tofile(PROY+'/modelos/'+n+'.bin'); print(n, len(px))
siembra('s_mata_a', 92, -17, 17, -6.5, 8.6, 1.02, None, (.62, 1.02))
siembra('s_mata_b', 22, -17, 17, -7.5, 8.8, 1.35, lambda a, b: ruido(a, b, .8, 1) > .15, (.7, 1.15))
siembra('s_mata_lejos', 19, -30, 30, -34, -6.0, 1.05, None, (.75, 1.25))
siembra('s_margarita', 5.5, -16, 16, -9, 8.4, 1.15, lambda a, b: ruido(a, b, .9, 4) > .75, (.8, 1.2))
siembra('s_amapola', 4.0, -16, 16, -12, 8, 1.25, lambda a, b: ruido(a, b, .75, 2) > .95, (.85, 1.3))
siembra('s_campanilla', 5.0, -16, 16, -11, 8, 1.2, lambda a, b: ruido(a, b, .85, 6.2) > .95, (.85, 1.3))
# tramo de la izquierda: rellena lo que la cámara no alcanzaba antes
rng = np.random.default_rng(23); xa_ya = {'mata_a': 17, 'mata_b': 17, 'mata_lejos': 30, 'margarita': 16, 'amapola': 16, 'campanilla': 16}
siembra('s_mata_a_izq', 80, -31, -2, -6.5, 12, 1.02, None, (.62, 1.02), True)
siembra('s_mata_b_izq', 20, -31, -2, -7.5, 12, 1.35, lambda a, b: ruido(a, b, .8, 1) > .15, (.7, 1.15), True)
siembra('s_mata_lejos_izq', 17, -46, -17, -34, -6.0, 1.05, None, (.75, 1.25), True)
siembra('s_margarita_izq', 5.5, -30, -2, -7, 11, 1.15, lambda a, b: ruido(a, b, .9, 4) > .75, (.8, 1.2), True)
siembra('s_amapola_izq', 4.0, -30, -2, -8, 11, 1.25, lambda a, b: ruido(a, b, .75, 2) > .95, (.85, 1.3), True)
siembra('s_campanilla_izq', 5.0, -30, -2, -8, 11, 1.2, lambda a, b: ruido(a, b, .85, 6.2) > .95, (.85, 1.3), True)
# tramo de la derecha
rng = np.random.default_rng(31)
siembra('s_mata_a_der', 80, 2, 58, -6.5, 12, 1.02, None, (.62, 1.02), 2)
siembra('s_mata_b_der', 20, 2, 58, -7.5, 12, 1.35, lambda a, b: ruido(a, b, .8, 1) > .15, (.7, 1.15), 2)
siembra('s_mata_lejos_der', 17, 17, 76, -34, -6.0, 1.05, None, (.75, 1.25), 2)
siembra('s_margarita_der', 5.5, 2, 58, -7, 11, 1.15, lambda a, b: ruido(a, b, .9, 4) > .75, (.8, 1.2), 2)
siembra('s_amapola_der', 4.0, 2, 58, -8, 11, 1.25, lambda a, b: ruido(a, b, .75, 2) > .95, (.85, 1.3), 2)
siembra('s_campanilla_der', 5.0, 2, 58, -8, 11, 1.2, lambda a, b: ruido(a, b, .85, 6.2) > .95, (.85, 1.3), 2)
# colina, desfiladero y valle
rng = np.random.default_rng(37)
siembra('s_mata_a_fin', 78, 45, 118, -6.5, 12, 1.02, None, (.62, 1.02), 3)
siembra('s_mata_b_fin', 20, 45, 118, -7.5, 12, 1.35, lambda a, b: ruido(a, b, .8, 1) > .15, (.7, 1.15), 3)
siembra('s_mata_lejos_fin', 17, 50, 136, -34, -6.0, 1.05, None, (.75, 1.25), 3)
siembra('s_margarita_fin', 5.5, 45, 118, -7, 11, 1.15, lambda a, b: ruido(a, b, .9, 4) > .75, (.8, 1.2), 3)
siembra('s_amapola_fin', 4.0, 45, 118, -8, 11, 1.25, lambda a, b: ruido(a, b, .75, 2) > .95, (.85, 1.3), 3)
siembra('s_campanilla_fin', 5.0, 45, 118, -8, 11, 1.2, lambda a, b: ruido(a, b, .85, 6.2) > .95, (.85, 1.3), 3)
# color del prado y vetas de la roca, horneados: en el móvil calcularlos en cada píxel sale caro
def _az(px, py):
    f = np.float32; a = (px.astype(f)*f(.1031)); b = (py.astype(f)*f(.1030)); a -= np.floor(a); b -= np.floor(b)
    d = a*(b+f(33.33))+b*(a+f(33.33)); a = a+d; b = b+d; r = (a+b)*a; return r-np.floor(r)
def _ruido(x, y, per=None):
    i, j = np.floor(x), np.floor(y); u, v = x-i, y-j; u, v = u*u*(3-2*u), v*v*(3-2*v); m = (lambda q: q % per) if per else (lambda q: q)
    a, b, c, d = _az(m(i), m(j)), _az(m(i+1), m(j)), _az(m(i), m(j+1)), _az(m(i+1), m(j+1)); return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v
def _nube(x, y): return _ruido(x, y)*.55+_ruido(x*2.1+7.3, y*2.1+7.3)*.3+_ruido(x*4.3+3.1, y*4.3+3.1)*.15
x, z = np.meshgrid(np.linspace(X0, X1, 2048), np.linspace(Z0, Z1, 601)); mz = lambda a, b, t: np.array(a)*(1-t[..., None])+np.array(b)*t[..., None]
c = mz((.040, .190, .042), (.135, .355, .050), ss(.25, .75, _nube(x*.16, z*.16))); t = (ss(.55, .95, _ruido(x*.55+11, z*.55+11))*.45)[..., None]; c = c*(1-t)+np.array((.24, .40, .060))*t
Image.fromarray((np.clip(c, 0, 1)**(1/2.2)*255+.5).astype('uint8')).save(PROY+'/texturas/prado.png')
x, z = np.meshgrid(np.arange(512)/16, np.arange(512)/16); n = _ruido(x, z, 32)*.55+_ruido(x*2, z*2, 64)*.3+_ruido(x*4, z*4, 128)*.15
Image.fromarray((n*255+.5).astype('uint8')).save(PROY+'/texturas/vetas.png')
