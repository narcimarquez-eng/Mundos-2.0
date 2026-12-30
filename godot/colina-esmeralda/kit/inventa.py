"""Inventa la ficha de un escenario de costa con mucho desnivel: python3 kit/inventa.py ID SEMILLA ["Nombre"]   → niveles/ID/ficha.json (luego niveles/rehacer.sh ID)
Las ideas son del generador de SuperBro: alturas por puntos de control, secciones con capa de arriba y de abajo, escalones y torres. Misma semilla, mismo nivel."""
import json, os, random, subprocess, sys
I, S = sys.argv[1], int(sys.argv[2]); R = random.Random(S); NOM = sys.argv[3] if len(sys.argv) > 3 else 'Costa %d' % S; u = lambda a, b: round(R.uniform(a, b), 1); P = []; y = 0.; usa = {}
def elige(que, l):   # va alternando, para que no se repita lo mismo
    l = sorted(l, key=lambda q: (usa.get(q.__name__, 0), R.random())); usa[l[0].__name__] = usa.get(l[0].__name__, 0)+1; return l[0]
def p(t, largo=None, pon=(), **k): d = dict(pieza=t, **({'largo': largo} if largo else {}), **k); d['pon'] = [list(q) for q in pon]; P.append(d); return d
def sube(d): global y; y = round(y+d, 2); return d
BI = ['orugin', 'croak', 'saltarin', 'mariquin']
def bicho(x, r=1.8): return ['bicho', R.choice(BI), x, r]
# --- hacia arriba
def liana(q): d = min(u(3.6, 5.4), q); p('cortado', sube=sube(d), ayuda='liana'); p('llano', u(6, 8), [['anillos', 2, .5, 3, 1.3], bicho(4.4, 1.2)])
def seta(q): d = min(u(3.4, 4.), q); p('llano', 6, [['anillos', 1, .5, 2, 1.2]]); p('cortado', sube=sube(d), ayuda='seta'); p('llano', u(5, 7), [['anillos', 2, .5, 3, 1.2]])
def viento(q):
    if q < 5.5: return liana(q)
    d = min(u(6, 8), q); p('llano', 6); p('cortado', pon=[['anillos_alto', -1.5, 1.6, int(d/1.35), 1.3]], sube=sube(d), ayuda='viento'); p('llano', u(6, 8), [['vista', 2, 2., 6, 0], bicho(4.5, 1.4)])
def terrazas(q):
    for i in range(3):
        d = min(u(1.5, 2.), q); q -= d
        if d < .5: break
        p('cortado', sube=sube(d)); p('llano', u(3.4, 4.6), [['anillos', 1.4, .5, 2, 1.1]])
def ladera(q): d = min(u(3, 5), q); L = round(d*2.6+3, 1); p('cuesta', L, [['anillos', 2, .5, int(L/2)-1, 1.8]], sube=sube(d)); p('llano', 5, [bicho(2.8, 1.4)])
# --- hacia abajo
def tobogan(q): d = min(u(6, 10), q); L = round(d*2., 1); p('cuesta', L, [['vista', 2, 1.6, 12, 0], ['anillos', 2, .5, int(L/2.2)-1, 2.]], sube=sube(-d), **({'resbala': True} if d > 4 else {})); p('llano', 7, [['vista', 2, .4, 4, 0]])
def escalones(q):
    while q > .4 and len(P): d = min(u(2, 3.2), q); q -= d; p('cortado', sube=sube(-d)); p('llano', u(3.6, 5), [['anillos', 1.6, .5, 2, 1.1]])
def tirolina(q):   # de lo alto al otro lado del mar
    d = min(u(5, 8), q); p('llano', 6, [['vista', 2, 7., 24, 1.], ['tirolina', 4, 2.9, 27.6, 2.9]]); p('agua', 25, [['vista', 12, 6., 16, .4]]+[['barca', x] for x in (5, 10.8, 16.6, 22)], mar=True, hondo=2.8, sube=sube(-d), liana=True); p('llano', 8, [['vista', 3, 1.5, 6, 0]])
