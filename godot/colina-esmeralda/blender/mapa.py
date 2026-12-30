"""De un mapa de Mundos 2.0 (lo que deja mapas/saca.cjs) a los datos de un nivel. Solo numpy, scipy y PIL: python3 blender/mapa.py ID CARPETA"""
import base64, json, math, os, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates
ID, DE = sys.argv[1:3]; RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = RAIZ+'/niveles/%s/' % ID; os.makedirs(D, exist_ok=True)
o = json.load(open(DE+'/mapa.json')); I = o['info']; nx, nz, E, X0, Z0, L = I['nx'], I['nz'], I['paso'], I['x0'], I['z0'], I['largo']; saca = lambda k, t: np.frombuffer(base64.b64decode(o[k]), t).reshape(nz, nx).copy()
A, W, M = saca('alt', '<f4'), saca('agua', '<f4'), saca('mat', 'u1'); J = np.array(I['junto']); rng = np.random.default_rng(7); ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
gx = X0+E*np.arange(nx); gz = Z0+E*np.arange(nz); zc = lambda x: np.interp(x, J[:, 0], gaussian_filter1d(J[:, 1], 3, mode='nearest'))
# el nivel del mar pasa a ser 0; sin agua a la vista, el camino queda en alto
vis = (W > A) & (W > -900); mar = None
if I.get('mar') is not None and (vis & (np.abs(W-I['mar']) < .02)).sum() > 400: mar = float(I['mar'])
dy = -mar if mar is not None else 14-float(J[:, 2].min()); A += dy; W = np.where(W > -900, W+dy, -999.); hc = J[:, 2]+dy; wc = np.where(J[:, 3] > -900, J[:, 3]+dy, -999.)
# suelo del camino: suave y sin cuestas que no se puedan subir
hc = gaussian_filter1d(hc, 2.5, mode='nearest'); P = .62*.25; brusco = float(np.abs(np.diff(hc)).max()/.25)
for _ in range(400):
    d = np.diff(hc); e = np.clip(np.abs(d)-P, 0, None)*np.sign(d)*.5
    if np.abs(e).max() < 1e-4: break
    hc[:-1] += e; hc[1:] -= e
