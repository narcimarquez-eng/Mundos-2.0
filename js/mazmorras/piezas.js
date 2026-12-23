// Muebles y adornos de la mazmorra: columnas, arcos, sarcófagos, braseros… Geometría pura (sin Three.js), que se junta en
// una sola malla por sala. Cada pieza va en su sitio local: y = 0 en el suelo y mirando hacia +z.
import { ALTO_PISO, azar } from './plano.js';
import { ojiva, piedraCatedral } from './catedral.js';

const RAD = Math.PI / 180;
// Color de una pieza: [r, g, b, brillo, material]. brillo > 1,5: luce por sí misma. material: con qué foto se pinta
// (0 ninguna, 1 madera, 2 metal, 3 tela, 5 cristal que no tiembla); la foto se tiñe con el color
export const MADERA = [0.2, 0.115, 0.06, 0.15, 1], MADERA2 = [0.14, 0.082, 0.045, 0.15, 1], HIERRO = [0.085, 0.076, 0.07, 0.6, 2], ORO = [0.85, 0.56, 0.16, 0.95, 2];
const HUESO = [0.62, 0.55, 0.42, 0.2], CERA = [0.75, 0.68, 0.5, 0.35];

export class Taller {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.tinte = []; this.mat = []; this.veta = 0; this.des = 0; this.idx = []; this.m = [1, 0, 0, 0, 0, 0]; this.color = [1, 1, 1, 0.2]; this.pila = []; this.inclina = null; }
  get n() { return this.pos.length / 3; }
  // Sitúa lo que venga después: posición, giro (grados) y escala
  en(x, y, z, r = 0, esc = 1) { this.m = [Math.cos(r * RAD), Math.sin(r * RAD), x, y, z, esc]; this.inclina = null; return this; }
  // Pieza dentro de la pieza: desplaza y, si hace falta, tumba (ax, az en radianes)
  sub(x, y, z, ax = 0, ay = 0, az = 0) { this.inclina = [x, y, z, Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)]; return this; }
  suelta() { this.inclina = null; return this; }
  de(c) { this.color = c; return this; }
  _v(x, y, z, vec) {
    const i = this.inclina;
    if (i) { let a = x * i[7] - y * i[8], b = x * i[8] + y * i[7], c = z; [b, c] = [b * i[3] - c * i[4], b * i[4] + c * i[3]]; [a, c] = [a * i[5] + c * i[6], -a * i[6] + c * i[5]]; x = a; y = b; z = c; if (!vec) { x += i[0]; y += i[1]; z += i[2]; } }
    const m = this.m, X = x * m[0] + z * m[1], Z = -x * m[1] + z * m[0];
    return vec ? [X, y, Z] : [X * m[5] + m[2], y * m[5] + m[3], Z * m[5] + m[4]];
  }
  // `veta` = 1: la fibra de la madera va a lo largo de v (la foto la trae a lo largo de u)
  vert(p, n, u, v) { const P = this._v(...p), N = this._v(...n, true), c = this.color, m = c[4] || 0, g = m === 1 && this.veta; this.pos.push(...P); this.nor.push(...N); if (g) this.uv.push(v, u); else this.uv.push(u, v); this.tinte.push(c[0], c[1], c[2], c[3]); this.mat.push(m + (g ? 10 : 0)); return this.n - 1; }
  cara(ps, n) { // polígono plano convexo
    const T = Math.abs(n[1]) > 0.7 ? [1, 0, 0] : (l => [n[2] / l, 0, -n[0] / l])(Math.hypot(n[0], n[2])), B = [n[1] * T[2] - n[2] * T[1], n[2] * T[0] - n[0] * T[2], n[0] * T[1] - n[1] * T[0]], e = this.m[5];
    const ox = this.m[2] * 0.37 + this.m[4] * 0.61 + this.des; // cada pieza coge otro trozo de la foto
    const ids = ps.map(p => this.vert(p, n, (p[0] * T[0] + p[1] * T[1] + p[2] * T[2]) * e + ox, (p[0] * B[0] + p[1] * B[1] + p[2] * B[2]) * e + ox * 0.7));
    const [a, b, c] = ps, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const s = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
    for (let i = 1; i < ids.length - 1; i++) s >= 0 ? this.idx.push(ids[0], ids[i], ids[i + 1]) : this.idx.push(ids[0], ids[i + 1], ids[i]);
  }
  // Caja centrada en x, z y apoyada en y; `b` bisela el borde de arriba; `f` estrecha la parte alta
  caja(x, y, z, w, h, d, b = 0, f = 1) {
    const a = w / 2, c = d / 2, A = a * f, C = c * f, y1 = y + h - b, n = (p, q) => { const l = Math.hypot(...q); return [p, q.map(v => v / l)]; };
    this.des = (this.des + 0.377) % 7;
    const L = (sx, sz, k) => { const incl = (1 - f) * (sx ? a : c) / h; return n(k, [sx, incl, sz]); };
    for (const [ps, m] of [L(1, 0, [[x + a, y, z - c], [x + a, y, z + c], [x + A, y1, z + C], [x + A, y1, z - C]]), L(-1, 0, [[x - a, y, z - c], [x - a, y, z + c], [x - A, y1, z + C], [x - A, y1, z - C]]), L(0, 1, [[x - a, y, z + c], [x + a, y, z + c], [x + A, y1, z + C], [x - A, y1, z + C]]), L(0, -1, [[x - a, y, z - c], [x + a, y, z - c], [x + A, y1, z - C], [x - A, y1, z - C]])]) { this.veta = h > (m[0] ? d : w) ? 1 : 0; this.cara(ps, m); }
    this.veta = d > w ? 1 : 0;
    const A2 = A - b, C2 = C - b, y2 = y + h;
    if (b > 0) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.cara(sx ? [[x + sx * A, y1, z - C], [x + sx * A, y1, z + C], [x + sx * A2, y2, z + C2], [x + sx * A2, y2, z - C2]] : [[x - A, y1, z + sz * C], [x + A, y1, z + sz * C], [x + A2, y2, z + sz * C2], [x - A2, y2, z + sz * C2]], [sx * 0.7071, 0.7071, sz * 0.7071]);
    this.cara([[x - A2, y2, z - C2], [x + A2, y2, z - C2], [x + A2, y2, z + C2], [x - A2, y2, z + C2]], [0, 1, 0]);
    if (y > 0.05 || this.inclina) this.cara([[x - a, y, z - c], [x + a, y, z - c], [x + a, y, z + c], [x - a, y, z + c]], [0, -1, 0]);
    this.veta = 0;
  }
  // Pieza de torno: perfil [[radio, altura], …] de abajo arriba; `sz` la aplasta
  torno(perfil, lados = 12, o = {}) {
    const sz = o.sz || 1, dx = o.x || 0, dz = o.z || 0, a0 = o.a0 || 0, a1 = o.a1 ?? Math.PI * 2; let largo = 0; this.veta = 1;
    for (let i = 0; i < perfil.length - 1; i++) {
      const [r0, y0] = perfil[i], [r1, y1] = perfil[i + 1], l = Math.hypot(r1 - r0, y1 - y0); if (l < 1e-5) continue;
      const nr = (y1 - y0) / l, ny = (r0 - r1) / l, b = this.n;
      for (let k = 0; k <= lados; k++) { const a = a0 + (a1 - a0) * k / lados, c = Math.cos(a), s = Math.sin(a), ma = o.plano ? a0 + (a1 - a0) * (Math.min(k, lados - 1) + 0.5) / lados : a, R = o.uvR || Math.max(r0, r1, 0.05); for (const [r, y, v] of [[r0, y0, largo], [r1, y1, largo + l]]) this.vert([c * r + dx, y, s * r * sz + dz], [Math.cos(ma) * nr, ny, Math.sin(ma) * nr / sz], a * R, v); }
      for (let k = 0; k < lados; k++) { const q = b + k * 2; this.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      largo += l;
    }
    this.veta = 0;
  }
  bola(x, y, z, r, sy = 1, sz = 1, lados = 7) { const p = []; for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + Math.PI * i / 5; p.push([Math.cos(a) * r, y + Math.sin(a) * r * sy]); } this.torno(p, lados, { x, z, sz }); }
  palo(x0, y0, z0, x1, y1, z1, r, lados = 5) { // cilindro entre dos puntos
    const d = [x1 - x0, y1 - y0, z1 - z0], l = Math.hypot(...d), t = d.map(v => v / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = cruz(a, t), lu = Math.hypot(...u), U = u.map(v => v / lu), V = cruz(t, U), b = this.n; this.veta = 1;
    for (let k = 0; k <= lados; k++) { const w = Math.PI * 2 * k / lados, c = Math.cos(w), s = Math.sin(w), n = [0, 1, 2].map(i => U[i] * c + V[i] * s); this.vert([x0 + n[0] * r, y0 + n[1] * r, z0 + n[2] * r], n, w * r, 0); this.vert([x1 + n[0] * r, y1 + n[1] * r, z1 + n[2] * r], n, w * r, l); }
    for (let k = 0; k < lados; k++) { const q = b + k * 2; this.idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    this.veta = 0;
  }
  roca(x, y, z, r, rnd) { // piedra tosca de caras planas
    const vs = []; for (const [a, b, c] of ICO) { const l = 0.72 + rnd() * 0.5; vs.push([x + a * r * l, Math.max(y - 0.05, y + b * r * l * 0.7 + r * 0.3), z + c * r * l]); }
    for (const [i, j, k] of ICOF) { const A = vs[i], B = vs[j], C = vs[k], n = cruz([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]), l = Math.hypot(...n); if (l > 1e-6) this.cara([A, B, C], n.map(v => v / l)); }
  }
}
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const f5 = (1 + Math.sqrt(5)) / 2, nI = 1 / Math.hypot(1, f5), ICO = [[-1, f5, 0], [1, f5, 0], [-1, -f5, 0], [1, -f5, 0], [0, -1, f5], [0, 1, f5], [0, -1, -f5], [0, 1, -f5], [f5, 0, -1], [f5, 0, 1], [-f5, 0, -1], [-f5, 0, 1]].map(v => v.map(c => c * nI));
const ICOF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];

