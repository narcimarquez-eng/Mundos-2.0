// La Fragua Honda (volcan.js, las reglas): las tres fraguas con su yunque, las cubas de temple que se vuelcan, la lava y Brontes.
// ModoVolcan hereda de ModoRegion (expedicion.js) y añade lo que solo pasa aquí. Los enemigos al rojo están en rojo.js.
import * as THREE from 'three';
import { ModoRegion, MundoRegion } from './expedicion.js';
import { FRAGUAS, CALDERA, CUBAS, CUBA, HIERRO, CANDELA, PAGA_VOLCAN, PASOS, hierroNuevo, calentar, martillar, calderaAbierta, calmarFragua, pasoVolcan, momento, fraseVolcan } from './volcan.js';
import { ROJO, frio, enfriarRojo } from './rojo.js';
import { ESCENAS } from './escenas.js';
import { MATERIALES, claseDe } from './armaduras.js';
import { GREMIOS } from './gremios.js';
import { pasoActual } from './historia.js';
import { matStd } from './mundo.js';
import { materialRoca } from '../../../js/rocas.js';

const TECLA = '<span class="av-tecla">E</span> ', FUEGO = '#ff8a3a', AGUA = '#9fdcff', DEG = Math.PI / 180;
const LAVA = { dano: 14, cada: 0.7 };
const CALOR = ['#2a2624', '#a8200a', '#ff7a12', '#ffd23a', '#fffbe8'].map(c => new THREE.Color(c)); // del hierro negro al blanco
const tono = (c, k) => { const q = Math.max(0, Math.min(0.999, k)) * (CALOR.length - 1), i = Math.floor(q); return c.copy(CALOR[i]).lerp(CALOR[i + 1], q - i); };

