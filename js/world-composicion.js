// Componer mundos desde window.WorldAPI (js/world-api.js): relieve dibujado punto a punto (crestas, valles, costas y
// mapas de alturas), colocación por relaciones (junto a un objeto, a lo largo de un camino, en corro, en cuadrícula)
// y conjuntos prefabricados. Todo acaba en alturas y POIs normales, editables uno a uno y guardables en el Blueprint.
//
// Convenios del motor: x al este, z al sur, metros; rotación 0 mira a +z (sur). Visto desde el propio objeto, su
// izquierda es su eje +x local (mirando al sur, la izquierda queda al este).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = v => Math.round(v * 100) / 100;
const num = (v, d) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);
const clave = v => String(v == null ? '' : v).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '_');
const RAD = Math.PI / 180;
const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const xz = v => {
  if (Array.isArray(v) && v.length >= 2 && Number.isFinite(Number(v[0])) && Number.isFinite(Number(v[1]))) return { x: Number(v[0]), z: Number(v[1]) };
  if (v && typeof v === 'object' && v.x != null && v.z != null && Number.isFinite(Number(v.x)) && Number.isFinite(Number(v.z))) return { x: Number(v.x), z: Number(v.z) };
  return null;
};

// ---------------------------------------------------------------- Relieve por trazos

const MODOS_TRAZO = { ridge: 'ridge', cresta: 'ridge', crest: 'ridge', valley: 'valley', valle: 'valley', coast: 'coast', costa: 'coast', shoreline: 'coast', island: 'island', isla: 'island', heightmap: 'heightmap', heights: 'heightmap', alturas: 'heightmap' };

/** Modo de trazo de una zona, o null si es una zona circular de las de siempre. */
export function modoTrazo(zona) {
  const m = MODOS_TRAZO[clave(zona && (zona.mode || zona.type))];
  if (!m) return null;
  return m === 'heightmap' ? (Array.isArray(zona.heights) ? m : null) : (Array.isArray(zona.points) ? m : null);
}

// Ruido de valor suave en −1..1
function ruido(x, z, sem) {
  const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(sem, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1; };
  const i = Math.floor(x), j = Math.floor(z), u = suave(x - i), v = suave(z - j);
  const a = h(i, j) + (h(i + 1, j) - h(i, j)) * u, b = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * u;
  return a + (b - a) * v;
}

// Curva que pasa por todos los puntos; la cota (tercer valor) se interpola entre los puntos que la tienen
function curva(E, points, cerrado, paso) {
  const P = [];
  for (const q of points) {
    const p = xz(q);
    if (p) { p.h = num(Array.isArray(q) ? q[2] : (q.h ?? q.height ?? q.y), null); P.push(p); }
  }
  if (P.length < 2) return null;
  const S = E.muestrearCamino({ puntos: P, cerrado }, paso).map(q => ({ x: q.x, z: q.z, d: q.d }));
  if (P.some(p => p.h != null)) {
    let k = 0;
    const con = [];
    for (const p of P) { // la muestra más cercana a cada punto, avanzando siempre
      let mejor = k, dm = Infinity;
      for (let i = k; i < S.length; i++) { const d = Math.hypot(S[i].x - p.x, S[i].z - p.z); if (d < dm - 1e-9) { dm = d; mejor = i; } if (dm < 1e-6) break; }
      k = mejor;
      if (p.h != null) con.push({ d: S[k].d, h: p.h });
    }
    if (cerrado) con.push({ d: S[S.length - 1].d, h: con[0].h });
    for (const s of S) {
      const j = con.findIndex(c => c.d >= s.d);
      if (j < 0) s.h = con[con.length - 1].h;
      else if (j === 0) s.h = con[0].h;
      else { const a = con[j - 1], b = con[j]; s.h = a.h + (b.h - a.h) * suave((s.d - a.d) / (b.d - a.d || 1)); }
    }
  }
  return S;
}

