// Lo común a las mazmorras de los pueblos natales (natal.js): la boca cerrada hasta que la historia lleva a ella, los tres toques (campanas,
// cadenas…) que sueltan la esquirla, los que vienen a por ella, el jefe tras su puerta y los cofres. Cada pueblo hereda y pone lo suyo:
// raices-escena.js (Cantalba), guardia-escena.js (Altaguarda), caja-escena.js (Calallave) y catedral-escena.js (Claraluz). Las reglas y la gente, en natal.js; los pasos, en origenes.js.
//
// d, además de lo de Mazmorra: { toques: tipo del paso de los tres toques, consuelo, ultimo, oleada, tras, fin: [rótulo, frase], abre, escuchar, tapada, cae, donde: { sima, sala }, calma, quieta }.
// Quien hereda define: _montarSuyo, _crearTapon, _ponerJefe, _presenta y, si quiere, _ponerOleada, _cierre (lo que tapa la puerta del jefe), _agarre, _diceVelo, _suelta…
import { Mazmorra, E_ } from './mazmorra-escena.js';
import { NATALES, oleada, pasoNatal, pasado, bocaAbierta, salasToque, sima, sala, centroDe, poblacion, abrirCofreNatal } from './natal.js';
import { ORIGENES, avanzarPrologo } from './origenes.js';
import { pasoActual } from './historia.js';
import { malla } from './prologo.js';
import { cargarModelo } from './modelos.js';
import { recalcularJugador } from './estado.js';
import { Habitantes } from '../../../js/habitantes.js';

export const soltar = g => g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } else if (o.isSprite) o.material.dispose(); });

export class MazmorraNatal extends Mazmorra {
  constructor(A, mapa, d) { const M = NATALES[mapa].mazmorra; super(A, { id: M.id, nombre: M.nombre, lema: M.lema, ...d }); this.mapa = mapa; this.icono = M.icono; this.personas = []; this.gente = null; this.tapon = null; this.cosas = []; }
  get c() { return this.A.partida.natal[this.mapa]; }
  get x() { return pasoNatal(this.A.partida, this.mapa); }
  _es(tipo) { const x = this.x; return !!x && x.tipo === tipo; }
  _pasado(tipo) { return pasado(this.A.partida, this.mapa, tipo); }
  // Las salas cuyo toque ya se ha dado
  get hechas() { const x = this.x; return !x ? [] : this._pasado(this.d.toques) ? [0, 1, 2] : x.tipo === this.d.toques ? this.A.partida.prologo.hechas : []; }

  // --- Desde fuera ---------------------------------------------------------------
  // Hasta que la historia llega aquí, la boca está cerrada
  sincronizar() {
    if (!this.el) return; const abierta = bocaAbierta(this.A.partida, this.mapa);
    if (!abierta && !this.tapon) { const q = this.frente(0.15); this.tapon = this._crearTapon(); this.tapon.position.set(q.x, q.y - 0.1, q.z); this.tapon.rotation.y = q.rumbo; this.tapon.name = 'aventura-raices'; this.A.scene.add(this.tapon); }
    else if (abierta && this.tapon) this._destapar(true);
  }
  _destapar(ya) { const t = this.tapon; this.tapon = null; if (ya) { this.A.scene.remove(t); soltar(t); } else this._baja = { g: t, t: 0, de: this.A.scene }; }
  fuera(dt) {
    if (this.tapon && bocaAbierta(this.A.partida, this.mapa)) { this._destapar(); this.A.audio.sello(); this.A.camAv.sacudir(0.25); this.A.hud.aviso(this.d.abre, 4); }
    if (this.tapon && this.enPuerta(this.A.jugador.pos)) { const q = this.frente(1.1), p = this.A.jugador.pos, d = (p.x - q.x) * Math.sin(q.rumbo) + (p.z - q.z) * Math.cos(q.rumbo); if (d < 0) { p.x -= d * Math.sin(q.rumbo); p.z -= d * Math.cos(q.rumbo); } }
    this._hundir(dt);
  }
  _hundir(dt) { const b = this._baja; if (!b) return; b.t += dt; const k = Math.min(1, b.t / 1.6); b.g.scale.y = Math.max(0.01, 1 - k * k); b.g.position.y -= dt * 0.5; if (k >= 1) { b.de.remove(b.g); soltar(b.g); this._baja = null; } }
  interactuable(p) {
    if (this.dentro) return this._cerca(p);
    if (!this.enPuerta(p)) return null;
    return bocaAbierta(this.A.partida, this.mapa) ? { tipo: 'cripta', que: 'bajar', texto: `${E_}Bajar a ${this.d.nombre}` } : { tipo: 'cripta', que: 'tapada', texto: E_ + this.d.escuchar };
  }
  marca() { return this.el ? { id: 'raices', icono: this.icono, x: this.el.x, z: this.el.z, nombre: this.d.nombre, hecho: false } : null; }
  async _previos() { const g = this.A._modelosGente; for (const m of this.d.modelos || []) if (!g[m]) g[m] = await cargarModelo(m).catch(() => null); }
  _trasBajar(nueva) {
    if (this._es('bajar')) { avanzarPrologo(this.A.partida); this.A.guardar(); this._luego(4.4, this.d.ultimo, 5); } else if (nueva && !this.x) this._luego(4.4, this.d.consuelo, 4);
  }

