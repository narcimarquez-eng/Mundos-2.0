// Mazmorra lista para recorrer: junta el plano, los choques, la luz y las mallas.
//
//   const m = await Mazmorra.crear({ semilla: 7, salas: 30, pisos: 2 }, { origen: { x: 0, y: -80, z: 0 } });
//   scene.add(m.grupo);
//   m.actualizar(dt, camara, posJugador);   // cada fotograma: puertas, llamas y qué salas se dibujan
//   m.resolverCapsula(pos, vel, { radio, alto });
//
// Dentro del motor no hace falta montarla a mano: Escena3D.entrarMazmorra(elemento) la crea bajo el mapa, apaga el mundo de
// fuera mientras la cámara esté dentro y deja que MundoSDK use sus choques (ver js/interiores.js).
import * as THREE from 'three';
import { generarPlano, azar, ALTO_PISO } from './plano.js';
import { Rejilla } from './rejilla.js';
import { LuzHorneada, repartir, hornear, suavizar, crearPausa } from './luz.js';
import { levantarSuperficies } from './superficies.js';
import { Taller, amueblarMallas, ponerObstaculos, MADERA, HIERRO } from './piezas.js';
import { contenidoCofre } from './tesoro.js';
import { trozoVentana, TROZO_ROSETON } from './trazado.js';
import { Vidrieras } from './vidrieras.js';
import { Materiales, crearLlamas, crearHaces, crearDestellos } from './materiales.js';
import { estiloDe } from './estilos.js';

const soltarHilo = () => new Promise(f => setTimeout(f, 0));

export class Mazmorra {
  static async crear(opciones, o = {}) { const m = new Mazmorra(opciones.espacios ? opciones : generarPlano(opciones), o); await m._construir(o.alAvanzar || (() => {})); return m; }
  constructor(plano, o) {
    this.plano = plano; this.o = o; this.estilo = estiloDe(plano); this.densidad = this.estilo.densidad;
    this.origen = new THREE.Vector3(o.origen ? o.origen.x : 0, o.origen ? o.origen.y : 0, o.origen ? o.origen.z : 0);
    // lo más alto y lo más bajo: una catedral puede pasar por encima del primer piso
    const techo = plano.espacios.reduce((m, e) => Math.max(m, e.alto - e.piso * ALTO_PISO), 11);
    if (o.centrar) { this.origen.x = Math.round(this.origen.x - plano.ancho / 2); this.origen.z = Math.round(this.origen.z - plano.largo / 2); this.origen.y -= techo; }
    this.rej = new Rejilla(plano); this.grupo = new THREE.Group(); this.grupo.name = 'mazmorra'; this.grupo.position.copy(this.origen);
    this.llaves = new Set(); this.sala = -1; this.descubiertas = new Set(); this.oyentes = new Set(); this.stats = {};
    this.min = new THREE.Vector3(this.origen.x, this.origen.y - (plano.pisos - 1) * ALTO_PISO - 11, this.origen.z);
    this.max = new THREE.Vector3(this.origen.x + plano.ancho, this.origen.y + techo, this.origen.z + plano.largo);
  }
  contiene(p, margen = 0) { return p.x > this.min.x - margen && p.x < this.max.x + margen && p.y > this.min.y - margen && p.y < this.max.y + margen && p.z > this.min.z - margen && p.z < this.max.z + margen; }
  alLocal(p) { return { x: p.x - this.origen.x, y: p.y - this.origen.y, z: p.z - this.origen.z }; }
  // Punto del plano ({ x, z, piso, y? }) en el mundo, a la altura del suelo
  punto(p) { return new THREE.Vector3(p.x + this.origen.x, this.origen.y - (p.piso || 0) * ALTO_PISO + (p.y || 0), p.z + this.origen.z); }
  alEvento(fn) { this.oyentes.add(fn); return () => this.oyentes.delete(fn); }
  _avisar(e) { for (const f of this.oyentes) f(e); }

