/**
 * Casas de los pueblos con trazado «villa», levantadas por piezas: cada una sale de su semilla con su planta (sencilla,
 * en L, con cobertizo, con soportal), sus alturas, su tejado (a dos aguas, a cuatro, de azotea), sus huecos con el
 * grueso del muro, contraventanas, balcones, galerías, buhardillas, entramado y chimenea.
 *
 *   disenarCasa(h, cfg)          → la ficha: solo datos (también da los choques: cajasCasa). Misma semilla, misma casa.
 *   levantarCasa(taller, h, f)   → escribe la casa en el Taller (js/pueblo-piezas.js); devuelve { chimenea }.
 *
 * El Taller funde las casas por parcelas y materiales en dos niveles: CUERPO (muros, tejados, vigas y cristales; se ve
 * siempre) y DETALLE (contraventanas, rejas, canecillos…; solo de cerca).
 *
 * Coordenadas de la casa: x a la derecha, z hacia la calle, y = 0 en el piso de la planta baja.
 * Un estilo nuevo es una entrada en ESTILOS_CASA.
 */
import { hojas, materialHojas } from './pueblo-cercas.js';

export const CUERPO = 3, DETALLE = 4;
const PI = Math.PI;

const CAL = ['#f6f1e6', '#f8f5ee', '#f4eee0', '#fbf8f2'];
const comun = {
  muros: ['#f1e6d0', '#ead9b8', '#f4eee1', '#e3c597', '#d9b08c', '#e6dcc8', '#d8cdb4'], piedra: '#e6ddcf', piedraBaja: 0.5, todaPiedra: 0.12, entramado: 0, viga: ['#6b4c35', '#7d5c3f', '#58402f'],
  // tejado: [índice de teja, tono]; humilde: el de las casas pobres de las afueras
  tejas: [[0, '#ffffff'], [0, '#e6d2c4'], [1, '#ffffff']], humilde: null, pend: [0.78, 1.0], hastial: 0.35, cuatro: 0.3, terraza: 0,
  buhardilla: 0.4, balcon: 0.3, galeria: 0.1, soportal: 0.55, arcos: false, vuelo: 0.42, alto: 2.75, tabla: false,
  contra: ['#58755a', '#6b3a2c', '#46627a', '#7a6848', '#8a7d62'], conContra: 0.7, puertas: ['#5f3f27', '#47603f', '#6d2f26', '#34506a', '#7a5636'],
  marco: 'madera', reja: 0, zocalo: 0, zocalos: ['#c9a25a'], ancho: 0.86, altoV: 1.2, paso: 2.1, arcoPuerta: 0.35, chimenea: 0.8
};
/** Rasgos de las casas de cada estilo. Las probabilidades van de 0 a 1. */
export const ESTILOS_CASA = {
  european: Object.assign({}, comun, { entramado: 0.55, humilde: [2, '#e8d9b8'] }),
  andaluz: Object.assign({}, comun, {
    muros: CAL.concat(CAL, ['#f3e2bd']), piedraBaja: 0.04, todaPiedra: 0, tejas: [[0, '#ffffff'], [0, '#ecdccd']], pend: [0.38, 0.5], hastial: 0.12, cuatro: 0.35, terraza: 0.3, buhardilla: 0, balcon: 0.6, galeria: 0,
    arcos: true, vuelo: 0.28, contra: ['#3f6b4a', '#6b4a2e', '#2f5a86'], conContra: 0.18, puertas: ['#5b3a22', '#6b4a2e', '#2f5a48', '#2f4f80'], marco: 'cal', reja: 0.75, zocalo: 0.6, zocalos: ['#d2a04a', '#4a73a8', '#8f9aa0', '#b5653c'], arcoPuerta: 0.3
  }),
  l2_fantasy: Object.assign({}, comun, { muros: ['#eef0ee', '#f4eee1', '#dfe6ea', '#e9e0cd'], entramado: 0.4, tejas: [[0, '#8fb4e8'], [0, '#6f9bdc'], [1, '#a9c4ea']], pend: [1.0, 1.35], buhardilla: 0.6, arcos: true, contra: ['#3f5f8f', '#5a4a7a', '#4a6b6b'], puertas: ['#3a3f66', '#5b3a22', '#2f5a6b'], arcoPuerta: 0.6 }),
  frontier: Object.assign({}, comun, { tabla: true, muros: ['#c9ab86', '#b8956c', '#a98a68', '#d3bd9c', '#9c7f62'], piedraBaja: 0.25, todaPiedra: 0.05, tejas: [[0, '#ffffff'], [0, '#d8c8b4']], humilde: [2, '#dccba4'], pend: [0.6, 0.85], hastial: 0.55, cuatro: 0, buhardilla: 0.3, balcon: 0.4, soportal: 0.8, conContra: 0.5, arcoPuerta: 0 }),
  elven: Object.assign({}, comun, { muros: ['#f1f5ee', '#e6efe6', '#f5f1e4', '#dfeae6'], piedra: '#eef1ea', tejas: [[0, '#8fd8c4'], [0, '#a9cfa0'], [1, '#b8d8b0']], pend: [1.2, 1.55], hastial: 0.6, cuatro: 0.4, buhardilla: 0.65, galeria: 0.3, arcos: true, vuelo: 0.55, viga: ['#8a7350', '#a08a62'], contra: ['#6b9a86', '#8aa86b'], conContra: 0.3, puertas: ['#5f7a5a', '#8a6a42'], arcoPuerta: 0.9 }),
  dwarven: Object.assign({}, comun, { muros: ['#cfcbc2', '#bdb8ae', '#d6cfc0'], piedra: '#c4c4c0', piedraBaja: 0.4, todaPiedra: 0.6, tejas: [[0, '#cbd5e1'], [1, '#d8d4c8']], pend: [0.6, 0.8], buhardilla: 0.2, balcon: 0.1, galeria: 0, arcos: true, alto: 2.6, ancho: 0.8, altoV: 0.95, contra: ['#4a4038', '#5a3a2a'], conContra: 0.35, marco: 'piedra', arcoPuerta: 0.8 }),
  fortified: Object.assign({}, comun, { muros: ['#ddd6c6', '#cfc5b0', '#e4dfd2'], todaPiedra: 0.4, piedraBaja: 0.8, entramado: 0.3, tejas: [[0, '#b9c4d0'], [0, '#a3afbd'], [1, '#d0c8b8']], buhardilla: 0.35, arcos: true, marco: 'piedra', arcoPuerta: 0.6 }),
  trade: Object.assign({}, comun, { muros: ['#ecc78f', '#e3a57c', '#f2e2c0', '#d9c08a', '#c9d2c4', '#e8b8a0'], tejas: [[0, '#f0a592'], [0, '#ffffff'], [1, '#ffffff']], galeria: 0.4, balcon: 0.5, soportal: 0.9, arcos: true, entramado: 0.2, contra: ['#3f6f6a', '#7a3a30', '#3f5f8a', '#6f7a48'], puertas: ['#3f5f58', '#6d2f26', '#34506a', '#6b4a2e'] })
};
const estilo = cfg => ESTILOS_CASA[cfg.style] || ESTILOS_CASA.european;

function azar(semilla) {
  let s = semilla >>> 0;
  const next = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { next, range: (a, b) => a + (b - a) * next(), int: (a, b) => a + Math.floor(next() * (b - a + 1)), pick: l => l[Math.floor(next() * l.length)], si: p => next() < p };
}
const semilla = (t, s) => { let h = (s ^ 2166136261) >>> 0; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h; };

/** ¿Lleva soportales la plaza de este pueblo? Se decide para toda ella: así forman una galería seguida. */
export const plazaConSoportales = cfg => cfg.trazado === 'villa' && cfg.plaza && cfg.plaza !== 'redonda' ? cfg.plaza === 'soportales' : azar(semilla('soportales', cfg.seed || 1)).next() < estilo(cfg).soportal;
export const FONDO_SOPORTAL = 1.95;

/**
 * Ficha de una casa. h: { id, w, d, adosada, zona, oficio } de js/pueblo-plano.js; cfg: { style, seed, maxFloors }.
 * Devuelve los volúmenes (`cuerpos`), los acabados y dónde queda la puerta.
 */
