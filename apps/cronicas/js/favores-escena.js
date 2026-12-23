// Los favores de la Ciudadela en el mundo (datos y reglas en favores.js): los tintes de Jimena, los cerdos de Elvira, las migas
// que llevan hasta Nico, la carrera del pan, la guardia de la puerta y la carreta de Lope.
// Los tres últimos se «salen a hacer» (this.reto) y se pueden repetir; lo demás queda apuntado en la partida.
import * as THREE from 'three';
import { FAVORES, TINTES, CERDOS, MIGAS, ESCONDITE, PAN, PUERTA, CARRETA, favorAbierto, favorListo, favorDe } from './favores.js';
import { CIUDADANOS } from './ciudadanos.js';
import { texturaSenal } from './vecinos.js';

const E_ = '<span class="av-tecla">E</span> ', dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), RECORTE = d => ({ radio: 1.6, alto: 1, distancia: d });
const atento = e => !e.muerto && !['patrulla', 'caza', 'dormido'].includes(e.estado);

export class Favores {
  // al: { aviso(t, s), crear(tipo, x, z, opts), retirar(filtro), golpear(e, dano, desde), avance(k, i), poblar(), dice(h, texto), modelo(nombre),
  // hoguera(id), pisable(x, z) }
  constructor({ scene, alturaEn, vfx, audio, gente, animales, al }) {
    Object.assign(this, { scene, alturaEn, vfx, audio, gente, animales, al }); this.t = 0; this.reto = null; this.cerdos = []; this.nico = null; this.p = null; this._mats = [];
    this.grupo = new THREE.Group(); this.grupo.name = 'aventura-favores'; scene.add(this.grupo);
    const mat = (color, o) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9 }, o)); this._mats.push(m); return m; }; this.mat = mat;
    // tintes: una mata de setas o de flores de su color sobre una piedra
    const piedra = mat('#6f6b63'), gP = new THREE.DodecahedronGeometry(0.34, 0), gT = new THREE.CylinderGeometry(0.02, 0.03, 0.3, 5), gF = new THREE.SphereGeometry(0.1, 9, 7).scale(1, 0.62, 1), tallo = mat('#8a9a6a');
    this.tintes = TINTES.map((q, i) => {
      const g = new THREE.Group(), y = alturaEn(q.x, q.z), color = mat(q.color, { emissive: new THREE.Color(q.color), emissiveIntensity: 0.55, roughness: 0.5 }); g.position.set(q.x, y, q.z);
      const pon = (geo, m, x, yy, z, e = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); o.scale.setScalar(e); o.castShadow = true; g.add(o); };
      pon(gP, piedra, 0, 0.12, 0); pon(gP, piedra, 0.42, 0.05, 0.16, 0.6);
      for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.22 + (k % 3) * 0.17, h = 0.16 + (k % 4) * 0.07, x = Math.cos(a) * r, z = Math.sin(a) * r; pon(gT, tallo, x, h + 0.02, z); pon(gF, color, x, h + 0.2, z, 0.8 + (k % 3) * 0.25); }
      g.userData.recorte = RECORTE(110); g.visible = false; this.grupo.add(g); return { i, g, y, ...q };
    });
    // migas
    const corteza = mat('#c08a48'), gM = new THREE.DodecahedronGeometry(0.07, 0);
    this.migas = MIGAS.map((q, i) => { const g = new THREE.Group(), y = alturaEn(q.x, q.z); g.position.set(q.x, y, q.z); for (let k = 0; k < 7; k++) { const o = new THREE.Mesh(gM, corteza); o.position.set(Math.cos(k * 2.4) * k * 0.09, 0.06, Math.sin(k * 2.4) * k * 0.09); o.scale.setScalar(0.7 + (k % 3) * 0.4); g.add(o); } g.userData.recorte = RECORTE(60); g.visible = false; this.grupo.add(g); return { i, g, y, ...q }; });
    this._bandera(); this._carreta();
    this.tex = { '!': texturaSenal('!', '#ffd24a'), '?': texturaSenal('?', '#8ff0a0') };
    this.senales = new Map();
  }

  // La bandera de los tres Sellos, junto a la puerta sur
  _bandera() {
    const g = new THREE.Group(), x = 7.5, z = 189; this.bandera = g; g.position.set(x, this.alturaEn(x, z), z);
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 8.4, 8).translate(0, 4.2, 0), this.mat('#5a3d24')), bola = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8).translate(0, 8.45, 0), this.mat('#d8a840', { metalness: 0.8, roughness: 0.3 }));
    const c = document.createElement('canvas'); c.width = 192; c.height = 128; const k = c.getContext('2d');
    TINTES.forEach((q, i) => { k.fillStyle = q.color; k.fillRect(i * 64, 0, 64, 128); }); k.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < 128; y += 4) k.fillRect(0, y, 192, 1);
    k.fillStyle = '#f0dca0'; for (const cx of [32, 96, 160]) { k.beginPath(); k.arc(cx, 64, 17, 0, 6.3); k.fill(); } TINTES.forEach((q, i) => { k.fillStyle = q.color; k.beginPath(); k.moveTo(32 + i * 64, 51); k.lineTo(42 + i * 64, 70); k.lineTo(22 + i * 64, 70); k.fill(); });
    this.texB = new THREE.CanvasTexture(c); this.texB.colorSpace = THREE.SRGBColorSpace;
    this.tela = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.9, 14, 5).translate(1.5, 0, 0), this.mat('#ffffff', { map: this.texB, side: THREE.DoubleSide })); this.tela.position.y = 7.3; this.tela.frustumCulled = false;
    this._x0 = Array.from({ length: this.tela.geometry.attributes.position.count }, (_, i) => this.tela.geometry.attributes.position.getX(i));
    for (const m of [palo, bola, this.tela]) { m.castShadow = true; g.add(m); }
    g.userData.recorte = { radio: 4, alto: 5, distancia: 190 }; g.visible = false; this.grupo.add(g);
  }

  _carreta() {
    const g = new THREE.Group(), madera = this.mat('#7a5433'), oscura = this.mat('#4b3320'), saco = this.mat('#b59a6a'), hierro = this.mat('#55585c', { metalness: 0.7, roughness: 0.45 });
    const pon = (geo, m, x, y, z, padre = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
    pon(new THREE.BoxGeometry(1.25, 0.09, 2.3), madera, 0, 0.78, 0);
    for (const s of [-1, 1]) { for (const y of [0.98, 1.2]) pon(new THREE.BoxGeometry(0.05, 0.15, 2.3), madera, s * 0.62, y, 0); for (const z of [-1, 0, 1]) pon(new THREE.BoxGeometry(0.07, 0.55, 0.07), oscura, s * 0.6, 1.05, z); pon(new THREE.CylinderGeometry(0.035, 0.035, 2, 7).rotateX(Math.PI / 2 - 0.03), oscura, s * 0.42, 0.8, 2.05); }
    pon(new THREE.BoxGeometry(1.2, 0.4, 0.05), madera, 0, 1.05, -1.13); pon(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8).rotateZ(Math.PI / 2), hierro, 0, 0.55, -0.1);
    const gS = new THREE.SphereGeometry(0.33, 12, 9); for (const [x, y, z, e] of [[-0.3, 1.02, -0.7, 1], [0.32, 1, -0.6, 1.05], [0, 1.05, -0.05, 1.1], [-0.28, 1, 0.55, 0.95], [0.02, 1.42, -0.5, 0.9]]) pon(gS, saco, x, y, z).scale.set(e, e * 0.82, e * 1.25);
    pon(new THREE.CylinderGeometry(0.24, 0.24, 0.6, 14), oscura, 0.32, 1.12, 0.62);
    this.ruedas = [-1, 1].map(s => { const r = new THREE.Group(); r.position.set(s * 0.78, 0.55, -0.1); r.userData.movil = true; pon(new THREE.TorusGeometry(0.5, 0.055, 7, 22).rotateY(Math.PI / 2), oscura, 0, 0, 0, r); pon(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 10).rotateZ(Math.PI / 2), hierro, 0, 0, 0, r); for (let k = 0; k < 4; k++) pon(new THREE.BoxGeometry(0.05, 1, 0.06).rotateX(k * Math.PI / 4), madera, 0, 0, 0, r); g.add(r); return r; });
    g.userData.recorte = RECORTE(130); g.visible = false; this.grupo.add(g);
    this.carro = { g, x: 0, z: 0, yaw: 0, s: 0, r: 1.5, burro: null };
  }

  // Al empezar o retomar una partida
  sincronizar(p) {
    this.cancelar(); this.p = p; this._quitarCerdos(); this.nico = null; this.sabe = {};
    this.alDia();
  }
  // Pone en el mundo lo que toca según la partida
  alDia() {
    const p = this.p, en = k => p.favores[k].estado === 'activo';
    this.tintes.forEach(q => { q.g.visible = en('jimena') && !p.favores.jimena.hechos.includes(q.i); });
    this.bandera.visible = p.favores.jimena.estado === 'cobrado';
    if (en('elvira') && !favorListo(p, 'elvira')) { if (!this.cerdos.length) this.cerdos = CERDOS.map(([x, z], i) => (p.favores.elvira.hechos.includes(i) ? null : { i, m: this.animales.soltar('cerdo', x, z, { cantidad: 1, radio: 5, semilla: 31 + i }) })).filter(Boolean); } else this._quitarCerdos();
    // la carreta espera en el lago; cuando llega, se queda en la plaza
    const e = p.favores.lope.estado, C = this.carro, aparece = e === 'activo' || e === 'cobrado'; C.g.visible = aparece;
    if (aparece && !C.ruta) C.ruta = this._ruta();
    if (aparece && C.ruta && !C.burro) C.burro = this.animales.soltar('burro', C.ruta[0].x, C.ruta[0].z, { cantidad: 1, radio: 2, semilla: 5 });
    if (!aparece && C.burro) { C.burro.quitar(); C.burro = null; }
    if (aparece && !this.reto) this._rodar(e === 'cobrado' || favorListo(p, 'lope') ? C.largo : 2.9, 0);
  }
  // El camino, del lago a la plaza, con lo andado en cada punto (s)
  _ruta() {
    let l = CARRETA.ruta.map(([x, z]) => ({ x, z })), s = 0;
    for (let k = 0; k < 2; k++) l = l.flatMap((a, i) => { const b = l[i + 1]; return !b ? [a] : [...(i ? [] : [a]), { x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 }]; }); // curvas suaves
    l.forEach((q, i) => { if (i) s += dist(q, l[i - 1]); q.s = s; }); this.carro.largo = s; return l;
  }
  _quitarCerdos() { for (const c of this.cerdos) c.m.quitar(); this.cerdos = []; }

  _en(k) { return !!this.p && this.p.favores[k].estado === 'activo' && !favorListo(this.p, k); }

  // Lo que se puede empezar hablando con quien lo pide (null si no hay nada que empezar): { texto, accion }
  salida(k, noche) {
    if (!this._en(k) || (this.reto && this.reto.k === k)) return null;
    if (k === 'anselmo') return noche ? { texto: '🛡️ Empezar la guardia', accion: () => this._guardia() } : null;
    if (k === 'casilda') return { texto: `🥖 Salir con el pan (${PAN.t} s)`, accion: () => this._pan() };
    if (k === 'lope') return this.lope ? { texto: '🛒 ¡En marcha!', accion: () => this._escolta() } : null;
    return null;
  }
  _reto(k, o) { this.cancelar(); this.reto = Object.assign({ k, t: 0 }, o); }
  _sacar([tipo, modelo, meta], x, z, obj) { const e = this.al.crear(tipo, x, z, { modelo }); e.favor = true; if (meta) e.meta = obj; else { e.estado = 'persigue'; e.tEstado = 0; e.home.set(obj.x, 0, obj.z); } this.vfx.emitir(x, e.pos.y + 1, z, { n: 26, color: '#ffb36a', vel: 2.5, subida: 1.5, vida: 0.9, tam: 0.35 }); }

  _pan() { this._reto('casilda', { t: PAN.t, faltan: PAN.hogueras.slice() }); this.audio.ui(); this.al.aviso('¡Corre, que se enfría! Silba al poni si lo tienes lejos', 3.5); }
  _guardia() {
    this._reto('anselmo', { t: 2.5, ola: -1, meta: { x: PUERTA.x, z: PUERTA.z, r: 1.6 }, vida: PUERTA.aguante }); this.audio.ui(); this.al.aviso('«Ahí vienen. ¡A la puerta!»', 3);
    [['anselmo', 4.6], ['benito', -4.6]].forEach(([id, x]) => { const h = this._h(id); if (h) this.gente.guiar(h, { x, z: PUERTA.z - 3.5 }, { cerca: 0.9, vel: 4 }); });
  }
  _escolta() { this._reto('lope', { vida: CARRETA.aguante, asalto: 0 }); this._rodar(2.9, 0); this.audio.relincho(); this.al.aviso('¡Arre, Paciencia! No te alejes de la carreta', 3); }
  _h(id) { return this.gente.lista.find(h => h.id === id) || null; }

  // Deja lo que se estaba haciendo como si no se hubiera salido
  cancelar(motivo) {
    const r = this.reto; if (!r) return; this.reto = null; this.al.retirar(e => e.favor); this._acabar(r);
    if (r.k === 'lope') this._rodar(2.9, 0);
    if (motivo) { this.audio.error(); this.al.aviso(motivo, 4); }
  }
  _acabar(r) { if (r.k === 'anselmo') for (const id of ['anselmo', 'benito']) { const h = this._h(id), c = CIUDADANOS.find(q => q.id === id); if (h) this.gente.guiar(h, { x: c.x, z: c.z }, { cerca: 0.8, vel: 2, suelta: true }); } }
  _lograr() { const r = this.reto; this.reto = null; this._limpiar = true; this._acabar(r); this.audio.sello(); this.al.avance(r.k, 0); }
  golpeMeta(e) {
    const r = this.reto; if (!r || !e.favor) return; const puerta = r.k === 'anselmo', m = e.meta;
    r.vida -= (puerta ? PUERTA : CARRETA).golpe * (e.tipo === 'bestia' ? 2 : 1); this.audio.impactoMetal(true); this.vfx.chispas(new THREE.Vector3(m.x, e.pos.y + 1.2, m.z), '#c89a60', 14);
    if (r.vida <= 0) this._caido = puerta ? 'Han echado la puerta abajo. Habla con Anselmo para volver a intentarlo' : 'Han volcado la carreta. Lope la ha llevado de vuelta al lago'; // en el fotograma siguiente: estamos dentro del bucle de los enemigos
  }

  // ---- Lo que se toca ----
  interactuable(pos) {
    if (!this.p) return null;
    const q = this.tintes.find(q => q.g.visible && dist(q, pos) < 2.5); if (q) return { tipo: 'favor', que: 'tinte', q, texto: E_ + 'Recoger el tinte ' + q.nombre };
    const h = this.nico; if (h && !h.guia && dist(h, pos) < 3) return { tipo: 'favor', que: 'nico', texto: E_ + (this.sabe.nico ? 'Llamar a Nico' : 'Hablar con Nico') };
    return null;
  }
  usar(o, pos) {
    if (o.que === 'tinte') { const q = o.q; this.vfx.emitir(q.x, q.y + 0.5, q.z, { n: 40, color: q.color, vel: 3, subida: 2, vida: 1, tam: 0.26 }); this.audio.cristal(q.i); this.al.avance('jimena', q.i); this.alDia(); }
    if (o.que === 'nico') { const h = this.nico; this.gente.guiar(h, pos, { cerca: 2.6, vel: 7.2 }); this.gente.hablar(h, 4, false); this.al.dice(h, this.sabe.nico ? '¡Voy, voy! No corras tanto.' : 'La he visto respirar. ¡Echa humo! …No se lo digas a Benito. ¿Volvemos?'); this.sabe.nico = true; }
  }

  // Para la brújula y el mapa: [{ id, icono, x, z, nombre, cerca (m a los que sale en la brújula; sin él, siempre) }]
  marcas() {
    const l = [], p = this.p; if (!p) return l;
    for (const h of this.gente.lista) { const k = !h.dentro && favorDe(p, h.id); if (!k) continue; const e = p.favores[k].estado, listo = favorListo(p, k); if (listo || e === 'disponible') l.push({ id: 'fv-' + k, icono: listo ? '✅' : '❗', x: h.x, z: h.z, nombre: `${h.nombre}: ${FAVORES[k].titulo}`, cerca: listo ? 0 : 90 }); }
    for (const q of this.tintes) if (q.g.visible) l.push({ id: 'ft-' + q.i, icono: '🎨', x: q.x, z: q.z, cerca: 38, oculto: true });
    for (const c of this.cerdos) { const q = c.m.lista[0]; if (q) l.push({ id: 'fc-' + c.i, icono: '🐖', x: q.x, z: q.z, nombre: 'Un cerdo de Elvira' }); }
    if (this._en('benito')) { const m = this._miga(); if (this.nico) { if (this.nico.guia) l.push({ id: 'fn', icono: '🛡️', x: -8.4, z: 166.6, nombre: 'Lleva a Nico con Benito' }); else l.push({ id: 'fn', icono: '👦', x: this.nico.x, z: this.nico.z, nombre: 'Nico' }); } else if (m) l.push({ id: 'fm', icono: '👣', x: m.x, z: m.z, nombre: 'Rastro de migas', cerca: m.i ? 60 : 0 }); }
    if (this._en('lope')) l.push({ id: 'fl', icono: '🛒', x: this.carro.x, z: this.carro.z, nombre: 'La carreta de Lope' });
    if (this.reto && this.reto.k === 'casilda') for (const id of this.reto.faltan) { const h = this.al.hoguera(id); l.push({ id: 'fp-' + id, icono: '🥖', x: h.x, z: h.z, nombre: 'Pan para ' + h.nombre }); }
    return l;
  }
  // Adónde lleva la guía mientras se está con uno de ellos
  destino(J) {
    const r = this.reto, cerca = l => l.reduce((m, q) => (!m || dist(q, J) < dist(m, J) ? q : m), null);
    if (r && r.k === 'casilda') { const h = cerca(r.faltan.map(id => this.al.hoguera(id))); return h && { x: h.x, z: h.z, icono: '🥖' }; }
    if (r && r.k === 'anselmo') return { x: PUERTA.x, z: PUERTA.z + 5, icono: '🛡️' };
    if (r && r.k === 'lope') return { x: this.carro.x, z: this.carro.z, icono: '🛒' };
    if (this.nico && this.nico.guia) return { x: -7, z: 169, icono: '🛡️' };
    return null;
  }
  // Una línea para el HUD: lo que se está haciendo ahora
  texto() {
    const r = this.reto, p = this.p; if (!p) return '';
    if (r && r.k === 'casilda') return `🥖 Pan caliente: ${PAN.hogueras.length - r.faltan.length}/${PAN.hogueras.length} · ${Math.max(0, Math.ceil(r.t))} s`;
    if (r && r.k === 'anselmo') return `🛡️ Puerta: ${Math.max(0, Math.round(r.vida))} % · oleada ${Math.max(1, r.ola + 1)} de ${PUERTA.oleadas.length}`;
    if (r && r.k === 'lope') return `🛒 Carreta: ${Math.max(0, Math.round(r.vida))} % · quedan ${Math.max(0, Math.round(this.carro.largo - this.carro.s))} m${r.parada ? ' · ' + r.parada : ''}`;
    if (this.nico && this.nico.guia) return this.nico.miedo ? '👦 Nico está asustado: acaba con ellos' : '👦 Lleva a Nico con Benito, en la puerta sur';
    if (this._en('benito') && this.p.favores.benito && this.sabe.migas) return '👣 Sigue el rastro de migas';
    if (this.cerdos.length && this._cercaCerdos) return `🐖 Cerdos: ${CERDOS.length - this.cerdos.length}/${CERDOS.length}`;
    const q = this.tintes.find(q => q.g.visible); return q && this._pideTinte ? '🎨 ' + q.pista : '';
  }
  _miga() { return this.migas[this.sabe.migas || 0] || null; }

  // Que no se atraviese la carreta
  apartar(pos) { const C = this.carro; if (!C.g.visible) return; for (const k of [0, 2.7]) { const x = C.x + Math.sin(C.yaw) * k, z = C.z + Math.cos(C.yaw) * k, dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz), r = k ? 0.95 : 1.5; if (d < r && d > 1e-3) { pos.x = x + dx / d * r; pos.z = z + dz / d * r; } } }

  // Coloca carreta y burra en el metro `s` de su camino
  _rodar(s, dt) {
    const C = this.carro, l = C.ruta; if (!l) return; const antes = C.s; C.s = Math.max(2.9, Math.min(C.largo, s));
    const en = k => { let i = 1; while (i < l.length - 1 && l[i].s < k) i++; const a = l[i - 1], b = l[i], u = Math.max(0, Math.min(1, (k - a.s) / (b.s - a.s || 1))); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }; };
    const eje = en(C.s - 2.9), tiro = en(C.s), yaw = Math.atan2(tiro.x - eje.x, tiro.z - eje.z), giro = Math.atan2(Math.sin(yaw - C.yaw), Math.cos(yaw - C.yaw)); C.yaw = dt ? C.yaw + giro * (1 - Math.exp(-4 * dt)) : yaw;
    C.x = eje.x; C.z = eje.z; const h = k => this.alturaEn(C.x + Math.sin(C.yaw) * k, C.z + Math.cos(C.yaw) * k); C.y = (h(0.5) + h(-0.7)) / 2;
    C.g.position.set(C.x, C.y, C.z); C.g.rotation.set(-Math.atan2(h(1) - h(-1), 2), C.yaw, 0, 'YXZ'); for (const r of this.ruedas) r.rotation.x += (C.s - antes) / 0.55;
    const q = C.burro && C.burro.lista[0]; if (q) { const b = { x: C.x + Math.sin(C.yaw) * 2.55, z: C.z + Math.cos(C.yaw) * 2.55 }; this.animales.colocar(q, b.x, b.z, C.yaw); this.animales.gesto(q, C.s > antes && dt ? 'Walk' : 'Idle', 0.5); }
    this.junto = Object.assign(this.junto || {}, en(C.s + 1.9)); // Lope va delante, llevando a la burra
  }

  actualizar(dt, J, enemigos) {
    const p = this.p; if (!p) return; this.t += dt; const pos = J.pos, V = this.vfx;
    if (this._limpiar) { this._limpiar = false; this.al.retirar(e => e.favor && !e.muerto); this.alDia(); }
    if (this._caido) { const m = this._caido; this._caido = null; this.cancelar(m); }
    for (const q of this.tintes) if (q.g.visible && dist(q, pos) < 70 && Math.random() < dt * 4) V.emitir(q.x, q.y + 0.6, q.z, { color: q.color, vel: 0.3, subida: 0.8, vida: 1.4, tam: 0.13, dispersion: 0.7 });
    this._pideTinte = this._en('jimena') && Math.floor(this.t / 9) % 2 === 0; // la adivinanza va y viene: que no tape
    if (this.bandera.visible && dist(this.bandera.position, pos) < 130) { const a = this.tela.geometry.attributes.position, viento = 1; for (let i = 0; i < a.count; i++) { const x = this._x0[i], k = x / 2.9; a.setZ(i, Math.sin(x * 2.3 - this.t * 5.2 * viento) * 0.24 * k + Math.sin(this.t * 1.7 + a.getY(i)) * 0.08 * k); } a.needsUpdate = true; if (((this._nB = (this._nB || 0) + 1) & 3) === 0) this.tela.geometry.computeVertexNormals(); }
    this._senalar(pos); this._cerdos(dt, pos); this._nico(dt, pos, enemigos); this._lope();
    const r = this.reto; if (!r) return;
    if (r.k === 'casilda') {
      r.t -= dt; const i = r.faltan.findIndex(id => dist(this.al.hoguera(id), pos) < PAN.cerca);
      if (i >= 0) { const h = this.al.hoguera(r.faltan[i]); r.faltan.splice(i, 1); this.audio.cristal(PAN.hogueras.length - r.faltan.length); V.emitir(h.x, pos.y + 1, h.z, { n: 40, color: '#ffd98a', vel: 3, subida: 2.5, vida: 1.1, tam: 0.28 }); if (!r.faltan.length) { this._lograr(); return; } this.al.aviso(`Pan en la ${h.nombre} (${PAN.hogueras.length - r.faltan.length}/${PAN.hogueras.length})`, 2.2); }
      if (Math.random() < dt * 9) V.emitir(pos.x, pos.y + 1.7, pos.z, { color: '#efe6d6', vel: 0.2, subida: 0.9, vida: 0.9, tam: 0.22 * Math.max(0.2, r.t / PAN.t) }); // humea
      if (r.t <= 0) this.cancelar('El pan se ha quedado frío. Vuelve con Casilda: siempre hay otra hornada');
    } else if (r.k === 'anselmo') {
      if (Math.hypot(pos.x - PUERTA.x, pos.z - PUERTA.z) > PUERTA.lejos) { this.cancelar('Has dejado la puerta sola. Habla con Anselmo para volver a intentarlo'); return; }
      this._lanceros(dt, enemigos);
      if (enemigos.some(e => e.favor && !e.muerto) || (r.t -= dt) > 0) return;
      if (++r.ola >= PUERTA.oleadas.length) { this._lograr(); return; }
      r.t = 3; const l = PUERTA.oleadas[r.ola]; this.audio.aullido(); l.forEach((o, i) => this._sacar(o, (i - (l.length - 1) / 2) * 6.5, 226 + (i % 2) * 4, r.meta)); this.al.aviso(`Oleada ${r.ola + 1} de ${PUERTA.oleadas.length}: ¡que no lleguen a la puerta!`, 2.6);
    } else if (r.k === 'lope') {
      const C = this.carro, d = dist(C, pos), malos = enemigos.some(e => !e.muerto && (e.favor || atento(e)) && dist(e.pos, C) < 26);
      r.parada = d > CARRETA.lejos ? 'te espera' : malos ? 'asalto' : '';
      if (d > 85) { this.cancelar('Has dejado sola la carreta. Lope ha vuelto al lago'); return; }
      const a = CARRETA.asaltos[r.asalto];
      if (a && C.s / C.largo >= a[0]) {
        r.asalto++; this.audio.aullido(); this.al.aviso('¡Saqueadores! Protege la carreta', 2.6);
        a[1].forEach((o, i) => { const an = C.yaw + (i % 2 ? 1 : -1) * (0.75 + i * 0.22); let x, z; for (const R of [19, 15, 12, 9]) { x = C.x + Math.sin(an) * R; z = C.z + Math.cos(an) * R; if (Math.abs(this.alturaEn(x, z) - C.y) < 2 && this.al.pisable(x, z)) break; } this._sacar(o, x, z, C); });
        return;
      }
      if (!r.parada) this._rodar(C.s + CARRETA.vel * dt, dt); else this._rodar(C.s, dt);
      if (C.s >= C.largo - 0.05) this._lograr();
    }
  }

  // Anselmo y Benito pinchan a quien tengan delante
  _lanceros(dt, enemigos) { for (const id of ['anselmo', 'benito']) { const h = this._h(id); if (!h || (h.tPica = (h.tPica || 0) - dt) > 0) continue; const e = enemigos.find(e => e.favor && !e.muerto && dist(e.pos, h) < 3); if (e) { h.tPica = 1.7; h.yaw = Math.atan2(e.pos.x - h.x, e.pos.z - h.z); this.al.golpear(e, 7, h); } } }

  // «!» sobre quien tiene algo que pedir y «?» sobre quien espera noticias
  _senalar(pos) {
    const vistos = new Set();
    for (const h of this.gente.lista) {
      const k = !h.dentro && !h.fiesta && favorDe(this.p, h.id); if (!k) continue; const s = favorListo(this.p, k) ? '?' : this.p.favores[k].estado === 'disponible' ? '!' : null; if (!s || dist(h, pos) > 60) continue;
      let q = this.senales.get(h.id); if (!q) { q = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); q.scale.setScalar(0.55); this.grupo.add(q); this.senales.set(h.id, q); }
      if (q.material.map !== this.tex[s]) { q.material.map = this.tex[s]; q.material.needsUpdate = true; } q.visible = true; q.position.set(h.x, h.y + 2.25 + Math.sin(this.t * 2.4 + h.x) * 0.07, h.z); vistos.add(h.id);
    }
    for (const [id, q] of this.senales) if (!vistos.has(id)) q.visible = false;
  }

  _cerdos(dt, pos) {
    this._cercaCerdos = false;
    for (const c of [...this.cerdos]) {
      const q = c.m.lista[0]; if (!q) continue; const d = dist(q, pos); if (d < 60) this._cercaCerdos = true; c.t = (c.t || 0) - dt;
      if (d < 1.75 && Math.abs(this.alturaEn(q.x, q.z) - pos.y) < 2) { this.audio.grunido(); V_(this.vfx, q, this.alturaEn(q.x, q.z)); c.m.quitar(); this.cerdos.splice(this.cerdos.indexOf(c), 1); this.al.avance('elvira', c.i); if (!this.cerdos.length) this.alDia(); } else if (d < 6.5 && c.t <= 0) { c.t = 1.1 + Math.random() * 0.9; this.animales.asustar(q, pos); if (Math.random() < 0.4) this.audio.grunido(); }
    }
  }

  _nico(dt, pos, enemigos) {
    if (!this._en('benito')) { if (this.nico) { this.nico = null; } for (const m of this.migas) m.g.visible = false; return; }
    const n = this.sabe.migas || 0; this.migas.forEach((m, i) => { m.g.visible = i <= n && !this.nico; });
    const m = this._miga();
    if (m && !this.nico) { if (dist(m, pos) < 45 && Math.random() < dt * 5) this.vfx.emitir(m.x, m.y + 0.3, m.z, { color: '#ffe2a0', vel: 0.25, subida: 0.9, vida: 1.2, tam: 0.12, dispersion: 0.6 }); if (dist(m, pos) < 3) { this.sabe.migas = n + 1; this.audio.ui(); this.al.aviso(m.t, 2.6); } }
    if (!this.nico) {
      if (n < this.migas.length - 1) return; // aparece cuando ya vas a verlo
      const c = CIUDADANOS.find(q => q.id === 'nico'), datos = this.al.modelo(c.modelo); if (!datos || this._h('nico')) return;
      this.nico = this.gente.poner({ ...c, datos, x: ESCONDITE.x, z: ESCONDITE.z, mira: [178, 188], papel: 'quieto', sitios: [], casa: null, trasnocha: true, favor: true }); return;
    }
    const h = this.nico; if (!this.gente.lista.includes(h)) { this.nico = null; return; }
    const malo = enemigos.some(e => atento(e) && dist(e.pos, h) < 11); h.tMiedo = malo ? 2.2 : Math.max(0, (h.tMiedo || 0) - dt); const miedo = h.tMiedo > 0;
    if (miedo && !h.miedo && h.guia) this.al.dice(h, '¡Ay, ay, ay! ¡Yo no he visto nada!'); h.miedo = miedo;
    if (!h.guia) return;
    if (!miedo && dist(h, pos) > 42) { this.gente.guiar(h, null); h.puesto = { x: h.x, z: h.z }; this.al.aviso('Nico se ha quedado atrás', 2.6); return; }
    const b = this._h('benito') || { x: -8.4, z: 166.6 }; if (dist(h, b) < 9) { this.gente.guiar(h, null); this.nico = null; this.gente.quitar('nico'); this.audio.sello(); this.al.avance('benito', 0); this.al.poblar(); }
  }

  // Lope espera junto a su carreta y anda delante de la burra
  _lope() {
    if (!this._en('lope')) { // ha llegado: vuelve a ser uno más
      const h = this.lope; this.lope = null; if (!h || !this.gente.lista.includes(h)) return;
      const c = CIUDADANOS.find(q => q.id === 'lope'); this.gente.guiar(h, null); h.favor = h.miedo = false; h.sitios = c.sitios; h.casa = c.casa; h.papel = 'paseo'; h.puesto = null; h.trasnocha = false; h.tEstado = 25; return;
    }
    if (!this.lope || !this.gente.lista.includes(this.lope)) {
      const c = CIUDADANOS.find(q => q.id === 'lope'), datos = this.al.modelo(c.modelo); if (!datos || this._h('lope') || !this.junto) return;
      this.lope = this.gente.poner({ ...c, datos, x: this.junto.x, z: this.junto.z, papel: 'quieto', sitios: [], casa: null, trasnocha: true, favor: true }); this.gente.guiar(this.lope, this.junto, { cerca: 0.8, vel: 5.5 });
    }
    if (dist(this.lope, this.junto) > 40) { this.lope.x = this.junto.x; this.lope.z = this.junto.z; this.gente.guiar(this.lope, this.junto, { cerca: 0.8, vel: 5.5 }); }
    this.lope.miedo = !!(this.reto && this.reto.k === 'lope' && this.reto.parada === 'asalto');
  }

  destruir() {
    this._quitarCerdos(); if (this.carro.burro) this.carro.burro.quitar(); this.scene.remove(this.grupo);
    this.grupo.traverse(o => { if (o.isSprite) o.material.dispose(); else if (o.geometry) o.geometry.dispose(); }); for (const m of this._mats) m.dispose(); this.texB.dispose(); for (const t of Object.values(this.tex)) t.dispose();
  }
}
const V_ = (vfx, q, y) => vfx.emitir(q.x, y + 0.6, q.z, { n: 34, color: '#e8cfa0', vel: 3, subida: 1.6, vida: 0.9, tam: 0.3 });
