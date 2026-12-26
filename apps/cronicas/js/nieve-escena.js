// Sierra Callada (nieve.js, las reglas): el mapa de la nieve, con su frío, sus almenaras y Cryon. ModoNieve hereda de ModoRegion
// (expedicion.js) y añade lo que solo pasa aquí.
import * as THREE from 'three';
import { ModoRegion, MundoRegion } from './expedicion.js';
import { ALMENARAS, GUARDIA, GLACIAR, PIRAS, PIRA, FRIO, SABINA, PAGA_NIEVE, PASOS, enfriar, curtido, glaciarAbierto, encenderAlmenara, pasoNieve, momento, fraseNieve } from './nieve.js';
import { ESCENAS } from './escenas.js';
import { MATERIALES, claseDe } from './armaduras.js';
import { GREMIOS } from './gremios.js';
import { pasoActual } from './historia.js';

const TECLA = '<span class="av-tecla">E</span> ', LUMBRE = { llama: [2.4, 1.1, 0.3], brasa: '#ff5a1a' };
const VENTISCA = { avisa: 2.8, dura: 6.5 };
const CUENTA = { hoguera: 10, almenara: 15 }; // metros que calienta cada fuego

class MundoNieve extends MundoRegion {
  _montar() {
    super._montar(); this.nieve = null;
    this.almenaras = ALMENARAS.map(a => { const f = this._crearFuego(a.x, a.z, LUMBRE); f.g.scale.setScalar(1.9); return Object.assign(f, { id: a.id, nombre: a.nombre }); });
    this.piras = PIRAS.map(([x, z]) => Object.assign(this._crearFuego(x, z, LUMBRE), { t: 0 }));
    this.muro = null;
  }
  sincronizar(p) {
    super.sincronizar(p); this.nieve = p.nieve; for (const f of this.piras) f.t = 0;
    const si = glaciarAbierto(p.nieve);
    if (!si && !this.muro) this.muro = this.vfx.barreraCilindro(new THREE.Vector3(GLACIAR.x, this.alturaEn(GLACIAR.x, GLACIAR.z) - 3, GLACIAR.z), GLACIAR.r, 26, '#dff4ff');
    else if (si) this.abrirGlaciar();
  }
  abrirGlaciar(espera = 0) { if (this.muro) { this.vfx.disolverBarrera(this.muro, espera); this.muro = null; } }
  arde(f) { return f.id ? this.nieve.almenaras.includes(f.id) : glaciarAbierto(this.nieve) && !(f.t > 0); }
  // ¿Llega aquí el calor de algún fuego? soloPiras: en la ventisca no vale otra cosa
  calienta(p, soloPiras) {
    const en = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r;
    return this.piras.find(f => this.arde(f) && en(f, PIRA.abrigo)) || (!soloPiras && (this.hogueras.find(h => en(h, CUENTA.hoguera)) || this.almenaras.find(f => this.arde(f) && en(f, CUENTA.almenara)))) || null;
  }
  interactuable(pos) {
    const f = this.almenaras.find(q => !this.arde(q) && Math.hypot(q.x - pos.x, q.z - pos.z) < 4.6);
    return f ? { tipo: 'almenara', f, texto: `${TECLA}Encender la ${f.nombre}` } : super.interactuable(pos);
  }
  limitar(pos) {
    const empuje = super.limitar(pos); if (!this.muro) return empuje;
    const dx = pos.x - GLACIAR.x, dz = pos.z - GLACIAR.z, d = Math.hypot(dx, dz) || 1, R = GLACIAR.r + 0.6; if (d >= R) return empuje;
    pos.x = GLACIAR.x + dx / d * R; pos.z = GLACIAR.z + dz / d * R; return this.tocaMuro = true;
  }
  actualizar(dt) {
    super.actualizar(dt);
    this.almenaras.forEach((f, i) => { this._animarFuego(f, this.arde(f), i, dt); f.brasas.visible = true; });
    this.piras.forEach((f, i) => { if (f.t > 0 && (f.t -= dt) <= 0 && this.audio) this.audio.fuego(); this._animarFuego(f, this.arde(f), i + 5, dt); });
  }
}

export class ModoNieve extends ModoRegion {
  constructor(ctx) { super(ctx); this.frio = 0; this.tormenta = null; }
  _piezas() { return { ...super._piezas(), Mundo: MundoNieve }; }
  _muestras(g) { super._muestras(g); this.enemigos.al.ventisca = e => this._ventisca(e); }
  _saludo() { super._saludo(); const n = this.partida.nieve; this._primera = !n.visitada && !this.partida.libre; n.visitada = true; this.frio = 0; this.tormenta = null; this._cryonVisto = false; this._viales = this.j.viales; }

