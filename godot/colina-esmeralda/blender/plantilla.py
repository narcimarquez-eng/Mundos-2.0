"""Convierte la ficha de un nivel (niveles/X/ficha.json: piezas de izquierda a derecha) en medidas: niveles/X/nivel.json.
Piezas: llano, cuesta (resbala), cortado (ayuda: liana, repisas, seta), agua (hondo, baja, salto), barranco (puente), y cueva entre {"abre"} y {"cierra"}.
En "pon" van las cosas, con x desde el principio de la pieza y altura sobre el suelo. python blender/plantilla.py n13"""
import json, os, sys, math
import numpy as np
ALCANCE = 2.2   # lo que se salta de sobra sin ayuda
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def tejado(L, sube):   # perfil de un tejado que se anda: sube, llano y baja
    x = np.linspace(0, L, int(L*8)+1); return x, sube*(ss(0, 2.0, x)-ss(L-2.0, L, x))
def compila(f):
    x = 0.; y = float(f.get('alto', 0)); N = dict(alto=y, mision=f.get('mision') if any(q[0] == 'faro' for p in f['piezas'] for q in p.get('pon', [])) else None, costa=f.get('costa'), vistas=[], arcos=[], pilares=[], barcos=[], cornisas=[], faro=None, nombre=f['nombre'], semilla=f['semilla'], inicio=3., tramos=[], muros=[], lianas=[], aguas=[], rios=[], cuevas=[], vientos=[], tirolinas=[], molinos=[], luz=f.get('luz', ''), columpios=[], faroles=[], jefe=None, tejados=[], placas=[], puertas=[], robo=None, con_eco=[], huertos=[], obras=[], ruedas=[], laderas=[], plataformas=[], turbos=[], rulos=[], puentes=[], casas=[], bichos=[],
        anillos=[], gemas=[], corazones=[], bloques=[], control1=None, control2=None, meta=None, avisos=[]); pend = []; cueva = None; control = []
    for p in f['piezas']:
        if 'abre' in p: cueva = dict(p, x0=x, ys=[y]); continue
        if 'cierra' in p:
            c = cueva; cueva = None; alto = max(c['ys'])+c['alto']; cima = alto+c['techo']; N['cuevas'].append(dict(x0=c['x0'], x1=x, abajo=alto, arriba=cima))
            pend += [(c['x0'], x-c['x0'], q, cima) for q in c.get('pon', [])]; continue
        t = p['pieza']; L = p.get('largo', 0.); x0, y0 = x, y
        if t == 'cuesta':
            N['tramos'].append([x, x+L, p['sube'], 'cuesta']); y += p['sube']
            if p.get('resbala'): N['laderas'].append([round(x+.4, 1), round(x+L-.4, 1)])
        elif t == 'cortado':
            s = p['sube']; N['tramos'].append([x, x, s, 'corte']); a = p.get('ayuda'); lado = 1 if s > 0 else -1; al, ba = max(y, y+s), min(y, y+s)
            if a == 'liana': N['lianas'].append([x, ba, al, lado])
            elif a == 'repisas':
                for k in range(1, math.ceil(abs(s)/ALCANCE)): N['plataformas'].append(['repisa', x-lado*(1.9 if k % 2 else .75), ba+k*abs(s)/math.ceil(abs(s)/ALCANCE), .8, 0, True])
            elif a == 'viento': N['vientos'].append([x-2.7, x-.35, y, y+s+1.0])
            elif a in ('molino', 'luces'): pass
            elif a == 'seta': N['plataformas'].append(['seta', x-lado*1.9, ba+.98, .62, 0, True])
            elif abs(s) > ALCANCE and s > 0: N['avisos'].append('cortado de %.1f m sin ayuda en x=%.1f' % (s, x))
            N['muros'].append([x if s > 0 else x-1.2, x+1.2 if s > 0 else x, -60, al-.01]); y += s
        elif t in ('agua', 'barranco'):
            h = p.get('hondo', 2.4); niv = 0. if p.get('mar') else y-p.get('baja', .12) if t == 'agua' else y-p['fondo']; w = L/2; cx = x+w; borde = 1.6 if h < 1 else .15
            N['rios'].append(dict(x=cx, w=w, nivel=niv, hondo=h, borde=borde, salto=p.get('salto', 12 if t == 'barranco' else 0), cueva=bool(cueva))); N['aguas'].append([x, x+L, niv])
            s = p.get('sube', 0)
            if s: N['tramos'].append([cx, cx, s, 'corte'])
            if h > 1: N['muros'] += [[x-1.2, x, -60, y-.01], [x+L, x+L+1.2, -60, y+s-.01]]
            if p.get('liana'): N['lianas'].append([x+L, niv-.6, y+s, 1])
            if t == 'barranco':
                N['lianas'].append([x+L, niv-.6, y+s, 1])
                if p.get('puente'): hu = p.get('hueco', 0); N['puentes'].append([cx+hu/2, y, L-hu])
            y += s
            y0 = niv-h if h > 1 else niv
        x += L
        if cueva: cueva['ys'] += [y0 if t != 'agua' else y, y]
        pend += [(x0, L, q, None) for q in p.get('pon', [])]
    N['largo'] = x; N['limites'] = [.6, x-2.]
    N['plano'] = None; H = lambda q: float(altura(N, np.array([q]))[0])
    for x0, L, q, cima in pend:
        bor = H(x0-.2) if L == 0 or any(r['x']-r['w'] <= x0+.3 <= r['x']+r['w'] for r in N['rios']) else H(x0+.3)   # suelo al empezar la pieza
        t = q[0].replace('_arriba', ''); s = (lambda a: cima) if cima is not None else H; X = x0+(q[2] if t in ('bicho', 'casa', 'volador') else q[1])
        if t == 'anillos': N['anillos'] += [[X+i*q[-1], s(X+i*q[-1])+(.5 if cima is not None else q[2])] for i in range(q[-2] if cima is None else q[2])]
        elif t == 'anillos_arco': n = q[3]; yb = bor; N['anillos'] += [[X+(q[2]-q[1])*i/(n-1), yb+.4+q[4]*(1-(2*i/(n-1)-1)**2)] for i in range(n)]
        elif t == 'gema': N['gemas'].append([X, s(X)+q[2]])
        elif t == 'corazon': N['corazones'].append([X, s(X)+(q[2] if len(q) > 2 else .6)])
        elif t == 'bicho': N['bichos'].append([q[1], X-q[3], X+q[3], X]+([cima] if cima is not None else []))
        elif t == 'bloques': N['bloques'] = [[X+i*1.02, H(X)+q[2]] for i in range(3)]
        elif t == 'viento': r = [r for r in N['rios'] if abs(r['x']-X) < r['w']]; N['vientos'].append([X-q[2]/2, X+q[2]/2, r[0]['nivel']-.5 if r else H(X), bor+q[3]])
        elif t == 'anillos_alto': N['anillos'] += [[X, bor+q[2]+i*q[4]] for i in range(q[3])]
        elif t == 'gema_borde': N['gemas'].append([X, bor+q[2]])
        elif t == 'corazon_borde': N['corazones'].append([X, bor+q[2]])
        elif t == 'nube_borde': N['plataformas'].append(['nube', X, bor+q[2], .75, 0, True])
        elif t == 'volador': N['bichos'].append([q[1], x0+q[2]-q[3], x0+q[2]+q[3], x0+q[2], bor+q[4]])
        elif t == 'tirolina':   # x, alto del poste, largo, alto al llegar; con sus anillos
            l = [X, H(X)+q[2], X+q[3], H(X+q[3])+q[4], .03*q[3]]; N['tirolinas'].append(l); y_ = lambda a: l[1]+(l[3]-l[1])*a-4*l[4]*a*(1-a)
            N['anillos'] += [[X+q[3]*a, y_(a)-1.25] for a in np.linspace(.16, .84, 9)]
            m_ = min(y_(a)-1.74-H(X+q[3]*a) for a in np.linspace(.12, .97, 60))
            if m_ < .1: N['avisos'].append('la tirolina de x=%.1f roza el suelo (%.2f)' % (X, m_))
        elif t == 'farol': N['faroles'].append([X, H(X), q[2], q[3]])
        elif t == 'luz_borde': N['plataformas'].append(['luz', X, bor+q[2], .85, 0, True, q[3]])
        elif t == 'columpio': N['columpios'].append([X, bor+q[2], q[3], math.radians(q[4]), q[5] if len(q) > 5 else 0.])   # x, alto del nudo, largo, grados, fase
        elif t == 'persecucion': N['jefe'] = dict(N['jefe'] or {}, inicio=X, fin=X+q[2])
        elif t == 'ruedo': N['jefe'] = dict(N['jefe'] or {}, ruedo=[X, X+q[2]], suelo=H(X+q[2]/2))
        elif t == 'molino':   # x, altura del eje, radio: cuatro cestos que giran
            y_ = H(X)+q[2]; k = len(N['molinos']); N['molinos'].append([X, y_, q[3], H(X)]); N['plataformas'] += [['aspa', X, y_, .78, 0, True, q[3], i*math.pi/2, k] for i in range(4)]
        elif t == 'tejado': N['tejados'].append([X, X+q[2], H(X+q[2]/2), q[3], q[4], len(N['tejados'])]); N['obras'].append([X+q[2]/2, -2.9, q[2]/2+.4, 2.4])   # x, largo, alto del alero, lo que sube
        elif t == 'tendedero': N['plataformas'].append(['tendedero', X, H(X)+1.35, .86, q[2] if len(q) > 2 else 15.2, True])
        elif t == 'heno': N['plataformas'].append(['heno', X, H(X)+1.3, 1.0, 0, True])
        elif t == 'losa': N['placas'].append([X, H(X), q[2]])
        elif t == 'puerta': N['puertas'].append([X, H(X), q[2]]); N['muros'].append([X-.45, X+.45, H(X)+3.0, H(X)+5.7]); N['obras'].append([X, -3.7, .8, 2.9])
        elif t == 'campanario': N['robo'] = dict(x=X+q[2], campana=[X, H(X)+7.6, q[3]]); N['obras'].append([X, q[3], 2.0, 2.0])   # x, a qué distancia salta la escena, z
        elif t == 'gema_eco': N['gemas'].append([X, s(X)+q[2]]); N['con_eco'].append(X)
        elif t == 'huerto': N['huertos'].append([X, X+q[2]]); N['obras'].append([X+q[2]/2, -3.9, q[2]/2+.4, 1.7])
        elif t == 'rueda':   # x, altura del eje, radio: rueda de molino con cuatro tablas que se pisan
            y_ = bor+q[2]; N['ruedas'].append([X, y_, q[3]]); N['plataformas'] += [['aspa', X, y_, .78, 0, True, q[3], i*math.pi/2, 0] for i in range(4)]
        elif t == 'pilar': N['pilares'].append([X, q[2], q[3]]); N['lianas'].append([X-q[2], -.6, q[3], 1]); N['muros'].append([X-q[2], X+q[2], -60, q[3]-.01]); N['plataformas'].append(['firme', X, q[3], q[2], 0, True])   # x, medio ancho, altura absoluta: columna de roca en el mar
        elif t == 'arco':   # puente natural de roca: x, largo, lo que sube el centro
            u = np.linspace(0, 1, 41); N['arcos'].append(['roca', X, X+q[2], [float(v) for v in bor+q[3]*np.sin(np.pi*u)]])
        elif t == 'barco':   # x de popa, largo, altura absoluta de popa y de proa: la cubierta se anda
            N['arcos'].append(['barco', X, X+q[2], [q[3], q[4]]]); N['barcos'].append([X, X+q[2], q[3], q[4]])
        elif t == 'barca': N['plataformas'].append(['barca', X, .52, 1.0, 0, True])
        elif t == 'firme': N['plataformas'].append(['firme', X, q[2], q[3], 0, True])   # x, altura absoluta, medio ancho: algo del decorado que se pisa
        elif t == 'cornisa': N['plataformas'].append(['firme', X, q[2], q[3], 0, True]); N['cornisas'].append([X, q[2], q[3]])
        elif t == 'gema_alta': N['gemas'].append([X, q[2]])
        elif t == 'corazon_alto': N['corazones'].append([X, q[2]])
        elif t == 'anillos_a': N['anillos'] += [[X+i*q[4], q[2]] for i in range(q[3])]   # x, altura absoluta, cuántos, separación
        elif t == 'vista': N['vistas'].append([X, *q[2:]])   # x, metros que se aleja la cámara, grados que gira a la derecha, lo que sube
        elif t == 'faro': N['faro'] = [X, H(X), q[2]]
        elif t == 'seta': N['plataformas'].append(['seta', X, s(X)+.98, .62, 0, True])
        elif t == 'nube': N['plataformas'].append(['nube', X, s(X)+q[2], .75, 0, True])
        elif t == 'nenufar': N['plataformas'].append(['nenufar', X, next(r['nivel'] for r in N['rios'] if abs(r['x']-X) < r['w'])+.10, .66, 0, True])
        elif t == 'control': control.append(X)
        elif t == 'meta': N['meta'] = X
        elif t == 'turbo': N['turbos'].append(X)
        elif t == 'loop': N['rulos'].append([X, q[2]])
        elif t == 'casa': N['casas'].append([q[1], X, q[3], q[4]])
        else: raise SystemExit('cosa desconocida: '+t)
    N['control1'], N['control2'] = control[0], control[1]; return N