H = lambda x: np.interp(x, J[:, 0], hc)
sg = gz[:, None]-zc(gx)[None]; Hx = H(gx)[None]; f = ss(3.6, 1.5, np.abs(sg)); A = A*(1-f)+Hx*f
tope = Hx+.04-.055*np.clip(sg-2.2, 0, None)**1.75; A = np.where(sg > 2.2, np.minimum(A, tope), A)   # por delante el suelo baja, para que no tape
seco = W < A
def pinta(gris, x): return np.clip(gris, 0, 1)
senda = ss(max(.95, min(I['ancho'] or 2, 3)/2)+.25, .75, np.abs(sg)); senda = np.maximum(senda, gaussian_filter(np.isin(M, (3, 8, 9, 13, 7)).astype(float), 1.2)*.9); arena = gaussian_filter((M == 5).astype(float), 1.2)*(1-ss(1.6, .8, np.abs(sg)))
# malla del relieve: fina cerca, basta lejos
def filas(a, b, p): return np.arange(a, b-1e-6, p)
zs = np.concatenate([filas(Z0, -60, 3), filas(-60, -22, 1.5), filas(-22, Z0+E*(nz-1)+.01, .5)]); fil = np.clip(((zs-Z0)/E).round().astype(int), 0, nz-1); fil = np.unique(fil); zs = gz[fil]
suave = gaussian_filter(A, .8); suave = suave*(1-f)+A*f; Y = suave[fil]; w, h = nx, len(fil)
gy = np.gradient(suave, E); N3 = np.dstack([-gy[1], np.ones_like(A), -gy[0]]); N3 /= np.linalg.norm(N3, axis=2, keepdims=True)
V = np.dstack([np.broadcast_to(gx, (h, w)), Y, np.broadcast_to(zs[:, None], (h, w))]).reshape(-1, 3); oc = np.clip(1-(gaussian_filter(A, 5)-A)*.35, .45, 1)
C = np.dstack([oc[fil], senda[fil], arena[fil], np.ones((h, w))]).reshape(-1, 4); i = np.arange(w*h).reshape(h, w); a, b, c, d = i[:-1, :-1], i[1:, :-1], i[:-1, 1:], i[1:, 1:]; F = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([c, b, d], -1).reshape(-1, 3)])
def glb(ruta, mallas):   # mallas: nombre, material, vértices, normales, color, caras
    J_, bl = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(mallas)))}], 'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': []}, b''
    def mete(x, t, obj, lim=False):
        nonlocal bl
        x = x.astype(t); J_['bufferViews'].append({'buffer': 0, 'byteOffset': len(bl), 'byteLength': x.nbytes, 'target': obj}); bl += x.tobytes(); q = x.reshape(-1) if obj == 34963 else x
        J_['accessors'].append(dict({'bufferView': len(J_['bufferViews'])-1, 'componentType': 5125 if obj == 34963 else 5126, 'count': len(q), 'type': 'SCALAR' if obj == 34963 else 'VEC%d' % x.shape[1]}, **({'min': x.min(0).tolist(), 'max': x.max(0).tolist()} if lim else {}))); return len(J_['accessors'])-1
    for k, (n, m, v, no, co, fa) in enumerate(mallas):
        J_['materials'].append({'name': m}); J_['nodes'].append({'name': n, 'mesh': k}); J_['meshes'].append({'name': n, 'primitives': [{'attributes': {'POSITION': mete(v, '<f4', 34962, True), 'NORMAL': mete(no, '<f4', 34962), 'COLOR_0': mete(co, '<f4', 34962)}, 'indices': mete(fa, '<u4', 34963), 'material': k}]})
    J_['buffers'].append({'byteLength': len(bl)}); j = json.dumps(J_).encode(); j += b' '*(-len(j) % 4); open(ruta, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(j)+len(bl))+struct.pack('<II', len(j), 0x4E4F534A)+j+struct.pack('<II', len(bl), 0x4E4942)+bl)
ma = [('costa', 'risco', V, N3[fil].reshape(-1, 3), C, F)]
otra = (W > A-.25) & (np.abs(W) > .05) & (W > -900)   # ríos y lagos que no están al nivel del mar
if otra.any():
    ag = np.where(W > -900, W, np.nan); ag = np.where(np.isfinite(ag), ag, 0); b_, a_, c_, d_ = [otra[:-1, :-1], otra[1:, :-1], otra[:-1, 1:], otra[1:, 1:]]; ok = (b_ & a_ & c_ & d_); jj, ii = np.nonzero(ok); q = np.arange(nx*nz).reshape(nz, nx); fa = np.concatenate([np.stack([q[jj, ii], q[jj+1, ii], q[jj, ii+1]], -1), np.stack([q[jj, ii+1], q[jj+1, ii], q[jj+1, ii+1]], -1)])
    if len(fa): us, inv = np.unique(fa, return_inverse=True); vv = np.stack([np.tile(gx, nz), ag.reshape(-1), np.repeat(gz, nx)], -1)[us]; ma.append(('agua', 'agua_mapa', vv, np.tile([0., 1, 0], (len(us), 1)), np.ones((len(us), 4)), inv.reshape(-1, 3)))
