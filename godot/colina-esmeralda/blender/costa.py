"""Esculpe la costa de un nivel como un solo volumen de roca (distancia con signo → marching cubes): cornisas, pilares, arcos y cuevas salen de la misma piedra
que el camino. NIVEL=n21 python blender/costa.py → niveles/n21/{costa.glb, valle.json, alturas.bin, orilla.png, mascara.png, prado.png, s_*.bin}
El mar está en y = 0. Coordenadas de Godot. La física sale de nivel.json; aquí el suelo del camino se ajusta exactamente a ella."""
import json, os, sys
import numpy as np
from scipy.ndimage import zoom, map_coordinates, distance_transform_edt
from skimage.measure import marching_cubes
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plantilla
from plantilla import ss
NV = os.environ['NIVEL']; N = plantilla.lee(NV); D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'niveles', NV)+'/'
rng = np.random.default_rng(N['semilla']); LARGO = N['largo']; E = .25
X0, X1, Y0, Y1, Z0, Z1 = -24., float(np.ceil(LARGO+12)), -4.5, max(23., float(plantilla.cotas(N, np.arange(0, LARGO, .5)).max())+10.5), -22., 8.
def z_juego(x): x = np.asarray(x, float); return .9*np.sin(x*.065)+.35*np.sin(x*.17+1)
gx, gy, gz = np.arange(X0, X1+.01, E, 'f4'), np.arange(Y0, Y1+.01, E, 'f4'), np.arange(Z0, Z1+.01, E, 'f4'); FORMA = (len(gx), len(gy), len(gz)); print('volumen', FORMA)
def ruido(m, sem, my=None):   # azar suave con manchas de m metros
    r = np.random.default_rng(sem); my = my or m; t = [int(np.ceil(a*E/b))+3 for a, b in zip(FORMA, (m, my, m))]; c = r.uniform(-1, 1, t).astype('f4')
    ej = [np.arange(a)*E/b+1 for a, b in zip(FORMA, (m, my, m))]
    for k in range(3): c = np.apply_along_axis(lambda v, e=ej[k]: _cub(v, e), k, c)
    return c.astype('f4')
