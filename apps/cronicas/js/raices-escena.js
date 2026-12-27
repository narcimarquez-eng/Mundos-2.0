// Las Raíces Hondas, bajo Cantalba: tres campanas mudas que se hacen sonar de un tiro, la esquirla sobre la sima y Silvan, que toca la
// flauta. Lo común a cualquier mazmorra está en mazmorra-escena.js; las reglas y la gente, en natal.js; los pasos, en origenes.js; cómo
// pelea Silvan, en bestias-ia.js (truco «flauta»). Con la historia ya contada (o con otro héroe) queda lo que ronda las salas y sus cofres.
import * as THREE from 'three';
import { Mazmorra, E_ } from './mazmorra-escena.js';
import { NATALES, NOMBRE_RAICES, CAMPANA, CAMPANAS, OLEADA, pasoNatal, pasado, bocaAbierta, salasCampana, sima, sala, centroDe, poblacion, abrirCofreNatal } from './natal.js';
import { ORIGENES, tocarMarca, avanzarPrologo } from './origenes.js';
import { pasoActual } from './historia.js';
import { ESCENAS } from './escenas.js';
import { BESTIAS } from './bestiario.js';
import { marear } from './bestias-ia.js';
import { malla } from './prologo.js';
import { cargarModelo } from './modelos.js';
import { recalcularJugador } from './estado.js';
import { Habitantes } from '../../../js/habitantes.js';

const SILVAN = { alto: 1.9, plano: 0.62, lejos: 0.46 }, SAVIA = '#8ee05a';
const datos = mapa => ({
  id: NATALES[mapa].mazmorra.id, nombre: NOMBRE_RAICES, lema: NATALES[mapa].mazmorra.lema, plano: new URL('../mundo/raices-hondas.plano.json', import.meta.url).href, color: SAVIA, polvo: '#b8d88a',
  bajando: 'Bajando entre las raíces', falla: 'La tierra ha cedido: vuelve a intentarlo', salir: 'Subir al Árbol Madre', reja: 'Abrir la despensa', falta: 'Una despensa vieja: falta la llave',
  sinLlave: 'Hace falta su llave. Los de Cantalba la guardaban en la capilla', leyenda: '🔔 campana · ◈ cofre'
});

export class Raices extends Mazmorra {
  constructor(A, mapa = A.ctx.lugar) { super(A, datos(mapa)); this.mapa = mapa; this.campanas = []; this.raigones = []; this.personas = []; this.gente = null; this.tapon = null; }
  get c() { return this.A.partida.natal[this.mapa]; }
  get x() { return pasoNatal(this.A.partida, this.mapa); }
  _es(tipo) { const x = this.x; return !!x && x.tipo === tipo; }

