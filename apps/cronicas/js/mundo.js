// Mundo del Modo Aventura: localiza los POIs del Blueprint «Crónicas del Umbral Roto» y añade la capa jugable
// (puzles de los 3 Sellos, hogueras, cofres, barreras rúnicas, arena del jefe y cristales de enlace).
// Todo lo que crea vive en un grupo propio y se libera en destruir().
import { MAPAS } from './regiones.js';
import * as THREE from 'three';
import {
  girarTotem, cadenaTotems, iniciarResonancia, golpearCristal, actualizarResonancia, encenderBrasero, ganarEsencia,
  encenderAntorcha, actualizarAgujas, N_ANTORCHAS
} from './estado.js';
import { selloAbierto, DORMIDO } from './historia.js';
import { puertaAbierta } from './gremios.js';
import { PEBETEROS } from './jefes.js';

import { COTOS, ZONAS_COTO } from './cotos.js';

export const REGIONES = [
  ...ZONAS_COTO, // los cotos de caza (cotos.js)
  { id: 'cumbre', nombre: 'Cumbre del Umbral', sub: 'Donde el cielo se quiebra', x: 0, z: -190, r: 80 },
  { id: 'bastion', nombre: 'Bastión de las Ruinas Caídas', sub: 'Juramentos de fuego olvidados', x: -150, z: -150, r: 82 },
  { id: 'cascada', nombre: 'Cuenca de la Cascada Esmeralda', sub: 'El agua aún recuerda las canciones', x: 170, z: -50, r: 92 },
  { id: 'bosque', nombre: 'Bosque de los Monolitos', sub: 'Los tótems guardan la luz primera', x: -180, z: 15, r: 88 },
  { id: 'cubil', nombre: 'Cubil de Brasa', sub: 'La ceniza aún está tibia', x: 178, z: 188, r: 30 },
  { id: 'agujas', nombre: 'Desfiladero de las Agujas', sub: 'El viento guarda lo que el fuego olvidó', x: 174, z: 111, r: 62 },
  // rincones de las hogueras apagadas (doce.js)
  { id: 'linde', nombre: 'La Linde del Sur', sub: 'Donde acaban los caminos', x: -150, z: 190, r: 58 },
  { id: 'piedras', nombre: 'Las Piedras Calladas', sub: 'Aún se saben la canción', x: -228, z: -88, r: 40 },
  { id: 'levante', nombre: 'Vega de Levante', sub: 'Las luces bailan sin nadie', x: 226, z: 24, r: 34 },
  { id: 'canada', nombre: 'La Cañada del Viento', sub: 'Por aquí pasaba el fuego', x: 106, z: -178, r: 50 },
  { id: 'brecha', nombre: 'La Brecha Sombría', sub: 'Nadie quiso esta guardia', x: -100, z: -226, r: 40 },
  { id: 'valle', nombre: 'Bastión del Valle', sub: 'Último refugio de los Guardianes', x: 0, z: 110, r: 140 }
];

const HOGUERAS = [
  ['hoguera_aldea', 'Hoguera de la Ciudadela'], ['hoguera_bosque', 'Hoguera del Bosque'],
  ['hoguera_cascada', 'Hoguera de la Cascada'], ['hoguera_bastion', 'Hoguera del Bastión'], ['hoguera_cumbre', 'Hoguera del Arco'],
  ['hoguera_ermitano', 'Hoguera del Ermitaño'],
  ...Object.values(COTOS).map(c => [c.puesto, `Hoguera ${c.nombre.startsWith('El ') ? 'd' + c.nombre.toLowerCase().slice(0, 2) + c.nombre.slice(2) : 'de ' + c.nombre}`]) // las de los cotos: no cuentan entre las doce
];

const RELIQUIAS = {
  reclamo: { nombre: 'Reclamo de Cantalba', desc: '+15 de estamina máxima' },
  cuerno_guardia: { nombre: 'Cuerno de la Guardia', desc: '+15 de vida máxima' },
  ganzua: { nombre: 'Ganzúa de Marina', desc: '+15 de esencia máxima' },
  prisma: { nombre: 'Prisma de Violante', desc: 'Las habilidades hacen un 6 % más de daño' },
  corazon: { nombre: 'Corazón de Granito', desc: '+25 de vida máxima' },
  aliento: { nombre: 'Aliento del Viento', desc: '+25 de estamina máxima' },
  filo: { nombre: 'Filo del Alba', desc: '+20 % de daño' },
  pluma: { nombre: 'Pluma del Halcón', desc: '+1 vial de curación' },
  escama: { nombre: 'Escama de Brasa', desc: 'Recibes un 10 % menos de daño' },
  llama: { nombre: 'Llama de los Doce', desc: '+25 % de daño' },
  savia: { nombre: 'Savia de Raigón', desc: 'Los viales curan un 25 % más' },
  perla: { nombre: 'Perla de Ondina', desc: 'La Lanza Arcana cuesta un 30 % menos de aliento' },
  cuerno: { nombre: 'Cuerno de Gromak', desc: 'La Sobrecarga dura un 40 % más' },
  caliz: { nombre: 'Cáliz de los Doce', desc: '+1 vial de curación' },
  vela: { nombre: 'Vela de Orvan', desc: 'Al caer te levantas con media vida, una vez entre descanso y descanso' }
};

// Braseros del Juramento (Bastión) y Antorchas del Viento (Desfiladero de las Agujas)
const POS_BRASEROS = [[-100, -84], [-141, -126], [-160, -150]]; // el tercero, en el centro del templete
const POS_ANTORCHAS = [[126, 104], [150, 118], [180, 105], [204, 117]];
const COFRE_AGUJAS = { x: 214, z: 111 };
export { RELIQUIAS };

const NOTAS_RES = [0, 2, 4];

export function matStd(c, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8, metalness: 0.1 }, extra || {})); }

