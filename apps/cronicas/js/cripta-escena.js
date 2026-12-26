// La Cripta de los Doce en el juego: bajar y subir, lo que hay dentro (lámparas votivas, velos, pebeteros, cofres, llave) y el
// plano. Reglas y textos en cripta.js; sus enemigos en cripta-enemigos.js; su jefe en jefes-velador.js. La mazmorra, sus
// choques y su luz son del motor (Escena3D.entrarMazmorra): aquí solo se usa.
//
// Mientras se está dentro, `aventura.js` cambia a su versión corta del fotograma (_actualizarDentro) y usa otro gestor de
// enemigos y otro «Escenario» (`E.interior`), cuyo suelo es el de la mazmorra. Lo de la superficie queda quieto y oculto.
import * as THREE from 'three';
import { ID_ENTRADA, NOMBRE, LAMPARAS, FUEGO, criptaAbierta, puertaAlta, encenderLampara, abrirCofreCripta, salasLampara, poblacion, puertasCatedral, naveCatedral, alturaPiso, objetivoCripta, pistaCripta } from './cripta.js';
import { GestorCripta } from './cripta-enemigos.js';
import { JEFES } from './jefes.js';
import { ESCENAS, duracion } from './escenas.js';
import { despertar, pasar } from './jefes-ia.js';
import { cargarModelo } from './modelos.js';
import { descansar, recalcularJugador, sellosActivos } from './estado.js';
import { DIFICULTADES } from './dificultad.js';
import { PIDE, dureza } from './nivel.js';
import { debeCripta } from './arsenal.js';

const VOTIVO = { llama: [0.6, 0.27, 0.06], brasa: '#ffb83a', chispa: ['#ffd36a', '#fff0b8'] }, E_ = '<span class="av-tecla">E</span> ', TOCA = 2.4;
const URZOG = { nombre: 'Urzog, Saqueador de Tumbas', vida: 270, escala: 1.18, dano: 23, color: '#ffb04a' };
const M = 131, RUTA_PLANO = new URL('../mundo/cripta.plano.json', import.meta.url).href;

