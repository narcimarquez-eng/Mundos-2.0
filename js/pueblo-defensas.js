/**
 * Plazas, murallas, foso y castillo de los pueblos con trazado «villa»: la geometría, solo datos (sin Three.js ni DOM).
 * La usa js/pueblo-plano.js; lo que se levanta está en js/pueblo-murallas.js, js/pueblo-castillo.js y js/pueblo-plazas.js.
 *
 * Todo es opcional: un pueblo sin cfg.plaza, cfg.muralla, cfg.foso ni cfg.castillo es el de siempre.
 *
 * Los polígonos son convexos y se guardan por lados: { nx, nz, h } es la recta n·p = h con la normal hacia fuera, así que
 * agrandar uno es sumar a h, y saber si un punto está dentro es comparar.
 *
 * Coordenadas del pueblo en metros, como en el plano: x al este, z al sur, la plaza en (0, 0).
 */
export const PLAZAS = ['redonda', 'soportales', 'triangular', 'escalones'];
export const MURALLAS = ['clasica', 'auto', 'sillares', 'mamposteria', 'tapial', 'empalizada', 'marmol', 'ciclopea', 'ladrillo'];
export const CASTILLOS = ['ninguno', 'torre', 'castillo'];
/** La muralla de cada estilo cuando cfg.muralla es 'auto' */
export const MURALLA_DE = { andaluz: 'tapial', european: 'mamposteria', l2_fantasy: 'marmol', frontier: 'empalizada', fortified: 'sillares', trade: 'ladrillo', dwarven: 'ciclopea', elven: 'marmol' };
/** ¿Es una fortaleza sola? (js/pueblo-fortaleza.js) */
export const esFortaleza = cfg => cfg.trazado === 'villa' && cfg.forma === 'fortaleza';
/** Radio del pueblo y medio lado de su terreno. Lo mismo que radioPueblo y mitadTerrenoPueblo en js/escenario-core.js */
export function medidasPueblo(cfg) { const size = Number(cfg.size) || 3; if (esFortaleza(cfg)) { const R = 28 + size * 7; return { R, mitad: R + 26 }; } const R = 42 + size * 14; return { R, mitad: Math.max(240, (R + 65) * 2) / 2 }; }
export const muroDe = cfg => esFortaleza(cfg) ? (MURALLAS.indexOf(cfg.muralla) > 1 ? cfg.muralla : MURALLA_DE[cfg.style] || 'sillares') : !cfg.hasWalls || !cfg.muralla || cfg.muralla === 'clasica' || !MURALLAS.includes(cfg.muralla) ? null : cfg.muralla === 'auto' ? MURALLA_DE[cfg.style] || 'sillares' : cfg.muralla;
/** Media huella del castillo: ancho (x) y fondo (z; la puerta está en +z) */
export const HUELLA_CASTILLO = { torre: { hx: 9, hz: 9 }, castillo: { hx: 15, hz: 13 } };
/** Foso, en metros desde el eje de la muralla: dónde empieza y cuánto mide de ancho */
export const FOSO = { berma: 3.6, ancho: 9.4, hondo: 1.3, bajo: 0.75, talud: 3.6 };

const TAU = Math.PI * 2;
const mod = (a, n) => ((a % n) + n) % n;
const difAng = (a, b) => mod(a - b + Math.PI, TAU) - Math.PI;

// ---------------------------------------------------------------- polígonos convexos por lados
/** Vértices de un polígono dado por sus lados en orden de ángulo: el vértice i va entre el lado i y el siguiente. */
export function verticesDe(lados) {
  return lados.map((a, i) => {
    const b = lados[(i + 1) % lados.length], d = a.nx * b.nz - a.nz * b.nx;
    return { x: (a.h * b.nz - b.h * a.nz) / d, z: (a.nx * b.h - b.nx * a.h) / d };
  });
}
/** Metros por fuera del polígono (negativo dentro) y el lado al que mira el punto. */
export function fueraDe(lados, x, z) {
  let d = -Infinity, k = 0;
  for (let i = 0; i < lados.length; i++) { const q = lados[i].nx * x + lados[i].nz * z - lados[i].h; if (q > d) { d = q; k = i; } }
  return { d, k };
}
/** De los vértices (en orden de ángulo) a los lados */
function ladosDe(pts) {
  return pts.map((a, i) => { const b = pts[(i + 1) % pts.length], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); let nx = dz / l, nz = -dx / l; if (nx * a.x + nz * a.z < 0) { nx = -nx; nz = -nz; } return { nx, nz, h: nx * a.x + nz * a.z }; });
}
/** Tramos rectos de un polígono por lados: { a, b, L, ux, uz, nx, nz } de vértice a vértice */
export function tramosDe(lados) {
  const v = verticesDe(lados), n = lados.length;
  return lados.map((l, i) => { const a = v[(i + n - 1) % n], b = v[i], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1; return { a, b, L, ux: dx / L, uz: dz / L, nx: l.nx, nz: l.nz, h: l.h }; });
}