/** Aplica una zona dibujada con puntos. `nivel` es la cota del agua (para las costas). Devuelve un aviso o null. */
export function aplicarTrazo(E, esc, zona, nivel) {
  const modo = modoTrazo(zona), t = esc.terreno, r = t.res, h = t.alturas, p = t.tam / (r - 1), m = t.tam / 2;
  if (modo === 'heightmap') return mapaAlturas(esc, zona);
  const S = curva(E, zona.points, modo === 'island' || !!zona.closed, Math.max(p, 3));
  if (!S) return `Zona ${modo} omitida: points necesita 2 puntos o más.`;
  const sem = Math.floor(num(zona.seed, 7)), irr = clamp(num(zona.irregular, 0.12), 0, 0.5);

  if (modo === 'coast' || modo === 'island') return costa(esc, zona, S, nivel, sem, irr, modo === 'island');

  const ancho = clamp(num(zona.width, modo === 'ridge' ? 60 : 50), p * 3, t.tam), R = ancho / 2;
  const fondo = modo === 'valley' ? clamp(num(zona.floor, ancho * 0.2), 0, ancho * 0.9) / 2 : 0;
  const alto = Math.abs(num(zona.height ?? zona.depth ?? zona.delta, modo === 'ridge' ? 20 : 10));
  const perfil = clave(zona.profile), alcance = R * (1 + irr);
  const D = new Float32Array(r * r).fill(Infinity), C = S[0].h != null ? new Float32Array(r * r) : null;
  const lim = (v, f) => clamp(f((v + m) / p), 0, r - 1);
  for (let s = 1; s < S.length; s++) {
    const a = S[s - 1], b = S[s], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-9;
    const i0 = lim(Math.min(a.x, b.x) - alcance, Math.floor), i1 = lim(Math.max(a.x, b.x) + alcance, Math.ceil);
    const j0 = lim(Math.min(a.z, b.z) - alcance, Math.floor), j1 = lim(Math.max(a.z, b.z) + alcance, Math.ceil);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * p - m, z = j * p - m, u = clamp(((x - a.x) * dx + (z - a.z) * dz) / L2, 0, 1);
      const d = Math.hypot(x - a.x - dx * u, z - a.z - dz * u), k = j * r + i;
      if (d < D[k]) { D[k] = d; if (C) C[k] = a.h + (b.h - a.h) * u; }
    }
  }
  const esc1 = Math.max(12, ancho * 0.35);
  for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
    const k = j * r + i;
    if (D[k] === Infinity) continue;
    const n = ruido((i * p - m) / esc1, (j * p - m) / esc1, sem);
    const q = clamp((D[k] - fondo) / Math.max(p, R * (1 + irr * n) - fondo), 0, 1);
    if (q >= 1) continue;
    const w = perfil === 'sharp' ? Math.pow(1 - q, 1.35) : perfil === 'cliff' ? 1 - suave((q - 0.55) / 0.3) : 1 - suave(q);
    if (modo === 'ridge') { if (!C) h[k] += alto * w; else if (C[k] > h[k]) h[k] += (C[k] - h[k]) * w; }
    else if (!C) h[k] -= alto * w; else if (C[k] < h[k]) h[k] += (C[k] - h[k]) * w;
  }
  return null;
}

const RUMBOS = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0], northeast: [1, -1], northwest: [-1, -1], southeast: [1, 1], southwest: [-1, 1], norte: [0, -1], sur: [0, 1], este: [1, 0], oeste: [-1, 0] };

