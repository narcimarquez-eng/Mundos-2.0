"""Pasa las fotos del repositorio por un filtro pictórico (Kuwahara) y ajusta tono y saturación,
para que casen con el acabado estilizado de los personajes. También pinta la tela, las flores y las máscaras."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import uniform_filter, gaussian_filter, zoom
AQ = os.path.dirname(os.path.abspath(__file__)); PROY = os.path.dirname(AQ); REPO = os.path.dirname(os.path.dirname(PROY))
OUT = PROY + '/texturas/'; T = REPO + '/assets/texturas/'; R = REPO + '/assets/rocas/'; A = REPO + '/assets/arboles/'

def kuwahara(a, r):
    """a: HxWx3 0-1. Ventanas envolventes, para que siga siendo repetible."""
    lum = a @ np.array([.3, .59, .11]); n = r + 1; mejor = np.full(lum.shape, 9.); sal = a.copy()
    m = np.stack([uniform_filter(a[..., i], n, mode='wrap') for i in range(3)], -1)
    ml = uniform_filter(lum, n, mode='wrap'); v = uniform_filter(lum**2, n, mode='wrap') - ml**2
    h = r // 2
    for dy in (-h, h):
        for dx in (-h, h):
            vv = np.roll(v, (dy, dx), (0, 1)); k = vv < mejor
            mejor[k] = vv[k]; sal[k] = np.roll(m, (dy, dx), (0, 1))[k]
    return sal

def tono(a, media=None, sat=1., contraste=1.):
    l = (a @ np.array([.3, .59, .11]))[..., None]; a = l + (a - l) * sat
    mu = a.mean((0, 1)); a = (a - mu) * contraste + (np.array(media) if media is not None else mu)
    return np.clip(a, 0, 1)

def lee(p, t): return np.asarray(Image.open(p).convert('RGB').resize((t, t), Image.LANCZOS)) / 255.
def guarda(a, n, **k): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(OUT + n, quality=90, **k)
def aplana(a):  # quita manchas grandes que delatan la repetición
    b = np.stack([gaussian_filter(a[..., i], a.shape[0] / 7, mode='wrap') for i in range(3)], -1)
    return a - b + a.mean((0, 1))

for ent, sal, t, r, med, sat, con in [
    (T + 'hierba/t01.jpg', 'cesped.jpg', 512, 5, (.30, .50, .13), 1.1, .8),
    (T + 'terreno_hd/tierra.jpg', 'camino.jpg', 1024, 6, (.80, .64, .43), .7, .95),
    (R + 'gris.jpg', 'roca.jpg', 1024, 8, (.60, .57, .55), 1.0, .72),
    (R + 'musgo.jpg', 'musgo.jpg', 512, 6, (.34, .47, .14), 1.1, .7),
    (T + 'pbr/castle_brick_02_red/diff.jpg', 'ladrillo.jpg', 512, 6, (.74, .36, .22), 1.15, .6),
    (T + 'madera/t01.jpg', 'madera.jpg', 512, 5, (.62, .42, .25), 1.1, .8),
    (A + 'bark/oak_color_1k.jpg', 'corteza.jpg', 512, 5, (.46, .34, .25), .8, .9),
]:
    guarda(tono(kuwahara(aplana(lee(ent, t)), r), med, sat, con), sal)
for ent, sal, t in [(R + 'gris_n.jpg', 'roca_n.jpg', 1024), (T + 'terreno_hd/tierra_n.jpg', 'camino_n.jpg', 512),
                    (T + 'pbr/castle_brick_02_red/nor.jpg', 'ladrillo_n.jpg', 512), (A + 'bark/oak_normal_1k.jpg', 'corteza_n.jpg', 512),
                    (REPO + '/assets/agua/waternormals.jpg', 'agua_n.jpg', 512)]:
    a = lee(ent, t); a = np.stack([gaussian_filter(a[..., i], 1.0, mode='wrap') for i in range(3)], -1); guarda(a, sal)

def hoja(ent, sal, t, r, media, sat, caja=None):
    im = Image.open(ent).convert('RGBA')
    if caja: im = im.crop([int(c * s) for c, s in zip(caja, (im.width, im.height) * 2)])
    a = np.asarray(im.resize((t, t), Image.LANCZOS)) / 255.; al = a[..., 3]; c = a[..., :3]; k = al > .5
    w = gaussian_filter(al, 10)[..., None] + 1e-4   # el color sangra fuera del recorte: sin halos
    fondo = np.stack([gaussian_filter(c[..., i] * al, 10) for i in range(3)], -1) / w
    c = np.where(k[..., None], c, fondo); c = kuwahara(c, r)
    l = (c @ np.array([.3, .59, .11]))[..., None]; c = l + (c - l) * sat
    c = (c - c[k].mean(0)) * .85 + np.array(media)
    Image.fromarray((np.clip(np.dstack([c, al]), 0, 1) * 255).astype('uint8')).save(OUT + sal)
hoja(A + 'leaves/oak_color.png', 'hoja_roble.png', 512, 4, (.45, .66, .20), 1.0)
hoja(A + 'leaves/ash_color.png', 'hoja_fresno.png', 512, 4, (.36, .60, .20), 1.0)
hoja(T + 'musgo/hiedra_colgante.webp', 'hiedra.png', 512, 4, (.30, .50, .15), 1.1)

rng = np.random.default_rng(4)
# Ramo de cerezo
S = 1024; im = Image.new('RGBA', (S, S)); d = ImageDraw.Draw(im)
for _ in range(26):
    x, y = S/2 + rng.normal(0, 90, 2); d.line([(S/2, S*.95), (S/2 + (x-S/2)*.4, S*.6), (x, y)], fill=(96, 62, 58, 255), width=7)
for i in range(120):
    an, ra = rng.uniform(0, 6.28), S * .40 * np.sqrt(rng.uniform(0, 1)); x, y = S/2 + np.cos(an)*ra, S*.47 + np.sin(an)*ra
    if i % 6 == 0:
        d.ellipse([x-26, y-13, x+26, y+13], fill=(150, 178, 92, 255)); continue
    q = rng.uniform(34, 56); a0 = rng.uniform(0, 6.28); k = rng.uniform(.84, 1.) * (.86 + .14 * i / 120)
    ap = rng.uniform(.6, 1.)
    for j in range(5):
        a1 = a0 + j * 1.2566
        cx, cy = x + np.cos(a1)*q*.62, y + np.sin(a1)*q*.62*ap
        for f, c in ((.56, (246, 160, 188)), (.46, (255, 192, 212)), (.26, (255, 216, 228))):
            d.ellipse([cx-q*f, cy-q*f*ap, cx+q*f, cy+q*f*ap], fill=tuple(int(v*k) for v in c) + (255,))
    d.ellipse([x-q*.2, y-q*.2, x+q*.2, y+q*.2], fill=(226, 92, 132, 255))
    for j in range(5):
        a1 = a0 + .6 + j*1.2566; d.ellipse([x+np.cos(a1)*q*.3-4, y+np.sin(a1)*q*.3-4, x+np.cos(a1)*q*.3+4, y+np.sin(a1)*q*.3+4], fill=(255, 226, 120, 255))
im = im.resize((512, 512), Image.LANCZOS); im.save('/tmp/ramo.png'); hoja('/tmp/ramo.png', 'flor_cerezo.png', 512, 2, (.97, .66, .77), 1.1)

# Tela de la bandera: azul con estrella dorada, ribete y trama
W, H = 1024, 680; im = Image.new('RGB', (W, H), (28, 92, 196)); d = ImageDraw.Draw(im)
def estrella(d, x, y, r, c, k=.46):
    d.polygon([(x + np.sin(i*np.pi/5) * r*(1 if i % 2 == 0 else k), y - np.cos(i*np.pi/5) * r*(1 if i % 2 == 0 else k)) for i in range(10)], fill=c)
d.rectangle([0, 0, W, 46], fill=(246, 196, 66)); d.rectangle([0, H-46, W, H], fill=(246, 196, 66)); d.rectangle([W-46, 0, W, H], fill=(246, 196, 66))
d.ellipse([W*.47-218, H/2-218, W*.47+218, H/2+218], fill=(244, 240, 226)); d.ellipse([W*.47-196, H/2-196, W*.47+196, H/2+196], fill=(22, 74, 170))
estrella(d, W*.47, H/2+10, 176, (255, 208, 74)); estrella(d, W*.47, H/2+10, 120, (255, 226, 128))
a = np.asarray(im.filter(ImageFilter.GaussianBlur(1))) / 255.; y, x = np.mgrid[0:H, 0:W]
trama = .5 + .25*np.sin(x*1.05)*np.sign(np.sin(y*.52)) + .25*np.sin(y*1.05)*np.sign(np.sin(x*.52))
man = gaussian_filter(rng.normal(0, 1, (H, W)), 30); man /= man.std()
cos = np.ones((H, W)); cos[(abs(y-56) < 2) | (abs(y-H+56) < 2)] = np.where((x[(abs(y-56) < 2) | (abs(y-H+56) < 2)] // 14) % 2, .55, 1)
guarda(a * (.88 + .16*trama + .035*man)[..., None] * cos[..., None], 'tela.jpg')
# Cielo del repositorio, pintado
c = np.asarray(Image.open(REPO + '/assets/cielos/dia.webp').convert('RGB')) / 255.
guarda(tono(kuwahara(c, 6), None, 1.25, 1.02), 'cielo.jpg')
