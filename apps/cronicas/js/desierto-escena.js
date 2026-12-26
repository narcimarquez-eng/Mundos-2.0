// Las Arenas de Nahir (desierto.js, las reglas): los tres relojes de sol que se defienden, las losas y Nekhemet. ModoDesierto hereda de
// ModoRegion (expedicion.js) y añade lo que solo pasa aquí.
import * as THREE from 'three';
import { ModoRegion, MundoRegion } from './expedicion.js';
import { RELOJES, RELOJ, TUMBA, LOSAS, LOSA, ZULEMA, PAGA_DESIERTO, PASOS, pruebaNueva, aguantar, tumbaAbierta, despertarReloj, pasoDesierto, momento, fraseDesierto } from './desierto.js';
import { ESCENAS } from './escenas.js';
import { MATERIALES, claseDe } from './armaduras.js';
import { GREMIOS } from './gremios.js';
import { pasoActual } from './historia.js';
import { matStd } from './mundo.js';

const TECLA = '<span class="av-tecla">E</span> ', ORO = '#ffcf6a', TROZOS = 5, VUELTA = 96;
const NIEBLA = { prueba: 0.6, hundido: 0.5 }; // la arena que levantan los relojes y Nekhemet

class MundoDesierto extends MundoRegion {
  _montar() {
    super._montar(); this.desierto = null;
    const luz = (color, opacity) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); this._mats.push(m); return m; };
    const piedra = matStd('#c7ab7d', { roughness: 0.95 }), oscuro = matStd('#5a4a36', { roughness: 0.9 }); this._mats.push(piedra, oscuro);
    const R = RELOJ.radio, girado = g => g.rotateX(-Math.PI / 2), malla = (g, m, y, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(0, y, z); return q; };
    this.relojes = RELOJES.map(r => {
      const y = this.alturaEn(r.x, r.z), g = new THREE.Group(), punta = matStd(ORO, { emissive: new THREE.Color(ORO), emissiveIntensity: 0.1, metalness: 0.6, roughness: 0.35 }); this._mats.push(punta); g.position.set(r.x, y, r.z);
      const obelisco = malla(new THREE.CylinderGeometry(0.34, 0.62, 5.2, 4), piedra, 2.7), remate = malla(new THREE.ConeGeometry(0.48, 0.8, 4), punta, 5.7);
      for (const m of [obelisco, remate]) m.castShadow = true;
      const horas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.28, 1.3), piedra, 12), M = new THREE.Matrix4(); horas.receiveShadow = true;
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, h = this.alturaEn(r.x + Math.sin(a) * R, r.z + Math.cos(a) * R) - y; horas.setMatrixAt(k, M.makeRotationY(a).setPosition(Math.sin(a) * R, h + 0.08, Math.cos(a) * R)); }
      const borde = malla(girado(new THREE.RingGeometry(R - 0.12, R + 0.12, VUELTA, 1)), luz(ORO, 0.22), 0.2), avance = malla(girado(new THREE.RingGeometry(R - 0.4, R + 0.05, VUELTA, 1, Math.PI / 2)), luz(ORO, 0.95), 0.24);
      const haz = malla(new THREE.CylinderGeometry(0.16, 0.5, 34, 10, 1, true), luz(ORO, 0.3), 23); borde.renderOrder = avance.renderOrder = haz.renderOrder = 4;
      g.add(malla(new THREE.BoxGeometry(1.9, 0.5, 1.9), oscuro, 0.18), obelisco, remate, horas, borde, avance, haz); this.grupo.add(g);
      return { ...r, y, borde, avance, haz, punta, p: new THREE.Vector3(r.x, y + 5.7, r.z) };
    });
    // las losas: cinco trozos cada una, que se abren y se hunden al partirse
    this.losas = LOSAS.map(([x, z]) => ({ x, z, y: this.alturaEn(x, z), t: 0, k: 0, giro: x + z }));
    const n = LOSAS.length, ancho = Math.PI * 2 / TROZOS; this.trozos = new THREE.InstancedMesh(new THREE.CylinderGeometry(LOSA.r, LOSA.r + 0.15, 0.5, 5, 1, false, 0, ancho - 0.03), piedra, n * TROZOS); this.trozos.receiveShadow = true; this.trozos.frustumCulled = false;
    this.aros = this.losas.map(l => { const m = malla(girado(new THREE.RingGeometry(LOSA.r - 0.35, LOSA.r - 0.2, 40)), luz(ORO, 0.4), 0); m.position.set(l.x, l.y + 0.2, l.z); this.grupo.add(m); return m; });
    this.grupo.add(this.trozos); for (const l of this.losas) this._ponerLosa(l);
  }
  _ponerLosa(l) {
    const M = MundoDesierto.M || (MundoDesierto.M = new THREE.Matrix4()), Q = MundoDesierto.Q || (MundoDesierto.Q = new THREE.Quaternion()), eje = MundoDesierto.E || (MundoDesierto.E = new THREE.Euler()), i = this.losas.indexOf(l), u = MundoDesierto.U || (MundoDesierto.U = new THREE.Vector3(1, 1, 1)), P = MundoDesierto.P || (MundoDesierto.P = new THREE.Vector3());
    for (let j = 0; j < TROZOS; j++) {
      const a = l.giro + j / TROZOS * Math.PI * 2, m = a + Math.PI / TROZOS, s = 0.35 * l.k;
      this.trozos.setMatrixAt(i * TROZOS + j, M.compose(P.set(l.x + Math.sin(m) * s, l.y - 0.13 - (0.16 + (j % 3) * 0.05) * l.k, l.z + Math.cos(m) * s), Q.setFromEuler(eje.set(0.09 * l.k * (j % 2 ? 1 : -1), a, 0.08 * l.k * (j % 3 - 1))), u));
    }
    this.trozos.instanceMatrix.needsUpdate = true; this.aros[i].visible = l.t <= 0;
  }
  sincronizar(p) { super.sincronizar(p); this.desierto = p.desierto; this.enPrueba = null; for (const l of this.losas) { l.t = l.k = 0; this._ponerLosa(l); } }
  hecho(r) { return this.desierto.relojes.includes(r.id); }
  dentro(r, p) { return Math.hypot(p.x - r.x, p.z - r.z) < RELOJ.radio; }
  // La losa entera que hay en (x, z), o null
  losaEn(x, z) { return this.losas.find(l => l.t <= 0 && Math.hypot(l.x - x, l.z - z) < LOSA.r + 0.3) || null; }
  partir(l) { l.t = LOSA.reposo; this.vfx.emitir(l.x, l.y + 0.3, l.z, { n: 50, color: '#d8b98a', vel: 6, subida: 2, vida: 0.9, tam: 0.4, gravedad: 9, dispersion: 2 }); }
  interactuable(pos) {
    const r = !this.enPrueba && this.relojes.find(q => !this.hecho(q) && Math.hypot(q.x - pos.x, q.z - pos.z) < 4.6);
    return r ? { tipo: 'reloj', r, texto: `${TECLA}Despertar el ${r.nombre}` } : super.interactuable(pos);
  }
  limitar(pos) {
    const empuje = super.limitar(pos);
    for (const r of this.relojes) { const dx = pos.x - r.x, dz = pos.z - r.z, d = Math.hypot(dx, dz); if (d < 1.25) { pos.x = r.x + (d ? dx / d : 1) * 1.25; pos.z = r.z + (d ? dz / d : 0) * 1.25; return true; } }
    return empuje;
  }
  actualizar(dt) {
    super.actualizar(dt);
    for (const r of this.relojes) {
      const on = this.hecho(r), va = this.enPrueba && this.enPrueba.id === r.id, k = on ? 1 : va ? this.enPrueba.t / RELOJ.dura : 0;
      r.avance.geometry.setDrawRange(0, Math.round(k * VUELTA) * 6); r.haz.visible = on; r.haz.material.opacity = 0.24 + Math.sin(this.t * 1.4) * 0.06;
      r.borde.material.opacity = va ? 0.7 : on ? 0.3 : 0.16 + Math.sin(this.t * 2) * 0.08; r.punta.emissiveIntensity = on ? 1.8 : va ? 0.4 + k : 0.1;
    }
    for (const l of this.losas) { if (l.t > 0) l.t -= dt; const k = l.t > 0 ? 1 : 0; if (l.k !== k || l.visto !== k) { l.k = k ? Math.min(1, l.k + dt * 5) : Math.max(0, l.k - dt * 1.2); l.visto = l.k === k ? k : -1; this._ponerLosa(l); } }
  }
}