export class MundoAventura {
  constructor(o) {
    this.E = o.E; this.esc = o.esc; this.scene = o.scene; this.vfx = o.vfx; this.audio = o.audio; this.sdk = o.sdk || null;
    this.al = o.callbacks || {};
    this.grupo = new THREE.Group(); this.grupo.name = 'aventura-mundo';
    this.scene.add(this.grupo);
    this._mats = [];
    this._v = new THREE.Vector3();
    this.t = 0;
    const m = (c, e) => { const x = matStd(c, e); this._mats.push(x); return x; };
    this.M = {
      hierro: m('#2c2b2a', { metalness: 0.85, roughness: 0.5 }),
      hierroDoble: m('#2c2b2a', { metalness: 0.85, roughness: 0.5, side: THREE.DoubleSide }),
      bronce: m('#8a6a3a', { metalness: 0.9, roughness: 0.35 }),
      piedra: m('#7a7065', { roughness: 0.95 }),
      madera: m('#4a3423', { roughness: 0.85 }),
      oro: m('#d6a64a', { metalness: 1, roughness: 0.3, emissive: new THREE.Color('#3a2200'), emissiveIntensity: 0.4 }),
      runaApagada: m('#4a6a78', { emissive: new THREE.Color('#1b4e66'), emissiveIntensity: 0.6, roughness: 0.3 }),
      runaVerde: m('#b8ff9a', { emissive: new THREE.Color('#7dff6a'), emissiveIntensity: 3, toneMapped: false }),
      cristal: m('#aef3ff', { emissive: new THREE.Color('#2fc6ff'), emissiveIntensity: 1.6, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.92 }),
      enlace: m('#c9f6ff', { emissive: new THREE.Color('#40d8ff'), emissiveIntensity: 3, toneMapped: false })
    };
    this.velos = {}; // cortina rúnica de cada prueba que aún duerme
    this.enlaces = [];
    this._montar();
  }

  // Lo que hay en este mapa (los demás: js/expedicion.js)
  _montar() {
    this._localizar();
    this._crearTotems();
    this._crearResonancia();
    this._crearBraseros();
    this._crearAgujas();
    this._crearCofres(this._cofresDelReino());
    this._crearBarreras();
  }

  alturaEn(x, z) { return this.E.alturaEn(this.esc, x, z); }

  poi(id) {
    const el = (this.esc.elementos || []).find(e => e.props && e.props._bpId === id);
    if (!el) return null;
    return { x: el.x, z: el.z, y: this.alturaEn(el.x, el.z), el };
  }

  _localizar() {
    const p = (id, x, z) => this.poi(id) || { x, z, y: this.alturaEn(x, z) };
    this.spawn = p('inicio', 0, 218);
    this.portal = p('portal_ancestral', 0, -212);
    this.arco = p('arco_titanes', 0, -70);
    this.hogueras = HOGUERAS.map(([id, nombre]) => { const q = this.poi(id); return q && { id, nombre, x: q.x, z: q.z, y: q.y }; }).filter(Boolean);
    this.altarSellos = { bosque: p('santuario_druida', -182, 18), cascada: p('lago_esmeralda', 158, -30), bastion: p('fortaleza_caida', -182, -168) };
    this.cimaY = this.alturaEn(0, -185);
    this.arena = { x: 0, z: -184, r: 27 };
  }