  async _construir(avance) {
    const { rej, plano, estilo } = this, t0 = performance.now(), nivel = this.o.calidad || 'media';
    ponerObstaculos(rej); this.cofres = plano.puntos.cofres.map(c => ({ ...c, abierto: false, giro: 0 }));
    this.luz = new LuzHorneada(rej, estilo);
    const { partes, rects } = levantarSuperficies(rej); avance(0.05); await soltarHilo();
    const medida = repartir(rects), t1 = performance.now();
    const h = await this._hornear(rects, medida, f => avance(0.05 + f * 0.6)), t2 = performance.now();
    const tex = d => { const t = new THREE.DataTexture(d, h.ancho, h.alto); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    this.mat = new Materiales(estilo, { relieve: nivel !== 'baja' });
    this.mat.comunes.uOrigen.value.copy(this.origen); this.mat.comunes.uLuz.value = tex(h.color); this.mat.comunes.uDir.value = tex(h.dir);
    const muebles = amueblarMallas(rej, estilo); avance(0.7); await soltarHilo();
    this.salas = []; let tri = 0; const pausa = crearPausa();
    for (const e of plano.espacios) {
      const g = new THREE.Group(), p = partes[e.id], clase = this.mat.porClase[e.tipo === 'sala' ? 'sala' : 'pasillo']; p.cerrar(medida); g.name = e.nombre + ' ' + e.id;
      const poner = (geo, mat, nombre) => { if (!geo) return; const m = new THREE.Mesh(geo, mat); m.name = nombre; m.matrixAutoUpdate = false; m.frustumCulled = true; g.add(m); tri += geo.index.count / 3; };
      for (const k of ['pared', 'suelo', 'techo']) poner(this._geometria(p[k]), clase[k], k);
      poner(this._geometria(muebles[e.id].piedra, e), this.mat.piedra, 'piedra');
      poner(this._geometria(muebles[e.id].pintado, e), this.mat.pintado, 'muebles');
      if (muebles[e.id].oro.n) { poner(this._geometria(muebles[e.id].oro, e), this.mat.oro, 'tesoro'); if (muebles[e.id].brillos.length) g.add(crearDestellos(muebles[e.id].brillos, this.mat.comunes)); }
      if (e.rol === 'catedral') this._ventanales(e, g, muebles[e.id].cristal, poner, nivel);
      g.visible = false; this.grupo.add(g); this.salas.push(g);
      await pausa(() => avance(0.7 + 0.25 * e.id / plano.espacios.length));
    }
    this.llamas = crearLlamas(this.luz.luces, this.mat.comunes); this.grupo.add(this.llamas);
    this._puertas(); this._cofres(); this._portal();
    rej.huecos();
    this.stats = { salas: plano.espacios.filter(e => e.tipo === 'sala').length, espacios: plano.espacios.length, triangulos: Math.round(tri), luces: this.luz.luces.length, texturaLuz: h.ancho + '×' + h.alto, msLuz: Math.round(t2 - t1), ms: Math.round(performance.now() - t0) };
    avance(1);
  }
  // La luz se calcula en workers (sin parar la imagen); si no se puede, aquí mismo a ratos
  async _hornear(rects, medida, alAvanzar) {
    const n = Math.max(1, Math.min(4, ((globalThis.navigator && navigator.hardwareConcurrency) || 2) - 1)), hilos = [], f = new Float32Array(n);
    try {
      const partes = await Promise.all(Array.from({ length: n }, (_, parte) => new Promise((bien, mal) => {
        const w = new Worker(new URL('./luz-worker.js', import.meta.url), { type: 'module' }); hilos.push(w);
        w.onerror = e => mal(new Error(e.message || 'worker'));
        w.onmessage = ({ data }) => { if (data.error) mal(new Error(data.error)); else if (data.color) bien(data); else { f[parte] = data.avance; alAvanzar(f.reduce((a, b) => a + b) / n); } };
        w.postMessage({ plano: this.plano, parte, partes: n });
      })));
      const { ancho, alto } = medida, a = partes[0], c0 = new Uint32Array(a.color.buffer), d0 = new Uint32Array(a.dir.buffer);
      for (const q of partes.slice(1)) { const c = new Uint32Array(q.color.buffer), d = new Uint32Array(q.dir.buffer); for (let i = 0; i < c.length; i++) if (c[i]) { c0[i] = c[i]; d0[i] = d[i]; } }
      return { ancho, alto, color: a.color, dir: a.dir };
    } catch (e) { console.warn('[mazmorra] la luz se calcula sin worker:', e.message); return hornear(this.luz, rects, medida, { alAvanzar }); } finally { for (const w of hilos) w.terminate(); }
  }
  _geometria(m, e) {
    if (!m.idx.length) return null;
    const g = new THREE.BufferGeometry(), n = m.pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(m.uv, 2));
    const nor = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(m.nor[i * 3 + k] * 127); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    if (m.tinte) {
      const { luz, dir } = this._luzVertices(m, e); g.setAttribute('aTinte', new THREE.Float32BufferAttribute(m.tinte, 4)); if (m.mat.some(v => v)) g.setAttribute('aMat', new THREE.Float32BufferAttribute(m.mat, 1)); g.setAttribute('aLuz', new THREE.BufferAttribute(luz, 3)); g.setAttribute('aDir', new THREE.BufferAttribute(dir, 4, true));
    } else g.setAttribute('uvLuz', new THREE.Float32BufferAttribute(m.luz, 2));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(m.idx, 1) : new THREE.Uint16BufferAttribute(m.idx, 1)); g.computeBoundingSphere(); return g;
  }
  // Luz de cada vértice de los muebles, con las sombras de lo que tienen delante
  _luzVertices(m, e) {
    const n = m.pos.length / 3, luz = new Float32Array(n * 3), dir = new Int8Array(n * 4), o = new Float64Array(6), amb = this.luz.ambiente[e.id], ya = new Map();
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], [a, b, c] = [m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]];
      const cl = `${Math.round(x * 20)},${Math.round(y * 20)},${Math.round(z * 20)},${Math.round(a * 3)},${Math.round(b * 3)},${Math.round(c * 3)}`; let q = ya.get(cl);
      if (!q) {
        // los vértices pegados al muro o al suelo se miran un poco más afuera, o quedarían dentro de la piedra
        const s = this.rej.celda(x + a * 0.12, y + b * 0.12, z + c * 0.12, 0.6), su = s ? s.suelo + 0.08 : y; this.luz.en(x + a * 0.12, Math.max(su, y + b * 0.12), z + c * 0.12, a, b, c, o);
        const k = (0.7 + 0.3 * b) * (0.6 + 0.4 * Math.min(1, Math.max(0, (y - su + 0.1) / 0.8))); q = [o[0] + amb[0] * k, o[1] + amb[1] * k, o[2] + amb[2] * k, o[3], o[4], o[5]]; const f = suavizar(q[0], q[1], q[2]); q[0] *= f; q[1] *= f; q[2] *= f; ya.set(cl, q);
      }
      luz.set([q[0], q[1], q[2]], i * 3); dir.set([q[3] * 127, q[4] * 127, q[5] * 127, 0], i * 4);
    }
    return { luz, dir };
  }

  // Vidrieras de la catedral: cristal, resplandor y, en las que les da el sol, el haz de luz y su mancha en el suelo
  _ventanales(e, g, cristal, poner, nivel) {
    const V = this.vidrieras || (this.vidrieras = new Vidrieras(this.mat.comunes, this.estilo, { lado: nivel === 'baja' ? 512 : 1024 })), y0 = -e.piso * ALTO_PISO, c = this.estilo.colores.cristal, lista = [];
    poner(this._geometria(cristal, e), V.cristal, 'cristal');
    const altar = (e.desniveles || []).map(d => d.rect), pisa = (x, z) => altar.some(q => x > q[0] - 0.5 && x < q[2] + 0.5 && z > q[1] - 0.5 && z < q[3] + 0.5);
    for (const o of this.plano.objetos) {
      if (o.e !== e.id || (o.t !== 'vidriera' && o.t !== 'roseton')) continue;
      const rosa = o.t === 'roseton', a = o.r * Math.PI / 180, inc = rosa ? 0.72 : 1.1, sol = [Math.sin(a) * Math.cos(inc), -Math.sin(inc), Math.cos(a) * Math.cos(inc)], alto = rosa ? o.radio * 2 : o.h + o.f, y = y0 + o.y - (rosa ? o.radio : 0);
      const v = { x: o.x, y, z: o.z, r: o.r, a: rosa ? o.radio : o.a, alto, trozo: rosa ? TROZO_ROSETON : trozoVentana(o.v), sol: null, rosa }; lista.push(v);
      if (rosa ? o.floja : o.sinLuz || o.r >= 180) continue; const t = (y + alto / 2 - y0) / -sol[1]; v.sol = sol; v.fuerza = rosa ? 2.2 : 3.2; v.caeMal = pisa(o.x + sol[0] * t, o.z + sol[2] * t);
    }
    const con = lista.filter(v => v.sol); e.sol = (con.find(v => !v.rosa) || con[0] || { sol: [0, -1, 0] }).sol;
    g.add(crearHaces(con.map(v => { const n = v.r * Math.PI / 180; return { x: v.x + Math.sin(n) * 0.3, y: v.y, z: v.z + Math.cos(n) * 0.3, dx: v.sol[0], dy: v.sol[1], dz: v.sol[2], ancho: v.a * 0.8, alto: v.alto * 0.86, largo: (v.y - y0 + v.alto * 0.4) / -v.sol[1], color: c.map(q => q * (v.rosa ? 0.026 : 0.042)) }; }), this.mat.comunes));
    g.add(V.resplandores(lista)); const m = V.manchas(con.filter(v => !v.caeMal), y0); if (m.geometry.index && m.geometry.index.count) g.add(m);
  }

  fotosListas() { return this.mat.listas(); }
  texturas() { return [...this.mat.fotos, ...(this.vidrieras ? [this.vidrieras.textura] : []), this.mat.comunes.uLuz.value, this.mat.comunes.uDir.value]; }

  // --- piezas que se mueven ---
  _suelta(taller, espacio, material) { // malla aparte, con su propio giro
    const g = this._geometria(taller, espacio); if (!g) return null;
    return new THREE.Mesh(g, material);
  }
  _puertas() {
    for (const p of this.rej.puertas) {
      if (p.tipo === 'arco') continue;
      const [dx, dz] = p.eje === 'x' ? [1, 0] : [0, 1], e = (this.rej.celda(p.x - dx, p.y + 0.3, p.z - dz) || this.rej.celda(p.x, p.y + 0.3, p.z)).e, giro = dx ? 90 : 0; p.giro = 0; p.mallas = [];
      const alto = x => 2.02 + 0.93 * Math.sqrt(Math.max(0, 1 - (x / 1.5) ** 2));
      if (p.tipo === 'reja') {
        const T = new Taller(); T.en(p.x, p.y, p.z, giro); T.de(HIERRO);
        for (let k = -6; k <= 6; k++) { const x = k * 0.22; T.palo(x, 0.02, 0, x, alto(x) - 0.02, 0, 0.028, 6); } for (const y of [0.35, 1.15, 1.95]) T.caja(0, y, 0, 2.9, 0.07, 0.05); T.de([0.34, 0.21, 0.07, 0.9, 2]); T.caja(0, 1.02, 0.02, 0.3, 0.34, 0.1, 0.03);
        const m = this._suelta(T, e, this.mat.pintado); p.mallas.push({ m, tipo: 'sube' }); this.grupo.add(m);
      } else for (const s of [-1, 1]) {
        // cada hoja se modela junto a su bisagra para que gire en su sitio
        const T = new Taller(); T.en(p.x, p.y, p.z, giro);
        for (let k = 0; k < 5; k++) { // tablas con el canto de arriba siguiendo el arco
          const x0 = s * (k * 0.3 + 0.006), x1 = s * (k * 0.3 + 0.296), h0 = alto(Math.abs(x0)), h1 = alto(Math.min(1.5, Math.abs(x1))), g = 0.045 - (k % 2) * 0.006; T.de(MADERA.map((v, i) => (i < 3 ? v * (0.85 + ((k * 7 + s + 9) % 5) * 0.08) : v))); T.veta = 1; T.des = k * 0.37 + (s > 0 ? 1.7 : 0);
          for (const z of [g, -g]) T.cara([[x0, 0.02, z], [x1, 0.02, z], [x1, h1, z], [x0, h0, z]], [0, 0, Math.sign(z)]);
          if (!k) T.cara([[x0, 0.02, g], [x0, 0.02, -g], [x0, h0, -g], [x0, h0, g]], [-s, 0, 0]); if (k === 4) T.cara([[x1, 0.02, g], [x1, 0.02, -g], [x1, h1, -g], [x1, h1, g]], [s, 0, 0]);
        }
        T.veta = 0;
        T.de(HIERRO); for (const y of [0.4, 1.75]) T.caja(s * 0.76, y, 0, 1.38, 0.11, 0.115); T.torno([[0.02, 0], [0.09, 0.02], [0.09, 0.05], [0.02, 0.06]].map(([r, y]) => [r, y + 1.05]), 8, { x: s * 0.2, z: 0.08 }); T.torno([[0.02, 0], [0.09, 0.02], [0.09, 0.05], [0.02, 0.06]].map(([r, y]) => [r, y + 1.05]), 8, { x: s * 0.2, z: -0.08 });
        const m = this._suelta(T, e, this.mat.pintado), b = new THREE.Vector3(p.x + (dx ? 0 : s * 1.48), p.y, p.z + (dx ? -s * 1.48 : 0)), g = new THREE.Group(); g.position.copy(b); m.position.set(-b.x, -b.y, -b.z); g.add(m); this.grupo.add(g); p.mallas.push({ m: g, tipo: 'gira', s });
      }
      p.espacios = [this.rej.celda(p.x - dx, p.y + 0.3, p.z - dz), this.rej.celda(p.x + dx, p.y + 0.3, p.z + dz)].filter(Boolean).map(c => c.e.id);
    }
  }
  _cofres() {
    for (const c of this.cofres) {
      const y = -c.piso * ALTO_PISO + c.y, e = this.plano.espacios[c.e], T = new Taller(), M = c.rico ? [0.24, 0.06, 0.035, 0.2, 1] : MADERA, dorado = c.rico || c.llave, F = dorado ? [1, 0.6, 0.17, 0.8, 2] : HIERRO, Z = dorado ? new Taller() : T, tabla = k => M.map((v, i) => (i < 3 ? v * [0.82, 1.08, 0.94][k] : v));
      T.en(c.x, y, c.z, c.r); for (let k = 0; k < 3; k++) { T.de(tabla(k)); for (const s of [-1, 1]) { T.caja(0, k * 0.14, s * 0.27, 1, 0.137, 0.06, 0.006); T.caja(s * 0.47, k * 0.14, 0, 0.06, 0.137, 0.5, 0.006); } } T.de(M); T.caja(0, 0, 0, 0.96, 0.08, 0.56); if (dorado) Z.en(c.x, y, c.z, c.r); Z.de(F); for (const s of [-1, 1]) { for (const x of [-0.42, 0, 0.42]) Z.caja(x, 0, s * 0.287, 0.08, 0.38, 0.05, 0.004); Z.caja(0, 0.37, s * 0.287, 1.02, 0.052, 0.054, 0.008); Z.caja(s * 0.485, 0.37, 0, 0.054, 0.052, 0.6, 0.008); }
      const base = this._suelta(T, e, this.mat.pintado); this.grupo.add(base); if (dorado) base.add(this._suelta(Z, e, this.mat.oro));
      // lo de dentro solo se dibuja con la tapa abierta
      const O = new Taller(); O.en(c.x, y, c.z, c.r); const brillos = contenidoCofre(O, azar(Math.round(c.x * 31 + c.z * 7)), !!c.rico).map(q => O._v(...q)); c.dentro = this._suelta(O, e, this.mat.oro); c.dentro.add(crearDestellos(brillos, this.mat.comunes)); c.dentro.visible = c.abierto; base.add(c.dentro);
      const U = new Taller(), W = dorado ? new Taller() : U; W.en(c.x, y, c.z, c.r); W.de(F); U.en(c.x, y, c.z, c.r); U.de(M); const n = 6; for (let k = 0; k < n; k++) { U.des = k * 0.31; const a = Math.PI * k / n, b = Math.PI * (k + 1) / n, P = t => [0.31 * Math.cos(t), 0.43 + 0.2 * Math.sin(t)], [z0, y0] = P(a), [z1, y1] = P(b), m = (a + b) / 2; U.de(tabla(k % 3)); U.cara([[-0.5, y0, z0], [0.5, y0, z0], [0.5, y1, z1], [-0.5, y1, z1]], [0, Math.sin(m), Math.cos(m)]); W.de(F); for (const x of [-0.42, 0, 0.42]) W.cara([[x - 0.045, y0 + 0.012, z0 * 1.03], [x + 0.045, y0 + 0.012, z0 * 1.03], [x + 0.045, y1 + 0.012, z1 * 1.03], [x - 0.045, y1 + 0.012, z1 * 1.03]], [0, Math.sin(m), Math.cos(m)]); }
      U.de(M); for (const s of [-1, 1]) U.cara(Array.from({ length: n + 1 }, (_, k) => { const t = Math.PI * k / n; return [s * 0.5, 0.43 + 0.2 * Math.sin(t), 0.31 * Math.cos(t)]; }), [s, 0, 0]); U.de(M.map((q, i) => i < 3 ? q * 0.7 : q)); for (let k = 0; k < n; k++) { const P = t => [0.29 * Math.cos(t), 0.43 + 0.18 * Math.sin(t)], a = Math.PI * k / n, b = Math.PI * (k + 1) / n, m = (a + b) / 2, [z0, y0] = P(a), [z1, y1] = P(b); U.cara([[-0.49, y0, z0], [0.49, y0, z0], [0.49, y1, z1], [-0.49, y1, z1]], [0, -Math.sin(m), -Math.cos(m)]); } // por dentro
      for (const s of [-1, 1]) U.cara(Array.from({ length: n + 1 }, (_, k) => { const t = Math.PI * k / n; return [s * 0.49, 0.43 + 0.18 * Math.sin(t), 0.29 * Math.cos(t)]; }), [-s, 0, 0]);
      W.de(F); W.caja(0, 0.34, 0.315, 0.16, 0.2, 0.05, 0.012); W.sub(0, 0.4, 0.342, Math.PI / 2, 0, 0); W.torno([[0.026, 0], [0.026, 0.006], [0.012, 0.006], [0.012, 0.002]], 10); W.suelta();
      const a = c.r * Math.PI / 180, b = new THREE.Vector3(c.x - Math.sin(a) * 0.3, y + 0.43, c.z - Math.cos(a) * 0.3), m = this._suelta(U, e, this.mat.pintado), g = new THREE.Group(); if (dorado) m.add(this._suelta(W, e, this.mat.oro)); g.position.copy(b); m.position.copy(b).negate(); g.add(m); this.grupo.add(g);
      c.tapa = g; c.eje = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)); c.mallas = [base, g];
    }
  }
  _portal() { // el hueco luminoso por el que se sale
    const p = this.plano.objetos.find(o => o.t === 'portal'); if (!p) return;
    const y = -this.plano.espacios[p.e].piso * ALTO_PISO, m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTiempo: this.mat.comunes.uTiempo, uColor: { value: new THREE.Vector3(...this.estilo.colores.portal) }, uFuerza: { value: 1 } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; varying vec2 v; uniform float uTiempo, uFuerza; uniform vec3 uColor;
void main(){ vec2 p = (v - 0.5) * vec2(2.1, 3.3); float t = uTiempo, q = length(p * vec2(1.0, 0.7)), a = atan(p.y, p.x);
float o = 0.5 + 0.5 * sin(a * 3.0 - q * 9.0 + t * 1.6) * cos(a * 2.0 + q * 5.0 - t); float arco = p.y > 0.65 ? length(vec2(p.x, p.y - 0.65) / vec2(1.05, 1.0)) : abs(p.x) / 1.05;
gl_FragColor = vec4(uColor * (0.12 + 0.5 * o * o) * smoothstep(1.0, 0.7, arco) * 0.8 * uFuerza, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    m.position.set(p.x, y + 1.65, p.z); m.rotation.y = (p.r || 0) * Math.PI / 180; m.renderOrder = 4; this.grupo.add(m); this.portal = { malla: m, x: p.x, y, z: p.z, r: p.r || 0, e: p.e };
  }

  // --- cada fotograma ---
  // `jugador`: posición de los pies ({ x, y, z } en el mundo). Abre las puertas de madera al acercarse y decide qué se dibuja.
  actualizar(dt, camara, jugador) {
    const u = this.mat.comunes; u.uTiempo.value = (u.uTiempo.value + dt) % 1000;
    camara.updateMatrixWorld(); const ojo = camara.getWorldPosition(this._ojo || (this._ojo = new THREE.Vector3())).sub(this.origen); u.uOjo.value.copy(ojo);
    const yo = jugador ? this.alLocal(jugador) : { x: ojo.x, y: ojo.y - 1.6, z: ojo.z };
    if (this.farol !== false) u.uFarolPos.value.set(yo.x, yo.y + 1.5, yo.z); else u.uFarolPos.value.set(0, -999, 0);
    for (const p of this.rej.puertas) {
      if (!p.mallas) continue;
      const d = Math.hypot(p.x - yo.x, p.z - yo.z), aqui = Math.abs(p.y - yo.y) < 2.5;
      if (p.tipo === 'hoja' && aqui && !p.fija) { if (d < 2.4) { if (!p.abierta) { p.abierta = true; p.sentido = (p.eje === 'x' ? p.x - yo.x : p.z - yo.z) > 0 ? 1 : -1; this._avisar({ tipo: 'puerta', puerta: p }); } } else if (d > 7) p.abierta = false; }
      const obj = p.abierta ? 1 : 0; if (p.giro === obj) continue;
      p.giro += Math.sign(obj - p.giro) * Math.min(Math.abs(obj - p.giro), dt * (p.tipo === 'reja' ? 0.7 : 1.9)); const s = p.giro * p.giro * (3 - 2 * p.giro);
      for (const q of p.mallas) q.tipo === 'sube' ? (q.m.position.y = s * 2.75) : (q.m.rotation.y = s * 1.75 * q.s * (p.sentido || 1) * (p.eje === 'x' ? -1 : 1));
    }
    // sitio al que volver si se cae a un pozo: donde estaba hace un momento, pisando firme
    this._tSeguro = (this._tSeguro || 0) - dt; const pie = this._tSeguro <= 0 && this.rej.celda(yo.x, yo.y + 0.2, yo.z, 0.4);
    if (pie && yo.y - pie.suelo < 0.3 && !this._pozo(pie) && this.rej.pisos[pie.p].puerta[pie.k] < 0) { this._tSeguro = 0.6; this._seguros = [...(this._seguros || []).slice(-2), { x: yo.x, y: yo.y, z: yo.z }]; }
    for (const c of this.cofres) if (c.abierto && c.giro < 1) { c.dentro.visible = true; c.giro = Math.min(1, c.giro + dt * 1.6); c.tapa.quaternion.setFromAxisAngle(c.eje, -1.9 * (1 - (1 - c.giro) ** 3)); }
    this._ver(camara, ojo, yo);
  }
  _pozo(c) { return !!(c.e.desniveles || []).length && c.suelo < -c.e.piso * ALTO_PISO - 2; }
  // Si el cuerpo ha caído al fondo de un pozo, devuelve el último sitio firme (en el mundo) para llevarlo allí; si no, null
  rescate(pos) {
    const p = this.alLocal(pos), c = this.rej.celda(p.x, p.y + 0.2, p.z); if (!c || !this._pozo(c) || p.y - c.suelo > 0.5) return null;
    const s = (this._seguros || [])[0] || this.alLocal(this.punto(this.plano.puntos.inicio)); return new THREE.Vector3(s.x + this.origen.x, s.y + this.origen.y + 0.05, s.z + this.origen.z);
  }
  _ver(camara, ojo, yo) {
    const c = this.rej.celda(ojo.x, ojo.y, ojo.z, 0.4) || this.rej.celda(yo.x, yo.y + 0.5, yo.z);
    const suya = this.rej.celda(yo.x, yo.y + 0.3, yo.z); if (suya && suya.e.id !== this.salaJugador) { this.salaJugador = suya.e.id; const nueva = !this.descubiertas.has(suya.e.id); this.descubiertas.add(suya.e.id); this._avisar({ tipo: 'sala', espacio: suya.e, nueva }); }
    if (!c) return; this.sala = c.e.id; if (this.vidrieras && c.e.sol) this.vidrieras.uniforms.uSol.value.set(...c.e.sol);
    // en una nave de 80 m la niebla de un pasillo lo taparía todo: se aclara al entrar
    const u = this.mat.comunes.uDensidad, meta = this.estilo.densidad * (c.e.rol === 'catedral' ? 0.42 : 1); u.value += (meta - u.value) * (this._vista ? 0.06 : 1); this._vista = true; this.densidad = u.value;
    const m = this._m || (this._m = new THREE.Matrix4()); m.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse).multiply(this.grupo.matrixWorld); const e = m.elements;
    const vis = this.vistas = this.rej.visibles(c.e.id, (x, y, z) => [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[3] * x + e[7] * y + e[11] * z + e[15]]);
    if (suya) vis.add(suya.e.id);
    for (let i = 0; i < this.salas.length; i++) this.salas[i].visible = vis.has(i);
    for (const p of this.rej.puertas) if (p.mallas) { const v = p.espacios.some(i => vis.has(i)); for (const q of p.mallas) q.m.visible = v; }
    for (const q of this.cofres) for (const g of q.mallas) g.visible = vis.has(q.e);
    if (this.portal) { // pegada a la pared, una cámara en tercera persona queda detrás: vista a través de él, la sala entera saldría blanca
      const q = this.portal, a = q.r * Math.PI / 180, d = (ojo.x - q.x) * Math.sin(a) + (ojo.z - q.z) * Math.cos(a), f = Math.max(0, Math.min(1, (d - 0.3) / 1.7));
      q.malla.material.uniforms.uFuerza.value = f; q.malla.visible = f > 0 && vis.has(q.e);
    }
  }
  // Lo que se puede usar al lado: { tipo: 'cofre' | 'reja' | 'salida', … } o null
  cerca(pos, alcance = 1.9) {
    const p = this.alLocal(pos); let mejor = null, md = alcance;
    const mirar = (tipo, q, x, y, z, m = 0) => { const d = Math.hypot(x - p.x, z - p.z) - m; if (Math.abs(y - p.y) < 1.6 && d < md) { md = d; mejor = { tipo, ...q }; } };
    for (const c of this.cofres) if (!c.abierto) mirar('cofre', { cofre: c }, c.x, -c.piso * ALTO_PISO + c.y, c.z);
    for (const d of this.rej.puertas) if (d.tipo === 'reja' && !d.abierta) mirar('reja', { puerta: d, conLlave: this.llaves.has(d.llave) }, d.x, d.y, d.z, 0.6);
    if (this.portal) mirar('salida', {}, this.portal.x, this.portal.y, this.portal.z);
    return mejor;
  }
  abrirCofre(c) { if (c.abierto) return null; c.abierto = true; if (c.llave) this.llaves.add(c.llave); const r = { llave: c.llave || null, rico: !!c.rico }; this._avisar({ tipo: 'cofre', cofre: c, ...r }); return r; }
  abrirPuerta(p) { if (p.llave && !this.llaves.has(p.llave)) return false; p.abierta = true; this._avisar({ tipo: 'puerta', puerta: p }); return true; }
  // Luz que llega a un punto del mundo: sirve para iluminar a los personajes. { color, dir, ambiente }
  luzEn(pos) {
    const p = this.alLocal(pos), o = this._o || (this._o = new Float64Array(6)), r = this._r || (this._r = { color: new THREE.Color(), dir: new THREE.Vector3(), ambiente: new THREE.Color() });
    this.luz.en(p.x, p.y, p.z, 0, 0, 0, o); r.color.setRGB(o[0], o[1], o[2]); r.dir.set(o[3], o[4], o[5]); if (r.dir.lengthSq() < 1e-4) r.dir.set(0, 1, 0); r.dir.normalize();
    const c = this.rej.celda(p.x, p.y, p.z); r.ambiente.setRGB(...(c ? this.luz.ambiente[c.e.id] : this.estilo.ambiente)); return r;
  }

  // --- choques, en coordenadas del mundo (la misma forma que MundoSDK) ---
  resolverCapsula(pos, vel, o) { const l = this.alLocal(pos), r = this.rej.resolver(l, vel, o); pos.x = l.x + this.origen.x; pos.y = l.y + this.origen.y; pos.z = l.z + this.origen.z; return { enSuelo: r.enSuelo, choco: r.choco, impulso: 0, suelo: this._suelo(r.suelo, pos) }; }
  alturaSueloBajo(x, y, z, radio, paso) { return this._suelo(this.rej.suelo(x - this.origen.x, y - this.origen.y, z - this.origen.z, paso), { x, y, z }); }
  _suelo(s, pos) {
    const b = { superficie: 'adoquin', nombreSuperficie: 'Piedra', grip: 1, rodadura: 1, sonido: 'piedra', colorPolvo: '#8a8580', enAgua: false, profundidadAgua: 0, pendiente: 0, pendienteGrados: 0, normal: { x: 0, y: 1, z: 0 }, enCueva: false, soporte: null, interior: this };
    if (!s) return { ...b, altura: pos.y, yTecho: pos.y + 4 };
    return { ...b, altura: s.altura + this.origen.y, yTecho: s.techo + this.origen.y, espacio: s.espacio };
  }
  raycast(o, d, max = 60) { const l = this.alLocal(o), n = Math.hypot(d.x, d.y, d.z) || 1, r = this.rej.rayo(l.x, l.y, l.z, d.x / n, d.y / n, d.z / n, max); if (!r) return null; return { distancia: r.t, punto: { x: o.x + d.x / n * r.t, y: o.y + d.y / n * r.t, z: o.z + d.z / n * r.t }, normal: { x: r.nx, y: r.ny, z: r.nz }, tipo: 'mazmorra', superficie: 'piedra', elementoId: null }; }
  // Camino andando entre dos puntos del mundo, por pasillos y escaleras: lista de { x, y, z } o null
  ruta(a, b, o) { const r = this.rej.ruta(this.alLocal(a), this.alLocal(b), o); return r && r.map(p => ({ x: p.x + this.origen.x, y: p.y + this.origen.y, z: p.z + this.origen.z })); }

  destruir() { this.grupo.traverse(m => { if (m.geometry) m.geometry.dispose(); }); this.mat.soltar(); if (this.vidrieras) this.vidrieras.soltar(); this.mat.comunes.uLuz.value.dispose(); this.mat.comunes.uDir.value.dispose(); this.llamas.material.dispose(); this.grupo.traverse(m => { if ((m.name === 'mazmorra-haces' || m.name === 'mazmorra-destellos')) m.material.dispose(); }); if (this.portal) this.portal.malla.material.dispose(); this.grupo.removeFromParent(); }
}