export class ModoDesierto extends ModoRegion {
  constructor(ctx) { super(ctx); this.prueba = null; this._listaTipos = [...new Set([...this._listaTipos, ...RELOJES.flatMap(r => r.oleadas.flat())])]; }
  _piezas() { return { ...super._piezas(), Mundo: MundoDesierto }; }
  _muestras(g) { super._muestras(g); this.enemigos.al.hunde = (e, otra) => this._hunde(otra); this.enemigos.al.emerge = (e, x, z) => this._emerge(x, z); }
  _saludo() { super._saludo(); const n = this.partida.desierto; this._primera = !n.visitada && !this.partida.libre; n.visitada = true; this.prueba = null; this._jefeVisto = false; this._polvo = this._polvoBase = this.esc.ambiente.niebla ?? 0.2; }

  // ---- Enemigos ----
  _jefeCaido() { return this.partida.desierto.jefe; }
  _poblarEnemigos() { super._poblarEnemigos(); this._dejarPrueba(); if (!tumbaAbierta(this.partida.desierto)) this.enemigos.retirar(e => e.tipo === 'nekhemet'); }
  _bestiaMuerta(e) {
    super._bestiaMuerta(e); if (e.tipo !== 'nekhemet') return;
    this.partida.desierto.jefe = true; this.audio.setAmbiente({ viento: 0.35, tension: 0 }); this.guardar();
    this.hud.region('Nahir descansa', 'Y con ella, los cuarenta'); this.hud.destelloObjetivo();
    setTimeout(() => { if (this.activo) this.hud.aviso('Vuelve al valle: ya tienes lo que falta para el grado B', 4.5); }, 4600);
  }
  // Nekhemet (bestias-ia.js) se hunde, y luego sale en (x, z). Si ahí hay una losa entera, lo para, y se parte
  _hunde(otra) { this._tHundido = 4.2; this.hud.aviso(otra ? '¡Otra vez! Cambia de losa' : '¡Se hunde! Sube a una losa entera y no te muevas', 2.8); }
  _emerge(x, z) { const l = this.mundo.losaEn(x, z); if (!l) return false; this.mundo.partir(l); this.camAv.sacudir(0.9); return true; }