def _cub(v, e): i = np.clip(np.floor(e).astype(int), 0, len(v)-2); f = e-i; f = f*f*(3-2*f); return v[i]*(1-f)+v[i+1]*f
def smin(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a, b, k): return -smin(-a, -b, k)
X, Y, Z = np.meshgrid(gx, gy, gz, indexing='ij', sparse=True); ZC = z_juego(gx).astype('f4')[:, None, None]; S = Z-ZC
grande = ruido(7., 1, 5.); medio = ruido(2.6, 2, 1.7); fino = ruido(1.0, 3, .7); lar = ruido(13., 4)
cap = Y+.7*lar+.25*medio; f1 = np.mod(cap/1.15, 1.); est = np.where(f1 < .82, f1/.82, (1-f1)/.18)   # estratos: cada capa sale un poco y se corta
grieta = np.clip(1-np.abs(ruido(3.4, 5, 14.))*7, 0, 1)
TALLA = .62*grande+.26*medio+.09*fino+.26*(est-.5)-.45*grieta
def cot(x): return plantilla.cotas(N, np.asarray(x, float))
def en(x, t): t = np.array(t, float); return np.interp(x, t[:, 0], t[:, 1])
# relieve: lo dice la ficha en "costa"; lo que falte se inventa a partir del recorrido y la semilla
def inventa():
    """pared: [x, lo que sube por detrás del camino; -9 = abierto al mar] · fondo: [x, hasta dónde llega la tierra] · playa: [x0, x1] o nada · islotes: [x, z, radio, alto] · rocas: [x, s, radio] · plantas: [cuál, cuántas, x0, x1, s0, s1, separación, tamaño menor, mayor, altura mínima]"""
    r = np.random.default_rng(N['semilla']+7); ag = [(a, b) for a, b, _ in N['aguas']]; cu = [(c['x0'], c['x1']) for c in N['cuevas']]; en_ = lambda x, l, m=0.: any(a-m < x < b+m for a, b in l)
    pared, fondo, x, abre = [], [], X0, True
    while x < X1:   # se alternan miradores abiertos al mar y paredes altas
        w = float(r.uniform(9, 17)); h = 9. if en_(x+w/2, cu, 5) else -9. if en_(x+w/2, ag) or abre else float(r.uniform(4, 9)); pared += [[x+1.5, h], [x+w-1.5, h]]; fondo += [[x+w/2, 6.4 if en_(x+w/2, cu, 5) else float(r.uniform(5, 14))]]; abre = h > -9; x += w
    for a, b in cu: pared = [q for q in pared if not a-3 < q[0] < b+3]+[[a-2, 8.], [a+1, 10.], [b-1, 10.], [b+2, 4.]]
    bajo = [x for x in np.arange(0, LARGO, .5) if cot(np.array([x]))[0] < 1.7 and not en_(x, ag, .5)]; playa = [bajo[0], bajo[-1]] if len(bajo) > 8 and bajo[-1]-bajo[0] < len(bajo)*.5+1 else None
    k = max(2, int(LARGO/22)); xs = lambda n: np.linspace(6, LARGO-6, n)+r.uniform(-4, 4, n)
    return dict(pared=sorted(pared), fondo=fondo, playa=playa, islotes=[[float(x), float(r.uniform(-19, -13)), float(r.uniform(1.2, 2.4)), float(r.uniform(3.5, 9))] for x in xs(k)], rocas=[[float(x), float(r.uniform(5, 6.5)), float(r.uniform(.5, 1.1))] for x in xs(k+3)],
        plantas=[['pinsapo', int(LARGO/9), -20, LARGO, -15, -4, 3.0, .32, .62, 4.], ['mata_roble', int(LARGO/8), -8, LARGO, -9, -2.6, 2.2, .45, .85, 3.], ['mata_flor', int(LARGO/13), -4, LARGO, -7, -2.6, 2.4, .4, .7, 3.]])
R = {**inventa(), **(N.get('costa') or {})}; PARED, FONDO, playa = R['pared'], R['fondo'], R['playa'] or [-900., -899.]
pw = en(gx, PARED).astype('f4')[:, None, None]; fo = en(gx, FONDO).astype('f4')[:, None, None]
def macizo(h, zf=1.75, zb=None, pared=None):
    """Tierra firme con la cima en h(x): por delante cae al mar, por detrás sube la pared."""
    h = h.astype('f4')[:, None, None]; hon = np.clip(h-Y, 0, 30); bajo = ss(.05, .9, h-Y); pra = .5*ss(2.4, 7, -S)+.5*lar*ss(2.6, 6, -S)
    fr = S-(zf+.25*np.sin(X*.6)+.15*np.sin(X*1.7+2)+.13*hon)-TALLA*bajo
    a = np.maximum(Y-h-pra, fr); at = -S-(fo if zb is None else zb)-.16*hon-1.5*TALLA*bajo; a = smax(a, at, .3)
    if pared is None: return a
    sb = Y-h; b = np.maximum(sb-pared-1.6*lar-.5*medio, S+2.35+.13*np.clip(sb, 0, 9)-.9*TALLA*ss(.1, 1.0, sb)); b = smax(b, at, .4); return smin(a, b, .45)
def tramo(xa, xb, d, k=.28, tal=1.):   # corta por los lados con la misma talla
    hs = cot(np.clip(gx, xa+.01, xb-.01)).astype('f4')[:, None, None]; bajo = ss(.1, 1.1, hs-Y)*tal; c = np.maximum(xa-X, X-xb)-TALLA*.7*bajo-.05*np.clip(hs-Y, 0, 20); return smax(d, c, k)