export function disenarCasa(h, cfg) {
  const E = estilo(cfg), r = azar(semilla(h.id, cfg.seed || 1)), max = Math.max(1, Math.min(4, cfg.maxFloors || 3)), W = h.w / 2, D = h.d / 2;
  const rico = h.zona === 'plaza' ? r.range(0.6, 1) : h.zona === 'centro' ? r.range(0.25, 0.95) : r.range(0, 0.6);
  const f = { id: h.id, adosada: !!h.adosada, rico, W, D, cuerpos: [], puertaX: 0, alturaSuelo: E.alto };
  let n = h.zona === 'plaza' ? Math.min(max, r.si(0.3) ? 3 : 2) : h.adosada ? Math.min(max, r.si(0.16) ? 3 : r.si(0.22) ? 1 : 2) : Math.min(max, r.si(0.45) ? 2 : 1);
  if (rico < 0.12) n = 1;
  if (h.zona === 'plaza' && cfg.trazado === 'villa' && cfg.plaza === 'soportales') n = Math.max(2, n);
  f.plantas = n;
  // Acabados
  const humilde = E.humilde && h.zona === 'afueras' && rico < 0.4 && r.si(0.75);
  const teja = humilde ? E.humilde : r.pick(E.tejas);
  f.teja = teja[0]; f.tonoTeja = teja[1]; f.paja = !!humilde;
  f.color = r.pick(E.muros); f.viga = r.pick(E.viga);
  f.muro = E.tabla ? 'cMadera' : 'cMuro';
  const todaPiedra = r.si(E.todaPiedra);
  if (todaPiedra) f.muro = 'cPiedra';
  f.bajo = todaPiedra || r.si(E.piedraBaja) ? 'cPiedra' : f.muro;
  f.colorPiedra = E.piedra;
  f.entramado = !todaPiedra && n > 1 && r.si(E.entramado);
  if (!n || (E.entramado && n === 1 && !todaPiedra && r.si(E.entramado * 0.6))) { f.entramado = true; f.bajo = f.muro; }
  f.dibujo = r.int(0, 2); // cómo se cruzan las vigas del entramado
  f.zocalo = r.si(E.zocalo) ? r.pick(E.zocalos) : null;
  f.contra = r.si(E.conContra) ? r.pick(E.contra) : null;
  f.puerta = r.pick(E.puertas); f.marco = E.marco; f.arco = r.si(E.arcoPuerta); f.reja = r.si(E.reja);
  f.ancho = E.ancho * r.range(0.92, 1.08); f.altoV = E.altoV * r.range(0.95, 1.08); f.paso = E.paso;
  f.vuelo = f.paja ? 0.5 : E.vuelo; f.grueso = f.paja ? 0.34 : 0.15;
  f.esquinas = (f.muro === 'cMuro') && !f.entramado && rico > 0.62 && E.marco !== 'cal'; // sillares en las esquinas
  f.flores = r.si(0.3 + rico * 0.35); f.hiedra = r.si(E.marco === 'cal' ? 0.22 : 0.17) ? (E.marco === 'cal' || r.si(0.3) ? r.pick(['#c2408c', '#d9527a', '#b04fc0', '#f0e8da']) : 'verde') : null;
  const pend = f.paja ? r.range(0.95, 1.1) : r.range(E.pend[0], E.pend[1]), alto = E.alto * r.range(0.96, 1.05);
  f.alto = alto;
  const cuerpo = (x0, x1, z0, z1, plantas, tejado, o) => { const c = Object.assign({ x0, x1, z0, z1, y0: 0, plantas, tejado, pend, caras: { f: true, t: true, i: true, d: true } }, o); f.cuerpos.push(c); return c; };
  if (h.adosada) {
    // Entre medianeras: a la calle, el alero o el hastial; a los lados, muro ciego
    let tejado = E.terraza && r.si(E.terraza) ? 'azotea' : r.si(E.hastial) ? 'z' : 'x';
    const c = cuerpo(-W, W, -D, D, n, tejado, { medianera: true, libre: { i: !!(h.libre && h.libre.i), d: !!(h.libre && h.libre.d) } });
    if (tejado === 'z') c.pend = Math.min(c.pend * 1.12, 3.6 / W);
    f.soportal = h.zona === 'plaza' && n > 1 && plazaConSoportales(cfg);
    f.arcos = E.arcos;
    // la planta alta vuela sobre la calle
    c.saledizo = !f.soportal && f.entramado && n > 1 && r.si(0.65) ? 0.34 : 0;
    f.puertaX = f.soportal ? 0 : r.pick([-1, 1]) * (W - 1.35) * (W > 3.3 ? 1 : 0.9);
    if (h.oficio) f.puertaX = -Math.abs(f.puertaX); // la tienda y su género, a la derecha
  } else {
    const planta = r.next(), s = r.si(0.5) ? 1 : -1;
    if (planta < 0.36 && h.w > 6.8) { // en L: un ala con el hastial a la calle, algo más baja o más alta que la otra
      const a = h.w * r.range(0.4, 0.46), xi = s > 0 ? W - a : -W, xf = s > 0 ? W : -W + a;
      const fondo = -D + r.range(4.9, 5.4);
      cuerpo(-W, W, -D, fondo, n, r.si(E.terraza) ? 'azotea' : 'x');
      cuerpo(xi, xf, fondo - 0.05, D, n > 1 && r.si(0.4) ? n - 1 : n, 'z', { ala: true, contra: fondo, pend: pend * 1.05, caras: { f: true, i: true, d: true, t: false } });
      f.cuerpos[0].tapa = { x0: xi, x1: xf, plantas: f.cuerpos[1].plantas };
      f.puertaX = -s * (h.w - a) * 0.36 - s * 0.1; f.puertaZ = fondo; f.porche = r.si(0.55) ? [s > 0 ? -W : -W + a, s > 0 ? W - a : W, fondo, D - 0.9] : null;
    } else if (planta < 0.68) { // con un cobertizo a un lado, de teja a un agua
      const a = r.range(1.9, 2.5), xm = s > 0 ? W - a : -W + a;
      cuerpo(s > 0 ? -W : xm, s > 0 ? xm : W, -D, D, n, r.si(E.terraza) ? 'azotea' : r.si(E.hastial) ? 'z' : r.si(E.cuatro) ? 'cuatro' : 'x');
      f.cobertizo = { x0: s > 0 ? xm : -W, x1: s > 0 ? W : xm, z0: -D + r.range(0, 1.2), z1: D - r.range(0.6, 2), lado: s, abierto: r.si(0.4), alto: r.range(2.1, 2.4) };
      f.cuerpos[0].cobertizo = s; f.puertaX = -s * a * 0.45;
    } else {
      cuerpo(-W + 0.25, W - 0.25, -D + 0.2, D, n, r.si(E.terraza) ? 'azotea' : r.si(E.cuatro) ? 'cuatro' : r.si(E.hastial) ? 'z' : 'x');
      f.puertaX = r.pick([0, 0, 0.8, -0.8]);
      if (r.si(0.3)) f.porchecillo = true;
    }
  }
  const p = f.cuerpos[0];
  f.buhardilla = p.tejado === 'x' && !f.paja && r.si(E.buhardilla) ? (p.x1 - p.x0 > 7 && r.si(0.5) ? 2 : 1) : 0;
  f.galeria = n > 1 && !f.entramado && !p.saledizo && r.si(E.galeria);
  f.balcon = n > 1 && !f.galeria && r.si(E.balcon * (0.6 + rico * 0.6)) ? (E.marco === 'cal' || rico > 0.6 ? 'hierro' : 'madera') : null;
  f.altoTotal = Math.max(...f.cuerpos.map(c => c.plantas * alto + (c.tejado === 'azotea' ? 1 : (c.tejado === 'z' ? c.x1 - c.x0 : c.z1 - c.z0) / 2 * c.pend)));
  f.chimenea = r.si(E.chimenea);
  if (cfg.costados) { // costados trabajados: con su propio azar, para que la casa siga siendo la misma
    const q = azar(semilla(h.id + 'lado', cfg.seed || 1)), libres = ['d', 'i'].filter(k => (!p.medianera || p.libre[k]) && p.cobertizo !== (k === 'd' ? 1 : -1)); f.costados = {};
    libres.forEach(k => { f.costados[k] = { cosas: q.pick(h.adosada ? ['hiedra', 'banco', 'barriles', 'espaldera', 'nada'] : ['lena', 'hiedra', 'espaldera', 'barriles', 'horno', 'banco']), lado: q.si(0.5) ? 1 : -1, sem: q.int(1, 1e6) }; });
    const conTiro = libres.filter(k => p.tejado === 'x' && !p.saledizo); if (f.chimenea && !f.paja && conTiro.length && q.si(0.55)) f.tiro = q.pick(conTiro); // la chimenea sube por fuera del costado
    if (f.tiro && f.costados[f.tiro].cosas === 'horno') f.costados[f.tiro].cosas = 'lena';
    f.trasera = !p.medianera && q.si(0.5) ? 'puerta' : null;
  }
  f.zona = h.zona; f.oficio = h.oficio || null; f.sem = semilla(h.id + '!', cfg.seed || 1);
  return f;
}

/** Choques de la casa en sus coordenadas: [{ x, z, hx, hz, h }]. El soportal se deja libre salvo sus pilares. */
export function cajasCasa(f) {
  const out = f.cuerpos.map(c => {
    const z1 = f.soportal ? c.z1 - FONDO_SOPORTAL : c.z1;
    return { x: (c.x0 + c.x1) / 2, z: (c.z0 + z1) / 2, hx: (c.x1 - c.x0) / 2 + 0.03, hz: (z1 - c.z0) / 2 + 0.03, h: c.plantas * f.alto + 1.4 };
  });
  if (f.cobertizo && !f.cobertizo.abierto) { const k = f.cobertizo; out.push({ x: (k.x0 + k.x1) / 2, z: (k.z0 + k.z1) / 2, hx: (k.x1 - k.x0) / 2, hz: (k.z1 - k.z0) / 2, h: 2.4 }); }
  if (f.cobertizo && f.cobertizo.abierto) { const k = f.cobertizo; [k.z0 + 0.15, k.z1 - 0.15].forEach(z => out.push({ x: k.lado > 0 ? k.x1 - 0.12 : k.x0 + 0.12, z, hx: 0.12, hz: 0.12, h: 2.4 })); }
  if (f.tiro) { const c = f.cuerpos[0], s = f.tiro === 'd' ? 1 : -1; out.push({ x: (s > 0 ? c.x1 : c.x0) + s * 0.3, z: (c.z0 + c.z1) / 2, hx: 0.34, hz: 0.86, h: f.altoTotal }); }
  for (const k in f.costados) { const q = f.costados[k], c = f.cuerpos[0], s = k === 'd' ? 1 : -1, m = { lena: [0.42, 0.95], barriles: [0.4, 0.95], horno: [0.75, 0.85], banco: [0.3, 0.85] }[q.cosas]; if (m) out.push({ x: (s > 0 ? c.x1 : c.x0) + s * m[0], z: (c.z0 + c.z1) / 2 - s * q.lado * (c.z1 - c.z0) / 2 * 0.52, hx: m[0], hz: m[1], h: 1.2 }); }
  if (f.soportal) pilares(f).forEach(x => out.push({ x, z: f.D - 0.22, hx: 0.24, hz: 0.24, h: 2.6 }));
  return out;
}
const pilares = f => { const n = f.W > 3.6 ? 3 : 2, out = []; for (let k = 0; k <= n; k++) out.push(-f.W + 0.24 + (2 * f.W - 0.48) * k / n); return out; };

// ---------------------------------------------------------------- geometría
/** Escribe caras sueltas en el Taller, en las coordenadas de la casa. */
class Obra {
  constructor(t, x, z, rot, y) { this.t = t; this.x = x; this.z = z; this.y = y; this.rot = rot; this.c = Math.cos(rot); this.s = Math.sin(rot); this.nivel = CUERPO; }
  /** Polígono convexo visto desde fuera en sentido contrario a las agujas. o: { col, uv: [u0, v0], esc, fuv: p => [u, v], tono: y => k } */
  poli(mat, pts, o = {}) {
    const t = this.t, l = t.lote(mat, this.x, this.z, this.nivel), b = l.p.length / 3, A = pts[0], B = pts[1], C = pts[pts.length - 1];
    let ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2]; const lu = Math.hypot(ux, uy, uz) || 1; ux /= lu; uy /= lu; uz /= lu;
    const wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz /= ln;
    const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    const col = t._c.set(o.col || '#ffffff'), cr = col.r, cg = col.g, cb = col.b, e = 1 / (o.esc || 2.4), u0 = o.uv ? o.uv[0] : 0, v0 = o.uv ? o.uv[1] : 0;
    const Nx = nx * this.c + nz * this.s, Nz = -nx * this.s + nz * this.c;
    pts.forEach((p, i) => {
      l.p.push(this.x + p[0] * this.c + p[2] * this.s, this.y + p[1], this.z - p[0] * this.s + p[2] * this.c); l.n.push(Nx, ny, Nz);
      if (o.fuv) { const q = o.fuv(i); l.u.push(q[0], q[1]); }
      else { const dx = p[0] - A[0], dy = p[1] - A[1], dz = p[2] - A[2]; l.u.push((dx * ux + dy * uy + dz * uz + u0) * e, (dx * vx + dy * vy + dz * vz + v0) * e); }
      const k = o.tono ? o.tono(p[1]) : 1; l.c.push(cr * k, cg * k, cb * k);
    });
    for (let i = 1; i < pts.length - 1; i++) l.i.push(b, b + i, b + i + 1);
  }
}

// Una cara vertical: u a lo largo (de izquierda a derecha vista desde fuera), y hacia arriba, s hacia fuera
function cara(o, x, z, giro) {
  const c = Math.cos(giro), s = Math.sin(giro);
  return { o, giro, p: (u, y, f = 0) => [x + c * u + s * f, y, z - s * u + c * f], pos: (u, f = 0) => ({ x: x + c * u + s * f, z: z - s * u + c * f }) };
}

