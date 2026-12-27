// El Corro de los Doce (corro.js, las reglas): las piedras que votan, el espejo del centro, las tres rondas con los otros héroes al lado
// (aliados.js) y el duelo con el reflejo (reflejo.js). ModoCorro hereda de ModoRegion (expedicion.js) y añade lo que solo pasa aquí.
import * as THREE from 'three';
import { ModoRegion, MundoRegion } from './expedicion.js';
import { BESTIAS } from './bestiario.js';
import { CORRO, RONDAS, VIDA, HIELO, SITIO, CAMPANA, ERMITANO, PAGA_CORRO, PASOS, VOTOS, rondaNueva, avanzarRonda, rondaQueToca, ganarRonda, espejoAbierto, votos, pasoCorro, momento, gritoDe } from './corro.js';
import { enfriarRojo } from './rojo.js';
import { ESCENAS } from './escenas.js';
import { MATERIALES, claseDe, modeloDe } from './armaduras.js';
import { GREMIOS } from './gremios.js';
import { pasoActual } from './historia.js';
import { NOMBRE, VOZ_HEROE, ORIGENES } from './origenes.js';
import { matStd } from './mundo.js';
import { ModeloAnimado, cargarModelo, cargarModelos } from './modelos.js';
import { traerPiezas, Manos } from './arsenal-escena.js';
import { piezas } from './arsenal.js';
import { CLIPS_HEROE } from './jugador.js';
import { HUESOS, gesticular } from './vecinos.js';
import { materialRoca } from '../../../js/rocas.js';

const TECLA = '<span class="av-tecla">E</span> ', VOTA = '#ffd98a', CERCO = 24.2, C = CORRO;
const ESPERAN = [{ x: -8, z: -9, mira: [0, 14] }, { x: 8, z: -9, mira: [0, 14] }, { x: -4.5, z: -27, mira: [0, 14] }]; // antes y después de cada ronda
const MIRAN = [{ x: -2.6, z: 7.4, mira: [0, -20] }, { x: 0.2, z: 8.4, mira: [0, -20] }, { x: 2.9, z: 7.5, mira: [0, -20] }]; // fuera del corro, en el duelo

