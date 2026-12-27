// La Cripta de los Doce en el juego: sus lámparas votivas, velos, pebeteros y jefe. Lo común a cualquier mazmorra (bajar, cofres,
// brújula, plano) está en mazmorra-escena.js; sus reglas y textos, en cripta.js; sus enemigos, en cripta-enemigos.js; su jefe, en jefes-velador.js.
import * as THREE from 'three';
import { Mazmorra, E_ } from './mazmorra-escena.js';
import { ID_ENTRADA, NOMBRE, LAMPARAS, FUEGO, criptaAbierta, puertaAlta, encenderLampara, abrirCofreCripta, salasLampara, poblacion, puertasCatedral, naveCatedral, objetivoCripta, pistaCripta } from './cripta.js';
import { JEFES } from './jefes.js';
import { ESCENAS, duracion } from './escenas.js';
import { despertar, pasar } from './jefes-ia.js';
import { cargarModelo } from './modelos.js';
import { descansar, recalcularJugador, sellosActivos } from './estado.js';
import { PIDE } from './nivel.js';
import { debeCripta } from './arsenal.js';

const VOTIVO = { llama: [0.6, 0.27, 0.06], brasa: '#ffb83a', chispa: ['#ffd36a', '#fff0b8'] }, TOCA = 2.4;
const URZOG = { nombre: 'Urzog, Saqueador de Tumbas', vida: 270, escala: 1.18, dano: 23, color: '#ffb04a' };
const DATOS = {
  id: ID_ENTRADA, nombre: NOMBRE, lema: 'Aquí reposan los primeros Guardianes', plano: new URL('../mundo/cripta.plano.json', import.meta.url).href, lado: 131, color: '#9fd0ff',
  bajando: 'Bajando a la cripta', falla: 'La escalera está derrumbada: vuelve a intentarlo', salir: 'Salir al Bastión', reja: 'Abrir la cámara del tesoro', falta: 'Cámara del tesoro: falta la llave',
  sinLlave: 'Hace falta su llave. Los Doce la dejaron en una capilla', leyenda: '🕯️ lámpara · ◈ cofre · ⛩️ catedral'
};

export class Cripta extends Mazmorra {
  constructor(A) { super(A, DATOS); this.velo = null; this.lamparas = []; this.pebeteros = []; }
  get c() { return this.A.partida.cripta; }
  arde() { return this.fuego > 0; }
  // Lo que multiplica el daño del héroe: el fuego votivo hiere más a los muertos
  mult(e) { return this.fuego > 0 && !e.def.sello && !e.orco ? FUEGO.muertos : 1; }
  pide() { return PIDE.reino.cripta; }

  // --- Desde la superficie ---------------------------------------------------
  sincronizar() {
    if (!this.el) return; const abierta = criptaAbierta(this.A.partida);
    if (abierta && this.velo) { this.velo.disolviendo = 2.4; this.velo = null; }
    if (!abierta && !this.velo) { const p = this.frente(0.1); this.velo = this.A.vfx.barreraPlano(p, 2.7, 3.2, p.rumbo, '#7fb8ff'); }
    this.fuego = 0; this._aviso = 0;
  }
  fuera(dt) { // al caer Gromak se deshace el velo
    if (!this.el) return;
    if (this.velo && criptaAbierta(this.A.partida)) { this.A.vfx.disolverBarrera(this.velo, 1); this.velo = null; if (sellosActivos(this.A.partida) < 3) this._aviso = 9; } // con los tres Sellos lo cuenta la escena del capítulo VI
    if (this._aviso > 0 && this.A.estado === 'juego' && (this._aviso -= dt) <= 0) { this.A.audio.sello(); this.A.hud.aviso('Con Gromak ha caído el velo de la cripta: su puerta, en el Bastión, está abierta', 5); }
  }
  interactuable(p) {
    if (this.dentro) return this._cerca(p);
    if (!this.enPuerta(p)) return null;
    return criptaAbierta(this.A.partida) ? { tipo: 'cripta', que: 'bajar', texto: E_ + 'Bajar a la ' + NOMBRE } : { tipo: 'cripta', que: 'velada', texto: E_ + 'Mirar la puerta sellada' };
  }
  // Para la brújula y el mapa del reino
  marca() { return !this.el || !criptaAbierta(this.A.partida) ? null : { id: 'cripta', icono: '⚰️', x: this.el.x, z: this.el.z, nombre: NOMBRE, hecho: this.c.jefe, nueva: !this.c.visitada }; }