  actualizar(dtReal) {
    super.actualizar(dtReal); if (!this.activo || !this.partida) return;
    const dt = Math.min(0.05, dtReal);
    if (this.estado === 'juego') this._pasarDesierto(dt); else if (this.estado === 'muerto') this._dejarPrueba();
    this._pintarSol();
  }
  _pasarDesierto(dt) {
    const p = this.jugador.pos, n = this.partida.desierto;
    if (this._tHundido > 0) this._tHundido -= dt;
    // la arena se levanta poco a poco (la niebla del motor, a pasos: moverla no es gratis)
    const meta = Math.max(this._polvoBase, this.prueba ? NIEBLA.prueba : this._tHundido > 0 ? NIEBLA.hundido : 0); this._polvoVa = (this._polvoVa ?? this._polvoBase) + Math.max(-0.12 * dt, Math.min(0.25 * dt, meta - (this._polvoVa ?? this._polvoBase)));
    if (Math.abs(this._polvoVa - this._polvo) > 0.03 || (this._polvoVa === meta && this._polvo !== meta)) this.escena.setNiebla(this._polvo = this._polvoVa);
    if ((this.prueba || this._tHundido > 0) && Math.random() < dt * 50) this.vfx.emitir(p.x + (Math.random() - 0.5) * 18, p.y + 0.4 + Math.random() * 3, p.z + (Math.random() - 0.5) * 18, { color: '#c9a878', vel: 5, vida: 0.8, tam: 0.24, dispersion: 1.5 });
    if (this.prueba) this._aguantar(dt);
    this._avisarCierre();
    if (!this._jefeVisto && tumbaAbierta(n) && Math.hypot(p.x - TUMBA.x, p.z - TUMBA.z) < TUMBA.r - 6 && this.enemigos.lista.some(e => e.tipo === 'nekhemet' && !e.muerto)) { this._jefeVisto = true; this._escena(ESCENAS.nekhemet, () => {}); }
  }

