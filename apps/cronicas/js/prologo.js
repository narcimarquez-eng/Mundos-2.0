// El prólogo del héroe elegido, en marcha: sus marcas (estelas, huellas, bultos, luces, la esquirla) y sus peleas.
// Qué pasa en cada uno y con qué reglas avanza, en origenes.js. G: el juego (ModoAventura).
import * as THREE from 'three';
import { ORIGENES, PUERTA, pasoPrologo, marcasVivas, tocarMarca, avanzarPrologo } from './origenes.js';

const E_ = '<span class="av-tecla">E</span> ', CERCA = 2.6;

export class Prologo {
  constructor(G) { this.G = G; this.grupo = new THREE.Group(); this.grupo.name = 'aventura-prologo'; G.scene.add(this.grupo); this.marcas = []; this.vivos = []; this.decorado = new THREE.Group(); this.solidos = []; G.scene.add(this.decorado); this.t = 0; }

  // Al empezar, al retomar la partida y tras caer: lo del paso en curso, otra vez en su sitio
  sincronizar() { this._quitarMarcas(); this.vivos.length = 0; this._paso = null; this._t = 0; this._fin = 0; this.acabada = false; this._decorar(); }

  // Lo que hay alrededor mientras dura (tumbas, tiendas): se queda puesto hasta volver a empezar
  _decorar() {
    const G = this.G, p = G.partida, O = p && p.prologo && ORIGENES[p.heroe]; if (O === this._de) return; this._de = O;
    vaciar(this.decorado); this.solidos.length = 0; if (!O) return;
    for (const [que, x, z, giro] of O.decorado || []) { const g = que === 'tumba' ? estela(giro) : que === 'tienda' ? tienda(giro) : estaca(); g.position.set(x, G.E.alturaEn(G.esc, x, z), z); g.rotation.y = giro; this.decorado.add(g); this.solidos.push([x, z, { tumba: 0.7, tienda: 1.9, estaca: 0.35 }[que]]); }
  }

  _quitarMarcas() {
    vaciar(this.grupo); this.marcas.length = 0;
  }

  _empezar(x) {
    const G = this.G, alto = (a, b) => G.E.alturaEn(G.esc, a, b); this._paso = x; this._quitarMarcas(); this.vivos.length = 0; this.acabada = false;
    if (x.sitios) x.sitios.forEach(([mx, mz], i) => {
      const y = alto(mx, mz), m = { i, x: mx, z: mz, y, ...malla(x.clase || 'esquirla', x.colores && x.colores[i], i) };
      m.g.position.set(mx, y, mz); this.grupo.add(m.g); this.marcas.push(m);
    });
    if (x.enemigos) {
      for (const [tipo, dx, dz, modelo] of x.enemigos) {
        const ex = x.en[0] + dx, ez = x.en[1] + dz, e = G.enemigos.crear(tipo, ex, ez, { modelo }), p = G.jugador.pos;
        if (x.sigilo) { e.distraido = true; e.yaw = Math.atan2(ex - p.x, ez - p.z); e.modelo.rotation.y = e.yaw; } else { e.estado = 'persigue'; e.tEstado = 0; }
        if (!x.sigilo) G.vfx.emitir(ex, e.pos.y + 1, ez, { n: 26, color: '#d8b48a', vel: 2.6, subida: 1.2, vida: 0.8, tam: 0.35 });
        this.vivos.push(e);
      }
      if (x.dicho) G.hud.aviso(x.dicho, 4.5);
    }
  }

  interactuable(pos) {
    const p = this.G.partida, x = p && pasoPrologo(p); if (!x || x !== this._paso) return null;
    if (x.tipo === 'habla') { const h = this._quien(x.a); return h && Math.hypot(h.x - pos.x, h.z - pos.z) < 3.2 ? { tipo: 'prologo', h, texto: `${E_}Hablar con ${h.nombre.split(',')[0]}` } : null; }
    if (!x.sitios) return null;
    const i = marcasVivas(p).find(k => Math.hypot(x.sitios[k][0] - pos.x, x.sitios[k][1] - pos.z) < CERCA);
    return i == null ? null : { tipo: 'prologo', i, texto: E_ + x.accion };
  }

  _quien(id) { return this.G.gente.lista.find(h => h.id === id) || null; }

  usar({ i, h }) {
    const G = this.G, p = G.partida, x = pasoPrologo(p); if (h) { this._hablar(h, x); return; }
    const m = this.marcas[i], fin = tocarMarca(p, i);
    G.audio.cristal(i % 5); G.vfx.emitir(m.x, m.y + 0.9, m.z, { n: 34, color: m.color, vel: 2.4, subida: 2, vida: 1, tam: 0.24 });
    if (x.dichos) G.hud.aviso(x.dichos[i], 4.6);
    this._tenue(m);
    if (x.tipo === 'esquirla') { G.audio.sello(); m.g.visible = false; G.guardar(); G._escena(ORIGENES[p.heroe].esquirla, () => G.aprenderYa()); } else if (fin) { this._espera = 2.6; G.guardar(); }
  }
  // Una conversación de la historia: su escena, y el paso siguiente
  _hablar(h, x) {
    const G = this.G; G.gente.hablar(h, 6, true);
    G._escena(x.escena, () => { avanzarPrologo(G.partida); this._espera = 0; G.guardar(); });
  }
  _tenue(m) { m.hecha = true; if (m.brillo) m.brillo.visible = false; if (m.recoge) m.g.visible = false; }

