/**
 * Plano de un pueblo con trazado «villa»: solo datos, sin Three.js ni DOM.
 *
 * planificarPueblo(opciones) decide dónde va todo (calles, casas, edificios, huertos, corrales, cementerio, parque…) y
 * js/village-core.js y js/pueblo-piezas.js lo construyen. La misma semilla da siempre el mismo pueblo.
 *
 * Coordenadas locales del pueblo en metros: x al este, z al sur, la plaza en (0, 0). `rot` como en el resto del
 * pueblo: la fachada mira hacia (sin rot, cos rot). Los ángulos de las calles y las salidas son atan2(z, x).
 *
 * El suelo ocupado se lleva en una rejilla de medio metro (Rejilla): sirve para que nada se solape y, después, para que
 * la hierba del mapa no crezca sobre calles, casas ni huertos (`plano.rejilla.en(x, z)`, códigos en SUELO).
 */

import { trazarPlaza, sitioCastillo, enCastillo, ceñirMuralla, enFoso, fueraDe, verticesDe, muroDe, medidasPueblo, PLAZAS, CASTILLOS } from './pueblo-defensas.js';
import { planificarFortaleza } from './pueblo-fortaleza.js';
import { ARROYOS, trazarArroyo, pasosArroyo, enCauce, enPaso, sinCauce } from './pueblo-arroyo.js';

export const FORMAS = ['aldea', 'calle_mayor', 'radial', 'anillos', 'ladera'];
export const SUELO = { LIBRE: 0, CALLE: 1, EDIFICIO: 2, PLAZA: 3, CESPED: 4, LABOR: 5, MARGEN: 6 };
export const RADIO_PLAZA = 15.65;
/** Iglesias (cfg.iglesia; las levanta js/pueblo-iglesias.js): media huella de cada una. `clasica` es la de js/village-core.js */
export const IGLESIAS = ['clasica', 'auto', 'romanica', 'gotica', 'cupula', 'espadana', 'madera'];
const TALLA_IGLESIA = { romanica: { hx: 6.8, hz: 10 }, gotica: { hx: 7, hz: 10.6 }, cupula: { hx: 7.4, hz: 10 }, espadana: { hx: 5.4, hz: 8.2 }, madera: { hx: 5.6, hz: 7.8 } };
const IGLESIA_DE = { andaluz: ['espadana', 'cupula'], european: ['gotica', 'romanica'], l2_fantasy: ['gotica', 'cupula'], frontier: ['madera'], elven: ['cupula', 'gotica'], dwarven: ['romanica'], fortified: ['romanica', 'gotica'], trade: ['cupula', 'romanica'] };
/** La iglesia que toca a un pueblo: null si es la clásica. `auto`: la de su estilo; en una aldea, la más modesta. */
export function iglesiaDe(tipo, estilo, seed, size) {
  if (tipo !== 'auto') return IGLESIAS.indexOf(tipo) > 1 ? tipo : null;
  const l = IGLESIA_DE[estilo] || IGLESIA_DE.european; return size <= 2 && estilo !== 'frontier' ? (estilo === 'andaluz' ? 'espadana' : 'romanica') : l[(seed >>> 0) % l.length];
}
export const PASEOS = ['ninguno', 'alameda', 'setos', 'flores'];
const MARGEN_PASEO = 2.5; // metros plantados a cada lado de la calle principal

/** Media huella (x, z) de cada edificio y nombre para el editor. La fachada está en +z. */
export const EDIFICIOS = {
  temple: { hx: 5.6, hz: 7.2, nombre: 'Iglesia' },
  guild: { hx: 5.6, hz: 5.5, nombre: 'Ayuntamiento' },
  tavern: { hx: 5.1, hz: 5.9, nombre: 'Taberna' },
  blacksmith: { hx: 5.1, hz: 4.9, nombre: 'Herrería' },
  lonja: { hx: 6.4, hz: 4.2, nombre: 'Lonja del mercado' },
  lavadero: { hx: 4.6, hz: 3.4, nombre: 'Lavadero' },
  granero: { hx: 4.6, hz: 6.4, nombre: 'Granero' },
  establo: { hx: 6.2, hz: 3.6, nombre: 'Establo' },
  molino: { hx: 4.4, hz: 4.4, nombre: 'Molino de viento' }
};
/** Oficios que se reparten entre las casas del centro (llevan un letrero en la fachada). */
export const OFICIOS = ['panaderia', 'sastreria', 'botica', 'carpinteria', 'alfareria', 'barberia', 'zapateria', 'libreria'];

/** Atrio de la iglesia en la plaza de escalones: cuánto se levanta, su fondo delante de la puerta y lo que asoma a los lados */
export const ATRIO = { alto: 1.44, fondo: 4.6, lado: 1.3, peldanos: 6, huella: 0.42 };

const TAU = Math.PI * 2;
const mod = (a, n) => ((a % n) + n) % n;
const difAng = (a, b) => mod(a - b + Math.PI, TAU) - Math.PI;
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

function azar(semilla) {
  let s = semilla >>> 0;
  const next = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next, range: (a, b) => a + (b - a) * next(), int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: l => l[Math.floor(next() * l.length)], si: p => next() < p,
    mezcla(l) { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  };
}
export function textoSemilla(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }

// ---------------------------------------------------------------- rejilla de suelo ocupado
export class Rejilla {
  constructor(mitad, celda = 0.5) {
    this.mitad = mitad; this.celda = celda; this.n = Math.ceil(mitad * 2 / celda);
    this.v = new Uint8Array(this.n * this.n);
  }
  en(x, z) {
    const i = Math.floor((x + this.mitad) / this.celda), j = Math.floor((z + this.mitad) / this.celda);
    return i < 0 || j < 0 || i >= this.n || j >= this.n ? 0 : this.v[j * this.n + i];
  }
  _caja(x, z, hx, hz, rot, fn) {
    const c = Math.cos(rot), s = Math.sin(rot), ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
    const h = this.celda, i0 = Math.max(0, Math.floor((x - ex + this.mitad) / h)), i1 = Math.min(this.n - 1, Math.floor((x + ex + this.mitad) / h));
    const j0 = Math.max(0, Math.floor((z - ez + this.mitad) / h)), j1 = Math.min(this.n - 1, Math.floor((z + ez + this.mitad) / h));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i + 0.5) * h - this.mitad - x, dz = (j + 0.5) * h - this.mitad - z;
      // ejes locales de una pieza girada `rot` alrededor de Y: x → (cos, −sin), z → (sin, cos)
      if (Math.abs(dx * c - dz * s) <= hx && Math.abs(dx * s + dz * c) <= hz && fn(j * this.n + i) === false) return false;
    }
    return true;
  }
  libre(x, z, hx, hz, rot) { return this._caja(x, z, hx, hz, rot, k => this.v[k] === 0); }
  pintar(x, z, hx, hz, rot, valor, encima) { this._caja(x, z, hx, hz, rot, k => { if (encima || !this.v[k]) this.v[k] = valor; }); }
  disco(x, z, r, valor, encima) {
    const h = this.celda, q = v => lim(Math.floor((v + this.mitad) / h), 0, this.n - 1);
    for (let j = q(z - r); j <= q(z + r); j++) for (let i = q(x - r); i <= q(x + r); i++) {
      const dx = (i + 0.5) * h - this.mitad - x, dz = (j + 0.5) * h - this.mitad - z, k = j * this.n + i;
      if (dx * dx + dz * dz <= r * r && (encima || !this.v[k])) this.v[k] = valor;
    }
  }
  /** Pinta las celdas de un cuadrado de medio lado r que cumplen fn(x, z) */
  donde(r, fn, valor, encima) {
    const h = this.celda, q = v => lim(Math.floor((v + this.mitad) / h), 0, this.n - 1);
    for (let j = q(-r); j <= q(r); j++) for (let i = q(-r); i <= q(r); i++) { const k = j * this.n + i; if ((encima || !this.v[k]) && fn((i + 0.5) * h - this.mitad, (j + 0.5) * h - this.mitad)) this.v[k] = valor; }
  }
  discoLibre(x, z, r) {
    const h = this.celda, q = v => lim(Math.floor((v + this.mitad) / h), 0, this.n - 1);
    for (let j = q(z - r); j <= q(z + r); j++) for (let i = q(x - r); i <= q(x + r); i++) {
      const dx = (i + 0.5) * h - this.mitad - x, dz = (j + 0.5) * h - this.mitad - z;
      if (dx * dx + dz * dz <= r * r && this.v[j * this.n + i]) return false;
    }
    return true;
  }
}