// isla: solo suma tierra dentro de un mar que ya existe; una costa cerrada, en cambio, hace mar todo lo de fuera
function costa(esc, zona, S, nivel, sem, irr, isla) {
  const t = esc.terreno, r = t.res, h = t.alturas, p = t.tam / (r - 1), m = t.tam / 2, cerrado = isla || !!zona.closed;
  const L = S.map(q => ({ x: q.x, z: q.z }));
  if (!cerrado) { // los extremos siguen rectos hasta salir del mapa
    const lejos = (a, b) => { const d = Math.hypot(a.x - b.x, a.z - b.z) || 1, k = t.tam * 3 / d; return { x: a.x + (a.x - b.x) * k, z: a.z + (a.z - b.z) * k }; };
    L.unshift(lejos(L[0], L[1])); L.push(lejos(L[L.length - 1], L[L.length - 2]));
  }
  // Distancia con signo: el lado lo da el segmento más cercano (en un vértice, el que queda más de frente)
  const dist = (x, z) => {
    let d = Infinity, lado = 1, per = 0;
    for (let s = 1; s < L.length; s++) {
      const a = L[s - 1], dx = L[s].x - a.x, dz = L[s].z - a.z, l2 = dx * dx + dz * dz;
      if (l2 < 1e-9) continue;
      const u = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1), q = Math.hypot(x - a.x - dx * u, z - a.z - dz * u);
      const c = (dx * (z - a.z) - dz * (x - a.x)) / Math.sqrt(l2);
      if (q < d - 1e-6 || (q < d + 1e-6 && Math.abs(c) > per)) { d = Math.min(d, q); lado = c < 0 ? -1 : 1; per = Math.abs(c); }
    }
    return d * lado;
  };
  let mar = isla ? null : xz(zona.sea), signo;
  const cx = S.reduce((a, q) => a + q.x, 0) / S.length, cz = S.reduce((a, q) => a + q.z, 0) / S.length;
  if (!mar && !isla && RUMBOS[clave(zona.sea)]) { const [a, b] = RUMBOS[clave(zona.sea)]; mar = { x: cx + a * t.tam * 2, z: cz + b * t.tam * 2 }; }
  if (!mar && cerrado) mar = { x: cx + t.tam * 4, z: cz };
  if (!mar) return 'Zona coast omitida: falta sea (rumbo "south"… o un punto [x, z] dentro del mar).';
  signo = Math.sign(dist(mar.x, mar.z)) || 1;
  const nv = num(zona.level, nivel), hondo = Math.abs(num(zona.depth, 8)), playa = clamp(num(zona.beach, 14), p, t.tam / 2);
  const caida = clamp(num(zona.shelf, hondo * 4), p * 2, t.tam), alto = Math.max(0.5, num(zona.height, 3));
  for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
    const x = i * p - m, z = j * p - m, k = j * r + i;
    const d = dist(x, z) * signo + ruido(x / 16, z / 16, sem) * irr * 10; // > 0 mar adentro
    if (d >= 0) {
      if (isla && d >= caida) continue;
      const y = nv - hondo * suave(Math.pow(d / caida, 0.7));
      h[k] = isla ? Math.max(h[k], y) : Math.min(h[k], y);
    }
    else {
      const w = suave(-d / playa);
      h[k] = nv + alto * w + (Math.max(h[k], nv + alto) - nv - alto) * suave((-d - playa * 0.4) / (playa * 1.6));
    }
  }
  return null;
}

// heights: filas de norte a sur, columnas de oeste a este, cotas en metros (null = no tocar)
function mapaAlturas(esc, zona) {
  const F = zona.heights.filter(f => Array.isArray(f) && f.length >= 2), t = esc.terreno, r = t.res, p = t.tam / (r - 1), m = t.tam / 2;
  if (F.length < 2 || F.some(f => f.length !== F[0].length)) return 'Zona heightmap omitida: heights necesita 2 filas o más, todas con las mismas columnas.';
  const nf = F.length, nc = F[0].length, c = xz(zona.pos) || { x: 0, z: 0 };
  const T = Array.isArray(zona.size) ? zona.size.map(Number) : [num(zona.size, t.tam), num(zona.size, t.tam)];
  const W = Math.max(p * 2, T[0] || t.tam), H = Math.max(p * 2, T[1] || W);
  const borde = clamp(num(zona.soft, W >= t.tam && H >= t.tam ? 0 : Math.min(W, H) * 0.12), 0, Math.min(W, H) / 2);
  const cr = (a, b, d, e, u) => b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)));
  for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) {
    const x = i * p - m - c.x + W / 2, z = j * p - m - c.z + H / 2;
    if (x < 0 || z < 0 || x > W || z > H) continue;
    const k = j * r + i, u = x / W * (nc - 1), v = z / H * (nf - 1), a = Math.min(nc - 2, Math.floor(u)), b = Math.min(nf - 2, Math.floor(v));
    const val = (q, s) => { const w = F[clamp(q, 0, nf - 1)][clamp(s, 0, nc - 1)]; return w == null || !Number.isFinite(Number(w)) ? t.alturas[k] : Number(w); };
    const fila = q => cr(val(q, a - 1), val(q, a), val(q, a + 1), val(q, a + 2), u - a);
    let y = cr(fila(b - 1), fila(b), fila(b + 1), fila(b + 2), v - b);
    const cerca = [val(b, a), val(b, a + 1), val(b + 1, a), val(b + 1, a + 1)];
    y = clamp(y, Math.min(...cerca) - 1, Math.max(...cerca) + 1); // sin rebotes de la curva junto a un escalón
    const w = borde ? suave(Math.min(x, z, W - x, H - z) / borde) : 1;
    t.alturas[k] += (y - t.alturas[k]) * w;
  }
  return null;
}

