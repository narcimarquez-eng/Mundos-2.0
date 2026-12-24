// Tesoros de las mazmorras: montones de monedas, lingotes, gemas y copas. Geometría y relieves puros (sin Three.js); el
// material que les da el brillo del metal es `oro` en materiales.js. La cifra de material de cada pieza:
//   1 lecho de monedas (relieve que se repite), 2 metal liso, 3 gema, 4 dibujo del cuño (moneda o lingote)
// El color es el del metal al reflejar; la cuarta cifra, cuánta luz le llega (0–1).
const ORO_M = [1, 0.63, 0.16], PLATA_M = [0.86, 0.84, 0.79], COBRE_M = [0.9, 0.5, 0.33];
const GEMAS = [[0.75, 0.02, 0.05], [0.03, 0.12, 0.85], [0.02, 0.55, 0.2], [0.42, 0.06, 0.7]];
export const PASO_LECHO = 0.42; // metros que abarca el relieve del lecho

const lisa = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Relieves: { cuno, lecho }, RGBA (pendiente x, pendiente y, sombra, tono). `cuno`: anverso y reverso arriba, lingote abajo
export function relievesTesoro(lado = 256) {
  const c = lado / 2, alto = new Float32Array(lado * lado), azar = semilla(9);
  const letras = Array.from({ length: 22 }, () => [azar() < 0.8, azar() < 0.5, azar() < 0.5, azar() < 0.5]);
  const orla = (r, a) => { // canto, gráfila de puntos y leyenda alrededor
    let h = lisa(0.86, 0.91, r) - 0.5 * lisa(0.95, 1, r); const t = a / (Math.PI * 2) * 44, p = Math.hypot((t - Math.floor(t) - 0.5) / 44 * Math.PI * 2 * 0.8, r - 0.8); h = Math.max(h, 0.6 * lisa(0.036, 0.015, p));
    const q = (a / (Math.PI * 2) + 1) % 1 * 22, l = letras[Math.floor(q) % 22], u = q - Math.floor(q), v = (r - 0.6) / 0.13; if (v > 0 && v < 1 && u > 0.16 && u < 0.84 && (u < 0.34 || (l[0] && u > 0.66) || (l[1] && v > 0.8) || (l[2] && v < 0.2) || (l[3] && Math.abs(v - 0.5) < 0.13))) h = Math.max(h, 0.45); return h; };
  const cabeza = (x, y) => { // rey de perfil, con corona
    let h = 0; const cr = Math.hypot((x + 0.03) / 0.25, (y - 0.02) / 0.3); if (cr < 1) h = 0.35 + 0.65 * Math.sqrt(1 - cr * cr);
    if (y < -0.18 && y > -0.5 && x > -0.2 && x < 0.1 - (y + 0.18) * 0.25) h = Math.max(h, 0.6); const nz = Math.hypot((x - 0.23) / 0.075, (y + 0.02) / 0.1); if (nz < 1) h = Math.max(h, 0.75 * Math.sqrt(1 - nz)); if (Math.hypot(x - 0.13, y - 0.08) < 0.035) h -= 0.35;
    if (y < 0.0 && x < -0.05 && cr < 1.15) h = Math.max(h, 0.75 + 0.15 * Math.sin(y * 60 + x * 20)); if (y > 0.2 && y < 0.29 && Math.abs(x + 0.03) < 0.27) h = Math.max(h, 0.95); if (y >= 0.29 && y < 0.5 && Math.abs(x + 0.03) < 0.27) { const t = Math.abs(((x + 0.3) / 0.18) % 1 - 0.5) * 2; if (y - 0.29 < 0.19 * (1 - t)) h = Math.max(h, 0.95); } return h; };
  const cruz = (x, y) => { const X = Math.abs(x), Y = Math.abs(y), a = Math.min(X, Y), b = Math.max(X, Y); let h = b < 0.5 && a < 0.05 + b * 0.24 ? 0.85 : 0; h = Math.max(h, 0.9 * lisa(0.075, 0.03, Math.hypot(X - 0.32, Y - 0.32))); return Math.hypot(x, y) < 0.1 ? 0.35 : h; };
  for (let j = 0; j < c; j++) for (let i = 0; i < lado; i++) { const x = ((i % c) + 0.5) / c * 2 - 1, y = (j + 0.5) / c * 2 - 1, r = Math.hypot(x, y) * 1.02, a = Math.atan2(y, x) + Math.PI; alto[j * lado + i] = r > 1 ? 0 : Math.max(orla(r, a), i < c ? cabeza(x, y) : cruz(x, y)); }
  for (let j = c; j < lado; j++) for (let i = 0; i < lado; i++) { // tapa del lingote: marco hundido, corona, cuños y número
    const x = (i + 0.5) / lado * 2 - 1, y = ((j - c + 0.5) / c * 2 - 1) * 0.5, m = Math.max(Math.abs(x) - 0.84, Math.abs(y) - 0.34); let h = lisa(-0.05, 0.02, m); const X = x + 0.52, Y = y;
    const o = Math.hypot(X, Y); h = Math.max(h, 0.7 * lisa(0.03, 0.012, Math.abs(o - 0.23))); if (o < 0.2) h = Math.max(h, 0.8 * (cabeza(X * 2.4, Y * 2.4) > 0.3 ? 1 : 0));
    const q = (x + 0.14) / 0.12, l = letras[Math.floor(q + 30) % 22], u = q - Math.floor(q); for (const [y0, y1] of [[0.05, 0.22], [-0.2, -0.05]]) { const v = (y - y0) / (y1 - y0); if (x > -0.14 && x < 0.7 && v > 0 && v < 1 && u > 0.14 && u < 0.86 && (u < 0.36 || (l[0] && u > 0.64) || (l[1] && v > 0.78) || (l[2] && v < 0.22) || (l[3] && Math.abs(v - 0.5) < 0.12))) h = Math.max(h, 0.75); } alto[j * lado + i] = h;
  }
  const cuno = new Uint8Array(lado * lado * 4), golpe = semilla(4);
  for (let j = 0; j < lado; j++) for (let i = 0; i < lado; i++) { const h = (a, b) => alto[Math.max(0, Math.min(lado - 1, j + b)) * lado + Math.max(0, Math.min(lado - 1, i + a))], g = (golpe() - 0.5) * 0.05, k = (j * lado + i) * 4; const dx = h(1, 0) - h(-1, 0), dy = h(0, 1) - h(0, -1), hueco = (h(2, 0) + h(-2, 0) + h(0, 2) + h(0, -2)) / 4 - h(0, 0); cuno[k] = 127.5 - 127 * Math.max(-1, Math.min(1, dx * 0.75 + g)); cuno[k + 1] = 127.5 - 127 * Math.max(-1, Math.min(1, dy * 0.75 + g)); cuno[k + 2] = 255 * Math.max(0.45, Math.min(1, 0.95 - hueco * 0.7)); cuno[k + 3] = 255; }
  // lecho: monedas caídas unas sobre otras, que se repite sin costura
  const L = lado, z = new Float32Array(L * L).fill(-1), lecho = new Uint8Array(L * L * 4).fill(127), rnd = semilla(21), R = 0.0235 / PASO_LECHO * L;
  for (let n = 0; n < 640; n++) {
    const cx = rnd() * L, cy = rnd() * L, a = rnd() * 6.28, t = rnd() ** 1.6 * 0.75, tx = Math.cos(a) * t, ty = Math.sin(a) * t, z0 = n / 640 * 9 + rnd() * 3, tono = 170 + rnd() * 85, co = 1 / Math.sqrt(1 + t * t), cara = rnd() < 0.5 ? 0 : c, gi = rnd() * 6.28, cg = Math.cos(gi), sg = Math.sin(gi);
    for (let j = Math.floor(cy - R); j <= cy + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) {
      const x = (i + 0.5 - cx) / R, y = (j + 0.5 - cy) / R, r = Math.hypot(x, y); if (r > 1) continue; const h = z0 + (tx * x + ty * y) * R, k = ((j + L) % L) * L + (i + L) % L; if (h <= z[k]) continue; z[k] = h;
      const u = Math.min(c - 1, Math.max(0, Math.round(((x * cg + y * sg) * 0.49 + 0.5) * c))), v = Math.min(c - 1, Math.max(0, Math.round(((-x * sg + y * cg) * 0.49 + 0.5) * c))), q = (v * L + cara + u) * 4, nx = (cuno[q] / 127.5 - 1) * 0.8, ny = (cuno[q + 1] / 127.5 - 1) * 0.8, b = lisa(0.9, 1, r) * 0.7;
      lecho[k * 4] = 127.5 + 127 * Math.max(-1, Math.min(1, -tx * co + (nx * cg - ny * sg) + x * b)); lecho[k * 4 + 1] = 127.5 + 127 * Math.max(-1, Math.min(1, -ty * co + (nx * sg + ny * cg) + y * b)); lecho[k * 4 + 3] = tono;
    }
  }
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { let s = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]]) s += Math.max(0, z[((j + b + L) % L) * L + (i + a + L) % L] - z[j * L + i]); lecho[(j * L + i) * 4 + 2] = 255 * Math.max(0.12, 1 - s / 8 * 0.21); }
  return { lado, cuno, lecho };
}
function semilla(s) { let a = s * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }

const metal = (c, k, m) => [...c, k, m];
// Moneda tumbada en (x, y, z), inclinada (ax, az) y con su cuño
export function moneda(T, x, y, z, ax, az, rnd, c = ORO_M, r = 0.0235, k = 1) {
  const n = 12, h = 0.0045, cara = rnd() < 0.5 ? 0 : 0.5, g = rnd() * 6.28; T.sub(x, y, z, ax, g, az); T.color = metal(c, k, 4); const m = T.vert([0, h, 0], [0, 1, 0], cara + 0.25, 0.25), b = T.n;
  for (let i = 0; i <= n; i++) { const a = Math.PI * 2 * i / n, u = Math.cos(a), v = Math.sin(a); T.color = metal(c, k, 4); T.vert([u * r, h, v * r], [0, 1, 0], cara + 0.25 + u * 0.243, 0.25 + v * 0.243); T.color = metal(c, k * 0.9, 2); T.vert([u * r, h, v * r], [u, 0.25, v], 0, 0); T.vert([u * r, 0, v * r], [u, -0.25, v], 0, 0); }
  for (let i = 0; i < n; i++) { const p = b + i * 3; T.idx.push(m, p + 3, p, p + 1, p + 4, p + 2, p + 4, p + 5, p + 2); }
  T.suelta();
}
// Lingote fundido: tronco de pirámide con los cantos redondeados y el sello encima
export function lingote(T, x, y, z, giro, L = 0.21, W = 0.08, H = 0.047, c = ORO_M, k = 1, ax = 0, az = 0) {
  T.sub(x, y, z, ax, giro, az); const l = L / 2, w = W / 2, f = 0.012, s = H * 0.28, b = 0.007, anillo = [[l, 0, w, 0.12], [l - s * 0.85, H - b, w - s * 0.85, 0.35], [l - s - b * 0.5, H - b * 0.25, w - s - b * 0.5, 0.8], [l - s - b * 1.5, H, w - s - b * 1.5, 1]], q = T.n; T.color = metal(c, k, 2);
  const esquina = 3; let vuelta = 0; // cada anillo: rectángulo de esquinas redondas
  for (const [a, h, d, ny] of anillo) { vuelta = 0; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < esquina; i++) { const t = (a0 + i / (esquina - 1)) * Math.PI / 2, u = Math.cos(t), v = Math.sin(t), m = Math.sqrt(1 - ny * ny); T.vert([sx * (a - f) + u * f, h, sz * (d - f) + v * f], [u * m, ny, v * m], 0, 0); vuelta++; } }
  for (let j = 0; j < anillo.length - 1; j++) for (let i = 0; i < vuelta; i++) { const p = q + j * vuelta + i, p1 = q + j * vuelta + (i + 1) % vuelta; T.idx.push(p, p + vuelta, p1, p1, p + vuelta, p1 + vuelta); }
  const [a, , d] = anillo[3]; T.color = metal(c, k, 4); const t = T.n; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.vert([sx * a, H, sz * d], [0, 1, 0], 0.5 + sx * 0.497, 0.75 - sz * 0.247); T.idx.push(t, t + 2, t + 1, t, t + 3, t + 2); T.suelta();
}
// Gema tallada en brillante
export function gema(T, x, y, z, r, cual, rnd) {
  T.sub(x, y, z, (rnd() - 0.5) * 1.4, rnd() * 6, (rnd() - 0.5) * 1.4); T.color = metal(GEMAS[cual % 4], 1, 3); const n = 8, p = (i, q, h) => [Math.cos(Math.PI * 2 * i / n) * r * q, h * r, Math.sin(Math.PI * 2 * i / n) * r * q], cara = ps => { const [a, b, c] = ps, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], s = ps.reduce((q, e) => q + e[0] * m[0] + e[1] * m[1] + e[2] * m[2], 0) < 0 ? -1 : 1, l = Math.hypot(...m) * s; T.cara(ps, m.map(v => v / l)); };
  cara(Array.from({ length: n }, (_, i) => p(i, 0.6, 0.42))); for (let i = 0; i < n; i++) { cara([p(i, 1, 0.08), p(i + 1, 1, 0.08), p(i + 1, 0.6, 0.42), p(i, 0.6, 0.42)]); cara([p(i, 1, 0.08), p(i + 1, 1, 0.08), [0, -0.75 * r, 0]]); } T.suelta();
}
export function copa(T, x, y, z, ax, az, c = ORO_M) { T.sub(x, y, z, ax, 0, az); T.color = metal(c, 1, 2); T.torno([[0.036, 0], [0.034, 0.006], [0.01, 0.018], [0.0075, 0.04], [0.014, 0.05], [0.008, 0.06], [0.02, 0.07], [0.038, 0.09], [0.041, 0.125], [0.0385, 0.125], [0.034, 0.092], [0.001, 0.078]], 14); T.suelta(); }
export function corona(T, x, y, z, ax, az, rnd) {
  const n = 24, r = 0.095; T.sub(x, y, z, ax, rnd() * 6, az); for (const s of [1, -1]) { const b = T.n; for (let i = 0; i <= n; i++) { const a = Math.PI * 2 * i / n, u = Math.cos(a), v = Math.sin(a), h = 0.045 + (i % 3 === 0 ? 0.055 : 0), q = r - (s < 0 ? 0.004 : 0); T.color = metal(ORO_M, s > 0 ? 1 : 0.6, 2); T.vert([u * q, 0, v * q], [u * s, 0, v * s], 0, 0); T.vert([u * q, 0.03, v * q], [u * s * 0.94, 0.33, v * s * 0.94], 0, 0); T.vert([u * q * 1.06, h, v * q * 1.06], [u * s, -0.1, v * s], 0, 0); }
    for (let i = 0; i < n; i++) for (const k of [0, 1]) { const p = b + i * 3 + k; s > 0 ? T.idx.push(p, p + 1, p + 3, p + 1, p + 4, p + 3) : T.idx.push(p, p + 3, p + 1, p + 1, p + 3, p + 4); } }
  T.suelta(); const g = Math.cos(ax); if (g > 0.9) for (let i = 0; i < 8; i++) { const a = Math.PI * 2 * i / 8; gema(T, x + Math.cos(a) * (r + 0.004), y + 0.018, z + Math.sin(a) * (r + 0.004), 0.011, i % 2, rnd); }
}
// Superficie de monedas amontonadas: `alto(x, z)` en un rectángulo de 2a × 2b metros
function lecho(T, a, b, nx, nz, alto, c, dentro = () => true) {
  const q = T.n, ok = []; T.color = metal(c, 1, 1);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -a + 2 * a * i / nx, z = -b + 2 * b * j / nz, e = 0.015, dx = (alto(x + e, z) - alto(x - e, z)) / (2 * e), dz = (alto(x, z + e) - alto(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); T.vert([x, alto(x, z), z], [-dx / l, 1 / l, -dz / l], (x + T.m[2]) / PASO_LECHO, (z + T.m[4]) / PASO_LECHO); ok.push(dentro(x, z)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i; if (ok[p] || ok[p + 1] || ok[p + nx + 1] || ok[p + nx + 2]) T.idx.push(q + p, q + p + nx + 1, q + p + 1, q + p + 1, q + p + nx + 1, q + p + nx + 2); }
}
const bultos = rnd => { const f = Array.from({ length: 4 }, () => [rnd() * 6, 9 + rnd() * 14, 9 + rnd() * 14]); return (x, z) => f.reduce((s, [p, a, b]) => s + Math.sin(x * a + p) * Math.cos(z * b + p * 2), 0) * 0.25; };
const esparcir = (T, n, rnd, sitio, alto, metales) => { for (let k = 0; k < n; k++) { const [x, z] = sitio(), e = 0.02, y = alto(x, z), ax = Math.atan((alto(x, z + e) - alto(x, z - e)) / (2 * e)), az = -Math.atan((alto(x + e, z) - alto(x - e, z)) / (2 * e)), t = rnd() < 0.12 ? 1.1 : 0.42; moneda(T, x, y + 0.003 + rnd() * 0.006, z, -ax * 0.8 + (rnd() - 0.5) * t, -az * 0.8 + (rnd() - 0.5) * t, rnd, metales(rnd())); } };
const mezcla = rico => q => (rico ? (q < 0.9 ? ORO_M : PLATA_M) : q < 0.45 ? PLATA_M : q < 0.75 ? COBRE_M : ORO_M).map(v => v);

// Lo que hay dentro de un cofre (hueco de 0,88 × 0,48 m con el fondo a 0,08). Devuelve dónde brilla: [[x, y, z], …]
export function contenidoCofre(T, rnd, rico) {
  const B = bultos(rnd), base = rico ? 0.315 : 0.21, m = rico ? 0.085 : 0.045, lado = rnd() < 0.5 ? -1 : 1, alto = (x, z) => base + m * Math.max(0, 1 - (x / 0.46) ** 2) * Math.max(0, 1 - (z / 0.27) ** 2) + B(x, z) * 0.014, brillos = [];
  lecho(T, 0.44, 0.24, 14, 8, alto, rico ? ORO_M : [0.93, 0.76, 0.5]);
  esparcir(T, rico ? 95 : 55, rnd, () => [(rnd() * 2 - 1) * 0.41, (rnd() * 2 - 1) * 0.21], alto, mezcla(rico));
  if (rico) {
    const x = lado * 0.25, y = alto(x, 0) - 0.012; for (const z of [-0.09, 0, 0.09]) lingote(T, x, y, z, 0.04 * lado, 0.21, 0.08, 0.047, ORO_M, 1, 0, (rnd() - 0.5) * 0.08); for (const z of [-0.047, 0.045]) lingote(T, x + 0.006, y + 0.047, z, -0.09 * lado); lingote(T, -x * 0.35, alto(-x * 0.35, 0.09) + 0.004, 0.08, 0.6, 0.21, 0.08, 0.047, ORO_M, 1, 0.12, 0.16 * lado);
    copa(T, -x * 1.15, alto(-x * 1.15, -0.07) + 0.022, -0.08, 0.25, 1.25 * lado); for (let k = 0; k < 7; k++) { const u = (rnd() * 1.5 - 1) * 0.36 * lado, v = (rnd() * 2 - 1) * 0.19; gema(T, u, alto(u, v) + 0.017, v, 0.015 + rnd() * 0.009, k, rnd); }
    brillos.push([x, y + 0.1, 0.05], [x + 0.08, y + 0.05, 0.13]);
  }
  for (let k = 0; k < (rico ? 7 : 4); k++) { const x = (rnd() * 2 - 1) * 0.38, z = (rnd() * 2 - 1) * 0.2; brillos.push([x, alto(x, z) + 0.012, z]); } return brillos;
}
// Montón en el suelo, de 0,8 m de radio, con lo que ruede alrededor. `v`: cuál de los tres
export function montonTesoro(T, rnd, v, libre = () => true) {
  const B = bultos(rnd), rnd0 = rnd() * 6, brillos = [], alto = (x, z) => { const r = Math.hypot(x, z) / 0.74 + B(x * 0.5, z * 0.5) * 0.12; return Math.max(-0.02, 0.33 * Math.max(0, 1 - r) ** 0.85 * (1 + 0.35 * Math.min(1, r)) - 0.012 + B(x, z) * 0.012); };
  T.color = metal(ORO_M, 1, 1); const A = 9, L = 26, px = (j, i) => { const a = i / L * 6.2832, r = j / A * 0.8 * (1 + 0.07 * Math.sin(a * 3 + rnd0) + 0.05 * Math.sin(a * 7)); return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (let j = 0; j <= A; j++) for (let i = 0; i <= L; i++) { const [x, z] = px(j, i), e = 0.02, h = (a, b) => (j === A ? -0.004 : Math.max(0.004, alto(a, b))), dx = (alto(x + e, z) - alto(x - e, z)) / (2 * e), dz = (alto(x, z + e) - alto(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); T.vert([x, h(x, z), z], [-dx / l, 1 / l, -dz / l], (x + T.m[2]) / PASO_LECHO, (z + T.m[4]) / PASO_LECHO); if (j && i) { const p = T.n - 1, u = p - L - 1; T.idx.push(u - 1, u, p, u - 1, p, p - 1); } }
  const sitio = k => () => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * k; return [Math.cos(a) * r, Math.sin(a) * r]; };
  esparcir(T, 105, rnd, sitio(0.68), alto, mezcla(true)); for (let k = 0; k < 62; k++) { const a = rnd() * 6.283, r = k < 34 ? 0.72 + rnd() * 0.12 : 0.8 + rnd() * rnd() * 0.65; moneda(T, Math.cos(a) * r, 0.001, Math.sin(a) * r, 0, 0, rnd); }
  let a0 = rnd() * 6.283, vueltas = 0; while (vueltas < 8 && !libre(Math.cos(a0) * 1.15, Math.sin(a0) * 1.15)) { a0 += 0.785; vueltas++; }
  if (v % 3 !== 1 && vueltas < 8) { const a = a0, x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95, c = Math.cos(-a), s = Math.sin(-a), en = (u, w) => [x + u * c + w * s, z - u * s + w * c]; for (let f = 0; f < 4; f++) for (let i = 0; i < 4 - f; i++) { const [px, pz] = en((rnd() - 0.5) * 0.012, (i - (3 - f) / 2) * 0.1), cr = f % 2 ? 0.02 : -0.02; lingote(T, px, f * 0.0545, pz, -a + cr, 0.25, 0.094, 0.0545); } brillos.push([x, 0.2, z], [x + 0.08, 0.12, z + 0.05]); }
  if (v % 3 !== 2) for (let k = 0; k < 3; k++) { const [x, z] = sitio(0.4)(); lingote(T, x, alto(x, z) - 0.006, z, rnd() * 6, 0.21, 0.08, 0.047, ORO_M, 1, (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.5); }
  if (v % 3 === 1) corona(T, 0.06, alto(0.06, 0.04) + 0.004, 0.04, 0.12, 0.1, rnd); else copa(T, 0.3, alto(0.3, 0.2) + 0.03, 0.2, 0.9, 1.2); copa(T, -0.3, alto(-0.3, 0.12) - 0.004, 0.12, 0.1, -0.12, v % 2 ? PLATA_M : ORO_M);
  for (let k = 0; k < 9; k++) { const [x, z] = sitio(0.6)(); gema(T, x, alto(x, z) + 0.018, z, 0.016 + rnd() * 0.01, k + v, rnd); } for (let k = 0; k < 10; k++) { const [x, z] = sitio(0.6)(); brillos.push([x, alto(x, z) + 0.014, z]); } return brillos;
}
