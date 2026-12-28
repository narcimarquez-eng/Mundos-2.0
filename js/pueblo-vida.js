/**
 * Vida de los pueblos con trazado «villa»: vecinos que pasean por sus calles (js/habitantes.js) y animales en los
 * corrales (js/animales.js). Lo monta Escena3D cuando construye el pueblo, si cfg.vida no es false.
 *
 * Los vecinos no necesitan una malla de navegación: RedCalles es un grafo con las calles del plano, así que aparecen en
 * cuanto se cargan sus modelos (assets/models/habitantes/). Un juego que ponga a su propia gente debe usar cfg.vida: false.
 */
import * as THREE from 'three';
import { Habitantes } from './habitantes.js';

export const GENTE = {
  guardia: { alto: 1.86, mide: 2.05 }, herrero: { alto: 1.86, mide: 2.06 }, panadera: { alto: 1.68, mide: 2.09, falda: true }, mercader: { alto: 1.8, mide: 2.07 },
  mozo: { alto: 1.7, mide: 2.05 }, tejedora: { alto: 1.7, mide: 2.04, falda: true }, carretero: { alto: 1.82, mide: 2.06 }, hortelana: { alto: 1.64, mide: 2.04, falda: true }
};
const RUTA = 'assets/models/habitantes/';
const TOPE = { baja: 5, media: 12, alta: 18 }; // vecinos a la vez, según la calidad
const GANADO = ['oveja', 'cabra', 'vaca', 'cerdo', 'caballo', 'burro'];
const RP = 9.6; // radio del paseo alrededor del centro de la plaza: entre los bancos y los puestos

/** Red de paseo de un plano (js/pueblo-plano.js): las calles y una vuelta a la plaza. aMundo(x, z) la lleva al mundo. */
export class RedCalles {
  constructor(plano, aMundo = (x, z) => ({ x, z }), alturaEn = () => 0) {
    this.alturaEn = alturaEn; this.nodos = []; this.lista = [];
    const nuevo = (x, z, ancho) => { const m = aMundo(x, z); this.nodos.push({ x: m.x, z: m.z, lx: x, lz: z, ancho, v: [] }); return this.nodos.length - 1; };
    const unir = (a, b) => { if (a === b) return; this.nodos[a].v.push(b); this.nodos[b].v.push(a); };
    const vuelta = Array.from({ length: 20 }, (_, k) => nuevo(Math.cos(k / 20 * Math.PI * 2) * RP, Math.sin(k / 20 * Math.PI * 2) * RP, 1.6));
    vuelta.forEach((a, k) => unir(a, vuelta[(k + 1) % vuelta.length]));
    this.porCalle = plano.calles.map(c => {
      const ids = []; let u = null;
      c.pts.forEach((p, i) => { if (u && i < c.pts.length - 1 && Math.hypot(p.x - u.x, p.z - u.z) < 1.8) return; ids.push(nuevo(p.x, p.z, c.width)); u = p; if (ids.length > 1) unir(ids[ids.length - 2], ids[ids.length - 1]); });
      return ids;
    });
    // cruces: los extremos de cada calle se unen a lo más cercano de las demás y a la plaza
    this.porCalle.forEach((ids, i) => [ids[0], ids[ids.length - 1]].forEach(a => {
      const n = this.nodos[a]; let mejor = null;
      if (Math.hypot(n.lx, n.lz) < 18) mejor = this._cerca(n, vuelta, 9);
      else this.porCalle.forEach((o, j) => { if (j === i) return; const q = this._cerca(n, o, 5); if (q && (!mejor || q.d < mejor.d)) mejor = q; });
      if (mejor) unir(a, mejor.i);
    }));
    // y donde dos calles se cruzan a mitad
    for (let i = 0; i < this.porCalle.length; i++) for (let j = i + 1; j < this.porCalle.length; j++) {
      let m = null; for (const a of this.porCalle[i]) { const q = this._cerca(this.nodos[a], this.porCalle[j], 1.9); if (q && (!m || q.d < m.d)) m = { a, i: q.i, d: q.d }; }
      if (m && !this.nodos[m.a].v.includes(m.i)) unir(m.a, m.i);
    }
    this._principal();
  }
  _cerca(n, ids, max) { let m = null; for (const i of ids) { const q = this.nodos[i], d = Math.hypot(q.lx - n.lx, q.lz - n.lz); if (d < max && (!m || d < m.d)) m = { i, d }; } return m; }
  // Solo cuenta lo que se alcanza desde la plaza
  _principal() { const visto = new Set([0]), cola = [0]; while (cola.length) for (const b of this.nodos[cola.pop()].v) if (!visto.has(b)) { visto.add(b); cola.push(b); } this.alcanzables = visto; }
  cercano(x, z) { let m = 0, d = Infinity; for (const i of this.alcanzables) { const n = this.nodos[i], q = (n.x - x) ** 2 + (n.z - z) ** 2; if (q < d) { d = q; m = i; } } return m; }
  /** Puntos por los que ir de (x, z) a (tx, tz), por la derecha de la calle. */
  ruta(x, z, tx, tz) {
    const A = this.cercano(x, z), B = this.cercano(tx, tz), N = this.nodos, g = new Map([[A, 0]]), de = new Map(), abiertos = new Set([A]), fin = N[B];
    while (abiertos.size) {
      let a = -1, f = Infinity; for (const i of abiertos) { const q = g.get(i) + Math.hypot(N[i].x - fin.x, N[i].z - fin.z); if (q < f) { f = q; a = i; } }
      if (a === B) break; abiertos.delete(a);
      for (const b of N[a].v) { const c = g.get(a) + Math.hypot(N[b].x - N[a].x, N[b].z - N[a].z); if (c < (g.has(b) ? g.get(b) : Infinity)) { g.set(b, c); de.set(b, a); abiertos.add(b); } }
    }
    if (A !== B && !de.has(B)) return null;
    const ids = [B]; while (ids[0] !== A) ids.unshift(de.get(ids[0]));
    const pts = ids.map((i, k) => {
      const p = N[ids[Math.max(0, k - 1)]], q = N[ids[Math.min(ids.length - 1, k + 1)]], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, d = Math.min(1, N[i].ancho * 0.22);
      return { x: N[i].x - (q.z - p.z) / l * d, z: N[i].z + (q.x - p.x) / l * d };
    });
    pts.push({ x: tx, z: tz });
    return pts;
  }
  // Lo que js/habitantes.js espera de una Navegacion
  agente({ x, z, velocidad = 1.2 }) {
    const red = this, a = {
      pos: { x, y: red.alturaEn(x, z), z }, velocidad, destino: null, camino: null, k: 0, llego: false,
      irA(tx, tz) { const r = red.ruta(a.pos.x, a.pos.z, tx, tz); if (!r) return false; a.camino = r; a.k = r.length > 2 && Math.hypot(r[1].x - a.pos.x, r[1].z - a.pos.z) < Math.hypot(r[1].x - r[0].x, r[1].z - r[0].z) ? 1 : 0; a.destino = { x: tx, z: tz }; a.llego = false; return true; },
      parar() { a.destino = null; a.camino = null; }, quitar() { const i = red.lista.indexOf(a); if (i >= 0) red.lista.splice(i, 1); }
    };
    this.lista.push(a); return a;
  }
  actualizar(dt) {
    for (const a of this.lista) {
      if (!a.camino) continue;
      let queda = a.velocidad * dt;
      while (queda > 0 && a.k < a.camino.length) {
        const p = a.camino[a.k], dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz);
        if (d <= queda) { a.pos.x = p.x; a.pos.z = p.z; queda -= d; a.k++; } else { a.pos.x += dx / d * queda; a.pos.z += dz / d * queda; queda = 0; }
      }
      if (a.k >= a.camino.length) { a.llego = true; a.camino = null; }
      a.pos.y = this.alturaEn(a.pos.x, a.pos.z);
    }
  }
}