// ---------------------------------------------------------------- polilíneas
function repartir(pts, paso) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / paso));
    for (let k = 0; k < n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n });
  }
  out.push(pts[pts.length - 1]);
  return out;
}
/** Suaviza una polilínea con Catmull-Rom y la deja con puntos cada `paso` metros. */
function suave(pts, paso = 2.5) {
  if (pts.length < 3) return repartir(pts, paso);
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(p2.x - p1.x, p2.z - p1.z) / paso));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = e => 0.5 * (2 * p1[e] + (p2[e] - p0[e]) * t + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * t2 + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * t3);
      out.push({ x: f('x'), z: f('z') });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function largos(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); return L; }
function enLargo(pts, L, s) {
  s = lim(s, 0, L[L.length - 1]);
  let i = 1; while (i < L.length - 1 && L[i] < s) i++;
  const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1), a = pts[i - 1], b = pts[i];
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
export function distPolilinea(pts, x, z) {
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], vx = b.x - a.x, vz = b.z - a.z;
    const t = lim(((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1);
    d = Math.min(d, Math.hypot(x - a.x - vx * t, z - a.z - vz * t));
  }
  return d;
}

// ---------------------------------------------------------------- el plano
/**
 * o: { size 2–5, seed, forma ('auto', una de FORMAS o 'fortaleza': un recinto militar sin pueblo, js/pueblo-fortaleza.js), roadWidth, curve, houseDensity 0–100, maxFloors, specialCount,
 *      mitad (medio lado del terreno del pueblo), altura(x, z), vetado(x, z, margen) → true si ahí no se puede,
 *      exits: [ángulos en grados], hasWalls, hasGardens, hasProps, calido (viñas y olivos),
 *      puente: true si una arteria tiene que salir recta hacia el este (el puente del río),
 *      plaza, castillo (js/pueblo-defensas.js), ceñida: true (la muralla se ajusta a las casas) y foso: true,
 *      arroyo: 'arroyo' o 'canal' (js/pueblo-arroyo.js; no con foso), trazaArroyo: el que ya se cavó, celda: metros entre puntos del terreno }
 */
