// Las seis hogueras apagadas y sus pruebas (datos y reglas en doce.js), y las doce columnas de luz del final.
import * as THREE from 'three';
import { unirPiezas } from '../../../js/unir-piezas.js';
import { APAGADAS, RETO, ORIGEN_RELEVO, encendida, estadoDoce, apagadas, encenderApagada, crearMemoria, notasRonda, tocarPiedra } from './doce.js';

const E_ = '<span class="av-tecla">E</span> ', COLOR_PIEDRA = ['#ff7a5a', '#ffd35a', '#7ae08a', '#6ab8ff'], R_PIEDRAS = 6;

export class Apagadas {
  // al: { aviso, crear(tipo, x, z, opts), retirar(filtro), encendida(h) }
  constructor({ mundo, scene, vfx, audio, al }) {
    Object.assign(this, { mundo, scene, vfx, audio, al }); this.t = 0; this.reto = null; this.lena = new Set(); this.sabeRelevo = false;
    this.base = mundo.hogueras; // las seis del Blueprint
    this.grupo = new THREE.Group(); this.grupo.name = 'aventura-apagadas'; scene.add(this.grupo);
    this._mats = []; const M = mundo.M, mat = (c, e) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.9 }, e)); this._mats.push(m); return m; };
    const brillo = (c, o = 0) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); this._mats.push(m); return m; };
    const lena = mat('#3a2a1d'), ceniza = mat('#4b4743'), pon = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    const canto = new THREE.DodecahedronGeometry(0.34, 0), tronco = new THREE.CylinderGeometry(0.11, 0.13, 1.5, 7), losa = new THREE.BoxGeometry(1.15, 2.5, 0.38), pie = new THREE.BoxGeometry(1.7, 0.35, 0.8), menhir = new THREE.CylinderGeometry(0.32, 0.55, 2.3, 6);
    const ch = document.createElement('canvas'); ch.width = ch.height = 64; const gh = ch.getContext('2d'), rh = gh.createRadialGradient(32, 32, 4, 32, 32, 32); rh.addColorStop(0, '#fff'); rh.addColorStop(1, '#000'); gh.fillStyle = rh; gh.fillRect(0, 0, 64, 64); this.texHalo = new THREE.CanvasTexture(ch);
    this.lista = APAGADAS.map((h, n) => {
      const y = mundo.alturaEn(h.x, h.z), g = new THREE.Group(), fijo = new THREE.Group(); g.position.set(h.x, y, h.z); g.add(fijo);
      const suelo = (dx, dz) => mundo.alturaEn(h.x + dx, h.z + dz) - y;
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; pon(fijo, canto, M.piedra, Math.cos(a) * 1.2, 0.12, Math.sin(a) * 1.2, k, k * 2, 0); }
      for (let k = 0; k < 4; k++) pon(fijo, tronco, lena, 0, 0.24 + k * 0.05, 0, Math.PI / 2 - 0.12, k * Math.PI / 4, 0).rotation.order = 'YXZ';
      pon(fijo, new THREE.CylinderGeometry(1.05, 1.15, 0.08, 16), ceniza, 0, 0.04, 0);
      // la losa, al norte: se lee llegando desde el valle
      pon(fijo, losa, M.piedra, 0, suelo(0, -3) + 1.15, -3, -0.07, 0, 0.03); pon(fijo, pie, M.piedra, 0, suelo(0, -3) + 0.1, -3);
      const runa = mat('#3a4a52', { emissive: new THREE.Color('#2b7fa6'), emissiveIntensity: 0.4, roughness: 0.4 });
      for (let k = 0; k < 4; k++) pon(fijo, new THREE.BoxGeometry(0.62 - (k % 2) * 0.2, 0.07, 0.04), runa, 0, suelo(0, -3) + 1.75 - k * 0.24, -2.78 - k * 0.005);
      const piedras = [];
      if (h.reto === 'memoria') for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + k * Math.PI / 2, dx = Math.cos(a) * R_PIEDRAS, dz = Math.sin(a) * R_PIEDRAS, dy = suelo(dx, dz); pon(fijo, menhir, M.piedra, dx, dy + 1, dz, 0, k, 0.05);
        const m = mat('#2a2a2a', { emissive: new THREE.Color(COLOR_PIEDRA[k]), emissiveIntensity: 0.5 }), gema = pon(g, new THREE.OctahedronGeometry(0.34, 0), m, dx, dy + 2.5, dz); gema.castShadow = false;
        piedras.push({ x: h.x + dx, z: h.z + dz, m, gema, p: new THREE.Vector3(h.x + dx, y + dy + 1.9, h.z + dz), y0: dy + 2.5, luz: 0 });
      }
      unirPiezas(fijo);
      const matLlama = brillo([1.25, 0.42, 0.08]), llama = new THREE.Group(); llama.position.y = 0.3; llama.visible = false;
      for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.75 - k * 0.18, 1.9 + k * 0.5, 8, 1, true), matLlama); c.position.y = 0.9 + k * 0.2; c.rotation.y = k; llama.add(c); }
      const halo = new THREE.Mesh(new THREE.CircleGeometry(4.2, 28).rotateX(-Math.PI / 2), Object.assign(brillo([0.9, 0.36, 0.08]), { alphaMap: this.texHalo })); halo.position.y = 0.14; halo.visible = false;
      g.add(llama, halo); this.grupo.add(g);
      return Object.assign({ n, y, g, runa, llama, matLlama, halo, piedras, on: false, solidos: [[h.x, h.z, 1.5], [h.x, h.z - 3, 0.95], ...piedras.map(q => [q.x, q.z, 0.75])] }, h);
    });
    const de = r => this.lista.find(h => h.reto === r); this.de = de;
    // haces de leña
    this.haces = RETO.haces.map(([x, z], i) => {
      const g = new THREE.Group(), y = mundo.alturaEn(x, z); g.position.set(x, y, z); g.rotation.y = i * 1.3; for (let k = 0; k < 6; k++) pon(g, tronco, M.madera, 0, 0.14 + Math.floor(k / 3) * 0.22, (k % 3 - 1) * 0.24 + (k > 2 ? 0.1 : 0), 0, 0, Math.PI / 2);
      unirPiezas(g); g.visible = false; this.grupo.add(g); return { i, x, z, y, g };
    });
    // fuegos fatuos
    const geoF = new THREE.IcosahedronGeometry(0.42, 1), geoH = new THREE.SphereGeometry(0.95, 14, 10), mF = brillo([0.7, 2.4, 2.8], 1), mH = brillo([0.15, 0.7, 0.9], 0.45);
    this.fatuos = Array.from({ length: RETO.fatuos }, (_, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geoF, mF), new THREE.Mesh(geoH, mH)); g.visible = false; this.grupo.add(g); return { i, g, p: g.position, vivo: false }; });
    // doce columnas de luz: se encienden de noche cuando arden todas
    const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x2 = c.getContext('2d'), gr = x2.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#000'); gr.addColorStop(0.6, '#3a3a3a'); gr.addColorStop(1, '#fff'); x2.fillStyle = gr; x2.fillRect(0, 0, 4, 128);
    this.tex = new THREE.CanvasTexture(c); this.matFaro = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb04a').multiplyScalar(1.5), alphaMap: this.tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }); this._mats.push(this.matFaro);
    const doce = this.base.filter(h => !h.id.startsWith('puesto_')).concat(this.lista); this.faros = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 1.3, 85, 10, 1, true).translate(0, 42, 0), this.matFaro, doce.length);
    doce.forEach((h, i) => this.faros.setMatrixAt(i, new THREE.Matrix4().makeTranslation(h.x, h.y - 0.5, h.z))); this.faros.frustumCulled = false; this.faros.visible = false; this.faros.userData.sinRecorte = true; this.grupo.add(this.faros);
  }

  // Al empezar o retomar una partida
  sincronizar(p) {
    this.cancelar(); this.lena.clear(); this.sabeRelevo = false; this.p = p;
    for (const h of this.lista) this._poner(h, encendida(p, h.id));
    this.mundo.hogueras = this.base.concat(this.lista.filter(h => h.on));
    this.matFaro.opacity = 0;
  }
  _poner(h, on) { h.on = on; h.llama.visible = h.halo.visible = on; h.halo.material.opacity = on ? 0.5 : 0; h.runa.emissive.set(on ? '#ffb040' : '#2b7fa6'); h.runa.emissiveIntensity = on ? 2.2 : 0.4; }

  get buscando() { return !!this.p && estadoDoce(this.p) === 'buscar'; }

  interactuable(pos) {
    const d = (q, r) => Math.hypot(pos.x - q.x, pos.z - q.z) < r, r = this.reto; if (!this.p) return null;
    if (this.buscando && !this.de('lena').on) { const q = this.haces.find(q => !this.lena.has(q.i) && d(q, 2.4)); if (q) return { tipo: 'apagada', que: 'haz', q, texto: E_ + 'Recoger la leña seca' }; }
    const h = this.lista.find(h => !h.on && d(h, 9)); if (!h) return null;
    if (r && r.tipo === 'memoria' && !r.demo) { const k = h.piedras.findIndex(q => d(q, 2.1)); if (k >= 0) return { tipo: 'apagada', que: 'piedra', k, texto: E_ + 'Tocar la piedra' }; }
    if (!d(h, 3.6)) return null;
    const o = texto => ({ tipo: 'apagada', que: 'hoguera', h, texto });
    if (!this.buscando) return o(`Cenizas frías. En la losa se lee: «${h.piedra}»`);
    if (r && r.h === h) return r.tipo === 'relevo' ? o(E_ + 'Prender la hoguera') : r.tipo === 'memoria' && !r.demo ? o(E_ + 'Escuchar otra vez') : null;
    if (h.reto === 'lena') return o(this.lena.size < RETO.haces.length ? `Falta leña seca (${this.lena.size}/${RETO.haces.length}) 🪵` : E_ + 'Encender la hoguera');
    if (h.reto === 'vigilia' && !this.noche) return o('🌙 De día solo echa humo. Vuelve de noche (en otra hoguera puedes esperar a que caiga)');
    return o(E_ + { memoria: 'Escuchar a las piedras', fatuos: 'Remover las cenizas', relevo: 'Buscar brasas', vigilia: 'Encenderla y hacer guardia', duelo: 'Llamar al Primer Guardián' }[h.reto]);
  }

  usar(o, pos) {
    if (o.h) this.elegida = o.h.id; // la guía se queda con la que has tocado
    const r = this.reto, h = o.h, av = (t, s = 3.5) => this.al.aviso(t, s);
    if (o.que === 'haz') { this.lena.add(o.q.i); this.audio.ui(); this.vfx.emitir(o.q.x, o.q.y + 0.5, o.q.z, { n: 24, color: '#e0b070', vel: 2.5, subida: 1.5, vida: 0.8, tam: 0.22 }); av(this.lena.size < RETO.haces.length ? `Leña seca (${this.lena.size}/${RETO.haces.length})` : 'Ya hay bastante leña: llévala a la hoguera', 2.4); return; }
    if (o.que === 'piedra') { this._tocar(o.k); return; }
    if (!this.buscando) { this.audio.error(); av(`«${h.piedra}»`); return; }
    if (r && r.h === h) { if (r.tipo === 'relevo') this._lograr(h); else if (r.tipo === 'memoria' && !r.demo) this._demo(); return; }
    if (h.reto === 'lena') { if (this.lena.size >= RETO.haces.length) this._lograr(h); else { this.audio.error(); av('Aquí hace falta leña seca. Alguien la dejó en haces por la Linde 🪵'); } return; }
    if (h.reto === 'relevo') { this.sabeRelevo = true; this.audio.error(); av('Ni una brasa. Hay que traer fuego vivo desde la Hoguera del Arco: descansa en ella y toma la llama', 5); return; }
    if (h.reto === 'vigilia' && !this.noche) { this.audio.error(); av('De día no prende. Vuelve cuando caiga la noche'); return; }
    this.cancelar(); this.reto = { tipo: h.reto, h, t: 0 };
    if (h.reto === 'memoria') { this.reto.m = crearMemoria(); this._demo(); }
    if (h.reto === 'fatuos') { this.reto.t = RETO.tFatuos; this.audio.carga(); for (const f of this.fatuos) { f.vivo = f.g.visible = true; f.a = f.i / RETO.fatuos * Math.PI * 2; } av('¡Fuegos fatuos! Atrápalos con la Lanza Arcana antes de que se escapen'); }
    if (h.reto === 'vigilia') { this.reto.oleada = -1; this.reto.t = 2; this._poner(h, true); this.audio.fuego(); av('La llama prende… y algo la ha visto. ¡Defiéndela!'); }
    if (h.reto === 'duelo') { this.audio.rugido(); av('«Muéstrame que la mereces»', 3); this.reto.e = this._sacar('centinela', h.x + (pos.x - h.x) * -2.2, h.z + (pos.z - h.z) * -2.2, { campeon: 'primero' }); }
  }

  // Desde la Hoguera del Arco (panel de descanso)
  puedeRelevo(id) { return id === ORIGEN_RELEVO && this.buscando && !this.de('relevo').on; }
  llevarLlama() {
    this.cancelar(); this.reto = { tipo: 'relevo', h: this.de('relevo'), t: RETO.tRelevo }; this.audio.fuego();
    for (const [t, x, z] of RETO.emboscada) for (let k = 0; k < (t === 'lobo' ? 3 : 1); k++) this._sacar(t, x + k * 2.2, z + (k % 2) * 2, t === 'lobo' ? { manada: 'relevo' + z } : {}, true);
    this.al.aviso('¡Llevas la llama! Corre al norte, a la Cañada. Cada golpe la debilita', 4);
  }
  golpe() { if (this.reto && this.reto.tipo === 'relevo') this.reto.t -= RETO.golpeRelevo; }

  _sacar(tipo, x, z, opts, tranquilo) { const e = this.al.crear(tipo, x, z, opts); e.reto = true; if (!tranquilo) { e.estado = 'persigue'; e.tEstado = 0; } this.vfx.emitir(x, e.pos.y + 1, z, { n: 40, color: '#8fc8ff', vel: 3, subida: 2, vida: 1, tam: 0.4 }); return e; }

  _demo() { const r = this.reto; r.m.k = 0; r.demo = { k: 0, t: -0.5 }; this.al.aviso(`Escucha… (ronda ${r.m.ronda + 1} de 3)`, 2); }
  _tocar(k) {
    const r = this.reto; if (!r || r.tipo !== 'memoria' || r.demo) return;
    const q = r.h.piedras[k]; q.luz = 1; this.audio.cristal(k); this.vfx.chispas(q.p, COLOR_PIEDRA[k], 18);
    const x = tocarPiedra(r.m, k);
    if (x === 'resuelto') this._lograr(r.h);
    else if (x === 'ronda') { r.espera = 0.9; this.al.aviso('Las piedras cantan contigo', 1.6); } else if (x === 'fallo') { this.audio.error(); r.espera = 1.2; this.al.aviso('No era esa. Escucha otra vez', 2); }
  }

  // Impacto de la Lanza. true si ha tocado algo de la prueba
  impactoLanza(p) {
    const r = this.reto; if (!r) return false;
    if (r.tipo === 'fatuos') { const f = this.fatuos.find(f => f.vivo && f.p.distanceTo(p) < 1.7); if (!f) return false; f.vivo = f.g.visible = false; this.audio.cristal(this.fatuos.filter(q => !q.vivo).length % 5); this.vfx.chispas(f.p, '#8ff0ff', 30); if (!this.fatuos.some(q => q.vivo)) this._lograr(r.h); return true; }
    if (r.tipo === 'memoria' && !r.demo && !(r.espera > 0)) { const k = r.h.piedras.findIndex(q => q.p.distanceTo(p) < 1.4); if (k >= 0) { this._tocar(k); return true; } }
    return false;
  }
  objetivosLanza() { const r = this.reto; return !r ? [] : r.tipo === 'fatuos' ? this.fatuos.filter(f => f.vivo).map(f => f.p) : r.tipo === 'memoria' && !r.demo ? r.h.piedras.map(q => q.p) : []; }

  // Un enemigo de la prueba ha caído. true si era el del duelo (no cuenta como campeón del reino)
  alMorir(e) { const r = this.reto; if (r && e === r.e) { this._lograr(r.h); return true; } return e.campeon === 'primero'; }

  _lograr(h) {
    const r = this.reto; this.reto = null; for (const f of this.fatuos) f.vivo = f.g.visible = false;
    this._limpiar = !!r; // en el fotograma siguiente: esto puede venir de dentro del bucle de los enemigos
    if (!encenderApagada(this.p, h.id)) return;
    this._poner(h, true); this.mundo.hogueras = this.base.concat(this.lista.filter(q => q.on)); this.audio.fuego();
    this.vfx.emitir(h.x, h.y + 1, h.z, { n: 130, color: '#ffb04a', vel: 6, subida: 6, vida: 1.8, tam: 0.6 }); this.vfx.onda(h.x, h.z, { radio: 14, dur: 1.4, color: '#ffb04a' });
    this.al.encendida(h);
  }
  // Deja la prueba en curso como si no se hubiera empezado
  cancelar(motivo) {
    const r = this.reto; if (!r) return; this.reto = null;
    for (const f of this.fatuos) f.vivo = f.g.visible = false;
    this.al.retirar(e => e.reto);
    if (r.tipo === 'vigilia') this._poner(r.h, false);
    if (motivo) { this.audio.error(); this.al.aviso(motivo, 3.5); }
  }

  // Línea de ayuda del HUD
  texto() {
    const r = this.reto; if (!r) return this.buscando && this.lena.size && !this.de('lena').on ? `🪵 Leña seca (${this.lena.size}/${RETO.haces.length})` : '';
    const s = Math.max(0, Math.ceil(r.t));
    if (r.tipo === 'relevo') return `🔥 La llama aguanta ${s} s`;
    if (r.tipo === 'fatuos') return `✨ Fuegos fatuos (${this.fatuos.filter(f => !f.vivo).length}/${RETO.fatuos}) · ${s} s`;
    if (r.tipo === 'memoria') return `🪨 Ronda ${r.m.ronda + 1} de 3${r.demo ? ' · escucha' : ` · ${r.m.k}/${notasRonda(r.m).length}`}`;
    if (r.tipo === 'vigilia') return `🌙 Defiende la llama: oleada ${Math.max(1, r.oleada + 1)} de ${RETO.oleadas.length}`;
    return '⚔ Vence al Primer Guardián';
  }
  // Adónde lleva la guía: { x, z, icono }
  destino(J) {
    if (!this.buscando) return null;
    const cerca = l => l.reduce((m, q) => { const d = Math.hypot(q.x - J.x, q.z - J.z); return !m || d < m.d ? { d, q } : m; }, null).q, r = this.reto;
    const h = r ? r.h : this.lista.find(q => q.id === this.elegida && !q.on) || cerca(this.lista.filter(q => !q.on));
    if (!r) this.elegida = h.id; // no cambia de idea a medio camino
    if (!r && h.reto === 'lena' && Math.hypot(h.x - J.x, h.z - J.z) < 60) { const l = this.haces.filter(q => !this.lena.has(q.i)); if (l.length) return { x: cerca(l).x, z: cerca(l).z, icono: '🪵' }; }
    if (!r && h.reto === 'relevo' && this.sabeRelevo) { const q = this.base.find(b => b.id === ORIGEN_RELEVO); return { x: q.x, z: q.z, icono: '🔥' }; }
    return { x: h.x, z: h.z, icono: h.icono };
  }
  elegir(id) { if (this.lista.some(h => h.id === id && !h.on)) this.elegida = id; }

  // Que no se atraviesen las piedras
  apartar(pos) {
    for (const h of this.lista) if (Math.abs(pos.x - h.x) < 9 && Math.abs(pos.z - h.z) < 9) for (const [x, z, R] of h.solidos) { const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz), r = R + 0.4; if (d < r && pos.y < h.y + 2.6) { pos.x = x + (d ? dx / d : 1) * r; pos.z = z + (d ? dz / d : 0) * r; } }
  }

  actualizar(dt, p, j, enemigos, noche, faros) {
    if (this._limpiar) { this._limpiar = false; this.al.retirar(e => e.reto && !e.muerto); }
    this.t += dt; this.noche = noche; this.p = p; const J = j.pos, busca = this.buscando, V = this.vfx;
    for (const h of this.lista) {
      const d = Math.hypot(h.x - J.x, h.z - J.z); if (d > 220) continue;
      if (h.on) {
        h.matLlama.opacity = 0.55 + Math.sin(this.t * 13 + h.n) * 0.12 + Math.random() * 0.1; h.llama.scale.set(1, 0.9 + Math.sin(this.t * 9 + h.n * 2) * 0.12 + Math.random() * 0.08, 1); h.llama.rotation.y += dt * 2;
        if (d < 90 && Math.random() < dt * 24) V.emitir(h.x + (Math.random() - 0.5) * 1.1, h.y + 0.9, h.z + (Math.random() - 0.5) * 1.1, { color: Math.random() < 0.5 ? '#ff8a2a' : '#ffd36a', vel: 0.6, subida: 3, vida: 1, tam: 0.45 });
      } else if (busca && Math.random() < dt * 5) V.emitir(h.x, h.y + 0.6, h.z, { color: '#8a847c', vel: 0.25, subida: 2.6, vida: 2.6, tam: 0.8, dispersion: 0.5 }); // humo: se ve de lejos
      for (const q of h.piedras) { q.luz = Math.max(0, q.luz - dt * 1.7); q.m.emissiveIntensity = (h.on ? 1.6 : 0.5) + q.luz * 6; q.gema.rotation.y += dt * (0.5 + q.luz * 5); q.gema.scale.setScalar(1 + q.luz * 0.35); }
    }
    const conLena = busca && !this.de('lena').on;
    for (const q of this.haces) { q.g.visible = conLena && !this.lena.has(q.i); if (q.g.visible && Math.random() < dt * 4) V.emitir(q.x, q.y + 0.7, q.z, { color: '#ffe08a', vel: 0.3, subida: 0.9, vida: 1.2, tam: 0.13, dispersion: 0.8 }); }
    const ven = faros || (p.doce === 'hecho' && noche) ? 0.34 : 0; this.matFaro.opacity += (ven - this.matFaro.opacity) * (1 - Math.exp(-(faros ? 2.5 : 0.8) * dt)); this.faros.visible = this.matFaro.opacity > 0.01;
    const r = this.reto; if (!r) return;
    const h = r.h, lejos = Math.hypot(h.x - J.x, h.z - J.z);
    if (r.tipo !== 'relevo' && lejos > RETO.lejos) { this.cancelar('Te has alejado: la prueba se ha perdido'); return; }
    if (r.tipo === 'relevo') {
      r.t -= dt; const k = Math.max(0.25, r.t / RETO.tRelevo);
      for (let i = 0; i < 2; i++) V.emitir(J.x + Math.cos(j.yaw) * -0.45, J.y + 1.5, J.z + Math.sin(j.yaw) * 0.45, { color: i ? '#ffd36a' : '#ff7a2a', vel: 0.5, subida: 2.2, vida: 0.5 * k + 0.15, tam: 0.5 * k });
      if (r.t <= 0) this.cancelar('La llama se ha apagado. Vuelve a tomarla en la Hoguera del Arco');
    } else if (r.tipo === 'memoria') {
      if (r.espera > 0) { r.espera -= dt; if (r.espera <= 0) this._demo(); } else if (r.demo) {
        r.demo.t += dt; const n = notasRonda(r.m);
        if (r.demo.t >= 0.7) { r.demo.t = 0; if (r.demo.k < n.length) { const i = n[r.demo.k++]; h.piedras[i].luz = 1; this.audio.cristal(i); } else { r.demo = null; this.al.aviso('Ahora tú: toca las piedras en ese orden', 2.2); } }
      }
    } else if (r.tipo === 'fatuos') {
      r.t -= dt;
      for (const f of this.fatuos) if (f.vivo) { f.a += dt * (0.42 + f.i * 0.05) * (f.i % 2 ? 1 : -1); const R = 7.5 + Math.sin(this.t * 0.7 + f.i * 1.9) * 2; f.p.set(h.x + Math.cos(f.a) * R, h.y + 3.4 + Math.sin(this.t * 1.1 + f.i * 2.3) * 1.3, h.z + Math.sin(f.a) * R); f.g.scale.setScalar(1 + Math.sin(this.t * 6 + f.i) * 0.12); if (Math.random() < dt * 14) V.emitir(f.p.x, f.p.y, f.p.z, { color: '#7fe8ff', vel: 0.3, vida: 0.7, tam: 0.25 }); }
      if (r.t <= 0) this.cancelar('Los fuegos fatuos se han escapado. Remueve otra vez las cenizas');
    } else if (r.tipo === 'vigilia') {
      if (enemigos.some(e => e.reto && !e.muerto)) return;
      if ((r.t -= dt) > 0) return;
      if (++r.oleada >= RETO.oleadas.length) { h.on = false; this._lograr(h); return; }
      r.t = 2.2; const l = RETO.oleadas[r.oleada], a0 = Math.random() * 6.28; this.audio.aullido();
      l.forEach((t, i) => { let x, z; for (let k = 0; k < 24; k++) { const a = a0 + (i / l.length) * 6.28 + k * 0.26, R = 15 - k * 0.3; x = h.x + Math.cos(a) * R; z = h.z + Math.sin(a) * R; if (Math.abs(this.mundo.alturaEn(x, z) - h.y) < 2.5) break; } this._sacar(t, x, z, t === 'lobo' ? { manada: 'vigilia' } : {}); });
      this.al.aviso(`Oleada ${r.oleada + 1} de ${RETO.oleadas.length}`, 2);
    } else if (r.tipo === 'duelo' && !r.ayuda && !r.e.muerto && r.e.vida < r.e.vidaMax / 2) {
      r.ayuda = true; this.audio.rugido(); this.al.aviso('«No está mal. ¿Y si no peleo solo?»', 3);
      for (const s of [-1, 1]) this._sacar('acolito', h.x + s * 11, h.z + 7, {});
    }
  }

  destruir() { this.scene.remove(this.grupo); this.grupo.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const m of this._mats) m.dispose(); this.tex.dispose(); this.texHalo.dispose(); }
}