class MundoCorro extends MundoRegion {
  _montar() {
    super._montar(); this.corro = null; this._votos = -1; const y = this.y0 = this.alturaEn(C.x, C.z), labrada = (g, r = 0.75) => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(r), 3)); return g; };
    const piedra = materialRoca('gris', 1.4, new THREE.Color('#a9a3b8'), 0.6), plata = matStd('#d9e2ee', { metalness: 1, roughness: 0.04, emissive: new THREE.Color('#2a2050'), emissiveIntensity: 0.35 }), oro = matStd('#b79a5a', { metalness: 0.8, roughness: 0.35 }); this._mats.push(plata, oro); this.plata = plata;
    const g = this.espejo = new THREE.Group(), pon = (geo, m, x, yy, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, yy, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    pon(labrada(new THREE.CylinderGeometry(1.25, 1.45, 0.34, 12)), piedra, 0, 0.17, 0); pon(labrada(new THREE.CylinderGeometry(0.85, 1, 0.3, 12)), piedra, 0, 0.46, 0);
    pon(new THREE.TorusGeometry(1.02, 0.11, 10, 48).scale(0.82, 1.45, 1), oro, 0, 2.12, 0); pon(new THREE.CylinderGeometry(1, 1, 0.08, 48).rotateX(Math.PI / 2).scale(0.82, 1.45, 1), plata, 0, 2.12, 0);
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * Math.PI * 2; pon(new THREE.OctahedronGeometry(0.1), oro, Math.sin(a) * 0.95, 2.12 + Math.cos(a) * 1.63, 0); } // una por cada voto
    g.position.set(C.x, y, C.z); this.grupo.add(g); this.hundido = 0; this.baja = false;
    const luz = (color, opacity) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); this._mats.push(m); return m; };
    // los haces de las piedras que ya han dicho que sí
    this.haces = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.7, 26, 10, 1, true).translate(0, 13, 0), luz(VOTA, 0.09), 12); this.haces.frustumCulled = false; this.haces.count = 0; this.haces.renderOrder = 4; this.grupo.add(this.haces);
    this.piedras = VOTOS.map((nombre, i) => { const a = (i + 0.5) / 12 * Math.PI * 2, x = C.x + Math.sin(a) * C.r, z = C.z + Math.cos(a) * C.r, yy = this.alturaEn(x, z); this.haces.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, yy + 1, z)); return { nombre, x, y: yy, z }; });
    // el círculo de la ronda de la arena
    const anillo = (a, b, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 96, 1, Math.PI / 2).rotateX(-Math.PI / 2), luz('#ffcf6a', o)); m.position.set(C.x, y + 0.16, C.z); m.renderOrder = 4; m.visible = false; this.grupo.add(m); return m; };
    this.borde = anillo(SITIO.radio - 0.12, SITIO.radio + 0.12, 0.3); this.avance = anillo(SITIO.radio - 0.45, SITIO.radio + 0.05, 0.95); this.avance.position.y += 0.04;
  }
  sincronizar(p) { super.sincronizar(p); this.corro = p.corro; this.cercar(null); this.bajar(false); this.sitio(null); }
  // Las runas de cada piedra, encendidas según los votos. Las estatuas las construye el motor, así que se buscan cuando ya están
  _pintarVotos(n) {
    const de = new Map(this.piedras.map((q, i) => [(this.poi('piedra_' + (i + 1)) || { el: {} }).el.id, i])); let hay = 0;
    this.scene.traverse(o => { const i = de.get(o.userData.elId); if (i === undefined) return; let si = false; o.traverse(m => { if (m.isMesh && m.material.emissive && m.material.emissive.getHex()) { m.material.color.set(i < n ? VOTA : '#3a3550'); m.material.emissive.set(i < n ? '#ffb84a' : '#2a2540'); si = true; } }); if (si) hay++; });
    this.haces.count = n; if (hay >= 12) this._votos = n;
  }
  // Se enciende la piedra i, con su destello
  votar(i) { const q = this.piedras[i]; this.vfx.columna(q.x, q.y, q.z, { color: VOTA, radio: 1.6, alto: 16, dur: 1.2 }); this.vfx.emitir(q.x, q.y + 4, q.z, { n: 60, color: VOTA, vel: 3, subida: 2, vida: 1.3, tam: 0.3, dispersion: 0.8 }); this._pintarVotos(i + 1); }
  cercar(color) { if (this.cerco) { this.vfx.disolverBarrera(this.cerco); this.cerco = null; } if (color) this.cerco = this.vfx.barreraCilindro(new THREE.Vector3(C.x, this.y0 - 1, C.z), CERCO, 11, color); }
  bajar(si) { this.baja = si; }
  sitio(k) { this.borde.visible = this.avance.visible = k != null; if (k != null) this.avance.geometry.setDrawRange(0, Math.round(k * 96) * 6); }
  interactuable(pos) { return !this.cerco && this.hundido < 0.1 && this.corro && Math.hypot(pos.x - C.x, pos.z - C.z) < 4 ? { tipo: 'espejo', texto: TECLA + (this.corro.jefe ? 'Mirarte en el espejo' : espejoAbierto(this.corro) ? 'Mirarte en el espejo: el duelo' : `Tocar el espejo: ${rondaQueToca(this.corro).nombre.toLowerCase()}`) } : super.interactuable(pos); }
  limitar(pos) { const e = super.limitar(pos); return this.enCerco(pos, 0.5) || e; }
  // Dentro del cerco, si lo hay; fuera del espejo, si está en pie
  enCerco(pos, m = 0) {
    const dx = pos.x - C.x, dz = pos.z - C.z, d = Math.hypot(dx, dz), R = CERCO - m;
    if (this.cerco && d > R && d < CERCO + 12) { pos.x = C.x + dx / d * R; pos.z = C.z + dz / d * R; return true; }
    if (this.hundido < 0.6 && d < 1.7) { pos.x = C.x + (d ? dx / d : 0) * 1.7; pos.z = C.z + (d ? dz / d : 1) * 1.7; return true; }
    return false;
  }
  actualizar(dt) {
    super.actualizar(dt); const n = this.corro ? votos(this.corro) : 0; if (!this.votando && this._votos !== n && (this._tPiedras = (this._tPiedras || 0) - dt) <= 0) { this._tPiedras = 1; this._pintarVotos(n); }
    const a = this.hundido; this.hundido = Math.max(0, Math.min(1, a + (this.baja ? dt / 1.1 : -dt / 1.6))); if (a !== this.hundido) this.espejo.position.y = this.y0 - this.hundido * this.hundido * 4.3; this.espejo.visible = this.hundido < 0.99;
    if (this.corro && !this.cerco && Math.random() < dt * 4) this.vfx.emitir(C.x, this.y0 + 2.1, C.z, { color: '#b9a4ff', vel: 0.3, subida: 0.5, vida: 1.6, tam: 0.16, dispersion: 1.1 });
  }
}