  // ---- Los relojes ----
  _usar() {
    const o = this._interactuable();
    if (o && o.tipo === 'reloj') { this._empezar(o.r); return; }
    if (o && o.tipo === 'gente' && o.h.id === 'zulema') { this._zulema(o.h); return; }
    super._usar();
  }
  _empezar(r) {
    this._desmontar(); this.prueba = this.mundo.enPrueba = Object.assign(pruebaNueva(r.id), { r }); this.audio.cristal(1); this.audio.setAmbiente({ viento: 1 }); this.vfx.onda(r.x, r.z, { radio: RELOJ.radio, dur: 0.8, color: ORO }); this.camAv.sacudir(0.4);
    this.hud.region(r.nombre, 'Aguanta dentro del círculo'); this.hud.destelloObjetivo();
  }
  _deLaPrueba() { return this.enemigos.lista.filter(e => e.prueba && !e.muerto); }
  _aguantar(dt) {
    const q = this.prueba, r = q.r, dentro = this.mundo.dentro(r, this.jugador.pos), que = aguantar(q, dt, dentro, this._deLaPrueba().length);
    if (!dentro && !(this._tFuera > this.partida.tiempoJuego)) { this._tFuera = this.partida.tiempoJuego + 4; this.audio.error(); this.hud.aviso('¡Vuelve al círculo! El sol retrocede', 2); }
    if (que === 'oleada') this._oleada(r, q.oleada - 1);
    else if (que === 'perdida') { this._dejarPrueba(); this.audio.error(); this.hud.aviso(`El ${r.nombre} se ha parado. Tócalo para volver a intentarlo`, 3.4); }
    else if (que === 'hecho') this._relojHecho(r);
  }
  _oleada(r, i) {
    const l = r.oleadas[i], J = this.jugador.pos, a0 = Math.atan2(J.x - r.x, J.z - r.z) + Math.PI; // por el lado contrario al del jugador
    l.forEach((tipo, k) => {
      if (!this.enemigos.modelos[tipo]) return;
      const a = a0 + (k - (l.length - 1) / 2) * 1.5, x = r.x + Math.sin(a) * (RELOJ.radio + 3), z = r.z + Math.cos(a) * (RELOJ.radio + 3), e = this.enemigos.crear(tipo, x, z, {});
      Object.assign(e, { prueba: true, manada: null, estado: 'persigue', tEstado: 0, espera: 1.1 + k * 0.5, yaw: a + Math.PI });
      this.vfx.emitir(x, r.y + 0.4, z, { n: 60, color: '#d8b98a', vel: 5, subida: 3, vida: 1, tam: 0.45, gravedad: 8, dispersion: 1.4 }); this.vfx.onda(x, z, { radio: 3.4, dur: 0.5, color: ORO });
    });
    this.audio.onda(); this.camAv.sacudir(0.35); if (i) this.hud.aviso(i === r.oleadas.length - 1 ? '¡La última guardia!' : '¡Salen más de la arena!', 1.8);
  }
  // Se acaba, bien o mal: los que queden vuelven a ser arena
  _dejarPrueba() {
    if (!this.prueba) return; this.prueba = this.mundo.enPrueba = null; this.audio.setAmbiente({ viento: 0.35 });
    for (const e of this._deLaPrueba()) this.vfx.emitir(e.pos.x, e.pos.y + 1, e.pos.z, { n: 50, color: '#d8b98a', vel: 2.4, vida: 1.2, tam: 0.42, gravedad: 6, dispersion: 1.2 });
    if (this.fijado && this.fijado.prueba) this.fijado = null; this.enemigos.retirar(e => e.prueba && !e.muerto);
  }
  _relojHecho(r) {
    const n = this.partida.desierto; this._dejarPrueba(); const s = despertarReloj(n, r.id); if (!s) return;
    this.audio.sello(); this.vfx.chispas(r.p, ORO, 60); this.vfx.onda(r.x, r.z, { radio: RELOJ.radio + 8, dur: 1, color: ORO }); this.camAv.sacudir(0.4);
    this.hud.region(r.nombre, s.quedan ? `Vuelve a dar la hora · ${n.relojes.length}/3` : 'Los tres dan la hora. La tumba se abre'); this.hud.destelloObjetivo(); this.guardar();
    if (!s.quedan) this._verAbrirse(28, 70);
  }
  _pintarSol() {
    const E = this.hud.$.estado; if (!this._barraSol) { const b = this._barraSol = document.createElement('div'); b.className = 'av-barra av-frio av-sol'; b.innerHTML = '<i></i><em>⌛</em>'; E.insertBefore(b, E.querySelector('.av-fila')); }
    const q = this.prueba; this._barraSol.style.display = q ? '' : 'none'; if (!q) return;
    this._barraSol.firstChild.style.width = (q.t / RELOJ.dura * 100).toFixed(1) + '%'; this._barraSol.classList.toggle('av-llena', !this.mundo.dentro(q.r, this.jugador.pos));
  }