// ---------------------------------------------------------------- la plaza
/**
 * Contorno de la plaza, con la iglesia hacia `hacia` (ángulo atan2(z, x)). Devuelve { tipo, giro, pts, lados, tramos,
 * radio(a), dentro(x, z, margen) }; tramos[iglesia] es el lado de la iglesia.
 */
export function trazarPlaza(tipo, size, hacia) {
  const e = [0, 0, 0.94, 1, 1.06, 1.1][size] || 1;
  const local = tipo === 'triangular' ? [[-22, 11.8], [-20, 13.2], [20, 13.2], [22, 11.8], [1.9, -25.5], [-1.9, -25.5]]
    : tipo === 'escalones' ? [[-13.5, 11.6], [13.5, 11.6], [18, 7], [18, -8], [11, -15.5], [-11, -15.5], [-18, -8], [-18, 7]]
    : [[-20, 13.2], [20, 13.2], [20, -13.2], [-20, -13.2]];
  // x local a la derecha de quien mira a la iglesia; z local hacia ella
  const c = Math.cos(hacia), s = Math.sin(hacia), pts = local.map(([x, z]) => ({ x: (z * c - x * s) * e, z: (z * s + x * c) * e }));
  return contornoPlaza(tipo, pts, hacia);
}
/** Lo mismo a partir de sus vértices (convexo, con el centro dentro) */
export function contornoPlaza(tipo, pts, hacia) {
  const c = Math.cos(hacia), s = Math.sin(hacia); pts.sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  const lados = ladosDe(pts), tramos = pts.map((a, i) => { const b = pts[(i + 1) % pts.length], L = Math.hypot(b.x - a.x, b.z - a.z); return { a, b, L, ux: (b.x - a.x) / L, uz: (b.z - a.z) / L, nx: lados[i].nx, nz: lados[i].nz, h: lados[i].h }; });
  let iglesia = 0; tramos.forEach((t, i) => { if (t.nx * c + t.nz * s > tramos[iglesia].nx * c + tramos[iglesia].nz * s) iglesia = i; });
  return {
    tipo, giro: hacia, pts, lados, tramos, iglesia,
    radio(a) { const u = Math.cos(a), v = Math.sin(a); let r = Infinity; for (const l of lados) { const q = l.nx * u + l.nz * v; if (q > 1e-6) r = Math.min(r, l.h / q); } return r; },
    dentro: (x, z, m = 0) => fueraDe(lados, x, z).d <= m
  };
}