class MundoVolcan extends MundoRegion {
  _montar() {
    super._montar(); this.volcan = null; const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const labrada = (q, r = 0.7) => { const g = q.index ? q.toNonIndexed() : q, n = g.attributes.position.count, c = new Float32Array(n * 3).fill(r); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }, piedra = materialRoca('gris', 1.5, new THREE.Color('#a08c80'), 0.7), hierro = matStd('#4a4a50', { metalness: 0.7, roughness: 0.45 }), madera = matStd('#5a3c24', { roughness: 0.9 }); this._mats.push(hierro, madera);
    const sombra = m => { m.castShadow = m.receiveShadow = true; return m; };
    this.fraguas = FRAGUAS.map(f => {
      const y = this.alturaEn(f.x, f.z), g = new THREE.Group(), a = f.mira * DEG; g.position.set(f.x, y - 0.1, f.z); g.rotation.y = a;
      const boca = new THREE.MeshStandardMaterial({ color: '#1a0a04', emissive: new THREE.Color(FUEGO), emissiveIntensity: 2.6 }), lingote = new THREE.MeshStandardMaterial({ color: '#2a2624', emissive: new THREE.Color('#000000'), emissiveIntensity: 1.8, roughness: 0.6 }); this._mats.push(boca, lingote);
      for (const q of [box(3.4, 1.3, 2.2, 0, 0.65, -2.2), box(0.7, 1.7, 2.2, -1.35, 2.1, -2.2), box(0.7, 1.7, 2.2, 1.35, 2.1, -2.2), box(3.4, 0.6, 2.3, 0, 3.2, -2.2), new THREE.CylinderGeometry(0.75, 1.55, 4.2, 4).rotateY(Math.PI / 4).translate(0, 5.5, -2.3), new THREE.CylinderGeometry(0.42, 0.5, 0.75, 8).translate(0, 0.38, 0.9),
        // zócalo, repisa, dintel en voladizo, aros de la chimenea y sillares sueltos al pie
        box(4.1, 0.35, 2.9, 0, 0.17, -2.2), box(2.3, 0.16, 0.5, 0, 1.36, -0.95), box(3.9, 0.3, 2.7, 0, 3.62, -2.2), box(2.0, 0.24, 2.0, 0, 5.7, -2.3), box(1.5, 0.4, 1.5, 0, 7.6, -2.3), box(0.7, 0.45, 0.5, 2.35, 0.2, -1.1), box(0.55, 0.38, 0.6, -2.4, 0.17, -1.5)]) g.add(sombra(new THREE.Mesh(labrada(q), piedra)));
      for (const q of [box(0.34, 0.3, 0.5, 0, 0.88, 0.9), box(1.25, 0.24, 0.46, 0, 1.13, 0.9), new THREE.ConeGeometry(0.2, 0.55, 8).rotateZ(-Math.PI / 2).translate(0.88, 1.13, 0.9)]) g.add(sombra(new THREE.Mesh(q, hierro)));
      g.add(new THREE.Mesh(box(1.95, 0.35, 1.7, 0, 1.4, -2.0), boca)); const pieza = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.075, 8, 18).rotateX(Math.PI / 2).scale(1.35, 1, 1).translate(0, 1.33, 0.9), lingote); g.add(pieza); this.grupo.add(g);
      const ax = f.x + Math.sin(a) * 0.9, az = f.z + Math.cos(a) * 0.9;
      return { ...f, y, boca, lingote, pieza, yunque: { x: ax, z: az }, pie: { x: f.x + Math.sin(a) * 2.2, z: f.z + Math.cos(a) * 2.2 }, p: new THREE.Vector3(ax, y + 1.35, az), humo: new THREE.Vector3(f.x - Math.sin(a) * 2.3, y + 7.6, f.z - Math.cos(a) * 2.3) };
    });
    // las cubas: duelas, agua y el círculo que mojan
    const n = CUBAS.length, de = (geo, mat, sin) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; if (!sin) sombra(m); this.grupo.add(m); return m; };
    const agua = matStd('#4aa8d8', { roughness: 0.08, metalness: 0.1, emissive: new THREE.Color('#0a3a55'), emissiveIntensity: 0.7 }), aro = new THREE.MeshBasicMaterial({ color: new THREE.Color(AGUA).multiplyScalar(1.3), transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false }); this._mats.push(agua, aro);
    this.cubaM = [de(new THREE.CylinderGeometry(1.02, 0.84, 1.35, 14, 1, true).translate(0, 0.67, 0), Object.assign(madera, { side: THREE.DoubleSide })), de(new THREE.TorusGeometry(1.0, 0.05, 6, 20).rotateX(Math.PI / 2).translate(0, 1.12, 0), hierro), de(new THREE.CircleGeometry(0.97, 18).rotateX(-Math.PI / 2).translate(0, 1.12, 0), agua, true)];
    this.aros = de(new THREE.RingGeometry(CUBA.radio - 0.1, CUBA.radio, 64).rotateX(-Math.PI / 2).translate(0, 0.14, 0), aro, true); this.aros.renderOrder = 4;
    this.cubas = CUBAS.map(([x, z], i) => ({ i, x, z, y: this.alturaEn(x, z), t: 0, k: 0, dir: 0 })); for (const c of this.cubas) this._ponerCuba(c);
  }
  _ponerCuba(c) {
    const K = MundoVolcan.K || (MundoVolcan.K = { M: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Vector3(), P: new THREE.Vector3(), S: new THREE.Vector3() }), lleno = c.t <= 0;
    K.Q.setFromAxisAngle(K.E.set(Math.cos(c.dir), 0, -Math.sin(c.dir)), c.k * 1.45); K.M.compose(K.P.set(c.x, c.y - 0.06 + c.k * 0.75, c.z), K.Q, K.S.setScalar(1)); this.cubaM[0].setMatrixAt(c.i, K.M); this.cubaM[1].setMatrixAt(c.i, K.M);
    K.M.compose(K.P.set(c.x, c.y - 0.06, c.z), K.Q.identity(), K.S.setScalar(lleno ? 1 : 0.001)); this.cubaM[2].setMatrixAt(c.i, K.M); K.M.setPosition(c.x, c.y, c.z); this.aros.setMatrixAt(c.i, K.M);
    for (const m of [...this.cubaM, this.aros]) m.instanceMatrix.needsUpdate = true;
  }
  sincronizar(p) { super.sincronizar(p); this.volcan = p.volcan; this.hierro = null; for (const c of this.cubas) { c.t = c.k = 0; this._ponerCuba(c); } }
  hecha(f) { return this.volcan.fraguas.includes(f.id); }
  cubaEn(x, z, r) { return this.cubas.find(c => c.t <= 0 && Math.hypot(c.x - x, c.z - z) < r) || null; }
  // El agua cae hacia `dir` (radianes) y moja todo el círculo
  volcar(c, dir) {
    c.t = CUBA.llena; c.dir = dir; const v = this.vfx; v.onda(c.x, c.z, { radio: CUBA.radio, dur: 0.6, color: AGUA });
    v.emitir(c.x, c.y + 1.1, c.z, { n: 70, color: AGUA, vel: 6, subida: 3, vida: 0.8, tam: 0.35, gravedad: 11, dispersion: 1.4 }); v.emitir(c.x, c.y + 0.5, c.z, { n: 40, color: '#e8eef2', vel: 2.4, subida: 3, vida: 1.8, tam: 0.8, dispersion: CUBA.radio });
  }
  interactuable(pos) {
    if (this.hierro) return { tipo: 'martillo', texto: `${TECLA}¡Golpea!` };
    const f = this.volcan && this.fraguas.find(q => !this.hecha(q) && Math.hypot(q.pie.x - pos.x, q.pie.z - pos.z) < 3); if (f) return { tipo: 'fragua', f, texto: `${TECLA}Forjar el eslabón` };
    const c = this.cubaEn(pos.x, pos.z, 2.7); return c ? { tipo: 'cuba', c, texto: `${TECLA}Volcar la cuba` } : super.interactuable(pos);
  }
  limitar(pos) {
    let empuje = super.limitar(pos); const fuera = (x, z, r) => { const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz); if (d < r) { pos.x = x + (d ? dx / d : 1) * r; pos.z = z + (d ? dz / d : 0) * r; empuje = true; } };
    for (const f of this.fraguas) { fuera(f.yunque.x, f.yunque.z, 0.95); fuera(2 * f.x - f.pie.x, 2 * f.z - f.pie.z, 2.1); }
    for (const c of this.cubas) fuera(c.x, c.z, 1.3);
    return empuje;
  }
  actualizar(dt) {
    super.actualizar(dt); const c = MundoVolcan.C || (MundoVolcan.C = new THREE.Color());
    for (const f of this.fraguas) {
      const calma = this.hecha(f), q = this.hierro && this.hierro.id === f.id ? this.hierro : null; f.boca.emissiveIntensity = calma ? 0.12 : 2.2 + Math.sin(this.t * 7 + f.x) * 0.5;
      const k = q ? q.calor : calma ? 0.05 : 0; tono(c, k); f.lingote.color.copy(c); f.lingote.emissive.copy(c).multiplyScalar(k > 0.12 ? 1 : 0); f.pieza.visible = !!q || calma;
      if (!calma && Math.random() < dt * 9) this.vfx.emitir(f.humo.x, f.humo.y, f.humo.z, { color: '#3a3230', vel: 0.4, subida: 2.6, vida: 2.6, tam: 1.1, dispersion: 0.5 });
      if (!calma && Math.random() < dt * 5) this.vfx.emitir(f.humo.x, f.humo.y, f.humo.z, { color: FUEGO, vel: 1.2, subida: 3, vida: 1.2, tam: 0.14, dispersion: 0.4 });
    }
    for (const q of this.cubas) { if (q.t > 0) q.t -= dt; const meta = q.t > CUBA.llena - 3 ? 1 : 0, antes = q.k; q.k += Math.max(-dt * 0.8, Math.min(dt * 5, meta - q.k)); const lleno = q.t <= 0; if (antes !== q.k || q.lleno !== lleno) { q.lleno = lleno; this._ponerCuba(q); } }
  }
}