// ---------------------------------------------------------------- Relaciones entre objetos

const rumboA = (a, b) => ((Math.atan2(b.x - a.x, b.z - a.z) / RAD) % 360 + 360) % 360;
/** Punto a `izq` m a la izquierda y `frente` m por delante de un objeto en (x, z) girado `rot` grados. */
const local = (x, z, rot, izq, frente) => ({ x: x + Math.cos(rot * RAD) * izq + Math.sin(rot * RAD) * frente, z: z - Math.sin(rot * RAD) * izq + Math.cos(rot * RAD) * frente });

export const CLAVES_RELACION = ['relativeTo', 'front', 'back', 'left', 'right', 'faceTo'];

/** Convierte relativeTo/front/back/left/right/faceTo en pos y rotation. `buscar(id)` devuelve { x, z, rotY } o null. */
export function resolverRelacion(poi, buscar) {
  if (!poi || typeof poi !== 'object' || (poi.relativeTo == null && poi.faceTo == null)) return { poi };
  const out = Object.assign({}, poi), quien = poi.id || poi.type || 'POI';
  for (const k of CLAVES_RELACION) delete out[k];
  if (poi.relativeTo != null) {
    const ref = xz(poi.relativeTo) || buscar(poi.relativeTo);
    if (!ref) return { poi: out, aviso: `"${quien}": relativeTo "${poi.relativeTo}" no existe (o se coloca después).` };
    const rot = ref.rotY || 0;
    const q = local(ref.x, ref.z, rot, num(poi.left, 0) - num(poi.right, 0), num(poi.front, 0) - num(poi.back, 0));
    out.pos = { x: r2(q.x), z: r2(q.z) };
    for (const k of ['zone', 'near', 'position', 'x', 'z', 'normalized']) delete out[k];
    if (out.rotation == null && out.rotY == null) out.rotation = rot;
    if (out.exact == null) out.exact = true;
  }
  if (poi.faceTo != null) {
    const obj = xz(poi.faceTo) || buscar(poi.faceTo), yo = xz(out.pos) || xz(out.position) || (out.x != null ? xz(out) : null) || buscar(poi.id);
    if (!obj || !yo) return { poi: out, aviso: `"${quien}": faceTo necesita un destino que exista y una pos exacta.` };
    delete out.rotY; out.rotation = r2(rumboA(yo, obj));
  }
  return { poi: out };
}

const MAX_COPIAS = 200;

/**
 * Una entrada de `place` → lista de POIs con pos exacta.
 * ctx: { buscar(id), camino(id) → camino, radio(poi), solidos: [{x,z,radius}], indice }
 */