  // --- Desde el bosque ---------------------------------------------------------
  // Hasta que la historia llega aquí, las raíces cierran la boca
  sincronizar() {
    if (!this.el) return; const abierta = bocaAbierta(this.A.partida, this.mapa);
    if (!abierta && !this.tapon) { const q = this.frente(0.15); this.tapon = enredo(3, 3.4, 13, 5); this.tapon.position.set(q.x, q.y - 0.1, q.z); this.tapon.rotation.y = q.rumbo; this.tapon.name = 'aventura-raices'; this.A.scene.add(this.tapon); }
    else if (abierta && this.tapon) this._destapar(true);
  }
  _destapar(ya) { const t = this.tapon; this.tapon = null; if (ya) { this.A.scene.remove(t); soltar(t); } else this._baja = { g: t, t: 0, de: this.A.scene }; }
  fuera(dt) {
    if (this.tapon && bocaAbierta(this.A.partida, this.mapa)) { this._destapar(); this.A.audio.sello(); this.A.camAv.sacudir(0.25); this.A.hud.aviso('Las raíces de la entrada se apartan. Alguien quiere que bajes', 4); }
    if (this.tapon && this.enPuerta(this.A.jugador.pos)) { const q = this.frente(1.1), p = this.A.jugador.pos, d = (p.x - q.x) * Math.sin(q.rumbo) + (p.z - q.z) * Math.cos(q.rumbo); if (d < 0) { p.x -= d * Math.sin(q.rumbo); p.z -= d * Math.cos(q.rumbo); } }
    this._hundir(dt);
  }
  _hundir(dt) { const b = this._baja; if (!b) return; b.t += dt; const k = Math.min(1, b.t / 1.6); b.g.scale.y = Math.max(0.01, 1 - k * k); b.g.position.y -= dt * 0.5; if (k >= 1) { b.de.remove(b.g); soltar(b.g); this._baja = null; } }
  interactuable(p) {
    if (this.dentro) return this._cerca(p);
    if (!this.enPuerta(p)) return null;
    return bocaAbierta(this.A.partida, this.mapa) ? { tipo: 'cripta', que: 'bajar', texto: `${E_}Bajar a ${NOMBRE_RAICES}` } : { tipo: 'cripta', que: 'tapada', texto: E_ + 'Escuchar entre las raíces' };
  }
  marca() { return this.el ? { id: 'raices', icono: '🌳', x: this.el.x, z: this.el.z, nombre: NOMBRE_RAICES, hecho: false } : null; }
  async _previos() { const g = this.A._modelosGente; if (!g.mozo) g.mozo = await cargarModelo('mozo').catch(() => null); }
  _trasBajar(nueva) {
    if (this._es('bajar')) { avanzarPrologo(this.A.partida); this.A.guardar(); this._luego(4.4, 'Una flauta, lejos. Y tres campanas viejas, mudas, colgadas de las raíces', 5); } else if (nueva && !this.x) this._luego(4.4, 'Aquí abajo aún queda algo escondido', 4);
  }

  // --- Lo que se construye una sola vez ------------------------------------------
  _montarCosas(maz) {
    const P = maz.plano, S = this.sima = sima(P), J = this.sala = sala(P), cj = centroDe(J); this.centroSima = maz.punto(centroDe(S)); this.centroSala = maz.punto(cj);
    this.salas = salasCampana(P);
    const cuelga = (e, q, n) => { const p = maz.punto(q), b = campana(Math.max(0.6, e.alto - CAMPANA.alto - 0.3)); b.g.position.set(p.x, p.y + CAMPANA.alto, p.z); b.g.rotation.y = n * 1.3; this.grupo.add(b.g); const o = new THREE.Vector3(p.x, p.y + CAMPANA.alto - 0.35, p.z); o.facil = 0.4; return { ...b, n, sala: e.id, p: o, t: 0, giro: 0, fase: n }; };
    this.campanas = this.salas.map((e, i) => cuelga(e, centroDe(e), i)).concat([-1, 1].map((s, i) => cuelga(J, { ...cj, z: cj.z + s * 7 }, i + 3)));
    // la esquirla, en mitad de la sima, y las raíces que la aprietan
    const m = this.esquirla = malla('esquirla'); m.g.position.copy(this.centroSima); m.gira.position.y = m.alto; this.grupo.add(m.g);
    this.puno = puno(); this.puno.position.copy(this.centroSima); this.grupo.add(this.puno);
    this.velos = maz.rej.puertas.filter(q => q.lados && q.lados.includes(J.id)).map(q => { const v = this._velo(q); v.g = enredo(3, 3.1, 11, 9); v.g.position.set(v.x, v.y, v.z); v.g.rotation.y = v.yaw; this.grupo.add(v.g); return v; });
    this.gente = new Habitantes({ scene: this.grupo, escena: null, alturaEn: (x, z) => maz.alturaSueloBajo(x, this.centroSala.y + 0.9, z, 0.3, 1).altura });
    const datosIvo = this.A._modelosGente.mozo, d = { x: this.centroSala.x - 11, z: this.centroSala.z };
    if (datosIvo) this.gente.poner({ id: 'ivo', nombre: 'Ivo, hermano de Aelis', modelo: 'mozo', datos: datosIvo, alto: 0.92, papel: 'quieto', x: d.x, z: d.z, mira: [this.centroSala.x, d.z] });
    this.personas = this.gente.lista;
    this.raigones = P.espacios.filter(e => e.tipo === 'sala').map(e => { const m = raigones(e); m.position.copy(maz.punto({ x: 0, z: 0, piso: e.piso })); m.userData.sala = e.id; this.grupo.add(m); return m; });
  }
  _alSala(e) {
    if (e.id === this.sima.id) this.A.hud.region('La Sima', 'Las raíces no tocan fondo');
    else if (e.id === this.sala.id && !this._es('jefe')) this.A.hud.region('La Sala de la Savia', 'Aquí se estaba quieto hasta el aire');
  }
  _alEntrar() { for (const b of this.campanas) b.t = 0; this._tFlauta = 2; }
  revivir() { this.poblar(); this._velos(true); this.A.hud.jefe(null); this.A.audio.setAmbiente({ tension: 0 }); this._alInicio(); return this._es('jefe') ? 'La flauta te ha llevado hasta la entrada. Allí abajo sigue tocando' : 'Despiertas entre las raíces, a la entrada'; }