  async _previos() { const orvan = await cargarModelo('velador').catch(() => null); if (orvan) this.A.enemigos.modelos.velador = orvan; }
  _trasBajar(nueva) { if (nueva) this._luego(4.6, 'Tres lámparas votivas se han apagado. Enciéndelas: su fuego asusta a los muertos', 5); }

  // --- Lo que se construye una sola vez ---------------------------------------
  _montarCosas(maz) {
    const plano = maz.plano;
    this.salas = salasLampara(plano);
    this.lamparas = this.salas.map((e, i) => ({ ...this._fuego(this._hueco(e), 0.72, VOTIVO), i, sala: e.id, ...LAMPARAS[i] }));
    this.nave = naveCatedral(plano);
    this.pebeteros = this.nave.pebeteros.map(q => ({ ...this._fuego(maz.punto(q), 0.8, VOTIVO), sala: plano.puntos.jefe.e, t: 0 }));
    const { alta, bajas } = puertasCatedral(plano); this.velos = [alta, ...bajas].map((q, k) => this._velo(q, { alta: !k }));
    this.altar = maz.punto(this.nave.jefe); this.centroNave = maz.punto(this.nave.centro);
    this.G.arde = () => this.fuego > 0;
    this.G.nave = { hayFuego: () => this.fuego > 0 || this.pebeteros.some(q => q.t <= 0), soplar: d => this._soplar(d) };
  }
  _alSala(e) { if (e.rol === 'catedral' && !this.c.jefe) this.A.hud.region('La nave de los Doce', 'Alguien sigue de guardia'); }
  _alEntrar() { const A = this.A; A._estrenarArmas(debeCripta(A.partida, this.maz.cofres.some(q => q.rico && q.abierto)), 5000); } // a quien ya pasó por aquí cuando no había armas
  // Al caer: se despierta junto a la última lámpara
  revivir() {
    const l = this.c.ultima != null && this.lamparas[this.c.ultima]; this.fuego = 0; this.poblar(); this._velos(true); this.A.hud.jefe(null); this.A.audio.setAmbiente({ tension: 0 });
    if (l) this._poner(this._junto(l), Math.PI); else this._alInicio();
    return l ? 'Despiertas junto a la ' + l.nombre : 'Despiertas a la entrada de la cripta';
  }

  poblar() {
    const G = this.G, c = this.c, hechas = new Set(c.lamparas.map(i => this.salas[i].id)); G.quitarTodos(); G.duelo = null; this.jefe = null; this._escena = false; this.A.fijado = null;
    for (const p of this.pebeteros) p.t = 0;
    for (const q of poblacion(this.maz.plano, c)) {
      if (hechas.has(q.e)) continue; // donde arde una lámpara no vuelven
      const e = G.poner(q.tipo, q, { modelo: q.modelo || undefined, vida: q.nombre ? URZOG.vida : undefined }); e.orco = /^orco/.test(q.modelo || '') || q.tipo === 'acolito';
      if (q.nombre) { e.capitan = q.nombre; e.nombre = URZOG.nombre; e.color = URZOG.color; e.def = Object.assign({}, e.def, { dano: URZOG.dano }); e.modelo.scale.multiplyScalar(URZOG.escala); e.modelo.userData.altura *= URZOG.escala; }
    }
    if (!c.jefe) { const e = this.jefe = G.poner('velador', this.nave.jefe); e.yaw = this.nave.eje === 'x' ? (this.nave.lejos > 0 ? Math.PI / 2 : -Math.PI / 2) : (this.nave.lejos > 0 ? 0 : Math.PI); }
  }

  // --- Velos de las puertas de la catedral ---------------------------------------
  _cerrada(v) { return this.jefe && !this.jefe.muerto && this.G.duelo ? true : v.alta ? !puertaAlta(this.c) : !this.c.jefe; }
  _diceVelo(v) { return this.G.duelo ? 'La puerta no se abrirá hasta que uno de los dos caiga' : v.alta ? `Un velo cierra la catedral: enciende las tres lámparas (${this.c.lamparas.length}/3)` : 'Este velo solo cede desde el otro lado'; }
  _solidos() { return this.lamparas.concat(this.pebeteros).map(f => ({ x: f.x, z: f.z, y: f.g.position.y, r: 0.45 + 0.8 * f.k })); }