  // ---- Enemigos ----
  _jefeCaido() { return this.partida.nieve.jefe; }
  _poblarEnemigos() { super._poblarEnemigos(); this.tormenta = null; if (!glaciarAbierto(this.partida.nieve)) this.enemigos.retirar(e => e.tipo === 'cryon'); }
  _bestiaMuerta(e) {
    super._bestiaMuerta(e); this.frio = Math.max(0, this.frio - 14);
    if (e.tipo !== 'cryon') return;
    this.tormenta = null; this.frio = 0; this.partida.nieve.jefe = true; this.audio.setAmbiente({ viento: 0.5, tension: 0 }); this.guardar();
    this.hud.region('El invierno ha terminado', 'El frío ya no te conoce'); this.hud.destelloObjetivo();
    setTimeout(() => { if (this.activo) this.hud.aviso('Vuelve al valle: ya tienes lo que falta para el grado C', 4.5); }, 4600);
  }
  // Cryon alza la ventisca (bestias-ia.js): devuelve lo que dura. Solo salva una pira encendida, y al acabar la deja apagada
  _ventisca(e) {
    this.tormenta = { t: 0, e }; this.audio.setAmbiente({ viento: 1 });
    this.hud.aviso('¡Ventisca! Corre a una pira encendida 🔥', VENTISCA.avisa); return VENTISCA.avisa + VENTISCA.dura;
  }

  actualizar(dtReal) {
    super.actualizar(dtReal); if (!this.activo || !this.partida) return;
    const dt = Math.min(0.05, dtReal);
    if (this.estado === 'juego') this._pasarFrio(dt); else if (this.estado === 'muerto') { this.frio = 0; this.tormenta = null; }
    this._pintarFrio(dt);
  }
  _pasarFrio(dt) {
    const p = this.jugador.pos, M = this.mundo, W = this.tormenta;
    if (W) {
      W.t += dt; const fin = VENTISCA.avisa + VENTISCA.dura; if (W.e.muerto || W.e.estado !== 'ventisca') W.t = W.t > fin - 0.4 ? fin + 0.01 : 99; // 99: se ha cortado antes de tiempo
      else W.e.tEstado = W.t; // los dos a la vez, aunque Cryon vaya más deprisa por estar herido
      const sopla = W.t > VENTISCA.avisa;
      if (Math.random() < dt * 60) this.vfx.emitir(p.x + (Math.random() - 0.5) * 16, p.y + 1 + Math.random() * 3, p.z + (Math.random() - 0.5) * 16, { color: '#f4faff', vel: sopla ? 9 : 4, vida: 0.7, tam: 0.22, dispersion: 1.5 });
      if (W.t > fin) {
        const f = W.t < 90 && M.calienta(p, true); if (f) { f.t = PIRA.reposo; this.vfx.chispas(f.p, '#ffd36a', 30); this.hud.aviso('La pira se ha apagado: tardará en volver a prender', 2.6); }
        this.tormenta = null; this.audio.setAmbiente({ viento: 0.5 });
      }
    }
    const ventisca = !!this.tormenta && W.t > VENTISCA.avisa, fuego = !!M.calienta(p, ventisca), j = this.j, antes = this.frio;
    this.frio = enfriar(antes, dt, { fuego, ventisca, curtido: curtido(this.partida), noche: this.ciclo.esNoche, corre: this._tPelea > 0 || this.jugador.vel.lengthSq() > 25, montado: this.jugador.montado });
    if (j.viales < this._viales) this.frio = Math.max(0, this.frio - FRIO.vial); this._viales = j.viales;
    if (antes < FRIO.avisa && this.frio >= FRIO.avisa && !ventisca) this.hud.aviso('El frío te cala: busca un fuego 🔥', 3);
    if (this.frio >= FRIO.tope) {
      j.vida -= FRIO.matar * (ventisca ? 1.8 : 1) * dt; if ((this._tTirita = (this._tTirita || 0) - dt) <= 0) { this._tTirita = 1.2; this.hud.danio(); }
      if (j.vida <= 0) { j.vida = 0; j.muerto = true; this._muerte(); }
    }
    const d = Math.hypot(p.x - GLACIAR.x, p.z - GLACIAR.z);
    if (M.tocaMuro) { M.tocaMuro = false; if (!(this._tMuro > this.partida.tiempoJuego)) { this._tMuro = this.partida.tiempoJuego + 6; this.audio.error(); this.hud.aviso(`El Glaciar está cerrado: enciende las tres almenaras (${this.partida.nieve.almenaras.length}/3)`, 3.4); } }
    if (!this._cryonVisto && d < GLACIAR.r - 5 && this.enemigos.lista.some(e => e.tipo === 'cryon' && !e.muerto)) { this._cryonVisto = true; this._escena(ESCENAS.cryon, () => {}); }
  }
  _pintarFrio(dt) {
    if (!this._barraFrio) {
      const b = this._barraFrio = document.createElement('div'); b.className = 'av-barra av-frio'; b.innerHTML = '<i></i><em>❄</em>'; this.hud.$.estado.insertBefore(b, this.hud.$.estado.querySelector('.av-fila'));
      this._escarcha = document.createElement('div'); this._escarcha.className = 'av-escarcha'; this.hud.raiz.prepend(this._escarcha);
    }
    const k = this.frio / FRIO.tope; this._k = (this._k || 0) + (k - (this._k || 0)) * Math.min(1, dt * 4);
    this._barraFrio.firstChild.style.width = (k * 100).toFixed(1) + '%'; this._barraFrio.classList.toggle('av-llena', k > FRIO.avisa / 100); this._barraFrio.style.display = k > 0.005 || !curtido(this.partida) ? '' : 'none';
    this._escarcha.style.opacity = Math.max(0, (this._k - 0.35) / 0.65).toFixed(2);
  }