  destino(J) {
    const p = this.G.partida, x = pasoPrologo(p); if (!x) return null;
    if (x.tipo === 'habla') { const h = this._quien(x.a); return h && { x: h.x, z: h.z, icono: x.icono }; }
    if (x.tipo === 'bajar' || x.dentro) return this.G.cripta.el ? { ...this.G.cripta.frente(2), icono: this.G.cripta.icono } : null; // lo de dentro lo lleva la mazmorra
    const poi = x.tipo === 'puerta' ? x.poi : x.tipo === 'llegar' && this.G.R && this.G.R.puertas[0].poi; // con la historia ya en el reino, de vuelta a él
    if (poi) { const q = this.G.mundo.poi(poi); return q && { x: q.x, z: q.z, icono: '⛩' }; }
    if (x.tipo === 'llegar') return { x: PUERTA.x, z: PUERTA.z, icono: x.icono };
    if (x.sitios) { const l = marcasVivas(p).map(k => x.sitios[k]).sort((a, b) => Math.hypot(a[0] - J.x, a[1] - J.z) - Math.hypot(b[0] - J.x, b[1] - J.z))[0]; return l && { x: l[0], z: l[1], icono: x.icono }; }
    const e = this.vivos.filter(q => !q.muerto).sort((a, b) => a.pos.distanceTo(J) - b.pos.distanceTo(J))[0]; return e ? { x: e.pos.x, z: e.pos.z, icono: '⚔' } : { x: x.en[0], z: x.en[1], icono: '⚔' };
  }

  actualizar(dt) {
    const G = this.G, p = G.partida, paso = p && pasoPrologo(p), x = paso && !(paso.dentro || G.cripta.dentro) && paso; this.t += dt;
    if (!x) { if (this._paso) { this._quitarMarcas(); this._paso = null; } this._apartar(); return; }
    for (const m of this.marcas) if (m.gira && !m.hecha) { m.gira.rotation.y += dt * 1.2; m.gira.position.y = m.alto + Math.sin(this.t * 2 + m.i) * 0.09; if (Math.random() < dt * 5) G.vfx.emitir(m.x, m.y + m.alto, m.z, { color: m.color, vel: 0.4, subida: 0.7, vida: 1, tam: 0.12, dispersion: 0.5 }); }
    if (G.estado !== 'juego') return;
    if (x !== this._paso) { if ((this._espera = (this._espera || 0) - dt) > 0 && this._paso) return; this._espera = 0; this._empezar(x); } // deja leer lo último antes de seguir
    const P = G.jugador.pos;
    if (x.enemigos && this.vivos.length && this.vivos.every(e => e.muerto) && !this.acabada) { this.acabada = true; this._fin = 1.1; }
    if (this.acabada && (this._fin -= dt) <= 0) { this.acabada = false; avanzarPrologo(p); G.audio.ui(); G.guardar(); }
    else if (x.tipo === 'llegar' && !G.R && Math.hypot(P.x - PUERTA.x, P.z - PUERTA.z) < PUERTA.r && !(G._tPelea > 0)) { avanzarPrologo(p); G.guardar(); }
    this._apartar();
  }
  // Que nadie atraviese las tumbas ni las tiendas
  _apartar() {
    const P = this.G.jugador.pos, l = this._paso && this._paso.clase === 'estela' ? this.solidos.concat(this.marcas.map(m => [m.x, m.z, 0.8])) : this.solidos;
    for (const [x, z, r] of l) { const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d < r && d > 0.01) { P.x = x + dx / d * r; P.z = z + dz / d * r; } }
  }

  destruir() { this._quitarMarcas(); vaciar(this.decorado); this.G.scene.remove(this.grupo, this.decorado); }
}

