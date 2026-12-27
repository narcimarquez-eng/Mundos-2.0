// Malla y choques de una formación de GeoloJS (farallón, torre de granito, columnas, calzada, mesa). Solo números, sin
// Three.js: corre en js/geo/formaciones-worker.js (tests en test/formaciones.test.js).
import { formation } from '../vendor/geolojs-formas/formations/index.js';
import { finish } from '../vendor/geolojs-formas/geology.js';

export function mallaFormacion({ kind, form, semilla, lod, raiz, cajas }) {
  const f = formation({ kind, form, seed: semilla, id: 'a', lod, root: raiz });
  const m = finish(f, f.rock);
  return { positions: m.positions, normals: m.normals, colors: m.colors, indices: m.indices, cajas: cajas ? cajasDeMalla(m.positions, m.indices) : null };
}

// Cajas que siguen la silueta: altura de la roca en una rejilla y rectángulos de altura parecida. Medidas a tam = 1.
// `paso`: lado de la celda; `salto`: diferencia de altura que se junta en una misma caja
export function cajasDeMalla(p, ind, paso = 0.4, salto = 0.35) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
  const w = Math.ceil((x1 - x0) / paso), h = Math.ceil((z1 - z0) / paso), alto = new Float32Array(w * h).fill(-Infinity);
  for (let t = 0; t < ind.length; t += 3) {
    const a = ind[t] * 3, b = ind[t + 1] * 3, c = ind[t + 2] * 3;
    const ax = p[a], az = p[a + 2], ux = p[b] - ax, uz = p[b + 2] - az, vx = p[c] - ax, vz = p[c + 2] - az, det = ux * vz - uz * vx;
    if (Math.abs(det) < 1e-9) continue; // pared vertical: no tapa ninguna celda
    const i0 = Math.max(0, Math.floor((Math.min(ax, p[b], p[c]) - x0) / paso)), i1 = Math.min(w - 1, Math.floor((Math.max(ax, p[b], p[c]) - x0) / paso));
    const j0 = Math.max(0, Math.floor((Math.min(az, p[b + 2], p[c + 2]) - z0) / paso)), j1 = Math.min(h - 1, Math.floor((Math.max(az, p[b + 2], p[c + 2]) - z0) / paso));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { // el centro de la celda, dentro del triángulo
      const dx = x0 + (i + 0.5) * paso - ax, dz = z0 + (j + 0.5) * paso - az;
      const s = (dx * vz - dz * vx) / det, r = (ux * dz - uz * dx) / det;
      if (s < 0 || r < 0 || s + r > 1) continue;
      const y = p[a + 1] + s * (p[b + 1] - p[a + 1]) + r * (p[c + 1] - p[a + 1]);
      if (y > alto[j * w + i]) alto[j * w + i] = y;
    }
  }
  const nivel = Int16Array.from(alto, y => y > 0.12 ? Math.max(1, Math.round(y / salto)) : 0), cajas = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = nivel[j * w + i];
    if (!n) continue;
    let a = 1, b = 1;
    while (i + a < w && nivel[j * w + i + a] === n) a++;
    crece: for (; j + b < h; b++) for (let k = 0; k < a; k++) if (nivel[(j + b) * w + i + k] !== n) break crece;
    let suma = 0;
    for (let q = 0; q < b; q++) for (let k = 0; k < a; k++) { suma += alto[(j + q) * w + i + k]; nivel[(j + q) * w + i + k] = 0; }
    cajas.push([x0 + (i + a / 2) * paso, z0 + (j + b / 2) * paso, a * paso / 2, b * paso / 2, suma / (a * b)]);
  }
  return cajas; // [x, z, media anchura, medio fondo, altura]
}