tierras = []; a = -40.
for x0_, x1_, niv in sorted(N['aguas']): tierras.append((a, x0_)); a = x1_
tierras.append((a, LARGO+4)); d = np.full(FORMA, 50., 'f4')
for a, b in tierras:
    cor = [q[0] for q in N['tramos'] if q[3] == 'corte' and a < q[0] < b and abs(q[2]) > .3]; bs = [a, *cor, b]
    for i in range(len(bs)-1):
        u, v = bs[i], bs[i+1]; h = cot(np.clip(gx, u+.01, v-.01)); w = v+1.2 if v in cor else v; m = macizo(h, pared=pw, zf=1.75 if u < 149 else 2.6); m = tramo(u, w, m); d = np.minimum(d, m)
for x, w, h in N['pilares']:   # pilares de mar: anchos al pie, con cintura
    hon = np.clip(h-Y, 0, 30); r = 1+.10*hon-.35*np.exp(-((hon-3.2)/1.3)**2); c = (np.sqrt(((X-x)/(w*1.02))**2+((S+.25)/1.75)**2)-1)*w; c = c-(r-1)*w*.9-.75*TALLA*ss(.15, 1.2, hon); d = np.minimum(d, smax(c, Y-h, .22))
for t, x0_, x1_, hs in N['arcos']:
    if t != 'roca': continue
    u = (X-x0_)/(x1_-x0_); h = np.interp(gx, np.linspace(x0_, x1_, len(hs)), hs).astype('f4')[:, None, None]; g = 1.15+4.8*np.clip(2*u-1, 0, 1.4)**3.2-.45*np.clip(1-2*u, 0, 1)   # media bóveda: vuela sobre el agua y se apoya en la orilla de llegada
    c = np.maximum(np.maximum(Y-h, h-g-Y-.35*TALLA), np.abs(S+.15)-1.7-.10*(h-Y)-.5*TALLA*ss(.1, .9, h-Y)); c = np.maximum(c, np.maximum(x0_-X-.3*TALLA, X-x1_-1.5)); d = smin(d, c, .5)
for c in N['cuevas']:   # techo volado; por delante queda abierta
    y0, y1, a, b = c['abajo'], c['arriba'], c['x0'], c['x1']; ar = np.maximum(y0+.30*np.abs(fino)+.6*np.clip(medio+.2, 0, 1)-Y, Y-y1-.9*lar-3.*ss(-1.5, -4, S)); q = np.maximum(ar, S-1.55-.5*TALLA); q = np.maximum(q, -S-6.)
    q = smax(q, np.maximum(a-X, X-b)-.8*TALLA, .3); d = smin(d, q, .5)
    for vx, vr in ((a+4.6, 1.15), (a+11.2, 1.5)):   # ventanas al mar
        vy = float(cot(np.array([vx]))[0])+1.9; t = np.sqrt((X-vx)**2+((Y-vy)*.82)**2)-vr-.25*medio-.10*np.clip(-S-3, 0, 6); d = smax(d, -np.maximum(t, S+1.9), .25)
for x, y, w in N['cornisas']:   # repisas de la propia pared
    hon = np.clip(y-Y, 0, 9); c = np.maximum(np.maximum(Y-y, np.abs(X-x)-w+.45*hon-.12*fino), S-.75+.95*hon-.3*TALLA*ss(.1, .5, hon)); c = np.maximum(c, y-2.2-Y); c = np.maximum(c, -S-5); d = smin(d, c, .3)
# islotes y agujas del fondo, y rocas que asoman junto a la costa
for x, z, r, h in R['islotes']:
    hon = np.clip(h-Y, 0, 30); d = np.minimum(d, smax((np.sqrt((X-x)**2+(Z-z)**2)-r-.15*hon-1.1*TALLA), Y-h-.7*medio, .5))
for x, s, r in R['rocas']:
    d = np.minimum(d, np.sqrt((X-x)**2+((Y+.6)*.8)**2+(S-s)**2)-r*1.5-.5*TALLA)