def cotas(N, x):   # suma de cuestas y cortes, sin agua
    h = np.zeros_like(x)+N.get('alto', 0)
    for a, b, s, t in N['tramos']: h = h+(s*ss(a, b, x) if t == 'cuesta' else s*(x >= a))
    return h
def altura(N, x):   # suelo exacto para la física
    h = cotas(N, x)
    for r in N['rios']:
        d = np.abs(x-r['x'])-r['w']; h = np.where(d < 0, np.minimum(h, r['nivel']-r['hondo']*ss(0, -r['borde'], d)) if r['hondo'] < 1 else r['nivel']-r['hondo'], h)
    return h
def lee(nivel): return json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'niveles', nivel, 'nivel.json')))
if __name__ == '__main__':
    d = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'niveles', sys.argv[1]); N = compila(json.load(open(d+'/ficha.json')))
    json.dump(N, open(d+'/nivel.json', 'w')); print(N['nombre'], 'largo', N['largo'], 'anillos', len(N['anillos']), 'gemas', len(N['gemas']), 'corazones', len(N['corazones']), 'avisos', N['avisos'])
    print('cuevas', N['cuevas'], '\ncorazones', N['corazones'], '\nmeta', N['meta'], 'controles', N['control1'], N['control2'], 'suelo final', cotas(N, np.array([N['largo']])), 'cima', cotas(N, np.arange(0, N['largo'], .5)).max())