export function expandirColocacion(E, esc, item, ctx) {
  const avisos = [], nom = item && item.id ? `place "${item.id}"` : `place #${ctx.indice + 1}`;
  const base = item && (item.poi || item.item);
  if (!base || typeof base !== 'object' || !base.type) return { pois: [], avisos: [`${nom} omitido: falta poi { type, … }.`] };
  const grupo = String(item.id || base.id || `${clave(base.type)}_${ctx.indice + 1}`), radio = ctx.radio(base);
  const rnd = E.mulberry32(num(item.seed, 11 + ctx.indice * 17)), desorden = Math.max(0, num(item.jitter, 0));
  const P = []; let propio = null;
  const giro = (q, haciaDentro, delante) => {
    const f = item.facing;
    if (f != null && Number.isFinite(Number(f))) return Number(f);
    const k = clave(f), hacia = xz(f) || (typeof f === 'string' && !['path', 'in', 'out', 'away', 'along', 'random'].includes(k) ? ctx.buscar(f) : null);
    if (hacia) return rumboA(q, hacia);
    if (k === 'random') return rnd() * 360;
    if (k === 'along') return delante;
    return k === 'out' || k === 'away' ? haciaDentro + 180 : haciaDentro;
  };

  if (item.along != null) {
    let cam;
    if (Array.isArray(item.along)) { const pts = item.along.map(xz).filter(Boolean); cam = pts.length >= 2 ? { puntos: pts, ancho: 0, cerrado: !!item.closed } : null; }
    else { cam = ctx.camino(item.along); propio = cam; }
    if (!cam) return { pois: [], avisos: [`${nom} omitido: along necesita el name de un camino o 2 puntos o más.`] };
    const S = E.muestrearCamino(cam, 1), total = S[S.length - 1].d;
    const a = clamp(num(item.start, 0), 0, total), b = clamp(num(item.end, total), a, total);
    const cada = item.count > 1 ? (b - a) / (item.count - 1) : Math.max(0.5, num(item.every, 10));
    const lado = clave(item.side || (cam.ancho ? 'right' : 'center'));
    const sep = lado === 'center' ? 0 : (cam.ancho || 0) / 2 + num(item.offset, cam.ancho ? radio + 0.5 : 0);
    let k = 0, n = 0;
    for (let d = a; d <= b + 1e-6 && P.length <= MAX_COPIAS; d += cada, n++) {
      while (k < S.length - 2 && S[k + 1].d < d) k++;
      const q = S[k], s = S[Math.min(k + 1, S.length - 1)], w = clamp((d - q.d) / (s.d - q.d || 1), 0, 1), l = Math.hypot(s.x - q.x, s.z - q.z) || 1;
      const tx = (s.x - q.x) / l, tz = (s.z - q.z) / l, x = q.x + (s.x - q.x) * w, z = q.z + (s.z - q.z) * w;
      const lados = lado === 'both' ? [1, -1] : lado === 'alternate' ? [n % 2 ? -1 : 1] : lado === 'left' ? [-1] : [1];
      for (const g of lados) { // derecha del que avanza: (−tz, tx)
        const c = { x: x - tz * sep * g, z: z + tx * sep * g };
        P.push({ ...c, rot: giro(c, rumboA({ x: 0, z: 0 }, { x: tz * g, z: -tx * g }), rumboA({ x: 0, z: 0 }, { x: tx, z: tz })) });
      }
    }
  } else if (item.around != null) {
    const c = xz(item.around) || ctx.buscar(item.around);
    if (!c) return { pois: [], avisos: [`${nom} omitido: around "${item.around}" no existe.`] };
    const n = clamp(Math.round(num(item.count, 6)), 1, MAX_COPIAS), R = num(item.radius, (c.radius || 0) + radio + 3);
    const arco = Array.isArray(item.arc) ? item.arc.map(Number) : [0, 360], vuelta = Math.abs(arco[1] - arco[0]) >= 359.9;
    for (let i = 0; i < n; i++) { // ángulos como rotation: 0 al sur, 90 al este
      const g = arco[0] + (arco[1] - arco[0]) * (vuelta ? i / n : n > 1 ? i / (n - 1) : 0.5);
      const q = { x: c.x + Math.sin(g * RAD) * R, z: c.z + Math.cos(g * RAD) * R };
      P.push({ ...q, rot: giro(q, rumboA(q, c), g + 90) });
    }
  } else if (item.grid) {
    const g = item.grid, c = xz(item.center) || xz(item.pos) || (typeof item.center === 'string' ? ctx.buscar(item.center) : null);
    if (!c) return { pois: [], avisos: [`${nom} omitido: grid necesita center.`] };
    const nf = clamp(Math.round(num(g.rows, 3)), 1, 50), nc = clamp(Math.round(num(g.cols, 3)), 1, 50), rot = num(item.rotation, 0);
    const [sx, sz] = Array.isArray(g.spacing) ? g.spacing.map(Number) : [num(g.spacing, radio * 2 + 1), num(g.spacing, radio * 2 + 1)];
    for (let j = 0; j < nf; j++) for (let i = 0; i < nc; i++) {
      const q = local(c.x, c.z, rot, (i - (nc - 1) / 2) * sx, (j - (nf - 1) / 2) * sz);
      P.push({ ...q, rot: giro(q, rot, rot) });
    }
  } else return { pois: [], avisos: [`${nom} omitido: usa along, around o grid.`] };

  const cortado = P.length > MAX_COPIAS;
  const agua = esc.terreno.agua, mitad = esc.terreno.tam / 2 - 2, fuera = { mapa: 0, agua: 0, camino: 0, objeto: 0, pendiente: 0 };
  const caminos = item.avoid === false ? [] : (esc.caminos || []).filter(c => c !== propio && c.puntos.length > 1).map(c => ({ r: c.ancho / 2, S: E.muestrearCamino(c, 2) }));
  if (propio && item.avoid !== false && clave(item.side) !== 'center') caminos.push({ r: propio.ancho / 2 - 0.2, S: E.muestrearCamino(propio, 2) });
  const maxT = Math.tan(clamp(num(item.maxSlope, 35), 1, 89) * RAD), pois = [];
  for (const q of P.slice(0, MAX_COPIAS)) {
    if (desorden) { q.x += (rnd() * 2 - 1) * desorden; q.z += (rnd() * 2 - 1) * desorden; }
    if (Math.abs(q.x) > mitad || Math.abs(q.z) > mitad) { fuera.mapa++; continue; }
    if (item.avoid !== false) {
      const y = E.alturaEn(esc, q.x, q.z), w = E.aguaEn ? E.aguaEn(esc, q.x, q.z) : null, nivel = typeof w === 'number' ? w : w && w.nivel;
      if ((agua && agua.activa && y < agua.nivel + 0.2) || (Number.isFinite(nivel) && nivel > y + 0.1)) { fuera.agua++; continue; }
      const e = 1.5, gx = (E.alturaEn(esc, q.x + e, q.z) - E.alturaEn(esc, q.x - e, q.z)) / (2 * e), gz = (E.alturaEn(esc, q.x, q.z + e) - E.alturaEn(esc, q.x, q.z - e)) / (2 * e);
      if (Math.hypot(gx, gz) > maxT) { fuera.pendiente++; continue; }
      if (caminos.some(c => c.S.some(s => Math.hypot(s.x - q.x, s.z - q.z) < c.r + Math.min(radio, 3) * 0.5))) { fuera.camino++; continue; }
      if (ctx.solidos.some(o => Math.hypot(o.x - q.x, o.z - q.z) < o.radius * 0.8 + radio * 0.7)) { fuera.objeto++; continue; }
    }
    const v = clamp(num(item.scaleJitter, 0), 0, 0.8);
    pois.push(Object.assign({}, base, {
      id: `${grupo}_${pois.length + 1}`, group: grupo, exact: true, afterPaths: true, pos: { x: r2(q.x), z: r2(q.z) }, rotation: r2(((q.rot + num(base.rotation, 0)) % 360 + 360) % 360),
      ...(v ? { scale: r2(num(base.scale, 1) * (1 + (rnd() * 2 - 1) * v)) } : {})
    }));
  }
  const quitados = Object.entries(fuera).filter(([, n]) => n);
  if (quitados.length || !pois.length) avisos.push(`${nom}: ${pois.length} colocados; omitidos por ${quitados.map(([k, n]) => `${k} ${n}`).join(', ') || 'falta de sitio'}.`);
  if (cortado) avisos.push(`${nom}: límite de ${MAX_COPIAS} copias por entrada.`);
  return { pois, avisos };
}