// ---------------------------------------------------------------- el castillo
/** Sitio del castillo: en el borde del pueblo, lejos de los caminos y, si hay cuesta, en lo alto. */
export function sitioCastillo(tipo, { R, salidas, eje, alargado, altura, fijo }) {
  const { hx, hz } = HUELLA_CASTILLO[tipo], rc = R - hz + 4;
  let mejor = fijo == null ? null : { a: fijo, x: Math.cos(fijo) * rc, z: Math.sin(fijo) * rc };
  for (let k = 0; k < 72 && fijo == null; k++) {
    const a = k / 72 * TAU, x = Math.cos(a) * rc, z = Math.sin(a) * rc, libre = salidas.length ? Math.min(...salidas.map(s => Math.abs(difAng(a, s)))) : 1.4;
    let y0 = Infinity, y1 = -Infinity;
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const y = altura(x + i * hx * Math.sin(a) + j * hz * Math.cos(a), z - i * hx * Math.cos(a) + j * hz * Math.sin(a)); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const v = Math.min(libre, 1.4) * 3 - (libre < 0.55 ? 20 : 0) + Math.max(-2, Math.min(2.5, (altura(x, z) - altura(0, 0)) * 0.25)) - Math.max(0, y1 - y0 - 3) * 0.6 - (alargado ? Math.abs(Math.cos(a - eje)) * 4 : 0);
    if (!mejor || v > mejor.v + 1e-9) mejor = { v, a, x, z };
  }
  const { a, x, z } = mejor; // la puerta mira a la plaza
  return { tipo, x, z, a, hx, hz, rot: Math.atan2(-Math.cos(a), -Math.sin(a)), puerta: { x: Math.cos(a) * (rc - hz), z: Math.sin(a) * (rc - hz) } };
}
export const enCastillo = (c, x, z, m = 0) => { if (!c) return false; const dx = x - c.x, dz = z - c.z, k = Math.cos(c.rot), s = Math.sin(c.rot); return Math.abs(dx * k - dz * s) < c.hx + m && Math.abs(dx * s + dz * k) < c.hz + m; };
const esquinas = (c, m = 0) => { const k = Math.cos(c.rot), s = Math.sin(c.rot); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = i * (c.hx + m), v = j * (c.hz + m); return { x: c.x + u * k + v * s, z: c.z - u * s + v * k }; }); };

// ---------------------------------------------------------------- la muralla
const MITAD_PUERTA = 13; // lo que ocupa una puerta con sus torres, a cada lado
/**
 * Muralla ceñida al pueblo: el menor polígono de unos cuantos lados que deja dentro todos los puntos { x, z, r }.
 * Cada camino (polilínea que sale del centro) la cruza por mitad de un lado.
 */