glb(D+'costa.glb', ma)
A2 = np.where(np.abs(sg) < 1.4, Hx, suave); A2.astype('<f4').tofile(D+'alturas.bin')
di = distance_transform_edt(A <= 0)*E-distance_transform_edt(A > 0)*E; Image.fromarray((np.dstack([np.clip(di/16+.5, 0, 1), np.clip(-A/4.5, 0, 1), np.zeros_like(di)])*255).astype('uint8')).save(D+'orilla.png')
# color del suelo según lo pintado en el mapa
col = {2: (.42, .38, .13), 4: (.26, .25, .23), 6: (.86, .90, .96), 10: (.12, .22, .07), 11: (.13, .12, .13), 12: (.62, .80, .90), 14: (.30, .29, .28)}; xx, zz = np.meshgrid(gx, gz); q = .5+.5*np.sin(xx*.31+2*np.sin(zz*.23))*np.cos(zz*.41+xx*.07); r = .5+.5*np.sin(xx*1.1+zz*.8)*np.sin(zz*1.4-xx*.6)
c = np.array((.085, .215, .050))*(1-q[..., None])+np.array((.225, .345, .070))*q[..., None]; c = c*(1-.30*r[..., None])+np.array((.40, .39, .13))*.30*r[..., None]
for k, v in col.items(): u = gaussian_filter((M == k).astype(float), 1.5)[..., None]; c = c*(1-u)+np.array(v)*u
Image.fromarray((np.clip(c, 0, 1)**(1/2.2)*255+.5).astype('uint8')).save(D+'prado.png'); Image.fromarray(np.dstack([np.zeros((64, 256)), np.full((64, 256), 255), np.full((64, 256), 255)]).astype('uint8')).save(D+'mascara.png')
# ---- lo que se juega
en = lambda x, z: float(map_coordinates(A2, [[(z-Z0)/E], [(x-X0)/E]], order=1, mode='nearest')[0]); S = I['sitios']; cerca = lambda *t: [s for s in S if s['tipo'] in t and 1 < s['x'] < L-1 and abs(s['z']-zc(s['x'])) < 4]
FIN = L-7; N = {k: [] for k in 'aguas arcos avisos barcos bichos bloques casas columpios con_eco cornisas cuevas faroles gemas huertos anillos corazones laderas lianas molinos muros obras pilares placas plataformas puentes puertas rios ruedas rulos tejados tirolinas tramos turbos vientos vistas'.split()}
N.update(nombre=I['nombre'], semilla=7, luz='costa', alto=float(max(hc[0], .1)), faro=None, jefe=None, mision=None, plano=None, robo=None, costa={'veleros': []}, inicio=3.0, largo=float(L), limites=[.8, float(L-2)])
m = cerca('meta'); N['meta'] = float(m[-1]['x']) if m and m[-1]['x'] > L*.5 else FIN; FIN = N['meta']
xs = J[:, 0]; moj = (wc > hc+.15); k = 0
while k < len(xs):   # agua honda en el camino: se nada, y hay barcas para quien prefiera saltar
    if moj[k]:
        a = k
        while k < len(xs)-1 and moj[k]: k += 1
        N['aguas'].append([float(xs[a])-.6, float(xs[k])+.6, float(wc[a:k+1].max())]); x = xs[a]+2.
        while (wc-hc)[a:k+1].max() > 1.1 and xs[k]-xs[a] > 5 and x < xs[k]-1.: N['plataformas'].append(['barca', float(x), float(wc[a:k+1].max())+.52, 1.0, 0, True]); x += 4.4
    k += 1
