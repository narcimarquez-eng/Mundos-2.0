// Lo común a las mazmorras del juego: bajar y subir, luz, velos, cofres, llave, brújula y plano. La Cripta de los Doce
// (cripta-escena.js) y las de los pueblos natales (raices-escena.js) heredan de aquí y ponen lo suyo. La mazmorra, sus choques y
// su luz son del motor (Escena3D.entrarMazmorra); los enemigos, de cripta-enemigos.js.
//
// Mientras se está dentro, `aventura.js` cambia a su versión corta del fotograma (_actualizarDentro) y usa otro gestor de
// enemigos y otro «Escenario» (`E.interior`), cuyo suelo es el de la mazmorra. Lo de la superficie queda quieto y oculto.
//
// Quien hereda define: `c` (lo guardado: { visitada, vistas, cofres, llave, reja }), `poblar`, `usar`, `_cerca`, `_meta`, `_objetivo` y, si
// quiere, _previos, _montarCosas, _alSala, _trasBajar, _solidos, _cerrada, _diceVelo, _marcas e _iconos.
import * as THREE from 'three';
import { GestorCripta } from './cripta-enemigos.js';
import { sellosActivos } from './estado.js';
import { DIFICULTADES } from './dificultad.js';
import { dureza } from './nivel.js';
import { alturaPiso } from './cripta.js';

export const E_ = '<span class="av-tecla">E</span> ';

export class Mazmorra {
  // d: { id (POI del Blueprint), nombre, lema, plano (URL del plano hecho), bajando, falla, color (de sus velos), salir, reja, falta y sinLlave (textos), leyenda }
  constructor(A, d) {
    this.A = A; this.d = d; this.dentro = false; this.bajando = false; this.maz = null; this.G = null; this.fuego = 0; this._v = new THREE.Vector3();
    this.el = A.esc.elementos.find(e => e.tipo === 'mazmorra' && e.props && e.props._bpId === d.id) || null;
    this.grupo = new THREE.Group(); this.grupo.name = 'cripta-dentro'; this.grupo.visible = false; A.scene.add(this.grupo);
    this.velos = []; this.quietos = [];
  }
  // Delante de la entrada, a esos metros
  frente(m) { const a = (this.el.rotY || 0) * Math.PI / 180, x = this.el.x + Math.sin(a) * m, z = this.el.z + Math.cos(a) * m; return { x, z, y: this.A.E.alturaEn(this.A.esc, x, z), rumbo: a }; }
  enPuerta(p) { if (!this.el || this.A.fase) return false; const q = this.frente(1.8); return Math.hypot(q.x - p.x, q.z - p.z) <= 2.8 && Math.abs(q.y - p.y) <= 3; }
  mult() { return 1; }
  pide() { return 0; }
  objetivosLanza() { return []; }  // lo que se puede acertar de un tiro, además de los enemigos
  impactoLanza() { return false; }
  alMorir() {}
  fuera() {}

  async bajar() {
    const A = this.A, d = this.d; if (this.bajando || this.dentro || A.estado !== 'juego') return;
    this.bajando = true; A.apagadas.cancelar(); A.favores.cancelar(); A._desmontar(); A.fijado = null; A.hud.prompt(null); A.hud.velo(true); A.hud.aviso(d.bajando + '…', 60); A.estado = 'muerto'; A.audio.fuego();
    const espera = new Promise(r => setTimeout(r, 850));
    try {
      const [maz] = await Promise.all([this._abrir(), this._previos()]);
      await espera; if (!A.activo) return;
      this._montar(maz); this._entrar(); this._alInicio();
      await this._compilar(); if (!A.activo) return;
      const nueva = !this.c.visitada; this.c.visitada = true;
      A.hud.aviso('', 0.1); A.hud.region(d.nombre, d.lema); A.hud.velo(false); A.estado = 'juego'; A.guardar(); A._bloquearPuntero();
      this._trasBajar(nueva);
    } catch (err) {
      console.error('[Mazmorra]', err); if (!A.activo) return;
      if (this.dentro) this._dejar();
      A.hud.velo(false); A.estado = 'juego'; A.hud.aviso(d.falla, 3);
    } finally { this.bajando = false; }
  }
  async _previos() {}
  _trasBajar() {}
  // La mazmorra, con el plano ya hecho (mundo/*.plano.json): la misma para todo el mundo
  async _abrir() {
    const A = this.A; if (this.maz && A.escena.interiores.lista.includes(this.maz)) return this.maz;
    const r = await fetch(this.d.plano); if (!r.ok) throw new Error('No se pudo leer ' + this.d.plano); this.el.props.plano = await r.json();
    return (await A.escena.entrarMazmorra(this.el.id, { alAvanzar: f => { if (this.bajando) A.hud.aviso(`${this.d.bajando}… ${Math.round(f * 100)} %`, 60); } })).mazmorra;
  }
  // Los materiales de lo que hay dentro, tras el telón: si no, cada enemigo nuevo daría un tirón al aparecer
  async _compilar() {
    const A = this.A, r = A.escena.renderer, ver = []; if (!r.compileAsync) return;
    for (const g of [this.G.grupo, this.grupo]) g.traverse(o => { if (!o.visible) { ver.push(o); o.visible = true; } });
    const lista = [this.G.grupo, this.grupo].map(g => r.compileAsync(g, A.camara, A.scene).catch(() => {})); for (const o of ver) o.visible = false;
    await Promise.all(lista);
  }
  _alInicio() { const i = this.maz.plano.puntos.inicio; this._poner(this.maz.punto(i), i.r * Math.PI / 180); }
  subir(alFin) {
    const A = this.A; if (!this.dentro) return;
    A.hud.velo(true); A.hud.prompt(null); A.estado = 'muerto'; A.fijado = null;
    setTimeout(() => {
      if (!A.activo) return; if (this.dentro) this._dejar();
      A.hud.velo(false); A.estado = 'juego'; if (alFin) alFin(); A.guardar(); A._bloquearPuntero(); if (!alFin) A.hud.aviso('Vuelves a la luz', 2);
    }, 850);
  }
  // Dónde se guarda la partida si se está dentro: delante de la puerta
  posGuardado() { return this.frente(4.5); }

