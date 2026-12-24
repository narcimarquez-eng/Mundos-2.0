// Huesos de las mazmorras: esqueletos en postura y montones sueltos. Las mallas están en huesos-datos.js (salen de
// tools/mazmorras/hornear-huesos.mjs). Geometría pura, sin Three.js: escribe en un Taller (piezas.js).
import { HUESOS, PASO_HUESO } from './huesos-datos.js';

const ya = {}, bytes = t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u; };
function modelo(k) {
  if (ya[k]) return ya[k]; const [n, m, d] = HUESOS[k], u = bytes(d), b = u.buffer, q = n * 6 + m * 2;
  return (ya[k] = { n, pos: Float32Array.from(new Int16Array(b, 0, n * 3), v => v * PASO_HUESO), idx: new Uint16Array(b, n * 6, m), nor: Float32Array.from(new Int8Array(b, q, n * 3), v => v / 127), ao: Float32Array.from(new Uint8Array(b, q + n * 3, n), v => v / 255) });
}
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], resta = (a, b) => a.map((v, i) => v - b[i]), suma = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);

// Color de hueso viejo: marfil tostado, distinto en cada resto. Se pinta con el material 4 (la cuarta cifra es su sombra)
export const tonoHueso = rnd => { const k = 0.86 + rnd() * 0.24, v = rnd(); return [0.47 * k, (0.36 + v * 0.012) * k, (0.215 + v * 0.03) * k]; };

// Pone un modelo con sus ejes: `Y` hacia dónde crece y `Z` hacia dónde mira. `e`: escala [x, y, z] (x negativa: el del otro lado)
function poner(T, k, o, Y, Z, c, e = [1, 1, 1]) {
  const m = modelo(k), y = norm(Y), x = norm(cruz(y, Z)), z = cruz(x, y), b = T.n, al = e[0] < 0;
  for (let i = 0; i < m.n; i++) {
    const a = m.pos[i * 3] * e[0], h = m.pos[i * 3 + 1] * e[1], d = m.pos[i * 3 + 2] * e[2], p = [0, 1, 2].map(j => o[j] + x[j] * a + y[j] * h + z[j] * d);
    const na = m.nor[i * 3] * Math.sign(e[0]), nh = m.nor[i * 3 + 1], nd = m.nor[i * 3 + 2]; T.color = [...c, m.ao[i], 4];
    T.vert(p, [0, 1, 2].map(j => x[j] * na + y[j] * nh + z[j] * nd), a * 2.3 + d * 1.7 + o[0] * 3, h * 2.1 + d * 1.1 + o[2] * 3);
  }
  for (let i = 0; i < m.idx.length; i += 3) T.idx.push(b + m.idx[i], b + m.idx[i + (al ? 2 : 1)], b + m.idx[i + (al ? 1 : 2)]);
}
const entre = (T, k, A, B, Z, c, g = 1) => { const d = resta(B, A), l = Math.hypot(...d); poner(T, k, A, d, Z, c, [g, l, g]); };