export class ModoCorro extends ModoRegion {
  constructor(ctx) { super(ctx); this._listaTipos = [...new Set(RONDAS.flatMap(r => r.oleadas.flat()))]; this.hielos = []; this.ronda = null; this.reflejo = null; }
  _piezas() { return { ...super._piezas(), Mundo: MundoCorro }; }
  // Los otros tres héroes, con lo que lleven puesto, y el Ermitaño
  async _pedirModelos() {
    const otros = Object.keys(ORIGENES).filter(k => k !== this.personaje), p = this.guardado, [m, , ...armas] = await Promise.all([super._pedirModelos(), cargarModelos(null, ['ermitano', ...otros.map(k => modeloDe(p, k))], false), ...otros.map(k => traerPiezas(p && piezas(p, k)))]);
    this._armasAliados = armas.filter(Boolean); for (const k of ['ermitano', ...otros.map(k => modeloDe(p, k))]) { const d = await cargarModelo(k); if (d) m[k] = d; } return m;
  }
  _muestras(g) { super._muestras(g); for (const a of this._armasAliados || []) for (const q of [a.arma, a.broquel]) if (q) { const o = q.clone(); o.position.set(0, -500, 0); g.add(o); } this.aliados.limite = p => { if (!this.duelo) this.mundo.enCerco(p, 1); }; }
  _trasMuestras() { super._trasMuestras(); this._juntar(); }
  _saludo() { super._saludo(); const n = this.partida.corro; this._primera = !n.visitada && !this.partida.libre; n.visitada = true; this._juntar(); }
  // Quienes esperan en el Corro: los tres que no llevas. Se rehace si cambias de héroe o de armadura
  _claveGrupo() { const p = this.partida || this.guardado; return this.aliados.quienes().map(k => modeloDe(p, k) + (p.arsenal && p.arsenal.lleva ? p.arsenal.lleva[k] || '' : '')).join(); }
  async _juntar() { if (!this.partida && !this.guardado) return; const k = this._claveGrupo(); if (k === this._grupo) return; this._grupo = k; const l = await this.aliados.traer(); if (!this.activo || this._grupo !== k) return; if (this.ronda || this.duelo) this._grupo = null; else this.aliados.poner(l, ESPERAN); }
  // Al cambiar de héroe cambia también quién acompaña, antes de que se pueda empezar nada. En mitad de una prueba no se cambia
  async relevar(k, p) { if (this.ronda || this.duelo) { this.hud.aviso('En plena prueba no', 1.6); return false; } const ok = await super.relevar(k, p); if (ok) await this._juntar(); return ok; }