// Con qué se choca: devuelve el obstáculo de un objeto (en coordenadas del plano) o null
export function choque(o, y) {
  const k = o.escala || 1, giro = Math.abs(Math.sin((o.r || 0) * RAD)) > 0.7, cj = (hx, hz, h, extra) => ({ x: o.x, z: o.z, hx: (giro ? hz : hx) * k, hz: (giro ? hx : hz) * k, y0: y - 0.2, y1: y + h * k, ...extra });
  const ci = (r, h, extra) => ({ x: o.x, z: o.z, r: r * k, y0: y - 0.2, y1: y + h * k, ...extra });
  switch (o.t) {
    case 'columna': return ci(o.radio, o.alto + 1);
    case 'pilar': return ci(o.radio * 1.12, o.alto + 0.5);
    case 'baranda': return { ...cj(o.largo / 2, 0.25, 1.05, { rayo: false }), y0: y - Math.abs(o.sube || 0) / 2 - 0.3, y1: y + 1.05 + Math.abs(o.sube || 0) / 2 };
    case 'pilastra': return cj(0.5, 0.42, o.alto);
    case 'brasero': return ci(o.grande ? 0.75 : 0.42, o.grande ? 1.5 : 1.05, { rayo: false });
    case 'sarcofago': return cj(1.2, 0.62, 0.95);
    case 'altar': return cj(1.15, 0.6, 1.15);
    case 'trono': return cj(0.95, 0.8, 3.4);
    case 'estatua': return ci(0.66, 3.1);
    case 'barril': return ci(0.4, 1, { rayo: false });
    case 'caja': return ci(0.5, 0.85, { rayo: false });
    case 'urna': return ci(0.28, 0.7, { rayo: false });
    case 'banco': return cj(1, 0.26, 0.5, { rayo: false });
    case 'escombros': return ci(0.55, 0.5, { rayo: false });
    default: return null;
  }
}