  poblar() {
    const G = this.G, x = this.x; G.quitarTodos(); G.duelo = null; this.jefe = null; this.oleada = null; this._visto = false; this.A.fijado = null; for (const b of this.campanas) b.t = 0;
    const hechas = !x ? [] : pasado(this.A.partida, this.mapa, 'campanas') ? [0, 1, 2] : x.tipo === 'campanas' ? this.A.partida.prologo.hechas : [];
    for (const q of poblacion(this.maz.plano, hechas)) G.poner(q.tipo, q, {});
    if (x && !pasado(this.A.partida, this.mapa, 'jefe')) {
      const e = this.jefe = G.poner('silvan', { ...centroDe(this.sala) }); Object.assign(e, { velado: true, invulnerable: true, capitan: 'silvan', nombre: 'Silvan, Sátiro del Bosque Negro', yaw: Math.PI });
    }
  }

  // --- Las puertas del salón -------------------------------------------------------
  _cerrada() { return !!this.G.duelo || !pasado(this.A.partida, this.mapa, 'esquirla') || (this._es('pelea') && this.x.dentro); }
  _diceVelo() { return this.G.duelo ? 'Las raíces no se apartarán mientras uno de los dos siga en pie' : this._es('campanas') ? 'Raíces apretadas como dedos. Al otro lado suena la flauta' : 'Las raíces aún no ceden'; }
  _velos(ya) { super._velos(ya); for (const v of this.velos) { const k = v.b ? 1 : 0; v.k = ya || v.k == null ? k : v.k + Math.sign(k - v.k) * Math.min(Math.abs(k - v.k), 0.02); v.g.visible = v.k > 0.02; v.g.scale.y = Math.max(0.02, v.k); } }