# fondo del mar: playa que baja hacia la cámara
pl = (ss(playa[0]-3, playa[0]+2, gx)*ss(playa[1]+6, playa[1]-1, gx)).astype('f4')[:, None, None]; fon = -3.4+.5*lar+pl*(3.4+.9-.22*np.clip(S-1.2, 0, 20)-.25*np.clip(-S-8, 0, 9)); d = smin(d, Y-fon, .5)
# el paso siempre libre: nada tapa a Miko
H = plantilla.altura(N, gx); mar = np.zeros(len(gx), bool)
for a, b, _ in N['aguas']: mar |= (gx > a) & (gx < b)
libre = np.full(FORMA, 50., 'f4'); hh = np.where(mar, -3., cot(gx)).astype('f4')[:, None, None]; d = np.maximum(d, -np.maximum(np.maximum(np.abs(S-.1)-1.15, hh+.0-Y), Y-hh-3.0)*np.where(mar, 0, 1)[:, None, None]-np.where(mar, 50, 0)[:, None, None])
d[0] = d[-1] = 5; d[:, -1] = 5; d[:, :, 0] = 5; d[:, 0] = np.minimum(d[:, 0], 5)
V, F, NN, _ = marching_cubes(d, 0., spacing=(E, E, E), gradient_direction='descent'); V = V+[X0, Y0, Z0]; print('triángulos', len(F))
os.environ.pop('NIVEL'); sys.argv = ['modelos', 'nada']; import bpy   # solo las ayudas de modelos.py
from modelos import limpia, malla, modif, activa
limpia(); o = malla('costa', V, F, m='risco'); modif(o, 'DECIMATE', ratio=float(os.environ.get('RED', .42))); me = o.data; nv = len(me.vertices); v = np.zeros(nv*3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); v = np.c_[v[:, 0], v[:, 2], -v[:, 1]]
def lee(p): return map_coordinates(d, [(p[:, 0]-X0)/E, (p[:, 1]-Y0)/E, (p[:, 2]-Z0)/E], order=1, mode='nearest')
def normal(p): e = .3; g = np.stack([lee(p+np.eye(3)[k]*e)-lee(p-np.eye(3)[k]*e) for k in range(3)], 1); return g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)
nor = normal(v); s = v[:, 2]-z_juego(v[:, 0]); firmes = [cot(v[:, 0])]   # el suelo visible, clavado al de la física
fuera = np.zeros(nv, bool)
for a, b, _ in N['aguas']: fuera |= (v[:, 0] > a) & (v[:, 0] < b)
hs = np.where(fuera, -99, firmes[0])
for x, w, h in N['pilares']: hs = np.where(np.abs(v[:, 0]-x) < w, h, hs)
for t, x0_, x1_, al in N['arcos']:
    if t == 'roca': hs = np.where((v[:, 0] > x0_) & (v[:, 0] < x1_), np.interp(v[:, 0], np.linspace(x0_, x1_, len(al)), al), hs)
