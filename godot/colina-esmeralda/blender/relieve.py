"""Forma del valle: altura del terreno, camino y pared del fondo. Lo comparten los modelos y la siembra."""
import numpy as np
from scipy.interpolate import splprep, splev
from scipy.spatial import cKDTree
X0, X1, Z0, Z1 = -46., 138., -42., 12.   # si cambia, también en comun.gdshaderinc y montaje.gd
FX = 7.5                     # x de la cascada
POZA = (6.4, -27.6, 9.0)     # centro y radio
NIVEL = .10                 # altura del agua
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
RIOS = [(27.4, 1.15, -.55, -10.), (68., 4.8, -.35, -12.), (94.5, 4.3, -3.6, -14.)]   # centro x en el camino, medio ancho, nivel, z del salto de agua
def desnivel(x): return 5.*ss(48, 58, x)-8.*ss(75.4, 88.2, x)+2.2*ss(100, 106, x)+.35*np.sin(x*.9)*ss(49, 52, x)*ss(58, 55, x)
def eje_rio(r, z): return r[0]+1.1*np.sin(z*.33)*ss(1.8, 5.5, np.abs(z))
def baja(z): return -.062*np.clip(z-2.4, 0, None)**1.75   # lo que cae el terreno hacia la cámara
def ancho_rio(r, z): return np.where(z > r[3], r[1]+(r[1] > 2)*.36*np.clip(z-2.5, 0, None), r[1]*.42)   # los grandes se abren hacia la cámara
def dist_rios(x, z): return np.min([np.abs(x-eje_rio(r, z))-ancho_rio(r, z)+30*(z < -37) for r in RIOS], 0)
_c = np.array([(-30, 9), (-20, 6.4), (-13, 4.7), (-8, 3.2), (-3.8, 1.5), (0, .3), (4, -.65), (8.2, -2.2), (10.4, -5.4), (8.2, -8.9), (3.0, -10.8), (-1.4, -13.0), (-.9, -16.4), (2.2, -18.6)], float)
_t, _ = splprep(_c.T, s=0, k=3); CAMINO = np.array(splev(np.linspace(0, 1, 1600), _t)).T; 
_a = [CAMINO[np.argmin(abs(CAMINO[:900, 0]-q))] for q in (2., 3.5, 5., 6.2)]   # el ramal de juego sale del camino y sigue a la derecha
_t3, _ = splprep(np.array([*_a, (9.5, -1.3), (13, -.5), (18.4, .3), (24, .1), (30, -.7), (36, -.6), (42, .2), (48, .1), (56, -.4), (64, .3), (74, .1), (82, -.5), (90, .2), (100, 0), (108, -.6), (118, -2.5), (128, -6), (138, -10)], float).T, s=0, k=3)
RAMAL = np.array(splev(np.linspace(0, 1, 4600), _t3)).T; _k = cKDTree(np.r_[CAMINO, RAMAL])
_r = np.array([(4, -26), (-4, -23.0), (-11, -20.2), (-19, -20.5), (-30, -18), (-46, -16)], float)
_t2, _ = splprep(_r.T, s=0, k=3); RIO = np.array(splev(np.linspace(0, 1, 600), _t2)).T; _kr = cKDTree(RIO)
def _d(k, x, z): d, i = k.query(np.c_[np.ravel(x), np.ravel(z)]); return d.reshape(np.shape(x)), i.reshape(np.shape(x))
def ondas(x, z): return .16*np.sin(x*.42+1.3)*np.cos(z*.37)+.10*np.sin(x*.9+z*.6)+.05*np.sin(x*1.9-z*1.4+2)
def base(x, z):
    h = ondas(x, z)*ss(1.2, 4, np.abs(z)+np.abs(x)*.02+.6)
    h = h+.55*ss(-3, -14, z)                                         # el valle sube hacia el fondo
    h = h-.062*np.clip(z-2.4, 0, None)**1.75                         # y baja hacia la cámara
    lado = ss(10, 30, np.abs(x-1.5-(-z)*.12)); h = h+lado*ss(1, -20, z)*(8.5+1.2*np.sin(x*.3+z*.2))
    h = h+1.1*np.exp(-(((x+9)/4.5)**2+((z+7.5)/3.2)**2))+.9*np.exp(-(((x-15)/4.5)**2+((z+8)/4)**2))
    for cx, a in ((18.4, 1.5), (42.4, 1.5)): h = h+a*np.exp(-(((x-cx)/3.4)**2+((z+4.4)/2.2)**2))   # loma de la que nace cada loop
    return h+desnivel(x)*ss(-27, -11, z)