const COLUMNA = (r, h) => [[r * 1.18, 0.34], [r * 1.22, 0.42], [r * 1.02, 0.52], [r, 0.6], [r * 0.93, h - 0.85], [r * 0.98, h - 0.8], [r * 0.98, h - 0.72], [r * 0.92, h - 0.68], [r * 1.02, h - 0.55], [r * 1.42, h - 0.24]];
// Todo lo que frena dentro de una mazmorra: muebles y cofres
export function ponerObstaculos(rej) {
  const { plano } = rej;
  for (const ob of plano.objetos) { const e = plano.espacios[ob.e], c = e.tipo === 'escalera' ? null : choque(ob, -e.piso * ALTO_PISO + (ob.y || 0)); if (c) rej.obstaculo({ ...c, piso: e.piso, objeto: ob }); }
  for (const c of plano.puntos.cofres) rej.obstaculo({ piso: c.piso, x: c.x, z: c.z, r: 0.5, y0: -c.piso * ALTO_PISO + c.y - 0.2, y1: -c.piso * ALTO_PISO + c.y + 0.75, rayo: false });
}

export const PIEZAS = {
  columna({ P, o }) { const r = o.radio, h = o.alto; P.caja(0, 0, 0, r * 2.75, 0.34, r * 2.75, 0.05); P.torno(COLUMNA(r, h), 10, { plano: true, uvR: r }); P.caja(0, h - 0.24, 0, r * 2.95, 0.3, r * 2.95, 0.04); },
  pilastra({ P, o }) { const h = o.alto; P.caja(0, 0, 0.2, 1.05, 0.4, 0.62, 0.06); P.caja(0, 0.4, 0.16, 0.78, h - 0.8, 0.44); P.caja(0, h - 0.42, 0.18, 0.96, 0.14, 0.52, 0.03); P.caja(0, h - 0.28, 0.22, 1.12, 0.34, 0.66, 0.05); },
  antorcha({ D, o }) { D.de(HIERRO); D.caja(0, -0.12, 0.02, 0.13, 0.34, 0.04); D.palo(0, 0, 0.03, 0, 0.02, 0.3, 0.018); D.palo(0, -0.08, 0.03, 0, -0.02, 0.29, 0.014); D.torno([[0.05, -0.03], [0.085, 0.16], [0.1, 0.17]], 8, { z: 0.32 }); D.de(MADERA2); D.torno([[0.024, -0.36], [0.032, 0.1]], 6, { z: 0.32 }); D.de([1, 0.42, 0.1, 2]); D.bola(0, 0.2, 0.32, 0.07, 1.1, 1, 6); },
  brasero({ P, D, o }) {
    const g = o.grande ? 1.35 : 1;
    if (o.grande) { P.caja(0, 0, 0, 1.5, 0.35, 1.5, 0.06); P.torno([[0.42, 0.35], [0.34, 0.5], [0.3, 1.0], [0.46, 1.2]], 8, { plano: true, uvR: 0.45 }); }
    const y = o.grande ? 1.2 : 0.62; D.de(HIERRO);
    if (!o.grande) for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4; D.palo(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4, Math.cos(a) * 0.2, y + 0.2, Math.sin(a) * 0.2, 0.022); }
    D.torno([[0.05, y], [0.28 * g, y + 0.12], [0.4 * g, y + 0.33], [0.43 * g, y + 0.34], [0.43 * g, y + 0.38], [0.36 * g, y + 0.38], [0.3 * g, y + 0.28]], 12);
    D.de([1, 0.3, 0.05, 1.7]); D.torno([[0.36 * g, y + 0.28], [0.22 * g, y + 0.4], [0.001, y + 0.45]], 9);
  },
  sarcofago({ P, D, o, rnd }) {
    P.caja(0, 0, 0, 2.4, 0.16, 1.24, 0.03); P.caja(0, 0.16, 0, 2.2, 0.5, 1.04, 0.0);
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) P.caja(k * 0.68, 0.24, s * 0.53, 0.46, 0.34, 0.05);
    if (o.abierto) { P.sub(0.25, 0.62, 0.5, 0.25, 0.32, 0); } else P.sub(0, 0.66, 0);
    P.caja(0, 0, 0, 2.34, 0.13, 1.16, 0.03); P.caja(0, 0.13, 0, 2.1, 0.12, 0.92, 0.1); if (o.v % 3) { P.caja(0.1, 0.25, 0, 1.5, 0.05, 0.12, 0.02); P.caja(0.5, 0.25, 0, 0.12, 0.05, 0.6, 0.02); } else { P.bola(0.78, 0.31, 0, 0.15, 0.85, 1, 8); P.caja(0.1, 0.25, 0, 1.1, 0.16, 0.46, 0.08, 0.9); P.caja(0.32, 0.38, 0, 0.3, 0.07, 0.3, 0.03); P.caja(-0.55, 0.25, 0, 0.22, 0.22, 0.34, 0.06); }
    P.suelta();
    if (o.abierto) { D.de([0.01, 0.01, 0.01, 0]); D.caja(0, 0.655, -0.05, 1.9, 0.01, 0.7); D.de(HUESO); D.bola(0.6, 0.72, -0.2, 0.1); D.palo(0.4, 0.69, -0.2, -0.4, 0.69, -0.15, 0.025); }
  },
  altar({ P, D }) { P.caja(0, 0, 0, 2.5, 0.2, 1.4, 0.04); P.caja(0, 0.2, 0, 1.9, 0.72, 0.9); P.caja(0, 0.92, 0, 2.3, 0.18, 1.2, 0.04); D.de([0.26, 0.02, 0.03, 0.1]); D.caja(0, 1.1, 0, 0.8, 0.012, 1.22); D.caja(0, 0.62, 0.61, 0.8, 0.5, 0.012); for (const [x, h] of [[-0.85, 0.34], [-0.7, 0.22], [0.8, 0.3], [0.94, 0.18]]) vela(D, x, 1.1, -0.1 + h, h); D.de(ORO); D.torno([[0.13, 1.1], [0.04, 1.14], [0.03, 1.26], [0.12, 1.36], [0.13, 1.46]], 8, { z: -0.2 }); },
  trono({ P, D }) { P.caja(0, 0, 0.1, 2.4, 0.22, 2, 0.04); P.caja(0, 0.22, 0, 1.5, 0.45, 1.1, 0.03); P.caja(0, 0.22, -0.5, 1.7, 2.5, 0.35, 0.05, 0.94); P.caja(0, 2.72, -0.5, 0.9, 0.7, 0.33, 0.2, 0.7); for (const s of [-1, 1]) { P.caja(s * 0.68, 0.67, 0.05, 0.28, 0.42, 1.05, 0.04); P.caja(s * 0.98, 0.22, -0.5, 0.3, 3.1, 0.42, 0.12, 0.8); D.de(HUESO); D.bola(s * 0.68, 1.2, 0.5, 0.13, 1.1, 1.2); } D.de([0.2, 0.015, 0.03, 0.1]); D.caja(0, 0.67, 0.05, 1.0, 0.08, 0.95, 0.03); D.caja(0, 0.9, -0.31, 0.9, 1.5, 0.03); },
  estatua({ P, D }) {
    P.caja(0, 0, 0, 1.3, 0.5, 1.3, 0.05); P.caja(0, 0.5, 0, 1.1, 0.16, 1.1, 0.04);
    P.torno([[0.46, 0.66], [0.42, 1.0], [0.34, 1.6], [0.3, 1.95], [0.4, 2.25], [0.34, 2.42], [0.13, 2.52]], 10, { sz: 0.78 });
    P.torno([[0.17, 2.44], [0.2, 2.6], [0.19, 2.78], [0.1, 2.93], [0.001, 2.98]], 9, { z: 0.03 });
    for (const s of [-1, 1]) { P.palo(s * 0.36, 2.28, 0, s * 0.3, 1.85, 0.24, 0.1, 7); P.palo(s * 0.3, 1.85, 0.24, 0.02 * s, 1.78, 0.42, 0.075, 7); }
    P.caja(0, 0.72, 0.42, 0.11, 1.0, 0.035); P.caja(0, 1.7, 0.42, 0.42, 0.07, 0.07); P.caja(0, 1.76, 0.42, 0.06, 0.24, 0.06);
    D.de([0.005, 0.005, 0.006, 0]); D.bola(0, 2.66, 0.13, 0.115, 1.25, 0.8, 8);
  },
  velas({ D, o, rnd }) { const n = 3 + (o.v % 4); D.de([0.3, 0.26, 0.18, 0.2]); D.torno([[0.24, 0], [0.2, 0.02], [0.001, 0.025]], 9); for (let k = 0; k < n; k++) { const a = k * 2.4, r = k ? 0.07 + rnd() * 0.1 : 0; vela(D, Math.cos(a) * r, 0, Math.sin(a) * r, 0.1 + rnd() * 0.3); } },
  huesos({ D, o, rnd }) { const n = 4 + (o.v % 6); D.de(HUESO); for (let k = 0; k < n; k++) { const a = rnd() * 6.28, r = rnd() * 0.5, b = rnd() * 6.28, l = 0.16 + rnd() * 0.16, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.03 + rnd() * 0.08; D.palo(x - Math.cos(b) * l, y, z - Math.sin(b) * l, x + Math.cos(b) * l, y + rnd() * 0.05, z + Math.sin(b) * l, 0.018, 4); } for (let k = 0; k < 1 + (o.v % 3); k++) { const x = (rnd() - 0.5) * 0.7, z = (rnd() - 0.5) * 0.7, y = 0.1; D.de(HUESO); D.bola(x, y, z, 0.105, 0.95, 1.2, 7); D.caja(x, y - 0.1, z + 0.09, 0.1, 0.07, 0.08); D.de([0.02, 0.015, 0.01, 0]); for (const s of [-1, 1]) D.bola(x + s * 0.04, y + 0.015, z + 0.105, 0.025, 1, 0.8, 5); } },
  urna({ P, o }) { const e = 0.85 + (o.v % 5) * 0.08; P.torno([[0.13, 0], [0.16, 0.03], [0.28, 0.25], [0.29, 0.38], [0.2, 0.55], [0.12, 0.62], [0.17, 0.7], [0.13, 0.7], [0.09, 0.6]].map(([a, b]) => [a * e, b * e]), 11); },
  barril({ D }) { D.de(MADERA); D.torno([[0.3, 0], [0.37, 0.25], [0.39, 0.5], [0.37, 0.75], [0.3, 1], [0.27, 1], [0.27, 0.94]], 14); D.de(MADERA2); D.cara(Array.from({ length: 14 }, (_, k) => [Math.cos(k * 0.4488) * 0.275, 0.945, Math.sin(k * 0.4488) * 0.275]), [0, 1, 0]); D.de(HIERRO); for (const y of [0.17, 0.79]) D.torno([[0.355, y - 0.03], [0.372, y], [0.372, y + 0.04], [0.355, y + 0.06]].map(([r, h]) => [r + 0.008, h]), 12); },
  caja({ D, o }) { D.de(MADERA2); D.caja(0, 0.02, 0, 0.78, 0.74, 0.78); D.de(MADERA); for (const s of [-1, 1]) for (const y of [0, 0.66]) { D.caja(s * 0.37, y, 0, 0.1, 0.12, 0.84); D.caja(0, y, s * 0.37, 0.84, 0.12, 0.1); } for (const a of [-1, 1]) for (const b of [-1, 1]) D.caja(a * 0.37, 0, b * 0.37, 0.11, 0.78, 0.11); },
  banco({ D }) { D.de(MADERA); D.caja(0, 0.42, 0, 2, 0.07, 0.4, 0.015); D.de(MADERA2); for (const s of [-1, 1]) D.caja(s * 0.8, 0, 0, 0.09, 0.42, 0.34); D.caja(0, 0.18, 0, 1.6, 0.07, 0.05); },
  escombros({ P, o, rnd }) { P.roca(0, 0, 0, 0.42, rnd); for (let k = 0; k < 6; k++) { const a = rnd() * 6.28, r = 0.4 + rnd() * 0.6; P.roca(Math.cos(a) * r, 0, Math.sin(a) * r, 0.08 + rnd() * 0.18, rnd); } },
  estandarte({ D, o, estilo }) {
    D.de(HIERRO); D.palo(-0.62, 0, 0.12, 0.62, 0, 0.12, 0.022); for (const s of [-1, 1]) { D.palo(s * 0.4, 0, 0.12, s * 0.4, 0, 0, 0.016); D.bola(s * 0.65, 0, 0.12, 0.045); }
    const c = estilo.tela, N = 5; D.de([...c, 0.1, 3]); const z = (x, k) => 0.12 + Math.sin(x * 7 + 1) * 0.02 * k, H = 2.1;
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const x0 = -0.5 + i / N, x1 = x0 + 1 / N, y0 = -H * k / 4, y1 = -H * (k + 1) / 4, pico = x => (k === 3 ? -0.45 * (1 - Math.abs(x) * 2) : 0); D.de(i === 0 || i === N - 1 ? [0.5, 0.36, 0.12, 0.3] : [...c, 0.1, 3]); for (const s of [1, -1]) D.cara([[x0, y0, z(x0, k) + s * 0.004], [x1, y0, z(x1, k) + s * 0.004], [x1, y1 + pico(x1), z(x1, k + 1) + s * 0.004], [x0, y1 + pico(x0), z(x0, k + 1) + s * 0.004]], [0, 0, s]); }
    D.de([0.5, 0.36, 0.12, 0.3]); D.caja(0, -1.25, 0.15, 0.09, 0.62, 0.01); D.caja(0, -0.95, 0.15, 0.34, 0.09, 0.01);
  },
  monedas({ D, rnd }) { D.de([0.62, 0.38, 0.09, 0.95]); D.torno([[0.55, 0], [0.4, 0.13], [0.2, 0.25], [0.001, 0.3]], 11); for (let k = 0; k < 46; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.75, h = Math.max(0.006, 0.3 - r * 0.55); D.de([0.8 + rnd() * 0.2, 0.52 + rnd() * 0.1, 0.14, 1]); D.sub(Math.cos(a) * r, h, Math.sin(a) * r, (rnd() - 0.5) * 0.9, 0, (rnd() - 0.5) * 0.9); D.torno([[0.05, 0], [0.05, 0.012], [0.001, 0.012]], 7); } D.suelta(); },
  // --- catedral (js/mazmorras/catedral.js) ---
  pilar({ P, o }) { // pilar con un baquetón que sube por el muro de la nave hasta la bóveda
    const r = o.radio, h = o.alto, H = o.sube; P.caja(0, 0, 0, r * 2.9, 0.5, r * 2.9, 0.1); P.caja(0, 0.5, 0, r * 2.5, 0.35, r * 2.5, 0.12);
    const alturas = [0.85, h * 0.35, h * 0.68, h - 0.9]; for (let i = 0; i < 3; i++) P.torno([[r * 0.86, alturas[i]], [r * 0.86, alturas[i + 1]]], 12, { uvR: r });
    for (const [x, z] of [[1, 0], [-1, 0], [0, -1]]) for (let i = 0; i < 3; i++) P.torno([[r * 0.27, alturas[i]], [r * 0.27, alturas[i + 1]]], 6, { x: x * r * 0.9, z: z * r * 0.9, uvR: r * 0.4 });
    P.torno([[r * 0.95, h - 0.9], [r * 1.12, h - 0.8], [r * 1.02, h - 0.7], [r * 1.12, h - 0.5], [r * 1.6, h - 0.12]], 12, { uvR: r }); P.caja(0, h - 0.14, 0, r * 3.1, 0.34, r * 3.1, 0.05);
    const n = Math.ceil((H - 0.85) / 3); for (let i = 0; i < n; i++) P.torno([[r * 0.34, 0.85 + (H - 1.6) * i / n], [r * 0.34, 0.85 + (H - 1.6) * (i + 1) / n]], 8, { z: r * 0.92, uvR: r * 0.5 });
    P.torno([[r * 0.38, H - 0.75], [r * 0.5, H - 0.65], [r * 0.42, H - 0.55], [r * 0.85, H - 0.1], [r * 0.85, H + 0.12]], 8, { z: r * 0.92, uvR: r * 0.5 });
  },
  vidriera({ P, D, o, estilo }) {
    const { a, h, f } = o, N = 4, paso = h / 9, alto = x => h + f * ojiva(x / a), c = tinteCristal(estilo), g = 0.03; D.de(PLOMO);
    for (let i = 0; i < 12; i++) { const x0 = -a + 2 * a * i / 12, x1 = x0 + a / 6; D.cara([[x0, 0, 0.1], [x1, 0, 0.1], [x1, alto(x1), 0.1], [x0, alto(x0), 0.1]], [0, 0, 1]); }
    for (let i = 0; i < N; i++) for (let y = 0, k = 0; y < h + f; y += paso, k++) {
      const x0 = -a + 2 * a * i / N + g, x1 = -a + 2 * a * (i + 1) / N - g, t0 = alto(x0) - g, t1 = alto(x1) - g, y0 = y + g; if (y0 > Math.max(t0, t1) - 0.05) break;
      const borde = i === 0 || i === N - 1, y1 = y + paso - g, q = borde ? ((k + i) % 2 ? 0 : 1) : (k % 4 === 1 || k % 4 === 2) ? 2 : (k + o.v) % 3 ? 0 : 3;
      D.de(c(q, 0.8 + ((k * 7 + i * 3 + o.v) % 5) * 0.12)); const A = Math.min(y1, t0), B = Math.min(y1, t1); if (A < y0 + 0.02 && B < y0 + 0.02) continue; D.cara([[x0, y0, 0.13], [x1, y0, 0.13], [x1, Math.max(B, y0), 0.13], [x0, Math.max(A, y0), 0.13]], [0, 0, 1]);
    }
    P.caja(0, -0.5, 0.18, a * 2 + 1.5, 0.42, 0.7, 0.12); for (const s of [-1, 1]) for (const y of [0, h / 2]) P.caja(s * (a + 0.26), y - 0.09, 0.14, 0.52, h / 2 + 0.09, 0.5);
    for (const x of [0]) P.caja(x, 0, 0.16, 0.14, alto(x) - 0.02, 0.14);
    const n = 12, pt = (u, m) => [u * (a + m), h + (f + m) * ojiva(u)];
    for (let i = 0; i < n; i++) { // arco apuntado de la ventana
      const u0 = Math.cos(Math.PI * i / n), u1 = Math.cos(Math.PI * (i + 1) / n), A = pt(u0, 0), B = pt(u1, 0), C = pt(u1, 0.52), E = pt(u0, 0.52); P.cara([[...A, 0.39], [...B, 0.39], [...C, 0.39], [...E, 0.39]], [0, 0, 1]);
      const m = [A[1] - B[1], B[0] - A[0]], l = Math.hypot(...m) || 1, s = m[0] * (A[0] + B[0]) / 2 + m[1] * (A[1] - h) > 0 ? -1 : 1; for (const [p, q, d] of [[A, B, s], [E, C, -s]]) P.cara([[...p, 0], [...q, 0], [...q, 0.39], [...p, 0.39]], [m[0] / l * d, m[1] / l * d, 0]);
    }
  },
  roseton({ P, D, o, estilo }) {
    const R = o.radio, S = 16, c = tinteCristal(estilo), anillos = [0, 0.16, 0.42, 0.74, 1], pt = (r, t, z) => [Math.cos(t) * r, Math.sin(t) * r, z];
    D.de(PLOMO); D.cara(Array.from({ length: 32 }, (_, k) => pt(R, Math.PI * k / 16, 0.1)), [0, 0, 1]);
    for (let i = 0; i < 4; i++) for (let k = 0; k < S; k++) {
      const d = i ? 0.035 / Math.max(0.2, anillos[i]) / R : 0, t0 = Math.PI * 2 * k / S + d, t1 = Math.PI * 2 * (k + 1) / S - d, r0 = R * anillos[i] + (i ? 0.05 : 0), r1 = R * anillos[i + 1] - 0.05, tm = (t0 + t1) / 2;
      D.de(c([2, 1, 0, k % 2 ? 2 : 1][i], 0.85 + ((k * 5 + i) % 4) * 0.12)); const petalo = i === 2 || i === 3 ? 1.05 : 1; D.cara(i ? [pt(r0, t0, 0.13), pt(r0, t1, 0.13), pt(r1, t1, 0.13), pt(Math.min(R - 0.03, r1 * petalo), tm, 0.13), pt(r1, t0, 0.13)] : [[0, 0, 0.13], pt(r1, t0, 0.13), pt(r1, t1, 0.13)], [0, 0, 1]);
    }
    P.sub(0, 0, 0, Math.PI / 2, 0, 0); P.torno([[R - 0.02, 0], [R, 0.42], [R + 0.3, 0.5], [R + 0.55, 0.36], [R + 0.7, 0]], 32, { uvR: R }); P.torno([[R * 0.13, 0.1], [R * 0.14, 0.26], [R * 0.18, 0.26], [R * 0.19, 0.1]], 16); P.suelta();
    for (let k = 0; k < S / 2; k++) { const t = Math.PI * 4 * k / S, p = pt(R * 0.17, t, 0.17), q = pt(R, t, 0.17); P.palo(...p, ...q, 0.07, 5); }
  },
  lampara({ D, o, rnd }) { // corona de velas colgada de la bóveda
    const R = o.radio, n = 12; D.de(HIERRO); D.torno([[R - 0.07, 0], [R - 0.07, 0.14], [R + 0.07, 0.14], [R + 0.07, 0], [R - 0.07, 0]], 20); D.torno([[R * 0.5, 0.45], [R * 0.5, 0.54], [R * 0.5 + 0.06, 0.54], [R * 0.5 + 0.06, 0.45]], 14);
    for (let k = 0; k < 4; k++) { const a = Math.PI * k / 2, c = Math.cos(a), s = Math.sin(a); D.palo(c * R, 0.1, s * R, 0, 2.4, 0, 0.03); D.palo(c * R, 0.07, s * R, c * R * 0.5, 0.5, s * R * 0.5, 0.025); } D.palo(0, 2.4, 0, 0, o.cadena, 0, 0.045, 5);
    for (let k = 0; k < n; k++) { const a = Math.PI * 2 * (k + 0.5) / n; vela(D, Math.cos(a) * R, 0.14, Math.sin(a) * R, 0.2 + rnd() * 0.14); }
  },
  baranda({ P, o }) { // balaustrada recta o en cuesta: `sube` es lo que gana hacia +x en todo su largo
    const l = o.largo, k = (o.sube || 0) / l, tira = (y, h, d) => { const a = l / 2, p = (x, q) => [x, y + k * x + q], n = Math.hypot(1, k);
      for (const s of [1, -1]) P.cara([[...p(-a, 0), s * d / 2], [...p(a, 0), s * d / 2], [...p(a, h), s * d / 2], [...p(-a, h), s * d / 2]], [0, 0, s]); for (const [q, s] of [[h, 1], [0, -1]]) P.cara([[...p(-a, q), -d / 2], [...p(a, q), -d / 2], [...p(a, q), d / 2], [...p(-a, q), d / 2]], [-k / n * s, s / n, 0]); for (const s of [-1, 1]) P.cara([[...p(s * a, 0), -d / 2], [...p(s * a, 0), d / 2], [...p(s * a, h), d / 2], [...p(s * a, h), -d / 2]], [s, 0, 0]); };
    tira(-0.45, 0.65, 0.5); tira(0.86, 0.17, 0.42); const n = Math.max(2, Math.round(l / 0.5)); for (let i = 0; i < n; i++) { const x = l * ((i + 0.5) / n - 0.5), y = 0.2 + k * x; P.torno([[0.085, y], [0.05, y + 0.12], [0.1, y + 0.32], [0.05, y + 0.54], [0.08, y + 0.68]], 6, { x }); }
  },
  alfombra({ D, o, estilo }) { // tendida en el suelo o, con `cae`, bajando peldaño a peldaño
    const a = o.ancho / 2, oro = [0.42, 0.27, 0.08, 0.2, 3], tela = [...estilo.tela.map(v => v * 0.8), 0.08, 3], n = o.peldanos || Math.ceil(o.largo / 1.6), l = o.largo / n, h = (o.cae || 0) / n;
    for (let k = 0; k < n; k++) for (const [x0, x1, c] of [[-a, -a + 0.09, tela], [-a + 0.09, -a + 0.26, oro], [-a + 0.26, 0, tela], [0, a - 0.26, tela], [a - 0.26, a - 0.09, oro], [a - 0.09, a, tela]]) {
      const z = -o.largo / 2 + k * l, z1 = z + l + (h ? 0.035 : 0), y = (h ? o.cae - (k + 0.5) * h : 0) + 0.025; D.de(c); D.cara([[x0, y, z], [x1, y, z], [x1, y, z1], [x0, y, z1]], [0, 1, 0]); if (h) D.cara([[x0, y, z1], [x1, y, z1], [x1, y - h, z1], [x0, y - h, z1]], [0, 0, 1]);
    }
  },
  portal({ P }) { for (const s of [-1, 1]) { P.caja(s * 1.35, 0, 0, 0.7, 2.3, 0.7, 0.04, 0.94); P.caja(s * 1.35, 0, 0, 0.95, 0.3, 0.95, 0.05); } arcoPiedra(P, 1.05, 2.3, 1.0, 0.5, 0.66, 0); }
};
const PLOMO = [0.006, 0.007, 0.01, 0];
// Colores de las vidrieras, llevados hacia el tono del estilo
const CRISTALES = [[0.04, 0.13, 0.75], [0.62, 0.03, 0.05], [0.95, 0.52, 0.1], [0.06, 0.42, 0.3]];
const tinteCristal = estilo => { const t = estilo.colores.cristal, m = Math.max(...t); return (q, k) => [...CRISTALES[q].map((v, i) => (v * 0.7 + 0.3 * v * t[i] / m) * k * 0.62), 1.75, 5]; };
function vela(D, x, y, z, h) { D.de(CERA); D.torno([[0.04, y], [0.035, y + h - 0.01], [0.012, y + h]], 7, { x, z }); D.de([1, 0.62, 0.2, 4]); D.torno([[0.004, y + h], [0.017, y + h + 0.03], [0.001, y + h + 0.1]], 5, { x, z }); }