  // --- Campanas ----------------------------------------------------------------------
  // Las que se pueden acertar ahora: las que suenan y están a la vista
  objetivosLanza() { const p = this.A.jugador.pos; return this.campanas.filter(b => b.t <= 0 && this._sirve(b) && this._ve(b.sala) && Math.abs(b.p.y - p.y) < 8 && this.G.libre(p, { x: b.p.x, y: b.p.y - 1.6, z: b.p.z })).map(b => b.p); }
  _sirve(b) { return b.n > 2 ? !!this.G.duelo : true; }
  impactoLanza(q) { const b = this.campanas.find(o => o.t <= 0 && Math.hypot(o.p.x - q.x, o.p.y - q.y, o.p.z - q.z) < CAMPANA.toca); if (!b) return false; this._tocar(b); return true; }
  _tocar(b) {
    const A = this.A, p = A.partida; b.giro = 1; b.t = this.G.duelo ? CAMPANA.duelo : CAMPANA.muda;
    A.audio.campanada(1 - (b.n % 3) * 0.12); A.vfx.onda(b.p.x, b.p.z, { radio: 11, dur: 0.9, color: '#ffe08a' }); A.vfx.emitir(b.p.x, b.p.y, b.p.z, { n: 30, color: '#ffe08a', vel: 4, vida: 0.9, tam: 0.22 }); A.camAv.sacudir(0.25);
    let callo = false; for (const e of this.G.lista) if (!e.muerto && e.esp === b.sala && !e.velado) { if (e === this.jefe) { if (e.estado === 'flauta') callo = marear(this.G, e); } else marear(this.G, e); }
    if (this.G.duelo) A.hud.aviso(callo ? '¡La campana lo ha callado! Ahora' : 'No estaba tocando: guarda la otra para cuando empiece', callo ? 2 : 2.6);
    const x = this.x; if (!x || x.tipo !== 'campanas' || b.n > 2 || p.prologo.hechas.includes(b.n)) return;
    const n = p.prologo.hechas.length, fin = tocarMarca(p, b.n); A.hud.region(CAMPANAS[b.n], fin ? 'Han vuelto a sonar las tres' : `${n + 1} de 3`); this._luego(3.6, x.dichos[n], 4.6); if (fin) A.audio.sello(); A.guardar();
  }