// ---------------------------------------------------------------- Conjuntos prefabricados

// left: m a la izquierda del conjunto (eje +x local), front: m por delante. El primer miembro va en el centro y lleva
// el id del conjunto. radius: m que se allanan (0 = no tocar el terreno).
const lampara = (left, front, rotation = 0) => ({ type: 'asset', assetId: 'street_lamp_01', left, front, rotation });
const banco = (left, front, rotation) => ({ type: 'asset', assetId: 'painted_wooden_bench', left, front, rotation });
const barril = (left, front) => ({ type: 'asset', assetId: 'wine_barrel_01', left, front });
const caja = (left, front, rotation = 0) => ({ type: 'asset', assetId: 'wooden_crate_01', left, front, rotation });
const obra = (kind, length, left, front, rotation = 0, mas) => Object.assign({ type: 'structure', kind, length, left, front, rotation }, mas);

export const CONJUNTOS = {
  farmstead: {
    n: 'Granja: casa, huerto, vallas y árboles', radius: 24, members: [
      { type: 'house' },
      { type: 'garden', style: 'vegetable', left: 15, front: 3, props: { radius: 5.5 } },
      obra('valla_troncos', 14, 15, 11), obra('valla_troncos', 14, 15, -5), obra('valla_troncos', 14, 23, 3, 90),
      { type: 'tree', left: -14, front: -7 }, { type: 'tree', left: -16, front: 6 },
      barril(-7, 6.5), barril(-8.1, 6.1), caja(-7.4, 7.6, 20)
    ]
  },
  market_square: {
    n: 'Plaza de mercado: fuente, dos mercados cubiertos, bancos y farolas', radius: 26, members: [
      { type: 'fountain' },
      obra('mercado', 10, 15, 0, 270), obra('mercado', 10, -15, 0, 90),
      banco(6, 8.5, 215), banco(-6, 8.5, 145), banco(6, -8.5, 325), banco(-6, -8.5, 35),
      lampara(10, 12), lampara(-10, 12), lampara(10, -12), lampara(-10, -12),
      barril(16, 7.5), caja(14.6, 7.8, 15), caja(-15, 7.6, 40), barril(-16.4, -7.4)
    ]
  },
  camp: {
    n: 'Campamento: hoguera con troncos, banco, mesa, provisiones y cofre', radius: 11, members: [
      { type: 'campfire' },
      banco(-0.5, -5.6, 0), { type: 'asset', assetId: 'wooden_picnic_table', left: -6, front: 2, rotation: 75 },
      caja(5.6, -4.4, 25), caja(6.6, -3.5, 5), barril(4.6, -5.4), { type: 'asset', assetId: 'wooden_lantern_01', left: -4, front: -3 },
      { type: 'chest', left: -5.5, front: -5, rotation: 45 }
    ]
  },
  pier: {
    n: 'Embarcadero: pasarela hacia delante (mar o lago), provisiones y farol. Pon pos en la orilla y el frente hacia el agua', radius: 0, members: [
      { type: 'asset', assetId: 'street_lamp_01' },
      obra('pasarela', 18, 3, 7, 90, { width: 2.6 }),
      barril(6.4, -2.6), barril(7.5, -2.2), caja(6.6, -4, 12), caja(-2.6, -2.2, 30), banco(-4.5, -3, 0)
    ]
  },
  fishing_cove: {
    n: 'Cala de pescadores: embarcadero, barcas a flote y varadas, barriles y farol. Pon pos en la orilla y el frente hacia el agua', radius: 0, members: [
      { type: 'asset', assetId: 'street_lamp_01' }, obra('pasarela', 16, 3, 6, 90, { width: 2.4 }),
      { type: 'boat', style: 'furled', left: 8, front: 12, rotation: 12 }, { type: 'boat', style: 'rowboat', left: -1.5, front: 13, rotation: -20, props: { color: 'roja' } },
      { type: 'boat', style: 'rowboat', left: -8, front: -4, rotation: 160, props: { color: 'verde' } }, { type: 'boat', style: 'rowboat', left: -12.5, front: -3, rotation: 195, props: { color: 'blanca' } },
      barril(6.4, -2.6), barril(7.5, -2.2), caja(6.6, -4, 12), caja(-3, -4.6, 30)
    ]
  },
  ruined_sanctuary: {
    n: 'Santuario en ruinas: círculo de piedras, arcadas y tótems', radius: 24, members: [
      { type: 'stone_circle' },
      obra('arcada_ruina', 12, 0, -17), obra('arcada_ruina', 10, 17, -3, 90),
      { type: 'totem', left: 8, front: 16, scale: 0.7 }, { type: 'totem', left: -8, front: 16, scale: 0.7 },
      { type: 'asset', assetId: 'boulder_01', left: -16, front: -4 }, { type: 'asset', assetId: 'rock_moss_set_01', left: -14, front: 5, rotation: 60 },
      { type: 'garden', style: 'ferns', left: -17, front: -13, props: { radius: 4 } }
    ]
  },
  garden_retreat: {
    n: 'Jardín con cenador, setos, flores y bancos', radius: 18, members: [
      obra('cenador', 5, 0, 0),
      obra('seto', 14, 0, -12), obra('seto', 14, 12, 0, 90), obra('seto', 14, -12, 0, 90),
      { type: 'garden', style: 'cottage', left: 7.5, front: 7.5, props: { radius: 3 } }, { type: 'garden', style: 'cottage', left: -7.5, front: 7.5, props: { radius: 3 } },
      { type: 'garden', style: 'spring_wood', left: 7.5, front: -7.5, props: { radius: 3 } }, { type: 'garden', style: 'spring_wood', left: -7.5, front: -7.5, props: { radius: 3 } },
      banco(5.5, 1.5, 270), banco(-5.5, 1.5, 90)
    ]
  }
};
const ALIAS_CONJUNTO = { granja: 'farmstead', farm: 'farmstead', plaza: 'market_square', mercado: 'market_square', campamento: 'camp', embarcadero: 'pier', dock: 'pier', cala: 'fishing_cove', harbour: 'fishing_cove', harbor: 'fishing_cove', puerto: 'fishing_cove', santuario: 'ruined_sanctuary', jardin: 'garden_retreat' };