  // --- Cada fotograma, dentro -----------------------------------------------------
  actualizar(dt, dtJ) {
    super.actualizar(dt);
    const A = this.A, p = A.jugador.pos, ve = i => this._ve(i);
    for (const l of this.lamparas) { l.g.visible = ve(l.sala); if (l.g.visible) A.mundo._animarFuego(l, this.c.lamparas.includes(l.i), l.i, dt); }
    this.pebeteros.forEach((q, i) => { if (q.t > 0) q.t -= dtJ; q.g.visible = ve(q.sala); if (q.g.visible) A.mundo._animarFuego(q, q.t <= 0, i + 3, dt); });
    // el arma prende al pasar junto a un pebetero, que se queda sin fuego un rato
    if (this.jefe && !this.jefe.muerto && this.jefe.estado !== 'dormido' && this.jefe.estado !== 'nace' && this.fuego < FUEGO.dura - 2.5) {
      const q = this.pebeteros.find(f => f.t <= 0 && Math.abs(f.g.position.y - p.y) < 2 && Math.hypot(f.x - p.x, f.z - p.z) < TOCA); if (q) { q.t = FUEGO.apagado; this.prender(FUEGO.dura); }
    }
    if (this.fuego > 0) {
      const antes = this.fuego; this.fuego = Math.max(0, this.fuego - dtJ); const f = A.jugador.adelante(this._v);
      if (Math.random() < dt * 45) A.vfx.emitir(p.x + f.x * 0.55 - f.z * 0.35, p.y + 0.8 + Math.random() * 0.9, p.z + f.z * 0.55 + f.x * 0.35, { color: Math.random() < 0.6 ? '#ffc04a' : '#ff8a2a', vel: 0.35, subida: 1.7, vida: 0.5, tam: 0.26, dispersion: 0.18 });
      if (antes > 0 && this.fuego <= 0) { A.audio.cristal(0); A.hud.aviso('Se apaga el fuego de tu arma', 1.6); }
    }
    this._jefe();
    this._avanceSalas();
  }
  prender(s) { const A = this.A, p = A.jugador.pos; this.fuego = Math.max(this.fuego, s); A.audio.fuego(); A.vfx.emitir(p.x, p.y + 1.2, p.z, { n: 50, color: '#ffc04a', vel: 2.4, subida: 2.4, vida: 0.8, tam: 0.3 }); if (!(this._tPrende > this.t)) A.hud.aviso('¡Tu arma arde!', 1.4); this._tPrende = this.t + 3; }
  // El frío de Orvan
  _soplar(alcanza) { for (const q of this.pebeteros) q.t = Math.max(q.t, FUEGO.apagado * 0.45); if (alcanza && this.fuego > 0) { this.fuego = 0; this.A.hud.aviso('El frío apaga tu arma', 1.8); } }
  _enNave(p) { return this.maz.salaJugador === this.maz.plano.puntos.jefe.e && Math.abs(p.y - this.altar.y) < 2; }
  _jefe() {
    const A = this.A, e = this.jefe, p = A.jugador.pos; if (!e || e.muerto || e.estado !== 'dormido' || A.estado !== 'juego' || !this._enNave(p) || Math.hypot(p.x - e.pos.x, p.z - e.pos.z) > JEFES.cripta.entra) return;
    if (this._escena || this.c.visto) { despertar(this.G, e); return; }
    this._dira = null; this._escena = this.c.visto = true; const planos = ESCENAS.velador; e.estado = 'nace'; e.tEstado = 0.4 - duracion(planos[0].texto); this.G.duelo = e;
    A._escenaJefe(e, JEFES.cripta, planos, () => { if (!e.muerto && e.estado === 'nace') { pasar(e, 'dormido'); despertar(this.G, e); } });
  }
  // Una sala con lámpara, despejada
  _avanceSalas() {
    if (!(this.t > (this._tSalas || 0))) return; this._tSalas = this.t + 0.5;
    for (const l of this.lamparas) { const n = this.G.lista.filter(e => e.sala === l.sala && !e.muerto).length; if (l.quedan > 0 && !n && !this.c.lamparas.includes(l.i) && this.maz.salaJugador === l.sala) { this.A.audio.cristal(2); this.A.hud.aviso(`La sala está en silencio. Enciende la ${l.nombre}`, 3); } l.quedan = n; }
  }
  alMorir(e) { if (e.capitan === 'urzog') { this.c.urzog = true; this.A._estrenarArmas(debeCripta(this.A.partida, false), 4600); this.A.hud.region('Urzog ha caído', 'Suelta el arma que le quitó a uno de los Doce'); this.A.audio.sello(); this.A.hitStop = 0.16; this.A.guardar(); } }
  vencido() {
    const A = this.A; this.c.jefe = true; A.j.iframes = 4; this.fuego = 0; for (const q of this.pebeteros) q.t = 0; this.G.duelo = null; A.guardar();
    this._luego(5.5, 'Las puertas se abren. En el altar, un paso lleva a la superficie: el Ermitaño querrá saberlo', 5);
  }