  // --- Cada fotograma, dentro -----------------------------------------------------------
  actualizar(dt, dtJ) {
    super.actualizar(dt); this._hundir(dt);
    const A = this.A, p = A.jugador.pos, x = this.x, ve = i => this._ve(i);
    const toca = this.jefe && this.jefe.estado === 'flauta'; for (const r of this.raigones) r.visible = ve(r.userData.sala);
    for (const b of this.campanas) {
      b.p.tira = toca ? 0.22 : 0.6; // mientras toca, el tiro se va a la campana
      if (b.t > 0 && (b.t -= dtJ) <= 0 && this.G.duelo && b.n > 2) A.audio.cristal(1);
      b.g.visible = ve(b.sala); b.giro = Math.max(0, b.giro - dt * 0.28); b.fase += dt * 5.2; b.eje.rotation.z = Math.sin(b.fase) * (0.02 + b.giro * 0.5); b.lengua.rotation.z = Math.sin(b.fase + 1.1) * (0.03 + b.giro * 0.7);
      const viva = b.t <= 0 && this._sirve(b) && (this.G.duelo || (x && x.tipo === 'campanas' && !A.partida.prologo.hechas.includes(b.n))); b.luz.visible = !!viva; if (viva) b.luz.material.opacity = 0.2 + 0.12 * Math.sin(this.t * 3 + b.n);
    }
    // la esquirla, en su puño de raíces hasta que suenan las tres
    const hay = x && !pasado(A.partida, this.mapa, 'esquirla'), suelta = hay && x.tipo === 'esquirla', m = this.esquirla; m.g.visible = !!hay && ve(this.sima.id);
    if (m.g.visible) { m.gira.rotation.y += dt * 1.2; m.gira.position.y = m.alto + Math.sin(this.t * 2) * 0.09; if (Math.random() < dt * 6) A.vfx.emitir(this.centroSima.x, this.centroSima.y + m.alto, this.centroSima.z, { color: m.color, vel: 0.4, subida: 0.7, vida: 1, tam: 0.12, dispersion: 0.5 }); }
    this._k = this._k == null ? (hay && !suelta ? 1 : 0) : this._k + ((hay && !suelta ? 1 : 0) - this._k) * Math.min(1, dt * 1.6); this.puno.visible = this._k > 0.02 && ve(this.sima.id); this.puno.scale.set(1 + (1 - this._k) * 0.7, Math.max(0.03, this._k), 1 + (1 - this._k) * 0.7);
    // Ivo, hasta que se lo llevan a casa
    this.gente.grupo.visible = !!x && !pasado(A.partida, this.mapa, 'rescate') && ve(this.sala.id); if (this.gente.grupo.visible) this.gente.actualizar(dt, { pos: p, camara: A.camara });
    if (!x) return;
    if (x.tipo === 'pelea' && x.dentro) this._pelea(dt);
    if (x.tipo === 'jefe') this._jefe();
    // la flauta se oye por toda la mazmorra, más cuanto más cerca
    if (this.jefe && !this.jefe.muerto && !this.G.duelo && A.estado === 'juego' && (this._tFlauta -= dt) <= 0) { this._tFlauta = 9 + Math.random() * 5; A.audio.flauta(Math.max(0.05, 0.3 - Math.hypot(p.x - this.centroSala.x, p.z - this.centroSala.z) / 240)); }
  }
  // Al soltar la esquirla, lo que dormía en la sima sube a por ella
  _pelea(dt) {
    const A = this.A; if (A.estado !== 'juego') return;
    if (!this.oleada) {
      const r = this.sima.rects[0], P = A.jugador.pos, l = [[r[0] + 1.8, r[1] + 1.8], [r[2] - 1.8, r[1] + 1.8], [r[2] - 1.8, r[3] - 1.8], [r[0] + 1.8, r[3] - 1.8]].map(([px, pz]) => ({ x: px, z: pz, piso: this.sima.piso })).sort((a, b) => this.maz.punto(b).distanceTo(P) - this.maz.punto(a).distanceTo(P));
      this.oleada = OLEADA.map((t, i) => { const e = this.G.poner(t, l[i], {}); e.dormita = false; e.estado = 'persigue'; e.tEstado = -i * 0.8; e.espera = 0.8 + i * 0.7; A.vfx.emitir(e.pos.x, e.pos.y + 0.4, e.pos.z, { n: 40, color: '#4a3a5a', vel: 4, subida: 3.5, vida: 0.9, tam: 0.4 }); return e; });
      this._acaba = 0; A.audio.grunido(); A.hud.aviso('¡Strigores! Suben de la sima a por la esquirla', 3.4); return;
    }
    if (this.oleada.every(e => e.muerto) && (this._acaba += dt) > 1.2) { avanzarPrologo(A.partida); A.audio.sello(); A.camAv.sacudir(0.4); this._luego(1.4, 'Al fondo se han soltado unas raíces. La flauta suena más cerca', 4.6); A.guardar(); }
  }
  _jefe() {
    const A = this.A, e = this.jefe, p = A.jugador.pos; if (!e || e.muerto || !e.velado || this._visto || A.estado !== 'juego' || this.maz.salaJugador !== this.sala.id || Math.hypot(p.x - e.pos.x, p.z - e.pos.z) > 11.5) return;
    this._visto = true; this._dira = null; this.G.duelo = e;
    const pelea = () => { e.velado = e.invulnerable = e.dormita = false; e.estado = 'persigue'; e.tEstado = 0; e.espera = 1.2; e.tSalto = 6; // que dé tiempo a leer
      A.audio.setAmbiente({ tension: 1 }); A.hud.region('Silvan', BESTIAS.silvan.jefe.region); this._luego(4.6, 'Cuando toque la flauta, haz sonar una campana', 4.4); };
    if (this.c.visto) { pelea(); return; }
    this.c.visto = true; A.audio.flauta(0.3); A._escenaJefe(e, SILVAN, ESCENAS.silvan, pelea);
  }
  // Silvan empieza a tocar, acaba o lo callan (bestias-ia.js)
  flauta(e, empieza) { const A = this.A; if (!empieza) return; A.audio.flauta(0.32); A.hud.aviso('¡Está tocando! Se cura y despierta las raíces: dispara a una campana 🔔', 3.4); }
  alMorir(e) {
    const A = this.A; if (e !== this.jefe) return;
    this.G.duelo = null; A.hitStop = 0.2; A.audio.sello(); A.audio.setAmbiente({ tension: 0 }); A.j.iframes = 4; if (this._es('jefe')) avanzarPrologo(A.partida); A.hud.region('La flauta calla', 'Alguien se despereza al fondo de la sala'); A.guardar();
  }

