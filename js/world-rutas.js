// Caminos que buscan solos la ruta suave (js/world-api.js): paths[].route 'gentle', patch({ updatePaths }), WorldAPI.findRoute
// y el arreglo de PATH_STEEP. Busca sobre el relieve (A*), rodea agua, paredes y objetos, y usa los puentes que ya haya.
import { medidorAgua } from './world-medicion.js';

const RAD = Math.PI / 180, GR = 180 / Math.PI;
const r1 = v => Math.round(v * 10) / 10;
const LIBRES = new Set(['bosque', 'plantio', 'fauna', 'animales', 'camara', 'viento', 'inicio', 'meta', 'checkpoint', 'anillo', 'arco_roca', 'puerta_monumental', 'puente', 'puente_colgante', 'arbol', 'pueblo', 'lago', 'agua']);
const esPuente = (E, el) => el.tipo === 'puente_colgante' || (el.tipo === 'construccion' && E.CONSTRUCCIONES.resolver(el.props).def.g === 'Puentes');

// Extremos de un puente: su largo va a lo largo de su eje izquierda-derecha
export function extremosPuente(E, el) {
  const largo = (el.tipo === 'construccion' ? E.CONSTRUCCIONES.resolver(el.props).largo : Number(el.props.largo) || 22) * (el.escala || 1);
  const c = Math.cos((el.rotY || 0) * RAD) * largo / 2, s = Math.sin((el.rotY || 0) * RAD) * largo / 2;
  return [{ x: el.x - c, z: el.z + s }, { x: el.x + c, z: el.z - s }];
}

// Tramo más empinado de un camino ya trazado (en grados), medido cada 6 m. S: E.muestrearCamino(c, 2)
export function pendienteCamino(E, esc, S, enPuente) {
  let peor = 0, en = 0, largo = 0; const y = q => E.alturaEn(esc, q.x, q.z);
  for (let i = 3; i < S.length; i++) {
    const a = S[i - 3], b = S[i];
    if (enPuente && enPuente(b.x, b.z)) continue;
    const g = Math.atan(Math.abs(y(b) - y(a)) / Math.max(0.5, Math.hypot(b.x - a.x, b.z - a.z))) * GR;
    if (g > 20) largo += 2;
    if (g > peor) { peor = g; en = i - 1; }
  }
  return { peor, en, largo };
}

// Bases que ya están llanas y que un camino no debe deformar (opts.bases de E.ajustarTerrenoACamino)
export function basesLlanas(E, esc, tipos) {
  const out = [];
  for (const el of esc.elementos || []) {
    if (!tipos.has(el.tipo) || el.tipo === 'inicio' || el.y > 0.35) continue;
    const r = Math.max(2.5, Math.min(12, (E.radioElemento(el) || 3) * 0.95)), h = E.alturaEn(esc, el.x, el.z);
    let llana = true;
    for (let k = 0; k < 8 && llana; k++) if (Math.abs(E.alturaEn(esc, el.x + Math.cos(k * Math.PI / 4) * r * 0.75, el.z + Math.sin(k * Math.PI / 4) * r * 0.75) - h) > 0.35) llana = false;
    if (llana) out.push({ x: el.x, z: el.z, r, h });
  }
  return out;
}

function monticulo() { // cola de prioridad mínima
  const v = [];
  return {
    get size() { return v.length; },
    push(q) { let i = v.push(q) - 1; while (i) { const p = (i - 1) >> 1; if (v[p][0] <= v[i][0]) break; [v[p], v[i]] = [v[i], v[p]]; i = p; } },
    pop() {
      const t = v[0], u = v.pop(); if (v.length) { v[0] = u; let i = 0; for (;;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < v.length && v[k][0] < v[m][0]) m = k; if (m === i) break;[v[m], v[i]] = [v[i], v[m]]; i = m; } }
      return t;
    }
  };
}
const PASOS = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if ((a || b) && !(Math.abs(a) !== 1 && Math.abs(b) !== 1 && !(a % 2) && !(b % 2))) PASOS.push([a, b, Math.hypot(a, b)]);