  // ---- Gente ----
  _ponerMaestros() {
    const h = this.R.gente[0], d = this.modelos.ermitano; if (!d) return; const m = new ModeloAnimado(d), y = this.E.alturaEn(this.esc, h.x, h.z), yaw = Math.atan2(h.mira[0] - h.x, h.mira[1] - h.z);
    m.raiz.position.set(h.x, y, h.z); m.raiz.userData.recorte = { radio: 1.4, alto: 1.2, distancia: { movil: 70, equilibrado: 95, cinematografico: 130 } }; this.scene.add(m.raiz); const n = {}; m.obj.traverse(o => { if (HUESOS.includes(o.name)) n[o.name] = o; });
    this.viejo = { ...h, y, m, raiz: m.raiz, n, yaw, yaw0: yaw, giro: 0, fase: 1.3 }; gesticular(this.viejo, 0, 0.1, 50, 50);
  }
  _actualizarGente(dt) {
    super._actualizarGente(dt); const v = this.viejo; if (!v) return; const p = this.estado === 'cine' ? this.camara.position : this.jugador.pos, dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz);
    if (d < 130) gesticular(v, this.mundo.t, dt, dx, dz); if (d < 0.75 && this.estado !== 'cine') { const k = 0.75 / (d || 1); p.x = v.x + dx * k; p.z = v.z + dz * k; }
  }
  _interactuable() { const v = this.viejo, p = this.jugador.pos; return v && !this.jugador.montado && Math.hypot(v.x - p.x, v.z - p.z) < 3.2 ? { tipo: 'ermitano', texto: TECLA + 'Hablar con el Ermitaño' } : this.ronda || this.duelo ? null : super._interactuable(); }
  _usar() {
    const o = this._interactuable(); if (o && o.tipo === 'ermitano') { this._ermitano(); return; }
    if (o && o.tipo === 'espejo') { this._espejo(); return; } super._usar();
  }
  _ermitano() {
    const n = this.partida.corro, m = momento(n), nueva = !n.hablada, h = this.viejo; n.hablada = true; this.estado = 'pausa'; this._soltarPuntero(); this._desmontar(); this.audio.ui(); this.audio.voz('vecino', ERMITANO[m], h.voz, { urgente: true });
    const pie = m === 3 ? '' : m === 2 ? '<div class="av-encargo"><b>🪞 Tu reflejo</b><br>Lleva tu armadura, tu arma y tus tres habilidades. El mismo golpe muchas veces seguidas, lo para: alterna. Tras su tercera habilidad se queda sin aliento</div>' : `<div class="av-encargo"><b>✦ Las tres rondas</b>${RONDAS.map(r => `<br>${n.rondas.includes(r.id) ? '✦' : '·'} ${r.nombre}. ${r.lema}`).join('')}</div>`;
    this.hud.panel(h.nombre, `<p class="av-dicho">«${ERMITANO[m]}»</p>${pie}`, [{ texto: nueva ? 'Vamos allá' : 'Adiós', accion: () => { this.guardar(); this.reanudar(); } }], 'av-vitrina'); this.guardar();
  }
  _espejo() {
    const n = this.partida.corro; if (n.jefe) { this.audio.cristal(2); this.hud.aviso('Ahora devuelve lo que tiene delante, y nada más', 3); return; }
    n.hablada = true; const r = rondaQueToca(n); if (r) this._empezarRonda(r); else this._empezarDuelo();
  }

  // ---- Las rondas ----
  _poblarEnemigos() { super._poblarEnemigos(); this._dejar(); }
  // Todo como estaba: al caer, o al volver a entrar
  _dejar() { this.ronda = this.reflejo = null; this.duelo = false; this.hielos.length = 0; this._votan = null; if (this.mundo) { this.mundo.votando = false; this.mundo.cercar(null); this.mundo.bajar(false); this.mundo.sitio(null); } if (this.aliados) { this.aliados.pelear(false, ESPERAN); } if (this.hud) this.hud.jefe(null); if (this.enemigos) this.enemigos.duelo = null; this.audio.setAmbiente({ tension: 0 }); }
  _empezarRonda(r) {
    this._desmontar(); this.ronda = rondaNueva(r.id); this.mundo.cercar(r.color); this.mundo.bajar(true); if (r.id === 'arena') this.mundo.sitio(0); this.aliados.pelear(true);
    this.audio.sello(); this.audio.setAmbiente({ tension: 1 }); this.vfx.onda(C.x, C.z, { radio: CERCO, dur: 1, color: r.color }); this.hud.region(r.nombre, r.lema); this.hud.destelloObjetivo();
    const g = gritoDe(r.id, this.aliados.lista.map(c => c.id), this.partida.corro.rondas.length); if (g) setTimeout(() => { if (this.activo && this.ronda) { this.hud.aviso(`${NOMBRE[g.quien]}: «${g.texto}»`, 3); this.audio.voz('aliado', g.texto, VOZ_HEROE[g.quien], { volumen: 0.45 }); } }, 4200);
  }
  _oleada(r, i) {
    const J = this.jugador.pos, base = Math.atan2(C.x - J.x, C.z - J.z), l = r.oleadas[i];
    l.forEach((tipo, k) => {
      const a = base + (k - (l.length - 1) / 2) * 0.85, x = C.x + Math.sin(a) * 17.5, z = C.z + Math.cos(a) * 17.5, e = this.enemigos.crear(tipo, x, z, { vida: Math.round(BESTIAS[tipo].vida * VIDA) }); e.prueba = true; e.home.set(C.x, 0, C.z); e.estado = 'persigue'; e.tEstado = 0; e.espera = 0.8 + k * 0.4; e.yaw = a + Math.PI;
      this.vfx.columna(x, e.pos.y, z, { color: r.color, radio: 1.4, alto: 9 }); this.vfx.emitir(x, e.pos.y + 1, z, { n: 40, color: r.color, vel: 4, subida: 2, vida: 0.9, tam: 0.35, dispersion: 1 });
    }); this.audio.onda(); if (i) this.hud.aviso(`${r.nombre}: ${i + 1} de ${r.oleadas.length}`, 1.8);
  }
  _llevarRonda(dt) {
    const q = this.ronda; if (!q) return; const r = RONDAS.find(x => x.id === q.id), J = this.jugador.pos, l = this.enemigos.lista.filter(e => e.prueba && !e.muerto); this._dentro = Math.hypot(J.x - C.x, J.z - C.z) < SITIO.radio;
    for (const e of l) this.mundo.enCerco(e.pos, 1.2);
    for (const que of avanzarRonda(q, dt, l.length, this._dentro)) {
      if (que === 'oleada') this._oleada(r, q.oleada - 1);
      else if (que === 'hielo') { this.hielos.push({ x: J.x, z: J.z, t: HIELO.avisa }); this.vfx.telegrafo(J.x, J.z, { radio: HIELO.radio, dur: HIELO.avisa, color: '#8fdcff' }); }
      else if (que === 'aviso') { this.vfx.telegrafo(C.x, C.z, { radio: 5, dur: CAMPANA.avisa, color: '#dfe8ee' }); this.audio.cristal(2); this.hud.aviso('La campana…', 1.4); }
      else if (que === 'campana') this._campanada(l);
      else if (que === 'hecho') { this._rondaHecha(r); return; }
    }
    if (q.id === 'arena') this.mundo.sitio(q.sitio / SITIO.dura);
  }
  _campanada(l) {
    if (this.audio.lugares) this.audio.lugares.sonar('campana', { x: C.x, z: C.z, alcance: 140, volumen: 0.8, eco: 0.5 }); this.vfx.onda(C.x, C.z, { radio: CERCO, dur: 0.9, color: '#dfe8ee' }); this.camAv.sacudir(0.25);
    for (const e of l) if (e.def.rojo) enfriarRojo(this.enemigos, e, CAMPANA.dura); if (l.length) this.hud.aviso('¡Se han apagado! Ahora', 1.8);
  }
  _llevarHielos(dt) {
    const J = this.jugador.pos; for (let i = this.hielos.length - 1; i >= 0; i--) { const h = this.hielos[i], y = this.mundo.y0; if (!h.cae && h.t < 0.24) { h.cae = true; this.vfx.caida(h.x, y + 13, h.z, { color: '#bfeeff', dur: 0.24, gordo: 2, hasta: { x: h.x, y: y + 0.3, z: h.z } }); } if ((h.t -= dt) > 0) continue;
      this.hielos.splice(i, 1); this.vfx.onda(h.x, h.z, { radio: HIELO.radio * 1.2, dur: 0.35, color: '#8fdcff' }); this.vfx.emitir(h.x, y + 0.4, h.z, { n: 36, color: '#dff4ff', vel: 6, subida: 3, vida: 0.7, tam: 0.3, gravedad: 9 });
      if (Math.hypot(J.x - h.x, J.z - h.z) < HIELO.radio && J.y < y + 1.6) { this.danarJugador(HIELO.dano, { x: h.x, y, z: h.z }, 'orbe'); this.audio.impactoCarne(); } }
  }
  _rondaHecha(r) {
    const n = this.partida.corro, s = ganarRonda(n, r.id); this.ronda = null; this.hielos.length = 0; for (const e of this.enemigos.lista) if (e.prueba && !e.muerto) { this.vfx.emitir(e.pos.x, e.pos.y + 1, e.pos.z, { n: 40, color: r.color, vel: 4, subida: 2, vida: 0.9, tam: 0.3 }); }
    if (this.fijado && this.fijado.prueba) this.fijado = null; this.enemigos.retirar(e => e.prueba && !e.muerto); this.mundo.sitio(null); this.mundo.cercar(null); this.aliados.pelear(false, ESPERAN); this.audio.setAmbiente({ tension: 0 }); if (!s) { this.mundo.bajar(false); return; }
    this.j.vida = this.j.vidaMax; this.hud.region(`${r.nombre}, ganada`, `${s.votan.slice(0, -1).join(', ')} y ${s.votan.at(-1)} dicen que sí`); this._contarVotos(votos(n) - 3, () => { this.mundo.bajar(false); this.hud.destelloObjetivo(); this.hud.aviso(s.quedan ? `${votos(n)} de 12 votos. Toca el espejo cuando quieras seguir` : 'Nueve votos. Habla con el Ermitaño, o mírate en el espejo', 4); }); this.guardar();
  }
  // Las tres piedras se encienden de una en una
  _contarVotos(desde, alFin) { this.mundo.votando = true; this._votan = { i: desde, hasta: desde + 3, t: 1.4, alFin }; }
  _llevarVotos(dt) { const v = this._votan; if (!v || (v.t -= dt) > 0) return; if (v.i < v.hasta) { this.mundo.votar(v.i++); this.audio.cristal(v.i % 5); v.t = v.i < v.hasta ? 0.75 : 1.6; return; } this._votan = null; this.mundo.votando = false; v.alFin(); }

  // ---- El duelo ----
  async _empezarDuelo() {
    if (this._abriendo) return; this._abriendo = true; const d = await cargarModelo(modeloDe(this.partida, this.personaje)), arma = await traerPiezas(piezas(this.partida, this.personaje)); this._abriendo = false; if (!this.activo || !d || this.estado !== 'juego') return;
    this._desmontar(); this.duelo = true; const e = this._crearReflejo(d, arma); this.aliados.pelear(false, MIRAN); this.aliados.lista.forEach((c, i) => { c.pos.x = MIRAN[i].x; c.pos.z = MIRAN[i].z; }); this.jugador.colocar(0, -11, Math.PI); this.camAv.yaw = 0; this.mundo.cercar('#9a7bff'); this._sale = 3.4;
    this.audio.setAmbiente({ tension: 1 }); this._escena(ESCENAS.reflejo, () => { if (!this.reflejo) return; this._mostrarReflejo(); e.estado = 'persigue'; e.tEstado = 0; e.espera = 1.2; this.fijado = e; this.hud.region('Tu reflejo', 'Alterna los golpes: si repites, los aprende'); });
  }
  _crearReflejo(datos, arma) {
    const e = this.reflejo = this.enemigos.crear('reflejo', 0, -17.5, { datosModelo: datos }), an = e.modelo.userData.anim, hechos = new Map(); Object.assign(e, { estado: 'dormido', arma: this.j.arma, nombre: 'Tu reflejo', capitan: 'reflejo', color: '#9a7bff', yaw: 0, mats: [], clips: { ...CLIPS_HEROE, ...datos.def.animacion } }); e.home.set(C.x, 0, C.z);
    // el mismo, en penumbra: copia propia de sus materiales
    an.obj.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.color) return; let m = hechos.get(o.material); if (!m) { m = o.material.clone(); m.color.multiply(new THREE.Color('#5a4f8a')); if (m.emissive) { m.emissive.set('#3a1f9a'); m.emissiveMap = null; m.emissiveIntensity = 0.35; } hechos.set(o.material, m); e.mats.push({ m }); } o.material = m; });
    if (arma) e.manos = new Manos(an, arma); an.reproducir('Idle'); e.modelo.visible = false; return e;
  }
  _mostrarReflejo() { const e = this.reflejo; this._sale = 0; if (!e || e.modelo.visible) return; e.modelo.visible = true; this.mundo.bajar(true); const p = e.pos; this.vfx.columna(p.x, p.y, p.z, { color: '#9a7bff', radio: 1.4, alto: 10, dur: 0.9 }); this.vfx.emitir(p.x, p.y + 1.2, p.z, { n: 80, color: '#b9a4ff', vel: 3, subida: 1, vida: 1.2, tam: 0.3, dispersion: 0.8 }); this.audio.cristal(0); }
  _sucesoReflejo(que, h) {
    if (que === 'para') { this.audio.impactoMetal(false); if (!(this._tPara > this.partida.tiempoJuego)) { this._tPara = this.partida.tiempoJuego + 4; this.hud.aviso('Se sabe ese golpe. Cambia', 1.8); } }
    else if (que === 'habilidad') this.hud.aviso(`${h.icono} ${h.nombre}`, 1.2);
    else if (que === 'rendido') { this.hitStop = 0.08; this.hud.aviso('¡Se ha quedado sin aliento! Ahora', 2); }
    else if (que === 'crece') { this.camAv.sacudir(0.7); this.hud.aviso('Ya no te mide: va en serio', 2.4); }
  }
  alMorirEnemigo(e) {
    if (e.tipo !== 'reflejo') { super.alMorirEnemigo(e); return; }
    const n = this.partida.corro; n.jefe = true; n.rondas = RONDAS.map(r => r.id); this.fijado = this.reflejo = null; this.duelo = false; this.hitStop = 0.22; this.j.iframes = 3; this.hud.jefe(null); this.audio.sello(); this.audio.setAmbiente({ tension: 0 }); this.mundo.cercar(null); this.aliados.pelear(false, ESPERAN); this.guardar();
    this.hud.region('Doce votos', 'La última piedra en encenderse es la de Vharek'); this._contarVotos(9, () => { this.mundo.bajar(false); this.jugador.celebrar(3); this.hud.destelloObjetivo(); this.hud.aviso('Los demás subirán contigo a la cumbre. Vuelve al valle: te falta el grado SR', 5); });
  }

  actualizar(dtReal) {
    super.actualizar(dtReal); if (!this.activo || !this.partida) return; const dt = Math.min(0.05, dtReal);
    if (this._sale > 0 && (this._sale -= dt) <= 0) this._mostrarReflejo();
    if (this.estado === 'juego') { this._llevarRonda(dt); this._llevarHielos(dt); this._llevarVotos(dt); if ((this._tGrupo = (this._tGrupo || 0) - dt) <= 0) { this._tGrupo = 1; if (!this.ronda && !this.duelo) this._juntar(); } }
    this._pintarSitio();
  }
  _pintarSitio() {
    const E = this.hud.$.estado; if (!this._barraSol) { const b = this._barraSol = document.createElement('div'); b.className = 'av-barra av-frio av-sol'; b.innerHTML = '<i></i><em>⌛</em>'; E.insertBefore(b, E.querySelector('.av-fila')); }
    const q = this.ronda && this.ronda.id === 'arena' ? this.ronda : null; this._barraSol.style.display = q ? '' : 'none'; if (q) { this._barraSol.firstChild.style.width = (q.sitio / SITIO.dura * 100).toFixed(1) + '%'; this._barraSol.classList.toggle('av-llena', !this._dentro); }
  }

  // ---- Guía, mapa y diario ----
  _capitulo() { const a = pasoActual(this.partida); return a && a.cap.entreno === 'SR' && !this.partida.libre ? a.cap : null; }
  _paso() {
    const p = this.partida, x = pasoCorro(p), cap = this._capitulo(), r = this.ronda && RONDAS.find(q => q.id === this.ronda.id);
    if (r) return { clase: '', va: 'nada', texto: `${r.lema}${r.id === 'arena' ? '' : ` (${Math.max(1, this.ronda.oleada)}/${r.oleadas.length})`}`, cap };
    if (this.duelo) return { clase: '', va: 'nada', texto: 'Vence a tu reflejo. Si repites un golpe, lo aprende', cap };
    if (!x) return { clase: '', va: 'puerta', texto: 'Las doce piedras siguen encendidas. Vuelve cuando quieras' };
    return { clase: '', va: x.va, texto: x.va === 'puerta' ? `Vuelve al valle y cuéntaselo a ${GREMIOS[claseDe(this.personaje)].maestro.corto}` : x.texto(p.corro), cap };
  }
  _destino() { const s = this._paso(), h = this.R.gente[0]; return s.va === 'nada' ? null : s.va === 'ermitano' ? { x: h.x, z: h.z, icono: '📜' } : s.va === 'corro' || s.va === 'espejo' ? { x: C.x, z: C.z, icono: '✦' } : super._destino(); }
  _marcas(add, p, dg) { super._marcas(add, p, dg); if (!this.ronda && !this.duelo) add('espejo', '✦', C.x, C.z, this.partida.corro.jefe); }
  _enMapa(l) { const s = this.R.gente[0], n = this.partida.corro; l.push({ id: s.id, tipo: 'vecino', icono: '📜', x: s.x, z: s.z, nombre: s.nombre }, { id: 'espejo', tipo: 'saco', icono: '✦', x: C.x, z: C.z, nombre: 'El espejo del Corro', hecho: n.jefe }); }
  _filasMapa() { return `<li><span>✦</span> Votos <b>${votos(this.partida.corro)}/12</b></li>`; }
  mostrarDiario(volver) {
    this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const n = this.partida.corro, k = PASOS.findIndex(x => !x.hecho(n)), l = k < 0 ? PASOS : PASOS.slice(0, k + 1), cap = this._capitulo(), v = votos(n);
    this.hud.panel('El Corro de los Doce', `<div class="av-d"><section class="av-actual"><h4>${cap ? `Capítulo ${cap.num} · ${cap.nombre}` : 'Los doce votos'}${k < 0 ? ' ✓' : ''}</h4><p>Nadie subía a la cumbre sin los doce votos. La nieve te enseñó a no pararte; la arena, a no ceder el sitio; el fuego, a elegir cuándo. Aquí se ve si sabes hacerlo con otros al lado, y luego a solas.</p><ul>${l.map((x, i) => `<li${i === k ? ' class="av-ahora"' : ''}>${x.texto(n)}</li>`).join('')}</ul></section>
      <section><h4>Quién ha dicho que sí ✦ ${v}/12</h4><p>${v ? VOTOS.slice(0, v).join(' · ') : 'Nadie, todavía'}</p></section>
      <section><h4>Los que pelean contigo</h4><p>Darian te cubre cuando te ve mal. Aelis entumece a los que se te echan encima. Zuri marca a quien debes pegar: duele más. Lyra te devuelve el aliento.</p></section>
      <section><h4>Al volver</h4><p>${PAGA_CORRO.ecos} ❖ y ${PAGA_CORRO.piezas} ${MATERIALES[this._cual('propio')].icono}. Con esto se puede forjar el grado SR, y los demás subirán contigo a la cumbre.</p></section></div>`, [{ texto: 'Cerrar', accion: volver }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(volver) }], 'av-p-diario');
  }
  salir() { if (this.viejo) { this.scene.remove(this.viejo.raiz); this.viejo.m.destruir(); this.viejo = null; } super.salir(); }
}