/** Paño de muro con huecos [{ u, y, w, h, prof }]: deja el grueso del muro a la vista alrededor de cada uno. */
function pano(F, mat, u0, u1, y0, y1, huecos, o) {
  const H = huecos.filter(q => q.u - q.w / 2 > u0 && q.u + q.w / 2 < u1 && q.y >= y0 - 0.01 && q.y + q.h < y1), us = new Set([u0, u1]), ys = new Set([y0, y1]);
  if (y0 < 0.5 && y1 > 0.8) ys.add(0.55);
  H.forEach(q => { us.add(q.u - q.w / 2); us.add(q.u + q.w / 2); ys.add(Math.max(y0, q.y)); ys.add(q.y + q.h); });
  const U = [...us].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b), base = { col: o.col, esc: o.esc, tono: o.tono };
  for (let j = 0; j < Y.length - 1; j++) {
    const ya = Y[j], yb = Y[j + 1], ym = (ya + yb) / 2;
    for (let i = 0; i < U.length - 1; i++) {
      const um = (U[i] + U[i + 1]) / 2;
      if (H.some(q => Math.abs(q.u - um) < q.w / 2 && ym > q.y && ym < q.y + q.h)) continue;
      F.o.poli(mat, [F.p(U[i], ya), F.p(U[i + 1], ya), F.p(U[i + 1], yb), F.p(U[i], yb)], Object.assign({ uv: [U[i], ya] }, base));
    }
  }
  H.forEach(q => { // jambas, dintel y alféizar del hueco
    const a = q.u - q.w / 2, b = q.u + q.w / 2, c = Math.max(y0, q.y), d = q.y + q.h, g = -(q.prof || 0.2), L = Object.assign({}, base, { col: o.jamba || o.col });
    F.o.poli(mat, [F.p(a, c), F.p(a, c, g), F.p(a, d, g), F.p(a, d)], L); F.o.poli(mat, [F.p(b, c, g), F.p(b, c), F.p(b, d), F.p(b, d, g)], L);
    F.o.poli(mat, [F.p(a, d), F.p(b, d), F.p(b, d, g), F.p(a, d, g)].reverse(), L); F.o.poli(mat, [F.p(a, c), F.p(b, c), F.p(b, c, g), F.p(a, c, g)], L);
  });
}

// Cristal del atlas (4 dibujos de ventana; arriba, encendidas de noche; abajo, a oscuras)
const cristal = (F, u, y, w, h, g, dibujo, luz) => {
  const k = dibujo % 4 / 4, v = luz ? 0.5 : 0, m = 0.004;
  F.o.poli('cCristal', [F.p(u - w / 2, y, g), F.p(u + w / 2, y, g), F.p(u + w / 2, y + h, g), F.p(u - w / 2, y + h, g)], { fuv: i => [k + m + (i === 1 || i === 2 ? 0.25 - 2 * m : 0), v + m + (i > 1 ? 0.5 - 2 * m : 0)] });
};

export function levantarCasa(t, h, f) {
  const r = azar(f.sem), salida = { chimenea: null };
  // La planta baja queda a ras de la calle; si el suelo cae hacia atrás, asoma el zócalo de piedra
  const co = Math.cos(h.rot), si = Math.sin(h.rot), suelo = (x, z) => t.altura(h.x + x * co + z * si, h.z - x * si + z * co);
  const W = f.W, D = f.D, zp = f.puertaZ != null ? f.puertaZ : f.soportal ? D - FONDO_SOPORTAL : D;
  let y = -Infinity, bajoMin = Infinity;
  for (const x of [-W, 0, W]) y = Math.max(y, suelo(x, D));
  y = Math.max(y, suelo(f.puertaX, zp + 0.3), suelo(0, 0) - 0.5) + (f.adosada ? 0.14 : 0.2);
  for (const x of [-W, 0, W]) for (const z of [-D, 0, D]) bajoMin = Math.min(bajoMin, suelo(x, z));
  const o = new Obra(t, h.x, h.z, h.rot, y), base = bajoMin - y - 0.35;
  const S = t.sitio(h.x, h.z, h.rot, { y, grande: CUERPO }), P = t.sitio(h.x, h.z, h.rot, { y, grande: DETALLE });
  const T = { t, teja: 'cTeja' + f.teja, r, f, o, S, P, base, suelo: (x, z) => suelo(x, z) - y, luces: 0 };
  const alto = f.alto;
  f.cuerpos.forEach((c, i) => cuerpo(T, c, i));
  if (f.cobertizo) cobertizo(T, f.cobertizo);
  if (f.porche) porche(T, f.porche);
  // Escalones de la puerta hasta la calle
  const px = f.puertaX, zs = zp + 0.02, cae = -T.suelo(px, zs + 0.5), n = Math.min(6, Math.ceil(cae / 0.2));
  for (let k = 0; k < n; k++) P.caja('cPiedra', 1.45 - k * 0.02, 0.2 + 0.25, 0.3 * (n - k), px, -0.02 - k * 0.2 - 0.2, zs + 0.15 * (n - k), { col: f.colorPiedra, uv: 2 });
  // Chimenea: en la cumbrera, cerca de una medianera
  const c = f.cuerpos[0];
  if (f.tiro) salida.chimenea = tiro(T, c, f.tiro, h, y);
  else if (f.chimenea) {
    const az = c.tejado === 'azotea', ancho = (c.tejado === 'z' ? c.x1 - c.x0 : c.z1 - c.z0) / 2, yc = c.plantas * alto + (az ? 0 : ancho * c.pend), s = r.si(0.5) ? 1 : -1;
    const x = c.tejado === 'z' ? s * 0.75 + (c.x0 + c.x1) / 2 : (s > 0 ? c.x1 - 0.95 : c.x0 + 0.95), z = c.tejado === 'z' ? c.z0 + 1.3 : (c.z0 + c.z1) / 2 - 0.55;
    const q = c.tejado === 'cuatro' ? (c.x0 + c.x1) / 2 + s * 0.5 : x, top = yc + (az ? 1.9 : 0.75), mat = f.muro === 'cMuro' && r.si(0.5) ? 'cMuro' : 'cPiedra', col = mat === 'cMuro' ? f.color : f.colorPiedra;
    S.caja(mat, 0.72, 2.6, 0.62, q, top - 1.3, z, { col, uv: 2.2 }).caja('cPiedra', 0.88, 0.12, 0.78, q, top, z, { col: f.colorPiedra, uv: 2.2 });
    for (const k of [-0.17, 0.17]) P.tubo('color', 0.12, 0.34, q + k, top + 0.2, z, { col: '#a5593a', r2: 0.8, n: 7 });
    salida.chimenea = { x: h.x + q * co + z * si, y: y + top + 0.35, z: h.z - q * si + z * co };
  }
  return salida;
}

function tonoMuro(top) { // salpicaduras abajo y sombra bajo el alero
  return y => y < 0.05 ? 0.68 : y < 0.6 ? 0.94 : y > top - 0.05 ? 0.86 : 1;
}

function cuerpo(T, c, indice) {
  const { f, o, S, P, r } = T, alto = f.alto, n = c.plantas, top = n * alto, w = c.x1 - c.x0, d = c.z1 - c.z0, xm = (c.x0 + c.x1) / 2, zm = (c.z0 + c.z1) / 2;
  const sal = c.saledizo || 0, princ = indice === 0;
  const caras = {
    f: { x: xm, z: c.z1, g: 0, L: w }, t: { x: xm, z: c.z0, g: PI, L: w }, d: { x: c.x1, z: zm, g: PI / 2, L: d }, i: { x: c.x0, z: zm, g: -PI / 2, L: d }
  };
  // Zócalo de piedra hasta el terreno
  if (T.base < -0.05) for (const k in caras) { if (!c.caras[k]) continue; const q = caras[k], F = cara(o, q.x, q.z, q.g), L = q.L / 2; if (k === 'f' && f.soportal) continue; o.poli('cPiedra', [F.p(-L, T.base, 0.03), F.p(L, T.base, 0.03), F.p(L, 0, 0.03), F.p(-L, 0, 0.03)], { col: f.colorPiedra, uv: [0, T.base], esc: 2.2 }); }
  for (const k in caras) {
    if (!c.caras[k]) continue;
    const q = caras[k], ciega = c.medianera && (k === 'd' || k === 'i') && !c.libre[k];
    for (let p = 0; p < n; p++) {
      const y0 = p * alto, y1 = y0 + alto, soportal = k === 'f' && p === 0 && f.soportal, av = k === 'f' && p > 0 ? sal : 0;
      const F = cara(o, q.x, q.z + (soportal ? -FONDO_SOPORTAL : av), q.g), L = q.L / 2, bajo = p === 0 && f.bajo !== f.muro;
      const mat = bajo ? 'cPiedra' : f.muro, col = mat === 'cPiedra' ? f.colorPiedra : f.color, viga = f.entramado && !bajo && !ciega;
      const huecos = ciega ? [] : reparto(T, c, k, p, L, princ, y0, F);
      // las medianeras y los costados siguen el saledizo
      let u0 = -L, u1 = L;
      if (sal && p > 0 && k === 'd') u0 -= sal; if (sal && p > 0 && k === 'i') u1 += sal;
      if (f.soportal && p === 0 && k === 'd') u0 += FONDO_SOPORTAL; if (f.soportal && p === 0 && k === 'i') u1 -= FONDO_SOPORTAL;
      const zoc = f.zocalo && p === 0 && mat === 'cMuro';
      pano(F, mat, u0, u1, y0, y1, huecos, { col, esc: mat === 'cMadera' ? 1.7 : mat === 'cPiedra' ? 2.2 : 3.4, tono: tonoMuro(c.tejado === 'x' && (k === 'd' || k === 'i') || c.tejado === 'z' && (k === 'f' || k === 't') ? 99 : top), jamba: zoc ? null : f.muro === 'cMuro' && !bajo ? '#fbf6ea' : null });
      if (zoc) { // banda pintada al pie del muro, con paso para la puerta
        let a = u0; huecos.filter(g => g.puerta).concat([{ u: u1 + 9, w: 18 }]).forEach(g => { const b = Math.min(u1, g.u - g.w / 2 - 0.1); if (b > a) o.poli('cMuro', [F.p(a, y0, 0.014), F.p(b, y0, 0.014), F.p(b, 0.85, 0.014), F.p(a, 0.85, 0.014)], { col: f.zocalo, esc: 3.4 }); a = g.u + g.w / 2 + 0.1; });
      }
      huecos.forEach(g => (g.puerta ? puerta : ventana)(T, F, g, { piso: p, viga, k, mat }));
      if (viga) entramado(T, F, u0, u1, y0, y1, huecos, r);
      if (k === 'f' && p === 1 && princ) {
        if (f.galeria) galeria(T, F, L, y0);
        else if (f.balcon) balcon(T, F, huecos.filter(g => g.balcon)[0], y0);
      }
      // imposta entre la planta baja de piedra y la alta
      if (bajo && n > 1 && !ciega && !soportal) S.caja(f.entramado ? 'cMadera' : 'cPiedra', u1 - u0 + 0.08, 0.17, 0.1, F.pos((u0 + u1) / 2, 0.04).x, y1 - 0.04, F.pos((u0 + u1) / 2, 0.04).z, { ry: q.g, col: f.entramado ? f.viga : f.colorPiedra, uv: 2 });
    }
    if (f.esquinas && !c.medianera && (k === 'f' || k === 't')) { // sillares alternos en las esquinas
      const F = cara(o, q.x, q.z, q.g);
      for (const s of [-1, 1]) for (let j = 0; j < Math.floor(top / 0.42); j++) { const l = j % 2 ? 0.52 : 0.34, a = F.pos(s * (q.L / 2 - l / 2 + 0.03), -0.12); P.caja('cPiedra', l, 0.39, 0.32, a.x, 0.21 + j * 0.42, a.z, { ry: q.g, col: '#efe8da', uv: 1.6 }); }
    }
  }
  if (sal) { // el piso que vuela: su vientre y las ménsulas
    o.poli('cMadera', [[c.x0, alto, c.z1], [c.x1, alto, c.z1], [c.x1, alto, c.z1 + sal], [c.x0, alto, c.z1 + sal]], { col: f.viga, esc: 1.6 });
    S.caja('cMadera', w, 0.2, 0.16, xm, alto + 0.02, c.z1 + sal - 0.04, { col: f.viga });
    const m = Math.round(w / 1.3); for (let k = 0; k <= m; k++) { const x = c.x0 + 0.14 + (w - 0.28) * k / m; P.caja('cMadera', 0.13, 0.16, sal + 0.3, x, alto - 0.1, c.z1 + sal / 2 + 0.02, { col: f.viga }).barra('cMadera', [x, alto - 0.6, c.z1 + 0.03], [x, alto - 0.14, c.z1 + sal - 0.02], 0.11, { col: f.viga }); }
  }
  if (f.soportal && princ) soportal(T, c);
  if (princ && f.hiedra && !f.soportal && !f.entramado) enredadera(T, c, cara(o, xm, c.z1 + sal, 0), w / 2, top);
  tejado(T, c, princ);
  if (princ && f.costados) for (const k in f.costados) costado(T, c, cara(o, caras[k].x, caras[k].z, caras[k].g), k, caras[k].L / 2);
}

