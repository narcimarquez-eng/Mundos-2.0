// Lo que no trae el mapa: la tabla, las rampas, las barandillas, los muñecos, los huesos, las balizas y la meta.
import * as THREE from 'three';
import { crearHueso } from '../../excursion/js/efectos.js';
import { ALTO_BARANDA, ANCHO, BARANDAS, HUESOS, META, MUNECOS, RAMPAS, TRAZA, enPista } from './pista.js';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const malla = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

// Un monopatín de nieve: tabla con las puntas levantadas y dos esquís en lugar de ruedas. Apoya en y = 0 y mira a +z
export function crearTabla() {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 64; c.height = 256; const d = c.getContext('2d');
  d.fillStyle = '#e8403a'; d.fillRect(0, 0, 64, 256); d.fillStyle = '#ffc53d'; for (let y = -64; y < 256; y += 64) { d.beginPath(); d.moveTo(0, y + 40); d.lineTo(32, y); d.lineTo(64, y + 40); d.lineTo(64, y + 62); d.lineTo(32, y + 22); d.lineTo(0, y + 62); d.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const f = new THREE.Shape(), a = 0.21, l = 0.62; f.moveTo(-a, -l + a); f.absarc(0, -l + a, a, Math.PI, Math.PI * 2); f.lineTo(a, l - a); f.absarc(0, l - a, a, 0, Math.PI); f.closePath();
  const geo = new THREE.ExtrudeGeometry(f, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 18, steps: 1 }); geo.rotateX(Math.PI / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), e = Math.max(0, Math.abs(z) - 0.36); uv.setXY(i, p.getX(i) / a / 2 + 0.5, z / l / 2 + 0.5); p.setY(i, p.getY(i) + e * e * 1.7); } geo.computeVertexNormals();
  g.add(malla(geo, mat('#fff', { map: t, roughness: 0.5 }), 0, 0.2, 0));
  const azul = mat('#2b6fb8', { roughness: 0.35 }), gris = mat('#8d99a6', { metalness: 0.6, roughness: 0.35 });
  for (const x of [-0.13, 0.13]) { g.add(malla(new THREE.BoxGeometry(0.09, 0.025, 1.1), azul, x, 0.015, 0)); const punta = malla(new THREE.BoxGeometry(0.09, 0.025, 0.2), azul, x, 0.05, 0.62); punta.rotation.x = -0.4; g.add(punta); for (const z of [-0.3, 0.3]) g.add(malla(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 10), gris, x, 0.09, z)); }
  return g;
}