// Una búsqueda entre dos puntos. lim: pendiente (tangente) a partir de la cual un paso empieza a costar
function buscar(E, esc, A, B, o, lim) {
  const T = esc.terreno.tam, G = Math.max(3, T / 110), m = T / 2 - 7, n = Math.floor(2 * m / G) + 1, N = n * n;
  const X = i => -m + i * G, y = (x, z) => E.alturaEn(esc, x, z), agua = medidorAgua(E, esc);
  const H = new Float32Array(N), libre = new Uint8Array(N), lado = new Float32Array(N);
  const estorbos = (esc.elementos || []).filter(el => !LIBRES.has(el.tipo) && !esPuente(E, el)).map(el => {
    const ob = el.tipo === 'construccion' ? E.CONSTRUCCIONES.resolver(el.props) : null;
    if (ob && ob.def.modo === 'tramo') return { eje: extremosPuente(E, el), r: 1 + o.ancho / 2 };
    return { x: el.x, z: el.z, r: Math.min(30, E.radioElemento(el) || 1) * 0.85 + o.ancho / 2 };
  }).filter(q => ![A, B].some(p => q.x != null && Math.hypot(p.x - q.x, p.z - q.z) < q.r + 1));
  const choca = (x, z) => estorbos.some(q => {
    if (!q.eje) return Math.hypot(q.x - x, q.z - z) < q.r;
    const [a, b] = q.eje, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < q.r;
  });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = X(i), z = X(j), k = j * n + i; H[k] = y(x, z);
    libre[k] = agua(x, z) > H[k] - 0.25 || choca(x, z) ? 0 : 1;
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, gx = (H[j * n + Math.min(n - 1, i + 1)] - H[j * n + Math.max(0, i - 1)]) / (2 * G), gz = (H[Math.min(n - 1, j + 1) * n + i] - H[Math.max(0, j - 1) * n + i]) / (2 * G);
    lado[k] = Math.max(0, Math.hypot(gx, gz) - 0.6) * 4; // por una ladera muy inclinada habría que cortar una cornisa
  }
  const celda = p => { // la libre más cercana
    const ci = Math.round((p.x + m) / G), cj = Math.round((p.z + m) / G); let mejor = -1, d = 1e9;
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const i = ci + a, j = cj + b; if (i < 0 || j < 0 || i >= n || j >= n || !libre[j * n + i]) continue; const q = Math.hypot(X(i) - p.x, X(j) - p.z); if (q < d) { d = q; mejor = j * n + i; } }
    return mejor;
  };
  const ini = celda(A), fin = celda(B); if (ini < 0 || fin < 0) return null;
  const saltos = new Map();
  for (const el of esc.elementos || []) if (esPuente(E, el)) {
    const [p, q] = extremosPuente(E, el), a = celda(p), b = celda(q); if (a < 0 || b < 0 || a === b) continue;
    for (const [s, t, u, v] of [[a, b, p, q], [b, a, q, p]]) { if (!saltos.has(s)) saltos.set(s, []); saltos.get(s).push([t, Math.hypot(u.x - v.x, u.z - v.z), u, v]); }
  }
  const D = new Float64Array(N).fill(Infinity), P = new Int32Array(N).fill(-1), via = new Map(), Q = monticulo(), xf = X(fin % n), zf = X(Math.floor(fin / n));
  const llega = (de, a, c, puente) => { if (c >= D[a] - 1e-9) return; D[a] = c; P[a] = de; if (puente) via.set(a, puente); else via.delete(a); Q.push([c + Math.hypot(X(a % n) - xf, X(Math.floor(a / n)) - zf), a, c]); };
  D[ini] = 0; Q.push([0, ini, 0]);
  while (Q.size) {
    const [, k, c] = Q.pop(); if (k === fin) break; if (c > D[k]) continue;
    const i = k % n, j = Math.floor(k / n);
    for (const [a, b, l] of PASOS) {
      const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= n || v >= n) continue;
      const q = v * n + u; if (!libre[q]) continue;
      if (l > 1.5) { const x = (X(i) + X(u)) / 2, z = (X(j) + X(v)) / 2; if (agua(x, z) > y(x, z) - 0.25 || choca(x, z)) continue; } // paso largo: que no salte un arroyo
      const L = l * G, g = Math.abs(H[q] - H[k]) / L;
      llega(k, q, c + L * (1 + Math.max(0, g - lim) ** 2 * 900 + lado[q]));
    }
    for (const [q, L, p1, p2] of saltos.get(k) || []) llega(k, q, c + L, [p1, p2]);
  }
  if (!Number.isFinite(D[fin])) return null;
  const pts = []; let puentes = 0;
  for (let k = fin; k >= 0; k = P[k]) { pts.push({ x: X(k % n), z: X(Math.floor(k / n)) }); if (via.has(k)) { const [p1, p2] = via.get(k); pts.push({ x: p2.x, z: p2.z, fijo: true }, { x: p1.x, z: p1.z, fijo: true }); puentes++; } }
  pts.reverse(); pts[0] = Object.assign({}, A, { fijo: true }); pts[pts.length - 1] = Object.assign({}, B, { fijo: true });
  // Quita el escalonado de la rejilla y los puntos que sobran
  let s = pts;
  for (let v = 0; v < 2; v++) s = s.map((p, i) => p.fijo ? p : { x: (s[i - 1].x + 2 * p.x + s[i + 1].x) / 4, z: (s[i - 1].z + 2 * p.z + s[i + 1].z) / 4 });
  const queda = new Uint8Array(s.length), dp = (a, b) => {
    let d = 0, en = -1; const l = Math.hypot(s[b].x - s[a].x, s[b].z - s[a].z) || 1;
    for (let i = a + 1; i < b; i++) { const e = s[i].fijo ? 1e6 : Math.abs((s[b].x - s[a].x) * (s[a].z - s[i].z) - (s[a].x - s[i].x) * (s[b].z - s[a].z)) / l; if (e > d) { d = e; en = i; } }
    if (d > G * 0.45) { queda[en] = 1; dp(a, en); dp(en, b); }
  };
  queda[0] = queda[s.length - 1] = 1; dp(0, s.length - 1);
  return { points: s.filter((p, i) => queda[i]).map(p => ({ x: r1(p.x), z: r1(p.z) })), puentes };
}

