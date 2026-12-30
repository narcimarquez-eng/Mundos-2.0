"""El relieve de un nivel hecho con la plantilla. Sustituye a las funciones de relieve.py cuando NIVEL está puesto."""
import numpy as np, plantilla
from plantilla import ss
def pon(g, nivel):
    N = plantilla.lee(nivel); X0, X1, Z0, Z1 = -20., float(np.ceil(N['largo']+22)), -42., 12.
    agua = [r for r in N['rios'] if r['salto']]; FX = agua[-1]['x']+3; POZA = (FX-1.1, -27.6, 9.0); NIVEL = .10
    RIOS = [(r['x'], r['w'], r['nivel'], -float(r['salto']) if r['salto'] else -2.55 if r['cueva'] else -9., r['hondo'], bool(r['salto'])) for r in N['rios']]
    def onda(x, z, s): return .55*np.sin(z*.55+s)+.35*np.sin(z*1.27+s*2.1)+.18*np.sin(z*2.9+s*3)
    def fuera(z): return ss(1.3, 4.5, np.abs(z))
    def cotas(x, z):   # los cortados serpentean lejos del camino y hacia el fondo se tumban
        h = np.zeros(np.broadcast(x, z).shape)
        for i, (a, b, s, t) in enumerate(N['tramos']):
            if t == 'cuesta': h = h+s*ss(a, b, x+1.2*np.sin(z*.3+i)*fuera(z))
            else: an = .34+.22*np.clip(-z-3, 0, 8); d = x-a+onda(x, z, i*1.7)*(1.5*ss(-1.3, -4.5, z)+.5*ss(1.3, 4.5, z))-np.sign(s)*.52*np.clip(z-.35, 0, 8); h = h+s*ss(0 if s > 0 else -an, an if s > 0 else 0, d)
        return h
    def baja(z): return -.062*np.clip(z-2.4, 0, None)**1.75
    def z_juego(x): return .45*np.sin(np.asarray(x, float)*.11)
    def ancho_rio(r, z): return np.where(z > r[3], r[1]+(r[4] > 2)*.36*np.clip(z-2.5, 0, None), r[1]*.42)
    def eje_rio(r, z): return r[0]+.9*np.sin(z*.33)*ss(1.8, 5.5, np.abs(z))
    def en_cueva(x, z):   # 1 donde el techo se apoya en la pared del fondo
        f = np.zeros(np.broadcast(x, z).shape); t = np.zeros_like(f)
        for c in N['cuevas']:
            o = onda(x, z, 2.)*.8*ss(-3, -6, z); k = ss(c['x0']-.3-.25*np.clip(-z-3, 0, 9)+o, c['x0']+.5+o, x)*ss(c['x1']+.3+.25*np.clip(-z-3, 0, 9)+o, c['x1']-.5+o, x)*ss(z_juego(x)-2.45, z_juego(x)-2.85, z); t = np.where(k > 0, c['arriba'], t); f = np.maximum(f, k)
        return f, t
    def base(x, z):
        far = ss(-27, -12, z); h = cotas(x, z)*far+baja(z)
        h = h+(.16*np.sin(x*.42+1.3)*np.cos(z*.37)+.10*np.sin(x*.9+z*.6)+.05*np.sin(x*1.9-z*1.4+2))*ss(1.2, 4, np.abs(z)+.6)+.7*ss(-3, -12, z)*far
        return h+1.6*ss(-5, -13, z)*far*np.clip(.5+.8*np.sin(x*.19+1)*np.cos(z*.2), 0, 1.3)
    def explana(x, z, h):   # las casas se asientan en su bancal
        for c in N['casas']:
            y = float(cotas(np.array([c[1]]), np.zeros(1))[0])+.12+.10*max(-c[2]-9, 0); d = np.hypot(np.clip(np.abs(x-c[1])-4.6, 0, None), np.clip(np.abs(z-c[2])-4.6, 0, None)); f = ss(2.6, 0, d); h = h*(1-f)+y*f
        return h
    def altura(x, z, rios=True):
        x, z = np.asarray(x, float), np.asarray(z, float); d = np.abs(z-z_juego(x)); h = explana(x, z, base(x, z)); m = ss(2.4, .9, d); h = h*(1-m)+(cotas(x, z*0)-.06*ss(1.15, .7, d))*m
        dp = np.hypot(x-POZA[0], (z-POZA[1])*1.15)-POZA[2]; f = ss(2.2, -1.4, dp); h = h*(1-f)+(NIVEL-.9)*f
        for r, q in zip(RIOS, N['rios']) if rios else []:
            ag = np.abs(x-eje_rio(r, z))-ancho_rio(r, z); b = q['borde']; f = ss(0, -b, ag) if b > 1 else ss(.12, -.28, ag); cab = ss(r[3]-.8, r[3]+.1, z)
            if r[5]: h = h-.30*f*(1-cab)*(z > -37)
            h = h*(1-f*cab)+np.minimum(h, r[2]+baja(z)-r[4])*f*cab
        f, t = en_cueva(x, z); return h*(1-f)+(t+.05*np.sin(x*2+z))*f
    def dist_rios(x, z): return np.min([np.where(z > (r[3] if not r[5] else -37), np.abs(x-eje_rio(r, z))-ancho_rio(r, z), 30.) for r in RIOS], 0)
    def dist_agua(x, z): return np.minimum(dist_rios(x, z), np.hypot(x-POZA[0], (z-POZA[1])*1.15)-POZA[2])
    def dist_camino(x, z): return np.abs(z-z_juego(x))
    def mascara_camino(x, z):
        n = .10*np.sin(x*2.1+z*1.3)+.07*np.sin(x*4.7-z*3.9)+.05*np.sin(x*9.1+z*8.3); return ss(1.22, .92, dist_camino(x, z)+n)
    def y_juego(x, rios=True): x = np.atleast_1d(np.asarray(x, float)); return altura(x, z_juego(x), rios)
    g.update({k: v for k, v in locals().items() if k not in ('g', 'nivel')}); g['PISTAS_NIVEL'] = {}