  // --- Lo que se construye una sola vez ------------------------------------------
  _montarCosas(maz) {
    const P = maz.plano; this.sima = sima(P); this.sala = sala(P); this.salas = salasToque(P); this.centroSima = maz.punto(centroDe(this.sima)); this.centroSala = maz.punto(centroDe(this.sala));
    // la esquirla, en mitad de la sima, y lo que la sujeta
    const m = this.esquirla = malla('esquirla'); m.g.position.copy(this.centroSima); m.gira.position.y = m.alto; this.grupo.add(m.g);
    this.agarre = this._agarre(); this.agarre.position.copy(this.centroSima); this.grupo.add(this.agarre);
    this.velos = maz.rej.puertas.filter(q => q.lados && q.lados.includes(this.sala.id)).map(q => { const v = this._velo(q); v.g = this._cierre(); v.g.position.set(v.x, v.y, v.z); v.g.rotation.y = v.yaw; this.grupo.add(v.g); return v; });
    this.gente = new Habitantes({ scene: this.grupo, escena: null, alturaEn: (x, z) => maz.alturaSueloBajo(x, this.centroSala.y + 0.9, z, 0.3, 1).altura }); this.personas = this.gente.lista;
    this._montarSuyo(maz, P);
  }
  _pon(g) { this.cosas.push(g); this.grupo.add(g); return g; } // lo que se quita al salir del juego
  _alSala(e) {
    const D = this.d.donde; if (e.id === this.sima.id) this.A.hud.region(...D.sima); else if (e.id === this.sala.id && !this._es('jefe')) this.A.hud.region(...D.sala);
  }
  revivir() { this.poblar(); this._velos(true); this.A.hud.jefe(null); this.A.audio.setAmbiente({ tension: 0 }); this._alInicio(); return this._es('jefe') ? this.d.otraVez : this.d.despierta; }

  poblar() {
    const G = this.G, x = this.x; G.quitarTodos(); G.duelo = null; this.jefe = null; this.oleada = null; this._visto = false; this.A.fijado = null;
    this._alPoblar(poblacion(this.maz.plano, this.mapa, this.hechas, this._pasado(NATALES[this.mapa].paz)));
    if (x && !this._pasado('jefe')) this.jefe = this._ponerJefe(centroDe(this.sala));
  }
  _alPoblar(l) { for (const q of l) this.G.poner(q.tipo, q, {}); }

  // --- Las puertas del salón -------------------------------------------------------
  _cerrada() { return !!this.G.duelo || !this._pasado('esquirla') || (this._es('pelea') && this.x.dentro); }
  _velos(ya) { super._velos(ya); for (const v of this.velos) { const k = v.b ? 1 : 0; v.k = ya || v.k == null ? k : v.k + Math.sign(k - v.k) * Math.min(Math.abs(k - v.k), 0.02); v.g.visible = v.k > 0.02; v.g.scale.y = Math.max(0.02, v.k); } }

  // Un toque más de los tres: cuenta, rótulo y lo que diga la historia
  _toque(n, nombre, avance, fin) {
    const A = this.A, p = A.partida, x = this.x; if (!x || x.tipo !== this.d.toques || p.prologo.hechas.includes(n)) return false;
    const k = p.prologo.hechas.length, ya = avance(p, n); A.hud.region(nombre, ya ? fin : `${k + 1} de 3`); this._luego(3.6, x.dichos[k], 4.6); if (ya) A.audio.sello(); A.guardar(); return true;
  }