  // --- Lo que se puede tocar ---------------------------------------------------------
  _cerca(p) {
    const l = this.lamparas.find(q => Math.abs(q.g.position.y - p.y) < 2 && Math.hypot(q.x - p.x, q.z - p.z) < 3);
    if (l) { const on = this.c.lamparas.includes(l.i), n = this.G.lista.filter(e => e.sala === l.sala && !e.muerto).length; return { tipo: 'cripta', que: 'lampara', l, n, on, texto: on ? E_ + 'Descansar junto a la ' + l.nombre : n ? `${l.nombre}: ${n === 1 ? 'queda uno' : 'quedan ' + n} en pie en la sala` : E_ + 'Encender la ' + l.nombre }; }
    if (this.c.jefe && this._enNave(p) && Math.hypot(this.altar.x - p.x, this.altar.z - p.z) < 3) return { tipo: 'cripta', que: 'salida', texto: E_ + 'Subir a la superficie' };
    return super._cerca(p);
  }
  usar(o) {
    const A = this.A, c = this.c, p = A.jugador.pos;
    if (o.que === 'bajar') this.bajar();
    else if (o.que === 'velada') { A.audio.cristal(0); A.hud.aviso('Un velo frío cierra la puerta. Quien apagó los braseros del Bastión sabrá por qué', 4); }
    else if (o.que === 'salida') this.subir();
    else if (o.que === 'lampara') {
      if (!o.on && o.n) { A.audio.error(); return; }
      const r = o.on ? null : encenderLampara(c, o.l.i); c.ultima = o.l.i; descansar(A.j); this.prender(FUEGO.lampara); if (o.on) this.poblar();
      A.vfx.onda(o.l.x, o.l.z, { radio: 7, dur: 0.8, color: '#ffd36a' });
      if (r) { A.audio.sello(); A._ganarEcos(30); A.hud.region(o.l.nombre, o.l.epitafio); this._luego(4.4, r.quedan ? `Descansas junto a su fuego. ${r.quedan === 1 ? 'Queda una lámpara' : 'Quedan ' + r.quedan + ' lámparas'}` : 'Arden las tres: se abre la puerta alta de la catedral', 4); } else A.hud.aviso('Descansas junto a la ' + o.l.nombre + '. Vuelven los que rondan las otras salas', 3);
      A.guardar();
    } else if (o.que === 'cofre') {
      if (!this._abrirArca(o.cofre)) return; const r = abrirCofreCripta(c, o.cofre); if (!r) return;
      const n = A._ganarEcos(r.ecos);
      if (r.reliquia && !A.partida.reliquias.includes(r.reliquia)) { A.partida.reliquias.push(r.reliquia); recalcularJugador(A.j, A.partida, A.personaje); A.obtenerReliquia(r.reliquia); } else A.hud.aviso(r.llave ? 'La llave de la cámara del tesoro' : `+${n} ecos`, r.llave ? 3.5 : 1.8);
      A.guardar(); A._estrenarArmas(debeCripta(A.partida, r.reliquia), 5200);
    } else if (o.que === 'reja') this._abrirReja(o);
  }

  // --- Guía, brújula y plano ------------------------------------------------------------
  _meta() { // a dónde ir ahora
    const c = this.c, l = this.lamparas.find(q => !c.lamparas.includes(q.i));
    if (c.jefe) return { icono: '⛩️', p: this.altar }; if (l) return { icono: '🕯️', p: this._v2 || (this._v2 = new THREE.Vector3()), en: l };
    return { icono: '⚔️', p: this.altar };
  }
  _objetivo() { const o = objetivoCripta(this.c, true); return [o.capitulo, this.G.duelo && !this.c.jefe ? JEFES.cripta.texto : o.texto, [this.fuego > 0 ? `🔥 Tu arma arde: ${Math.ceil(this.fuego)} s` : '', pistaCripta(this.c)].filter(Boolean).join('\n')]; }
  _marcas(add) { if (this.G.duelo) for (const [i, q] of this.pebeteros.entries()) if (q.t <= 0) add('p-' + i, '🔥', q.x, q.z); }
  _iconos(pon, loc, piso, ha) {
    for (const l of this.lamparas) if (this.salas[l.i].piso === piso && ha(l.sala)) pon('🕯️', loc(l), !this.c.lamparas.includes(l.i));
    const J = this.maz.plano.puntos.jefe; if (piso === this.maz.plano.espacios[J.e].piso && ha(J.e)) pon('⛩️', J);
  }
  _desmontarCosas() { for (const f of this.lamparas.concat(this.pebeteros)) this.grupo.remove(f.g); this.lamparas = []; this.pebeteros = []; super._desmontarCosas(); }
}