export class ModoVolcan extends ModoRegion {
  constructor(ctx) { super(ctx); this._tLava = 0; }
  _piezas() { return { ...super._piezas(), Mundo: MundoVolcan }; }
  _muestras(g) { super._muestras(g); this.enemigos.al.alcanza = (e, x, z, r) => { const c = this.mundo.cubaEn(x, z, r); if (c) this._volcar(c, Math.atan2(c.x - e.pos.x, c.z - e.pos.z)); }; }
  _saludo() { super._saludo(); const n = this.partida.volcan; this._primera = !n.visitada && !this.partida.libre; n.visitada = true; this._jefeVisto = false; this._seco = null; }

  // ---- Enemigos ----
  _jefeCaido(tipo) { return tipo === 'brontes' && this.partida.volcan.jefe; }
  _poblarEnemigos() { super._poblarEnemigos(); this._soltarHierro(); if (!calderaAbierta(this.partida.volcan)) this.enemigos.retirar(e => e.tipo === 'brontes'); }
  _bestiaMuerta(e) {
    super._bestiaMuerta(e);
    if (e.tipo === 'durgrim') { const f = this._fraguaDe(e.home); if (f && !this.mundo.hecha(f)) this.hud.aviso('El capataz ha caído. Ve al yunque y forja su eslabón', 3.4); return; }
    if (e.tipo !== 'brontes') return;
    this.partida.volcan.jefe = true; this.audio.setAmbiente({ viento: 0.3, tension: 0 }); this.guardar(); this.hud.region('Brontes suelta el martillo', 'Alguien le ha dicho, por fin, que ya está'); this.hud.destelloObjetivo();
    setTimeout(() => { if (this.activo) this.hud.aviso('Vuelve al valle: ya tienes lo que falta para el grado A', 4.5); }, 4600);
  }
  _fraguaDe(q) { return this.mundo.fraguas.find(f => Math.hypot(f.x - q.x, f.z - q.z) < 26); }
  // Lo que le pasa a un enemigo al rojo (rojo.js)
  _sucesoRojo(e, que) {
    const J = this.jugador.pos, d = Math.hypot(e.pos.x - J.x, e.pos.z - J.z);
    if (que === 'frio') { if (d < 24) { if (e.def.pesado) this.hud.aviso(`¡${e.nombre || 'Se ha'} ${e.nombre ? 'se ha apagado' : 'apagado'}! Ahora`, 1.8); this.audio.onda(); } return; }
    if (d > e.radio + 3.4) return; // de lejos no quema
    this.danarJugador(ROJO.quema, e.pos, 'fuego'); this.vfx.chispas({ x: (e.pos.x + J.x) / 2, y: J.y + 1.2, z: (e.pos.z + J.z) / 2 }, FUEGO, 10);
    if (!(this._tRojo > this.partida.tiempoJuego)) { this._tRojo = this.partida.tiempoJuego + 9; this.hud.aviso('Está al rojo: te quemas tú. Llévalo a una cuba, o espera a que suelte el fuego', 3.4); }
  }
  _volcar(c, dir) {
    this.mundo.volcar(c, dir); this.audio.onda(); this.camAv.sacudir(0.35); let n = 0;
    for (const e of this.enemigos.lista) if (!e.muerto && e.def.rojo && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < CUBA.radio + e.radio * 0.6) { enfriarRojo(this.enemigos, e, CUBA.frio); n++; }
    return n;
  }