  // ---- Gente ----
  _zulema(h) {
    const n = this.partida.desierto, m = momento(n), nueva = !n.hablada; n.hablada = true; this.estado = 'pausa'; this._soltarPuntero(); this._desmontar(); this.audio.ui(); this.gente.hablar(h, 4, true);
    const lista = RELOJES.map(a => `<br>${n.relojes.includes(a.id) ? '☀' : '·'} ${a.nombre}`).join('');
    const pie = m === 3 ? '' : m === 2 ? '<div class="av-encargo"><b>⌛ Nekhemet, faraón de Nahir</b><br>Cuando se hunda, sube a una losa entera y no te muevas: al salir se estrella contra ella y queda aturdido. Cada losa tarda un rato en recomponerse</div>' : `<div class="av-encargo"><b>⌛ Los tres relojes de sol</b>${lista}</div>`;
    this.audio.voz('vecino', ZULEMA[m], h.voz, { urgente: true });
    this.hud.panel(h.nombre, `<p class="av-dicho">«${ZULEMA[m]}»</p>${pie}`, [{ texto: nueva ? 'Allá voy' : 'Adiós', accion: () => { this.guardar(); this.reanudar(); } }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(() => this.reanudar()) }], 'av-vitrina');
    this.guardar();
  }
  _decir(h, parar) {
    if (h.id === 'zulema') return;
    const s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 }), t = fraseDesierto(h.id, this.partida.desierto, s.n++); if (t) this._dice(h, t, parar); else s.t = this.gente.t;
  }

  // ---- Guía, mapa y diario ----
  _capitulo() { const a = pasoActual(this.partida); return a && a.cap.entreno === 'B' && !this.partida.libre ? a.cap : null; }
  _paso() {
    const p = this.partida, x = pasoDesierto(p), cap = this._capitulo();
    if (this.prueba) return { clase: '', va: 'nada', texto: 'Aguanta dentro del círculo hasta que el sol dé la vuelta', cap };
    if (!x) return this._caza() || { clase: '', va: 'puerta', texto: 'Las Arenas de Nahir están en calma. Vuelve cuando quieras' };
    return { clase: '', va: x.va, texto: x.va === 'puerta' ? `Vuelve al valle y cuéntaselo a ${GREMIOS[claseDe(this.personaje)].maestro.corto}` : x.texto(p.desierto), cap };
  }
  _destino() {
    const s = this._paso(), J = this.jugador.pos, M = this.mundo;
    if (s.va === 'nada') return null;
    if (s.va === 'zulema') { const h = this.gente.lista.find(q => q.id === 'zulema') || this.R.gente[0]; return { x: h.x, z: h.z, icono: '📜' }; }
    if (s.va === 'reloj') { const r = M.relojes.filter(q => !M.hecho(q)).sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z))[0]; return r && { x: r.x, z: r.z, icono: '⌛' }; }
    if (s.va === 'tumba') { const e = this.enemigos.lista.find(q => q.tipo === 'nekhemet' && !q.muerto); return e && e.estado !== 'patrulla' ? null : { x: TUMBA.x, z: TUMBA.z + 8, icono: '⚔' }; }
    return super._destino();
  }
  _marcas(add, p, dg) {
    super._marcas(add, p, dg);
    for (const r of this.mundo.relojes) add('re-' + r.id, this.mundo.hecho(r) ? '☀' : '⌛', r.x, r.z, this.mundo.hecho(r));
    if (this._tHundido > 0) this.mundo.losas.forEach((l, i) => { if (l.t <= 0) add('lo-' + i, '◆', l.x, l.z); });
  }
  _enMapa(l) {
    for (const r of this.mundo.relojes) l.push({ id: 're-' + r.id, tipo: 'saco', icono: '⌛', x: r.x, z: r.z, nombre: r.nombre, hecho: this.mundo.hecho(r) });
    const s = this.R.gente[0]; l.push({ id: s.id, tipo: 'vecino', icono: '📜', x: s.x, z: s.z, nombre: s.nombre });
  }
  _filasMapa() { return `<li><span>⌛</span> Relojes de sol <b>${this.partida.desierto.relojes.length}/${RELOJES.length}</b></li>`; }
  mostrarDiario(volver) {
    this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const n = this.partida.desierto, k = PASOS.findIndex(x => !x.hecho(n)), l = k < 0 ? PASOS : PASOS.slice(0, k + 1), cap = this._capitulo();
    this.hud.panel('Arenas de Nahir', `<div class="av-d"><section class="av-actual"><h4>${cap ? `Capítulo ${cap.num} · ${cap.nombre}` : 'Los cuarenta de Nahir'}${k < 0 ? ' ✓' : ''}</h4><p>Los gremios mandaron aquí a cuarenta, y volvieron doce. La nieve les enseñó a no pararse; la arena, a no ceder el sitio. Sin eso, ningún gremio forja el grado B.</p><ul>${l.map((x, i) => `<li${i === k ? ' class="av-ahora"' : ''}>${x.texto(n)}</li>`).join('')}</ul></section>
      <section><h4>Los relojes de sol ⌛</h4><p>Al tocar uno, la arena manda a los suyos. Aguanta dentro del círculo hasta que el sol dé la vuelta: si sales, retrocede; si no queda nadie en pie, corre el triple.</p></section>
      <section><h4>Al volver</h4><p>${PAGA_DESIERTO.ecos} ❖ y ${PAGA_DESIERTO.piezas} ${MATERIALES[this._cual('propio')].icono}. Con esto se puede forjar el grado B.</p></section></div>`, [{ texto: 'Cerrar', accion: volver }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(volver) }], 'av-p-diario');
  }
}