// Un brazo o una pierna: huesos entre sus articulaciones
function brazo(T, H, C, M, dedos, palma, c, s, u) { // hombro, codo, muñeca
  entre(T, 'largo', C, H, u, c, 0.92); const w = norm(cruz(resta(M, C), u)); for (const k of [-1, 1]) entre(T, 'fino', suma(C, w, 0.011 * k), suma(M, w, 0.013 * k), u, c, 0.95);
  poner(T, 'mano', M, dedos.map(v => -v), palma, c, [s, 1, 1]);
}
function pierna(T, H, R, P, punta, c, dentro) { // cadera, rodilla, tobillo; `dentro`: hacia la otra pierna
  const y = norm(resta(H, R)); poner(T, 'femur', R, y, cruz(dentro, y), c, [1, Math.hypot(...resta(H, R)), 1]);
  const d = norm(resta(R, P)), f = norm(cruz(dentro, d)); entre(T, 'largo', P, R, f, c, 1.08); entre(T, 'fino', suma(P, dentro, -0.024), suma(suma(R, dentro, -0.022), d, -0.035), f, c);
  poner(T, 'pie', suma(P, d, -0.022), cruz(punta, norm(cruz(d, punta))), punta, c);
}
// Tronco: pelvis, columna con costillas, cuello, cráneo y mandíbula. `cara`: hacia dónde mira; `abre`: boca abierta (radianes)
function tronco(T, o, Y, Z, cuello, Yc, cara, abre, c) {
  Y = norm(Y); const X = norm(cruz(Y, Z)), F = cruz(X, Y), en = (x, y, z) => [0, 1, 2].map(i => o[i] + X[i] * x + Y[i] * y + F[i] * z);
  poner(T, 'torax', o, Y, F, c);
  const base = en(0, 0.495, -0.05), nuca = suma(base, norm(cuello), 0.1); poner(T, 'cuello', base, cuello, F, c);
  const y = norm(Yc), x = norm(cruz(y, cara)), z = cruz(x, y), cr = [0, 1, 2].map(i => nuca[i] - y[i] * 0.03 + z[i] * 0.035); poner(T, 'craneo', cr, y, z, c);
  // la mandíbula gira alrededor de su articulación (y = 0,042, z = −0,008 del cráneo)
  const co = Math.cos(abre), si = Math.sin(abre), y2 = y.map((v, i) => v * co + z[i] * si), z2 = z.map((v, i) => v * co - y[i] * si), gozne = [0, 1, 2].map(i => cr[i] + y[i] * 0.042 - z[i] * 0.008); poner(T, 'mandibula', [0, 1, 2].map(i => gozne[i] - y2[i] * 0.042 + z2[i] * 0.008), y2, z2, c);
  for (const s of [-1, 1]) { poner(T, 'escapula', en(s * 0.1, 0.395, -0.066), suma(Y, X, -s * 0.1), suma(F, X, s * 0.3), c, [s, 1, 1]); entre(T, 'fino', en(s * 0.02, 0.44, 0.035), en(s * 0.155, 0.462, -0.05), Y, c, 0.9); }
  return en;
}
// Tumbado boca arriba a lo largo de x, con la cabeza hacia +x. Ocupa 1,75 × 0,7 m
export function tumbado(T, rnd, { recogido = false } = {}) {
  const c = tonoHueso(rnd), g = (rnd() - 0.5) * 1.5, en = tronco(T, [0.02, 0.118, 0], [1, -0.03, 0], [0, 1, 0], [1, 0.04, 0], [1, 0.1, 0], [0.12, Math.cos(g), Math.sin(g)], 0.12 + rnd() * 0.3, c);
  poner(T, 'pelvis', [0, 0.09, 0], [1, 0, 0], [0, 1, 0], c);
  for (const s of [-1, 1]) {
    const H = en(s * 0.17, 0.445, -0.045), pecho = recogido || rnd() < 0.35, C = pecho ? [0.18, 0.05, s * 0.26] : [0.19, 0.03, s * (0.24 + rnd() * 0.05)], M = pecho ? [0.13, 0.225, s * 0.075] : [-0.03, 0.028, s * (0.27 + rnd() * 0.08)];
    brazo(T, H, C, M, pecho ? [0.5, -0.12, -s] : [-1, -0.08, s * 0.15], [0.02, -1, 0], c, s, [0, 1, 0]);
    const dobla = !recogido && rnd() < 0.3 ? 0.17 : 0, K = [-0.475 + dobla * 0.25, 0.055 + dobla, s * (0.12 + dobla * 0.6)]; pierna(T, [-0.05, 0.1, s * 0.1], K, [K[0] - Math.sqrt(0.132 - dobla * dobla), 0.05, s * (0.11 + dobla * 0.3)], norm([-0.25, 0.8, s * (recogido ? 0.2 : 0.8)]), c, [0, 0, -s]);
  }
}
// Sentado con la espalda en la pared (z = 0) y las piernas hacia +z. Ocupa 0,7 × 1,1 m
export function sentado(T, rnd) {
  const c = tonoHueso(rnd), l = rnd() < 0.5 ? -1 : 1, en = tronco(T, [0, 0.17, 0.2], [l * 0.07, 1, -0.1], [0, 0.1, 1], [l * 0.18, 1, 0.42], [l * 0.42, 1, 0.5], [l * 0.12, -0.42, 1], 0.2 + rnd() * 0.25, c);
  poner(T, 'pelvis', [0, 0.16, 0.2], [0, 1, -0.28], [0, 0.28, 1], c);
  for (const s of [-1, 1]) {
    const H = en(s * 0.17, 0.445, -0.045), alza = s === l, cad = [s * 0.1, 0.115, 0.22];
    if (alza) { pierna(T, cad, [s * 0.15, 0.41, 0.53], [s * 0.16, 0.07, 0.62], [s * 0.2, 0, 1], c, [-s, 0, 0]); brazo(T, H, [s * 0.25, 0.4, 0.27], [s * 0.17, 0.455, 0.49], [-s * 0.15, -0.55, 1], [0, -1, -0.5], c, s, [0, 1, 0]); }
    else { pierna(T, cad, [s * 0.17, 0.075, 0.65], [s * 0.22, 0.05, 1.0], norm([s * 0.75, 0.6, 0.25]), c, [-s, 0, 0]); brazo(T, H, [s * 0.27, 0.34, 0.14], [s * 0.31, 0.055, 0.25], [s * 0.15, -0.12, 1], [0.02, -1, 0], c, s, [0, 0, 1]); }
  }
}
const suelto = (T, k, x, y, z, a, rnd, c) => { const v = rnd() < 0.5 ? 1 : -1; poner(T, k, [x, y, z], [Math.cos(a), 0, Math.sin(a)], [0, v, 0.2], c, [1, k === 'femur' ? 0.43 : k === 'largo' ? 0.33 : 0.24, 1]); };
export function calavera(T, x, y, z, giro, rnd, c, e = 1) { const v = (rnd() - 0.5) * 0.5; poner(T, 'craneo', [x, y, z], [Math.sin(v) * Math.cos(giro), Math.cos(v), Math.sin(v) * -Math.sin(giro)], [Math.sin(giro), 0.05, Math.cos(giro)], c, [e, e, e]); }
// Restos revueltos: huesos largos, alguna calavera y piezas sueltas
export function monton(T, rnd, v) {
  const c0 = tonoHueso(rnd), n = 5 + (v % 5), c = () => c0.map(q => q * (0.85 + rnd() * 0.25));
  for (let k = 0; k < n; k++) { const a = rnd() * 6.28, r = rnd() * 0.36, t = k < 2 ? 'femur' : k % 2 ? 'largo' : 'fino', b = rnd() * 6.28, l = t === 'femur' ? 0.21 : 0.15; suelto(T, t, Math.cos(a) * r - Math.cos(b) * l, 0.02 + (k % 3) * 0.024, Math.sin(a) * r - Math.sin(b) * l, b, rnd, c()); }
  const m = 1 + (v % 3); for (let k = 0; k < m; k++) { const a = rnd() * 6.28, r = 0.12 + rnd() * 0.3; calavera(T, Math.cos(a) * r, 0.005 + (k === 2 ? 0.05 : 0), Math.sin(a) * r, rnd() * 6.28, rnd, c()); }
  if (v % 2) { const a = rnd() * 6.28; poner(T, 'mandibula', [Math.cos(a) * 0.45, 0.035, Math.sin(a) * 0.45], [0.1, 1, 0], [Math.cos(a * 2), 0, Math.sin(a * 2)], c()); }
  if (v % 4 === 1) poner(T, 'pelvis', [0.1, 0.075, -0.25], [0.3, 0.3, 1], [0, 1, -0.3], c()); if (v % 4 === 2) poner(T, 'mano', [-0.3, 0.02, 0.3], [0.7, 0, 0.7], [0, 1, 0], c());
}
