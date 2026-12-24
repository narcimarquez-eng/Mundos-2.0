// Esculpe los huesos de las mazmorras y los guarda listos en js/mazmorras/huesos-datos.js.
// Uso: node tools/mazmorras/hornear-huesos.mjs
// Cráneo, mandíbula, pelvis y huesos largos son volúmenes (distancias con signo) que se funden, se pasan a malla y se
// simplifican; costillas y vértebras son tubos. Cada vértice lleva su sombra (cuencas y huecos oscuros). Medidas en metros.
import fs from 'node:fs';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

// --- volúmenes ---
const { hypot, min, max, abs, sqrt, sin, cos, PI } = Math;
const une = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const corta = (a, b, k) => -une(-a, -b, k); // intersección suave
const quita = (a, b, k) => -une(-a, b, k);
const elip = (x, y, z, cx, cy, cz, a, b, c) => { const X = (x - cx) / a, Y = (y - cy) / b, Z = (z - cz) / c, k0 = hypot(X, Y, Z), k1 = hypot(X / a, Y / b, Z / c); return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
const caps = (x, y, z, A, B, r, r2 = r) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], t = max(0, min(1, ((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return hypot(x - A[0] - dx * t, y - A[1] - dy * t, z - A[2] - dz * t) - (r + (r2 - r) * t); };
const caja = (x, y, z, c, m, r) => { const a = abs(x - c[0]) - m[0] + r, b = abs(y - c[1]) - m[1] + r, d = abs(z - c[2]) - m[2] + r; return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r; };

const ARCO = (n, w, d) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 1.25; return [sin(a) * w, cos(a) * d, a]; }); // media arcada dental
// Los dientes van como piezas sueltas (al simplificar un volumen desaparecerían). `falta`: huecos
function dientes(m, y0, y1, w, d, z0, falta) {
  let q = 0; for (const s of [-1, 1]) for (const [a, b, g] of ARCO(7, w, d)) {
    if (falta.includes(q++)) continue;
    const muela = g > 0.7, an = g < 0.2 ? 0.0044 : muela ? 0.0047 : 0.0036, gr = muela ? 0.0044 : 0.0029, t = (k, u, e = 0) => [s * a, y0 + (y1 - y0) * k, z0 + b - e, an * u, gr * u], l = q * 7 % 5 * 0.02;
    tubo(m, [t(0, 0.72), t(0.85 - l, 0.98), t(1 - l, muela ? 0.76 : 0.66)], 5, () => [s * sin(g), 0, cos(g)], (p, n) => 0.62 + 0.38 * Math.abs((p[1] - y0) / (y1 - y0))); // el esmalte, más claro hacia la punta
    const c = m.pos.length / 3 - 5; for (let k = 1; k < 4; k++) m.idx.push(c, c + k + 1, c + k);
  }
}
function craneo(x, y, z) {
  const X = abs(x);
  let d = elip(x, y, z, 0, 0.096, -0.018, 0.069, 0.058, 0.088);                      // bóveda
  d = une(d, elip(X, y, z, 0.022, 0.098, -0.05, 0.05, 0.048, 0.054), 0.02);           // parietales
  d = une(d, elip(x, y, z, 0, 0.066, -0.062, 0.05, 0.036, 0.042), 0.02);              // nuca
  d = une(d, elip(x, y, z, 0, 0.1, 0.04, 0.052, 0.036, 0.034), 0.02);                 // frente
  d = une(d, caps(X, y, z, [0.01, 0.086, 0.07], [0.043, 0.0855, 0.052], 0.0085, 0.0065), 0.014); // cejas
  d = une(d, elip(x, y, z, 0, 0.04, 0.035, 0.034, 0.036, 0.042), 0.02);               // cara
  d = une(d, elip(x, y, z, 0, 0.02, 0.05, 0.03, 0.017, 0.032), 0.012);                // maxilar
  d = une(d, elip(X, y, z, 0.042, 0.047, 0.049, 0.015, 0.012, 0.015), 0.014);         // pómulos
  d = une(d, caps(X, y, z, [0.046, 0.053, 0.05], [0.05, 0.08, 0.047], 0.0055), 0.008); // borde de la órbita
  d = quita(d, elip(X, y, z, 0.083, 0.062, 0.02, 0.026, 0.03, 0.03), 0.016);          // sien
  d = une(d, caps(X, y, z, [0.049, 0.047, 0.045], [0.066, 0.05, 0.012], 0.0055, 0.0045), 0.006); // arco cigomático
  d = une(d, caps(X, y, z, [0.066, 0.05, 0.012], [0.063, 0.052, -0.012], 0.0045, 0.006), 0.006);
  d = une(d, caps(X, y, z, [0.052, 0.05, -0.03], [0.05, 0.027, -0.022], 0.012, 0.0075), 0.012); // mastoides
  d = quita(d, elip(X, y + 0.28 * (X - 0.031), z, 0.0315, 0.0655, 0.066, 0.0195, 0.0172, 0.036), 0.005);     // cuencas
  d = une(d, caps(x, y, z, [0, 0.08, 0.071], [0, 0.063, 0.084], 0.0062, 0.0052), 0.007); // huesos de la nariz
  d = quita(d, elip(X, y, z, 0.0062, 0.043, 0.083, 0.0085, 0.0135, 0.028), 0.0035);   // hueco de la nariz
  d = quita(d, elip(x, y, z, 0, 0.055, 0.086, 0.0055, 0.01, 0.014), 0.003);
  d = min(d, max(caja(x, y, z, [0, 0.044, 0.055], [0.0012, 0.012, 0.02], 0.0008), z - 0.071)); // tabique
  d = quita(d, elip(x, y, z, 0, 0.004, 0.038, 0.02, 0.014, 0.032), 0.006);            // paladar
  d = quita(d, elip(x, y, z, 0, 0.02, -0.04, 0.014, 0.022, 0.017), 0.006);            // agujero de la base
  for (const [a, b, g] of ARCO(7, 0.027, 0.043)) d = une(d, caps(X, y, z, [a * 0.98, 0.012, 0.037 + b], [a * 0.92, 0.027, 0.034 + b * 0.9], 0.0035, 0.0025), 0.004); // raíces
  return d;
}
function mandibula(x, y, z) { // mismas coordenadas que el cráneo, con la boca cerrada
  const X = abs(x); let d = 1;
  const cuerpo = [[0, -0.024, 0.074], [0.014, -0.0235, 0.069], [0.026, -0.021, 0.052], [0.036, -0.018, 0.03], [0.045, -0.013, 0.008]];
  for (let i = 0; i < 4; i++) { const [A, B] = [cuerpo[i], cuerpo[i + 1]]; d = une(d, caps(X, y, z, A, B, 0.0068), 0.004); d = une(d, caps(X, y, z, [A[0] * 0.94, A[1] + 0.0095, A[2] - 0.001], [B[0] * 0.94, B[1] + 0.0095, B[2] - 0.001], 0.0052), 0.006); }
  d = une(d, elip(x, y, z, 0, -0.03, 0.076, 0.014, 0.008, 0.009), 0.01);              // barbilla
  d = une(d, caps(X, y, z, [0.045, -0.012, 0.006], [0.053, 0.022, -0.003], 0.0062, 0.0052), 0.01); // rama
  d = une(d, caps(X, y, z, [0.043, -0.008, 0.02], [0.05, 0.022, 0.014], 0.005, 0.004), 0.016);
  d = une(d, caps(X, y, z, [0.053, 0.022, -0.003], [0.055, 0.042, -0.008], 0.005, 0.006), 0.006);  // cóndilo
  d = une(d, caps(X, y, z, [0.05, 0.022, 0.014], [0.05, 0.044, 0.017], 0.0045, 0.0028), 0.006);
  return d;
}
// Huesos largos: de y = 0 a y = 1 (se estiran a su medida); el grosor va en metros. `S` pasa la altura a metros al esculpir
const largoDe = (S, f) => ({ f: (x, y, z) => f(x, y, z, S), S });
const FEMUR = largoDe(0.44, (x, y, z, S) => { // y = 0 rodilla
  let d = caps(x, y, z, [0, 0.03, 0], [0.004, S * 0.5, 0.012], 0.0155, 0.0125); d = une(d, caps(x, y, z, [0.004, S * 0.5, 0.012], [-0.008, S * 0.9, 0], 0.0125, 0.0155), 0.01);
  d = une(d, elip(x, y, z, -0.02, 0.018, -0.006, 0.0165, 0.02, 0.027), 0.014); d = une(d, elip(x, y, z, 0.02, 0.018, -0.006, 0.0165, 0.02, 0.027), 0.014); d = quita(d, elip(x, y, z, 0, 0.008, -0.026, 0.009, 0.02, 0.018), 0.006);
  d = une(d, elip(x, y, z, -0.018, S * 0.925, -0.003, 0.018, 0.026, 0.018), 0.014); d = une(d, caps(x, y, z, [-0.01, S * 0.91, 0], [0.03, S * 0.965, 0], 0.013, 0.0125), 0.01); return une(d, elip(x, y, z, 0.038, S * 0.975, 0, 0.022, 0.022, 0.022), 0.005); });
const LARGO = largoDe(0.33, (x, y, z, S) => { // tibia y húmero
  let d = caps(x, y, z, [0, 0.02, 0], [0.002, S * 0.55, 0.003], 0.0115, 0.0105); d = une(d, caps(x, y, z, [0.002, S * 0.55, 0.003], [0, S - 0.03, 0], 0.0105, 0.0145), 0.01);
  d = une(d, elip(x, y, z, 0, 0.012, 0, 0.021, 0.015, 0.015), 0.014); d = une(d, elip(x, y, z, -0.014, S - 0.014, 0, 0.018, 0.017, 0.021), 0.014); return une(d, elip(x, y, z, 0.014, S - 0.014, 0, 0.018, 0.017, 0.02), 0.012); });
const FINO = largoDe(0.25, (x, y, z, S) => { let d = caps(x, y, z, [0, 0.01, 0], [0.004, S / 2, 0.002], 0.0068, 0.0056); d = une(d, caps(x, y, z, [0.004, S / 2, 0.002], [0, S - 0.012, 0], 0.0056, 0.0075), 0.008); d = une(d, elip(x, y, z, 0, 0.007, 0, 0.0125, 0.01, 0.01), 0.008); return une(d, elip(x, y, z, 0, S - 0.008, 0, 0.012, 0.01, 0.011), 0.008); });
function pelvis(x, y, z) { // y arriba, z delante; el origen, en la base de la columna
  const X = abs(x); // ala: cáscara fina de un elipsoide
  let d = abs(elip(X, y, z, 0.02, 0.0, 0.045, 0.125, 0.15, 0.1)) - 0.0048;
  d = corta(d, -(X - 0.038), 0.01); d = corta(d, z - 0.045 - (X - 0.09) * 0.55, 0.01); d = corta(d, y - 0.092 + ((X - 0.075) / 0.075) ** 2 * 0.035, 0.012); d = corta(d, -(y + 0.045), 0.012);
  d = une(d, caps(X, y, z, [0.045, 0.045, -0.045], [0.075, 0.09, -0.028], 0.0075, 0.0065), 0.012); d = une(d, caps(X, y, z, [0.075, 0.09, -0.028], [0.12, 0.075, 0.015], 0.0065), 0.01); d = une(d, caps(X, y, z, [0.12, 0.075, 0.015], [0.128, 0.048, 0.052], 0.0065, 0.0075), 0.01);
  d = une(d, caps(X, y, z, [0.126, 0.044, 0.052], [0.1, -0.03, 0.03], 0.0065, 0.014), 0.014);
  d = une(d, elip(X, y, z, 0.098, -0.048, 0.02, 0.026, 0.028, 0.026), 0.016); d = quita(d, elip(X, y, z, 0.124, -0.052, 0.028, 0.021, 0.022, 0.021), 0.004);   // acetábulo
  d = une(d, caps(X, y, z, [0.085, -0.045, 0.035], [0.008, -0.062, 0.068], 0.0095, 0.0105), 0.01); d = une(d, caps(X, y, z, [0.09, -0.065, 0.005], [0.06, -0.115, 0.005], 0.012, 0.013), 0.012); d = une(d, caps(X, y, z, [0.06, -0.115, 0.008], [0.01, -0.075, 0.066], 0.0085), 0.01);
  d = une(d, elip(x, y, z, 0, 0.01, -0.045, 0.05, 0.05, 0.018), 0.016); d = une(d, caps(x, y, z, [0, -0.03, -0.055], [0, -0.085, -0.045], 0.02, 0.006), 0.016); d = une(d, elip(x, y, z, 0, 0.045, -0.035, 0.026, 0.014, 0.018), 0.01);
  for (let k = 0; k < 3; k++) d = quita(d, elip(X, y, z, 0.018, 0.025 - k * 0.022, -0.03, 0.0045, 0.0045, 0.012), 0.003); return d;
}
function escapula(x, y, z) { // derecha del que mira: x hacia fuera
  let d = max(abs(z - 0.25 * x * x * 10 - 0.0) - 0.0028, -(y + 0.115 + x * 0.6 - 0.02), y - 0.045 - x * 0.12, -(x + 0.045), x - 0.045 - y * 0.35);
  d = une(d, caps(x, y, z, [-0.045, 0.012, -0.006], [0.055, 0.045, -0.02], 0.004, 0.0075), 0.007); d = une(d, caps(x, y, z, [-0.045, 0.035, 0.004], [-0.04, -0.075, 0.004], 0.0042), 0.007); return une(d, elip(x, y, z, 0.05, 0.018, 0.004, 0.011, 0.018, 0.012), 0.012);
}

// --- de volumen a malla (surface nets) ---
function mallar(f, a, b, paso) {
  const N = [0, 1, 2].map(i => Math.ceil((b[i] - a[i]) / paso) + 1), D = new Float32Array(N[0] * N[1] * N[2]), id = (i, j, k) => i + N[0] * (j + N[1] * k);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) D[id(i, j, k)] = f(a[0] + i * paso, a[1] + j * paso, a[2] + k * paso);
  const V = new Int32Array(D.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
    let n = 0, s = [0, 0, 0]; const v = (q) => D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))];
    for (const [p, q] of ARISTAS) { const x = v(p), y = v(q); if (x < 0 === y < 0) continue; const t = x / (x - y); for (let c = 0; c < 3; c++) { const P = p >> c & 1, Q = q >> c & 1; s[c] += P + (Q - P) * t; } n++; }
    if (n) { V[id(i, j, k)] = pos.length / 3; pos.push(a[0] + (i + s[0] / n) * paso, a[1] + (j + s[1] / n) * paso, a[2] + (k + s[2] / n) * paso); }
  }
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) for (let c = 0; c < 3; c++) {
    const d0 = D[id(i, j, k)], d1 = D[id(i + (c === 0), j + (c === 1), k + (c === 2))]; if (d0 < 0 === d1 < 0) continue;
    const u = c === 0 ? [0, 1, 0] : c === 1 ? [0, 0, 1] : [1, 0, 0], w = c === 0 ? [0, 0, 1] : c === 1 ? [1, 0, 0] : [0, 1, 0], q = (p, r) => V[id(i - u[0] * p - w[0] * r, j - u[1] * p - w[1] * r, k - u[2] * p - w[2] * r)], Q = [q(0, 0), q(1, 0), q(1, 1), q(0, 1)]; if (Q.some(v => v < 0)) continue;
    if (d0 < 0) idx.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]); else idx.push(Q[0], Q[2], Q[1], Q[0], Q[3], Q[2]);
  }
  return { pos, idx };
}
const ARISTAS = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
async function esculpir(f, a, b, paso, tri, { ao = 0.02, S = 0 } = {}) {
  const m = mallar(f, a, b, paso); await MeshoptSimplifier.ready;
  const pos = new Float32Array(m.pos), n = pos.length / 3, nor = new Float32Array(n * 3), h = paso * 0.6, sombra = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = pos.subarray(i * 3, i * 3 + 3), g = [f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)], l = hypot(...g) || 1; nor.set(g.map(v => v / l), i * 3);
    let o = 0, w = 1, W = 0; for (let k = 1; k <= 5; k++) { const t = ao * k / 5; o += w * max(0, t - f(x + g[0] / l * t, y + g[1] / l * t, z + g[2] / l * t)) / t; W += w; w *= 0.85; } sombra[i] = max(0, 1 - 1.25 * o / W);
  }
  const extra = new Float32Array(n * 4); for (let i = 0; i < n; i++) { extra.set(nor.subarray(i * 3, i * 3 + 3), i * 4); extra[i * 4 + 3] = sombra[i]; }
  const [r, error] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(m.idx), pos, 3, extra, 4, [0.35, 0.35, 0.35, 0.5], null, tri * 3, 1, ['Prune']);
  const nuevo = new Map(), out = { pos: [], nor: [], ao: [], idx: [] };
  for (const i of r) { if (!nuevo.has(i)) { nuevo.set(i, nuevo.size); out.pos.push(pos[i * 3], S ? pos[i * 3 + 1] / S : pos[i * 3 + 1], pos[i * 3 + 2]); out.nor.push(...nor.subarray(i * 3, i * 3 + 3)); out.ao.push(sombra[i]); } out.idx.push(nuevo.get(i)); }
  out.antes = m.idx.length / 3; return out;
}