// Cómo quedaría el camino una vez allanado, sin tocar el mundo
function ensayar(E, esc, points, o) {
  const copia = Object.assign({}, esc, { caminos: [], terreno: Object.assign({}, esc.terreno, { alturas: esc.terreno.alturas.slice(), materiales: esc.terreno.materiales.slice() }) });
  const c = E.crearCamino(copia, { nombre: 'ensayo', tipo: o.tipo || 'tierra', ancho: o.ancho, puntos: points.map(p => ({ x: p.x, z: p.z })) });
  if (o.ajustar !== false) E.ajustarTerrenoACamino(copia, c, { margen: Math.max(4, o.ancho * 0.9), bases: o.bases });
  const puentes = (esc.elementos || []).filter(el => esPuente(E, el)).map(el => ({ x: el.x, z: el.z, r: Math.max(6, E.radioElemento(el) || 0) + 3 }));
  const enPuente = (x, z) => puentes.some(p => Math.hypot(p.x - x, p.z - z) < p.r);
  const S = E.muestrearCamino(c, 2), agua = medidorAgua(E, esc);
  const seco = S.every(s => enPuente(s.x, s.z) || !(agua(s.x, s.z) - E.alturaEn(esc, s.x, s.z) > 0.25));
  return Object.assign(pendienteCamino(E, copia, S, enPuente), { seco, d: S[S.length - 1].d });
}

// Ruta por los puntos dados (el primero y el último, y los de paso entre medias).
// → { points, length, maxSlope, ok, bridges } o null si no hay forma de llegar por tierra. ok: cabe en maxSlope y no pisa agua
export function buscarRuta(E, esc, paradas, opts = {}) {
  const o = Object.assign({ ancho: 4 }, opts), max = Number(o.maxSlope) > 0 ? Number(o.maxSlope) : 22;
  let mejor = null;
  for (const f of [0.5, 0.3, 0.75]) {
    let points = [], puentes = 0, falla = false;
    for (let k = 1; k < paradas.length && !falla; k++) {
      const t = buscar(E, esc, paradas[k - 1], paradas[k], o, Math.tan(max * RAD) * f);
      if (!t) falla = true; else { points = points.concat(k > 1 ? t.points.slice(1) : t.points); puentes += t.puentes; }
    }
    if (falla) return null;
    const antes = o.antes || [], despues = o.despues || [], e = ensayar(E, esc, [...antes, ...points, ...despues], o);
    const r = { points, length: r1(e.d), maxSlope: r1(e.peor), ok: e.peor <= max && e.seco, bridges: puentes };
    if (r.ok) return r;
    if (!mejor || r.maxSlope < mejor.maxSlope) mejor = r;
  }
  return mejor;
}

// Rodeo para un camino ya trazado con un tramo empinado en S[i]: cambia solo el tramo malo y, si no basta, cada vez más
export function rodeo(E, esc, c, S, i, opts) {
  const pts = c.puntos, dist = p => { let k = 0, d = 1e9; S.forEach((s, q) => { const l = Math.hypot(s.x - p.x, s.z - p.z); if (l < d) { d = l; k = q; } }); return k; };
  const idx = pts.map(dist); let previo = '';
  for (const margen of [30, 70, Infinity]) {
    const a = Math.max(0, i - margen / 2), b = Math.min(S.length - 1, i + margen / 2);
    if (a + ',' + b === previo) continue; previo = a + ',' + b;
    const limpio = p => ({ x: r1(p.x), z: r1(p.z) }), antes = pts.filter((p, k) => idx[k] < a - 3).map(limpio), despues = pts.filter((p, k) => idx[k] > b + 3).map(limpio);
    const r = buscarRuta(E, esc, [limpio(S[a]), limpio(S[b])], Object.assign({ ancho: c.ancho, tipo: c.tipo, antes, despues }, opts));
    if (r && r.ok) return [...antes, ...r.points, ...despues];
  }
  return null;
}