/** Sitios (locales) donde se para la gente: delante de los puestos, los edificios, las plazuelas y las tiendas. */
export function sitiosDePueblo(plano) {
  const s = [];
  if (plano.fortaleza) { // la guarnición: el patio, las puertas y delante de cada dependencia
    const F = plano.fortaleza, da = (o, d, tema) => { if (o) { const c = Math.cos(o.rot), n = Math.sin(o.rot); s.push({ x: o.x + n * d, z: o.z + c * d, mx: o.x + n * (d + 3), mz: o.z + c * (d + 3), tema }); } };
    da(F.torre, F.torre && F.torre.r + 3, 'guardia'); da(F.cuartel, 4.4, 'cuartel'); da(F.palacio, 4.8, 'palacio'); da(F.estafermos, 3.4, 'patio');
    plano.muralla.puertas.forEach(p => { const l = plano.muralla.lados[p.lado]; for (const k of [-1, 1]) s.push({ x: p.x - l.nx * 6 - l.nz * k * (p.width / 2 + 0.4), z: p.z - l.nz * 6 + l.nx * k * (p.width / 2 + 0.4), mx: p.x + l.nx * 9, mz: p.z + l.nz * 9, tema: 'guardia' }); });
    for (let k = 0; k < 4; k++) { const a = k * 1.7 + 0.6; s.push({ x: Math.cos(a) * 7, z: Math.sin(a) * 7, mx: 0, mz: 0, tema: 'patio' }); }
  }
  plano.huecosPlaza.forEach(a => { const d = plano.enBorde ? plano.enBorde(a, 12.2) - 2.2 : 10; s.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, mx: Math.cos(a) * (d + 3), mz: Math.sin(a) * (d + 3), tema: 'puesto' }); });
  for (let k = 0; k < 4 && plano.huecosPlaza.length; k++) { const a = plano.huecosPlaza[k % plano.huecosPlaza.length] + 0.5 + k * 0.1; s.push({ x: Math.cos(a) * 8.6, z: Math.sin(a) * 8.6, mx: 0, mz: 0, tema: 'plaza' }); }
  const delante = (o, d, tema) => { const c = Math.cos(o.rot), n = Math.sin(o.rot); s.push({ x: o.x + n * d, z: o.z + c * d, mx: o.x, mz: o.z, tema }); };
  plano.edificios.forEach(e => { if (Math.hypot(e.x, e.z) < plano.R) delante(e, e.hz + 1.3, e.type); });
  plano.casas.forEach(h => { if (h.oficio) delante(h, h.d / 2 + 1.5, h.oficio); });
  plano.plazuelas.forEach(p => { const a = Math.atan2(-p.z, -p.x); s.push({ x: p.x + Math.cos(a) * 2.5, z: p.z + Math.sin(a) * 2.5, mx: p.x, mz: p.z, tema: 'plazuela' }); });
  return s;
}