  // ---------------------------------------------------------------------------
  // Puzle 1 — Tótems del bosque
  // ---------------------------------------------------------------------------
  _crearTotems() {
    const ids = ['totem_1', 'totem_2', 'totem_3'];
    const def = [[-204, 0], [-160, 0], [-182, 46]];
    this.nodosTotem = ids.map((id, i) => {
      const q = this.poi(id) || { x: def[i][0], z: def[i][1], y: this.alturaEn(def[i][0], def[i][1]) };
      return new THREE.Vector3(q.x, q.y + 6.2, q.z);
    });
    const alt = this.altarSellos.bosque;
    this.nodosTotem.push(new THREE.Vector3(alt.x, alt.y + 3.2, alt.z));
    this.cabezales = [];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      g.position.copy(this.nodosTotem[i]);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 8, 28), this.M.bronce); aro.rotation.x = Math.PI / 2;
      const prisma = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), i === 0 ? this.M.runaVerde : this.M.runaApagada);
      prisma.scale.set(0.7, 0.7, 2.2);
      const punta = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 6).rotateX(Math.PI / 2), this.M.oro); punta.position.z = 1.15;
      g.add(aro, prisma, punta);
      g.userData = { prisma, yawObj: 0 };
      this.grupo.add(g);
      this.cabezales.push(g);
    }
    this.hacesTotem = [0, 1, 2].map(() => this.vfx.haz('#a8ff7a'));
  }

  // --- Lo que los jefes de los Sellos usan de su prueba (jefes-ia.js) ---
  // Tramos del haz ya completo de los tótems, en planta: [[ax, az, bx, bz], …]
  tramosHaz() { const l = this._recorrido || []; return l.slice(1).map((b, k) => [this.nodosTotem[l[k]].x, this.nodosTotem[l[k]].z, this.nodosTotem[b].x, this.nodosTotem[b].z]); }
  hazListo() { return !(this._hazGastado > 0) && !!this._recorrido && this._recorrido.length === 4; }
  gastarHaz(s) { this._hazGastado = Math.max(this._hazGastado || 0, s); }
  // Franja de luz en el suelo, bajo el haz: por ahí hay que hacer pasar a Raigón. Solo se ve en el combate y con el haz listo
  _actualizarFranja() {
    const ver = this.duelo === 'bosque' && this.hazListo();
    if (ver && !this.franja) {
      const pos = [], uv = [], idx = [], N = 26, A = 1.5;
      for (const [ax, az, bx, bz] of this.tramosHaz()) {
        const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * A, nz = (bx - ax) / l * A, b = pos.length / 3;
        for (let i = 0; i <= N; i++) { const k = i / N, x = ax + (bx - ax) * k, z = az + (bz - az) * k; for (const s of [-1, 0, 1]) { const px = x + nx * s, pz = z + nz * s; pos.push(px, this.alturaEn(px, pz) + 0.16, pz); uv.push(s ? 0 : 1, 0); } if (i < N) for (const q of [0, 1]) { const a = b + i * 3 + q; idx.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); } }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      g.setAttribute('color', new THREE.Float32BufferAttribute(uv.filter((_, i) => i % 2 === 0).flatMap(v => [v, v, v]), 3)); // se apaga hacia los bordes
      this.franja = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#a8ff7a', vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); this.franja.renderOrder = 4; this.grupo.add(this.franja);
    }
    if (this.franja) { this.franja.visible = ver; if (ver) this.franja.material.opacity = 0.6 + 0.2 * Math.sin(this.t * 4); else if (this.duelo !== 'bosque') { this.grupo.remove(this.franja); this.franja.geometry.dispose(); this.franja.material.dispose(); this.franja = null; } }
  }
  // Un cristal suena y un hilo de luz lo une con quien canta, `dur` segundos
  cantar(i, hasta, dur) {
    if (!this.hilos) this.hilos = [0, 1, 2].map(() => ({ h: this.vfx.haz('#8fdcff'), t: 0 }));
    this.cristales[i].brillo = 1; this.audio && this.audio.cristal(NOTAS_RES[i]); this.hilos[i].t = dur; this.hilos[i].h.set(this.cristales[i].m.position, hasta);
  }
  seguirHilos(hasta) { if (this.hilos) this.hilos.forEach((q, i) => { if (q.t > 0) { q.h.set(this.cristales[i].m.position, hasta); if (q.t > 50) this.cristales[i].brillo = Math.max(this.cristales[i].brillo, 0.45); } }); }
  callar() { if (this.hilos) for (const q of this.hilos) { q.t = 0; q.h.ocultar(); } }

  _actualizarTotems(partida, dt) {
    this._actualizarFranja();
    if (this._hazGastado > 0 && (this._hazGastado -= dt) <= 0 && this.duelo === 'bosque') { this.audio && this.audio.carga(); this.al.aviso && this.al.aviso('El haz de los tótems vuelve a brillar', 2.4); }
    const p = partida.totems;
    const cad = selloAbierto(partida, 'bosque') ? cadenaTotems(p) : { recorrido: [] }; // dormidos, sin haz
    this._recorrido = cad.recorrido;
    for (let i = 0; i < 3; i++) {
      const g = this.cabezales[i];
      const obj = this.nodosTotem[p.apunta[i]];
      const yawObj = Math.atan2(obj.x - g.position.x, obj.z - g.position.z);
      let d = ((yawObj - g.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      g.rotation.y += d * (1 - Math.exp(-6 * dt));
      g.position.y = this.nodosTotem[i].y + Math.sin(this.t * 1.6 + i) * 0.12;
      g.userData.prisma.material = cad.recorrido.includes(i) ? this.M.runaVerde : this.M.runaApagada;
    }
    for (let k = 0; k < 3; k++) {
      const a = cad.recorrido[k], b = cad.recorrido[k + 1];
      if (b == null || this._hazGastado > 0) this.hacesTotem[k].ocultar();
      else this.hacesTotem[k].set(this.nodosTotem[a], this.nodosTotem[b]);
    }
  }

  // ---------------------------------------------------------------------------
  // Puzle 2 — Cristales de resonancia de la cascada
  // ---------------------------------------------------------------------------
  _crearResonancia() {
    const def = [[132, -4], [196, -24], [214, -102]];
    this.cristales = ['cristal_1', 'cristal_2', 'cristal_3'].map((id, i) => {
      const q = this.poi(id) || { x: def[i][0], z: def[i][1], y: this.alturaEn(def[i][0], def[i][1]) };
      const mat = this.M.cristal.clone(); this._mats.push(mat);
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), mat);
      m.scale.set(0.8, 1.7, 0.8);
      m.position.set(q.x, q.y + 4.2, q.z);
      this.grupo.add(m);
      return { m, mat, base: m.position.clone(), brillo: 0 };
    });
    const px = 128, pz = -20, py = this.alturaEn(px, pz);
    const g = new THREE.Group(); g.position.set(px, py, pz);
    const fuste = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1.3, 8), this.M.piedra); fuste.position.y = 0.65;
    const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.6, 0.25, 8), this.M.bronce); tapa.position.y = 1.4;
    const gema = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), this.M.enlace); gema.position.y = 1.9;
    g.add(fuste, tapa, gema);
    g.userData.gema = gema;
    this.grupo.add(g);
    this.pedestal = g;
    this.secuenciaDemo = null; // { i, t }
  }

  _mostrarSecuencia(partida) {
    this.secuenciaDemo = { k: 0, t: -0.4, sec: partida.resonancia.secuencia.slice() };
  }

  _actualizarResonancia(partida, dt) {
    const p = partida.resonancia;
    if (this.secuenciaDemo) {
      const s = this.secuenciaDemo;
      s.t += dt;
      if (s.t >= 0.75) {
        s.t = 0;
        if (s.k < s.sec.length) { const i = s.sec[s.k]; this.cristales[i].brillo = 1; this.audio && this.audio.cristal(NOTAS_RES[i]); s.k++; }
        else { this.secuenciaDemo = null; iniciarResonancia(p); this.al.aviso && this.al.aviso('¡Ahora! Dispara la Lanza a los cristales en el mismo orden', 3.5); }
      }
    }
    if (actualizarResonancia(p, dt)) { this.audio && this.audio.error(); this.al.aviso && this.al.aviso('La resonancia se ha disipado… vuelve al pedestal', 3); }
    for (let i = 0; i < 3; i++) {
      const c = this.cristales[i];
      c.brillo = Math.max(0, c.brillo - dt * 1.6);
      c.m.rotation.y += dt * (0.6 + c.brillo * 4);
      c.m.position.y = c.base.y + Math.sin(this.t * 1.3 + i * 2) * 0.25;
      const listo = (p.resuelto && !partida.sellos.cascada ? false : p.resuelto) || (p.activo && p.secuencia.indexOf(i) < p.progreso);
      c.mat.emissive.set(listo ? '#ffc65a' : '#2fc6ff');
      c.mat.emissiveIntensity = 1.4 + c.brillo * 6 + (p.activo ? 0.6 : 0);
    }
    this.pedestal.userData.gema.rotation.y += dt * 2;
    if (this.hilos) for (const q of this.hilos) if (q.t > 0 && (q.t -= dt) <= 0) q.h.ocultar();
  }

  // ---------------------------------------------------------------------------
  // Puzle 3 — Braseros del Juramento
  // ---------------------------------------------------------------------------
  _crearBraseros() {
    this.braseros = POS_BRASEROS.map(([x, z]) => this._crearFuego(x, z, { llama: [2.4, 1.1, 0.3], brasa: '#ff5a1a' }));
    // Los pebeteros del duelo con Gromak: ocultos hasta que arden los tres braseros. `t`: s que le quedan apagado; `sube`: 0–1
    this.pebeteros = PEBETEROS.map(([x, z]) => Object.assign(this._crearFuego(x, z, { llama: [2.4, 1.1, 0.3], brasa: '#ff5a1a' }), { t: 0, sube: 0 }));
    for (const b of this.pebeteros) b.g.visible = false;
  }

  // Brasero de piedra y hierro (2,3 m) con llama de conos aditivos (sin PointLight, para no alterar el número de luces
  // de la escena). Apagado deja ver brasas tenues y una columna de humo, para encontrarlo de lejos.
  _crearFuego(x, z, o) {
    const y = this._sueloEn(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.8, 0.9, 8), this.M.piedra); base.position.y = 0.45;
    const fuste = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.8, 8), this.M.piedra); fuste.position.y = 1.3;
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * Math.PI * 2 + Math.PI / 4;
      const garra = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), this.M.hierro);
      garra.position.set(Math.cos(a) * 0.62, 1.85, Math.sin(a) * 0.62); garra.rotation.z = Math.cos(a) * 0.5; garra.rotation.x = -Math.sin(a) * 0.5;
      g.add(garra);
    }
    const cuenco = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.5, 0.6, 14, 1, true), this.M.hierroDoble); cuenco.position.y = 1.95;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 6, 20).rotateX(Math.PI / 2), this.M.bronce); aro.position.y = 2.25;
    const brasas = new THREE.Mesh(new THREE.CircleGeometry(0.85, 14).rotateX(-Math.PI / 2), matStd('#1a1410', { emissive: new THREE.Color(o.brasa), emissiveIntensity: 0.35 }));
    this._mats.push(brasas.material);
    brasas.position.y = 2.0;
    const matLlama = new THREE.MeshBasicMaterial({ color: new THREE.Color(...o.llama), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this._mats.push(matLlama);
    const llama = new THREE.Group(); llama.position.y = 2.02; llama.visible = false;
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.5 - k * 0.12, 1.6 + k * 0.4, 8, 1, true), matLlama);
      c.position.y = 0.75 + k * 0.18; c.rotation.y = k; llama.add(c);
    }
    g.add(base, fuste, cuenco, aro, brasas, llama);
    this.grupo.add(g);
    return { g, brasas, llama, matLlama, x, z, y, p: new THREE.Vector3(x, y + 2.2, z), color: o.chispa || ['#ff8a2a', '#ffd36a'] };
  }

  // Suelo pisable en (x, z): terreno o, si la hay, la construcción encima (el templete del tercer brasero)
  _sueloEn(x, z) {
    const t = this.alturaEn(x, z);
    if (!this.sdk) return t;
    try {
      const h = this.sdk.alturaSueloBajo(x, t + 4, z, 0.3, 0.5).altura;
      return Number.isFinite(h) && h > t - 0.5 ? h : t;
    } catch (e) { return t; }
  }

  // Las construcciones (KonstruktJS) llegan al cabo de unos segundos: recoloca los fuegos sobre su suelo real
  _asentarFuegos() {
    for (const b of this.braseros.concat(this.antorchas, this.pebeteros)) {
      const y = this._sueloEn(b.x, b.z);
      if (Math.abs(y - b.y) > 0.02) { b.y = y; b.g.position.y = y; b.p.y = y + 2.2; }
    }
  }

  _animarFuego(b, on, i, dt) {
    b.llama.visible = on;
    if (on) {
      b.matLlama.opacity = 0.55 + Math.sin(this.t * 13 + i) * 0.12 + Math.random() * 0.1;
      b.llama.scale.set(1, 0.85 + Math.sin(this.t * 9 + i * 2) * 0.12 + Math.random() * 0.08, 1);
      b.llama.rotation.y += dt * 2;
      if (Math.random() < dt * 30) this.vfx.emitir(b.x + (Math.random() - 0.5) * 0.9, b.y + 2.3, b.z + (Math.random() - 0.5) * 0.9, { color: Math.random() < 0.5 ? b.color[0] : b.color[1], vel: 0.6, subida: 3.2, vida: 0.9, tam: 0.45 });
    } else if (Math.random() < dt * 5) {
      // humo y alguna brasa: se ve desde lejos aunque esté apagado
      this.vfx.emitir(b.x + (Math.random() - 0.5) * 0.4, b.y + 2.2, b.z + (Math.random() - 0.5) * 0.4, { color: Math.random() < 0.85 ? '#8a847c' : b.color[0], vel: 0.25, subida: 2.6, vida: 2.4, tam: 0.7, dispersion: 0.4 });
    }
    b.brasas.material.emissiveIntensity = on ? 2.5 : 0.35 + Math.sin(this.t * 2.2 + i) * 0.15;
  }

  _actualizarBraseros(partida, dt) {
    this._tAsentar = (this._tAsentar || 0) + dt;
    if (this.t < 40 && this._tAsentar > 1) { this._tAsentar = 0; this._asentarFuegos(); }
    for (let i = 0; i < this.braseros.length; i++) this._animarFuego(this.braseros[i], partida.braseros.encendidos[i], i, dt);
    const ver = !!partida.braseros.resuelto;
    this.pebeteros.forEach((b, i) => {
      b.g.visible = ver; if (!ver) { b.sube = b.t = 0; return; }
      if (b.sube < 1) { b.sube = Math.min(1, b.sube + dt / 1.6); if (Math.random() < dt * 30) this.vfx.emitir(b.x, b.y + 0.2, b.z, { n: 3, color: '#a5855c', vel: 2.5, subida: 1.5, vida: 0.8, tam: 0.35, gravedad: 7, dispersion: 1.4 }); }
      b.g.position.y = b.y - Math.pow(1 - b.sube, 2) * 2.8;
      if (b.t > 0 && (b.t -= dt) <= 0) { b.t = 0; if (this.duelo === 'bastion') { this.audio && this.audio.fuego(); this.vfx.emitir(b.x, b.y + 2.2, b.z, { n: 30, color: '#ff9a3a', vel: 3, subida: 3, vida: 0.9, tam: 0.45 }); } }
      this._animarFuego(b, b.sube >= 1 && !b.t, i + 5, dt);
    });
  }
  pebeteroArde(i) { const b = this.pebeteros[i]; return b.sube >= 1 && !b.t; }
  // Gromak se ha estrellado contra él: se vuelca y se apaga `s` segundos
  apagarPebetero(i, s) {
    const b = this.pebeteros[i]; b.t = s; this.audio && this.audio.fuego();
    this.vfx.emitir(b.x, b.y + 2, b.z, { n: 90, color: '#ff9a3a', vel: 8, subida: 3, vida: 1.1, tam: 0.5, gravedad: 6 }); this.vfx.emitir(b.x, b.y + 2, b.z, { n: 40, color: '#ffd36a', vel: 6, subida: 4, vida: 1.3, tam: 0.3, gravedad: 4 });
  }

  // ---------------------------------------------------------------------------
  // Prueba opcional — Antorchas del Viento del Desfiladero de las Agujas
  // ---------------------------------------------------------------------------
  _crearAgujas() {
    this.antorchas = POS_ANTORCHAS.slice(0, N_ANTORCHAS).map(([x, z]) => this._crearFuego(x, z, { llama: [0.9, 2.0, 2.8], brasa: '#3fb8ff', chispa: ['#8fe0ff', '#e8fbff'] }));
  }

  _actualizarAgujas(partida, dt) {
    const p = partida.agujas;
    if (actualizarAgujas(p, dt)) { this.audio && this.audio.error(); this.al.aviso && this.al.aviso('El viento apaga las antorchas… vuelve a empezar', 3); }
    for (let i = 0; i < this.antorchas.length; i++) this._animarFuego(this.antorchas[i], p.encendidas[i], i + 3, dt);
  }

  _encenderAntorcha(i, partida) {
    const r = encenderAntorcha(partida.agujas, i);
    if (r === 'ya') return;
    const b = this.antorchas[i];
    this.audio && this.audio.fuego();
    this.vfx.emitir(b.x, b.y + 2.2, b.z, { n: 50, color: '#9fe8ff', vel: 4, subida: 3, vida: 1, tam: 0.5 });
    const n = partida.agujas.encendidas.filter(Boolean).length;
    if (r === 'resuelto') {
      this.audio && this.audio.sello();
      const c = this.cofres.find(c => c.id === 'cofre_agujas');
      if (c) this.vfx.emitir(c.x, c.y + 1, c.z, { n: 90, color: '#bff0ff', vel: 5, subida: 4, vida: 1.4, tam: 0.35 });
      this.al.aviso && this.al.aviso('¡El viento se aquieta! El cofre del abrigo de roca se ha abierto', 3.5);
    } else if (r === 'primera') this.al.aviso && this.al.aviso(`¡El viento despierta! Enciende las otras antorchas antes de que se apaguen (${Math.round(partida.agujas.tiempo)} s)`, 3.5);
    else this.al.aviso && this.al.aviso(`Antorcha del Viento encendida (${n}/${N_ANTORCHAS})`, 2);
  }

  // ---------------------------------------------------------------------------
  // Cofres de reliquias
  // ---------------------------------------------------------------------------
  _cofresDelReino() {
    const q = this.poi('cofre_reliquia');
    return [
      { id: 'cofre_cascada', x: q ? q.x + 2.2 : 208, z: q ? q.z + 1.5 : -46, reliquia: 'corazon' },
      { id: 'cofre_bosque', x: -216, z: -34, reliquia: 'filo' },
      { id: 'cofre_bastion', x: -152, z: -180, reliquia: 'aliento' },
      { id: 'cofre_agujas', x: COFRE_AGUJAS.x, z: COFRE_AGUJAS.z, reliquia: 'pluma', sellado: true }
    ];
  }

  _crearCofres(lista) {
    this.cofres = lista.map(c => {
      const y = this.alturaEn(c.x, c.z);
      const g = new THREE.Group(); g.position.set(c.x, y, c.z);
      g.rotation.y = Math.atan2(-c.x, -c.z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.8), this.M.madera); base.position.y = 0.35;
      const tapaPiv = new THREE.Group(); tapaPiv.position.set(0, 0.7, -0.4);
      const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.3, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), this.M.madera); tapa.position.z = 0.4;
      tapaPiv.add(tapa);
      for (const s of [-0.5, 0.5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.84), this.M.oro); f.position.set(s, 0.36, 0); g.add(f); }
      const cerr = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.06), this.M.oro); cerr.position.set(0, 0.62, 0.42);
      g.add(base, tapaPiv, cerr);
      this.grupo.add(g);
      return Object.assign(c, { y, g, tapaPiv, abierto: false, tAbrir: 0 });
    });
  }

  _actualizarCofres(dt) {
    for (const c of this.cofres) {
      if (c.abierto && c.tAbrir < 1) { c.tAbrir = Math.min(1, c.tAbrir + dt * 1.5); c.tapaPiv.rotation.x = -c.tAbrir * 1.9; }
      if (!c.abierto && Math.random() < dt * 4) this.vfx.emitir(c.x, c.y + 1, c.z, { color: '#ffd36a', vel: 0.3, subida: 0.8, vida: 1.2, tam: 0.12, dispersion: 1.2 });
    }
  }

  // ---------------------------------------------------------------------------
  // Barreras del Umbral y arena
  // ---------------------------------------------------------------------------
  _crearBarreras() {
    const a = this.arco;
    this.barreraArco = this.vfx.barreraPlano(new THREE.Vector3(a.x, a.y - 0.5, a.z), 19, 16, 0, '#8fdcff');
    this.barreraCima = this.vfx.barreraCilindro(new THREE.Vector3(this.portal.x, this.cimaY - 16, -195), 66, 46, '#8fdcff');
    this.barreraArena = null;
  }

  // Cortinas sobre las pruebas de los Sellos que la historia aún no ha abierto. Devuelve los Sellos que acaban de abrirse.
  sincronizarVelos(partida) {
    const sitio = { bosque: [this.altarSellos.bosque.x, this.altarSellos.bosque.z, 8, '#b8ff9a'], cascada: [this.pedestal.position.x, this.pedestal.position.z, 3.6, '#8fdcff'], bastion: [POS_BRASEROS[2][0], POS_BRASEROS[2][1], 5.5, '#ffb070'] };
    const abiertos = [];
    for (const [s, [x, z, r, color]] of Object.entries(sitio)) {
      const cerrado = !selloAbierto(partida, s), v = this.velos[s];
      if (cerrado && !v) this.velos[s] = { b: this.vfx.barreraCilindro(new THREE.Vector3(x, this.alturaEn(x, z) - 1.5, z), r, 11, color), x, z, r };
      else if (!cerrado && v) { this.vfx.disolverBarrera(v.b, 1.7); delete this.velos[s]; abiertos.push(s); }
    }
    return abiertos;
  }

  // El remolino de un portal del mapa: su función para encenderlo o apagarlo
  _portal(q) { let f = null; this.scene.traverse(o => { if (o.userData.elId === q.el.id) o.traverse(h => { if (h.userData.encender) f = h.userData.encender; }); }); return f; }

  // La puerta de piedra (gremios.js): sin remolino y tras una cortina hasta el primer Sello. `espera`: segundos, para que se vea caer en su escena
  sincronizarPuerta(partida, espera = 0) {
    this._otrasPuertas(partida);
    const q = this.poi('puerta_gremios'), abierta = puertaAbierta(partida); if (!q) return;
    if (!abierta && !this.veloPuerta) this.veloPuerta = { b: this.vfx.barreraCilindro(new THREE.Vector3(q.x, q.y - 1.5, q.z), 3.8, 9, '#8fdcff'), x: q.x, z: q.z, r: 3.8 };
    else if (abierta && this.veloPuerta) { this.vfx.disolverBarrera(this.veloPuerta.b, espera); this.veloPuerta = null; }
    if (abierta === this._puertaViva) return;
    const portal = this._portal(q);
    if (!portal) return;
    this._puertaViva = abierta; this._enciende = espera > 0 ? { t: espera + 0.6, portal } : null;
    if (!(espera > 0)) portal(abierta, true);
  }

  // Las demás puertas del reino (regiones.js, `abierta`): apagadas hasta que tocan
  _otrasPuertas(partida) {
    const V = this._vivas || (this._vivas = {});
    for (const d of MAPAS.reino.puertas) { const q = d.abierta && this.poi(d.poi), si = q && d.abierta(partida); if (!q || V[d.a] === si) continue; const portal = this._portal(q); if (portal) { portal(si, V[d.a] === undefined); V[d.a] = si; } }
  }

  // cima: también la cúpula de la cumbre (historia.js, cimaAbierta)
  abrirUmbral(cima = true, espera = 0) {
    if (this.barreraArco) { this.vfx.disolverBarrera(this.barreraArco); this.barreraArco = null; }
    if (cima && this.barreraCima) { this.vfx.disolverBarrera(this.barreraCima, espera); this.barreraCima = null; }
  }

  cerrarArena(v) {
    if (v && !this.barreraArena) this.barreraArena = this.vfx.barreraCilindro(new THREE.Vector3(this.arena.x, this.cimaY - 4, this.arena.z), this.arena.r + 3, 26, '#ff9a4a');
    if (!v && this.barreraArena) { this.vfx.disolverBarrera(this.barreraArena); this.barreraArena = null; }
  }

  // Empuja al jugador fuera de las zonas cerradas. Devuelve true si ha habido empuje.
  limitar(pos, vel, partida, enArena) {
    let empuje = false;
    if (this.barreraCima) {
      const dx = pos.x - this.portal.x, dz = pos.z + 195, d = Math.hypot(dx, dz);
      if (d < 66.5 && pos.y > this.cimaY - 12) {
        const k = 66.5 / (d || 1);
        pos.x = this.portal.x + dx * k; pos.z = -195 + dz * k;
        vel.x = dx / (d || 1) * 6; vel.z = dz / (d || 1) * 6;
        empuje = this.tocaCima = true;
      }
    }
    for (const v of this.veloPuerta ? [...Object.values(this.velos), this.veloPuerta] : Object.values(this.velos)) {
      const dx = pos.x - v.x, dz = pos.z - v.z, d = Math.hypot(dx, dz), R = v.r + 0.5;
      if (d < R) { const k = R / (d || 1); pos.x = v.x + (d ? dx * k : R); pos.z = v.z + dz * k; empuje = true; }
    }
    if (this.barreraArco && Math.abs(pos.x - this.arco.x) < 10 && pos.z < this.arco.z + 0.6 && pos.z > this.arco.z - 4) {
      pos.z = this.arco.z + 0.7; vel.z = 6; empuje = true;
    }
    if (enArena && this.barreraArena) {
      const dx = pos.x - this.arena.x, dz = pos.z - this.arena.z, d = Math.hypot(dx, dz), R = this.arena.r + 2.2;
      if (d > R) { pos.x = this.arena.x + dx / d * R; pos.z = this.arena.z + dz / d * R; vel.x *= -0.3; vel.z *= -0.3; empuje = true; }
    }
    return empuje;
  }

  // Cristales de Enlace (fase 2 del jefe)
  crearEnlaces(jefe, n = 3) {
    this.quitarEnlaces();
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + 0.5;
      const x = this.arena.x + Math.cos(a) * (this.arena.r - 5), z = this.arena.z + Math.sin(a) * (this.arena.r - 5);
      const y = this.alturaEn(x, z);
      const g = new THREE.Group(); g.position.set(x, y, z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 0.8, 6), this.M.piedra); base.position.y = 0.4;
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), this.M.enlace); c.scale.set(0.8, 2.0, 0.8); c.position.y = 3.2;
      g.add(base, c);
      this.grupo.add(g);
      const haz = this.vfx.haz('#7fe8ff');
      this.enlaces.push({ g, c, haz, vida: 3, p: new THREE.Vector3(x, y + 3.2, z), jefe });
      this.vfx.destello(new THREE.Vector3(x, y + 3.2, z), '#9fe8ff', 6);
    }
  }

  quitarEnlaces() {
    for (const e of this.enlaces) { this.grupo.remove(e.g); e.haz.ocultar(); e.g.traverse(o => o.geometry && o.geometry.dispose()); }
    this.enlaces.length = 0;
  }

  // Devuelve true si el golpe ha dado a un cristal de enlace; 'roto' si el último ha caído
  golpearEnlace(p, radio) {
    for (let i = this.enlaces.length - 1; i >= 0; i--) {
      const e = this.enlaces[i];
      if (Math.hypot(p.x - e.p.x, p.z - e.p.z) > radio || Math.abs(p.y - e.p.y) > 4.5) continue;
      e.vida--;
      this.vfx.chispas(e.p, '#9fe8ff', 24);
      this.audio && this.audio.cristal(4 - e.vida);
      if (e.vida <= 0) {
        this.vfx.emitir(e.p.x, e.p.y, e.p.z, { n: 80, color: '#8fe8ff', vel: 9, vida: 1.2, tam: 0.4, gravedad: 6 });
        this.grupo.remove(e.g); e.haz.ocultar(); e.g.traverse(o => o.geometry && o.geometry.dispose());
        this.enlaces.splice(i, 1);
        return this.enlaces.length === 0 ? 'roto' : 'destruido';
      }
      return 'golpe';
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Interacción (E) y Lanza Arcana
  // ---------------------------------------------------------------------------
  interactuable(pos, partida) {
    let mejor = null, bd = 1e9;
    const prueba = (d, max, obj) => { if (d < max && d < bd) { bd = d; mejor = obj; } };
    const d2 = (x, z) => Math.hypot(pos.x - x, pos.z - z);
    for (const h of this.hogueras) prueba(d2(h.x, h.z), 4.2, { tipo: 'hoguera', h, texto: `<span class="av-tecla">E</span> Descansar en la ${h.nombre}` });
    for (const c of this.cofres) if (!c.abierto) {
      if (c.sellado && !partida.agujas.resuelto) prueba(d2(c.x, c.z), 2.8, { tipo: 'cofre_sellado', c, texto: '🔒 Sellado por el viento: enciende las 4 Antorchas del Desfiladero' });
      else prueba(d2(c.x, c.z), 2.8, { tipo: 'cofre', c, texto: '<span class="av-tecla">E</span> Abrir el cofre' });
    }
    if (!partida.agujas.resuelto) this.antorchas.forEach((b, i) => { if (!partida.agujas.encendidas[i]) prueba(d2(b.x, b.z), 3.2, { tipo: 'antorcha', i, texto: '<span class="av-tecla">E</span> Encender la Antorcha del Viento' }); });
    const duerme = s => !partida.sellos[s] && !selloAbierto(partida, s), candado = s => ({ tipo: 'dormido', s, texto: '🔒 ' + DORMIDO[s] });
    if (duerme('bosque')) { for (let i = 0; i < 3; i++) prueba(d2(this.nodosTotem[i].x, this.nodosTotem[i].z), 4.5, candado('bosque')); prueba(d2(this.altarSellos.bosque.x, this.altarSellos.bosque.z), 10, candado('bosque')); }
    else if (!partida.sellos.bosque && !partida.totems.resuelto) for (let i = 0; i < 3; i++) prueba(d2(this.nodosTotem[i].x, this.nodosTotem[i].z), 4.5, { tipo: 'totem', i, texto: '<span class="av-tecla">E</span> Girar el tótem rúnico' });
    if (duerme('cascada')) prueba(d2(this.pedestal.position.x, this.pedestal.position.z), 5.6, candado('cascada'));
    else if (!partida.sellos.cascada && !partida.resonancia.resuelto) prueba(d2(this.pedestal.position.x, this.pedestal.position.z), 3.2, { tipo: 'pedestal', texto: '<span class="av-tecla">E</span> Tocar el pedestal de resonancia' });
    if (duerme('bastion')) this.braseros.forEach((b, i) => prueba(d2(b.x, b.z), i === 2 ? 7.5 : 3.2, candado('bastion')));
    else if (!partida.sellos.bastion) this.braseros.forEach((b, i) => { if (!partida.braseros.encendidos[i]) prueba(d2(b.x, b.z), 3.2, { tipo: 'brasero', i, texto: '<span class="av-tecla">E</span> Encender el brasero del Juramento' }); });
    if (this.veloPuerta) prueba(d2(this.veloPuerta.x, this.veloPuerta.z), 6.2, candado('puerta'));
    return mejor;
  }

  // Ejecuta la acción de un interactuable que no sea hoguera (las hogueras las gestiona el juego)
  usar(obj, partida, jugadorEstado) {
    if (obj.tipo === 'dormido') { this.audio && this.audio.error(); this.al.aviso && this.al.aviso(DORMIDO[obj.s], 3.2); }
    else if (obj.tipo === 'totem') this._girar(obj.i, partida);
    else if (obj.tipo === 'pedestal') this._pedestal(partida);
    else if (obj.tipo === 'brasero') this._encender(obj.i, partida);
    else if (obj.tipo === 'cofre') this._abrirCofre(obj.c, partida, jugadorEstado);
    else if (obj.tipo === 'antorcha') this._encenderAntorcha(obj.i, partida);
    else if (obj.tipo === 'cofre_sellado') { this.audio && this.audio.error(); this.al.aviso && this.al.aviso('Un sello de viento lo cierra. Enciende las cuatro antorchas del desfiladero antes de que se apaguen', 3.2); }
  }

  _girar(i, partida) {
    if (partida.sellos.bosque || partida.totems.resuelto) return;
    girarTotem(partida.totems, i);
    this.audio && this.audio.carga();
    this.vfx.chispas(this.nodosTotem[i], '#b8ff9a', 16);
    if (partida.totems.resuelto) this.al.sello && this.al.sello('bosque');
  }

  _pedestal(partida) {
    if (partida.sellos.cascada || partida.resonancia.resuelto || this.secuenciaDemo || partida.resonancia.activo) return;
    this.audio && this.audio.ui();
    this.al.aviso && this.al.aviso('Escucha el orden de los cristales…', 2.4);
    this._mostrarSecuencia(partida);
  }

  _encender(i, partida) {
    if (!encenderBrasero(partida.braseros, i)) return;
    const b = this.braseros[i];
    this.audio && this.audio.fuego();
    this.vfx.emitir(b.x, b.y + 1.8, b.z, { n: 50, color: '#ff9a3a', vel: 4, subida: 3, vida: 1, tam: 0.5 });
    const n = partida.braseros.encendidos.filter(Boolean).length;
    if (partida.braseros.resuelto) this.al.sello && this.al.sello('bastion');
    else this.al.aviso && this.al.aviso(`Brasero del Juramento encendido (${n}/3)`, 2.4);
  }

  _abrirCofre(c, partida, j) {
    if (c.abierto) return;
    c.abierto = true;
    if (!partida.cofres.includes(c.id)) partida.cofres.push(c.id);
    this.vfx.emitir(c.x, c.y + 1, c.z, { n: 70, color: '#ffd36a', vel: 5, subida: 3, vida: 1.3, tam: 0.3, gravedad: 3 });
    this.audio && this.audio.sello();
    if (j) ganarEsencia(j, 'cofre');
    if (c.material && this.al.botin) this.al.botin(c);
    if (c.reliquia && !partida.reliquias.includes(c.reliquia)) {
      partida.reliquias.push(c.reliquia);
      this.al.reliquia && this.al.reliquia(c.reliquia);
    }
  }

  // Impacto de la Lanza Arcana en el punto p. Devuelve true si ha activado algo.
  impactoLanza(p, partida) {
    const abierta = s => !partida.sellos[s] && selloAbierto(partida, s);
    // a una prueba dormida la Lanza no le hace nada, pero dice por qué
    const dormida = (s, q, r) => { if (partida.sellos[s] || selloAbierto(partida, s) || p.distanceTo(q) > r) return false; this.vfx.chispas(q, '#9a9a9a', 10); this.al.aviso && this.al.aviso(DORMIDO[s], 3); return true; };
    if (this.nodosTotem.slice(0, 3).some(q => dormida('bosque', q, 1.8)) || this.cristales.some(c => dormida('cascada', c.m.position, 2)) || this.braseros.some(q => dormida('bastion', q.p, 1.8))) return true;
    if (abierta('bosque') && !partida.totems.resuelto) for (let i = 0; i < 3; i++) if (p.distanceTo(this.nodosTotem[i]) < 1.8) { this._girar(i, partida); return true; }
    if (abierta('cascada')) for (let i = 0; i < 3; i++) {
      const c = this.cristales[i];
      if (p.distanceTo(c.m.position) < 2.0) {
        c.brillo = 1;
        this.audio && this.audio.cristal(NOTAS_RES[i]);
        this.vfx.chispas(c.m.position, '#9fe8ff', 20);
        if (partida.resonancia.resuelto) { this.al.cristal && this.al.cristal(i); return true; } // en pleno combate con Ondina
        const r = golpearCristal(partida.resonancia, i);
        if (r === 'resuelto') this.al.sello && this.al.sello('cascada');
        else if (r === 'fallo') { this.audio && this.audio.error(); this.al.aviso && this.al.aviso('Disonancia… vuelve al pedestal para escuchar de nuevo', 3); }
        else if (r === 'inactivo') this.al.aviso && this.al.aviso('El cristal vibra, pero sin canción. Toca el pedestal junto al lago', 3);
        return true;
      }
    }
    if (abierta('bastion')) for (let i = 0; i < 3; i++) if (!partida.braseros.encendidos[i] && p.distanceTo(this.braseros[i].p) < 1.8) { this._encender(i, partida); return true; }
    return false;
  }

  // Objetivos de la lanza (para ayudar a apuntar: el proyectil se curva levemente hacia ellos)
  objetivosLanza(partida) {
    const out = [], abierta = s => !partida.sellos[s] && selloAbierto(partida, s);
    if (abierta('bosque') && !partida.totems.resuelto) out.push(...this.nodosTotem.slice(0, 3));
    if (abierta('cascada')) out.push(...this.cristales.map(c => c.m.position));
    if (abierta('bastion')) this.braseros.forEach((b, i) => { if (!partida.braseros.encendidos[i]) out.push(b.p); });
    for (const e of this.enlaces) out.push(e.p);
    return out;
  }

  sincronizar(partida) {
    // en los dos sentidos: al empezar otra partida sin recargar, el mundo vuelve a su principio
    for (const c of this.cofres) { c.abierto = partida.cofres.includes(c.id); c.tAbrir = c.abierto ? 1 : 0; c.tapaPiv.rotation.x = c.abierto ? -1.9 : 0; }
    for (const b of this.pebeteros) b.t = 0;
    this.secuenciaDemo = null; this._hazGastado = 0; this.duelo = null; this.callar();
    this.sincronizarVelos(partida); this.sincronizarPuerta(partida);
    if (!this.barreraArco && !Object.values(partida.sellos).every(Boolean)) { if (this.barreraCima) this.vfx.disolverBarrera(this.barreraCima); this._crearBarreras(); }
    if (partida.sellos.bosque) partida.totems.resuelto = true;
  }

  actualizar(dt, partida) {
    this.t += dt;
    if (this._enciende && (this._enciende.t -= dt) <= 0) { this._enciende.portal(true); this._enciende = null; }
    this._actualizarTotems(partida, dt);
    this._actualizarResonancia(partida, dt);
    this._actualizarBraseros(partida, dt);
    this._actualizarAgujas(partida, dt);
    this._actualizarCofres(dt);
    for (const e of this.enlaces) {
      e.c.rotation.y += dt * 1.5;
      if (e.jefe && !e.jefe.muerto) {
        const n = e.jefe.modelo.userData.nucleo;
        n.getWorldPosition(this._v);
        e.haz.set(e.p, this._v);
      }
    }
  }

  destruir() {
    this.quitarEnlaces();
    this.scene.remove(this.grupo);
    this.grupo.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    for (const m of this._mats) m.dispose();
  }
}

export function regionEn(x, z) {
  for (const r of REGIONES) if (Math.hypot(x - r.x, z - r.z) < r.r) return r;
  return null;
}
