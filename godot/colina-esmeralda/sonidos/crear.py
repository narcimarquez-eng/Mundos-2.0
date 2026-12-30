"""Música y efectos del nivel, sintetizados aquí (nada grabado ni ajeno). python sonidos/crear.py"""
import os, sys, subprocess, wave, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; AQUI = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(8)
T = lambda s: np.arange(int(s*SR))/SR
def filtra(x, f, tipo='low', o=2): return sosfilt(butter(o, f, tipo, fs=SR, output='sos'), x)
def cae(t, tau, a=.003): return np.minimum(t/a, 1)*np.exp(-t/tau)
NOTAS = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def hz(n):
    if not isinstance(n, str): return 440*2**((n-69)/12)
    return 440*2**((NOTAS[n[0]]+n.count('#')+12*(int(n[-1])+1)-69)/12)
def cuerda(f, s, brillo=.5, amort=.996):     # Karplus-Strong
    n = int(SR/f); r = filtra(rng.uniform(-1, 1, n), 1200+7000*brillo); tot = int(s*SR); y = np.empty(tot+n); y[:n] = r-r.mean(); k = n
    while k < tot+n: b = y[k-n:k]; c = amort*.5*(b+np.roll(b, 1)); m = min(n, tot+n-k); y[k:k+m] = c[:m]; k += m
    y = y[:tot]; return y*np.minimum(1, np.arange(tot)[::-1]/(.03*SR))
def marimba(f, s=.7): t = T(s); return cae(t, .24)*np.sin(2*np.pi*f*t)+.30*cae(t, .06)*np.sin(2*np.pi*f*3.93*t)+.10*cae(t, .02)*np.sin(2*np.pi*f*9.2*t)
def flauta(f, s):
    t = T(s+.12); v = 1+.006*np.sin(2*np.pi*5.2*t)*np.minimum(t/.35, 1); ph = 2*np.pi*np.cumsum(f*v)/SR; en = np.minimum(t/.05, 1)*np.clip((s+.12-t)/.12, 0, 1)
    return en*(np.sin(ph)+.22*np.sin(2*ph)+.08*np.sin(3*ph)+.05*filtra(rng.normal(size=t.size), [f, min(f*3, 9000)], 'band'))
def bajo(f, s): t = T(s); return cae(t, .38, .006)*np.clip((s-t)/.03, 0, 1)*(np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.10*np.sin(6*np.pi*f*t))
def bombo(): t = T(.22); return cae(t, .07)*np.sin(2*np.pi*(52*t+3.6*(1-np.exp(-t/.028))))
def huevo(a=.045): t = T(.10); return cae(t, a*.6, .012)*filtra(rng.normal(size=t.size), 6500, 'high')
def palma(): t = T(.2); e = sum(np.where(t > d, np.exp(-(t-d).clip(0)/.012), 0) for d in (0, .010, .021))+.5*cae(t, .06); return e*filtra(rng.normal(size=t.size), [900, 3200], 'band')
def sala(x, s=1.1, mez=.16):   # reverberación corta, circular para que el bucle case
    n = int(s*SR); out = []
    for c in range(2): ir = filtra(rng.normal(size=n)*np.exp(-np.arange(n)/SR/(s*.23)), 5200); ir /= np.sqrt((ir**2).sum()); y = fftconvolve(x[c], ir); z = y[:x.shape[1]].copy(); z[:n-1] += y[x.shape[1]:]; out.append(x[c]+mez*z)
    return np.array(out)