  // ---- Almenaras y gente ----
  _usar() {
    const o = this._interactuable();
    if (o && o.tipo === 'almenara') { this._almenara(o.f); return; }
    if (o && o.tipo === 'gente' && o.h.id === 'sabina') { this._sabina(o.h); return; }
    super._usar();
  }
  _almenara(f) {
    const quedan = this.enemigos.lista.filter(e => !e.muerto && Math.hypot(e.pos.x - f.x, e.pos.z - f.z) < GUARDIA).length;
    if (quedan) { this.audio.error(); this.hud.aviso(`Aún la ${quedan > 1 ? `rondan ${quedan}` : 'ronda uno'}: apártalo${quedan > 1 ? 's' : ''} antes`, 2.6); return; }
    const n = this.partida.nieve, r = encenderAlmenara(n, f.id); if (!r) return;
    this.frio = 0; this.audio.fuego(); this.audio.sello(); this.vfx.chispas(f.p, '#ffd36a', 50); this.camAv.sacudir(0.4);
    this.hud.region(f.nombre, r.quedan ? `Arde otra vez · ${n.almenaras.length}/3` : 'Las tres arden. El Glaciar se abre'); this.hud.destelloObjetivo(); this.guardar();
    if (r.quedan) return;
    const y = this.E.alturaEn(this.esc, GLACIAR.x, GLACIAR.z); this._desmontar(); this.estado = 'cine'; this.fijado = null; this.hud.cine(true); this.j.iframes = 99;
    this.mundo.abrirGlaciar(1.8); this.camAv.iniciarCinematica(new THREE.Vector3(GLACIAR.x + 14, y + 30, GLACIAR.z + 78), new THREE.Vector3(GLACIAR.x, y + 6, GLACIAR.z), 1.6, 3.4);
    this._alFinCine = () => { this._poblarEnemigos(); this.hud.destelloObjetivo(); };
  }
  _sabina(h) {
    const n = this.partida.nieve, m = momento(n), nueva = !n.hablada; n.hablada = true; this.estado = 'pausa'; this._soltarPuntero(); this._desmontar(); this.audio.ui(); this.gente.hablar(h, 4, true);
    const lista = ALMENARAS.map(a => `<br>${n.almenaras.includes(a.id) ? '🔥' : '·'} ${a.nombre}`).join('');
    const pie = m === 3 ? '' : m === 2 ? '<div class="av-encargo"><b>❄ Cryon, el último examen</b><br>Cuando alce la ventisca, refúgiate junto a una pira encendida. Mientras sopla, él no se mueve</div>' : `<div class="av-encargo"><b>❄ Las tres almenaras</b>${lista}</div>`;
    this.audio.voz('vecino', SABINA[m], h.voz, { urgente: true });
    this.hud.panel(h.nombre, `<p class="av-dicho">«${SABINA[m]}»</p>${pie}`, [{ texto: nueva ? 'Allá voy' : 'Adiós', accion: () => { this.guardar(); this.reanudar(); } }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(() => this.reanudar()) }], 'av-vitrina');
    this.guardar();
  }
  _decir(h, parar) {
    if (h.id === 'sabina') return;
    const s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 }), t = fraseNieve(h.id, this.partida.nieve, s.n++); if (t) this._dice(h, t, parar); else s.t = this.gente.t;
  }

  // ---- Guía, mapa y diario ----
  _paso() {
    const p = this.partida, x = pasoNieve(p), a = pasoActual(p); if (!x) return { clase: '', va: 'puerta', texto: 'Sierra Callada está en calma. Vuelve cuando quieras' };
    return { clase: '', va: x.va, texto: x.va === 'puerta' ? `Vuelve al valle y cuéntaselo a ${GREMIOS[claseDe(this.personaje)].maestro.corto}` : x.texto(p.nieve), cap: a && a.cap.entreno === 'C' && !p.libre ? a.cap : null };
  }
  _destino() {
    const s = this._paso(), J = this.jugador.pos, M = this.mundo;
    if (s.va === 'sabina') { const h = this.gente.lista.find(q => q.id === 'sabina') || this.R.gente[0]; return { x: h.x, z: h.z, icono: '📜' }; }
    if (s.va === 'almenara') { const f = M.almenaras.filter(q => !M.arde(q)).sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z))[0]; return f && { x: f.x, z: f.z, icono: '🔥' }; }
    if (s.va === 'glaciar') { const e = this.enemigos.lista.find(q => q.tipo === 'cryon' && !q.muerto); return e && e.estado !== 'patrulla' ? null : { x: GLACIAR.x, z: GLACIAR.z + 8, icono: '⚔' }; }
    return super._destino();
  }
  _marcas(add, p, dg) {
    super._marcas(add, p, dg);
    for (const f of this.mundo.almenaras) add('al-' + f.id, this.mundo.arde(f) ? '🔥' : '♨', f.x, f.z, !this.mundo.arde(f));
    if (this.tormenta) for (const [i, f] of this.mundo.piras.entries()) if (this.mundo.arde(f)) add('pi-' + i, '🔥', f.x, f.z);
  }
  _enMapa(l) {
    for (const f of this.mundo.almenaras) l.push({ id: 'al-' + f.id, tipo: 'saco', icono: '🔥', x: f.x, z: f.z, nombre: f.nombre, hecho: this.mundo.arde(f) });
    const s = this.R.gente[0]; l.push({ id: s.id, tipo: 'vecino', icono: '📜', x: s.x, z: s.z, nombre: s.nombre });
  }
  _filasMapa() { return `<li><span>🔥</span> Almenaras <b>${this.partida.nieve.almenaras.length}/${ALMENARAS.length}</b></li>`; }
  mostrarDiario(volver) {
    this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const p = this.partida, n = p.nieve, k = PASOS.findIndex(x => !x.hecho(n)), l = k < 0 ? PASOS : PASOS.slice(0, k + 1), a = pasoActual(p), cap = a && a.cap.entreno === 'C' && !p.libre ? a.cap : null;
    this.hud.panel('Sierra Callada', `<div class="av-d"><section class="av-actual"><h4>${cap ? `Capítulo ${cap.num} · ${cap.nombre}` : 'El invierno de los Doce'}${k < 0 ? ' ✓' : ''}</h4><p>Aquí pasaron los Doce su primer invierno. Lo que enseña el frío no se aprende en ninguna aldea, y sin ello ningún gremio forja el grado C.</p><ul>${l.map((x, i) => `<li${i === k ? ' class="av-ahora"' : ''}>${x.texto(n)}</li>`).join('')}</ul></section>
      <section><h4>El frío ❄</h4><p>Sube al raso, y más de noche. Baja junto a las hogueras y las almenaras encendidas. Correr y pelear lo frenan, y un vial lo quita casi del todo.</p></section>
      <section><h4>Al volver</h4><p>${PAGA_NIEVE.ecos} ❖ y ${PAGA_NIEVE.piezas} ${MATERIALES[this._cual('propio')].icono}. Con esto se puede forjar el grado C.</p></section></div>`, [{ texto: 'Cerrar', accion: volver }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(volver) }], 'av-p-diario');
  }
}
