// La pista y las reglas de «Manuel en la nieve», sin Three.js ni página: por dónde baja, qué hay en ella y qué se gana.
// Todo se mide sobre la pista: s = metros desde la salida, u = metros a la derecha del centro.
export const CLAVE = 'nieve-drako';
export const ANCHO = 7; // m a cada lado del centro
const PUNTOS = [[0, -290], [4, -245], [62, -190], [58, -120], [-30, -75], [-88, -15], [-50, 50], [40, 82], [84, 140], [34, 196], [0, 240], [0, 296]];

// Curva suave por los puntos, medida cada metro
function trazar() {
  const crudo = [], P = [PUNTOS[0], ...PUNTOS, PUNTOS.at(-1)];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 60; k++) {
    const t = k / 60, [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    crudo.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  crudo.push(PUNTOS.at(-1));
  const res = [crudo[0]]; let falta = 1;
  for (let i = 1; i < crudo.length; i++) {
    let [x, z] = crudo[i - 1]; const [bx, bz] = crudo[i]; let d = Math.hypot(bx - x, bz - z);
    while (d >= falta) { x += (bx - x) * falta / d; z += (bz - z) * falta / d; res.push([x, z]); d -= falta; falta = 1; }
    falta -= d;
  }
  return res;
}
export const TRAZA = trazar();
export const LARGO = TRAZA.length - 1, META = LARGO - 42;

// Punto de la pista: { x, z, rumbo }. El rumbo es el de avance (como Drako: 0 mira a +z)
export function enPista(s, u = 0) {
  const c = Math.max(0, Math.min(LARGO - 0.001, s)), i = Math.floor(c), f = c - i, a = TRAZA[i], b = TRAZA[i + 1];
  const p = TRAZA[Math.max(0, i - 4)], q = TRAZA[Math.min(LARGO, i + 4)], p2 = TRAZA[Math.max(0, i - 3)], q2 = TRAZA[Math.min(LARGO, i + 5)];
  const tx = (q[0] - p[0]) * (1 - f) + (q2[0] - p2[0]) * f, tz = (q[1] - p[1]) * (1 - f) + (q2[1] - p2[1]) * f, l = Math.hypot(tx, tz);
  return { x: a[0] + (b[0] - a[0]) * f - tz / l * u, z: a[1] + (b[1] - a[1]) * f + tx / l * u, rumbo: Math.atan2(tx, tz) };
}

// Cota del centro de la pista: salida y meta llanas, y lomas suaves en medio
export function cota(s) {
  const a = 24, b = META - 30, t = Math.max(0, Math.min(1, (s - a) / (b - a))), suave = t - Math.sin(2 * Math.PI * t) / (2 * Math.PI) * 0.35;
  return 14 + 104 * (1 - suave) + Math.sin(s / 17) * 0.45 * Math.sin(Math.PI * t);
}

// Rampas: s de inicio, u del centro, ancho, largo, alto y empuje hacia arriba (m/s)
export const RAMPAS = [
  { s: 78, u: 0, ancho: 6, largo: 7, alto: 1.2, imp: 7 }, { s: 196, u: -2.5, ancho: 6, largo: 7, alto: 1.4, imp: 8 }, { s: 306, u: 2, ancho: 6, largo: 8, alto: 1.6, imp: 8.5 },
  { s: 402, u: -2, ancho: 6, largo: 7, alto: 1.4, imp: 8 }, { s: 500, u: 2, ancho: 6, largo: 8, alto: 1.6, imp: 8.5 }, { s: 640, u: 0, ancho: 9, largo: 9, alto: 2, imp: 10 }, { s: 728, u: 0, ancho: 7, largo: 7, alto: 1.4, imp: 8 }
];
// Barandillas para deslizarse por encima
export const BARANDAS = [{ s: 136, u: 2.5, largo: 16 }, { s: 252, u: -2.5, largo: 18 }, { s: 356, u: 2.5, largo: 16 }, { s: 452, u: -2.5, largo: 18 }, { s: 566, u: 0, largo: 22 }];
export const ALTO_BARANDA = 0.6;

const fila = (s, u, n, alt = 0.7, du = 0, paso = 5) => Array.from({ length: n }, (_, i) => ({ s: s + i * paso, u: u + du * i, alt }));
export const HUESOS = [
  ...fila(34, -2, 4, 0.7, 1.2), ...fila(94, 0, 2, 2.8), ...fila(138, 2.5, 3, 1.4, 0, 6), ...fila(170, 3, 3, 0.7, -1.6), ...fila(212, -2.5, 2, 3), ...fila(256, -2.5, 3, 1.4, 0, 6),
  ...fila(286, -3, 3, 0.7, 1.6), ...fila(323, 2, 2, 3.2), ...fila(358, 2.5, 3, 1.4, 0, 6), ...fila(418, -2, 2, 3), ...fila(455, -2.5, 3, 1.4, 0, 6), ...fila(517, 2, 2, 3.2),
  ...fila(540, 3, 3, 0.7, -1), ...fila(570, 0, 3, 1.4, 0, 7), ...fila(660, 0, 2, 4), ...fila(696, -2, 4, 0.7, 1.3), ...fila(744, 0, 2, 3)
];
export const MUNECOS = [[60, 4], [118, -3.5], [184, -4], [240, 4], [296, 4.5], [340, -4], [388, 3.5], [440, 3], [486, -4], [534, -4], [606, 3.5], [622, -3.5], [716, -4], [718, 4]].map(([s, u]) => ({ s, u }));
export const PIDE = { huesos: 24, trucos: 8 };

// Estrellas de una bajada: llegar, los huesos y los trucos
export const estrellas = r => [true, r.huesos >= PIDE.huesos, r.trucos >= PIDE.trucos];
export function leerPartida(texto) {
  let d = null; try { d = JSON.parse(texto || 'null'); } catch (e) { /* guardado roto: se empieza de nuevo */ }
  d = d && typeof d === 'object' ? d : {}; const n = v => (Number.isInteger(v) && v > 0 ? v : 0);
  const e = [0, 1, 2].map(i => Array.isArray(d.estrellas) && d.estrellas[i] === true);
  return { estrellas: e, bajadas: n(d.bajadas), huesos: Math.min(n(d.huesos), HUESOS.length), trucos: n(d.trucos), fin: e.every(Boolean) };
}
// Suma una bajada: las estrellas ganadas no se pierden
export function sumar(p, r) {
  const e = estrellas(r).map((v, i) => v || p.estrellas[i]);
  return { estrellas: e, bajadas: p.bajadas + 1, huesos: Math.max(p.huesos, r.huesos), trucos: Math.max(p.trucos, r.trucos), fin: e.every(Boolean) };
}