  // --- Lo que se puede tocar --------------------------------------------------------------
  _cerca(p) {
    const x = this.x, en = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r;
    if (x && x.tipo === 'esquirla' && en(this.centroSima, 2.4)) return { tipo: 'cripta', que: 'esquirla', texto: E_ + 'Coger la esquirla' };
    const h = x && x.tipo === 'rescate' && this.gente.lista[0]; if (h && en(h, 2.8)) return { tipo: 'cripta', que: 'ivo', texto: E_ + 'Despertar a Ivo' };
    return super._cerca(p);
  }
  usar(o) {
    const A = this.A, c = this.c, p = A.partida;
    if (o.que === 'bajar') this.bajar();
    else if (o.que === 'tapada') { A.audio.flauta(0.12); A.hud.aviso('Las raíces tapan la entrada. Detrás, muy abajo, alguien toca la flauta', 4); }
    else if (o.que === 'salida') this.subir();
    else if (o.que === 'esquirla') { const x = this.x, C = this.centroSima; avanzarPrologo(p); A.audio.cristal(3); A.audio.sello(); A.vfx.emitir(C.x, C.y + 1, C.z, { n: 60, color: '#ffe6a8', vel: 3, subida: 2.4, vida: 1.2, tam: 0.26 }); this.esquirla.g.visible = false; A.guardar(); if (x) A._escena(ORIGENES[p.heroe].esquirla, () => A.aprenderYa()); }
    else if (o.que === 'ivo') this._rescatar();
    else if (o.que === 'cofre') {
      if (!this._abrirArca(o.cofre)) return; const r = abrirCofreNatal(c, o.cofre); if (!r) return; const n = A._ganarEcos(r.ecos);
      if (r.reliquia && !p.reliquias.includes(r.reliquia)) { p.reliquias.push(r.reliquia); recalcularJugador(A.j, p, A.personaje); A.obtenerReliquia(r.reliquia); } else A.hud.aviso(r.llave ? 'La llave de la despensa vieja' : `+${n} ecos`, r.llave ? 3.5 : 1.8);
      A.guardar();
    } else if (o.que === 'reja') this._abrirReja(o);
  }
  // Ivo vuelve a casa: fundido, y arriba esperan los dos junto a Oriana
  _rescatar() {
    const A = this.A, x = this.x; A._escena(x.escena, () => {
      avanzarPrologo(A.partida); this.subir(() => { const q = A.trasRescate(); A.jugador.colocar(q.x, q.z, q.yaw); A.camAv.yaw = q.yaw; A.camAv._inicializada = false; });
    });
  }