k = (np.abs(s) < 1.45) & (np.abs(v[:, 1]-hs) < .3) & (nor[:, 1] > .72); v[k, 1] = hs[k]
for x, y, w in N['cornisas']: q = (np.abs(v[:, 0]-x) < w+.1) & (np.abs(v[:, 1]-y) < .3) & (nor[:, 1] > .72); v[q, 1] = y
nor = normal(v); ao = np.ones(nv)
for r_, p_ in ((.45, .8), (1.1, .9), (2.4, .7)): ao -= p_*np.clip(r_-lee(v+nor*r_), 0, r_)/r_*.42
sobre = ss(.9, .2, np.abs(v[:, 1]-hs)); senda = ss(1.25, .75, np.abs(s)+.12*np.sin(v[:, 0]*2.1)+.08*np.sin(v[:, 0]*4.7))*sobre*(~np.isin(hs, [-99.]))
xp = v[:, 0]; arena = ss(playa[0]-1.5, playa[0]+1, xp)*ss(playa[1]+7, playa[1]+1, xp)*ss(2.3, 1.5, v[:, 1]); arena = np.maximum(arena, ss(-1.2, -2.6, v[:, 1]))
C = np.c_[np.clip(ao, .12, 1), senda, arena, np.ones(nv)]; f = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', f); f = f.reshape(-1, 3)
f = f[(v[f][:, :, 1].max(1) > Y0+.6)]; us = np.unique(f); re = np.zeros(nv, int); re[us] = np.arange(len(us)); v, nor, C, f = v[us], nor[us], C[us], re[f]; limpia(); o = malla('costa', v, f, col=C, nor=nor, m='risco')
activa(o); bpy.ops.export_scene.gltf(filepath=D+'costa.glb', use_selection=True, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_normals=True, export_animations=False); print('costa', len(f), 'triángulos')
# mapa de la orilla: distancia al agua libre y hondura
i0 = int(round(-Y0/E)); seco = d[:, i0] < 0; dist = distance_transform_edt(~seco)*E-distance_transform_edt(seco)*E; hon = np.clip(-(Y0+(d[:, :i0+1] < 0).cumsum(1).argmax(1)*E), 0, 4.5)
Image.fromarray((np.dstack([np.clip(dist/16+.5, 0, 1).T, np.clip(hon/4.5, 0, 1).T, np.zeros_like(dist).T])*255).astype('uint8')).save(D+'orilla.png')
# alturas: en el camino, el suelo que se pisa; fuera, lo más alto de cada columna
top = np.where((d < 0).any(1), Y1-(d[:, ::-1] < 0).argmax(1)*E, Y0); A = top.T.copy(); sg = gz[:, None]-z_juego(gx)[None]; A = np.where(np.abs(sg) < 1.6, np.where(mar, -3., cot(gx))[None], A); A.astype('<f4').tofile(D+'alturas.bin')
px = np.arange(N['limites'][0]-1, N['limites'][1]+1.2, .1); cx = np.arange(X0+1, X1-1, .25)
def suelo(x, z): return float(top[int(round((x-X0)/E)), int(round((z-Z0)/E))])
B = [[x, float(cot(np.array([x]))[0]), float(z_juego(x))-1.0, 0., 1.] for x in (N['control1'], N['control2'])]
T = {t: [] for t in ('cerezo', 'roble', 'fresno', 'mata_roble', 'mata_flor', 'roca', 'seta', 'pinsapo')}
def pon(t, n, xa, xb, sa, sb, sep, esc, ymin=3.):
    p = 0
    for _ in range(n*60):
        x = rng.uniform(xa, xb); z = float(z_juego(x))+rng.uniform(sa, sb); y = suelo(x, z)
        if N['faro'] and t in ('pinsapo', 'mata_roble', 'roca') and abs(x-N['faro'][0]) < (5. if t == 'pinsapo' else 3.): continue   # nada tapa ni atraviesa el faro
        if y < ymin or abs(suelo(x+.5, z)-y) > .7 or abs(suelo(x-.5, z)-y) > .7 or abs(suelo(x, z-.5)-y) > .7 or any((x-q[0])**2+(z-q[2])**2 < sep*sep for u in T.values() for q in u): continue
        T[t].append([x, y-.05, z, float(rng.uniform(0, 6.28)), float(rng.uniform(*esc))]+([int(rng.integers(0, 10))] if t == 'roca' else [])); p += 1
        if p >= n: break
