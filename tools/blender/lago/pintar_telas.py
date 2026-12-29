"""Pinta los ocho lienzos de la tintorera (telas.png) y saca el tejido gris del lino de Poly Haven.
uso: python3 pintar_telas.py <carpeta con rough_linen_*_1k.jpg> <salida>"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageFilter
SAL = pathlib.Path(sys.argv[2]); E = pathlib.Path(sys.argv[1]); r = np.random.default_rng(41)
g = np.asarray(Image.open(E / "rough_linen_diff_1k.jpg").convert("L")).astype(float); suave = np.asarray(Image.fromarray(g.astype("uint8")).filter(ImageFilter.GaussianBlur(40))).astype(float)
Image.fromarray(np.clip((g / suave - 1) * 1.6 * 128 + 178, 0, 255).astype("uint8")).convert("RGB").save(SAL / "lino_diff.jpg", quality=88)
for a, b in (("nor_gl", "nor"),): Image.open(E / f"rough_linen_{a}_1k.jpg").save(SAL / f"lino_{b}.jpg", quality=88)
W, H, SS = 128, 1024, 2; w, h = W * SS, H * SS
def ruido(fx, fy):
    q = r.random((fy + 2, fx + 2)); return np.asarray(Image.fromarray((q * 255).astype("uint8")).resize((w, h), Image.BICUBIC)).astype(float) / 255
def nubes(k): return sum(ruido(k * 2 ** i, k * 3 * 2 ** i) / 2 ** i for i in range(4)) / 1.875
x, y = np.meshgrid(np.arange(w) / w, np.arange(h) / h); c = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)]) / 255.
sm = lambda a, b, t: (lambda q: q * q * (3 - 2 * q))(np.clip((t - a) / (b - a), 0, 1))
def mezcla(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
crudo = c("cdbd9b"); T = []
def base(col, hondo): return mezcla(np.broadcast_to(col, (h, w, 3)) * 1.0, np.broadcast_to(hondo, (h, w, 3)) * 1.0, sm(.30, .75, nubes(3)))
def greca(img, y0, alto, col, tipo):
    v = (y - y0) / alto; d = (v > 0) & (v < 1); u = (x * 7) % 1
    dib = {"rombos": abs(u - .5) + abs(v - .5) < .38, "dientes": v < abs(u - .5) * 1.7 + .1, "listas": ((v * 3) % 1) < .55}[tipo]
    img[d & dib] = img[d & dib] * .15 + col * .85; return img
a, b = base(c("8c1f1c"), c("5f1013")), base(c("d9892a"), c("a8590f")); T.append(greca(greca(a, .80, .035, c("d8a848"), "rombos"), .845, .012, c("d8a848"), "listas")); 
T.append(mezcla(b, crudo * np.ones_like(b), sm(.50, .62, y + .05 * nubes(5)) * .85))                               # solo se mojó media tela
v = base(c("3f7a3c"), c("22502c")); T.append(greca(v, .88, .05, c("d9d0a0"), "dientes"))
z = base(c("24468f"), c("142a5e")); an = np.hypot((x - .5) * 1.1, ((y * 7.4) % 1 - .5) * 1.1) + .04 * nubes(9); T.append(mezcla(z, crudo * np.ones_like(z), (sm(.05, 0, abs(an - .30)) + sm(.045, 0, abs(an - .14))) * .75))   # reserva atada: aros
p = base(c("6a3a86"), c("41205c")); T.append(mezcla(p, c("b98fc0") * np.ones_like(p), sm(.25, .95, 1 - y) * .55))
a = base(c("a5362a"), c("7a1d1c")); T.append(mezcla(a, crudo * np.ones_like(a), ((x * 5 % 1) < .16) * .7))                   # listado
z = base(c("3f6fae"), c("264f86")); T.append(mezcla(z, c("162a55") * np.ones_like(z), sm(.35, .95, y + .06 * nubes(6)) * .9))
b = base(c("d9a441"), c("b87e22")); T.append(greca(greca(b, .80, .05, c("7a1d1c"), "rombos"), .865, .02, c("7a1d1c"), "listas"))
O = np.zeros((h, w * 8, 4))
for i, t in enumerate(T):
    t = t * (.90 + .20 * nubes(7))[..., None]
    borde = np.minimum(np.minimum(x, 1 - x) * .92, y * 2.3); costura = (abs(borde - .024) < .003) & (((y * 260 + x * 100) % 1) < .6)
    t = t * (1 - .30 * sm(.027, .020, borde))[..., None]; t[costura] = t[costura] * .5 + crudo * .4            # dobladillo y puntadas
    t = mezcla(t, t * .62, sm(.90, .99, y + .03 * nubes(8)))                                                 # aún gotea por abajo
    fino = r.random(w // 4).repeat(4)[None, :]; al = (y < .985 - .012 * fino) | (((x * 42 + .3 * nubes(12)) % 1 < .55) & (y < .985 + .015 * fino))      # flecos
    O[:, i * w:(i + 1) * w, :3] = t; O[:, i * w:(i + 1) * w, 3] = al
Image.fromarray((np.clip(O, 0, 1) * 255).astype("uint8")).resize((1024, 1024), Image.LANCZOS).save(SAL / "telas.png", optimize=True)