export function ceñirMuralla({ lados: fijos, puntos, caminos, castillo, foso, margen = 6, R, giros, paso = 0.56 }) {
  if (fijos) return cerrar(fijos, caminos, castillo, foso);
  const pts = puntos.slice();
  if (castillo) { // pasa por los costados del castillo: medio dentro, medio fuera
    const k = Math.cos(castillo.rot), s = Math.sin(castillo.rot);
    for (const i of [-1, 1]) pts.push({ x: castillo.x + i * castillo.hx * k, z: castillo.z - i * castillo.hx * s, r: -margen });
  }
  const apoyo = (nx, nz) => { let h = -Infinity; for (const p of pts) h = Math.max(h, p.x * nx + p.z * nz + (p.r || 0)); return Math.min(h + margen, R + 14); };
  // Direcciones: las de los caminos (los cruzan de frente), la del castillo y las que rellenan los huecos
  const dirs = [];
  const mete = (a, m, camino) => { a = mod(a, TAU); if (!dirs.some(d => Math.abs(difAng(d.a, a)) < m)) dirs.push({ a, camino }); };
  caminos.forEach(c => mete(c.a, 0.42, true));
  if (castillo) mete(castillo.a, 0.3);
  if (!dirs.length) mete(0.3, 0);
  dirs.sort((p, q) => p.a - q.a);
  const fijas = dirs.slice();
  fijas.forEach((d, i) => {
    const g = fijas.length === 1 ? TAU : mod(fijas[(i + 1) % fijas.length].a - d.a, TAU), n = Math.max(0, Math.round(g / paso) - 1);
    for (let k = 1; k <= n; k++) dirs.push({ a: mod(d.a + g * k / (n + 1) + (giros() - 0.5) * 0.5 * g / (n + 1), TAU) });
  });
  dirs.sort((p, q) => p.a - q.a);
  let lados = dirs.map(d => { const nx = Math.cos(d.a), nz = Math.sin(d.a); return { nx, nz, h: apoyo(nx, nz) + (d.camino ? 0 : giros() * 2.5), camino: d.camino }; });
  // Los lados demasiado cortos se quitan; el sitio que dejan lo cubren sus vecinos
  for (let vuelta = 0; vuelta < 40; vuelta++) {
    const n = lados.length, v = verticesDe(lados), largo = i => { const a = v[(i + n - 1) % n], b = v[i], l = lados[i]; return (b.x - a.x) * -l.nz + (b.z - a.z) * l.nx; };
    let peor = -1, m = 13; for (let i = 0; i < n; i++) { const L = largo(i); if (!lados[i].camino && L < m) { m = L; peor = i; } }
    if (peor < 0 || n <= 5) {
      // que la puerta quepa entre dos torres: se empuja hacia fuera el lado vecino que la aprieta
      let apretado = false;
      for (let i = 0; i < n; i++) {
        if (!lados[i].camino) continue;
        const l = lados[i], a = v[(i + n - 1) % n], b = v[i], da = a.x * l.nz - a.z * l.nx, db = b.x * -l.nz + b.z * l.nx;
        if (da < MITAD_PUERTA) { lados[(i + n - 1) % n].h += 1.5; apretado = true; }
        if (db < MITAD_PUERTA) { lados[(i + 1) % n].h += 1.5; apretado = true; }
      }
      if (!apretado) break; else continue;
    }
    lados.splice(peor, 1);
  }
  return cerrar(lados.map(({ nx, nz, h }) => ({ nx, nz, h })), caminos, castillo, foso);
}
// Con los lados decididos: una puerta donde la cruza cada camino, y el foso
function cerrar(lados, caminos, castillo, foso) {
  const m = { lados, tramos: tramosDe(lados), puertas: [] };
  caminos.forEach(c => { const p = cruce(m.tramos, c.pts); if (p && !m.puertas.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 18)) m.puertas.push(Object.assign(p, { width: c.width })); });
  if (foso) m.foso = trazarFoso(m, castillo);
  return m;
}
/** Dónde cruza una polilínea el polígono: { x, z, lado, s, dx, dz } */
function cruce(tramos, pts) {
  for (let q = pts.length - 1; q > 0; q--) for (let i = 0; i < tramos.length; i++) {
    const a = pts[q - 1], b = pts[q], t = tramos[i], da = t.nx * a.x + t.nz * a.z - t.h, db = t.nx * b.x + t.nz * b.z - t.h;
    if (da * db > 0 || da === db) continue;
    const k = da / (da - db), x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, s = (x - t.a.x) * t.ux + (z - t.a.z) * t.uz;
    if (s < 0 || s > t.L) continue;
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, sg = db > da ? 1 : -1;
    return { x, z, lado: i, s, dx: (b.x - a.x) / l * sg, dz: (b.z - a.z) / l * sg };
  }
  return null;
}
/** Foso alrededor de la muralla (y del castillo): { dentro, fuera, pasos }. En cada puerta, un paso de tierra firme. */
function trazarFoso(m, castillo) {
  const extra = castillo ? esquinas(castillo, 4) : [];
  const dentro = m.lados.map(l => ({ nx: l.nx, nz: l.nz, h: Math.max(l.h + FOSO.berma, ...extra.map(p => p.x * l.nx + p.z * l.nz)) }));
  return {
    dentro, fuera: dentro.map(l => Object.assign({}, l, { h: l.h + FOSO.ancho })),
    pasos: m.puertas.map(p => ({ x: p.x, z: p.z, dx: m.lados[p.lado].nx, dz: m.lados[p.lado].nz, m: p.width / 2 + 2 }))
  };
}
/** ¿Cae (x, z) en el foso? Metros hasta su orilla más próxima (hasta el paso de una puerta también), o 0 fuera de él; y el lado. */
export function enFoso(f, x, z) {
  const i = fueraDe(f.dentro, x, z); if (i.d <= 0) return { d: 0, k: i.k };
  const e = fueraDe(f.fuera, x, z); if (e.d >= 0) return { d: 0, k: e.k };
  let d = Math.min(i.d, -e.d);
  for (const p of f.pasos) { const dx = x - p.x, dz = z - p.z; if (dx * p.dx + dz * p.dz < -2) continue; d = Math.min(d, (Math.abs(dx * -p.dz + dz * p.dx) - p.m) * 2.4); } // junto al paso el talud es un muro
  return { d: Math.max(0, d), k: e.k };
}