_hc = None
def altura(x, z, rios=True):
    global _hc
    if _hc is None:
        from scipy.ndimage import gaussian_filter1d
        _hc = np.r_[gaussian_filter1d(base(CAMINO[:, 0], CAMINO[:, 1]), 45, mode='nearest'), gaussian_filter1d(base(RAMAL[:, 0], RAMAL[:, 1]), 50, mode='nearest')]
    d, i = _d(_k, x, z); h = base(x, z); m = ss(2.6, .9, d); h = h*(1-m)+(_hc[i]-.07*ss(1.15, .7, d))*m
    dr, _ = _d(_kr, x, z); dp = np.hypot((x-POZA[0]), (z-POZA[1])*1.15)-POZA[2]
    ag = np.minimum(dr-1.5, dp); f = ss(2.2, -1.4, ag); h = h*(1-f)+(NIVEL-.9)*f
    for r in RIOS if rios else []:   # cauces: abajo, tajo de paredes casi verticales; por encima del salto, un arroyo
        ag = np.abs(x-eje_rio(r, z))-ancho_rio(r, z); f = ss(.35, -.25, ag); cab = ss(r[3]-.8, r[3]+.1, z)
        h = h-.30*f*(1-cab)*(z > -37); h = h*(1-f*cab)+np.minimum(h, r[2]+baja(z)-1.1)*f*cab
    return h
def mascara_camino(x, z):
    d, _ = _d(_k, x, z); n = .10*np.sin(x*2.1+z*1.3)+.07*np.sin(x*4.7-z*3.9)+.05*np.sin(x*9.1+z*8.3)
    return ss(1.22, .92, d+n)
def dist_camino(x, z): return _d(_k, x, z)[0]
def dist_agua(x, z): return np.minimum(dist_rios(x, z), np.minimum(_d(_kr, x, z)[0]-1.5, np.hypot(x-POZA[0], (z-POZA[1])*1.15)-POZA[2]))
def plano_pared(u): return -39.5+5.5*ss(14, 48, np.abs(u-4))**1.2*2.2+1.3*np.sin(u*.21)-2.2*np.exp(-((u-FX)/5.)**2)
def alto_pared(u): return 7.6+5.0*ss(-6, 6, u)+4.5*ss(12, 26, u)+6.0*ss(-16, -34, u)+1.1*np.sin(u*.27)+.8*np.sin(u*.61+1)
def z_juego(x):
    """z del camino por el que se juega: el de siempre hasta x=5 y luego el ramal."""
    c = CAMINO[(CAMINO[:, 0] < 5) & (np.arange(len(CAMINO)) < 900)]; r = RAMAL[RAMAL[:, 0] >= 5]; q = np.r_[c, r]; return np.interp(x, q[:, 0], q[:, 1])
def y_juego(x, rios=True): x = np.atleast_1d(np.asarray(x, float)); return altura(x, z_juego(x), rios)
import os as _os
SAL = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))+('/niveles/'+_os.environ['NIVEL']+'/' if _os.environ.get('NIVEL') else '/modelos/')   # adónde va lo propio del nivel
if _os.environ.get('NIVEL'): import relieve_nivel; relieve_nivel.pon(globals(), _os.environ['NIVEL'])