  // --- Lo que se construye una sola vez ---------------------------------------
  _montar(maz) {
    if (this.maz === maz) return;
    if (this.maz) this._desmontarCosas();
    const A = this.A; this.maz = maz;
    // La luz de los personajes: la del motor, algo más viva (las armaduras oscuras se perdían) y más cálida si arde el arma
    const luz = maz.luzEn; maz.luzEn = p => {
      const L = luz.call(maz, p), k = Math.min(1, this.fuego / 2), v = k ? 0.9 + Math.sin((this.t || 0) * 17) * 0.1 : 0, a = L.ambiente, c = L.color;
      a.setRGB(a.r * 1.5 + 0.1 + 0.16 * k * v, a.g * 1.5 + 0.105 + 0.075 * k * v, a.b * 1.5 + 0.13 + 0.02 * k); c.multiplyScalar(1.7); c.r += 0.12; c.g += 0.12; c.b += 0.15; return L;
    };
    const suelo = (x, z, y) => { const s = maz.alturaSueloBajo(x, y + 0.7, z, 0.3, 0.8); return s.espacio ? s.altura : y; };
    // El «Escenario» de dentro: el mismo, con el suelo de la mazmorra a la altura del héroe
    this.E = Object.assign(Object.create(window.Escenario), { interior: maz, alturaEn: (esc, x, z) => suelo(x, z, A.jugador.pos.y), aguaEn: () => -1e9, pendienteEn: () => 0 });
    this.G = new GestorCripta({ maz, sdk: A.sdk, scene: A.scene, E: this.E, esc: A.esc, vfx: A.vfx, audio: A.audio, modelos: A.enemigos.modelos, callbacks: A.enemigos.al });
    this.G.habilidades = A.enemigos.habilidades; // las partículas del kit, ya preparadas (bestias-ia.js)
    this.G.grupo.visible = false;
    this._montarCosas(maz);
    maz.alEvento(e => { if (e.tipo === 'sala' && this.dentro && !this.c.vistas.includes(e.espacio.id)) { this.c.vistas.push(e.espacio.id); this._alSala(e.espacio); } if (e.tipo === 'puerta' && this.dentro) A.audio.impactoMetal(false); });
  }
  _montarCosas() {}
  _alSala() {}
  // Puertas del plano que se cierran con un velo. q: del plano; extra: lo que quiera apuntarse quien hereda
  _velo(q, extra) { const m = this.maz, p = m.rej.puertas.find(r => r.id === q.id); return { p, x: p.x + m.origen.x, y: p.y + m.origen.y, z: p.z + m.origen.z, yaw: p.eje === 'x' ? Math.PI / 2 : 0, b: null, lado: 0, ...extra }; }
  // Pebetero de piedra del mundo, puesto en la mazmorra
  _fuego(p, k, llama) { const f = this.A.mundo._crearFuego(p.x, p.z, llama); f.y = p.y; f.g.position.y = p.y; f.g.scale.setScalar(k); f.k = k; f.p.y = p.y + 2.2 * k; f.y = p.y - 2.2 * (1 - k); this.grupo.add(f.g); return f; }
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
    A.enemigos = this.G; this.G.grupo.visible = this.grupo.visible = true; this.G.ponerMultVida(DIFICULTADES[A.dificultad].vida); this.G.vidaEn = () => dureza(A.partida, this.pide()).vida; this.G.ajustarZonas();
    A.E = A.jugador.E = A.camAv.E = this.E; A.vfx.alturaEn = (x, z) => this.E.alturaEn(null, x, z);
    A.camAv.cinematica = null; A.camara.near = 0.1; A.camara.updateProjectionMatrix(); A.escena.setJugador(A.jugador.pos);
    if (A.audio.lugares) A.audio.lugares.silenciar(); A.audio.setAmbiente({ viento: 0.12, cristal: 0, tension: 0 });
    // la partida, en la mazmorra
    const c = this.c; maz.descubiertas.clear(); for (const i of c.vistas) maz.descubiertas.add(i); maz.salaJugador = -1;
    maz.llaves.clear(); if (c.llave) for (const q of maz.cofres) if (q.llave) maz.llaves.add(q.llave);
    for (const q of maz.cofres) { q.abierto = c.cofres.includes(q.id); q.giro = q.abierto ? 0.98 : 0; if (!q.abierto) q.tapa.quaternion.identity(); }
    for (const p of maz.rej.puertas) if (p.tipo === 'reja') p.abierta = c.reja;
    this._alEntrar(); this.poblar(); this._velos(true);
  }
  _alEntrar() {}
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
  // Un sitio donde ponerse de pie junto a algo ({ x, z, g })
  _junto(l) { for (let k = 0; k < 8; k++) { const p = this._v.set(l.x + Math.sin(k * 0.785) * 1.7, l.g.position.y, l.z + Math.cos(k * 0.785) * 1.7), y = p.y; if (!this.maz.resolverCapsula(p, null, { radio: 0.5 }).choco && Math.abs(p.y - y) < 0.1) return p.clone(); } return new THREE.Vector3(l.x, l.g.position.y, l.z + 1.7); }

  // --- Velos ----------------------------------------------------------------------
  _cerrada() { return false; }
  _diceVelo() { return 'La puerta no se abre'; }
  _velos(ya) {
    for (const v of this.velos) {
      const cerrada = this._cerrada(v); v.p.velada = cerrada; if (cerrada) { v.p.fija = true; v.p.abierta = false; } else if (!v.p.deEnemigo) v.p.fija = false; if (!cerrada && v.p.tipo === 'arco') v.p.abierta = true; // para el motor, cerrada: ni se pasa, ni se ve, ni hay ruta
      if (cerrada && !v.b) v.b = this.A.vfx.barreraPlano(v, 2.95, 3, v.yaw, this.d.color);
      else if (!cerrada && v.b) { if (ya) v.b.disolviendo = 2.4; else this.A.vfx.disolverBarrera(v.b, 0.2); v.b = null; }
    }
  }
  _quitarVelos() { for (const v of this.velos) if (v.b) { v.b.disolviendo = 2.4; v.b = null; } }
  _solidos() { return []; } // [{ x, z, y, r }]: lo que no se atraviesa
  // Nadie cruza un velo: se queda en el lado en que estaba
  limitar(p, vel) {
    for (const v of this.velos) {
      const x = v.p.eje === 'x', a = x ? p.x - v.x : p.z - v.z, l = x ? p.z - v.z : p.x - v.x;
      if (Math.abs(l) > 2 || Math.abs(p.y - v.y) > 3 || Math.abs(a) > 3) { v.lado = 0; continue; }
      if (!v.lado || Math.abs(a) > 0.6) { if (!v.b || !v.lado) v.lado = Math.sign(a) || 1; }
      if (v.b && a * v.lado < 1.1) { if (a * v.lado < 0.6) { if (x) { p.x = v.x + v.lado * 0.6; vel.x = 0; } else { p.z = v.z + v.lado * 0.6; vel.z = 0; } } if (!(this._tVelo > 0)) { this._tVelo = 5; this.A.audio.cristal(0); this.A.hud.aviso(this._diceVelo(v), 3); } }
    }
    for (const f of this._solidos()) { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz), r = f.r; if (d < r && Math.abs(p.y - f.y) < 1.6) { const q = d > 1e-3 ? d : 1; p.x = f.x + (d > 1e-3 ? dx / q : 1) * r; p.z = f.z + (d > 1e-3 ? dz / q : 0) * r; } }
  }

  _luego(t, texto, dur) { this._dira = { t, texto, dur }; } // un aviso cuando se haya leído el rótulo

  // --- Cada fotograma, dentro -----------------------------------------------------
  actualizar(dt) {
    const A = this.A, p = A.jugador.pos, maz = this.maz;
    this._tVelo = Math.max(0, (this._tVelo || 0) - dt); this.t = (this.t || 0) + dt; A.mundo.t = (A.mundo.t || 0) + dt; // las llamas usan el reloj del mundo
    if (this._dira && A.estado === 'juego' && (this._dira.t -= dt) <= 0) { A.hud.aviso(this._dira.texto, this._dira.dur); this._dira = null; }
    this._velos();
    if (Math.random() < dt * 9) { const a = Math.random() * 6.28, r = 2 + Math.random() * 8; A.vfx.emitir(p.x + Math.cos(a) * r, p.y + 0.5 + Math.random() * 2.5, p.z + Math.sin(a) * r, { color: this.d.polvo || '#a8a290', vel: 0.12, subida: 0.05, vida: 5, tam: 0.06 }); }
    const s = maz.rescate(p);
    if (s && A.estado === 'juego') { A.jugador.pos.copy(s); A.jugador.vel.set(0, 0, 0); A.camAv._inicializada = false; A.danarJugador(14, null, 'caida'); if (!A.j.muerto) A.hud.aviso('Alguien te sube del pozo… o algo', 2.4); }
  }
  _ve(sala) { const v = this.maz.vistas; return !v || v.has(sala); }

  // --- Lo que se puede tocar: lo propio del motor (salida, cofres y verjas) ---------
  _cerca(p) {
    const q = this.maz.cerca(p), d = this.d; if (!q) return null;
    if (q.tipo === 'salida') return { tipo: 'cripta', que: 'salida', texto: E_ + d.salir };
    if (q.tipo === 'cofre') return { tipo: 'cripta', que: 'cofre', cofre: q.cofre, texto: E_ + 'Abrir el cofre' };
    return { tipo: 'cripta', que: 'reja', puerta: q.puerta, texto: q.conLlave ? E_ + d.reja : d.falta, conLlave: q.conLlave };
  }
  // El arca se abre con destellos: false si no se puede
  _abrirArca(cofre) { const A = this.A; if (!this.maz.abrirCofre(cofre)) return false; A.audio.sello(); A.vfx.emitir(cofre.x + this.maz.origen.x, A.jugador.pos.y + 0.6, cofre.z + this.maz.origen.z, { n: 50, color: '#ffd36a', vel: 2.5, subida: 2.6, vida: 1.1, tam: 0.24 }); return true; }
  _abrirReja(o) { const A = this.A; if (o.conLlave && this.maz.abrirPuerta(o.puerta)) { this.c.reja = true; A.audio.impactoMetal(true); A.guardar(); } else { A.audio.error(); A.hud.aviso(this.d.sinLlave, 2.8); } }

  // --- Guía, brújula y plano ------------------------------------------------------------
  _ruta(p) { // hacia dónde caminar: un punto unos metros más allá por el camino real
    if (this.t < (this._tRuta || 0)) return this._guia; this._tRuta = this.t + 0.8;
    const m = this._meta(); if (!m) return (this._guia = null);
    const q = m.en ? this._junto(m.en) : m.p, l = this.maz.ruta(p, q, { abrePuertas: d => (d.tipo === 'reja' ? d.abierta : !d.velada) }); if (!l) return (this._guia = { icono: m.icono, x: q.x, z: q.z, d: Math.hypot(q.x - p.x, q.z - p.z) });
    let d = 0, g = null, a = p; for (const b of l) { d += Math.hypot(b.x - a.x, b.z - a.z); if (!g && d > 5) g = b; a = b; } g = g || q;
    return (this._guia = { icono: m.icono, x: g.x, z: g.z, d });
  }
  _marcas() {} // más marcas para la brújula, con add(id, icono, x, z, dist, tenue)
  hud() {
    const A = this.A, p = A.jugador.pos, yaw = A.camAv.yaw; A.hud.actualizar(A.j, A.partida, sellosActivos(A.partida)); A.hud.objetivo(...this._objetivo());
    const marcas = [], add = (id, icono, x, z, dist, tenue, guia) => { const dx = x - p.x, dz = z - p.z; marcas.push({ id, icono, guia, tenue, rumbo: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, dist: dist ?? Math.hypot(dx, dz) }); };
    if (!this.G.duelo) { const g = this._ruta(p); if (g) add('guia', g.icono, g.x, g.z, g.d, false, true); const s = this.maz.portal; if (s && Math.abs(s.y + this.maz.origen.y - p.y) < 6) add('salida', '🚪', s.x + this.maz.origen.x, s.z + this.maz.origen.z, null, true); }
    this._marcas(add);
    for (const q of this.maz.cofres) if (!q.abierto && this.maz.descubiertas.has(q.e)) { const x = q.x + this.maz.origen.x, z = q.z + this.maz.origen.z; if (Math.abs(this.maz.origen.y + alturaPiso(q) - p.y) < 6 && Math.hypot(x - p.x, z - p.z) < 40) add('k-' + q.id, '◈', x, z); }
    A.hud.brujula((Math.atan2(Math.sin(yaw), -Math.cos(yaw)) * 180 / Math.PI + 360) % 360, marcas);
    const obj = A.estado === 'juego' ? this._cerca(p) : null; A.hud.prompt(obj ? obj.texto : null);
    if (A.tactil) { A.tactil.setUsable(!!obj); A.tactil.setSobrecargaLista(A.j.esencia >= A.j.esenciaMax && A.j.sobrecarga <= 0); }
  }
  plano(volver, piso) {
    const A = this.A, maz = this.maz, aqui = maz.plano.espacios[maz.salaJugador], mio = aqui ? aqui.piso : 0, varios = maz.rej.pisos.length > 1; if (piso == null) piso = mio; A.estado = 'pausa'; A._soltarPuntero();
    A.hud.panel(`${this.d.nombre}${varios ? ` · ${piso ? 'Piso de abajo' : 'Piso de arriba'}` : ''}`, `<div class="av-m-cripta"><canvas width="720" height="720"></canvas><p>🟡 estás aquí · ${this.d.leyenda} · 🚪 salida</p></div>`, [
      { texto: 'Cerrar', accion: volver }, ...(varios ? [{ texto: piso ? 'Ver el piso de arriba' : 'Ver el piso de abajo', secundario: true, accion: () => this.plano(volver, piso ? 0 : 1) }] : [])
    ], 'av-p-cripta');
    this._dibujar(A.hud.$.caja.querySelector('canvas'), piso, piso === mio);
  }
  _iconos() {} // lo suyo en el plano, con pon(icono, { x, z }) en coordenadas del plano
  _dibujar(cv, piso, conmigo) {
    const g = cv.getContext('2d'), maz = this.maz, k = cv.width / (Math.max(this.d.lado || 0, maz.plano.ancho, maz.plano.largo) + 4), x = v => (v + 2) * k, ha = i => maz.descubiertas.has(i), esp = maz.plano.espacios;
    g.fillStyle = '#17130f'; g.fillRect(0, 0, cv.width, cv.height);
    maz.rej.pisos[piso].esp.forEach((id, i) => { // casilla a casilla: vale igual para salas, pasillos y escaleras
      if (id < 0 || !ha(id)) return; const W = maz.rej.W, e = esp[id]; g.fillStyle = e.id === maz.salaJugador ? '#d8b56a' : e.bajada ? '#6f8fb8' : e.rol === 'catedral' ? '#a08c78' : e.tipo === 'sala' ? '#83786a' : '#575046'; g.fillRect(x(i % W), x(Math.floor(i / W)), k + 0.6, k + 0.6);
    });
    for (const p of maz.rej.puertas) if (p.lados && p.lados.some(ha) && Math.abs(p.y + piso * 12) < 3) { g.fillStyle = this.velos.some(v => v.p === p && v.b) ? '#8fc4ff' : p.tipo === 'reja' && !p.abierta ? '#ff6a5a' : '#f2e6c8'; g.fillRect(x(p.x) - 4, x(p.z) - 4, 8, 8); }
    g.font = '24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const pon = (t, q, tenue) => { g.globalAlpha = tenue ? 0.55 : 1; g.fillText(t, x(q.x), x(q.z)); g.globalAlpha = 1; }, loc = q => ({ x: q.x - maz.origen.x, z: q.z - maz.origen.z });
    g.fillStyle = '#ffd36a'; this._iconos(pon, loc, piso, ha);
    for (const c of maz.cofres) if (!c.abierto && ha(c.e) && c.piso === piso) pon('◈', c);
    if (!piso && maz.portal) pon('🚪', maz.portal);
    if (!conmigo) return; const yo = loc(this.A.jugador.pos); g.save(); g.translate(x(yo.x), x(yo.z)); g.rotate(Math.PI - this.A.jugador.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill(); g.restore();
  }

  _desmontarCosas() { if (this.G) this.G.destruir(); this.G = null; this.maz = null; }
  destruir() { if (this.dentro) this._dejar(); this._desmontarCosas(); this.A.scene.remove(this.grupo); }
}