export function planificarPueblo(o) {
  const size = lim(Math.round(o.size || 3), 2, 5), R = 42 + size * 14, mitad = o.mitad || Math.max(120, R + 65);
  const seed = (o.seed >>> 0) || 1, rng = azar(seed ^ 0x51ed270b);
  const altura = o.trazaArroyo && o.altura ? sinCauce(o.trazaArroyo, o.altura) : o.altura || (() => 0); // con el cauce ya cavado, el plano sale igual que antes de cavarlo
  const conCastillo = CASTILLOS.indexOf(o.castillo) > 0 ? o.castillo : null, tipoPlaza = PLAZAS.indexOf(o.plaza) > 0 ? o.plaza : null;
  let castillo = null, plaza = null, muralla = null;
  const vetado = (x, z, m, que) => (o.vetado ? o.vetado(x, z, m, que) : false) || (castillo !== null && enCastillo(castillo, x, z, m + 0.8));
  const rw = lim(Number(o.roadWidth) || 7, 4, 10), densidad = o.houseDensity === 0 ? 0 : 0.4 + 0.6 * lim(o.houseDensity == null ? 80 : o.houseDensity, 0, 100) / 100;
  const curva = lim(o.curve == null ? 4 : o.curve, 0, 10) / 5;
  const A = { arteria: rw * 0.78, ronda: rw * 0.56, calle: rw * 0.48, callejon: 2.6 };
  const rej = new Rejilla(mitad);

  // Pendiente general, para las calles en ladera
  const gx = (altura(R * 0.7, 0) - altura(-R * 0.7, 0)) / (1.4 * R), gz = (altura(0, R * 0.7) - altura(0, -R * 0.7)) / (1.4 * R);
  const pendiente = Math.hypot(gx, gz);
  let forma = FORMAS.includes(o.forma) ? o.forma : null;
  if (!forma) {
    forma = size <= 2 ? rng.pick(['aldea', 'aldea', 'calle_mayor']) : size === 3 ? rng.pick(['radial', 'calle_mayor', 'anillos', 'aldea']) : rng.pick(['anillos', 'radial', 'anillos', 'calle_mayor']);
    if (pendiente > 0.075) forma = 'ladera';
  }

  // --- 1. Calles ---
  const calles = [];
  const poner = (id, clase, pts, extra) => {
    if (pts.length < 2) return null;
    const c = Object.assign({ id, clase, width: A[clase], pts }, extra || {});
    calles.push(c); return c;
  };
  const salidas = (o.exits || []).map((e, i) => ({ i, a: mod((Number(e.angle != null ? e.angle : e) || 0) * Math.PI / 180, TAU) }));
  if (o.forma === 'fortaleza') { // un recinto militar, sin pueblo
    const f = medidasPueblo({ trazado: 'villa', forma: o.forma, size });
    return planificarFortaleza(o, { rej: new Rejilla(f.mitad), rng: azar(seed ^ 0x2f0d31), R: f.R, mitad: f.mitad, seed, rw, altura, vetado, salidas, edificios: EDIFICIOS });
  }
  const ejes = salidas.map(s => ({ a: s.a, salida: s.i }));
  if (o.puente && !ejes.some(e => Math.abs(difAng(e.a, 0)) < 0.3)) ejes.push({ a: 0, recta: true });
  const cerca = (a, m) => ejes.some(e => Math.abs(difAng(a, e.a)) < m);
  const anadir = (a, m) => { a = mod(a, TAU); if (!cerca(a, m)) ejes.push({ a }); };
  let eje = salidas.length ? salidas[0].a : rng.range(0, TAU);
  if (forma === 'ladera') { // la calle principal sigue la curva de nivel
    const nivel = Math.atan2(gx, -gz);
    eje = pendiente > 0.015 ? nivel : eje;
  }
  if (conCastillo) { // se reserva antes de trazar nada; su cuesta es una arteria más, que acaba en su puerta
    castillo = sitioCastillo(conCastillo, { fijo: o.anguloCastillo, R, salidas: ejes.map(e => e.a), eje, alargado: forma === 'calle_mayor' || forma === 'ladera', altura });
    ejes.push({ a: castillo.a, castillo: true });
  }
  if (forma === 'calle_mayor' || forma === 'ladera') { anadir(eje, 0.5); anadir(eje + Math.PI + rng.range(-0.18, 0.18), 0.5); if (size >= 4) anadir(eje + Math.PI / 2, 0.6); }
  else {
    const quiere = forma === 'aldea' ? (size <= 2 ? 3 : 4) : forma === 'radial' ? 3 + size : 4;
    if (!ejes.length) anadir(eje, 0.1);
    // se parte cada vez el hueco más ancho
    while (ejes.length < quiere) {
      const l = ejes.map(e => e.a).sort((x, y) => x - y);
      let mejor = 0, en = 0;
      l.forEach((a, i) => { const g = i + 1 < l.length ? l[i + 1] - a : l[0] + TAU - a; if (g > mejor) { mejor = g; en = a; } });
      const resto = quiere - ejes.length;
      ejes.push({ a: mod(en + mejor * (resto >= 2 && mejor > 4 ? 1 / Math.min(3, resto + 1) : 0.5) + rng.range(-0.12, 0.12) * Math.min(1, mejor), TAU) });
    }
  }
  ejes.sort((p, q) => p.a - q.a);
  // La iglesia, frente al hueco más ancho entre calles. Una plaza que no es redonda se orienta hacia ella
  if (tipoPlaza === 'escalones') for (let v = 0; v < 3 && ejes.length > 2; v++) { // la escalinata pide sitio: sobra alguna calle que no lleve a ninguna parte
    const huecos = ejes.map((e, i) => mod(ejes[(i + 1) % ejes.length].a - e.a, TAU)); if (Math.max(...huecos) >= 1.35) break;
    let mejor = -1, g = 0; ejes.forEach((e, i) => { const q = huecos[i] + huecos[(i + huecos.length - 1) % huecos.length]; if (e.salida == null && !e.castillo && !(o.puente && Math.abs(difAng(e.a, 0)) < 0.2) && q > g) { g = q; mejor = i; } });
    if (mejor < 0) break; ejes.splice(mejor, 1);
  }
  const templo = iglesiaDe(o.iglesia, o.estilo, seed, size);
  let aIglesia = 0, ancho = 0;
  ejes.forEach((e, i) => { const g = ejes.length === 1 ? TAU : mod(ejes[(i + 1) % ejes.length].a - e.a, TAU); if (g > ancho) { ancho = g; aIglesia = e.a + g / 2; } });
  if (forma === 'ladera' && pendiente > 0.02 && !castillo) aIglesia = Math.atan2(gz, gx); // en lo alto
  if (tipoPlaza) plaza = trazarPlaza(tipoPlaza, size, aIglesia);
  const bordePlaza = a => (plaza ? plaza.radio(a) : RADIO_PLAZA) - 0.25;
  const arterias = ejes.map((e, k) => {
    // la calle sale de la plaza, serpentea y llega a la puerta en su ángulo exacto
    const amp = rng.range(3.5, 7.5) * curva * (rng.si(0.5) ? 1 : -1) * (e.recta ? 0 : 1), fase = rng.range(0.55, 0.95);
    const n = 6, pts = [], RP = bordePlaza(e.a), RF = e.castillo ? Math.hypot(castillo.puerta.x, castillo.puerta.z) + 0.6 : R;
    for (let i = 0; i <= n; i++) {
      const t = i / n, r = RP + (RF - RP) * t, lat = amp * Math.sin(Math.PI * t) * Math.cos(fase * Math.PI * (t * 2 - 0.4));
      pts.push({ x: Math.cos(e.a) * r - Math.sin(e.a) * lat, z: Math.sin(e.a) * r + Math.cos(e.a) * lat });
    }
    return poner('art-' + k, 'arteria', suave(pts), Object.assign({ angulo: e.a, salida: e.salida == null ? -1 : e.salida }, e.castillo ? { castillo: true } : null));
  });
  const enArteria = (k, r) => { // punto de la arteria k a distancia r del centro
    const p = arterias[k].pts; let i = 1; while (i < p.length - 1 && Math.hypot(p[i].x, p[i].z) < r) i++;
    const a = p[i - 1], b = p[i], ra = Math.hypot(a.x, a.z), t = lim((r - ra) / ((Math.hypot(b.x, b.z) - ra) || 1), 0, 1);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  };
  const nudos = []; // cruces: sitio para plazuelas
  const f1 = rng.range(0, TAU), f2 = rng.range(0, TAU);
  const onda = (r, a) => r * (1 + 0.055 * curva * Math.sin(2 * a + f1) + 0.04 * curva * Math.sin(3 * a + f2));
  const ronda = (r0, idBase, falta) => {
    const m = arterias.length;
    for (let k = 0; k < m; k++) {
      if (falta && falta(k)) continue;
      const q = (k + 1) % m, a0 = arterias[k].angulo, a1 = m === 1 ? a0 + TAU : a0 + mod(arterias[q].angulo - a0, TAU);
      const p0 = enArteria(k, onda(r0, a0)), p1 = enArteria(q, onda(r0, a1));
      const n = Math.max(3, Math.round((a1 - a0) * r0 / 11)), pts = [p0];
      for (let i = 1; i < n; i++) { const a = a0 + (a1 - a0) * i / n, r = onda(r0, a); pts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r }); }
      pts.push(p1);
      poner(idBase + '-' + k, 'ronda', suave(pts), { r0, a0, a1 });
      nudos.push(p0);
    }
  };
  const cortarFuera = pts => pts.filter(p => Math.hypot(p.x, p.z) < R - 9);
  const r1 = 45, r2 = size >= 5 ? 79 : 76;
  if (forma === 'anillos' || forma === 'radial') {
    ronda(r1, 'ronda');
    if (size >= 4) {
      const libreK = rng.int(0, arterias.length - 1);
      ronda(r2, 'ronda2', forma === 'radial' ? k => k === libreK : null);
      // callejones entre las dos rondas en los sectores anchos
      calles.filter(c => c.id.startsWith('ronda2-')).forEach(c2 => {
        const c1 = calles.find(c => c.id === c2.id.replace('ronda2', 'ronda')); if (!c1) return;
        const arco = (c1.a1 - c1.a0) * r2, n = Math.floor(arco / 62);
        for (let i = 1; i <= n; i++) {
          const a = c1.a0 + (c1.a1 - c1.a0) * (i / (n + 1)) + rng.range(-0.05, 0.05);
          const cercano = c => c.pts.reduce((m, p) => Math.abs(difAng(Math.atan2(p.z, p.x), a)) < Math.abs(difAng(Math.atan2(m.z, m.x), a)) ? p : m);
          poner('trav-' + c2.id.slice(7) + '-' + i, 'calle', repartir([cercano(c1), cercano(c2)], 2.5));
        }
      });
    } else {
      // de la ronda salen calles sin salida hacia las afueras
      calles.filter(c => c.id.startsWith('ronda-')).forEach(c => {
        const arco = (c.a1 - c.a0) * r1; if (arco < 58) return;
        const p = c.pts[Math.round(c.pts.length * rng.range(0.42, 0.58))], a = Math.atan2(p.z, p.x), l = R - 12 - Math.hypot(p.x, p.z);
        if (l > 12) poner('ramal-' + c.id.slice(6), 'calle', repartir([p, { x: p.x + Math.cos(a) * l, z: p.z + Math.sin(a) * l }], 2.5));
      });
    }
  } else if (forma === 'calle_mayor' || forma === 'ladera') {
    // calles paralelas a la principal, unidas por travesías
    const ux = Math.cos(eje), uz = Math.sin(eje), vx = -uz, vz = ux;
    const filas = size >= 5 ? [-72, -38, 38, 72] : size >= 4 ? [-66, -36, 36, 66] : [-36, 36];
    if (templo && tipoPlaza === 'escalones') { // la calle de detrás se aparta para que quepa la iglesia en lo alto de su escalinata
      const w = Math.cos(aIglesia) * vx + Math.sin(aIglesia) * vz, i = filas.reduce((m, v, k) => (v * w > 0 && (m < 0 || Math.abs(v) < Math.abs(filas[m])) ? k : m), -1), mas = 2 * (TALLA_IGLESIA[templo].hz - EDIFICIOS.temple.hz) + 3;
      if (Math.abs(w) > 0.5) filas[i] += Math.sign(w) * mas;
    }
    const enFila = (v, u) => { // en ladera, la calle busca la misma altura que tiene en el centro
      let w = v + 3.2 * curva * Math.sin(u * 0.05 + v);
      if (forma === 'ladera') {
        const y0 = altura(vx * v, vz * v), g = gx * vx + gz * vz;
        if (Math.abs(g) > 0.02) w += lim((y0 - altura(ux * u + vx * w, uz * u + vz * w)) / g, -7, 7) * Math.min(1, Math.abs(u) / 20);
      }
      return { x: ux * u + vx * w, z: uz * u + vz * w };
    };
    filas.forEach(v => {
      const L = Math.sqrt(Math.max(0, (R - 10) ** 2 - v * v)) - 2, pts = [];
      for (let i = 0; i <= 10; i++) pts.push(enFila(v, -L + 2 * L * i / 10));
      poner('par' + v, Math.abs(v) < 50 ? 'ronda' : 'calle', cortarFuera(suave(pts)));
    });
    // travesías: de la principal a las paralelas y entre paralelas
    const principal = arterias.filter(c => Math.abs(difAng(c.angulo, eje)) < 0.6 || Math.abs(difAng(c.angulo, eje + Math.PI)) < 0.6);
    const masCerca = (pts, x, z) => pts.reduce((m, p) => Math.hypot(p.x - x, p.z - z) < Math.hypot(m.x - x, m.z - z) ? p : m);
    const us = size >= 4 ? [-62, -30, 30, 62] : [-34, 34];
    us.forEach((u0, iu) => {
      const u = u0 + rng.range(-4, 4), c = principal.find(p => (Math.cos(p.angulo - eje) > 0) === (u > 0)); if (!c) return;
      const p0 = masCerca(c.pts, ux * u, uz * u);
      [-1, 1].forEach(lado => {
        const mias = filas.filter(v => v * lado > 0).sort((a, b) => Math.abs(a) - Math.abs(b));
        let de = p0;
        mias.forEach(v => {
          const f = calles.find(q => q.id === 'par' + v), uu = u + rng.range(-5, 5);
          const a = masCerca(f.pts, ux * uu + vx * v, uz * uu + vz * v);
          if (Math.abs(a.x * ux + a.z * uz - u) > 16) return;
          poner('trav' + iu + (lado > 0 ? 'd' : 'i') + Math.abs(v), 'calle', repartir([de, a], 2.5)); nudos.push(a); de = a;
        });
      });
    });
    // y de la plaza a la primera paralela, si no hay ya una arteria por ese lado
    [-1, 1].forEach(lado => {
      const a = eje + lado * Math.PI / 2; if (cerca(a, 0.7) || (tipoPlaza === 'escalones' && Math.abs(difAng(a, aIglesia)) < 0.6)) return; // ahí va la escalinata
      const f = calles.find(q => q.id === 'par' + lado * Math.min(...filas.map(Math.abs)));
      poner('plaza' + lado, 'calle', repartir([{ x: Math.cos(a) * bordePlaza(a), z: Math.sin(a) * bordePlaza(a) }, masCerca(f.pts, vx * lado * 38, vz * lado * 38)], 2.5));
    });
  } else { // aldea: pocas calles y ramales que salen de ellas
    arterias.forEach((c, k) => {
      const q = arterias[(k + 1) % arterias.length], hueco = mod(q.angulo - c.angulo, TAU) || TAU;
      if (hueco * r1 < 34) return;
      const ra = rng.range(36, 46), p0 = enArteria(k, ra), a = c.angulo;
      if (hueco * r1 < 96 && rng.si(0.62)) { // calle que une dos arterias
        const p1 = enArteria((k + 1) % arterias.length, ra + rng.range(-5, 8)), am = a + hueco / 2, rm = ra + rng.range(2, 9);
        poner('union-' + k, 'calle', suave([p0, { x: Math.cos(am) * rm, z: Math.sin(am) * rm }, p1])); nudos.push(p0);
      } else {
        const an = a + Math.min(hueco * 0.5, 1.1), l = rng.range(R - 24, R - 14);
        const p1 = { x: Math.cos(an) * l, z: Math.sin(an) * l }, m = { x: (p0.x + p1.x) / 2 + Math.cos(a) * 5, z: (p0.z + p1.z) / 2 + Math.sin(a) * 5 };
        poner('ramal-' + k, 'calle', suave([p0, m, p1])); nudos.push(p0);
      }
    });
  }
  if (PASEOS.indexOf(o.paseo) > 0) { // el paseo: la calle del primer camino y la que sigue recta al otro lado de la plaza
    const l = arterias.filter(c => c && !c.castillo), a = l.find(c => c.salida >= 0) || l[0], b = a && l.filter(c => c !== a).sort((p, q) => Math.abs(difAng(p.angulo, a.angulo + Math.PI)) - Math.abs(difAng(q.angulo, a.angulo + Math.PI)))[0];
    if (a) a.margen = MARGEN_PASEO; if (b && Math.abs(difAng(b.angulo, a.angulo + Math.PI)) < 1.1) b.margen = MARGEN_PASEO;
  }
  // Los tramos que caen en terreno vetado (río, solares reservados) se cortan
  for (let i = calles.length - 1; i >= 0; i--) {
    const c = calles[i], tr = [[]];
    c.pts.forEach(p => { if (c.castillo ? o.vetado && o.vetado(p.x, p.z, c.width * 0.5, 'calle') : vetado(p.x, p.z, c.width * 0.5, 'calle')) { if (tr[tr.length - 1].length) tr.push([]); } else tr[tr.length - 1].push(p); });
    const buenos = tr.filter(t => t.length > 1);
    if (buenos.length === 1 && buenos[0].length === c.pts.length) continue;
    calles.splice(i, 1, ...buenos.map((pts, k) => Object.assign({}, c, { id: k ? c.id + '~' + k : c.id, pts })));
  }

  // --- 2. Suelo ocupado de entrada ---
  if (plaza) rej.donde(34, (x, z) => plaza.dentro(x, z, 0.5), SUELO.PLAZA); else rej.disco(0, 0, RADIO_PLAZA + 0.5, SUELO.PLAZA);
  calles.forEach(c => repartir(c.pts, 0.6).forEach(p => rej.disco(p.x, p.z, c.width / 2 + 0.35, SUELO.CALLE)));
  // fuera, el camino sigue hasta el borde: que no se ponga nada encima
  if (castillo) rej.pintar(castillo.x, castillo.z, castillo.hx + 1, castillo.hz + 1, castillo.rot, SUELO.EDIFICIO, true);
  arterias.forEach(c => { if (c.castillo) return; for (let r = R - 2; r < mitad * 1.42; r += 1.2) rej.disco(Math.cos(c.angulo) * r, Math.sin(c.angulo) * r, r < R + 14 || c.salida >= 0 ? rw * 0.5 + 1 : 0.5, c.salida >= 0 ? SUELO.CALLE : SUELO.CESPED); });
  calles.forEach(c => { if (c.margen) repartir(c.pts, 0.6).forEach(p => { if (Math.hypot(p.x, p.z) < R - 3) rej.disco(p.x, p.z, c.width / 2 + c.margen, SUELO.CESPED); }); });
  const vetar = (x, z, m) => vetado(x, z, m, 'edificio');
  const enSuelo = (x, z, hx, hz, rot, rMax) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
      const px = x + a * hx * c + b * hz * s, pz = z - a * hx * s + b * hz * c;
      if (Math.hypot(px, pz) > rMax || vetar(px, pz, 1)) return false;
    }
    return true;
  };
  const desnivel = (x, z, hx, hz, rot) => {
    const c = Math.cos(rot), s = Math.sin(rot); let a = Infinity, b = -Infinity;
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const y = altura(x + i * hx * c + j * hz * s, z - i * hx * s + j * hz * c); a = Math.min(a, y); b = Math.max(b, y); }
    return b - a;
  };
  const cabe = (x, z, hx, hz, rot, rMax, maxDes) => rej.libre(x, z, hx, hz, rot) && enSuelo(x, z, hx, hz, rot, rMax) && desnivel(x, z, hx, hz, rot) <= maxDes;
  const RI = R - (o.hasWalls ? 6.5 : 3); // hasta dónde se construye
  // El arroyo o el canal (js/pueblo-arroyo.js): se elige con las calles ya trazadas, y las casas se apartan de él
  let arroyo = null; const cruces = () => arterias.filter(Boolean).filter(c => !c.castillo).map(c => ({ medio: (c.salida >= 0 ? rw * 0.78 : c.width) / 2, pts: [R - 1, R + 26].map(r => ({ x: Math.cos(c.angulo) * r, z: Math.sin(c.angulo) * r })) })).concat(calles.map(c => ({ medio: c.width / 2, pts: c.pts })));
  if (ARROYOS.indexOf(o.arroyo) > 0 && !(o.ceñida && o.foso)) {
    arroyo = o.trazaArroyo ? { tipo: o.trazaArroyo.tipo, medio: o.trazaArroyo.medio, orilla: o.trazaArroyo.orilla, celda: o.trazaArroyo.celda, pts: o.trazaArroyo.pts.map(p => ({ x: p.x, z: p.z, m: p.m })) }
      : trazarArroyo({ tipo: o.arroyo, R, seed, altura, celda: o.celda, vetado: (x, z, m) => vetado(x, z, m, 'arroyo') || (!!castillo && enCastillo(castillo, x, z, m + 1)), enCalle: (x, z) => rej.en(x, z) === SUELO.CALLE, plaza: (x, z, m) => (plaza ? plaza.dentro(x, z, m) : Math.hypot(x, z) < RADIO_PLAZA + m), salidas: arterias.filter(c => c && !c.castillo).map(c => c.angulo), iglesia: aIglesia, lineas: cruces() });
    if (arroyo) {
      arroyo.pasos = pasosArroyo(arroyo, cruces());
      // un callejón que acabaría dentro del agua, sin llegar a cruzarla, se queda en la orilla
      const seco = p => enCauce(arroyo, p.x, p.z).d > arroyo.orilla + 0.6 || arroyo.pasos.some(q => enPaso(q, p.x, p.z) < 0.5);
      calles.forEach(c => { while (c.pts.length > 2 && !seco(c.pts[c.pts.length - 1])) c.pts.pop(); while (c.pts.length > 2 && !seco(c.pts[0])) c.pts.shift(); });
      arroyo.pts.forEach((p, i) => { const q = arroyo.pts[i + 1] || p; for (const u of [0, 0.5]) rej.disco(p.x + (q.x - p.x) * u, p.z + (q.z - p.z) * u, p.m + arroyo.orilla + (arroyo.tipo === 'canal' ? 0.4 + 0.9 * Math.min(2.6, arroyo.celda) : 0.7), SUELO.CESPED); });
      arroyo.pasos.forEach(p => { const L = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z); rej.pintar((p.a.x + p.b.x) / 2, (p.a.z + p.b.z) / 2, p.m + 0.4, L / 2 + 0.4, Math.atan2(p.dx, p.dz), SUELO.CALLE, true); });
    }
  }

  // --- 3. Edificios de la plaza ---
  const edificios = [], casas = [], zonas = [], accesos = [];
  const hue = t => (t === 'temple' && templo ? Object.assign({ nombre: 'Iglesia' }, TALLA_IGLESIA[templo]) : EDIFICIOS[t]);
  const ponerEdificio = (type, x, z, rot, extra) => {
    const e = Object.assign({ id: 'esp_' + type, type, nombre: hue(type).nombre, x, z, rot, hx: hue(type).hx, hz: hue(type).hz }, type === 'temple' && templo ? { modelo: templo } : null, extra || {});
    edificios.push(e); rej.pintar(x, z, e.hx + 0.5, e.hz + 0.5, rot, SUELO.EDIFICIO, true);
    return e;
  };
  // Alrededor de la plaza, mirando a ella
  const enPlaza = (type, prefer) => {
    const { hx, hz } = hue(type), r = RADIO_PLAZA + 0.9 + hz;
    if (plaza) { // en el lado que mejor mire hacia donde se quiere, lo más centrado posible
      const atrio = type === 'temple' && plaza.tipo === 'escalones' ? ATRIO.fondo : 0, pie = atrio ? (atrio - 3.2) / 2 : 0, sitios = []; // la escalinata se mete en la plaza
      plaza.tramos.forEach((t, i) => { for (let s = Math.min(hx + 0.5, t.L / 2); s <= Math.max(t.L - hx - 0.5, t.L / 2); s += 0.8) {
        const d = (atrio ? -2.4 : 0.9) + hz + atrio, x = t.a.x + t.ux * s + t.nx * d, z = t.a.z + t.uz * s + t.nz * d;
        if (type === 'temple' && i !== plaza.iglesia && atrio) continue;
        sitios.push({ x, z, rot: Math.atan2(-t.nx, -t.nz), v: Math.abs(difAng(Math.atan2(t.nz, t.nx), prefer)) * 20 + Math.abs(s - t.L / 2) });
      } });
      sitios.sort((a, b) => a.v - b.v);
      for (const q of sitios) if (cabe(q.x + Math.sin(q.rot) * pie, q.z + Math.cos(q.rot) * pie, hx + (atrio ? ATRIO.lado : 0.4), hz + pie, q.rot, RI, type === 'temple' && templo && atrio ? 4.6 : 3.4)) {
        const e = ponerEdificio(type, q.x, q.z, q.rot, atrio ? { alza: ATRIO.alto } : null);
        if (atrio) rej.pintar(q.x + Math.sin(q.rot) * (hz + atrio / 2), q.z + Math.cos(q.rot) * (hz + atrio / 2), hx + ATRIO.lado, atrio / 2, q.rot, SUELO.PLAZA, false);
        if (atrio) rej.pintar(q.x, q.z, hx + ATRIO.lado, hz + 0.6, q.rot, SUELO.EDIFICIO, false);
        return e;
      }
      return null;
    }
    for (let k = 0; k < 72; k++) {
      const a = prefer + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU / 72, x = Math.cos(a) * r, z = Math.sin(a) * r, rot = Math.atan2(-x, -z);
      if (cabe(x, z, hx + 0.4, hz, rot, RI, 3.4)) return ponerEdificio(type, x, z, rot);
    }
    return null;
  };
  const nEsp = o.specialCount == null ? 4 : lim(o.specialCount, 0, 10);
  const pendientes = []; // los que no caben en la plaza van a una calle
  [['temple', aIglesia], ['guild', aIglesia + Math.PI], ['tavern', aIglesia + Math.PI * 0.62], ['blacksmith', null]].slice(0, Math.max(0, nEsp))
    .forEach(([t, a]) => { if (a == null || (t === 'tavern' && tipoPlaza === 'soportales') || !enPlaza(t, a)) pendientes.push(t); }); // los soportales piden fachadas seguidas

  // --- 4. Plazuelas en los cruces ---
  const plazuelas = [];
  const temasP = rng.mezcla(['pozo', 'arbol', 'crucero', 'fuentecilla']);
  rng.mezcla(nudos).forEach(p => {
    if (plazuelas.length >= (size <= 2 ? 1 : size - 1) || Math.hypot(p.x, p.z) > RI - 8) return;
    if (plazuelas.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 34) || vetar(p.x, p.z, 7)) return;
    // se ensancha hacia el lado libre del cruce, para que el centro no quede en mitad de la calle
    let mejor = null;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU, x = p.x + Math.cos(a) * 5.6, z = p.z + Math.sin(a) * 5.6;
      const d = Math.min(...calles.map(c => distPolilinea(c.pts, x, z) - c.width / 2));
      if (d > 1.6 && rej.discoLibre(x, z, 1.6) && (!mejor || d > mejor.d)) mejor = { x, z, d };
    }
    if (!mejor) return;
    const q = { id: 'plazuela-' + plazuelas.length, x: mejor.x, z: mejor.z, r: 5.8, tema: temasP[plazuelas.length % temasP.length] };
    plazuelas.push(q); rej.disco(q.x, q.z, q.r, SUELO.PLAZA);
  });

  // --- 5. Fachadas a lo largo de las calles ---
  const frente = (c, lado, s, prof, retiro) => { // sitio a la altura s de la calle, con el fondo dado
    const L = c._L || (c._L = largos(c.pts)), p = enLargo(c.pts, L, s), a = enLargo(c.pts, L, s - 2.6), b = enLargo(c.pts, L, s + 2.6);
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * lado, nz = dx / l * lado;
    const d = c.width / 2 + (c.margen || 0) + retiro + prof;
    return { x: p.x + nx * d, z: p.z + nz * d, rot: Math.atan2(-nx, -nz), nx, nz, borde: { x: p.x + nx * c.width / 2, z: p.z + nz * c.width / 2 } };
  };
  const enCalle = (type, prefiere, opts) => {
    const { hx, hz } = hue(type), sitios = [];
    calles.forEach(c => [-1, 1].forEach(lado => {
      const L = (c._L || (c._L = largos(c.pts)))[c.pts.length - 1];
      for (let s = hx + 1.5; s < L - hx - 1; s += 3) {
        const f = frente(c, lado, s, hz, 1.1);
        if (cabe(f.x, f.z, hx + 0.5, hz, f.rot, RI, 3)) sitios.push({ f, v: prefiere(f, c) + rng.next() * 5 });
      }
    }));
    if (!sitios.length) return null;
    sitios.sort((a, b) => a.v - b.v);
    const { f } = sitios[0];
    return ponerEdificio(type, f.x, f.z, f.rot, opts);
  };
  const lejosDeTodo = f => Math.min(40, ...edificios.map(e => Math.hypot(e.x - f.x, e.z - f.z)));
  pendientes.forEach(t => enCalle(t, f => Math.abs(Math.hypot(f.x, f.z) - 34) + (t === 'temple' ? 0 : 12 - lejosDeTodo(f) * 0.3)));
  if (o.hasProps !== false) {
    if (size >= 4) enCalle('lonja', f => Math.abs(Math.hypot(f.x, f.z) - 36) - lejosDeTodo(f) * 0.4);
    // el lavadero, en lo más bajo: es adonde va el agua
    if (size >= 3 || rng.si(0.5)) enCalle('lavadero', f => arroyo ? Math.max(0, enCauce(arroyo, f.x, f.z).d - 6) * 2 : altura(f.x, f.z) * 3 - lejosDeTodo(f) * 0.3 + Math.abs(Math.hypot(f.x, f.z) - 48) * 0.4);
    enCalle('establo', f => (RI - 14 - Math.hypot(f.x, f.z)) * 0.8 - lejosDeTodo(f) * 0.3);
  }

  const calido = !!o.calido, jardines = o.hasGardens !== false;
  const ponerZona = (tipo, x, z, hx, hz, rot, extra, suelo) => {
    const zo = Object.assign({ id: tipo + '-' + zonas.length, tipo, x, z, hx, hz, rot }, extra || {});
    zonas.push(zo); rej.pintar(x, z, hx, hz, rot, suelo || SUELO.CESPED); return zo;
  };
  // Busca hueco para un rectángulo cerca de un punto o en un anillo, alineado con el centro del pueblo
  const buscar = (hx, hz, rMin, rMax, opts = {}) => {
    let mejor = null;
    for (let k = 0; k < 260; k++) {
      const a = opts.cerca ? Math.atan2(opts.cerca.z, opts.cerca.x) + rng.range(-0.9, 0.9) : rng.range(0, TAU), r = Math.sqrt(rng.range(rMin * rMin, rMax * rMax));
      const x = Math.cos(a) * r, z = Math.sin(a) * r, rot = Math.atan2(-x, -z) + (opts.girar ? rng.pick([0, Math.PI / 2]) : 0);
      if (!cabe(x, z, hx + 0.8, hz + 0.8, rot, opts.fuera ? mitad * 1.2 : RI, (opts.des || 0.24) * Math.hypot(hx, hz) * 2)) continue;
      if (muralla && (fueraDe(muralla.lados, x, z).d < 0) === !!opts.fuera) continue;
      if (Math.max(Math.abs(x), Math.abs(z)) + Math.hypot(hx, hz) > mitad - 3) continue;
      const v = opts.cerca ? Math.hypot(x - opts.cerca.x, z - opts.cerca.z) : desnivel(x, z, hx, hz, rot);
      if (!mejor || v < mejor.v) mejor = { x, z, rot, v };
      if (!opts.cerca && k > 60 && mejor) break;
    }
    return mejor;
  };
  const colocar = (tipo, tallas, rMin, rMax, opts, suelo, extra) => {
    for (const [hx, hz] of tallas) { const b = buscar(hx, hz, rMin, rMax, opts); if (b) return ponerZona(tipo, b.x, b.z, hx, hz, b.rot, extra, suelo); }
    return null;
  };
  // el parque se reserva antes que las casas: con el pueblo apretado, después no habría dónde
  if (jardines && size >= 3) colocar('parque', [[11, 9], [9, 7], [7, 6]], 30, RI - 10, { des: 0.16 });

  const casasMax = Math.round([0, 0, 34, 78, 130, 180][size]);
  const ANCHOS = [6.2, 6.8, 7.4, 8.0, 8.8];
  const ponerCasa = (id, x, z, rot, w, d, extra) => {
    const c = Object.assign({ id, x, z, rot, w, d }, extra);
    const e = c.adosada ? 0 : 0.45; // la que va suelta aparta a las hileras
    casas.push(c); rej.pintar(x, z, w / 2 - 0.05 + e, d / 2 + e, rot, SUELO.EDIFICIO); return c;
  };
  // la plaza se cierra con casas unidas
  if (plaza && densidad > 0) plaza.tramos.forEach((t, i) => { // en fila a lo largo de cada lado, y por fuera de las esquinas
    const d = 7.4, q = 0.85 + d / 2, rot = Math.atan2(-t.nx, -t.nz), sale = plaza.tipo === 'soportales' && t.L > 30 ? 7.6 : 0, P = u => ({ x: t.a.x + t.ux * u + t.nx * q, z: t.a.z + t.uz * u + t.nz * q });
    // los trozos libres del lado se reparten en casas del mismo ancho, así no quedan huecos
    let desde = null, n = 0; const paso = 0.25;
    for (let u = -sale; u <= t.L + sale + paso; u += paso) {
      const p = P(u), libre = u <= t.L + sale && cabe(p.x, p.z, 0.2, d / 2, rot, RI, 2.6);
      if (libre && desde == null) desde = u;
      if (libre || desde == null) continue;
      const largo = u - paso - desde, m = Math.ceil(largo / 8.6), w = largo / m;
      if (w >= 5.2) for (let k = 0; k < m; k++) { const c = P(desde + w * (k + 0.5)); ponerCasa('pl' + i + '-' + n++, c.x, c.z, rot, w, d, { adosada: true, zona: 'plaza', calle: 'plaza' }); }
      desde = null;
    }
  });
  for (let k = 0; k < 60 && densidad > 0 && !plaza; k++) {
    const a = aIglesia + k * TAU / 60, w = ANCHOS[k % 3], d = 7.4, r = RADIO_PLAZA + 1.2 + d / 2 + 0.6, x = Math.cos(a) * r, z = Math.sin(a) * r, rot = Math.atan2(-x, -z);
    if (cabe(x, z, w / 2, d / 2, rot, RI, 2.6)) ponerCasa('pl' + k, x, z, rot, w, d, { adosada: true, zona: 'plaza', calle: 'plaza' });
  }
  const orden = { arteria: 0, ronda: 1, calle: 2, callejon: 3 };
  calles.slice().sort((a, b) => orden[a.clase] - orden[b.clase]).forEach(c => [-1, 1].forEach(lado => {
    const r = azar(seed ^ textoSemilla(c.id + lado)), L = (c._L || (c._L = largos(c.pts)))[c.pts.length - 1];
    let s = r.range(1, 3), fila = 0, tope = r.int(3, 6), n = 0;
    while (s < L - 3) {
      if (casas.length >= casasMax) return;
      const p = enLargo(c.pts, c._L, s), dist = Math.hypot(p.x, p.z) / R;
      // centro: hileras de casas unidas pegadas a la calle; afueras: casas sueltas con su jardín
      const unida = dist < (forma === 'aldea' ? 0.5 : size >= 4 ? 0.74 : 0.6) && c.clase !== 'callejon';
      const w = ANCHOS[Math.min(4, r.int(0, 3) + (unida ? 0 : 1))], d = unida ? 7.4 : 7.6, ret = unida ? 0.6 : r.range(2.2, 3.8), hueco = r.next();
      if (hueco > densidad + (unida ? 0.12 : 0)) { s += unida ? 5 : 7; fila = 0; continue; }
      const f = frente(c, lado, s + w / 2, d / 2, ret), margen = unida ? 0 : 1.6;
      if (!cabe(f.x, f.z, w / 2 - 0.12 + margen, d / 2, f.rot, RI, unida ? 2.5 : 2.2)) { s += 0.7; fila = 0; continue; }
      const id = c.id + (lado > 0 ? 'd' : 'i') + (n++);
      const casa = ponerCasa(id, f.x, f.z, f.rot, w, d, { adosada: unida, zona: dist < 0.6 ? 'centro' : 'afueras', calle: c.id, retiro: ret, borde: f.borde });
      if (casa && (ret > 1.6 || c.margen)) {
        const a = { x: f.x - f.nx * d / 2, z: f.z - f.nz * d / 2 };
        accesos.push({ id: 'acceso-' + id, pts: [a, { x: f.borde.x + f.nx * -0.4, z: f.borde.z + f.nz * -0.4 }], width: 1.5 });
        rej.pintar((a.x + f.borde.x) / 2, (a.z + f.borde.z) / 2, 0.9, (ret + (c.margen || 0)) / 2 + 0.3, f.rot, SUELO.CALLE, !!c.margen);
      }
      s += w + (unida ? 0 : r.range(2.6, 5.4));
      if (unida && ++fila >= tope) { s += r.range(2.4, 4); fila = 0; tope = r.int(3, 6); }
    }
  }));
  // en las hileras, qué costados quedan a la vista (los demás son medianeras)
  casas.forEach(c => {
    if (!c.adosada) return;
    const co = Math.cos(c.rot), si = Math.sin(c.rot);
    const da = lado => { const x = c.x + lado * (c.w / 2 + 1) * co, z = c.z - lado * (c.w / 2 + 1) * si; return casas.some(q => { if (q === c) return false; const dx = x - q.x, dz = z - q.z, k = Math.cos(q.rot), s = Math.sin(q.rot); return Math.abs(dx * k - dz * s) < q.w / 2 && Math.abs(dx * s + dz * k) < q.d / 2; }); };
    c.libre = { i: !da(-1), d: !da(1) };
  });
  // oficios: unas cuantas casas del centro con letrero
  const paraOficio = rng.mezcla(casas.filter(c => c.zona !== 'afueras')), nOf = Math.min(OFICIOS.length, 2 + size);
  let io = 0;
  paraOficio.forEach(c => { if (io < nOf && !casas.some(q => q.oficio && Math.hypot(q.x - c.x, q.z - c.z) < 13)) c.oficio = OFICIOS[io++]; });

  // --- 6. Detrás de las casas: huertos, corrales, frutales y patios ---
  if (jardines) casas.forEach(c => {
    const r = azar(seed ^ textoSemilla('patio' + c.id)); if (c.zona === 'plaza' && !r.si(0.6)) return;
    const s = Math.sin(c.rot), k = Math.cos(c.rot);
    for (const f of [10, 7.6, 5.4]) {
      const hx = c.w / 2 - (c.adosada ? 0.15 : -0.8), hz = f / 2, dd = c.d / 2 + 0.7 + hz, x = c.x - s * dd, z = c.z - k * dd;
      if (!cabe(x, z, hx, hz, c.rot, RI, 2.4)) continue;
      const tipo = r.pick(f < 6 ? ['patio', 'patio', 'huerto'] : c.adosada ? ['huerto', 'huerto', 'patio', 'tendedero', 'gallinero'] : ['huerto', 'huerto', 'frutales', 'gallinero', 'tendedero', 'lena']);
      ponerZona(tipo, x, z, hx, hz, c.rot, { casa: c.id, cerca: r.pick(['valla', 'seto', 'muro', 'valla']) }, tipo === 'huerto' ? SUELO.LABOR : SUELO.CESPED);
      return;
    }
  });

  // --- 6b. La muralla ceñida: rodea lo que ya hay, así que cada pueblo tiene su contorno ---
  if (o.ceñida) {
    const puntos = [], de = (q, hx, hz) => { const c = Math.cos(q.rot), s = Math.sin(q.rot); for (const i of [-1, 1]) for (const j of [-1, 1]) puntos.push({ x: q.x + i * hx * c + j * hz * s, z: q.z - i * hx * s + j * hz * c, r: 0 }); };
    casas.forEach(c => de(c, c.w / 2, c.d / 2)); edificios.forEach(e => de(e, e.hx, e.hz)); zonas.forEach(z => de(z, z.hx, z.hz)); plazuelas.forEach(p => puntos.push(p));
    calles.forEach(c => { if (c.clase !== 'arteria') c.pts.forEach(p => puntos.push({ x: p.x, z: p.z, r: c.width / 2 - 2 })); });
    for (let k = 0; k < 12; k++) puntos.push({ x: Math.cos(k / 12 * TAU) * 34, z: Math.sin(k / 12 * TAU) * 34, r: 0 });
    const giros = azar(seed ^ 0x3d1f77);
    const caminos = arterias.filter(c => c && !c.castillo).map(c => ({ a: c.angulo, width: rw, pts: c.pts.concat({ x: Math.cos(c.angulo) * (R + 30), z: Math.sin(c.angulo) * (R + 30) }) }));
    muralla = ceñirMuralla({ lados: o.trazaMuralla, puntos, caminos, castillo, foso: !!o.foso, R, giros: giros.next });
    rej.donde(R + 45, (x, z) => { const d = fueraDe(muralla.lados, x, z).d; return d > -3.4 && d < 6 || (muralla.foso && enFoso(muralla.foso, x, z).d > 0); }, SUELO.EDIFICIO);
  }

  if (arroyo && o.hasWalls) { // la muralla lo cruza sobre un arco: debajo de ella el suelo es firme
    const N = 48, v = muralla ? verticesDe(muralla.lados) : Array.from({ length: N }, (_, k) => ({ x: Math.cos(k / N * TAU) * (R - 0.6), z: Math.sin(k / N * TAU) * (R - 0.6) }));
    arroyo.pasos.push(...pasosArroyo(arroyo, v.map((a, i) => ({ medio: muralla ? 1.6 : 2.6, muro: true, pts: [a, v[(i + 1) % v.length]] }))));
  }

  // --- 7. Lo que ocupa más sitio ---
  const iglesia = edificios.find(e => e.type === 'temple');
  // Fuera de la muralla se empieza detrás de ella; sin muralla, donde acaban las casas
  const F0 = muralla ? Math.min(...muralla.lados.map(l => l.h)) + 6 : o.hasWalls ? R + 14 : R + 4, F1 = Math.min(mitad - 8, R + (o.hasWalls ? 42 : 30));
  if (jardines) {
    if (size >= 3 && iglesia) colocar('cementerio', [[8, 6.5], [6.5, 5]], 24, RI - 6, { cerca: iglesia }) || colocar('cementerio', [[8, 6.5]], F0, F1, { fuera: true });
    for (let i = 0; i < size; i++) colocar(rng.pick(['huerto', 'frutales', 'corral']), [[7, 6], [5.5, 4.5]], 26, RI - 4, { girar: true }, null, { cerca: rng.pick(['valla', 'muro']) });
    // el campo que rodea al pueblo
    const campo = [['corral', [[9, 7], [7, 6]]], [calido ? 'vinedo' : 'trigal', [[13, 9], [9, 7]]], ['frutales', [[11, 9], [8, 7]]], ['huerto', [[10, 7], [7, 6]]], ['colmenas', [[4, 3]]], ['trigal', [[14, 9], [10, 7]]],
      [calido ? 'frutales' : 'corral', [[9, 7]]], ['pajar', [[6, 5]]], [calido ? 'vinedo' : 'huerto', [[12, 8], [8, 6]]], ['frutales', [[11, 8]]], ['trigal', [[13, 9]]], ['corral', [[8, 7]]]];
    campo.slice(0, 3 + size * 2).forEach(([t, tallas]) => {
      const labor = t === 'huerto' || t === 'trigal' || t === 'vinedo';
      colocar(t, tallas, F0 + tallas[0][1], F1, { fuera: true, girar: true, des: 0.2 }, labor ? SUELO.LABOR : SUELO.CESPED, { cerca: t === 'colmenas' || t === 'pajar' || t === 'trigal' ? 'ninguna' : 'valla', campo: true });
    });
  }
  if (o.hasProps !== false) {
    const suelto = (t, rMin, rMax, op) => { const b = buscar(hue(t).hx, hue(t).hz, rMin, rMax, op); return b && ponerEdificio(t, b.x, b.z, b.rot); };
    suelto('granero', RI * 0.55, RI - 4, {}) || suelto('granero', F0 + 6, F1, { fuera: true });
    if (size >= 3) { // el molino, en lo más alto de alrededor
      let mejor = null;
      for (let k = 0; k < 14; k++) { const b = buscar(6, 6, F0 + 8, F1, { fuera: true }); if (b && (!mejor || altura(b.x, b.z) > altura(mejor.x, mejor.z))) mejor = b; }
      if (mejor) ponerEdificio('molino', mejor.x, mejor.z, mejor.rot);
    }
  }

  // --- 8. Árboles de calle y de los huecos ---
  const arboles = [], paseo = calles.some(c => c.margen) ? plantarPaseo() : null;
  const nArb = Math.round((o.treeDensity == null ? 50 : o.treeDensity) / 100 * size * 16);
  for (let k = 0; k < nArb * 6 && arboles.length < nArb; k++) {
    const a = rng.range(0, TAU), r = Math.sqrt(rng.range(20 * 20, RI * RI)), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!rej.discoLibre(x, z, 1.7) || vetar(x, z, 1.5) || (muralla && fueraDe(muralla.lados, x, z).d > -4) || arboles.some(t => Math.hypot(t.x - x, t.z - z) < 6)) continue;
    arboles.push({ id: 'arb' + arboles.length, x, z });
  }

  // Las franjas del paseo: lo que queda libre entre puerta y puerta, con un árbol cada pocos metros y algún banco
  function plantarPaseo() {
    const tramos = [], bancos = [];
    calles.filter(c => c.margen).forEach(c => [-1, 1].forEach(lado => {
      const L = largos(c.pts), T = L[L.length - 1], paso = 0.5; let run = [], ultimo = -9, nb = 0;
      const en = (s, d) => { const p = enLargo(c.pts, L, s), a = enLargo(c.pts, L, s - 1.2), b = enLargo(c.pts, L, s + 1.2), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * lado, nz = (b.x - a.x) / l * lado; return { x: p.x + nx * d, z: p.z + nz * d, nx, nz, s }; };
      const cerrar = () => {
        if (run.length > 4) {
          const t = { lado, pts: run.slice(0, -1).filter((_, i) => i % 3 === 0).concat(run[run.length - 1]).map(p => ({ x: p.x, z: p.z, nx: p.nx, nz: p.nz })), ancho: c.margen - 0.7 }, L0 = run[0].s, L1 = run[run.length - 1].s; tramos.push(t);
          for (let s = L0 + 1.1; s < L1 - 1; s += 0.5) if (s - ultimo > 8) { const p = en(s, c.width / 2 + c.margen * 0.55); arboles.push({ id: 'pas' + arboles.length, x: p.x, z: p.z, papel: 'paseo' }); ultimo = s; }
          if (L1 - L0 > 4.5 && ++nb % 2) { const s = Math.abs(L0 + 1.1 - ultimo) < 2 ? L1 - 1.6 : L0 + 2, p = en(Math.abs(s - ultimo) < 1.8 ? (L0 + L1) / 2 + 2 : s, c.width / 2 + 0.45); if (!arboles.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.6)) bancos.push({ x: p.x, z: p.z, rot: Math.atan2(-p.nx, -p.nz) }); }
        }
        run = [];
      };
      for (let s = 1.5; s < T - 1; s += paso) {
        const p = en(s, c.width / 2 + c.margen / 2), r = Math.hypot(p.x, p.z), vale = r < R - 7 && !(plaza ? plaza.dentro(p.x, p.z, 2) : r < RADIO_PLAZA + 2) && (!muralla || fueraDe(muralla.lados, p.x, p.z).d < -5) && [0.5, 1.25, 2.1].every(d => { const q = en(s, c.width / 2 + d); return rej.en(q.x, q.z) === SUELO.CESPED; }) && !(arroyo && (enCauce(arroyo, p.x, p.z).d < arroyo.orilla + 1.6 || arroyo.pasos.some(q => enPaso(q, p.x, p.z, q.m - q.medio + 0.6) < 0)));
        if (vale) run.push(p); else cerrar();
      }
      cerrar();
    }));
    return { tipo: o.paseo, tramos, bancos };
  }

  // Sitios de la plaza entre calle y calle (puestos, bancos) y a los lados de cada calle (jardineras)
  const huecosPlaza = [], ladosPlaza = [];
  {
    const bocas = calles.filter(c => c.pts.length && (plaza ? plaza.dentro(c.pts[0].x, c.pts[0].z, 1) : Math.hypot(c.pts[0].x, c.pts[0].z) < RADIO_PLAZA + 1)).map(c => mod(Math.atan2(c.pts[0].z, c.pts[0].x), TAU)).sort((a, b) => a - b);
    const tr = bocas.map((a, i) => ({ a, g: bocas.length === 1 ? TAU : mod(bocas[(i + 1) % bocas.length] - a, TAU) }));
    if (!tr.length) tr.push({ a: 0, g: TAU });
    const cortes = tr.map(t => 1);
    for (let k = tr.length; k < 4; k++) { let m = 0; tr.forEach((t, i) => { if (t.g / cortes[i] > tr[m].g / cortes[m]) m = i; }); cortes[m]++; }
    const cand = []; tr.forEach((t, i) => { for (let k = 0; k < cortes[i]; k++) cand.push({ a: mod(t.a + t.g * (k + 0.5) / cortes[i], TAU), g: t.g / cortes[i] }); });
    cand.sort((a, b) => b.g - a.g).slice(0, 4).forEach(c => huecosPlaza.push(c.a));
    bocas.slice(0, 4).forEach(a => ladosPlaza.push(mod(a + (A.arteria / 2 + 1.7) / 14, TAU)));
  }
  const centro = rng.pick(['fuente', 'fuente', 'fuente', 'arbol', 'crucero', 'quiosco', 'pozo']);

  calles.forEach(c => { delete c._L; });
  if (plaza) { // que los puestos y los bancos no tapen la escalinata de la iglesia
    if (plaza.tipo === 'escalones') for (let i = huecosPlaza.length - 1; i >= 0; i--) if (Math.abs(difAng(huecosPlaza[i], plaza.giro)) < 0.75) { const s = difAng(huecosPlaza[i], plaza.giro) < 0 ? -1 : 1; huecosPlaza[i] = mod(plaza.giro + s * 1.05, TAU); }
  }
  const plano = {
    forma, R, mitad, seed, calles, arterias, accesos, plazuelas, edificios, casas, zonas, arboles, huecosPlaza, ladosPlaza, centro,
    rejilla: rej, pendiente
  };
  if (plaza) plano.plaza = plaza;
  if (castillo) plano.castillo = castillo;
  if (muralla) plano.muralla = muralla;
  if (arroyo) plano.arroyo = arroyo;
  if (paseo) plano.paseo = paseo;
  /** Metros del centro a algo de la plaza que en la redonda está a `r`: en las demás se arrima igual a su borde */
  plano.enBorde = (a, r) => plaza ? lim(plaza.radio(a) - (RADIO_PLAZA - r), Math.min(r, 9.4), 19) : r;
  plano.dentroPlaza = (x, z, m = 0) => plaza ? plaza.dentro(x, z, m) : Math.hypot(x, z) < RADIO_PLAZA + m;
  plano.enCalle = (x, z) => { const v = rej.en(x, z); return v === SUELO.CALLE || v === SUELO.PLAZA; };
  return plano;
}