  // --- Cada fotograma, dentro -----------------------------------------------------------
  actualizar(dt, dtJ) {
    super.actualizar(dt); this._hundir(dt); const A = this.A, x = this.x;
    // la esquirla, sujeta hasta que se dan los tres toques
    const hay = x && !this._pasado('esquirla'), suelta = hay && x.tipo === 'esquirla', m = this.esquirla, ve = this._ve(this.sima.id); m.g.visible = !!hay && ve;
    if (m.g.visible) { m.gira.rotation.y += dt * 1.2; m.gira.position.y = m.alto + Math.sin(this.t * 2) * 0.09; if (Math.random() < dt * 6) A.vfx.emitir(this.centroSima.x, this.centroSima.y + m.alto, this.centroSima.z, { color: m.color, vel: 0.4, subida: 0.7, vida: 1, tam: 0.12, dispersion: 0.5 }); }
    const quiere = hay && !suelta ? 1 : 0; this._k = this._k == null ? quiere : this._k + (quiere - this._k) * Math.min(1, dt * 1.6); this._aprieta(this._k, ve);
    this._suyo(dt, dtJ);
    if (!this.x) return; // puede haber acabado mientras tanto
    if (x.tipo === 'pelea' && x.dentro) this._pelea(dt);
    if (x.tipo === 'jefe') this._jefe();
  }
  _suyo() {}
  // Al soltar la esquirla, lo que dormía en la sima viene a por ella
  _pelea(dt) {
    const A = this.A; if (A.estado !== 'juego') return;
    if (!this.oleada) {
      const P = A.jugador.pos, l = this._salen().sort((a, b) => this.maz.punto(b).distanceTo(P) - this.maz.punto(a).distanceTo(P));
      this.oleada = oleada(this.mapa).map((t, i) => { const e = this.G.poner(t, l[i], {}); e.dormita = false; e.estado = 'persigue'; e.tEstado = -i * 0.8; e.espera = 0.8 + i * 0.7; this._asoma(e); return e; });
      this._acaba = 0; A.audio.grunido(); A.hud.aviso(this.d.oleada, 3.4); return;
    }
    if (this.oleada.every(e => e.muerto) && (this._acaba += dt) > 1.2) { avanzarPrologo(A.partida); A.audio.sello(); A.camAv.sacudir(0.4); this._luego(1.4, this.d.tras, 4.6); A.guardar(); }
  }
  _salen() { const r = this.sima.rects[0]; return [[r[0] + 1.8, r[1] + 1.8], [r[2] - 1.8, r[1] + 1.8], [r[2] - 1.8, r[3] - 1.8], [r[0] + 1.8, r[3] - 1.8]].map(([x, z]) => ({ x, z, piso: this.sima.piso })); }
  _asoma(e) { this.A.vfx.emitir(e.pos.x, e.pos.y + 0.4, e.pos.z, { n: 40, color: '#4a3a5a', vel: 4, subida: 3.5, vida: 0.9, tam: 0.4 }); }
  // El jefe espera quieto hasta que se llega a él; la escena que lo presenta solo sale la primera vez
  _jefe() {
    const A = this.A, e = this.jefe, p = A.jugador.pos; if (!e || e.muerto || !e.velado || this._visto || A.estado !== 'juego' || this.maz.salaJugador !== this.sala.id || Math.hypot(p.x - e.pos.x, p.z - e.pos.z) > 11.5) return;
    this._visto = true; this._dira = null; this.G.duelo = e; const S = this._presenta();
    const pelea = () => { e.velado = e.invulnerable = e.dormita = false; e.estado = 'persigue'; e.tEstado = 0; e.espera = 1.2; e.tSalto = 6; // que dé tiempo a leer
      A.audio.setAmbiente({ tension: 1 }); A.hud.region(...S.region); this._luego(4.6, S.consejo, 4.4); };
    if (this.c.visto) { pelea(); return; }
    this.c.visto = true; if (S.suena) S.suena(); A._escenaJefe(e, S.plano, S.escena, pelea);
  }
  alMorir(e) {
    const A = this.A; if (e !== this.jefe) return;
    this.G.duelo = null; A.hitStop = 0.2; A.audio.sello(); A.audio.setAmbiente({ tension: 0 }); A.j.iframes = 4; if (this._es('jefe')) avanzarPrologo(A.partida); A.hud.region(...this.d.fin); A.guardar();
  }