export class VidaPueblo {
  constructor(escena, vivo, alturaEn) {
    this.escena = escena; this.vivo = vivo; this.muerto = false; this.manadas = [];
    const plano = vivo.pueblo.plano, cal = escena.o.calidad || 'media';
    this.red = new RedCalles(plano, vivo.aMundo, alturaEn);
    this.gente = new Habitantes({ scene: escena.gElementos.parent || escena.scene, escena, alturaEn });
    this.gente.nav = this.red;
    // Ganado de los corrales
    (vivo.pueblo.villa ? vivo.pueblo.villa.manadas : []).slice(0, cal === 'baja' ? 1 : 4).forEach((m, i) => {
      const z = m.zona, p = vivo.aMundo(z.x, z.z), esp = GANADO[Math.floor(m.v * 997 + i) % GANADO.length], grande = esp === 'vaca' || esp === 'caballo' || esp === 'burro';
      this.manadas.push(escena.animales.soltar(esp, p.x, p.z, { cantidad: Math.max(2, Math.round(z.hx * z.hz / (grande ? 26 : 13))), radio: Math.min(z.hx, z.hz) * 0.62, caracter: 'manso', semilla: 1 + Math.floor(m.v * 9000) }));
    });
    this._poblar(plano, Math.min(TOPE[cal] || 12, plano.fortaleza ? 3 + plano.R * 0.08 : 4 + plano.casas.length * 0.22)).catch(e => console.warn('Vecinos del pueblo', e));
  }
  async _poblar(plano, cuantos) {
    const sitios = sitiosDePueblo(plano).map(s => { const p = this.vivo.aMundo(s.x, s.z), m = this.vivo.aMundo(s.mx, s.mz); return { x: p.x, z: p.z, mira: [m.x, m.z], tema: s.tema }; });
    const casas = plano.casas.map(h => { const d = h.d / 2 + 0.9; return this.vivo.aMundo(h.x + Math.sin(h.rot) * d, h.z + Math.cos(h.rot) * d); });
    const tipos = plano.fortaleza ? ['guardia', 'guardia', 'guardia', 'herrero', 'guardia', 'mozo'] : ['mercader', 'panadera', 'carretero', 'hortelana', 'mozo', 'tejedora', 'guardia', 'herrero'], rnd = k => { const v = Math.sin((plano.seed % 977) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < Math.floor(cuantos); i++) {
      const tipo = tipos[i % tipos.length], C = GENTE[tipo], r = await this.escena.cargarModelo(RUTA + tipo + '.glb');
      if (this.muerto) return;
      if (!r) continue;
      if (!r._suelo) { r.escena.updateMatrixWorld(true); r._suelo = { y: -new THREE.Box3().setFromObject(r.escena, true).min.y }; }
      const datos = { scene: r.escena, escala: C.alto / C.mide, ySuelo: r._suelo.y };
      const mios = sitios.map((s, k) => ({ s, v: rnd(i * 31 + k) })).sort((a, b) => a.v - b.v).slice(0, 5).map(q => q.s);
      if (tipo === 'herrero') { const f = sitios.find(s => s.tema === 'blacksmith'); if (f) mios.unshift(f); }
      const g = tipo === 'guardia', casa = casas.length ? casas[Math.floor(rnd(i + 500) * casas.length)] : null;
      this.gente.poner({ id: 'vecino' + i, datos, sitios: mios, casa, papel: g ? 'guardia' : 'paseo', falda: C.falda, alto: 0.95 + rnd(i + 900) * 0.1, trasnocha: !g && rnd(i + 700) < 0.25 });
    }
  }
  actualizar(dt, camara) {
    const e = this.escena, luz = e.hora != null ? e.hora : 12;
    this.gente.actualizar(Math.min(dt, 0.1), { pos: camara.position, camara, noche: luz < 6.3 || luz > 21, peligros: [] });
  }
  destruir() { this.muerto = true; this.gente.destruir(); this.manadas.forEach(m => m && m.quitar && m.quitar()); }
}