  // --- Guía, brújula y plano ------------------------------------------------------------------
  _meta() {
    const x = this.x; if (!x) return null;
    if (x.tipo === 'campanas') { const l = this.campanas.filter(b => b.n < 3 && !this.A.partida.prologo.hechas.includes(b.n)), P = this.A.jugador.pos, b = l.sort((a, c) => Math.hypot(a.p.x - P.x, a.p.z - P.z) - Math.hypot(c.p.x - P.x, c.p.z - P.z))[0]; return b && { icono: '🔔', p: this.maz.punto(centroDe(this.salas[b.n])) }; }
    if (x.tipo === 'esquirla') return { icono: '✧', p: this.centroSima };
    if (x.tipo === 'pelea') { const e = (this.oleada || []).find(q => !q.muerto); return e && { icono: '⚔', p: e.pos }; }
    if (x.tipo === 'jefe') return { icono: '⚔', p: this.centroSala };
    if (x.tipo === 'rescate') { const h = this.gente.lista[0]; return h && { icono: '🪶', p: new THREE.Vector3(h.x + 1.2, h.y, h.z) }; }
    return null;
  }
  _objetivo() {
    const x = this.x, a = x && pasoActual(this.A.partida), n = this.maz.cofres.filter(q => q.abierto).length;
    if (a) return [`${a.cap.num} · ${a.cap.nombre}`, a.paso.texto(this.A.partida), this.G.duelo ? 'Si toca la flauta, dispara a una campana' : ''];
    return [NOMBRE_RAICES, n < this.maz.cofres.length ? 'Lo que dejaron aquí los primeros de Cantalba' : 'Aquí abajo ya solo se oye el agua', `Cofres ${n}/${this.maz.cofres.length}`];
  }
  _marcas(add) { if (this.G.duelo) for (const b of this.campanas) if (b.n > 2 && b.t <= 0) add('b-' + b.n, '🔔', b.p.x, b.p.z); }
  _iconos(pon, loc, piso, ha) {
    const H = this._es('campanas') ? this.A.partida.prologo.hechas : [0, 1, 2]; for (const b of this.campanas) if (ha(b.sala)) pon('🔔', loc(b.p), b.n < 3 && H.includes(b.n));
    if (this._es('esquirla') && ha(this.sima.id)) pon('✧', loc(this.centroSima));
  }
  _desmontarCosas() {
    for (const o of [...this.raigones, ...this.campanas.map(b => b.g), ...this.velos.map(v => v.g), this.puno, this.esquirla && this.esquirla.g]) if (o) { this.grupo.remove(o); soltar(o); }
    if (this.gente) this.gente.destruir(); this.gente = null; this.personas = []; this.campanas = []; this.raigones = []; this.velos = []; this.puno = this.esquirla = null; super._desmontarCosas();
  }
  destruir() { if (this.tapon) this._destapar(true); super.destruir(); }
}

