// Relieve desde una imagen de alturas (blanco = alto, negro = bajo): la convierte en una zona `heightmap` normal de
// WorldAPI, con las cotas dentro del Blueprint, así que el mundo guardado ya no necesita la imagen.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);

/**
 * Píxeles RGBA → { mode: 'heightmap', heights, … }.
 * o: min y max (m, cotas del negro y del blanco), cells (columnas del lado mayor), invert, smooth (pasadas), pos, size, soft
 */
export function zonaDeImagen({ data, width, height }, o = {}) {
  if (!(width >= 2 && height >= 2)) throw new Error('La imagen de alturas es demasiado pequeña.');
  const min = num(o.min, 0), max = num(o.max, 60), lado = clamp(Math.round(num(o.cells, 129)), 8, 257);
  const k = Math.min(1, (lado - 1) / (Math.max(width, height) - 1));
  const nc = Math.max(2, Math.round((width - 1) * k) + 1), nf = Math.max(2, Math.round((height - 1) * k) + 1);
  // Cada celda es la media de los píxeles que cubre: afina los 256 niveles de gris y quita escalones
  const V = new Float32Array(nc * nf), W = new Float32Array(nc * nf);
  const px = width / nc, pz = height / nf;
  for (let j = 0; j < nf; j++) for (let i = 0; i < nc; i++) {
    let s = 0, a = 0, n = 0;
    for (let q = Math.floor(j * pz); q < Math.max(Math.floor(j * pz) + 1, Math.floor((j + 1) * pz)); q++) for (let p = Math.floor(i * px); p < Math.max(Math.floor(i * px) + 1, Math.floor((i + 1) * px)); p++) {
      const c = (q * width + p) * 4, al = data[c + 3] / 255;
      s += (0.2126 * data[c] + 0.7152 * data[c + 1] + 0.0722 * data[c + 2]) / 255 * al; a += al; n++;
    }
    V[j * nc + i] = a ? s / a : 0; W[j * nc + i] = a / n; // zonas transparentes: no se toca el terreno
  }
  let G = V;
  for (let v = clamp(Math.round(num(o.smooth, 1)), 0, 8); v > 0; v--) {
    const N = new Float32Array(G.length);
    for (let j = 0; j < nf; j++) for (let i = 0; i < nc; i++) {
      let s = 0, w = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= nc || z >= nf) continue;
        const f = (a ? 1 : 2) * (b ? 1 : 2) * W[z * nc + x]; s += G[z * nc + x] * f; w += f;
      }
      N[j * nc + i] = w ? s / w : G[j * nc + i];
    }
    G = N;
  }
  const heights = [];
  for (let j = 0; j < nf; j++) heights.push(Array.from({ length: nc }, (_, i) => W[j * nc + i] < 0.5 ? null : Math.round((min + (max - min) * (o.invert ? 1 - G[j * nc + i] : G[j * nc + i])) * 100) / 100));
  const zona = { mode: 'heightmap', heights };
  for (const c of ['pos', 'size', 'soft']) if (o[c] != null) zona[c] = o[c];
  return zona;
}

/** Lee src (ruta o URL, data URL, File/Blob, <img> o canvas) y devuelve sus píxeles. Solo en el navegador. */
export async function leerImagen(src) {
  if (typeof document === 'undefined') throw new Error('loadHeightImage necesita un navegador.');
  let img = src, url = null;
  if (typeof src === 'string' || (typeof Blob !== 'undefined' && src instanceof Blob)) {
    img = new Image();
    if (typeof src === 'string') { if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous'; } else url = URL.createObjectURL(src);
    img.src = url || src;
    try { await img.decode(); } catch (_) { throw new Error('No se pudo leer la imagen de alturas (formato no admitido, ruta incorrecta o servidor sin permiso CORS).'); } finally { if (url) URL.revokeObjectURL(url); }
  }
  const w = img && (img.naturalWidth || img.width), h = img && (img.naturalHeight || img.height);
  if (!w || !h) throw new Error('loadHeightImage: pasa una ruta, un data URL, un archivo o un canvas.');
  const k = Math.min(1, 1024 / Math.max(w, h)), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(h * k));
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cv.width, cv.height);
  return g.getImageData(0, 0, cv.width, cv.height);
}