// Chimenea que sube por fuera del costado, de piedra y con hombros
function tiro(T, c, k, h, y) {
  const { f, o, S, P } = T, s = k === 'd' ? 1 : -1, x = (k === 'd' ? c.x1 : c.x0) + s * 0.3, z = (c.z0 + c.z1) / 2, cum = c.plantas * f.alto + (c.z1 - c.z0) / 2 * c.pend, top = cum + 0.7, b = T.base, col = f.colorPiedra, h1 = f.alto * 0.95, uv = 2.2;
  S.caja('cPiedra', 0.66, h1 - b, 1.7, x, (h1 + b) / 2, z, { col, uv }).caja('cPiedra', 0.6, 0.62, 1.32, x - s * 0.03, h1 + 0.24, z, { col, uv }).caja('cPiedra', 0.56, top - h1, 0.92, x - s * 0.05, (top + h1) / 2, z, { col, uv }).caja('cPiedra', 0.76, 0.14, 1.12, x - s * 0.05, top, z, { col, uv });
  for (const q of [-1, 1]) S.caja('cPiedra', 0.62, 0.5, 0.36, x, h1 + 0.06, z + q * 0.66, { col, uv, rx: q * 0.75 });
  for (const q of [-0.2, 0.2]) P.tubo('color', 0.12, 0.34, x - s * 0.05, top + 0.2, z + q, { col: '#a5593a', r2: 0.8, n: 7 });
  const X = x - s * 0.05; return { x: h.x + X * o.c + z * o.s, y: y + top + 0.35, z: h.z - X * o.s + z * o.c };
}

// Lo que hay arrimado a un costado: leña, barriles, un horno, un banco, hiedra o una espaldera con flores
function costado(T, c, F, k, L) {
  const { f, P, S, o } = T, q = f.costados[k], r = azar(q.sem), u0 = q.lado * L * 0.52, a = F.giro, suelo = (u, d) => { const m = F.pos(u, d); return T.suelo(m.x, m.z); }, pon = (mat, w, h, p, u, y, d, x) => { const m = F.pos(u, d); P.caja(mat, w, h, p, m.x, y, m.z, Object.assign({ ry: a, uv: 1.4 }, x)); };
  const g0 = suelo(u0, 0.4); if (g0 > 0.7 || g0 < -1.6) return;
  // canalón y bajante de cobre en la esquina de atrás
  { const w = -q.lado * (L - 0.2), top = c.plantas * f.alto - 0.15, y = suelo(w, 0.1); if (f.rico > 0.4) { const m = F.pos(w, 0.09); P.tubo('color', 0.055, top - y, m.x, (top + y) / 2, m.z, { n: 6, col: '#6f5a44' }); pon('color', 0.2, 0.05, 0.05, w, top * 0.35, 0.05, { col: '#3a3027' }); pon('color', 0.2, 0.05, 0.05, w, top * 0.75, 0.05, { col: '#3a3027' }); } }
  if (q.cosas === 'lena') { const n = 7; for (let j = 0; j < 5; j++) for (let i = 0; i < n - (j % 2); i++) { if (r.si(0.06 * j)) continue; const m = F.pos(u0 + (i - (n - 1) / 2 + (j % 2) * 0.5) * 0.24, 0.36); P.pieza('tubo:6:100', 'cMadera', 0.115, 0.62, 0.115, m.x, g0 + 0.12 + j * 0.205, m.z, { ry: a, rx: PI / 2, col: r.pick(['#c2a07a', '#a98560', '#d2b48c']), uv: 0.8 }); } for (const i of [-1, 1]) pon('cMadera', 0.09, 1.35, 0.09, u0 + i * 0.95, g0 + 0.6, 0.36, { col: f.viga }); { const m = F.pos(u0, 0.4); P.caja(T.teja, 2.2, 0.07, 0.95, m.x, g0 + 1.42, m.z, { ry: a, rx: 0.32, col: f.tonoTeja, uv: 2.4 }); } }
  else if (q.cosas === 'barriles') { for (const [i, e] of [[-0.42, 1], [0.32, 0.85]]) { const m = F.pos(u0 + i, 0.4); P.tubo('cMadera', 0.29 * e, 0.8 * e, m.x, g0 + 0.4 * e, m.z, { n: 10, col: '#a07a52', uv: 0.9 }); for (const y of [0.18, 0.62]) P.tubo('color', 0.3 * e, 0.05, m.x, g0 + y * e, m.z, { n: 10, col: '#33302c' }); } pon('cMadera', 0.62, 0.5, 0.5, u0 + 0.95, g0 + 0.25, 0.36, { col: '#b8946a' }); }
  else if (q.cosas === 'banco') { pon('cPiedra', 1.7, 0.1, 0.42, u0, g0 + 0.46, 0.3, { col: '#e6ddcf' }); for (const i of [-0.62, 0.62]) pon('cPiedra', 0.24, 0.42, 0.34, u0 + i, g0 + 0.21, 0.28, { col: '#d8cfbf' }); for (const i of [-1.15, 1.15]) { const m = F.pos(u0 + i, 0.32); P.tubo('color', 0.18, 0.34, m.x, g0 + 0.17, m.z, { r2: 1.35, col: '#a4552f' }).bola('color', 0.25, m.x, g0 + 0.5, m.z, { det: 1, col: '#5f8a3c' }); for (let j = 0; j < 5; j++) P.bola('color', 0.07, m.x + Math.cos(j * 2.4) * 0.17, g0 + 0.62 + (j % 2) * 0.08, m.z + Math.sin(j * 2.4) * 0.17, { col: r.pick(FLOR) }); } }
  else if (q.cosas === 'horno') { const m = F.pos(u0, 0.75), b = Math.min(g0, suelo(u0, 1.4)) - 0.2; S.caja('cPiedra', 1.7, 0.95 - b + g0, 1.5, m.x, (g0 + 0.95 + b) / 2, m.z, { ry: a, col: f.colorPiedra, uv: 2 }).pieza('bola:2', 'cMuro', 0.78, 0.68, 0.72, m.x, g0 + 0.95, m.z, { col: '#e9dcc4', uv: 2 }); pon('color', 0.46, 0.36, 0.14, u0, g0 + 1.13, 1.4, { col: '#1d1713' }); pon('cPiedra', 0.72, 0.12, 0.2, u0, g0 + 1.38, 1.38, { col: f.colorPiedra }); }
  else if (q.cosas === 'hiedra' || q.cosas === 'espaldera') {
    const flor = q.cosas === 'espaldera', H = Math.min(c.plantas * f.alto - 0.3, flor ? 2.3 : r.range(2.6, 4.6)), w = flor ? 0.75 : r.range(0.7, 1), nx = Math.sin(o.rot + a), nz = Math.cos(o.rot + a), tono = r.pick(['#d6405f', '#f0a0b8', '#f4eee2', '#e8b840']);
    if (flor) { for (const i of [-1, -0.33, 0.33, 1]) pon('cMadera', 0.05, H, 0.04, u0 + i * w, g0 + H / 2, 0.06, { col: f.viga }); for (let j = 1; j < 6; j++) pon('cMadera', 2 * w + 0.1, 0.05, 0.04, u0, g0 + H * j / 6, 0.09, { col: f.viga }); }
    hojas(T.t, DETALLE, o.x, o.z, Math.round(H * 26), () => { const y = Math.pow(r.next(), 0.85), an = flor ? w : w * (0.45 + 0.75 * Math.sin(Math.min(1, y * 1.1) * 2.7)), p = F.p(u0 + (r.next() * 2 - 1) * an, g0 + y * H, 0.08 + r.next() * 0.1), fl = flor && r.si(0.4), b = (r.next() - 0.5) * 0.9, d = Math.hypot(1, 0.35, b); return { p: [o.x + p[0] * o.c + p[2] * o.s, o.y + p[1], o.z - p[0] * o.s + p[2] * o.c], n: [(nx + nz * b) / d, 0.35 / d, (nz - nx * b) / d], tam: fl ? 0.32 : 0.4, flor: fl, col: fl ? tono : r.si(0.5) ? '#8fbf5e' : '#6f9f4a', luz: 0.7 + r.next() * 0.35 }; });
  }
}

// Hiedra o buganvilla que sube por una esquina de la fachada
function enredadera(T, c, F, L, top) {
  const { f, r, o } = T, lado = f.puertaX > (c.x0 + c.x1) / 2 ? -1 : 1, H = Math.min(top - 0.2, r.range(2.6, 5)), flor = f.hiedra !== 'verde', n = Math.round(H * 24), v = r.range(0.7, 1.15);
  const nx = Math.sin(o.rot), nz = Math.cos(o.rot);
  hojas(T.t, DETALLE, o.x, o.z, n, () => {
    const h = Math.pow(r.next(), 0.8), ancho = v * (0.35 + 0.9 * Math.sin(Math.min(1, h * 1.15) * 2.6)), u = lado * (L - 0.35 - Math.abs(r.next() + r.next() - 1) * ancho * 1.3), p = F.p(u, h * H, 0.05 + r.next() * 0.1), fl = flor && h > 0.25 && r.si(0.5), a = (r.next() - 0.5) * 0.9, q = Math.hypot(1, 0.35, a);
    return { p: [o.x + p[0] * o.c + p[2] * o.s, o.y + p[1], o.z - p[0] * o.s + p[2] * o.c], n: [(nx + nz * a) / q, 0.35 / q, (nz - nx * a) / q], tam: fl ? 0.34 : 0.42, flor: fl, col: fl ? f.hiedra : r.si(0.5) ? '#8fbf5e' : '#6f9f4a', luz: 0.7 + r.next() * 0.35 };
  });
}