  actualizar(dtReal) {
    super.actualizar(dtReal); if (!this.activo || !this.partida) return; const dt = Math.min(0.05, dtReal);
    if (this.estado === 'juego') { this._pisarLava(dt); this._forjar(dt); this._avisarCierre(); this._alLlegar(); } else if (this.estado === 'muerto') this._soltarHierro();
    this._pintarCalor();
  }
  _alLlegar() {
    const p = this.jugador.pos; if (this._jefeVisto || !calderaAbierta(this.partida.volcan) || Math.hypot(p.x - CALDERA.x, p.z - CALDERA.z) > CALDERA.r - 6 || !this.enemigos.lista.some(e => e.tipo === 'brontes' && !e.muerto)) return;
    this._jefeVisto = true; this._escena(ESCENAS.brontes, () => {});
  }
  // La lava quema y devuelve al último sitio seguro
  _pisarLava(dt) {
    const p = this.jugador.pos, h = this.E.alturaEn(this.esc, p.x, p.z), n = this.E.aguaEn(this.esc, p.x, p.z), hondo = n > -1e8 ? n - h : 0; if (this._tLava > 0) this._tLava -= dt;
    if (hondo < 0.1 || p.y > n + 0.3) { if (hondo < 0.02 && !this.jugador.enAire) { this._t2 = (this._t2 || 0) - dt; if (this._t2 <= 0) { this._t2 = 0.25; this._antes = this._seco; this._seco = { x: p.x, z: p.z }; } } return; }
    if (this._tLava > 0) return; this._tLava = LAVA.cada; this._desmontar(); this.vfx.emitir(p.x, n + 0.3, p.z, { n: 40, color: FUEGO, vel: 4, subida: 4, vida: 0.8, tam: 0.3, gravedad: 6 }); this.audio.onda();
    this.j.iframes = 0; this.danarJugador(LAVA.dano, { x: p.x, y: 0, z: p.z }, 'lava'); const s = this._antes || this._seco; if (s && this.estado === 'juego') this.jugador.colocar(s.x, s.z, this.jugador.yaw); this.hud.aviso('¡La lava! Cruza por el puente', 2);
  }

