"""Decora solo un nivel de la plantilla: reparte árboles, matas, rocas, hierba y flores por reglas, y pinta máscara y prado. NIVEL=n13 python blender/siembra_nivel.py"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relieve import *
from relieve import SAL
import plantilla
rng = np.random.default_rng(N['semilla']); alt = lambda x, z: altura(np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(z, float)))
def pend(x, z): e = .5; return np.hypot(alt(np.add(x, e), z)-alt(np.subtract(x, e), z), alt(x, np.add(z, e))-alt(x, np.subtract(z, e)))/(2*e)
def cueva(x, z, m=0.): return np.any([(x > c['x0']-m) & (x < c['x1']+m) & (z > z_juego(x)-2.9) for c in N['cuevas']], 0) if N['cuevas'] else np.zeros(np.shape(x), bool)
def casa(x, z, m): return np.any([(np.abs(x-c[1]) < 4.5+m) & (np.abs(z-c[2]) < 4.4+m) for c in N['casas']]+[(np.abs(x-c[0]) < c[2]+m) & (np.abs(z-z_juego(x)-c[1]) < c[3]+m) for c in N.get('obras', [])], 0) if N['casas'] or N.get('obras') else np.zeros(np.shape(x), bool)
def molino(x, z): return np.any([(np.abs(x-q[0]) < q[2]+.6) for q in N['molinos']], 0) if N['molinos'] else np.zeros(np.shape(x), bool)
puentes = [(q[0], q[2]/2+1.5) for q in N['puentes']]; TODO = {t: [] for t in ('cerezo', 'roble', 'fresno', 'mata_roble', 'mata_flor', 'roca', 'seta', 'bandera', 'pinsapo')}
def reparte(t, n, za, zb, sep, esc, pmax=.55, ag=1.0, xa=X0+2, xb=X1-2, de=None):
    x = rng.uniform(xa, xb, n*14); z = rng.uniform(za, zb, n*14); ok = (pend(x, z) < pmax) & (dist_agua(x, z) > ag) & ~cueva(x, z, 1.0) & ~casa(x, z, sep*.45)
    if zb > -3.5: ok &= dist_camino(x, z) > 2.0
    if zb > -9 and za < 0: ok &= ~molino(x, z)
    pues = 0
    for a, b in zip(x[ok], z[ok]):
        if any(abs(a-q[0]) < q[1] and b > -5 for q in puentes) or any((a-s[0])**2+(b-s[1])**2 < (sep*(1 if u in ('cerezo', 'roble', 'fresno') or t in ('mata_roble', 'mata_flor', 'roca') else .5))**2 for u in TODO for s in TODO[u]): continue
        if de is not None and not de(a, b): continue
        TODO[t].append([float(a), float(b), float(rng.uniform(0, 6.28)), float(rng.uniform(*esc))]+([int(rng.integers(0, 10))] if t == 'roca' else [])); pues += 1
        if pues >= n: break
L = N['largo']/100
reparte('cerezo', int(7*L), -8.5, -5.2, 6.5, (1.05, 1.2)); reparte('roble', int(9*L), -16, -7.5, 5.5, (1.1, 1.3)); reparte('fresno', int(16*L), -31, -11, 5.0, (1.1, 1.4), .8); reparte('pinsapo', int(14*L), -36, -24, 4.0, (.6, .85), 1.2)
reparte('mata_roble', int(17*L), -6.2, -3.4, 2.2, (.8, 1.25), .8); reparte('mata_flor', int(13*L), -7.5, -3.2, 2.2, (.85, 1.2), .8); reparte('mata_roble', int(9*L), 5.6, 8.0, 3.0, (.7, .95), .8, xa=1, xb=N['largo']); reparte('mata_flor', int(8*L), 5.4, 8.0, 3.0, (.6, .85), .8, xa=1, xb=N['largo'])
reparte('roca', int(10*L), -5.0, -2.4, 3.0, (.5, 1.1), 1.0, .5); reparte('roca', int(9*L), 2.6, 5.5, 3.5, (.4, .8), .8, .4); reparte('roca', int(8*L), -30, -8, 5, (1.2, 2.4), 1.5)
reparte('seta', int(5*L), -3.6, -2.2, 3.0, (.8, 1.3), .5)
for a, b, s, t in N['tramos']:   # piedras caídas al pie de cada cortado
    if t == 'corte' and not any(abs(a-q['x']) < q['w']+1 for q in N['rios']):
        for k in range(3): x = a-np.sign(s)*rng.uniform(.5, 1.6); z = rng.choice([-1, 1])*rng.uniform(1.9, 3.4); TODO['roca'].append([float(x), float(z), float(rng.uniform(0, 6)), float(rng.uniform(.35, .8)), int(rng.integers(0, 10))])
for x in (N['control1'], N['control2']): TODO['bandera'].append([x, float(z_juego(x))-1.0, 0., 1.])
W = 3600; Hh = int(W*(Z1-Z0)/(X1-X0)); x, z = np.meshgrid(np.linspace(X0, X1, W), np.linspace(Z0, Z1, Hh)); con = np.ones(x.shape)
def sombra(cx, cz, r):
    i0, i1 = (np.clip([(cx-3*r-X0)/(X1-X0)*(W-1), (cx+3*r-X0)/(X1-X0)*(W-1)], 0, W)).astype(int); j0, j1 = (np.clip([(cz-3*r-Z0)/(Z1-Z0)*(Hh-1), (cz+3*r-Z0)/(Z1-Z0)*(Hh-1)], 0, Hh)).astype(int); s = np.s_[j0:j1+1, i0:i1+1]
    con[s] *= 1-.62*np.exp(-np.clip(np.hypot(x[s]-cx, z[s]-cz)/r-.45, 0, None)**2*3.2)
RA = {'cerezo': .75, 'roble': .85, 'fresno': .7, 'mata_roble': .75, 'mata_flor': .7, 'roca': .60, 'seta': .34, 'bandera': .62, 'pinsapo': .8}
for t, l in TODO.items():
    for s in l: sombra(s[0], s[1], RA[t]*s[3])
cam = mascara_camino(x, z)
for c in N['casas']:   # tierra pisada delante de cada casa y senda hasta el camino
    dx = np.clip(np.abs(x-c[1])-4.3, 0, None); dz = np.clip(np.abs(z-c[2])-4.2, 0, None); con *= 1-.55*np.exp(-(np.hypot(dx, dz)/.8)**2); no = .3*np.sin(x*1.7+z)+.2*np.sin(x*3.9-z*2.7)
    if c[2] > -14: cam = np.maximum(cam, ss(.95, .5, np.abs(x-c[1]-.5*np.sin(z*.6))+no*.5)*(z > c[2]+3.5)*(z < 0)); cam = np.maximum(cam, .85*ss(1.0, .3, np.hypot(np.clip(np.abs(x-c[1])-3.2, 0, None), np.clip(np.abs(z-c[2]-5)-.6, 0, None))+no))
Image.fromarray((np.dstack([cam, np.clip(dist_agua(x, z)/8+.5, 0, 1), con])*255).astype('uint8')).save(SAL+'mascara.png')
paso = .25; gx = np.arange(X0, X1+.01, paso); gz = np.arange(Z0, Z1+.01, paso); A, B = np.meshgrid(gx, gz); altura(A, B).astype('<f4').tofile(SAL+'alturas.bin')
cx = np.arange(X0+1, X1-1, .25); carril = np.c_[cx, z_juego(cx)]; px = np.arange(N['limites'][0]-1, N['limites'][1]+1.2, .1)
MOL = []   # molinos lejanos que giran, en los claros del fondo
if N['molinos']:
    for u in (.10, .30, .52, .74, .93):
        a = u*N['largo']; c = [(a+dx, z) for dx in np.arange(-9, 9.1, 1.5) for z in (-20., -22., -24.)]; c = [q for q in c if float(dist_agua(np.array([q[0]]), np.array([q[1]]))[0]) > 3 and not any((q[0]-s[0])**2+(q[1]-s[1])**2 < 9 for t in ('fresno', 'roble', 'pinsapo') for s in TODO[t])]
        if c: q = c[len(c)//2]; MOL.append([q[0], float(alt(*q)[0]), q[1], 9.5, 5.2])
json.dump({'molinos': MOL, 'x0': X0, 'z0': Z0, 'ancho': X1-X0, 'fondo': Z1-Z0, 'paso': paso, 'nx': len(gx), 'nz': len(gz), 'nivel': NIVEL, 'poza': POZA, 'fx': FX, 'carril': carril.round(3).tolist(), 'perfil': np.c_[plantilla.altura(N, px), z_juego(px)].round(4).tolist(),
  'sitios': {t: [[s[0], float(alt(s[0], s[1])[0]), *s[1:]] for s in l] for t, l in TODO.items()}}, open(SAL+'valle.json', 'w'))
def ruido(x, z, e, s): return np.sin(x*e+s)*np.cos(z*e*1.13+s*2)+.6*np.sin(x*e*2.3+z*e*1.7+s)+.4*np.cos(z*e*3.1-x*e*2.2+s)
def siembra(n, dens, za, zb, borde, pred=None, esc=(.75, 1.2)):
    c = int(dens*(X1-X0-6)*(zb-za)); px, pz = rng.uniform(X0+3, X1-3, c), rng.uniform(za, zb, c); d = dist_camino(px, pz); k = (d+rng.normal(0, .07, c) > borde) & (dist_agua(px, pz) > .45)
    if pred is not None: k &= pred(px, pz)
    k &= ~(cueva(px, pz) & (pz < 1.3) & (rng.uniform(0, 1, c) > .12)) & ~casa(px, pz, .1)
    px, pz, d = px[k], pz[k], d[k]; k = pend(px, pz) < .95; i = np.clip(((px-X0)/(X1-X0)*(W-1)).astype(int), 0, W-1); j = np.clip(((pz-Z0)/(Z1-Z0)*(Hh-1)).astype(int), 0, Hh-1); k &= (cam[j, i] < .5)
    for s in TODO['roca']: k &= (np.abs(px-s[0]) > .4*s[3]) | (np.abs(pz-s[1]) > .4*s[3])
    px, pz, d = px[k], pz[k], d[k]; s = rng.uniform(*esc, len(px))*(.50+.50*ss(borde, borde+.85, d))
    np.c_[px, altura(px, pz), pz, rng.uniform(0, 6.283, len(px)), s, rng.uniform(0, 1, len(px))].astype('<f4').tofile(SAL+'s_'+n+'.bin'); print(n, len(px))
siembra('mata_a', 60, -6.3, 8.4, 1.02, None, (.66, 1.06)); siembra('mata_b', 17, -7.0, 8.6, 1.35, lambda a, b: ruido(a, b, .8, 1) > .15, (.7, 1.15)); siembra('mata_lejos', 13, -31, -6.0, 1.05, None, (.8, 1.3))
siembra('margarita', 5.0, -8, 8.4, 1.15, lambda a, b: ruido(a, b, .9, 4) > .75, (.8, 1.2)); siembra('amapola', 4.0, -10, 8, 1.25, lambda a, b: ruido(a, b, .75, 2) > .95, (.85, 1.3)); siembra('campanilla', 5.0, -10, 8, 1.2, lambda a, b: ruido(a, b, .85, 6.2) > .95, (.85, 1.3))
def _az(px, py):
    f = np.float32; a = (px.astype(f)*f(.1031)); b = (py.astype(f)*f(.1030)); a -= np.floor(a); b -= np.floor(b); d = a*(b+f(33.33))+b*(a+f(33.33)); a = a+d; b = b+d; r = (a+b)*a; return r-np.floor(r)
def _ruido(x, y): i, j = np.floor(x), np.floor(y); u, v = x-i, y-j; u, v = u*u*(3-2*u), v*v*(3-2*v); a, b, c, d = _az(i, j), _az(i+1, j), _az(i, j+1), _az(i+1, j+1); return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v
def _nube(x, y): return _ruido(x, y)*.55+_ruido(x*2.1+7.3, y*2.1+7.3)*.3+_ruido(x*4.3+3.1, y*4.3+3.1)*.15
x, z = np.meshgrid(np.linspace(X0, X1, 2048), np.linspace(Z0, Z1, 512)); mz = lambda a, b, t: np.array(a)*(1-t[..., None])+np.array(b)*t[..., None]
c = mz((.040, .190, .042), (.135, .355, .050), ss(.25, .75, _nube(x*.16+100, z*.16+100))); t = (ss(.55, .95, _ruido(x*.55+111, z*.55+111))*.45)[..., None]; c = c*(1-t)+np.array((.24, .40, .060))*t
Image.fromarray((np.clip(c, 0, 1)**(1/2.2)*255+.5).astype('uint8')).save(SAL+'prado.png'); print({t: len(l) for t, l in TODO.items()})