// Qué huecos lleva una cara en un piso
function reparto(T, c, k, p, L, princ, y0, F) {
  const { f, r } = T, out = [], w = f.ancho, frente = k === 'f', ultimo = p === c.plantas - 1;
  const libre = (u, a, m) => !out.some(g => Math.abs(g.u - u) < (g.w + a) / 2 + (m == null ? 0.35 : m));
  const u0 = -L + 0.35, u1 = L - 0.35;
  let puertaU = null;
  if (frente && p === 0 && princ) {
    puertaU = Math.max(u0 + 0.7, Math.min(u1 - 0.7, f.puertaX - (c.x0 + c.x1) / 2));
    out.push({ puerta: true, u: puertaU, y: 0, w: 1.08, h: f.alto > 2.65 ? 2.12 : 2.0, prof: 0.26 });
    if (f.oficio && L > 3) { const s = puertaU > 0 ? -1 : 1, u = puertaU + s * 2.35; if (Math.abs(u) + 1 < L) out.push({ u, y: 0.85, w: 1.75, h: 1.25, prof: 0.2, tienda: true }); } // escaparate
  }
  // el ala tapa parte de la fachada; el cobertizo, parte del costado
  const tapa = frente && c.tapa && p < c.tapa.plantas ? c.tapa : null, xm = (c.x0 + c.x1) / 2;
  const vetado = u => (tapa && u + xm > tapa.x0 - w * 0.9 && u + xm < tapa.x1 + w * 0.9) || (p === 0 && c.cobertizo && k === (c.cobertizo > 0 ? 'd' : 'i')) || (c.ala && u * (k === 'd' ? 1 : -1) > L - 0.9 && k !== 'f');
  const hv = p === 2 ? f.altoV * 0.82 : f.altoV, yv = y0 + (p === 2 ? 0.95 : 0.98);
  const cuantas = frente ? Math.max(1, Math.floor((2 * L - 0.7) / f.paso)) : k === 't' ? Math.max(1, Math.floor((2 * L) / (f.paso * 1.45))) : (L > 2.6 ? 2 : 1);
  if (f.galeria && frente && p === 1 && princ) return out;
  if (f.costados && !frente && princ) { // costados y trasera trabajados: ventanas en orden y, detrás, la puerta del corral
    if (k === 't' && p === 0 && f.trasera && !vetado(L * 0.45) && Math.abs(T.suelo(F.pos(L * 0.45).x, F.pos(L * 0.45).z)) < 0.5) out.push({ puerta: true, u: L * 0.45, y: 0, w: 0.95, h: 2, prof: 0.22 });
    const m = k === 't' ? Math.max(2, Math.floor(2 * L / (f.paso * 1.15))) : f.tiro === k ? 2 : Math.max(2, Math.round(2 * L / 2.5)), q = azar(f.sem + p * 7 + k.charCodeAt(0));
    for (let i = 0; i < m; i++) {
      const u = f.tiro === k ? (i ? 1 : -1) * L * 0.58 : ((i + 0.5) / m * 2 - 1) * L, e = p && i % 3 === 1 && q.si(0.3) ? 0.62 : 1; if (q.si(p ? 0.06 : 0.16) || vetado(u) || !libre(u, w, f.contra ? 0.42 : 0.2) || Math.abs(u) + w / 2 > L - 0.25) continue;
      const a = F.pos(u); if (T.suelo(a.x, a.z) > yv - 0.15) continue; out.push({ u, y: yv + (1 - e) * hv * 0.5, w: w * e, h: hv * e, prof: 0.2 });
    }
    return out;
  }
  for (let i = 0; i < cuantas; i++) {
    const u = (i + 0.5) / cuantas * 2 * L - L;
    const quiere = frente ? 1 : k === 't' ? 0.8 : 0.62; if (!r.si(quiere) || vetado(u) || !libre(u, w, f.contra ? 0.42 : 0.2) || u - w / 2 < u0 - 0.1 || u + w / 2 > u1 + 0.1) continue;
    const m = F.pos(u); if (T.suelo(m.x, m.z) > yv - 0.15) continue; // quedaría enterrada en la ladera
    const g = { u, y: yv, w, h: hv, prof: 0.2 };
    out.push(g);
  }
  if (frente && p === 1 && princ && f.balcon) { // una de las ventanas se abre hasta el suelo
    const g = out.filter(q => !q.puerta).sort((a, b) => Math.abs(a.u) - Math.abs(b.u))[0];
    if (g) { g.balcon = true; g.h = 2.05; g.y = y0 + 0.06; g.w = 0.98; }
  }
  return out;
}

function ventana(T, F, g, ctx) {
  const { f, S, P, r, o } = T, a = F.giro, de = -(g.prof || 0.2) + 0.015, luz = r.si(0.6);
  cristal(F, g.u, g.y, g.w, g.h, de, g.tienda ? 0 : r.int(0, 3), luz);
  const pon = (q, mat, w, h, d, u, y, s, extra) => { const m = F.pos(u, s); q.caja(mat, w, h, d, m.x, y, m.z, Object.assign({ ry: a, uv: 1.4 }, extra)); };
  const yb = g.y, yt = g.y + g.h, m = f.marco === 'madera' || ctx.viga || ctx.mat === 'cMadera', M = m ? 'cMadera' : f.marco === 'cal' ? 'cMuro' : 'cPiedra', col = m ? f.viga : f.marco === 'cal' ? '#fffaf0' : '#efe8da';
  // cerco: dintel, jambas y alféizar
  if (!ctx.viga) {
    pon(P, M, g.w + 0.34, 0.17, 0.09, g.u, yt + 0.08, 0.02, { col });
    if (f.marco === 'piedra' || f.marco === 'cal') for (const s of [-1, 1]) pon(P, M, 0.13, g.h, 0.07, g.u + s * (g.w / 2 + 0.065), (yb + yt) / 2, 0.015, { col });
  }
  if (!g.balcon) pon(P, f.marco === 'cal' ? 'cMuro' : m && f.entramado ? 'cMadera' : 'cPiedra', g.w + 0.28, 0.09, 0.26, g.u, yb - 0.04, 0.03, { col: f.entramado ? f.viga : '#efe8da' });
  // bastidor: el marco del cristal
  for (const s of [-1, 1]) pon(P, 'color', 0.06, g.h, 0.05, g.u + s * (g.w / 2 - 0.03), (yb + yt) / 2, de + 0.03, { col: f.contra && !g.tienda ? f.contra : f.viga });
  if (g.tienda) { // escaparate con su toldo de tablas
    for (const s of [-0.29, 0.29]) pon(P, 'color', 0.05, g.h, 0.05, g.u + s, (yb + yt) / 2, de + 0.03, { col: f.viga });
    const A = F.pos(g.u, 0.36); P.caja('cMadera', g.w + 0.5, 0.05, 0.85, A.x, yt + 0.28, A.z, { ry: a, rx: 0.42, col: f.contra || f.puerta });
    return;
  }
  if (ctx.k === 'f' && ctx.piso === 0 && f.reja) { // reja andaluza, con su vuelo
    for (let k = 0; k < 5; k++) pon(P, 'color', 0.022, g.h + 0.16, 0.022, g.u - g.w / 2 + g.w * k / 4, (yb + yt) / 2, 0.15, { col: '#24272a' });
    for (const q of [0.0, 0.4, 0.96]) pon(P, 'color', g.w + 0.03, 0.03, 0.03, g.u, yb + g.h * q + 0.02, 0.15, { col: '#24272a' });
    pon(P, 'cMuro', g.w + 0.3, 0.12, 0.24, g.u, yb - 0.08, 0.1, { col: '#fffaf0' });
  } else if (f.contra && !g.balcon) {
    const hw = g.w / 2 * 0.98;
    for (const s of [-1, 1]) {
      const cerrada = r.si(0.06); // alguna está entornada
      const u = cerrada ? g.u + s * hw / 2 : g.u + s * (g.w / 2 + hw / 2 + 0.02), z = cerrada ? -0.03 : 0.045;
      pon(P, 'cMadera', hw, g.h, 0.045, u, (yb + yt) / 2, z, { col: f.contra, uv: 1.1 });
      for (const q of [0.16, 0.84]) pon(P, 'cMadera', hw - 0.06, 0.09, 0.03, u, yb + g.h * q, z + 0.03, { col: f.contra });
    }
  }
  if (f.flores && (ctx.k === 'f' || f.costados) && !g.balcon && !(f.reja && ctx.piso === 0) && r.si(0.6)) jardinera(T, F, g.u, yb - 0.06, g.w);
}

const FLOR = ['#c8302c', '#e0708f', '#eab43a', '#f2ece0', '#8a4fb0', '#dd6428'];
function jardinera(T, F, u, y, w, s = 0.24) {
  const { P, r } = T, m = F.pos(u, s), a = F.giro, col = r.pick(FLOR);
  P.caja('cMadera', w, 0.17, 0.2, m.x, y, m.z, { ry: a, col: T.f.viga });
  const n = Math.round(w / 0.17);
  for (let k = 0; k < n; k++) { const q = F.pos(u - w / 2 + (k + 0.5) * w / n, s + (k % 2 ? 0.05 : -0.03)); P.bola('color', 0.12, q.x, y + 0.13 + (k % 3) * 0.02, q.z, { col: k % 3 ? '#4c7a33' : '#3a6330', sy: 0.8, ry: k }); const p = F.pos(u - w / 2 + (k + 0.5) * w / n, s + 0.07); P.bola('color', 0.06, p.x, y + 0.2 + (k * 7 % 3) * 0.035, p.z, { col }); }
}

function puerta(T, F, g) {
  const { f, S, P, o } = T, a = F.giro, de = -(g.prof || 0.26), y0 = g.y, yt = g.y + g.h;
  const pon = (q, mat, w, h, d, u, y, s, extra) => { const m = F.pos(u, s); q.caja(mat, w, h, d, m.x, y, m.z, Object.assign({ ry: a, uv: 1.3 }, extra)); };
  o.poli('cMadera', [F.p(g.u - g.w / 2, y0, de), F.p(g.u + g.w / 2, y0, de), F.p(g.u + g.w / 2, yt, de), F.p(g.u - g.w / 2, yt, de)], { fuv: i => [(i > 1 ? g.h : 0) / 1.2, (i === 1 || i === 2 ? g.w : 0) / 1.2], col: f.puerta });
  for (const q of [0.18, 0.55, 0.86]) pon(P, 'cMadera', g.w - 0.12, 0.13, 0.04, g.u, y0 + g.h * q, de + 0.025, { col: f.puerta }); // travesaños
  for (const q of [0.25, 0.79]) pon(P, 'color', g.w * 0.55, 0.05, 0.02, g.u - g.w * 0.2, y0 + g.h * q, de + 0.05, { col: '#24272a' }); // herrajes
  { const m = F.pos(g.u + g.w * 0.34, de + 0.07); P.bola('color', 0.045, m.x, y0 + 1.02, m.z, { col: '#b08a3c' }); }
  pon(S, 'cPiedra', g.w + 0.3, 0.12, 0.5, g.u, y0 - 0.05, 0.05, { col: f.colorPiedra });
  const M = f.marco === 'cal' ? 'cMuro' : f.marco === 'madera' && !f.arco ? 'cMadera' : 'cPiedra', col = M === 'cMadera' ? f.viga : M === 'cMuro' ? '#fffaf0' : '#efe8da';
  for (const s of [-1, 1]) pon(P, M, 0.19, g.h, 0.12, g.u + s * (g.w / 2 + 0.095), y0 + g.h / 2, 0.03, { col });
  if (f.arco) { // arco de dovelas sobre el dintel, con el tímpano de madera
    const R = g.w / 2 + 0.1, N = 7, c = [];
    for (let k = 0; k < N; k++) { const b = PI * (k + 0.5) / N, m = F.pos(g.u + Math.cos(b) * R, 0.04); P.pieza('caja', 'cPiedra', 0.24, PI * R / N * 1.02, 0.15, m.x, yt + Math.sin(b) * R * 0.62, m.z, { ry: a, rz: Math.atan2(Math.sin(b) * 0.62, Math.cos(b)), col: k === 3 ? '#fbf6ea' : '#e6dece', uv: 1.6 }); }
    for (let k = 0; k <= 8; k++) { const b = PI * k / 8; c.push(F.p(g.u + Math.cos(b) * R * 0.95, yt + Math.sin(b) * R * 0.6, 0.02)); }
    o.nivel = DETALLE; o.poli('cMadera', c, { col: f.puerta, esc: 1.2 }); o.nivel = CUERPO;
  } else {
    pon(P, M, g.w + 0.62, 0.22, 0.15, g.u, yt + 0.1, 0.04, { col });
    if (T.f.porchecillo) { // tejadillo sobre la puerta
      const z0 = F.pos(g.u, 0.5); P.caja(T.teja, 1.9, 0.09, 1.1, z0.x, yt + 0.5, z0.z, { ry: a, rx: 0.5, col: f.tonoTeja, uv: 2.4 });
      for (const s of [-0.8, 0.8]) { const A = F.p(g.u + s, yt - 0.35, 0.03), B = F.p(g.u + s, yt + 0.28, 0.85); P.barra('cMadera', A, B, 0.1, { col: f.viga }); }
    }
  }
}