  // ---- Las fraguas ----
  _usar() {
    const o = this._interactuable();
    if (o && o.tipo === 'martillo') { this._martillazo(); return; }
    if (o && o.tipo === 'fragua') { this._encender(o.f); return; }
    if (o && o.tipo === 'cuba') { const J = this.jugador.pos, n = this._volcar(o.c, Math.atan2(o.c.x - J.x, o.c.z - J.z)); if (!n && !(this._tCuba > this.partida.tiempoJuego)) { this._tCuba = this.partida.tiempoJuego + 20; this.hud.aviso('El agua apaga lo que haya dentro del círculo. Se vuelve a llenar sola', 3); } return; }
    if (o && o.tipo === 'gente' && o.h.id === 'candela') { this._candela(o.h); return; }
    super._usar();
  }
  _capataz(f) { return this.enemigos.lista.find(e => e.tipo === 'durgrim' && !e.muerto && this._fraguaDe(e.home) === f); }
  _encender(f) {
    if (this._capataz(f)) { this.audio.error(); this.hud.aviso('Con el capataz en pie no hay quien forje aquí', 2.4); return; }
    this._desmontar(); this.hierro = this.mundo.hierro = hierroNuevo(f.id); this._fragua = f; this.audio.cristal(1); this.hud.region(f.nombre, 'Golpea cuando el hierro esté amarillo'); this.hud.destelloObjetivo();
  }
  _soltarHierro() { this.hierro = this._fragua = null; if (this.mundo) this.mundo.hierro = null; }
  _forjar(dt) {
    const q = this.hierro; if (!q) return; const p = this.jugador.pos, f = this._fragua;
    if (Math.hypot(p.x - f.pie.x, p.z - f.pie.z) > 6) { this._soltarHierro(); this.hud.aviso('Dejas el hierro en el fuego', 2); return; }
    if (calentar(q, dt) === 'pasado') { this.audio.error(); this.hud.aviso('Se ha pasado: blanco no sirve', 1.6); }
  }
  _martillazo() {
    const q = this.hierro, f = this._fragua, r = martillar(q), bien = r === 'bien' || r === 'hecho', J = this.jugador; J.yaw = Math.atan2(f.x - J.pos.x, f.z - J.pos.z);
    this.vfx.chispas(f.p, bien ? '#ffd23a' : '#a8877a', bien ? 34 : 8); this.camAv.sacudir(bien ? 0.35 : 0.1); this.audio.impactoMetal(bien);
    if (this.audio.lugares) this.audio.lugares.sonar('martillo', { x: f.p.x, z: f.p.z, alcance: 60, volumen: 0.4, eco: 0.2 });
    if (!bien) { this.hud.aviso(r === 'frio' ? 'Aún está duro. Espera al amarillo' : 'Demasiado blando. Un poco antes', 1.6); return; }
    if (r === 'bien') { this.hud.aviso(`¡Bien! ${q.golpes} de ${HIERRO.golpes}`, 1.2); return; }
    this._soltarHierro(); const n = this.partida.volcan, s = calmarFragua(n, f.id); if (!s) return;
    this.audio.sello(); this.vfx.onda(f.x, f.z, { radio: 14, dur: 1, color: FUEGO }); this.hud.region(f.nombre, s.quedan ? `Eslabón forjado · ${n.fraguas.length}/3` : 'El fuelle grande se cierra. La caldera se queda sin aire'); this.hud.destelloObjetivo(); this.guardar();
    if (!s.quedan) this._verAbrirse(28, 70);
  }
  _pintarCalor() {
    const E = this.hud.$.estado; if (!this._barraCalor) { const b = this._barraCalor = document.createElement('div'); b.className = 'av-barra av-frio av-calor'; b.innerHTML = `<i></i><b style="left:${HIERRO.bien[0] / HIERRO.pasa * 100}%;width:${(HIERRO.bien[1] - HIERRO.bien[0]) / HIERRO.pasa * 100}%"></b><em>🔨</em>`; E.insertBefore(b, E.querySelector('.av-fila')); }
    const q = this.hierro, b = this._barraCalor; b.style.display = q ? '' : 'none'; if (!q) return;
    b.firstChild.style.width = Math.min(100, q.calor / HIERRO.pasa * 100).toFixed(1) + '%'; b.classList.toggle('av-llena', q.calor >= HIERRO.bien[0] && q.calor <= HIERRO.bien[1]);
  }