// Arco de dovelas: semiancho a, arranque h, flecha f; grosor `g` hacia fuera y fondo `p`, centrado en z
export function arcoPiedra(P, a, h, f, g, p, z, n = 11) {
  const pt = (t, m) => [Math.cos(t) * (a + m), h + Math.sin(t) * (f + m)];
  for (let i = 0; i < n; i++) {
    const s = 0.012, t0 = Math.PI * i / n + s, t1 = Math.PI * (i + 1) / n - s, sal = i === (n - 1) / 2 ? 0.06 : 0, A = pt(t0, 0), B = pt(t1, 0), C = pt(t1, g + sal), D = pt(t0, g + sal), tm = (t0 + t1) / 2, zz = p / 2 + sal * 0.6;
    for (const l of [1, -1]) P.cara([[...A, z + l * zz], [...B, z + l * zz], [...C, z + l * zz], [...D, z + l * zz]], [0, 0, l]);
    P.cara([[...A, z - zz], [...B, z - zz], [...B, z + zz], [...A, z + zz]], [-Math.cos(tm), -Math.sin(tm), 0]);
    P.cara([[...D, z - zz], [...C, z - zz], [...C, z + zz], [...D, z + zz]], [Math.cos(tm), Math.sin(tm), 0]);
  }
}