function balcon(T, F, g, y0) {
  if (!g) return;
  const { P, S, f, r } = T, a = F.giro, w = g.w + r.range(0.9, 1.3), v = 0.72, hierro = f.balcon === 'hierro', col = hierro ? '#24272a' : f.contra || f.viga, mat = hierro ? 'color' : 'cMadera';
  const m = F.pos(g.u, v / 2); S.caja(hierro ? 'cPiedra' : 'cMadera', w, 0.11, v, m.x, y0 - 0.02, m.z, { ry: a, col: hierro ? '#efe8da' : f.viga, uv: 1.6 });
  for (const s of [-1, 1]) { const A = F.p(g.u + s * (w / 2 - 0.18), y0 - 0.5, 0.02), B = F.p(g.u + s * (w / 2 - 0.18), y0 - 0.08, v * 0.8); P.barra(hierro ? 'cPiedra' : 'cMadera', A, B, 0.13, { col: hierro ? '#efe8da' : f.viga }); }
  const poste = (u, s, gr) => { const p = F.pos(u, s); P.caja(mat, gr, 0.95, gr, p.x, y0 + 0.5, p.z, { ry: a, col }); };
  const e = hierro ? 0.022 : 0.05, paso = hierro ? 0.14 : 0.2, n = Math.round(w / paso), q = Math.round(v / paso);
  for (let k = 0; k <= n; k++) poste(g.u - w / 2 + 0.03 + (w - 0.06) * k / n, v - 0.04, k % n ? e : e * 1.8);
  for (const s of [-1, 1]) for (let k = 1; k < q; k++) poste(g.u + s * (w / 2 - 0.03), (v - 0.04) * k / q, e);
  for (const yy of [0.98, 0.1]) { const p = F.pos(g.u, v - 0.04); P.caja(mat, w, hierro ? 0.045 : 0.08, hierro ? 0.045 : 0.08, p.x, y0 + yy, p.z, { ry: a, col }); for (const s of [-1, 1]) { const b = F.pos(g.u + s * (w / 2 - 0.03), v / 2); P.caja(mat, hierro ? 0.045 : 0.08, hierro ? 0.045 : 0.08, v, b.x, y0 + yy, b.z, { ry: a, col }); } }
  if (f.flores || r.si(0.5)) jardinera(T, F, g.u, y0 + 0.78, w * 0.8, v + 0.08);
}

function galeria(T, F, L, y0) { // mirador corrido de madera y cristal
  const { f, S, P, o, r } = T, w = 2 * L * 0.78, v = 0.75, a = F.giro, h = f.alto - 0.35, col = f.contra || '#efe8da';
  const bajo = 0.85, m = F.pos(0, v / 2);
  S.caja('cMadera', w, 0.14, v, m.x, y0 + 0.02, m.z, { ry: a, col: f.viga }); S.caja('cMadera', w + 0.12, 0.12, v + 0.14, m.x, y0 + h + 0.1, m.z, { ry: a, col });
  S.caja(T.teja, w + 0.3, 0.09, v + 0.4, m.x, y0 + h + 0.3, m.z, { ry: a, rx: 0.32, col: f.tonoTeja, uv: 2.4 });
  o.poli('cMadera', [F.p(-w / 2, y0, v), F.p(w / 2, y0, v), F.p(w / 2, y0 + bajo, v), F.p(-w / 2, y0 + bajo, v)], { col, esc: 1.2 });
  for (const s of [-1, 1]) { const q = [F.p(s * w / 2, y0, 0), F.p(s * w / 2, y0, v), F.p(s * w / 2, y0 + h, v), F.p(s * w / 2, y0 + h, 0)]; o.poli('cMadera', s > 0 ? q.reverse() : q, { col, esc: 1.2 }); }
  const n = Math.max(3, Math.round(w / 0.85));
  for (let k = 0; k < n; k++) cristal(F, -w / 2 + (k + 0.5) * w / n, y0 + bajo, w / n, h - bajo, v, 1, r.si(0.5));
  for (let k = 0; k <= n; k++) { const p = F.pos(-w / 2 + k * w / n, v + 0.02); S.caja('cMadera', 0.09, h, 0.09, p.x, y0 + h / 2, p.z, { ry: a, col }); }
  for (const yy of [bajo, h - 0.45]) { const p = F.pos(0, v + 0.03); P.caja('cMadera', w, 0.07, 0.08, p.x, y0 + yy, p.z, { ry: a, col }); }
  for (let k = 0; k <= 3; k++) { const u = -w / 2 + 0.15 + (w - 0.3) * k / 3; P.barra('cMadera', F.p(u, y0 - 0.55, 0.02), F.p(u, y0 - 0.05, v * 0.85), 0.12, { col: f.viga }); }
}

function entramado(T, F, u0, u1, y0, y1, huecos, r) {
  const { f, S } = T, a = F.giro, g = 0.15, s = 0.02, H = y1 - y0;
  const tabla = (w, h, u, y, rz) => { const m = F.pos(u, s); S.caja('cMadera', w, h, 0.09, m.x, y, m.z, { ry: a, rz: rz || 0, col: f.viga, uv: 1.5 }); };
  tabla(u1 - u0, g * 1.1, (u0 + u1) / 2, y0 + 0.08); tabla(u1 - u0, g * 1.1, (u0 + u1) / 2, y1 - 0.08);
  const V = huecos.filter(q => !q.tienda).slice().sort((p, q) => p.u - q.u), pies = [u0 + 0.08, u1 - 0.08];
  V.forEach(q => { for (const k of [-1, 1]) pies.push(q.u + k * (q.w / 2 + g / 2)); if (!q.puerta && !q.balcon) tabla(q.w + 0.02, g * 0.85, q.u, q.y - g * 0.42); tabla(q.w + 0.02, g * 0.85, q.u, q.y + q.h + g * 0.42); });
  pies.sort((p, q) => p - q);
  const lim = []; pies.forEach(u => { if (!lim.length || u - lim[lim.length - 1] > 0.2) lim.push(u); });
  lim.forEach(u => tabla(g, H, u, (y0 + y1) / 2));
  // los paños que quedan entre postes: aspas, tornapuntas o un travesaño
  for (let i = 0; i < lim.length - 1; i++) {
    const p = lim[i], q = lim[i + 1], l = q - p - g, m = (p + q) / 2; if (l < 0.35 || V.some(v => Math.abs(v.u - m) < v.w / 2)) continue;
    const L = Math.hypot(l, H - 0.3), ang = Math.atan2(H - 0.3, l), yc = (y0 + y1) / 2;
    if (l > 1.9) { tabla(g * 0.9, H, m, yc); continue; }
    if (f.dibujo === 0) { tabla(L, g * 0.8, m, yc, ang); if (l > 0.7) tabla(L, g * 0.8, m, yc, -ang); }
    else if (f.dibujo === 1) tabla(L, g * 0.8, m, yc, m < 0 ? ang : -ang);
    else { tabla(l + 0.1, g * 0.8, m, yc); const L2 = Math.hypot(l, H / 2 - 0.2), a2 = Math.atan2(H / 2 - 0.2, l); tabla(L2, g * 0.75, m, y0 + H * 0.26, m < 0 ? a2 : -a2); }
  }
}

function soportal(T, c) {
  const { f, o, S, P } = T, alto = f.alto, W = f.W, z1 = c.z1, z0 = z1 - FONDO_SOPORTAL, xs = pilares(f), col = f.colorPiedra;
  let solado = -Infinity; for (const x of [-W, 0, W]) for (const z of [z0, z1]) solado = Math.max(solado, T.suelo(x, z));
  S.caja('cPiedra', 2 * W, 0.6, FONDO_SOPORTAL + 0.12, 0, solado + 0.05 - 0.3, (z0 + z1) / 2 + 0.06, { col, uv: 2.2 });
  o.poli('cMadera', [[-W, alto - 0.12, z0], [W, alto - 0.12, z0], [W, alto - 0.12, z1], [-W, alto - 0.12, z1]], { col: f.viga, esc: 1.6 }); // techo de tablas
  const vig = Math.round(2 * W / 0.8); for (let k = 0; k < vig; k++) P.caja('cMadera', 0.12, 0.16, FONDO_SOPORTAL, -W + (k + 0.5) * 2 * W / vig, alto - 0.2, (z0 + z1) / 2, { col: f.viga });
  const zc = z1 - 0.22, F = cara(o, 0, z1, 0), B = cara(o, 0, z1 - 0.44, PI);
  if (f.arcos) {
    xs.forEach(x => { S.caja('cPiedra', 0.46, 1.9, 0.44, x, 0.72, zc, { col: '#efe8da', uv: 1.8 }).caja('cPiedra', 0.56, 0.12, 0.54, x, 1.72, zc, { col: '#fbf6ea' }).caja('cPiedra', 0.58, 0.3 - Math.min(0, solado), 0.56, x, 0.1 + solado / 2, zc, { col: '#efe8da' }); });
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i] + 0.23, b = xs[i + 1] - 0.23, m = (a + b) / 2, R = (b - a) / 2, hr = Math.min(R, alto - 1.78 - 0.25), N = 8, y = 1.78, mat = f.bajo === 'cPiedra' ? 'cPiedra' : f.muro, cm = mat === 'cPiedra' ? col : f.color;
      const q = k => [m - Math.cos(PI * k / N) * R, y + Math.sin(PI * k / N) * hr];
      for (let k = 0; k < N; k++) {
        const [x0, h0] = q(k), [x1, h1] = q(k + 1);
        o.poli(mat, [F.p(x0, h0), F.p(x1, h1), F.p(x1, alto), F.p(x0, alto)], { col: cm, esc: 2.6, uv: [x0, h0] }); o.poli(mat, [B.p(-x1, h1), B.p(-x0, h0), B.p(-x0, alto), B.p(-x1, alto)], { col: cm, esc: 2.6 });
        o.poli('cPiedra', [[x0, h0, z1 - 0.44], [x1, h1, z1 - 0.44], [x1, h1, z1], [x0, h0, z1]], { col: '#e6dece' });
        const an = Math.atan2(h1 - h0, x1 - x0); P.caja('cPiedra', Math.hypot(x1 - x0, h1 - h0) + 0.04, 0.2, 0.08, (x0 + x1) / 2 - Math.sin(an) * 0.1, (h0 + h1) / 2 + Math.cos(an) * 0.1, z1 + 0.02, { rz: an, col: k % 2 ? '#efe8da' : '#dcd2c0', uv: 1.5 });
      }
    }
    xs.forEach(x => { const g = 0.23; for (const [K, s] of [[F, 1], [B, -1]]) o.poli(f.bajo === 'cPiedra' ? 'cPiedra' : f.muro, [K.p(s * x - g, 1.78), K.p(s * x + g, 1.78), K.p(s * x + g, alto), K.p(s * x - g, alto)], { col: f.bajo === 'cPiedra' ? col : f.color, esc: 2.6 }); });
    for (const s of [-1, 1]) { const q = [[s * W, 1.78, z1], [s * W, 1.78, z1 - 0.44], [s * W, alto, z1 - 0.44], [s * W, alto, z1]]; o.poli('cPiedra', s > 0 ? q : q.reverse(), { col }); }
  } else {
    xs.forEach((x, i) => {
      S.caja('cPiedra', 0.42, 0.5 - Math.min(0, solado), 0.42, x, 0.12 + solado / 2, zc, { col: '#efe8da', uv: 1.6 }).caja('cMadera', 0.26, alto - 0.6, 0.26, x, 0.33 + (alto - 0.6) / 2, zc, { col: f.viga });
      for (const s of [-1, 1]) if (xs[i + s] != null) P.barra('cMadera', [x + s * 0.1, alto - 0.95, zc], [x + s * 0.72, alto - 0.3, zc], 0.14, { col: f.viga });
    });
    S.caja('cMadera', 2 * W, 0.3, 0.3, 0, alto - 0.12, zc, { col: f.viga });
  }
}