  // ---- Gente ----
  _candela(h) {
    const n = this.partida.volcan, m = momento(n), nueva = !n.hablada; n.hablada = true; this.estado = 'pausa'; this._soltarPuntero(); this._desmontar(); this.audio.ui(); this.gente.hablar(h, 4, true);
    const lista = FRAGUAS.map(a => `<br>${n.fraguas.includes(a.id) ? '⛓' : '·'} ${a.nombre}`).join('');
    const pie = m === 3 ? '' : m === 2 ? '<div class="av-encargo"><b>🔥 Brontes, el forjador</b><br>Al rojo, los golpes no le hacen nada y te queman. Llévalo junto a una cuba y vuélcala, o aprovecha cuando descargue el martillo</div>' : `<div class="av-encargo"><b>🔥 Las tres fraguas</b>${lista}</div>`;
    this.audio.voz('vecino', CANDELA[m], h.voz, { urgente: true });
    this.hud.panel(h.nombre, `<p class="av-dicho">«${CANDELA[m]}»</p>${pie}`, [{ texto: nueva ? 'Allá voy' : 'Adiós', accion: () => { this.guardar(); this.reanudar(); } }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(() => this.reanudar()) }], 'av-vitrina');
    this.guardar();
  }
  _decir(h, parar) {
    if (h.id === 'candela') return;
    const s = this._dichos[h.id] || (this._dichos[h.id] = { n: 0 }), t = fraseVolcan(h.id, this.partida.volcan, s.n++); if (t) this._dice(h, t, parar); else s.t = this.gente.t;
  }

  // ---- Guía, mapa y diario ----
  _capitulo() { const a = pasoActual(this.partida); return a && a.cap.entreno === 'A' && !this.partida.libre ? a.cap : null; }
  _paso() {
    const p = this.partida, x = pasoVolcan(p), cap = this._capitulo();
    if (this.hierro) return { clase: '', va: 'nada', texto: `Golpea cuando el hierro esté amarillo (${this.hierro.golpes}/${HIERRO.golpes})`, cap };
    if (!x) return this._caza() || { clase: '', va: 'puerta', texto: 'La Fragua Honda se está enfriando. Vuelve cuando quieras' };
    return { clase: '', va: x.va, texto: x.va === 'puerta' ? `Vuelve al valle y cuéntaselo a ${GREMIOS[claseDe(this.personaje)].maestro.corto}` : x.texto(p.volcan), cap };
  }
  _destino() {
    const s = this._paso(), J = this.jugador.pos, M = this.mundo;
    if (s.va === 'nada') return null;
    if (s.va === 'candela') { const h = this.gente.lista.find(q => q.id === 'candela') || this.R.gente[0]; return { x: h.x, z: h.z, icono: '📜' }; }
    if (s.va === 'fragua') { const f = M.fraguas.filter(q => !M.hecha(q)).sort((a, b) => Math.hypot(a.x - J.x, a.z - J.z) - Math.hypot(b.x - J.x, b.z - J.z))[0]; return f && { x: f.pie.x, z: f.pie.z, icono: '🔨' }; }
    if (s.va === 'caldera') { const e = this.enemigos.lista.find(q => q.tipo === 'brontes' && !q.muerto); return e && e.estado !== 'patrulla' ? null : { x: CALDERA.x, z: CALDERA.z + 12, icono: '⚔' }; }
    return super._destino();
  }
  _marcas(add, p, dg) {
    super._marcas(add, p, dg); const M = this.mundo;
    for (const f of M.fraguas) add('fr-' + f.id, M.hecha(f) ? '⛓' : '🔨', f.x, f.z, M.hecha(f));
    // con algo al rojo cerca, dónde hay agua
    if (this.enemigos.lista.some(e => !e.muerto && e.def.rojo && e.def.pesado && !frio(e) && e.estado !== 'patrulla' && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 26)) for (const c of M.cubas) if (c.t <= 0 && Math.hypot(c.x - p.x, c.z - p.z) < 34) add('cu-' + c.i, '💧', c.x, c.z);
  }
  _enMapa(l) {
    for (const f of this.mundo.fraguas) l.push({ id: 'fr-' + f.id, tipo: 'saco', icono: '🔨', x: f.x, z: f.z, nombre: f.nombre, hecho: this.mundo.hecha(f) });
    const s = this.R.gente[0]; l.push({ id: s.id, tipo: 'vecino', icono: '📜', x: s.x, z: s.z, nombre: s.nombre });
  }
  _filasMapa() { return `<li><span>🔨</span> Fraguas en calma <b>${this.partida.volcan.fraguas.length}/${FRAGUAS.length}</b></li>`; }
  mostrarDiario(volver) {
    this.estado = 'pausa'; this._soltarPuntero(); this.audio.ui();
    const n = this.partida.volcan, k = PASOS.findIndex(x => !x.hecho(n)), l = k < 0 ? PASOS : PASOS.slice(0, k + 1), cap = this._capitulo();
    this.hud.panel('La Fragua Honda', `<div class="av-d"><section class="av-actual"><h4>${cap ? `Capítulo ${cap.num} · ${cap.nombre}` : 'Lo que no dejó de arder'}${k < 0 ? ' ✓' : ''}</h4><p>Aquí forjaron los tres gremios la coraza del Guardián Colosal. Luego se fueron, y nadie avisó a quien daba los martillazos. La nieve enseña a no pararse y la arena, a no ceder el sitio; el fuego enseña a elegir cuándo.</p><ul>${l.map((x, i) => `<li${i === k ? ' class="av-ahora"' : ''}>${x.texto(n)}</li>`).join('')}</ul></section>
      <section><h4>Al rojo 🔥</h4><p>Lo que está al rojo te quema si le pegas de cerca, y apenas lo nota. Se enfría un momento al soltar su habilidad, y bastante más si le cae encima una cuba. Frío, se parte: +70 % de daño.</p></section>
      <section><h4>Los eslabones 🔨</h4><p>Vence al capataz y ve al yunque. Tres golpes, siempre con el hierro amarillo: rojo está duro, blanco se deshace.</p></section>
      <section><h4>Al volver</h4><p>${PAGA_VOLCAN.ecos} ❖ y ${PAGA_VOLCAN.piezas} ${MATERIALES[this._cual('propio')].icono}. Con esto se puede forjar el grado A.</p></section></div>`, [{ texto: 'Cerrar', accion: volver }, { texto: 'Ver en el mapa', secundario: true, accion: () => this.mostrarMapa(volver) }], 'av-p-diario');
  }
}