function vaciar(g) { g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); g.clear(); }
const mate = (c, e) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, ...e });
const pieza = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
// Una lápida gastada, cada una con su altura y su inclinación
function estela(s, alta) {
  const g = new THREE.Group(), q = new THREE.Group(), h = alta ? 1.2 : 0.62 + Math.abs(Math.sin(s * 9)) * 0.3, w = alta ? 0.84 : 0.66, m = mate(alta ? '#6f6a5e' : '#5f5b51'), pie = mate('#4f4c43');
  pieza(g, new THREE.BoxGeometry(w + 0.26, 0.3, 0.6), pie, 0, 0.08, 0); q.position.y = 0.16; q.rotation.set(-0.04 - Math.abs(s) * 0.1, 0, alta ? 0.02 : s * 0.22); g.add(q);
  pieza(q, new THREE.BoxGeometry(w, h, 0.22), m, 0, h / 2, 0); pieza(q, new THREE.CylinderGeometry(w / 2, w / 2, 0.22, 16, 1, false, 0, Math.PI), m, 0, h, 0, Math.PI / 2, Math.PI / 2, 0); g.userData.cara = q; g.userData.alto = h;
  if (!alta) pieza(g, new THREE.DodecahedronGeometry(0.2, 0), pie, 0.5, 0.08, 0.35, s, s * 3, 0);
  return g;
}
// Tienda de campaña orca: pieles sobre tres palos
function tienda() {
  const g = new THREE.Group(), piel = mate('#5a4431', { side: THREE.DoubleSide }), palo = mate('#3c2b1c');
  pieza(g, new THREE.ConeGeometry(2, 2.7, 7, 1, true, 0.5, Math.PI * 2 - 1), piel, 0, 1.35, 0); for (let k = 0; k < 4; k++) pieza(g, new THREE.CylinderGeometry(0.05, 0.07, 3.3, 5), palo, 0, 1.6, 0, 0.62 * Math.cos(k * 1.57 + 0.4), 0, 0.62 * Math.sin(k * 1.57 + 0.4));
  pieza(g, new THREE.CircleGeometry(1.7, 14), mate('#3a2d20'), 0, 0.06, 0, -Math.PI / 2); return g;
}
function estaca() { const g = new THREE.Group(), m = mate('#3c2b1c'); for (let k = 0; k < 4; k++) pieza(g, new THREE.ConeGeometry(0.11, 1.9, 6), m, (k - 1.5) * 0.45, 0.8, 0, 0.45, 0, (k % 2 ? 1 : -1) * 0.12); return g; }

// Aspecto de cada clase de marca: { g, color, brillo, gira, alto, recoge }
export function malla(clase, color, i) {
  const g = new THREE.Group(), pon = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = q.receiveShadow = !m.transparent; g.add(q); return q; };
  const luz = (c, k = 1.6, o = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  if (clase === 'estela') {
    const e = estela(0.1, true); g.add(e); g.rotation.y = -1.2 + i * 0.9;
    const b = new THREE.Group(); b.position.set(0, 0.02, 0); for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.5 - (k % 2) * 0.16, 0.05, 0.02), luz('#ff9a4a', 1.4)); r.position.set(0, 1.12 - k * 0.2, 0.12); b.add(r); } e.userData.cara.add(b);
    return { g, color: '#ff9a4a', brillo: b };
  }
  if (clase === 'huella') {
    const b = new THREE.Group(); // pares de pisadas que se alejan
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.CircleGeometry(0.17, 12).scale(0.75, 1.5, 1), luz('#ffd27a', 1.1, 0.75)); s.rotation.set(-Math.PI / 2, 0, -0.7); s.position.set((k % 2 ? 0.24 : -0.24) + (k - 2.5) * 0.36, 0.1, (k - 2.5) * 0.36); b.add(s); }
    g.add(b); return { g, color: '#ffd27a', brillo: b };
  }
  if (clase === 'bulto') {
    const w = mate('#6b4a2c'), h = mate('#3a3632', { metalness: 0.5, roughness: 0.6 }); g.rotation.y = i * 1.1;
    pon(new THREE.BoxGeometry(1, 0.62, 0.7), w, 0, 0.33, 0); pon(new THREE.BoxGeometry(0.62, 0.42, 0.5), w, 0.12, 0.85, 0.05, 0, 0.4, 0); for (const x of [-0.34, 0.34]) pon(new THREE.BoxGeometry(0.08, 0.66, 0.74), h, x, 0.33, 0);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.03), luz('#ffcf6a', 1.6)); b.position.set(0, 0.45, 0.37); g.add(b);
    return { g, color: '#ffcf6a', brillo: b };
  }
  if (clase === 'pluma') { // clavada en el suelo, algo torcida, con su brillo
    const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.17, 0.3, 0.05, 0.86); s.quadraticCurveTo(0, 0.95, -0.04, 0.84); s.quadraticCurveTo(-0.15, 0.32, 0, 0);
    const b = new THREE.Group(), v = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), mate('#2c3550', { side: THREE.DoubleSide, emissive: '#4a78c8', emissiveIntensity: 0.55 })), c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 1.02, 5), mate('#e8e2d0')); c.position.y = 0.4; v.castShadow = true;
    b.add(v, c, new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8).translate(0, 0.5, 0), luz('#8fc0ff', 0.4, 0.3))); b.rotation.set(0.2, i * 1.9, 0.24); b.position.y = 0.04; g.add(b);
    return { g, color: '#8fc0ff', brillo: b };
  }
  // luces de color y la esquirla del Sello
  const c = color || '#ffe6a8', es = clase === 'esquirla', geo = es ? new THREE.OctahedronGeometry(0.26, 0).scale(0.6, 1.7, 0.45) : new THREE.IcosahedronGeometry(0.3, 0), gira = new THREE.Group(), alto = es ? 1.05 : 1.2;
  gira.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.3, roughness: 0.15 })), new THREE.Mesh(new THREE.SphereGeometry(es ? 0.7 : 0.6, 14, 10), luz(c, 0.5, 0.35)));
  g.add(gira); return { g, color: c, gira, alto, recoge: true };
}