/** Definición de un conjunto: los propios del Blueprint (`sets`) tienen prioridad. */
export function conjunto(kind, propios) {
  const k = clave(kind), mio = propios && typeof propios === 'object' && Object.entries(propios).find(([n]) => clave(n) === k);
  const d = mio ? mio[1] : CONJUNTOS[ALIAS_CONJUNTO[k] || k];
  return d && Array.isArray(d.members) && d.members.length ? { radius: Math.max(0, num(d.radius, 12)), members: d.members } : null;
}

/** Miembros del conjunto como POIs sueltos, ya girados y en su sitio. */
export function miembrosConjunto(def, id, x, z, rot, escala = 1) {
  return def.members.filter(q => q && q.type && clave(q.type) !== 'set').map((q, i) => {
    const izq = i ? num(q.left, 0) - num(q.right, 0) : 0, fr = i ? num(q.front, 0) - num(q.back, 0) : 0; // el primero, siempre en el centro
    const c = local(x, z, rot, izq * escala, fr * escala), out = Object.assign({ levelGround: false }, q);
    for (const k of CLAVES_RELACION) delete out[k];
    return Object.assign(out, {
      id: i ? `${id}_${i + 1}` : id, group: id, exact: true, pos: { x: r2(c.x), z: r2(c.z) }, rotation: r2(((rot + num(q.rotation, 0)) % 360 + 360) % 360),
      ...(i ? {} : { groupRadius: r2(def.radius * escala) })
    });
  });
}