// ---------------------------------------------------------------- el terreno del escenario: explanada del castillo y foso
const alocal = f => (x, z) => { const dx = x - f.x, dz = z - f.z; return { x: dx * f.c + dz * f.s, z: -dx * f.s + dz * f.c }; };
const amundo = f => (x, z) => ({ x: f.x + x * f.c - z * f.s, z: f.z + x * f.s + z * f.c });
const red = v => Math.round(v * 1e5) / 1e5;
const BARRO = 8;
function celdasDe(esc, f, fn) {
  const t = esc.terreno, r = t.res, p = t.tam / (r - 1), L = alocal(f), R = Math.max(...verticesDe(f.fuera).map(v => Math.hypot(v.x, v.z))) + 2;
  const i0 = Math.max(0, Math.floor((f.x - R + t.tam / 2) / p)), i1 = Math.min(r - 1, Math.ceil((f.x + R + t.tam / 2) / p)), j0 = Math.max(0, Math.floor((f.z - R + t.tam / 2) / p)), j1 = Math.min(r - 1, Math.ceil((f.z + R + t.tam / 2) / p));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = L(-t.tam / 2 + i * p, -t.tam / 2 + j * p), e = enFoso(f, q.x, q.z); if (e.d > 0) fn(j * r + i, q, e); }
}
/** Rellena el foso que se cavó antes (el.props.defensas): cada punto vuelve a la altura entre sus dos orillas. */
export function taparFoso(E, esc, el) {
  const f = el.props.defensas; if (!f || !f.agua) return false;
  const h = esc.terreno.alturas, M = amundo(f), y = (x, z) => { const m = M(x, z); return E.alturaEn(esc, m.x, m.z); }, nuevas = [];
  celdasDe(esc, f, (k, q, e) => {
    const n = f.dentro[e.k], a = fueraDe(f.dentro, q.x, q.z).d, b = -fueraDe(f.fuera, q.x, q.z).d;
    nuevas.push([k, (y(q.x - n.nx * (a + 2.2), q.z - n.nz * (a + 2.2)) * b + y(q.x + n.nx * (b + 2.2), q.z + n.nz * (b + 2.2)) * a) / (a + b)]);
  });
  nuevas.forEach(([k, v]) => { h[k] = v; if (esc.terreno.materiales[k] === BARRO) esc.terreno.materiales[k] = 0; });
  ['agua', 'dentro', 'fuera', 'pasos'].forEach(k => delete f[k]);
  if (E.olvidarRango) E.olvidarRango(esc);
  return true;
}
/** Cava el foso de una muralla ya trazada y apunta en el.props.defensas su forma y el nivel del agua en cada lado (altura del mundo). */
export function cavarFoso(E, esc, el, muralla) {
  const r = ((el.props.cfg && el.props.cfg.rotation) || 0) * Math.PI / 180;
  const L = l => l.map(q => ({ nx: red(q.nx), nz: red(q.nz), h: red(q.h) }));
  const f = { x: el.x, z: el.z, c: Math.cos(r), s: Math.sin(r), dentro: L(muralla.foso.dentro), fuera: L(muralla.foso.fuera), pasos: muralla.foso.pasos.map(p => ({ x: red(p.x), z: red(p.z), dx: red(p.dx), dz: red(p.dz), m: red(p.m) })) };
  const M = amundo(f), y = (x, z) => { const m = M(x, z); return E.alturaEn(esc, m.x, m.z); };
  const Ti = tramosDe(f.dentro), Te = tramosDe(f.fuera), n = Ti.length;
  f.agua = Ti.map((t, i) => {
    let m = Infinity;
    for (let k = 0; k <= 12; k++) for (const [q, d] of [[t, -2.4], [Te[i], 2.4]]) m = Math.min(m, y(q.a.x + (q.b.x - q.a.x) * k / 12 + q.nx * d, q.a.z + (q.b.z - q.a.z) * k / 12 + q.nz * d));
    return m - FOSO.bajo;
  });
  // Dos lados con casi la misma altura comparten el agua; si no, queda un salto con su presa
  for (let v = 0; v < n * 2; v++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (Math.abs(f.agua[i] - f.agua[j]) < 1.4) f.agua[i] = f.agua[j] = Math.min(f.agua[i], f.agua[j]); }
  f.agua = f.agua.map(red);
  const t = esc.terreno;
  celdasDe(esc, f, (k, q, e) => {
    const w = f.agua[e.k], u = Math.min(1, e.d / FOSO.talud), h = t.alturas[k];
    t.alturas[k] = Math.min(h, h + (w - FOSO.hondo - h) * u * u * (3 - 2 * u));
    if (!t.materiales[k] && e.d > 1.4) t.materiales[k] = BARRO;
  });
  el.props.defensas = Object.assign(el.props.defensas || {}, f);
  if (E.olvidarRango) E.olvidarRango(esc);
  return f;
}