export class Cripta {
  constructor(A) {
    this.A = A; this.dentro = false; this.bajando = false; this.maz = null; this.G = null; this.fuego = 0; this.velo = null; this._v = new THREE.Vector3();
    this.el = A.esc.elementos.find(e => e.tipo === 'mazmorra' && e.props && e.props._bpId === ID_ENTRADA) || null;
    this.grupo = new THREE.Group(); this.grupo.name = 'cripta-dentro'; this.grupo.visible = false; A.scene.add(this.grupo);
    this.lamparas = []; this.pebeteros = []; this.velos = []; this.quietos = [];
  }
  get c() { return this.A.partida.cripta; }
  arde() { return this.fuego > 0; }
  // Lo que multiplica el daño del héroe: el fuego votivo hiere más a los muertos
  mult(e) { return this.fuego > 0 && !e.def.sello && !e.orco ? FUEGO.muertos : 1; }
  // Delante de la entrada, a esos metros
  frente(m) { const a = (this.el.rotY || 0) * Math.PI / 180, x = this.el.x + Math.sin(a) * m, z = this.el.z + Math.cos(a) * m; return { x, z, y: this.A.E.alturaEn(this.A.esc, x, z), rumbo: a }; }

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
    if (!this.el || this.A.fase) return null;
    const q = this.frente(1.8); if (Math.hypot(q.x - p.x, q.z - p.z) > 2.8 || Math.abs(q.y - p.y) > 3) return null;
    return criptaAbierta(this.A.partida) ? { tipo: 'cripta', que: 'bajar', texto: E_ + 'Bajar a la ' + NOMBRE } : { tipo: 'cripta', que: 'velada', texto: E_ + 'Mirar la puerta sellada' };
  }
  // Para la brújula y el mapa del reino
  marca() { return !this.el || !criptaAbierta(this.A.partida) ? null : { id: 'cripta', icono: '⚰️', x: this.el.x, z: this.el.z, nombre: NOMBRE, hecho: this.c.jefe, nueva: !this.c.visitada }; }

  async bajar() {
    const A = this.A; if (this.bajando || this.dentro || A.estado !== 'juego') return;
    this.bajando = true; A.apagadas.cancelar(); A.favores.cancelar(); A._desmontar(); A.fijado = null; A.hud.prompt(null); A.hud.velo(true); A.hud.aviso('Bajando a la cripta…', 60); A.estado = 'muerto'; A.audio.fuego();
    const espera = new Promise(r => setTimeout(r, 850));
    try {
      const [maz, orvan] = await Promise.all([this._abrir(), cargarModelo('velador').catch(() => null)]);
      await espera; if (!A.activo) return;
      if (orvan) A.enemigos.modelos.velador = orvan;
      this._montar(maz); this._entrar(); this._alInicio();
      await this._compilar(); if (!A.activo) return;
      const nueva = !this.c.visitada; this.c.visitada = true;
      A.hud.aviso('', 0.1); A.hud.region(NOMBRE, 'Aquí reposan los primeros Guardianes'); A.hud.velo(false); A.estado = 'juego'; A.guardar(); A._bloquearPuntero();
      if (nueva) this._luego(4.6, 'Tres lámparas votivas se han apagado. Enciéndelas: su fuego asusta a los muertos', 5);
    } catch (err) {
      console.error('[Cripta]', err); if (!A.activo) return;
      if (this.dentro) this._dejar();
      A.hud.velo(false); A.estado = 'juego'; A.hud.aviso('La escalera está derrumbada: vuelve a intentarlo', 3);
    } finally { this.bajando = false; }
  }
  // La mazmorra, con el plano ya hecho (herramientas/cripta/plano.mjs): la misma para todo el mundo
  async _abrir() {
    const A = this.A; if (this.maz && A.escena.interiores.lista.includes(this.maz)) return this.maz;
    const r = await fetch(RUTA_PLANO); if (!r.ok) throw new Error('No se pudo leer ' + RUTA_PLANO); this.el.props.plano = await r.json();
    return (await A.escena.entrarMazmorra(this.el.id, { alAvanzar: f => { if (this.bajando) A.hud.aviso(`Bajando a la cripta… ${Math.round(f * 100)} %`, 60); } })).mazmorra;
  }
  // Los materiales de lo que hay dentro, tras el telón: si no, cada enemigo nuevo daría un tirón al aparecer
  async _compilar() {
    const A = this.A, r = A.escena.renderer, ver = []; if (!r.compileAsync) return;
    for (const g of [this.G.grupo, this.grupo]) g.traverse(o => { if (!o.visible) { ver.push(o); o.visible = true; } });
    const lista = [this.G.grupo, this.grupo].map(g => r.compileAsync(g, A.camara, A.scene).catch(() => {})); for (const o of ver) o.visible = false;
    await Promise.all(lista);
  }
  _alInicio() { const i = this.maz.plano.puntos.inicio; this._poner(this.maz.punto(i), i.r * Math.PI / 180); }
  subir() {
    const A = this.A; if (!this.dentro) return;
    A.hud.velo(true); A.hud.prompt(null); A.estado = 'muerto'; A.fijado = null;
    setTimeout(() => {
      if (!A.activo) return; if (this.dentro) this._dejar();
      A.hud.velo(false); A.estado = 'juego'; A.guardar(); A._bloquearPuntero(); A.hud.aviso('Vuelves a la luz', 2);
    }, 850);
  }
  // Dónde se guarda la partida si se está dentro: delante de la puerta
  posGuardado() { return this.frente(4.5); }

  // --- Lo que se construye una sola vez ---------------------------------------
  _montar(maz) {
    if (this.maz === maz) return;
    if (this.maz) this._desmontarCosas();
    const A = this.A, plano = maz.plano; this.maz = maz;
    // La luz de los personajes: la del motor, algo más viva (las armaduras oscuras se perdían) y más cálida si arde el arma
    const luz = maz.luzEn; maz.luzEn = p => {
      const L = luz.call(maz, p), k = Math.min(1, this.fuego / 2), v = k ? 0.9 + Math.sin((this.t || 0) * 17) * 0.1 : 0, a = L.ambiente, c = L.color;
      a.setRGB(a.r * 1.5 + 0.1 + 0.16 * k * v, a.g * 1.5 + 0.105 + 0.075 * k * v, a.b * 1.5 + 0.13 + 0.02 * k); c.multiplyScalar(1.7); c.r += 0.12; c.g += 0.12; c.b += 0.15; return L;
    };
    const suelo = (x, z, y) => { const s = maz.alturaSueloBajo(x, y + 0.7, z, 0.3, 0.8); return s.espacio ? s.altura : y; };
    // El «Escenario» de dentro: el mismo, con el suelo de la mazmorra a la altura del héroe
    this.E = Object.assign(Object.create(window.Escenario), { interior: maz, alturaEn: (esc, x, z) => suelo(x, z, A.jugador.pos.y), aguaEn: () => -1e9, pendienteEn: () => 0 });
    this.G = new GestorCripta({ maz, sdk: A.sdk, scene: A.scene, E: this.E, esc: A.esc, vfx: A.vfx, audio: A.audio, modelos: A.enemigos.modelos, callbacks: A.enemigos.al });
    this.G.grupo.visible = false;
    this.salas = salasLampara(plano);
    this.lamparas = this.salas.map((e, i) => ({ ...this._fuego(this._hueco(e), 0.72), i, sala: e.id, ...LAMPARAS[i] }));
    this.nave = naveCatedral(plano);
    this.pebeteros = this.nave.pebeteros.map(q => ({ ...this._fuego(maz.punto(q), 0.8), sala: plano.puntos.jefe.e, t: 0 }));
    const { alta, bajas } = puertasCatedral(plano), rej = id => maz.rej.puertas.find(p => p.id === id);
    this.velos = [alta, ...bajas].map((q, k) => { const p = rej(q.id); return { p, alta: !k, x: p.x + maz.origen.x, y: p.y + maz.origen.y, z: p.z + maz.origen.z, yaw: p.eje === 'x' ? Math.PI / 2 : 0, b: null, lado: 0 }; });
    this.altar = maz.punto(this.nave.jefe); this.centroNave = maz.punto(this.nave.centro);
    this.G.arde = () => this.fuego > 0;
    this.G.nave = { hayFuego: () => this.fuego > 0 || this.pebeteros.some(q => q.t <= 0), soplar: d => this._soplar(d) };
    maz.alEvento(e => { if (e.tipo === 'sala' && this.dentro && !this.c.vistas.includes(e.espacio.id)) { this.c.vistas.push(e.espacio.id); if (e.espacio.rol === 'catedral' && !this.c.jefe) this.A.hud.region('La nave de los Doce', 'Alguien sigue de guardia'); } if (e.tipo === 'puerta' && this.dentro) A.audio.impactoMetal(false); });
  }
  // Pebetero de piedra del mundo, puesto en la mazmorra
  _fuego(p, k) { const f = this.A.mundo._crearFuego(p.x, p.z, VOTIVO); f.y = p.y; f.g.position.y = p.y; f.g.scale.setScalar(k); f.k = k; f.p.y = p.y + 2.2 * k; f.y = p.y - 2.2 * (1 - k); this.grupo.add(f.g); return f; }
  // El sitio despejado más cercano al centro de una sala
  _hueco(e) {
    const r = e.rects[0], cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2, y = alturaPiso(e), cofres = this.maz.plano.puntos.cofres;
    for (let d = 0; d < 9; d += 0.5) for (let k = 0; k < 12; k++) {
      const x = cx + Math.cos(k / 6 * Math.PI) * d, z = cz + Math.sin(k / 6 * Math.PI) * d, p = { x, y, z };
      if (this.maz.rej.resolver(p, null, { radio: 0.95 }).choco || Math.abs(p.y - y) > 0.05 || cofres.some(c => Math.hypot(c.x - x, c.z - z) < 2.4)) continue;
      const s = this.maz.rej.suelo(x, y, z); if (s && s.espacio === e && Math.abs(s.altura - y) < 0.05) return this.maz.punto({ x, z, piso: e.piso });
    }
    return this.maz.punto({ x: cx, z: cz, piso: e.piso });
  }

  // --- Entrar y salir ----------------------------------------------------------
  _entrar() {
    const A = this.A, maz = this.maz; this.dentro = true; this.fuego = 0; this._dira = null; A.hud.cine(false);
    for (const l of A.lanzas) A._quitarLanza(l); A.lanzas.length = 0; A.tecnicas.limpiar();
    this.antes = { enemigos: A.enemigos, E: A.E, near: A.camara.near, altura: A.vfx.alturaEn };
    this.quietos = A.scene.children.filter(o => o.visible && ((/^aventura-/.test(o.name) && o.name !== 'aventura-vfx' && o !== this.G.grupo) || o.name === 'habitantes' || (A.poni && o === A.poni.raiz)));
    for (const o of this.quietos) o.visible = false;
    A.enemigos = this.G; this.G.grupo.visible = this.grupo.visible = true; this.G.ponerMultVida(DIFICULTADES[A.dificultad].vida); this.G.vidaEn = () => dureza(A.partida, PIDE.reino.cripta).vida; this.G.ajustarZonas();
    A.E = A.jugador.E = A.camAv.E = this.E; A.vfx.alturaEn = (x, z) => this.E.alturaEn(null, x, z);
    A.camAv.cinematica = null; A.camara.near = 0.1; A.camara.updateProjectionMatrix(); A.escena.setJugador(A.jugador.pos);
    if (A.audio.lugares) A.audio.lugares.silenciar(); A.audio.setAmbiente({ viento: 0.12, cristal: 0, tension: 0 });
    // la partida, en la mazmorra
    const c = this.c; maz.descubiertas.clear(); for (const i of c.vistas) maz.descubiertas.add(i); maz.salaJugador = -1;
    maz.llaves.clear(); if (c.llave) for (const q of maz.cofres) if (q.llave) maz.llaves.add(q.llave);
    for (const q of maz.cofres) { q.abierto = c.cofres.includes(q.id); q.giro = q.abierto ? 0.98 : 0; if (!q.abierto) q.tapa.quaternion.identity(); }
    for (const p of maz.rej.puertas) if (p.tipo === 'reja') p.abierta = c.reja;
    A._estrenarArmas(debeCripta(A.partida, maz.cofres.some(q => q.rico && q.abierto)), 5000); // a quien ya pasó por aquí cuando no había armas
    this.poblar(); this._velos(true);
  }
  _poner(p, yaw) {
    const A = this.A, ju = A.jugador; for (const v of this.velos) v.lado = 0; ju.pos.copy(p); ju.vel.set(0, 0, 0); ju.yaw = yaw; ju.dash = 0; ju.ataque = null; ju.habilidad = null; ju.aturdido = 0; ju.caido = false; ju.modelo.position.copy(p); ju.modelo.rotation.y = yaw; ju.setVisible(!A.camAv.primeraPersona);
    A.camAv.yaw = yaw; A.camAv.pitch = 0.2; A.camAv._inicializada = false; A.camAv._cerca = 1; A.camAv.actualizar(0.016, ju, null); A.escena.actualizar(0.001, A.camara);
  }
  _dejar() {
    const A = this.A, a = this.antes; this.dentro = false; this.fuego = 0;
    this._quitarVelos(); this.G.quitarTodos(); this.jefe = null; A.hud.jefe(null);
    for (const l of A.lanzas) A._quitarLanza(l); A.lanzas.length = 0; A.tecnicas.limpiar();
    this.G.grupo.visible = this.grupo.visible = false; for (const o of this.quietos) o.visible = true; this.quietos = [];
    A.enemigos = a.enemigos; A.enemigos.ponerMultVida(DIFICULTADES[A.dificultad].vida); A.E = A.jugador.E = A.camAv.E = a.E; A.vfx.alturaEn = a.altura; A.fijado = null;
    A.camara.near = a.near; A.camara.updateProjectionMatrix(); A.audio.setAmbiente({ tension: 0 }); A._campeonVisto = null; A.regionActual = null; A.jugador.modelo.visible = !A.camAv.primeraPersona;
    const p = this.frente(4.5); A.jugador.colocar(p.x, p.z, p.rumbo); A.camAv.yaw = p.rumbo; A.camAv._inicializada = false; A.camAv.actualizar(0.016, A.jugador, null);
  }
  dejar() { if (this.dentro) this._dejar(); } // sin transición: al volver al título
  // Al caer: se despierta junto a la última lámpara
  revivir() {
    const l = this.c.ultima != null && this.lamparas[this.c.ultima]; this.fuego = 0; this.poblar(); this._velos(true); this.A.hud.jefe(null); this.A.audio.setAmbiente({ tension: 0 });
    if (l) this._poner(this._junto(l), Math.PI); else this._alInicio();
    return l ? 'Despiertas junto a la ' + l.nombre : 'Despiertas a la entrada de la cripta';
  }
  _junto(l) { for (let k = 0; k < 8; k++) { const p = this._v.set(l.x + Math.sin(k * 0.785) * 1.7, l.g.position.y, l.z + Math.cos(k * 0.785) * 1.7), y = p.y; if (!this.maz.resolverCapsula(p, null, { radio: 0.5 }).choco && Math.abs(p.y - y) < 0.1) return p.clone(); } return new THREE.Vector3(l.x, l.g.position.y, l.z + 1.7); }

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
  _velos(ya) {
    for (const v of this.velos) {
      const cerrada = this._cerrada(v); v.p.velada = cerrada; if (cerrada) { v.p.fija = true; v.p.abierta = false; } else if (!v.p.deEnemigo) v.p.fija = false; if (!cerrada && v.p.tipo === 'arco') v.p.abierta = true; // para el motor, cerrada: ni se pasa, ni se ve, ni hay ruta
      if (cerrada && !v.b) v.b = this.A.vfx.barreraPlano(v, 2.95, 3, v.yaw, '#9fd0ff');
      else if (!cerrada && v.b) { if (ya) v.b.disolviendo = 2.4; else this.A.vfx.disolverBarrera(v.b, 0.2); v.b = null; }
    }
  }
  _quitarVelos() { for (const v of this.velos) if (v.b) { v.b.disolviendo = 2.4; v.b = null; } }
  // Nadie cruza un velo: se queda en el lado en que estaba
  limitar(p, vel) {
    for (const v of this.velos) {
      const x = v.p.eje === 'x', a = x ? p.x - v.x : p.z - v.z, l = x ? p.z - v.z : p.x - v.x;
      if (Math.abs(l) > 2 || Math.abs(p.y - v.y) > 3 || Math.abs(a) > 3) { v.lado = 0; continue; }
      if (!v.lado || Math.abs(a) > 0.6) { if (!v.b || !v.lado) v.lado = Math.sign(a) || 1; }
      if (v.b && a * v.lado < 1.1) { if (a * v.lado < 0.6) { if (x) { p.x = v.x + v.lado * 0.6; vel.x = 0; } else { p.z = v.z + v.lado * 0.6; vel.z = 0; } } if (!(this._tVelo > 0)) { this._tVelo = 5; this.A.audio.cristal(0); this.A.hud.aviso(this.G.duelo ? 'La puerta no se abrirá hasta que uno de los dos caiga' : v.alta ? `Un velo cierra la catedral: enciende las tres lámparas (${this.c.lamparas.length}/3)` : 'Este velo solo cede desde el otro lado', 3); } }
    }
    for (const f of this.lamparas.concat(this.pebeteros)) { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz), r = 0.45 + 0.8 * f.k; if (d < r && Math.abs(p.y - f.g.position.y) < 1.6) { const q = d > 1e-3 ? d : 1; p.x = f.x + (d > 1e-3 ? dx / q : 1) * r; p.z = f.z + (d > 1e-3 ? dz / q : 0) * r; } }
  }

  _luego(t, texto, dur) { this._dira = { t, texto, dur }; } // un aviso cuando se haya leído el rótulo

  // --- Cada fotograma, dentro -----------------------------------------------------
  actualizar(dt, dtJ) {
    const A = this.A, p = A.jugador.pos, maz = this.maz, vistas = maz.vistas, ve = i => !vistas || vistas.has(i);
    this._tVelo = Math.max(0, (this._tVelo || 0) - dt); this.t = (this.t || 0) + dt; A.mundo.t = (A.mundo.t || 0) + dt; // las llamas usan el reloj del mundo
    if (this._dira && A.estado === 'juego' && (this._dira.t -= dt) <= 0) { A.hud.aviso(this._dira.texto, this._dira.dur); this._dira = null; }
    this._velos();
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
    if (Math.random() < dt * 9) { const a = Math.random() * 6.28, r = 2 + Math.random() * 8; A.vfx.emitir(p.x + Math.cos(a) * r, p.y + 0.5 + Math.random() * 2.5, p.z + Math.sin(a) * r, { color: '#a8a290', vel: 0.12, subida: 0.05, vida: 5, tam: 0.06 }); } // polvo
    const s = maz.rescate(p);
    if (s && A.estado === 'juego') { A.jugador.pos.copy(s); A.jugador.vel.set(0, 0, 0); A.camAv._inicializada = false; A.danarJugador(14, null, 'caida'); if (!A.j.muerto) A.hud.aviso('Alguien te sube del pozo… o algo', 2.4); }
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
    const q = this.maz.cerca(p); if (!q) return null;
    if (q.tipo === 'salida') return { tipo: 'cripta', que: 'salida', texto: E_ + 'Salir al Bastión' };
    if (q.tipo === 'cofre') return { tipo: 'cripta', que: 'cofre', cofre: q.cofre, texto: E_ + 'Abrir el cofre' };
    return { tipo: 'cripta', que: 'reja', puerta: q.puerta, texto: q.conLlave ? E_ + 'Abrir la cámara del tesoro' : 'Cámara del tesoro: falta la llave', conLlave: q.conLlave };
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
      if (!this.maz.abrirCofre(o.cofre)) return; const r = abrirCofreCripta(c, o.cofre); if (!r) return; A.audio.sello(); const y = p.y + 0.6; A.vfx.emitir(o.cofre.x + this.maz.origen.x, y, o.cofre.z + this.maz.origen.z, { n: 50, color: '#ffd36a', vel: 2.5, subida: 2.6, vida: 1.1, tam: 0.24 });
      const n = A._ganarEcos(r.ecos);
      if (r.reliquia && !A.partida.reliquias.includes(r.reliquia)) { A.partida.reliquias.push(r.reliquia); recalcularJugador(A.j, A.partida, A.personaje); A.obtenerReliquia(r.reliquia); } else A.hud.aviso(r.llave ? 'La llave de la cámara del tesoro' : `+${n} ecos`, r.llave ? 3.5 : 1.8);
      A.guardar(); A._estrenarArmas(debeCripta(A.partida, r.reliquia), 5200);
    } else if (o.que === 'reja') { if (o.conLlave && this.maz.abrirPuerta(o.puerta)) { c.reja = true; A.audio.impactoMetal(true); A.guardar(); } else { A.audio.error(); A.hud.aviso('Hace falta su llave. Los Doce la dejaron en una capilla', 2.8); } }
  }

  // --- Guía, brújula y plano ------------------------------------------------------------
  _meta() { // a dónde ir ahora
    const c = this.c, l = this.lamparas.find(q => !c.lamparas.includes(q.i));
    if (c.jefe) return { icono: '⛩️', p: this.altar }; if (l) return { icono: '🕯️', p: this._v2 || (this._v2 = new THREE.Vector3()), en: l };
    return { icono: '⚔️', p: this.altar };
  }
  _ruta(p) { // hacia dónde caminar: un punto unos metros más allá por el camino real
    if (this.t < (this._tRuta || 0)) return this._guia; this._tRuta = this.t + 0.8;
    const m = this._meta(), q = m.en ? this._junto(m.en) : m.p, l = this.maz.ruta(p, q, { abrePuertas: d => (d.tipo === 'reja' ? d.abierta : !d.velada) }); if (!l) return (this._guia = { icono: m.icono, x: q.x, z: q.z, d: Math.hypot(q.x - p.x, q.z - p.z) });
    let d = 0, g = null, a = p; for (const b of l) { d += Math.hypot(b.x - a.x, b.z - a.z); if (!g && d > 5) g = b; a = b; } g = g || q;
    return (this._guia = { icono: m.icono, x: g.x, z: g.z, d });
  }
  hud() {
    const A = this.A, p = A.jugador.pos, o = objetivoCripta(this.c, true), yaw = A.camAv.yaw; A.hud.actualizar(A.j, A.partida, sellosActivos(A.partida));
    A.hud.objetivo(o.capitulo, this.G.duelo && !this.c.jefe ? JEFES.cripta.texto : o.texto, [this.fuego > 0 ? `🔥 Tu arma arde: ${Math.ceil(this.fuego)} s` : '', pistaCripta(this.c)].filter(Boolean).join('\n'));
    const marcas = [], add = (id, icono, x, z, dist, tenue, guia) => { const dx = x - p.x, dz = z - p.z; marcas.push({ id, icono, guia, tenue, rumbo: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, dist: dist ?? Math.hypot(dx, dz) }); };
    if (!this.G.duelo) { const g = this._ruta(p); if (g) add('guia', g.icono, g.x, g.z, g.d, false, true); const s = this.maz.portal; if (s && Math.abs(s.y + this.maz.origen.y - p.y) < 6) add('salida', '🚪', s.x + this.maz.origen.x, s.z + this.maz.origen.z, null, true); }
    else for (const [i, q] of this.pebeteros.entries()) if (q.t <= 0) add('p-' + i, '🔥', q.x, q.z);
    for (const q of this.maz.cofres) if (!q.abierto && this.maz.descubiertas.has(q.e)) { const x = q.x + this.maz.origen.x, z = q.z + this.maz.origen.z; if (Math.abs(this.maz.origen.y + alturaPiso(q) - p.y) < 6 && Math.hypot(x - p.x, z - p.z) < 40) add('k-' + q.id, '◈', x, z); }
    A.hud.brujula((Math.atan2(Math.sin(yaw), -Math.cos(yaw)) * 180 / Math.PI + 360) % 360, marcas);
    const obj = A.estado === 'juego' ? this._cerca(p) : null; A.hud.prompt(obj ? obj.texto : null);
    if (A.tactil) { A.tactil.setUsable(!!obj); A.tactil.setSobrecargaLista(A.j.esencia >= A.j.esenciaMax && A.j.sobrecarga <= 0); }
  }
  plano(volver, piso) {
    const A = this.A, maz = this.maz, aqui = maz.plano.espacios[maz.salaJugador], mio = aqui ? aqui.piso : 0; if (piso == null) piso = mio; A.estado = 'pausa'; A._soltarPuntero();
    A.hud.panel(`${NOMBRE} · ${piso ? 'Piso de abajo' : 'Piso de arriba'}`, '<div class="av-m-cripta"><canvas width="720" height="720"></canvas><p>🟡 estás aquí · 🕯️ lámpara · ◈ cofre · ⛩️ catedral · 🚪 salida</p></div>', [
      { texto: 'Cerrar', accion: volver }, { texto: piso ? 'Ver el piso de arriba' : 'Ver el piso de abajo', secundario: true, accion: () => this.plano(volver, piso ? 0 : 1) }
    ], 'av-p-cripta');
    this._dibujar(A.hud.$.caja.querySelector('canvas'), piso, piso === mio);
  }
  _dibujar(cv, piso, conmigo) {
    const g = cv.getContext('2d'), maz = this.maz, k = cv.width / (Math.max(M, maz.plano.ancho, maz.plano.largo) + 4), x = v => (v + 2) * k, ha = i => maz.descubiertas.has(i), esp = maz.plano.espacios, en = e => e.piso === piso || (e.bajada && e.piso + 1 === piso) || (e.rol === 'catedral' && e.piso === piso + 1);
    g.fillStyle = '#17130f'; g.fillRect(0, 0, cv.width, cv.height);
    maz.rej.pisos[piso].esp.forEach((id, i) => { // casilla a casilla: vale igual para salas, pasillos y escaleras
      if (id < 0 || !ha(id)) return; const W = maz.rej.W, e = esp[id]; g.fillStyle = e.id === maz.salaJugador ? '#d8b56a' : e.bajada ? '#6f8fb8' : e.rol === 'catedral' ? '#a08c78' : e.tipo === 'sala' ? '#83786a' : '#575046'; g.fillRect(x(i % W), x(Math.floor(i / W)), k + 0.6, k + 0.6);
    });
    for (const p of maz.rej.puertas) if (p.lados && p.lados.some(ha) && Math.abs(p.y + piso * 12) < 3) { g.fillStyle = this.velos.some(v => v.p === p && v.b) ? '#8fc4ff' : p.tipo === 'reja' && !p.abierta ? '#ff6a5a' : '#f2e6c8'; g.fillRect(x(p.x) - 4, x(p.z) - 4, 8, 8); }
    g.font = '24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const pon = (t, q) => g.fillText(t, x(q.x), x(q.z)), loc = q => ({ x: q.x - maz.origen.x, z: q.z - maz.origen.z });
    for (const l of this.lamparas) if (this.salas[l.i].piso === piso && ha(l.sala)) { g.globalAlpha = this.c.lamparas.includes(l.i) ? 1 : 0.55; pon('🕯️', loc(l)); } g.globalAlpha = 1; g.fillStyle = '#ffd36a';
    for (const c of maz.cofres) if (!c.abierto && ha(c.e) && c.piso === piso) pon('◈', c);
    if (piso === esp[maz.plano.puntos.jefe.e].piso && ha(maz.plano.puntos.jefe.e)) pon('⛩️', maz.plano.puntos.jefe); if (!piso && maz.portal) pon('🚪', maz.portal);
    if (!conmigo) return; const yo = loc(this.A.jugador.pos); g.save(); g.translate(x(yo.x), x(yo.z)); g.rotate(Math.PI - this.A.jugador.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill(); g.restore();
  }

  _desmontarCosas() { for (const f of this.lamparas.concat(this.pebeteros)) this.grupo.remove(f.g); this.lamparas = []; this.pebeteros = []; if (this.G) this.G.destruir(); this.G = null; this.maz = null; }
  destruir() { if (this.dentro) this._dejar(); this._desmontarCosas(); this.A.scene.remove(this.grupo); }
}