// ---- Piezas ----
const soltar = g => g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
const azar = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; };
const corteza = () => new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 0.95 });
// Une tubos en una sola malla
function tubos(l, lados = 6) {
  const pos = [], nor = [], idx = [];
  for (const [pts, r] of l) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r, lados), b = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(i + b); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, corteza()); m.castShadow = m.receiveShadow = true; return m;
}
// Raíces cruzadas que cierran un hueco de ese ancho y alto; crecen desde el suelo
function enredo(ancho, alto, n, semilla) {
  const R = azar(semilla), l = []; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n - 0.5) * ancho, b = a + (R() - 0.5) * 1.6, z = () => (R() - 0.5) * 0.45; l.push([[new THREE.Vector3(a * 1.05, -0.3, z()), new THREE.Vector3(a + (R() - 0.5) * 0.7, alto * 0.33, z()), new THREE.Vector3((a + b) / 2 + (R() - 0.5) * 0.7, alto * 0.66, z()), new THREE.Vector3(b, alto, z())], 0.07 + R() * 0.12]); }
  for (let k = 0; k < 4; k++) { const y = alto * (0.2 + k * 0.2); l.push([[new THREE.Vector3(-ancho / 2, y, 0.1), new THREE.Vector3(-ancho / 6, y + (R() - 0.5) * 0.9, 0.25), new THREE.Vector3(ancho / 6, y + (R() - 0.5) * 0.9, 0.25), new THREE.Vector3(ancho / 2, y + (R() - 0.5) * 0.5, 0.1)], 0.06 + R() * 0.07]); }
  const g = new THREE.Group(); g.add(tubos(l)); return g;
}
// Las raíces que han entrado en una sala: bajan pegadas a los muros, lejos de las puertas, y algunas cuelgan del techo
function raigones(e) {
  const R = azar(e.id * 7 + 11), l = [], V = (x, y, z) => new THREE.Vector3(x, y, z), H = e.alto;
  for (const [x0, z0, x1, z1] of e.rects.slice(0, 1)) {
    for (const [cx, cz, sx, sz] of [[x0, z0, 1, 1], [x1, z0, -1, 1], [x1, z1, -1, -1], [x0, z1, 1, -1]]) for (let k = 0; k < 3; k++) { // en cada rincón, tres que se abren
      const u = R() < 0.5, a = 0.5 + R() * 2.2, b = a + 0.4 + R() * 1.6, p = (t, y, d) => (u ? V(cx + sx * t, y, cz + sz * d) : V(cx + sx * d, y, cz + sz * t));
      l.push([[p(a * 0.4, H * 0.92, 0.5), p(a * 0.7, H * 0.6, 0.22), p(a, H * 0.3, 0.2 + R() * 0.1), p(b, 0.12, 0.3 + R() * 0.3), p(b + 0.9 + R(), -0.12, 0.7 + R() * 0.8)], 0.08 + R() * 0.13]);
    }
    for (let k = 0; k < 7; k++) { const x = x0 + 1.5 + R() * (x1 - x0 - 3), z = z0 + 1.5 + R() * (z1 - z0 - 3), h = H * (0.62 + R() * 0.16); l.push([[V(x, H * 1.02, z), V(x + (R() - 0.5), H * 0.92, z + (R() - 0.5)), V(x + (R() - 0.5) * 1.4, (H + h) / 2, z + (R() - 0.5) * 1.4), V(x + (R() - 0.5) * 1.8, h, z + (R() - 0.5) * 1.8)], 0.03 + R() * 0.05]); }
  }
  const m = tubos(l, 5); m.castShadow = false; return m;
}
// El puño que aprieta la esquirla: dedos que salen del suelo y se cierran encima
function puno() {
  const R = azar(3), l = []; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + R() * 0.3, s = Math.sin(a), c = Math.cos(a), t = a + 0.7 + R() * 0.5; l.push([[new THREE.Vector3(s * 1.5, -0.25, c * 1.5), new THREE.Vector3(s * 1.05, 0.7, c * 1.05), new THREE.Vector3(Math.sin(t) * 0.62, 1.35 + R() * 0.3, Math.cos(t) * 0.62), new THREE.Vector3(Math.sin(t + 0.8) * 0.16, 1.95 + R() * 0.25, Math.cos(t + 0.8) * 0.16)], 0.09 + R() * 0.05]); }
  const g = new THREE.Group(); g.add(tubos(l)); return g;
}
// Una campana de bronce que cuelga de una raíz. largo: hasta el techo. El origen, donde se sujeta
function campana(largo) {
  const g = new THREE.Group(), eje = new THREE.Group(), lengua = new THREE.Group(), bronce = new THREE.MeshStandardMaterial({ color: '#a87a38', metalness: 0.75, roughness: 0.42, side: THREE.DoubleSide, emissive: '#3a2408', emissiveIntensity: 0.6 });
  const perfil = [[0.05, 0], [0.2, -0.03], [0.27, -0.14], [0.3, -0.36], [0.36, -0.58], [0.48, -0.74], [0.5, -0.78], [0.45, -0.77]].map(([x, y]) => new THREE.Vector2(x, y));
  const c = new THREE.Mesh(new THREE.LatheGeometry(perfil, 22), bronce); c.castShadow = true; eje.add(c); eje.add(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12).translate(0, 0.05, 0), bronce));
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8).translate(0, -0.7, 0), new THREE.MeshStandardMaterial({ color: '#4a4440', metalness: 0.6, roughness: 0.5 })), v = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 5).translate(0, -0.34, 0), h.material); lengua.add(h, v); lengua.position.y = -0.06; eje.add(lengua);
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12).translate(0, -0.4, 0), new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(luz);
  g.add(eje, tubos([[[new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0.12, largo * 0.35, 0.05), new THREE.Vector3(-0.1, largo * 0.7, -0.06), new THREE.Vector3(0.05, largo + 0.3, 0)], 0.05], [[new THREE.Vector3(0.04, 0.1, 0.03), new THREE.Vector3(-0.1, largo * 0.4, 0.1), new THREE.Vector3(0.14, largo * 0.75, 0), new THREE.Vector3(0.3, largo + 0.3, 0.1)], 0.035]]));
  return { g, eje, lengua, luz };
}