// ---------------------------------------------------------------- cubiertas
// Un faldón con su grueso: A y B en el alero, C y D arriba (D sobre A). Vista desde fuera, en sentido contrario a las agujas.
function faldon(T, A, B, C, D, o = {}) {
  const { f } = T, mat = o.mat || T.teja, col = f.tonoTeja, g = o.g || f.grueso, baja = p => [p[0], p[1] - g, p[2]], esc = f.paja ? 2.6 : 2.3, O = T.o;
  const pts = C[0] === D[0] && C[2] === D[2] ? [A, B, C] : [A, B, C, D];
  const aleroY = Math.min(A[1], B[1]), alto = Math.max(C[1], D[1]) - aleroY;
  O.poli(mat, pts, { col, esc, uv: [A[0] + A[2], 0], tono: y => 0.88 + 0.14 * (y - aleroY) / (alto || 1) });
  O.poli('cMadera', pts.map(baja).reverse(), { col: f.viga, esc: 1.8 });
  const borde = f.paja ? mat : 'cMadera', cb = f.paja ? col : f.viga;
  for (const [p, q, si] of [[A, B, true], [B, C, !o.sinB], [D, A, !o.sinA]]) if (si && (p !== q)) O.poli(borde, [baja(p), baja(q), q, p], { col: cb, esc: 1.8 });
}
const cumbrera = (T, a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L > 0.2) T.S.barra(T.teja, a, b, T.f.paja ? 0.2 : 0.13, { redonda: true, col: T.f.tonoTeja, uv: 1.2 }); };

function tejado(T, c, princ) {
  const { f, o, S, P, r } = T, y = c.plantas * f.alto, sal = c.saledizo || 0, x0 = c.x0, x1 = c.x1, z0 = c.z0, z1 = c.z1 + sal, g = f.grueso, v = f.vuelo, k = c.pend, lat = s => c.medianera && !c.libre[s] ? 0.02 : 0.3;
  const muro = f.muro, tri = { col: muro === 'cPiedra' ? f.colorPiedra : f.color, esc: muro === 'cMadera' ? 1.7 : muro === 'cPiedra' ? 2.2 : 3.4 };
  if (c.tejado === 'azotea') {
    const h = 0.85, e = 0.2, col = tri.col;
    o.poli('cPiedra', [[x0, y + 0.08, z1], [x1, y + 0.08, z1], [x1, y + 0.08, z0], [x0, y + 0.08, z0]], { col: '#d8b89a', esc: 2 });
    for (const [x, z, w, d] of [[(x0 + x1) / 2, z1 - e / 2, x1 - x0, e], [(x0 + x1) / 2, z0 + e / 2, x1 - x0, e], [x0 + e / 2, (z0 + z1) / 2, e, z1 - z0 - 2 * e], [x1 - e / 2, (z0 + z1) / 2, e, z1 - z0 - 2 * e]]) { S.caja(muro, w, h, d, x, y + h / 2, z, { col, uv: 3.4 }); S.caja('cPiedra', w + 0.08, 0.08, d + 0.08, x, y + h + 0.03, z, { col: '#d99a72' }); }
    if (r.si(0.6)) { // casetón de la escalera, con su puerta
      const w = 2.3, d = 2.2, xc = r.si(0.5) ? x0 + e + w / 2 : x1 - e - w / 2, zc = z0 + e + d / 2; S.caja(muro, w, 2.2, d, xc, y + 1.1, zc, { col, uv: 3.4 }).caja(T.teja, w + 0.35, 0.12, d + 0.5, xc, y + 2.33, zc, { rx: 0.18, col: f.tonoTeja, uv: 2.4 }).caja('cMadera', 0.85, 1.8, 0.06, xc, y + 0.98, zc + d / 2 + 0.01, { col: f.puerta });
    }
    return;
  }
  const ap = (yc, luz) => yc + g + luz * k; // altura de la cara de arriba
  if (c.tejado === 'x') {
    const zm = (z0 + z1) / 2, m = (z1 - z0) / 2, yr = ap(y, m), ye = ap(y, -v), a = x0 - lat('i'), b = x1 + lat('d');
    faldon(T, [a, ye, z1 + v], [b, ye, z1 + v], [b, yr, zm], [a, yr, zm]); faldon(T, [b, ye, z0 - v], [a, ye, z0 - v], [a, yr, zm], [b, yr, zm]);
    cumbrera(T, [a, yr, zm], [b, yr, zm]);
    tri.uv = [-m, y]; o.poli(muro, [[x1, y, z1], [x1, y, z0], [x1, yr - g, zm]], tri); o.poli(muro, [[x0, y, z0], [x0, y, z1], [x0, yr - g, zm]], tri);
    if (!c.medianera || c.libre.d) remate(T, cara(o, x1, zm, PI / 2), m, y, k);
    if (!c.medianera || c.libre.i) remate(T, cara(o, x0, zm, -PI / 2), m, y, k);
    canecillos(T, a, b, z1, y, 0); canecillos(T, a, b, z0, y, PI);
    if (princ && f.buhardilla) for (let i = 0; i < f.buhardilla; i++) buhardilla(T, f.buhardilla > 1 ? (x0 + x1) / 2 + (i ? 1 : -1) * (x1 - x0) * 0.24 : (x0 + x1) / 2 + r.range(-0.6, 0.6), z1, y + g, k);
  } else if (c.tejado === 'z') {
    const xm = (x0 + x1) / 2, m = (x1 - x0) / 2, yr = ap(y, m), vx = c.medianera ? 0.02 : v, ye = ap(y, -vx), a = z1 + 0.34;
    // un ala entra en el tejado del cuerpo principal
    const b = c.ala ? Math.max(c.contra - (yr - y) / Math.max(0.3, T.f.cuerpos[0].pend) - 0.6, T.f.cuerpos[0].z0 + 0.4) : z0 - (c.medianera ? 0.2 : 0.3);
    faldon(T, [x1 + vx, ye, a], [x1 + vx, ye, b], [xm, yr, b], [xm, yr, a]); faldon(T, [x0 - vx, ye, b], [x0 - vx, ye, a], [xm, yr, a], [xm, yr, b]);
    cumbrera(T, [xm, yr, b], [xm, yr, a]);
    tri.uv = [-m, y]; o.poli(muro, [[x0, y, z1], [x1, y, z1], [xm, yr - g, z1]], tri); if (!c.ala) { o.poli(muro, [[x1, y, z0], [x0, y, z0], [xm, yr - g, z0]], tri); remate(T, cara(o, xm, z0, PI), m, y, k); }
    remate(T, cara(o, xm, z1, 0), m, y, k, true);
  } else { // a cuatro aguas
    const w = x1 - x0, d = z1 - z0, corto = Math.min(w, d) / 2, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, yr = ap(y, corto), ye = ap(y, -v), R = w > d ? [[x0 + corto, yr, zm], [x1 - corto, yr, zm]] : [[xm, yr, zm], [xm, yr, zm]];
    const E1 = [x0 - v, ye, z1 + v], E2 = [x1 + v, ye, z1 + v], E3 = [x1 + v, ye, z0 - v], E4 = [x0 - v, ye, z0 - v], q = { sinA: true, sinB: true };
    if (w > d) { faldon(T, E1, E2, R[1], R[0], q); faldon(T, E2, E3, R[1], R[1], q); faldon(T, E3, E4, R[0], R[1], q); faldon(T, E4, E1, R[0], R[0], q); cumbrera(T, R[0], R[1]); cumbrera(T, E1, R[0]); cumbrera(T, E2, R[1]); cumbrera(T, E3, R[1]); cumbrera(T, E4, R[0]); }
    else { const A = [xm, yr, z0 + corto], B = [xm, yr, z1 - corto]; faldon(T, E1, E2, B, B, q); faldon(T, E2, E3, A, B, q); faldon(T, E3, E4, A, A, q); faldon(T, E4, E1, B, A, q); cumbrera(T, A, B); cumbrera(T, E1, B); cumbrera(T, E2, B); cumbrera(T, E3, A); cumbrera(T, E4, A); }
    canecillos(T, x0, x1, z1, y, 0);
  }
}

function canecillos(T, a, b, z, y, giro) { // las cabezas de las vigas bajo el alero
  const { f, P } = T; if (f.paja) return;
  const n = Math.round((b - a) / 0.75), v = f.vuelo, k = f.cuerpos[0].pend, s = giro ? -1 : 1;
  for (let i = 0; i < n; i++) P.caja('cMadera', 0.1, 0.13, v * 1.05, a + (i + 0.5) * (b - a) / n, y - v * k * 0.5 - 0.06, z + s * v * 0.48, { rx: s * Math.atan(k), col: f.viga });
}

function remate(T, F, m, y, k, frente) { // el triángulo del hastial: ventanuco, vigas y tablas del borde
  const { f, S, P, r } = T, a = F.giro, H = m * k, pon = (q, mat, w, h, d, u, yy, s, e) => { const p = F.pos(u, s); q.caja(mat, w, h, d, p.x, yy, p.z, Object.assign({ ry: a, uv: 1.5 }, e)); };
  if (f.entramado) {
    pon(S, 'cMadera', 2 * m, 0.16, 0.09, 0, y + 0.08, 0.02, { col: f.viga });
    if (H > 1.5) { const yy = y + H * 0.5; pon(S, 'cMadera', m * 0.95, 0.14, 0.09, 0, yy, 0.02, { col: f.viga }); for (const s of [-1, 1]) pon(S, 'cMadera', 0.13, H * 0.48, 0.09, s * m * 0.42, y + H * 0.25, 0.02, { col: f.viga }); }
  }
  if (H > 2) { const w = 0.62, h = 0.8, yy = y + H * 0.17; cristal(F, 0, yy, w, h, 0.03, 2, r.si(0.5)); for (const s of [-1, 1]) pon(P, 'cMadera', 0.1, h + 0.2, 0.12, s * (w / 2 + 0.05), yy + h / 2, 0.03, { col: f.viga }); for (const q of [-0.05, h + 0.05]) pon(P, 'cMadera', w + 0.3, 0.1, 0.14, 0, yy + q, 0.03, { col: f.viga }); }
  else if (H > 1.1 && f.marco === 'cal') { const p = F.pos(0, 0); P.tubo('color', 0.2, 0.04, p.x, y + H * 0.4, p.z, { rx: PI / 2, ry: a, col: '#4a4038', n: 12 }); }
}