function crearMuneco(i) {
  const g = new THREE.Group(), nieve = mat('#f7fbff', { roughness: 0.95 }), negro = mat('#22262b'), bufanda = mat(['#d8262c', '#2f7d4f', '#2b6fb8', '#8a4fb0'][i % 4], { roughness: 0.95 });
  for (const [r, y] of [[0.5, 0.42], [0.36, 1.05], [0.26, 1.52]]) g.add(malla(new THREE.SphereGeometry(r, 24, 18), nieve, 0, y, 0));
  const b = malla(new THREE.TorusGeometry(0.24, 0.065, 10, 24), bufanda, 0, 1.31, 0); b.rotation.x = Math.PI / 2; g.add(b);
  const n = malla(new THREE.ConeGeometry(0.05, 0.28, 12), mat('#f08a1c'), 0, 1.52, -0.36); n.rotation.x = -Math.PI / 2; g.add(n);
  for (const x of [-0.09, 0.09]) g.add(malla(new THREE.SphereGeometry(0.035, 10, 8), negro, x, 1.6, -0.23));
  for (const y of [0.95, 1.12]) g.add(malla(new THREE.SphereGeometry(0.035, 10, 8), negro, 0, y, y > 1 ? -0.36 : -0.35));
  g.add(malla(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 24), negro, 0, 1.73, 0), malla(new THREE.CylinderGeometry(0.17, 0.18, 0.26, 24), negro, 0, 1.87, 0)); return g;
}
function letrero(texto) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const d = c.getContext('2d'); d.fillStyle = '#e8403a'; d.fillRect(0, 0, 1024, 160);
  d.fillStyle = '#fffdf4'; d.font = '800 112px "Baloo 2", Nunito, system-ui, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText(texto, 512, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Decorado {
  constructor(scene, altura) {
    this.g = new THREE.Group(); this.g.name = 'pista'; scene.add(this.g); this.altura = altura; this.t = 0;
    this._nievePisada(); this._bolas();
    for (const r of RAMPAS) this._rampa(r); for (const b of BARANDAS) this._baranda(b); this._balizas(); this._arco(20, 'SALIDA'); this._arco(META, 'META');
    this.munecos = MUNECOS.map((m, i) => { const o = crearMuneco(i); this._poner(o, m.s, m.u); return o; });
    this.huesos = HUESOS.map(h => { const o = crearHueso(); o.scale.setScalar(1.7); this._poner(o, h.s, h.u, h.alt); return o; });
  }
  _suelo(s, u) { const p = enPista(s, u); return { ...p, y: this.altura(p.x, p.z) }; }
  _poner(o, s, u, alto = 0) { const p = this._suelo(s, u); o.position.set(p.x, p.y + alto, p.z); o.rotation.y = p.rumbo; this.g.add(o); return p; }

  // La pista: nieve pisada con surcos, un pelo por encima del terreno
  _nievePisada() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const d = c.getContext('2d'); d.fillStyle = '#cfe3f4'; d.fillRect(0, 0, 256, 64);
    for (let x = 0; x < 256; x += 8) { d.fillStyle = '#e9f4fd'; d.fillRect(x, 0, 4, 64); d.fillStyle = '#b4cfe6'; d.fillRect(x + 6, 0, 2, 64); }
    for (let i = 0; i < 260; i++) { d.fillStyle = i % 2 ? 'rgba(255,255,255,0.4)' : 'rgba(150,185,215,0.25)'; d.fillRect(Math.random() * 256, Math.random() * 64, 3, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    const pos = [], uv = [], col = [], idx = [], M = 10; let n = 0;
    for (let s = 0; s < TRAZA.length - 1; s += 2, n++) for (let k = 0; k <= M; k++) {
      const u = (k / M * 2 - 1) * (ANCHO + 0.4), p = this._suelo(s, u); pos.push(p.x, p.y + 0.05, p.z); uv.push(u / 5, s / 5); col.push(1, 1, 1, k === 0 || k === M || n === 0 ? 0 : 1);
      if (n && k < M) { const a = n * (M + 1) + k, b = a - M - 1; idx.push(b, b + 1, a, a, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((_, i) => idx[i - i % 3 + [0, 2, 1][i % 3]])); g.computeVertexNormals(); }
    const o = new THREE.Mesh(g, mat('#fff', { map: t, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.receiveShadow = true; o.renderOrder = -1; this.g.add(o);
  }
  // Pellas de nieve que saltan al caer, al derrapar y al romper un muñeco
  _bolas() {
    this.pellas = Array.from({ length: 160 }, () => ({ t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0.1 })); this.sig = 0; this._m = new THREE.Matrix4();
    this.bolas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat('#f4faff', { roughness: 0.95 }), this.pellas.length); this.bolas.frustumCulled = false; this.bolas.userData.sinRecorte = true; this.g.add(this.bolas); this._pellas(0);
  }
  salpicar(p, n, vel, r = 0.08) { for (let i = 0; i < n; i++) { const b = this.pellas[this.sig = (this.sig + 1) % this.pellas.length], a = Math.random() * Math.PI * 2, f = vel * (0.4 + Math.random() * 0.6); b.p.copy(p); b.v.set(Math.cos(a) * f, vel * (0.4 + Math.random() * 0.7), Math.sin(a) * f); b.t = 0.5 + Math.random() * 0.5; b.r = r * (0.5 + Math.random()); } }
  _pellas(dt) { this.pellas.forEach((b, i) => { b.t = Math.max(0, b.t - dt); if (b.t) { b.v.y -= 12 * dt; b.p.addScaledVector(b.v, dt); } const k = b.t ? b.r * Math.min(1, b.t * 4) : 0; this.bolas.setMatrixAt(i, this._m.makeScale(k, k, k).setPosition(b.p)); }); this.bolas.instanceMatrix.needsUpdate = true; }

  // Cuña de tablones que sigue la pista: la misma curva que usa la física
  _rampa(r) {
    const N = 12, pos = [], idx = [], col = [], tabla = new THREE.Color('#c98f4e'), oscura = new THREE.Color('#a56d35'), roja = new THREE.Color('#e8403a');
    for (let i = 0; i <= N; i++) {
      const s = r.s + r.largo * i / N, y = r.alto * (i / N) ** 1.5;
      for (const [l, alto] of [[-1, 0], [-1, 1], [1, 1], [1, 0]]) { const p = this._suelo(s, r.u + l * r.ancho / 2); pos.push(p.x, p.y + (alto ? y + 0.03 : -0.6), p.z); const c = !alto ? oscura : i >= N - 1 ? roja : i % 2 ? tabla : oscura; col.push(c.r, c.g, c.b); }
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 4; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const f = N * 4; idx.push(f, f + 1, f + 3, f + 3, f + 1, f + 2);
    let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo = geo.toNonIndexed(); geo.computeVertexNormals();
    this.g.add(malla(geo, mat('#fff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 })));
  }
  _baranda(b) {
    const pts = []; for (let s = b.s; s <= b.s + b.largo; s += 2) { const p = this._suelo(s, b.u); pts.push(new THREE.Vector3(p.x, p.y + ALTO_BARANDA - 0.07, p.z)); if ((s - b.s) % 4 === 0) this.g.add(malla(new THREE.CylinderGeometry(0.045, 0.045, ALTO_BARANDA, 10), mat('#5c6670', { metalness: 0.5 }), p.x, p.y + ALTO_BARANDA / 2 - 0.08, p.z)); }
    this.g.add(malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.075, 12), mat('#ffb52e', { metalness: 0.4, roughness: 0.3 })));
  }
  _balizas() {
    const lista = []; for (let s = 30; s < META + 20; s += 14) for (const l of [-1, 1]) lista.push(this._suelo(s, l * (ANCHO + 0.5)));
    const palo = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), mat('#fff'), lista.length), punta = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 10), mat('#fff'), lista.length), m = new THREE.Matrix4();
    lista.forEach((p, i) => { palo.setMatrixAt(i, m.makeTranslation(p.x, p.y + 0.75, p.z)); palo.setColorAt(i, new THREE.Color('#59402b')); punta.setMatrixAt(i, m.makeTranslation(p.x, p.y + 1.45, p.z)); punta.setColorAt(i, new THREE.Color(i % 2 ? '#e8403a' : '#2b6fb8')); });
    for (const o of [palo, punta]) { o.castShadow = true; o.frustumCulled = false; o.userData.sinRecorte = true; this.g.add(o); }
  }
  _arco(s, texto) {
    const g = new THREE.Group(), madera = mat('#8a5a32', { roughness: 0.9 }), l = ANCHO + 0.8;
    for (const x of [-l, l]) g.add(malla(new THREE.CylinderGeometry(0.2, 0.24, 6, 14), madera, x, 2.6, 0));
    g.add(malla(new THREE.BoxGeometry(l * 2 + 1, 1.7, 0.12), mat('#c5342f'), 0, 5.3, 0));
    const c = malla(new THREE.PlaneGeometry(10.5, 1.64), new THREE.MeshBasicMaterial({ map: letrero(texto), toneMapped: false }), 0, 5.3, -0.08); c.rotation.y = Math.PI; c.castShadow = false; g.add(c); this._poner(g, s, 0);
  }

  reiniciar() { for (const o of [...this.munecos, ...this.huesos]) o.visible = true; }
  actualizar(dt) { this.t += dt; this._pellas(dt); for (const h of this.huesos) if (h.visible) h.rotation.y = this.t * 2.6; }
}