/**
 * Las opciones de planificarPueblo a partir de la configuración de un pueblo (`props.cfg`). La usan quien lo dibuja
 * (js/village-core.js) y quien prepara su terreno (js/pueblo-terreno.js), para que salga el mismo plano.
 */
export function opcionesPlano(cfg, extra) {
  const size = Number(cfg.size) || 3;
  return Object.assign({
    size, seed: cfg.seed, forma: cfg.forma, roadWidth: cfg.roadWidth, curve: cfg.curve, houseDensity: cfg.houseDensity,
    specialCount: cfg.specialCount, treeDensity: cfg.treeDensity, exits: cfg.exits, mitad: medidasPueblo(cfg).mitad,
    hasWalls: cfg.hasWalls, hasGardens: cfg.hasGardens, hasProps: cfg.hasProps, puente: !!cfg.hasRiver,
    calido: cfg.style === 'andaluz' || cfg.biome === 'desierto' || cfg.biome === 'mediterraneo',
    plaza: cfg.plaza, castillo: cfg.castillo, anguloCastillo: cfg.anguloCastillo, trazaMuralla: cfg.trazaMuralla, ceñida: !!muroDe(cfg), foso: !!cfg.foso,
    arroyo: cfg.arroyo, trazaArroyo: cfg.trazaArroyo, iglesia: cfg.iglesia, estilo: cfg.style, paseo: cfg.paseo
  }, extra);
}