function buhardilla(T, x, z1, y, k) {
  const { f, o, S, P, r } = T, w = 1.25, h = 1.15, zf = z1 - 0.75, yb = y + 0.75 * k - 0.1, yt = yb + h + 0.1, F = cara(o, x, zf, 0), fondo = (yt + 0.6 * w - y) / k, mat = f.muro === 'cPiedra' ? 'cMuro' : f.muro, col = f.muro === 'cPiedra' ? '#efe6d4' : f.color;
  const g = { u: 0, y: yb + 0.22, w: 0.72, h: 0.85, prof: 0.1 };
  pano(F, mat, -w / 2, w / 2, yb, yt, [g], { col, esc: 3.4 });
  cristal(F, 0, g.y, g.w, g.h, -0.09, 1, r.si(0.6));
  const zb = z1 - fondo - 0.3; // hasta donde se mete en el tejado
  for (const s of [-1, 1]) { const q = [[x + s * w / 2, yb, zf], [x + s * w / 2, yb, zb], [x + s * w / 2, yt, zb], [x + s * w / 2, yt, zf]]; o.poli(mat, s > 0 ? q : q.reverse(), { col, esc: 3.4 }); }
  const p = 0.85, m = w / 2, v = 0.2, yr = yt + m * p + 0.1, ye = yt - v * p + 0.1, a = zf + 0.22;
  faldon(T, [x + m + v, ye, a], [x + m + v, ye, zb], [x, yr, zb], [x, yr, a], { g: 0.1 }); faldon(T, [x - m - v, ye, zb], [x - m - v, ye, a], [x, yr, a], [x, yr, zb], { g: 0.1 });
  o.poli(mat, [[x - m, yt, zf], [x + m, yt, zf], [x, yr - 0.1, zf]], { col, esc: 3.4 });
  for (const s of [-1, 1]) P.caja('cMadera', 0.1, h, 0.1, x + s * (w / 2 - 0.04), yb + h / 2 + 0.05, zf + 0.03, { col: f.viga });
  for (const q of [g.y - 0.05, g.y + g.h + 0.05]) P.caja('cMadera', w, 0.1, 0.12, x, q, zf + 0.03, { col: f.viga });
}

function cobertizo(T, k) { // anejo a un agua: despensa, cuadra o leñera abierta
  const { f, o, S, P } = T, h = k.alto, a = k.lado > 0, xo = a ? k.x1 : k.x0, xi = a ? k.x0 : k.x1, w = Math.abs(xo - xi), sube = 0.42 * w, zm = (k.z0 + k.z1) / 2, d = k.z1 - k.z0, mat = f.bajo, col = mat === 'cPiedra' ? f.colorPiedra : f.color, e = mat === 'cPiedra' ? 2.2 : 3.4;
  const y0 = Math.min(T.base, -0.1), v = 0.28, ye = h + 0.13 - v * 0.42, yi = h + 0.13 + sube;
  if (a) faldon(T, [xo + v, ye, k.z1 + v], [xo + v, ye, k.z0 - v], [xi, yi, k.z0 - v], [xi, yi, k.z1 + v], { g: 0.13 }); else faldon(T, [xo - v, ye, k.z0 - v], [xo - v, ye, k.z1 + v], [xi, yi, k.z1 + v], [xi, yi, k.z0 - v], { g: 0.13 });
  if (k.abierto) {
    for (const z of [k.z0 + 0.15, k.z1 - 0.15]) { const x = xo - k.lado * 0.12, b = T.suelo(x, z) - 0.2; S.caja('cMadera', 0.18, h - b, 0.18, x, (h + b) / 2, z, { col: f.viga }); P.barra('cMadera', [x, h - 0.7, z], [x, h - 0.05, z + (z > zm ? -0.6 : 0.6)], 0.1, { col: f.viga }); }
    S.caja('cMadera', 0.18, 0.2, d, xo - k.lado * 0.12, h - 0.02, zm, { col: f.viga });
    // leña apilada contra la casa
    const yl = Math.max(T.suelo(xi + k.lado * 0.5, zm), -1.5), n = Math.floor((d - 0.6) / 0.26); for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) if ((i * 7 + j * 3) % 11 < 11 - j) P.pieza('tubo:6:100', 'cMadera', 0.125, 0.75, 0.125, xi + k.lado * 0.45, yl + 0.13 + j * 0.23, k.z0 + 0.4 + i * 0.26 + (j % 2) * 0.12, { rz: PI / 2, col: i % 3 ? '#b98e60' : '#8d6a45' });
    return;
  }
  const lado = cara(o, xo, zm, a ? PI / 2 : -PI / 2), fr = cara(o, (xo + xi) / 2, k.z1, 0), tr = cara(o, (xo + xi) / 2, k.z0, PI);
  pano(lado, mat, -d / 2, d / 2, y0, h, [{ u: 0, y: 1.05, w: 0.6, h: 0.6 }], { col, esc: e, tono: tonoMuro(h) }); cristal(lado, 0, 1.05, 0.6, 0.6, -0.18, 2, false);
  const pu = { u: 0, y: 0, w: 0.95, h: 1.85, prof: 0.16 };
  pano(fr, mat, -w / 2, w / 2, 0, h, [pu], { col, esc: e, tono: tonoMuro(h) }); o.poli(mat, [fr.p(-w / 2, y0), fr.p(w / 2, y0), fr.p(w / 2, 0), fr.p(-w / 2, 0)], { col, esc: e });
  o.poli('cMadera', [fr.p(-0.48, 0, -0.15), fr.p(0.48, 0, -0.15), fr.p(0.48, 1.85, -0.15), fr.p(-0.48, 1.85, -0.15)], { fuv: i => [(i > 1 ? 1.85 : 0) / 1.2, (i === 1 || i === 2 ? 0.95 : 0) / 1.2], col: f.puerta });
  pano(tr, mat, -w / 2, w / 2, y0, h, [], { col, esc: e, tono: tonoMuro(h) });
  for (const [F, s] of [[fr, a ? -1 : 1], [tr, a ? 1 : -1]]) { const q = [F.p(-w / 2, h), F.p(w / 2, h), F.p(s * w / 2, h + sube)]; o.poli(mat, q, { col, esc: e }); }
}

function porche(T, [x0, x1, z0, z1]) { // en el rincón de la L: tejadillo sobre pies derechos
  const { f, S, P } = T, h = 2.15, d = z1 - z0; if (d < 1) return;
  const ya = h + 0.12, yi = Math.min(f.alto - 0.15, h + 0.12 + d * 0.3);
  faldon(T, [x0, ya, z1 + 0.15], [x1, ya, z1 + 0.15], [x1, yi, z0], [x0, yi, z0], { g: 0.1 });
  for (const x of [x0 + 0.15, x1 - 0.15]) { const b = T.suelo(x, z1) - 0.2; S.caja('cMadera', 0.16, h - b, 0.16, x, (h + b) / 2, z1 - 0.05, { col: f.viga }); }
  S.caja('cMadera', x1 - x0, 0.16, 0.16, (x0 + x1) / 2, h - 0.02, z1 - 0.05, { col: f.viga });
}

/**
 * Materiales de las casas. foto(ruta) → textura; relieve(mat, tex, opciones) le pone la normal; tejas: rutas de las tres
 * cubiertas del estilo. Todos llevan el color en los vértices: comparten programa.
 */
export function materialesCasas(THREE, { foto, relieve, piedra, madera, tejas }) {
  const M = (ruta, rug, fuerza, escala) => { const map = typeof ruta === 'string' ? foto(ruta) : ruta, m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: rug, metalness: 0.02 }); if (map && relieve) relieve(m, map, { fuerza, escala, rugMin: rug - 0.2, rugMax: Math.min(1, rug + 0.1), env: 0.9 }); return m; };
  const out = { cMuro: M(revoco(THREE), 0.93, 1.0, 0.45), cPiedra: M(piedra, 0.86, 2.6, 1), cMadera: M(madera, 0.82, 2.6, 0.9) };
  out.cMadera.color.setScalar(1.55); // la foto es de madera gris oscura: así el tono de cada pieza sale como se pide
  tejas.forEach((r, i) => { out['cTeja' + i] = M(r, r.includes('t07') ? 0.95 : 0.8, 3.4, 1.25); });
  out.cCristal = cristales(THREE); out.cHoja = materialHojas(THREE);
  return out;
}

// Revoco de cal: casi liso, con manchas suaves y las pasadas de la llana
function revoco(THREE) {
  if (typeof document === 'undefined') return null;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), d = x.createImageData(N, N), r = azar(4711), capas = [4, 9, 21, 52].map(n => ({ n, v: Array.from({ length: n * n }, () => r.next()) }));
  const s = t => t * t * (3 - 2 * t), ruido = (q, u, v) => { const X = u * q.n, Y = v * q.n, i = Math.floor(X), j = Math.floor(Y), a = s(X - i), b = s(Y - j), g = (m, k) => q.v[(k % q.n) * q.n + m % q.n]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N, k = ruido(capas[0], u, v) * 0.3 + ruido(capas[1], u, v) * 0.3 + ruido(capas[2], u, v) * 0.24 + ruido(capas[3], u, v) * 0.16, m = 206 + 46 * k + (r.next() - 0.5) * 9, p = (j * N + i) * 4;
    d.data[p] = m + 1; d.data[p + 1] = m; d.data[p + 2] = m - 4; d.data[p + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function cristales(THREE) {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color: '#33424c' });
  const lienzo = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; return c; }, A = lienzo(), B = lienzo(), a = A.getContext('2d'), b = B.getContext('2d');
  b.fillStyle = '#000'; b.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 4; k++) for (let f = 0; f < 2; f++) {
    const x = k * 128, y = f * 128, g = a.createLinearGradient(x, y, x + 128, y + 128); // f = 0 arriba del lienzo (v alta): encendidas
    g.addColorStop(0, '#5d7480'); g.addColorStop(0.45, '#2c3a43'); g.addColorStop(1, '#1b252c'); a.fillStyle = g; a.fillRect(x, y, 128, 128);
    if (!f) { const h = b.createRadialGradient(x + 64, y + 80, 6, x + 64, y + 70, 95); h.addColorStop(0, '#ffd08a'); h.addColorStop(0.6, '#f0933c'); h.addColorStop(1, '#a8541c'); b.fillStyle = h; b.fillRect(x, y, 128, 128); }
    if (k > 1) for (const s of [0, 1]) { // visillos
      const w = 34; a.fillStyle = 'rgba(226,218,200,.8)'; a.fillRect(x + (s ? 128 - w : 0), y, w, 128); a.fillStyle = 'rgba(120,110,95,.35)'; for (let q = 4; q < w; q += 8) a.fillRect(x + (s ? 128 - w : 0) + q, y, 3, 128);
      if (!f) { b.fillStyle = 'rgba(90,45,20,.45)'; b.fillRect(x + (s ? 128 - w : 0), y, w, 128); }
    }
    const barra = (X, Y, W, H, claro) => { a.fillStyle = claro; a.fillRect(x + X, y + Y, W, H); b.fillStyle = '#000'; b.fillRect(x + X, y + Y, W, H); };
    if (k % 2 === 0) { // emplomado en rombos
      for (const c of [a, b]) { c.save(); c.beginPath(); c.rect(x, y, 128, 128); c.clip(); c.strokeStyle = c === a ? '#6a675f' : '#000'; c.lineWidth = 2.5; for (let q = -128; q < 260; q += 21) { c.beginPath(); c.moveTo(x + q, y); c.lineTo(x + q + 128, y + 128); c.moveTo(x + q, y); c.lineTo(x + q - 128, y + 128); c.stroke(); } c.restore(); }
      barra(60, 0, 8, 128, '#6b4e33');
    } else { barra(59, 0, 10, 128, '#e9e2d4'); barra(0, 40, 128, 7, '#e9e2d4'); barra(0, 84, 128, 7, '#e9e2d4'); }
    const c = k % 2 ? '#e9e2d4' : '#6b4e33'; barra(0, 0, 128, 7, c); barra(0, 121, 128, 7, c); barra(0, 0, 6, 128, c); barra(122, 0, 6, 128, c);
  }
  const tx = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return new THREE.MeshStandardMaterial({ map: tx(A), emissiveMap: tx(B), emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.18, metalness: 0.25 });
}