# --- lo que hay en cada rellano
def pilares():
    n = R.choice([2, 3]); L = 4.7*n+4.4; q = [['vista', 0, 2.4, 12, 0]]
    for i in range(n): x = round(4.2+4.7*i, 1); h = round(y+R.choice([-1., .3, .9, 1.4]), 1); q += [['pilar', x, 1.3, h], ['anillos_a', x, round(h+.6, 1), 1, 1], ['barca', round(x+2.4, 1)]]
    q.append(['gema_alta', 6.6, 1.5]); p('agua', L, q, mar=True, hondo=2.6, liana=True); p('llano', 6, [['vista', 3, .8, 5, 0]])
def puente(): p('agua', 11, [['arco', 2.5, 8.5, .32], ['vista', 5.5, 2.2, 10, -.4], ['barca', 2.6], ['barca', 6.4], ['gema_alta', 6.4, 1.5], ['anillos_a', 3.4, round(y+1., 1), 5, 1.4]], mar=True, hondo=2.6, liana=True); p('llano', 6, [bicho(3.2, 1.3)])
def cueva():   # dos caminos: por dentro o, con la seta y las nubes, por el techo
    p('llano', 11, [['anillos', 1.5, .5, 3, 1.2], ['seta', 9.2], ['nube', 7.2, 4.2], ['nube', 9.3, 5.9]]); a = 14.
    P.append({'abre': 'cueva', 'alto': 4.5, 'techo': 2.2, 'pon': [['anillos_arriba', 3, 7, 1.6], ['corazon_arriba', a]]})
    p('llano', 6, [['vista', 3, -.8, 0, 0], ['anillos', 2, .5, 3, 1.3]]); b = u(1., 1.8)*(1 if y > 4 else -1); p('cuesta', 4, sube=-b); p('llano', 6, [['anillos', 1, .5, 4, 1.2], bicho(3.5, 1.6)]); p('cuesta', 4, sube=b); p('llano', 4); P.append({'cierra': 'cueva'}); p('llano', 6, [['vista', 2, 1.2, 8, 0]])
def mirador(): p('llano', u(9, 12), [['vista', 4, 3.5, 14, .6], ['anillos', 2, .5, 4, 1.3], bicho(7, 1.6)])
def ve(meta):
    n = 0
    while abs(meta-y) > .6 and n < 9:
        n += 1; q = abs(meta-y)
        if meta > y: elige('sube', [liana, seta, viento, terrazas, ladera])(q)
        else: elige('baja', [tobogan, escalones]+([tirolina] if q > 5 and y > 9 and 'tirolina' not in usa else []))(q)
def rellano(): elige('sitio', ([pilares, puente] if 3. < y < 9.5 else [])+([cueva] if 'cueva' not in usa and y < 13 else [])+([mirador] if y > 9 else []) or [mirador])()
y0 = y = u(4.5, 7); p('llano', 14, [['vista', 0, 0, 9, 0], ['anillos', 7, .5, 4, 1.3]])
alturas = [u(9, 12), u(1.2, 2.2), u(14, 17), u(4, 7)]   # alto, playa, el pico, final
if R.random() < .4: alturas = [u(1.2, 2.2), u(7, 9), u(14, 17), u(3.5, 6)]
rellano()
for i, a in enumerate(alturas):
    ve(a); P[-1]['pon'] += [['control', 2.]] if i in (1, 2) else []
    if i < 3: rellano()
p('llano', 18, [['vista', 1, 6., 0, 2.6], ['meta', 6], ['faro', 8.4, -4.6], ['gema', 1.5, 2.2]])
f = dict(nombre=NOM, semilla=S, luz='costa', alto=y0, resumen='Escenario de riscos y mar con mucho desnivel.', mision={'aviso': '¡Enciende el faro antes de que caiga la noche!', 'fin': '¡El faro brilla!'}, relieve=alturas, piezas=P)
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); D = 'niveles/'+I; r = D+'/ficha.json'
if os.path.exists(D) and 'relieve' not in (json.load(open(r)) if os.path.exists(r) else {}): sys.exit(D+' ya existe y no es inventado: elige otro ID')
os.makedirs(D, exist_ok=True); s = json.dumps({k: v for k, v in f.items() if k != 'piezas'}, ensure_ascii=False)[:-1]+', "piezas": [\n '+',\n '.join(json.dumps(q, ensure_ascii=False) for q in P)+'\n]}\n'; open(r, 'w').write(s)
subprocess.run([sys.executable, 'kit/registra.py', I], check=True); print(NOM, '· alturas', [y0]+alturas, '·', len(P), 'piezas')