// --- tubos: costillas, vértebras, dedos ---
const nueva = () => ({ pos: [], nor: [], ao: [], idx: [] });
const norm = v => { const l = hypot(...v) || 1; return v.map(c => c / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Barrido de una elipse por `pts` ([x, y, z, ancho, grueso]); `lado(p)`: hacia dónde mira el grueso
function tubo(m, pts, lados, lado, ao = () => 0.85) {
  const b = m.pos.length / 3;
  pts.forEach((p, i) => { const q = pts[min(i + 1, pts.length - 1)], r = pts[max(0, i - 1)], t = norm([q[0] - r[0], q[1] - r[1], q[2] - r[2]]), g = norm(lado(p)), U = norm(cruz(t, g)), V = cruz(U, t);
    for (let k = 0; k < lados; k++) { const a = 2 * PI * k / lados, c = cos(a), s = sin(a); m.pos.push(p[0] + U[0] * c * p[3] + V[0] * s * p[4], p[1] + U[1] * c * p[3] + V[1] * s * p[4], p[2] + U[2] * c * p[3] + V[2] * s * p[4]); const n = norm([U[0] * c / p[3] + V[0] * s / p[4], U[1] * c / p[3] + V[1] * s / p[4], U[2] * c / p[3] + V[2] * s / p[4]]); m.nor.push(...n); m.ao.push(ao(p, n)); } });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < lados; k++) { const q = b + i * lados, k1 = (k + 1) % lados; m.idx.push(q + k, q + lados + k, q + k1, q + k1, q + lados + k, q + lados + k1); }
}
// Tórax: columna desde la pelvis (y = 0) hasta el cuello (0,50), costillas y esternón
function torax() {
  const m = nueva(), dentro = (p, n) => max(0.28, min(1, 0.68 + 0.4 * norm([p[0], 0, p[2] - 0.02]).reduce((s, v, i) => s + v * n[i], 0))), atras = y => -0.045 - 0.028 * sin((y - 0.05) / 0.42 * PI) + (y < 0.16 ? 0.02 * (1 - y / 0.16) : 0);
  for (let i = 0; i < 17; i++) { // vértebras: 5 lumbares y 12 dorsales
    const y = 0.012 + i * 0.0285 - (i < 5 ? 0 : (i - 5) * 0.0008), z = atras(y), e = i < 5 ? 1.12 : 1 - (i - 5) * 0.022, r = 0.0185 * e;
    tubo(m, [[0, y, z, r * 0.4, r * 0.4], [0, y + 0.001, z, r * 1.06, r * 0.9], [0, y + 0.011, z, r * 0.88, r * 0.76], [0, y + 0.0225, z, r * 1.06, r * 0.9], [0, y + 0.0235, z, r * 0.4, r * 0.4]], 6, () => [0, 0, 1], (p, n) => (p[1] - y < 0.0009 || p[1] - y > 0.023 ? 0.3 : 0.75));
    tubo(m, [[0, y + 0.012, z - r * 0.6, 0.006, 0.004], [0, y + 0.002, z - 0.045 * e, 0.0045, 0.0028], [0, y, z - 0.047 * e, 0.001, 0.001]], 4, () => [1, 0, 0.01]);
    for (const s of [-1, 1]) tubo(m, [[s * r * 0.5, y + 0.013, z - r * 0.7, 0.005, 0.004], [s * 0.034 * e, y + 0.015, z - 0.022, 0.0045, 0.0035], [s * 0.036 * e, y + 0.015, z - 0.023, 0.001, 0.001]], 4, () => [0, 0, 1]);
  }
  for (let i = 0; i < 12; i++) { // costillas, de abajo (flotantes) arriba
    const y0 = 0.17 + i * 0.0275, k = i / 11, W = i < 2 ? 0.115 + i * 0.01 : 0.045 + 0.094 * sqrt(max(0, 1 - ((k - 0.3) / 0.73) ** 2)), D = i < 2 ? 0.085 : 0.05 + 0.055 * sqrt(max(0, 1 - ((k - 0.4) / 0.72) ** 2)), fin = i < 2 ? 1.4 + i * 0.35 : i < 5 ? 2.35 + (i - 2) * 0.16 : 2.93, cae = i < 2 ? 0.06 : 0.125 - 0.075 * k, N = i < 2 ? 5 : 9, zc = atras(y0) + D - 0.006;
    for (const s of [-1, 1]) { const pts = []; for (let j = 0; j <= N; j++) { const t = 0.12 + (fin - 0.12) * j / N, g = j === N ? 0.8 : 1; pts.push([s * W * sin(t) * (1 + 0.08 * sin(t * 2)), y0 - cae * (t / PI) ** 1.3 * 1.6 + (i > 1 && t > 1.9 ? (t - 1.9) ** 1.4 * (0.115 - 0.09 * k) : 0), zc - D * cos(t) * (t > PI / 2 ? 0.92 : 1), 0.0062 * g, 0.0034 * g]); } tubo(m, pts, 4, p => [p[0], 0, p[2] - zc], dentro); }
  }
  const zs = i => 0.05 + i * 0.022; tubo(m, [[0, 0.265, zs(0.8), 0.004, 0.003], [0, 0.285, zs(0.75), 0.012, 0.0045], [0, 0.35, zs(0.4), 0.015, 0.005], [0, 0.395, zs(0), 0.013, 0.005], [0, 0.4, zs(-0.1), 0.021, 0.006], [0, 0.435, zs(-0.8), 0.025, 0.006], [0, 0.44, zs(-0.9), 0.006, 0.003]], 6, () => [0, 0.3, 1]);
  return m;
}
function cuello() { const m = nueva(); for (let i = 0; i < 6; i++) { const y = i * 0.0165, r = 0.0125; tubo(m, [[0, y, 0, 0.004, 0.004], [0, y + 0.001, 0, r, r * 0.85], [0, y + 0.0125, 0, r, r * 0.85], [0, y + 0.0135, 0, 0.004, 0.004]], 6, () => [0, 0, 1], () => 0.7); tubo(m, [[0, y + 0.006, -0.008, 0.004, 0.003], [0, y + 0.002, -0.028, 0.003, 0.002], [0, y + 0.002, -0.029, 0.001, 0.001]], 4, () => [1, 0, 0.01]); for (const s of [-1, 1]) tubo(m, [[s * 0.007, y + 0.006, -0.003, 0.004, 0.003], [s * 0.024, y + 0.005, -0.006, 0.003, 0.002], [s * 0.025, y + 0.005, -0.006, 0.001, 0.001]], 4, () => [0, 0, 1]); } return m; }
// Mano y pie: crecen hacia −y desde la muñeca / el tobillo; la palma y la planta miran a +z
function dedo(m, pts, r) { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], en = (t, g) => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t).concat([g, g]); tubo(m, [en(0.01, r * 0.7), en(0.1, r * 1.25), en(0.5, r * 0.72), en(0.96, r * 1.05)], 4, () => [0.01, 0.02, 1], () => 0.8); r *= 0.85; } }
function mano() { const m = nueva(); for (let k = 0; k < 6; k++) { const x = (k % 3 - 1) * 0.0125, y = -0.006 - (k / 3 | 0) * 0.011; tubo(m, [[x, y + 0.005, 0, 0.003, 0.003], [x, y + 0.002, 0, 0.0068, 0.0065], [x, y - 0.004, 0, 0.0066, 0.006], [x, y - 0.006, 0, 0.003, 0.003]], 5, () => [0, 0, 1], () => 0.65); } for (let k = 0; k < 4; k++) { const x = (k - 1.5) * 0.0135, a = (k - 1.5) * 0.11, l = [0.94, 1.04, 1, 0.82][k], p = (d, z) => [x * 1.05 + sin(a) * d * l, -0.026 - cos(a) * d * l, z]; dedo(m, [p(0, 0), p(0.056, 0.003), p(0.093, 0.013), p(0.115, 0.027), p(0.129, 0.04)], 0.0042); } dedo(m, [[-0.019, -0.018, 0.004], [-0.043, -0.05, 0.016], [-0.053, -0.078, 0.024], [-0.056, -0.1, 0.03]], 0.0048); return m; }
function pie() { const m = nueva(); tubo(m, [[0, -0.012, -0.045, 0.006, 0.006], [0, -0.01, -0.038, 0.017, 0.018], [0, -0.004, -0.008, 0.015, 0.017], [0, -0.002, 0.02, 0.019, 0.014], [0, -0.008, 0.052, 0.025, 0.011], [0, -0.012, 0.07, 0.024, 0.009], [0, -0.012, 0.073, 0.012, 0.004]], 7, () => [0, 1, 0.01], (p, n) => (n[1] < 0 ? 0.45 : 0.85)); tubo(m, [[0, 0.02, 0.002, 0.008, 0.008], [0, 0.017, 0.002, 0.016, 0.015], [0, 0.002, 0, 0.017, 0.016]], 6, () => [0, 0, 1]); for (let k = 0; k < 5; k++) { const x = (k - 2) * 0.0112, a = (k - 2) * 0.09, l = [1, 1, 0.94, 0.86, 0.76][k], p = (d, y) => [x + sin(a) * d * l, y, 0.07 + cos(a) * d * l]; dedo(m, k ? [p(0, -0.012), p(0.066, -0.022), p(0.09, -0.02), p(0.106, -0.025)] : [p(0, -0.012), p(0.06, -0.022), p(0.092, -0.022), p(0.112, -0.024)], k ? 0.0042 : 0.0068); } return m; }