def guarda(nom, x, q=4, tope=.89):
    x = np.atleast_2d(x); x = x/np.abs(x).max()*tope; w = '/tmp/%s.wav' % nom; d = (x.T*32767).astype('<i2')
    with wave.open(w, 'wb') as f: f.setnchannels(x.shape[0]); f.setsampwidth(2); f.setframerate(SR); f.writeframes(d.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libvorbis', '-q:a', str(q), os.path.join(AQUI, nom+'.ogg')], check=True); os.remove(w)

def viento():   # bucle de aire, polea, chispas y rayo
    n = 6*SR; r = rng.normal(size=(2, n+SR)); q = 1+.35*np.sin(2*np.pi*np.arange(n+SR)/SR*(2/6))+.15*np.sin(2*np.pi*np.arange(n+SR)/SR*(5/6)); x = np.array([(filtra(c, [260, 900], 'band')+.25*filtra(c, [1500, 2600], 'band')*q)*q for c in r])
    k = np.linspace(0, 1, SR); y = x[:, :n].copy(); y[:, :SR] = x[:, :SR]*np.sqrt(k)+x[:, n:]*np.sqrt(1-k); guarda('viento', y, 2)
    t = T(.9); f = 700+900*np.minimum(t/.7, 1); guarda('tirolina', cae(t, .35, .03)*(.5*np.sin(2*np.pi*np.cumsum(f)/SR)*(1+.5*np.sin(2*np.pi*38*t))+.8*filtra(rng.normal(size=t.size), [1800, 6000], 'band')))
    t = T(.7); guarda('carga', np.minimum(t/.6, 1)*(rng.random(t.size) < .012+.05*t/.7)*rng.normal(size=t.size)*np.sign(np.sin(2*np.pi*120*t)+.4)+.12*np.sin(2*np.pi*np.cumsum(180+500*t)/SR)*np.minimum(t/.6, 1)*np.clip((.7-t)/.05, 0, 1))
    t = T(1.3); guarda('rayo', cae(t, .06, .001)*filtra(rng.normal(size=t.size), 1500, 'high')*1.4+cae(t, .40, .01)*filtra(rng.normal(size=t.size), 240)*5)
def noche():   # farol, chillido de murciélago, y los de Cornelio
    t = T(1.0); guarda('farol', sum(cae(t-d, .35)*(t >= d)*(np.sin(2*np.pi*hz(n)*(t-d))+.3*np.sin(2*np.pi*hz(n)*2.76*(t-d))) for d, n in ((0, 'E5'), (.07, 'B5'), (.14, 'E6'), (.21, 'G#6' if False else 'A6'))))
    t = T(.35); f = 2600+1500*np.sin(2*np.pi*22*t)-2500*t; guarda('chilla', cae(t, .15, .01)*np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.4+cae(t, .12)*filtra(rng.normal(size=t.size), [2500, 7000], 'band'))
    t = T(.9); guarda('pisoton', cae(t, .16, .002)*np.sin(2*np.pi*(38*t+4.5*(1-np.exp(-t/.04))))*1.5+cae(t, .10)*filtra(rng.normal(size=t.size), 900)*1.6+cae(t, .35, .02)*filtra(rng.normal(size=t.size), [200, 1400], 'band')*.4)
    t = T(1.2); f = 95+45*np.sin(np.pi*np.minimum(t/.9, 1)); s = 2*((np.cumsum(f)/SR) % 1)-1; en = np.minimum(t/.08, 1)*np.clip((1.2-t)/.4, 0, 1)
    guarda('rugido', en*(filtra(s*(1+.6*np.sin(2*np.pi*27*t)), [150, 1500], 'band')+.35*filtra(rng.normal(size=t.size), [300, 1800], 'band')))
    t = T(3.0); guarda('trueno', filtra(rng.normal(size=t.size), 170)*(cae(t, .5, .05)+.7*cae(np.clip(t-.5, 0, None), .7, .1)*(t > .5))*4+cae(t, .05)*filtra(rng.normal(size=t.size), [600, 3000], 'band')*.3)
def pueblo():   # rebobinar, reja que sube y campana de bronce
    t = T(.75); f = 1500*np.exp(-t/.28)+240; ph = 2*np.pi*np.cumsum(f)/SR; en = np.minimum(t/.45, 1)**2*np.clip((.75-t)/.10, 0, 1); guarda('eco', en*(np.sin(ph)+.5*np.sin(1.5*ph+2*np.sin(2*np.pi*9*t))+.5*filtra(rng.normal(size=t.size), [900, 5000], 'band')*(1+np.sin(2*np.pi*17*t)))+sum(cae(np.clip(t-.45-d, 0, None), .10)*(t > .45+d)*np.sin(2*np.pi*hz(n)*t)*.6 for d, n in ((0, 'A5'), (.07, 'E6'))))
    t = T(1.0); g = (np.sin(2*np.pi*13*t) > .55).astype(float); guarda('puerta', np.clip((1-t)/.2, 0, 1)*(filtra(g*rng.normal(size=t.size), [250, 1900], 'band')*1.3+.4*filtra(rng.normal(size=t.size), 200)*3)+cae(np.clip(t-.42, 0, None), .1)*(t > .42)*np.sin(2*np.pi*70*t)*.6)
    t = T(3.2); guarda('campana', sum(a*cae(t, d, .002)*np.sin(2*np.pi*294*r*t+p) for r, a, d, p in ((.5, .5, 1.3, 0), (1, 1, .9, 1), (1.19, .7, .7, 2), (1.5, .45, .5, 0), (2, .8, .45, 1), (2.67, .35, .25, 2), (3.01, .3, .2, 0), (4.2, .2, .1, 1))))
if sys.argv[1:] == ['pueblo']: pueblo(); sys.exit()
if sys.argv[1:] == ['viento']: viento(); sys.exit()
if sys.argv[1:] == ['noche']: noche(); sys.exit()

# ---------------------------------------------------------------- música: 32 compases a 126, en re mayor
P = 60/126; N = int(round(128*P*SR)); mez = np.zeros((2, N))
def pon(x, pulso, vol, pan=0.):
    i = np.arange(x.size)+int(pulso*P*SR); i %= N; np.add.at(mez[0], i, x*vol*np.cos((pan+1)*np.pi/4)); np.add.at(mez[1], i, x*vol*np.sin((pan+1)*np.pi/4))
AC = {'D': [62, 66, 69, 74], 'Bm': [62, 66, 71, 74], 'G': [62, 67, 71, 74], 'A': [61, 64, 69, 73], 'F#m': [61, 66, 69, 73]}; RA = {'D': 38, 'Bm': 35, 'G': 43, 'A': 45, 'F#m': 42}
A = 'D Bm G A D F#m G A'.split(); B = 'G A F#m Bm G A D A'.split()
MA = 'F#5 .5 A5 .5 D6 1 A5 .5 B5 .5 A5 1 F#5 .5 D5 .5 F#5 1 B5 1.5 r .5 B5 .5 A5 .5 G5 .5 B5 .5 D6 1 B5 1 A5 .5 C#6 .5 E6 1 C#6 .5 B5 .5 A5 1 F#5 .5 A5 .5 D6 1 E6 .5 F#6 .5 D6 1 C#6 .5 A5 .5 F#5 1 A5 1.5 r .5 G5 .5 B5 .5 D6 .5 B5 .5 G5 .5 A5 .5 B5 1 A5 .5 B5 .5 C#6 .5 E6 .5 D6 1 r 1'
MB = 'B5 1.5 A5 .5 G5 1 D6 1 C#6 1.5 B5 .5 A5 2 A5 1.5 G5 .5 F#5 1 C#6 1 B5 3 r 1 G5 1 B5 1 D6 1 F#6 1 E6 1.5 D6 .5 C#6 1 E6 1 D6 1 A5 1 F#5 1 A5 1 E5 .5 A5 .5 C#6 .5 E6 .5 r 2'
ESC = [n for n in range(40, 100) if (n-62) % 12 in (0, 2, 4, 5, 7, 9, 11)]
def midi(n): return int(round(69+12*np.log2(hz(n)/440)))
def melodia(txt, p0, toca, vol, pan, baja=0):
    q = txt.split(); p = p0
    for n, d in zip(q[::2], q[1::2]):
        d = float(d)
        if n != 'r': m = midi(n); m = ESC[ESC.index(m)-baja]; pon(toca(hz(m), d*P), p, vol*(1.0 if (p-p0) % 1 == 0 else .82), pan)
        p += d
for v in range(4):
    ac = B if v == 2 else A; p0 = v*32
    for c, a in enumerate(ac):
        p = p0+c*4
        for d, abajo in ((0, 1), (1, 1), (1.5, 0), (2.5, 0), (3, 1), (3.5, 0)):   # rasgueo de ukelele
            for k, n in enumerate(AC[a] if abajo else AC[a][::-1][:3]): pon(cuerda(hz(n), .85, .45 if abajo else .3), p+d+k*.022, .20 if abajo else .13, -.35)
        for d, n in ((0, 0), (1.5, 0), (2, 7), (3, 12 if c % 2 else 7)): pon(bajo(hz(RA[a]+n), .42), p+d, .40)
        for d in range(8): pon(huevo(.05 if d % 2 else .03), p+d*.5, .16 if d % 2 else .09, .4)
        for d in (0, 2): pon(bombo(), p+d, .55)
        if v: [pon(palma(), p+d, .22, .1) for d in (1, 3)]
        if v in (1, 3):
            for d in range(8): pon(marimba(hz(AC[a][(d*3) % 4]+12), .5), p+d*.5, .055, .55)
    if v == 2: melodia(MB, p0, flauta, .26, .1); melodia(MB, p0, lambda f, s: flauta(f, s), .11, -.4, 2)
    else:
        melodia(MA, p0, lambda f, s: marimba(f), .42, .15)
        if v: melodia(MA, p0, flauta, .10 if v == 1 else .17, -.15)
        if v == 3: melodia(MA, p0, lambda f, s: marimba(f), .20, -.45, 2)
guarda('musica', np.tanh(sala(mez)*1.1), 3)

# ---------------------------------------------------------------- efectos
def une(*ps):   # (sonido, segundo, volumen)
    y = np.zeros(max(int(s*SR)+x.size for x, s, _ in ps))
    for x, s, v in ps: i = int(s*SR); y[i:i+x.size] += x*v
    return y
def barre(f0, f1, s, tau, arm=.2): t = T(s); f = f0*(f1/f0)**(t/s); ph = 2*np.pi*np.cumsum(f)/SR; return cae(t, tau, .005)*np.clip((s-t)/.02, 0, 1)*(np.sin(ph)+arm*np.sin(2*ph))
def soplo(s, f0, f1, tau): t = T(s); r = rng.normal(size=t.size); a = filtra(r, f0, 'band' if isinstance(f0, list) else 'low'); b = filtra(r, f1, 'band' if isinstance(f1, list) else 'low'); k = t/s; return cae(t, tau, .02)*np.clip((s-t)/.05, 0, 1)*(a*(1-k)+b*k)
def campana(f, s=.8, tau=.22): t = T(s); return cae(t, tau, .002)*(np.sin(2*np.pi*f*t)+.4*np.exp(-t/.08)*np.sin(2*np.pi*2.76*f*t)+.2*np.exp(-t/.05)*np.sin(2*np.pi*5.4*f*t))
def arpegio(ns, d, toca=campana, v=1.): return une(*[(toca(hz(n)), i*d, v) for i, n in enumerate(ns)])
guarda('salto', une((barre(300, 720, .17, .09), 0, 1), (soplo(.14, 1800, 4200, .05), 0, .25)))
guarda('anillo', une((campana(hz('B6'), .5, .09), 0, .7), (campana(hz('E7'), .6, .16), .055, 1)))
guarda('gema', arpegio(['D6', 'F#6', 'A6', 'D7', 'F#7'], .07)); guarda('corazon', arpegio(['G5', 'B5', 'D6', 'G6', 'B6', 'D7'], .085, marimba)+0)
guarda('pieza', arpegio(['A5', 'E6'], .06, marimba)); guarda('punto', arpegio(['D5', 'A5', 'D6', 'F#6', 'A6'], .09, lambda f: une((marimba(f), 0, 1), (campana(f*2, .6, .15), 0, .3))))
guarda('pisa', une((barre(420, 110, .16, .07), 0, 1), (bombo(), 0, .8), (barre(260, 640, .16, .06), .07, .5)))
guarda('bota', une((barre(170, 900, .32, .16, .4)*(1+.35*np.sin(2*np.pi*26*T(.32))), 0, 1)))
guarda('turbo', une((soplo(.6, [500, 1200], [2200, 6000], .3), 0, 1.4), (barre(220, 1250, .5, .3, .5), 0, .35)))
guarda('golpe', une((bombo(), 0, 1), (marimba(210, .2), 0, .5)))
guarda('rompe', une(*[(cae(T(.12), .03)*filtra(rng.normal(size=T(.12).size), [400+500*rng.random(), 2500+1500*rng.random()], 'band'), d, v) for d, v in ((0, 1.6), (.03, 1), (.07, .9), (.13, .6), (.2, .4))], (bombo(), 0, .8)))
guarda('hiere', une((barre(620, 170, .30, .16, .5), 0, 1), *[(campana(hz(n), .3, .07), .05+i*.05, .3) for i, n in enumerate(['E7', 'B6', 'G6', 'E6'])]))
guarda('muere', une(*[(marimba(hz(n)), i*.16, 1) for i, n in enumerate(['A5', 'F5', 'D5', 'A4'])], (barre(400, 90, .6, .4), .5, .5)))
guarda('estrella', arpegio(['D6', 'G6', 'A6', 'D7', 'G6', 'A6', 'D7', 'A7'], .055)); guarda('brota', une((barre(120, 520, 1.1, .8, .6)*(1+.3*np.sin(2*np.pi*13*T(1.1))), 0, .7), (arpegio(['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6'], .15, marimba), .1, .8)))
gotas = [(barre(500+900*rng.random(), 1100+1500*rng.random(), .07, .03), .10+.5*rng.random(), .16+.2*rng.random()) for _ in range(14)]
guarda('chapuzon', une((soplo(.75, 3800, 700, .22), 0, 1.8), (barre(260, 90, .3, .12), 0, .8), *gotas)); guarda('nube', soplo(.35, [700, 2000], [1800, 5000], .15))
CO = [('D5', 'F#5', 'A5'), ('G5', 'B5', 'D6'), ('A5', 'C#6', 'E6'), ('D6', 'F#6', 'A6')]; fan = []
for (t0, l), c in zip(((0, .22), (.24, .22), (.48, .4), (.95, 1.5)), CO):
    for n in c: fan += [(flauta(hz(n), l), t0, .5), (marimba(hz(n), .9), t0, .7)]
    fan.append((bombo(), t0, .8))
fan += [(campana(hz(n), 1, .25), 1.1+i*.09, .25) for i, n in enumerate(['A6', 'D7', 'F#7', 'A7', 'D8'])]; guarda('meta', sala(np.tile(np.r_[une(*fan), np.zeros(SR//2)], (2, 1)), .9, .2))
n = 6*SR; r = rng.normal(size=(2, n+SR)); f = 1+.18*np.sin(2*np.pi*np.arange(n+SR)/SR*(2/6)); x = np.array([(filtra(q, [180, 1100], 'band')+.35*filtra(q, [1100, 5200], 'band'))*f for q in r])   # río en bucle
k = np.linspace(0, 1, SR); y = x[:, :n].copy(); y[:, :SR] = x[:, :SR]*np.sqrt(k)+x[:, n:]*np.sqrt(1-k); guarda('rio', y, 2)