libre = lambda x, m=2.: all(not (a-m < x < b+m) for a, b, _ in N['aguas']); llano = lambda x: abs(H(x+1.5)-H(x-1.5)) < .9
c = sorted(s['x'] for s in cerca('checkpoint')); ctl = (c+[L*.34, L*.67])[:2] if len(c) < 2 else [c[len(c)//3], c[2*len(c)//3]]; ctl = sorted(ctl)
for i_ in (0, 1):
    while not libre(ctl[i_]): ctl[i_] += 1
N['control1'], N['control2'] = map(float, ctl)
an = [[s['x'], float(H(s['x']))+.5] for s in cerca('moneda')]; ge = [[s['x'], float(H(s['x']))+min(max(s['y']+dy-float(H(s['x'])), .6), 2.2)] for s in cerca('gema')]
for s in cerca('plataforma'):
    y = s['y']+dy+(s.get('grosor') or 0)
    if abs(s['z']-zc(s['x'])) < 2: N['plataformas'].append(['firme', s['x'], y, (s.get('ancho') or 2)/2, 0, True])
an0, ge0 = bool(an), bool(ge); x = 9.; t = 0   # lo que el mapa no diga se reparte solo, por turnos
while x < FIN-7:
    if libre(x, 4):
        if t % 4 == 0 and not an0: an += [[x+i*1.3, float(H(x+i*1.3))+.5] for i in range(5) if libre(x+i*1.3)]
        elif t % 4 == 1 and llano(x): b = ['orugin', 'croak', 'saltarin', 'mariquin'][(t//4) % 4]; N['bichos'].append([b, x-2.2, x+2.2, x])
        elif t % 4 == 2:   # seta que lanza a una nube con premio
            y = float(H(x)); N['plataformas'] += [['seta', x, y+.98, .62, 0, True], ['nube', x+2.6, float(H(x+2.6))+3.1, .75, 0, True], ['nube', x+5.4, float(H(x+5.4))+3.5, .75, 0, True]]
            if not ge0 and len(ge) < 3: ge.append([x+5.4, float(H(x+5.4))+4.3])
            else: N['corazones'].append([x+5.4, float(H(x+5.4))+4.3])
        elif not an0: an += [[x+i*1.1, float(H(x+i*1.1))+.6+1.3*math.sin(math.pi*i/4)] for i in range(5) if libre(x+i*1.1)]
    x += 9.5; t += 1
if not ge: ge = [[FIN-6, float(H(FIN-6))+2.]]
N['anillos'], N['gemas'] = an, ge; N['corazones'] = N['corazones'][:2]
N['vistas'] = [[0, 0, 6, 0]]+[[float(L*u), 2.2 if i % 2 else .6, 9 if i % 2 else 3, 0] for i, u in enumerate((.2, .4, .6, .8))]+[[float(L), 1.5, 5, 0]]
json.dump(N, open(D+'nivel.json', 'w')); json.dump({'nombre': I['nombre'], 'resumen': 'Mapa de Mundos 2.0.', 'luz': 'costa'}, open(D+'ficha.json', 'w'), ensure_ascii=False)
# árboles del mapa con los modelos ligeros del juego; los bosques, sembrados donde estaban
T = {t: [] for t in ('cerezo', 'roble', 'fresno', 'mata_roble', 'mata_flor', 'roca', 'seta', 'pinsapo')}; cajas = [s['caja'] for s in S if s.get('caja')]
def tipo(e): e = (e or '').lower(); return 'cerezo' if any(k in e for k in ('cerezo', 'almendro', 'jacaranda', 'sakura', 'liquid')) else 'pinsapo' if any(k in e for k in ('pin', 'abeto', 'cipres', 'conif', 'fir')) else 'fresno' if any(k in e for k in ('abedul', 'fresno', 'sauce', 'alamo')) else 'roble' if e != 'mixto' else ['roble', 'fresno', 'cerezo', 'pinsapo'][rng.integers(0, 4)]
def planta(t, x, z, e, atras=2.6, sep=2.):
    d = z-zc(x)
    if not (X0+1 < x < X0+E*(nx-1)-1 and Z0+1 < z < Z0+E*(nz-1)-1) or -atras < d or any(a-1 < x < c_+1 and b-1 < z < d_+1 for a, b, c_, d_ in cajas) or any((x-q[0])**2+(z-q[2])**2 < sep*sep for u in T.values() for q in u): return
    y = en(x, z)
    if y < .5 or W[int((z-Z0)/E), int((x-X0)/E)] > y or abs(en(x+.6, z)-y) > 1: return
    T[t].append([float(x), y-.06, float(z), float(rng.uniform(0, 6.28)), float(e)]+([int(rng.integers(0, 10))] if t == 'roca' else []))
for s in S:
    if s['tipo'] == 'arbol': planta(tipo(s.get('especie')), s['x'], s['z'], rng.uniform(.95, 1.2), 3., 1.)
for s in S:
    if s['tipo'] == 'bosque':
        for _ in range(min(int((s.get('densidad') or 6)*math.pi*s['radio']**2/1000*1.6), 60)): g, q = rng.uniform(0, 6.28), s['radio']*math.sqrt(rng.uniform()); planta(tipo(s.get('especie')), s['x']+q*math.cos(g), s['z']+q*math.sin(g), rng.uniform(.9, 1.4), 5., 2.6)
for _ in range(int(L/7)): planta(['mata_roble', 'mata_flor', 'roca'][rng.integers(0, 3)], *(lambda x: (x, zc(x)-rng.uniform(2.2, 8)))(rng.uniform(0, L)), rng.uniform(.5, 1.1), 2., 2.)
px = np.arange(N['limites'][0]-1, N['limites'][1]+1.2, .1); cx = np.arange(X0+1, gx[-1]-1, .25); B = [[x, float(H(x)), float(zc(x))-1., 0., 1.] for x in (N['control1'], N['control2'])]
json.dump({'x0': X0, 'z0': Z0, 'ancho': E*(nx-1), 'fondo': E*(nz-1), 'paso': E, 'nx': nx, 'nz': nz, 'nivel': 0, 'fx': 7.5, 'mar': mar is not None, 'dy': dy, 'carril': np.c_[cx, zc(cx)].round(3).tolist(), 'perfil': np.c_[H(px), zc(px)].round(4).tolist(), 'sitios': dict(T, bandera=B), 'molinos': []}, open(D+'valle.json', 'w'))
json.dump([], open(D+'cornisa.json', 'w')); json.dump({'rulos': [], 'muros': [], 'hierba': []}, open(D+'pistas.json', 'w'))
verde = np.isin(M, (0, 1, 10)) & (N3[..., 1] > .84) & seco & (A > 1.6) & (senda < .35) & (arena < .3); casa = np.zeros_like(verde)
for a, b, c_, d_ in cajas: casa |= (xx > a+.6) & (xx < c_-.6) & (zz > b+.6) & (zz < d_-.6)
verde &= ~casa
def siembra(n, dens, pred, esc, tope=60000):
    p = (verde & pred).astype(float).ravel(); m = min(int(p.sum()*E*E*dens), tope)
    if not m: open(D+'s_'+n+'.bin', 'wb').close(); return
    k = rng.choice(len(p), m, p=p/p.sum()); x = xx.ravel()[k]+rng.uniform(-.5, .5, m)*E; z = zz.ravel()[k]+rng.uniform(-.5, .5, m)*E; y = map_coordinates(A2, [(z-Z0)/E, (x-X0)/E], order=1, mode='nearest'); np.c_[x, y, z, rng.uniform(0, 6.28, m), rng.uniform(*esc, m), rng.uniform(0, 1, m)].astype('<f4').tofile(D+'s_'+n+'.bin')
mancha = lambda e, s_, u: (np.sin(xx*e+s_)+np.sin(zz*e*1.3+s_*2)+np.sin((xx+zz)*e*.7) > u); ab = np.abs(sg)
siembra('mata_a', 50, ab < 5.5, (.5, .9)); siembra('mata_b', 11, (ab < 7) & mancha(.8, 1, .4), (.6, 1.)); siembra('mata_lejos', 9, (sg < -5) & (sg > -26), (.7, 1.2), 14000)
siembra('margarita', 3.5, (ab < 8) & mancha(.9, 4, .5), (.7, 1.1)); siembra('amapola', .8, (ab < 8) & mancha(.7, 2, .9), (.7, 1.)); siembra('campanilla', 5., (ab < 8) & mancha(.85, 6, .3), (.7, 1.1))
print('nivel', ID, 'largo %.0f' % L, 'agua a nivel' if mar is not None else 'sin mar', 'nada en', [[round(v, 1) for v in a] for a in N['aguas']], 'cuesta máxima del mapa %.2f' % brusco, {t: len(q) for t, q in T.items() if q}, 'bichos', len(N['bichos']), 'anillos', len(an))