// --- guardar ---
const piezas = {
  craneo: await esculpir(craneo, [-0.085, -0.008, -0.125], [0.085, 0.165, 0.1], 0.0016, 1000, { ao: 0.032 }),
  mandibula: await esculpir(mandibula, [-0.07, -0.045, -0.03], [0.07, 0.06, 0.1], 0.0015, 340, { ao: 0.014 }),
  femur: await esculpir(FEMUR.f, [-0.05, -0.012, -0.045], [0.07, 0.465, 0.04], 0.0027, 260, { S: FEMUR.S }),
  largo: await esculpir(LARGO.f, [-0.045, -0.012, -0.03], [0.045, 0.345, 0.03], 0.0024, 140, { S: LARGO.S }),
  fino: await esculpir(FINO.f, [-0.02, -0.01, -0.02], [0.02, 0.265, 0.02], 0.0016, 90, { S: FINO.S }),
  pelvis: await esculpir(pelvis, [-0.17, -0.14, -0.09], [0.17, 0.13, 0.1], 0.0026, 700, { ao: 0.03 }),
  escapula: await esculpir(escapula, [-0.06, -0.13, -0.04], [0.075, 0.07, 0.04], 0.0013, 150),
  torax: torax(), cuello: cuello(), mano: mano(), pie: pie()
};
dientes(piezas.craneo, 0.013, 0, 0.0275, 0.0445, 0.036, [5, 12]); dientes(piezas.mandibula, -0.0125, -0.0006, 0.0255, 0.0425, 0.035, [3, 13]);
const S = 32767 / 1.05, filas = []; let total = 0; // un paso = 0,03 mm
for (const [k, m] of Object.entries(piezas)) {
  const n = m.pos.length / 3, b = Buffer.alloc(n * 10 + m.idx.length * 2); let o = 0;
  for (const v of m.pos) { b.writeInt16LE(Math.round(max(-32767, min(32767, v * S))), o); o += 2; } for (const v of m.idx) { b.writeUInt16LE(v, o); o += 2; } for (const v of m.nor) b.writeInt8(Math.round(max(-1, min(1, v)) * 127), o++); for (const v of m.ao) b.writeUInt8(Math.round(max(0, min(1, v)) * 255), o++);
  filas.push(`  ${k}: [${n}, ${m.idx.length}, '${b.toString('base64')}']`); total += m.idx.length / 3; console.log(k.padEnd(10), n, 'vértices', m.idx.length / 3, 'triángulos', m.antes ? '(de ' + m.antes + ')' : '');
}
const texto = `// Huesos de las mazmorras, ya esculpidos. No se edita a mano: sale de tools/mazmorras/hornear-huesos.mjs
// nombre: [vértices, índices, datos]: posición Int16 × 3, índices Uint16, normal Int8 × 3 y sombra Uint8. Un entero de posición = 1/${Math.round(S)} m
export const PASO_HUESO = ${1 / S};
export const HUESOS = {
${filas.join(',\n')}
};
`;
fs.writeFileSync(new URL('../../js/mazmorras/huesos-datos.js', import.meta.url), texto); console.log('total', total, 'triángulos,', Math.round(texto.length / 1024), 'KB');