for t, n, xa, xb, sa, sb, sep, e0, e1, ym in R['plantas']: pon(t, n, xa, xb, sa, sb, sep, (e0, e1), ym)
pon('roca', int(LARGO/11), -4, LARGO-4, -7, -2.2, 2.5, (.35, .8))
json.dump({'x0': X0, 'z0': Z0, 'ancho': X1-X0, 'fondo': Z1-Z0, 'paso': E, 'nx': len(gx), 'nz': len(gz), 'nivel': 0, 'fx': 7.5, 'carril': np.c_[cx, z_juego(cx)].round(3).tolist(), 'perfil': np.c_[plantilla.altura(N, px), z_juego(px)].round(4).tolist(), 'sitios': dict(T, bandera=B), 'molinos': []}, open(D+'valle.json', 'w'))
json.dump([], open(D+'cornisa.json', 'w'))
json.dump({'rulos': [], 'muros': [], 'hierba': []}, open(D+'pistas.json', 'w'))
# hierba y flores sobre lo que de verdad es prado, y su color
W, HH = 1536, 256; xx, zz = np.meshgrid(np.linspace(X0, X1, W), np.linspace(Z0, Z1, HH)); q = .5+.5*np.sin(xx*.31+2*np.sin(zz*.23))*np.cos(zz*.41+xx*.07); r = .5+.5*np.sin(xx*1.1+zz*.8)*np.sin(zz*1.4-xx*.6)
c = np.array((.085, .215, .050))*(1-q[..., None])+np.array((.225, .345, .070))*q[..., None]; c = c*(1-.30*r[..., None])+np.array((.40, .39, .13))*.30*r[..., None]; Image.fromarray((np.clip(c, 0, 1)**(1/2.2)*255+.5).astype('uint8')).save(D+'prado.png'); Image.fromarray(np.dstack([np.zeros((64, 256)), np.full((64, 256), 255), np.full((64, 256), 255)]).astype('uint8')).save(D+'mascara.png')
ar = np.linalg.norm(np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]), axis=1)/2; cen = v[f].mean(1); nf = nor[f].mean(1); cf = C[f].mean(1); sen = cf[:, 1]; bien = (nf[:, 1] > .84) & (cen[:, 1] > 2.2) & (cf[:, 2] < .3)
def siembra(n, dens, pred, esc):
    p = ar*bien*pred(cen, sen); m = int((p*dens).sum()); i = rng.choice(len(f), m, p=p/p.sum()); a, b = rng.uniform(0, 1, (2, m)); k = a+b > 1; a[k], b[k] = 1-a[k], 1-b[k]; t = v[f[i]]; q = t[:, 0]+(t[:, 1]-t[:, 0])*a[:, None]+(t[:, 2]-t[:, 0])*b[:, None]
    np.c_[q, rng.uniform(0, 6.28, m), rng.uniform(*esc, m), rng.uniform(0, 1, m)].astype('<f4').tofile(D+'s_'+n+'.bin'); print(n, m)
za = lambda c: c[:, 2]-z_juego(c[:, 0]); mancha = lambda c, e, s_, u: (np.sin(c[:, 0]*e+s_)+np.sin(c[:, 2]*e*1.3+s_*2)+np.sin((c[:, 0]+c[:, 2])*e*.7) > u)
siembra('mata_a', 58, lambda c, s: (s < .35)*(np.abs(za(c)) < 5.5), (.5, .9)); siembra('mata_b', 12, lambda c, s: (s < .15)*(np.abs(za(c)) < 7)*mancha(c, .8, 1, .4), (.6, 1.0)); siembra('mata_lejos', 11, lambda c, s: (za(c) < -5.)*1., (.7, 1.2))
siembra('margarita', 4., lambda c, s: (s < .15)*(np.abs(za(c)) < 8)*mancha(c, .9, 4, .5), (.7, 1.1)); siembra('amapola', .8, lambda c, s: (s < .15)*(np.abs(za(c)) < 8)*mancha(c, .7, 2, .9), (.7, 1.)); siembra('campanilla', 6., lambda c, s: (s < .2)*(np.abs(za(c)) < 8)*mancha(c, .85, 6, .3), (.7, 1.1)); print({t: len(q) for t, q in T.items()})