// Todo lo que va fijo, por sala: { piedra, pintado } con sus vértices
export function amueblarMallas(rej, estilo, luces) {
  const { plano } = rej, out = plano.espacios.map(() => ({ piedra: new Taller(), pintado: new Taller() }));
  plano.objetos.forEach((o, i) => {
    const f = PIEZAS[o.t]; if (!f) return;
    const e = plano.espacios[o.e], y = (e.tipo === 'escalera' ? 0 : -e.piso * ALTO_PISO) + (o.y || 0), { piedra: P, pintado: D } = out[o.e];
    P.en(o.x, y, o.z, o.r || 0, o.escala || 1); D.en(o.x, y, o.z, o.r || 0, o.escala || 1); P.de([1, 1, 1, 0.2]);
    f({ P, D, o, estilo, rnd: azar(i * 77 + plano.semilla) });
    P.suelta(); D.suelta();
  });
  // jambas y arcos de las puertas, a los dos lados del muro
  for (const p of rej.puertas) {
    const [dx, dz] = p.eje === 'x' ? [1, 0] : [0, 1];
    for (const s of [-1, 1]) {
      const v = rej.celda(p.x + dx * s, p.y + 0.3, p.z + dz * s); if (!v || v.e.tipo !== 'sala') continue;
      const P = out[v.e.id].piedra; P.en(p.x + dx * s * 0.5, p.y, p.z + dz * s * 0.5, dx ? (s > 0 ? 90 : 270) : (s > 0 ? 0 : 180)); P.de([1, 1, 1, 0.2]);
      for (const l of [-1, 1]) { P.caja(l * 1.7, 0, 0.02, 0.62, 2.05, 0.44, 0); P.caja(l * 1.72, 0, 0.05, 0.78, 0.32, 0.56, 0.05); P.caja(l * 1.7, 1.93, 0.04, 0.74, 0.16, 0.54, 0.03); }
      arcoPiedra(P, 1.4, 2.06, 0.86, 0.58, 0.44, 0.02, 13);
    }
  }
  // nervios de las bóvedas entre columnas y zócalo de las salas
  for (const e of plano.espacios) {
    if (e.tipo !== 'sala') continue;
    const P = out[e.id].piedra, r = e.rects[0], y = -e.piso * ALTO_PISO, { nx = 1, nz = 1, tipo } = e.boveda, w = r[2] - r[0], d = r[3] - r[1], f = e.alto - e.arranque;
    P.de([1, 1, 1, 0.2]);
    if (tipo === 'catedral') { piedraCatedral(P, rej, e); continue; }
    const nervio = (x, z, giro, a) => { P.en(x, y, z, giro); arcoPiedra(P, a, e.arranque - 0.16, f, 0.24, 0.5, 0, 12); };
    if (tipo === 'arista' && nx * nz > 1) {
      const lw = w / nx, ld = d / nz;
      for (let i = 0; i < nx; i++) for (let j = 1; j < nz; j++) nervio(r[0] + lw * (i + 0.5), r[1] + ld * j, 0, lw / 2 - 0.05);
      for (let i = 1; i < nx; i++) for (let j = 0; j < nz; j++) nervio(r[0] + lw * i, r[1] + ld * (j + 0.5), 90, ld / 2 - 0.05);
    } else if (tipo === 'canon') { const enX = w <= d, largo = enX ? d : w, n = Math.max(2, Math.round(largo / 3.2)); for (let k = 1; k < n; k++) { const t = largo * k / n; if (Math.abs(t - largo / 2) < 1.9 && (e.ladosPuerta || []).some(l => (enX ? 'oe' : 'ns').includes(l))) continue; enX ? nervio(r[0] + w / 2, r[1] + t, 0, w / 2 - 0.05) : nervio(r[0] + t, r[1] + d / 2, 90, d / 2 - 0.05); for (const s of [-1, 1]) { P.caja(s * ((enX ? w : d) / 2 - 0.16), 0, 0, 0.36, e.arranque - 0.05, 0.5); P.caja(s * ((enX ? w : d) / 2 - 0.2), e.arranque - 0.4, 0, 0.5, 0.26, 0.66, 0.05); } } }
    else if (tipo === 'plana') { const D = out[e.id].pintado, enX = w <= d, largo = enX ? d : w, n = Math.round(largo / 1.8); D.de(MADERA2); for (let k = 0; k < n; k++) { const t = largo * (k + 0.5) / n; enX ? D.en(r[0] + w / 2, y, r[1] + t) : D.en(r[0] + t, y, r[1] + d / 2, 90); D.caja(0, e.alto - 0.3, 0, enX ? w : d, 0.3, 0.26); } }
  }
  return out;
}