  // --- Lo que se puede tocar --------------------------------------------------------------
  _cerca(p) {
    if (this._es('esquirla') && Math.hypot(this.centroSima.x - p.x, this.centroSima.z - p.z) < 2.4) return { tipo: 'cripta', que: 'esquirla', texto: E_ + 'Coger la esquirla' };
    return super._cerca(p);
  }
  usar(o) {
    const A = this.A, c = this.c, p = A.partida;
    if (o.que === 'bajar') this.bajar();
    else if (o.que === 'tapada') { this._tapada(); A.hud.aviso(this.d.tapada, 4); }
    else if (o.que === 'salida') this.subir();
    else if (o.que === 'esquirla') { const x = this.x, C = this.centroSima; avanzarPrologo(p); A.audio.cristal(3); A.audio.sello(); A.vfx.emitir(C.x, C.y + 1, C.z, { n: 60, color: '#ffe6a8', vel: 3, subida: 2.4, vida: 1.2, tam: 0.26 }); this.esquirla.g.visible = false; A.guardar(); if (x) A._escena(ORIGENES[p.heroe].esquirla, () => A.aprenderYa()); }
    else if (o.que === 'cofre') {
      if (!this._abrirArca(o.cofre)) return; const r = abrirCofreNatal(c, o.cofre, this.mapa); if (!r) return; const n = A._ganarEcos(r.ecos);
      if (r.reliquia && !p.reliquias.includes(r.reliquia)) { p.reliquias.push(r.reliquia); recalcularJugador(A.j, p, A.personaje); A.obtenerReliquia(r.reliquia); } else A.hud.aviso(r.llave ? this.d.hallada : `+${n} ecos`, r.llave ? 3.5 : 1.8);
      A.guardar();
    } else if (o.que === 'reja') this._abrirReja(o);
  }
  _tapada() {}
  // Lo que deja el pueblo en paz: su escena, un fundido, y ya de vuelta en el pueblo
  _enPaz(escena) {
    const A = this.A, x = this.x; A._escena(escena || x.escena, () => {
      avanzarPrologo(A.partida); this.subir(() => { const q = A.enPaz(); A.jugador.colocar(q.x, q.z, q.yaw); A.camAv.yaw = q.yaw; A.camAv._inicializada = false; });
    });
  }

  // --- Guía, brújula y plano ------------------------------------------------------------------
  _meta() {
    const x = this.x; if (!x) return null; const P = this.A.jugador.pos;
    if (x.tipo === this.d.toques) { const l = this._porTocar().sort((a, c) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(c.x - P.x, c.z - P.z)); return l[0] && { icono: x.icono, p: l[0] }; }
    if (x.tipo === 'esquirla') return { icono: '✧', p: this.centroSima };
    if (x.tipo === 'pelea') { const e = (this.oleada || []).find(q => !q.muerto); return e && { icono: '⚔', p: e.pos }; }
    if (x.tipo === 'jefe') return { icono: '⚔', p: this.centroSala };
    return this._metaSuya(x);
  }
  _metaSuya() { return null; }
  _objetivo() {
    const x = this.x, a = x && pasoActual(this.A.partida), n = this.maz.cofres.filter(q => q.abierto).length;
    if (a) return [`${a.cap.num} · ${a.cap.nombre}`, a.paso.texto(this.A.partida), this.G.duelo ? this.d.enDuelo : ''];
    return [this.d.nombre, n < this.maz.cofres.length ? this.d.calma : this.d.quieta, `Cofres ${n}/${this.maz.cofres.length}`];
  }
  _iconos(pon, loc, piso, ha) { if (this._es('esquirla') && ha(this.sima.id)) pon('✧', loc(this.centroSima)); }
  _desmontarCosas() {
    for (const o of [...this.cosas, ...this.velos.map(v => v.g), this.agarre, this.esquirla && this.esquirla.g]) if (o) { this.grupo.remove(o); soltar(o); }
    if (this.gente) this.gente.destruir(); this.gente = null; this.personas = []; this.cosas = []; this.velos = []; this.agarre = this.esquirla = null; super._desmontarCosas();
  }
  destruir() { if (this.tapon) this._destapar(true); super.destruir(); }
}
