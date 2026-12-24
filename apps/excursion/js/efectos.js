// Lo que brilla: huellas del rastro, montones de tierra, huesos dorados, chispas y fuegos artificiales.
import * as THREE from 'three';

const MAX_HUELLAS = 24, MAX_CHISPAS = 900;

function dibujoHuella() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff';
  for (const [x, y, rx, ry] of [[32, 42, 14, 11], [13, 27, 6, 8], [25, 15, 6, 9], [39, 15, 6, 9], [51, 27, 6, 8]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dibujoPunto() {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c);
}
export function crearHueso() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: 0.45, roughness: 0.3, emissive: '#b06a00', emissiveIntensity: 0.55 });
  const palo = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 14), m); palo.rotation.z = Math.PI / 2; g.add(palo);
  for (const x of [-0.2, 0.2]) for (const y of [-0.06, 0.06]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), m); b.position.set(x, y, 0); g.add(b); }
  return g;
}

export class Efectos {
  constructor(scene, alturaEn) {
    this.scene = scene; this.alturaEn = alturaEn; this.rastro = []; this.tRastro = 0; this.montones = new Map(); this.volando = []; this.t = 0; this.sig = 0; this.cohetes = 0;
    const plano = new THREE.PlaneGeometry(0.72, 0.72); plano.rotateX(-Math.PI / 2); plano.rotateY(Math.PI);
    this.huellas = new THREE.InstancedMesh(plano, new THREE.MeshBasicMaterial({ map: dibujoHuella(), color: '#ffd84a', transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }), MAX_HUELLAS);
    this.huellas.frustumCulled = false; this.huellas.renderOrder = 5; this.huellas.userData.sinRecorte = true; scene.add(this.huellas);
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(MAX_CHISPAS * 3).fill(-999); this.col = new Float32Array(MAX_CHISPAS * 3); this.ch = Array.from({ length: MAX_CHISPAS }, () => ({ v: new THREE.Vector3(), t: 0, dura: 1, g: 4, c: new THREE.Color() }));
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.puntos = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, map: dibujoPunto(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    this.puntos.frustumCulled = false; this.puntos.userData.sinRecorte = true; scene.add(this.puntos);
    this._o = new THREE.Object3D(); this._pintar();
  }

  marcar(lista, seg = 9) { this.rastro = lista.slice(0, MAX_HUELLAS); this.tRastro = this.duraRastro = seg; }
  _pintar() {
    const o = this._o, viva = this.duraRastro ? Math.min(1, this.tRastro / 1.2) : 0, sale = (this.duraRastro - this.tRastro) * 14;
    for (let i = 0; i < MAX_HUELLAS; i++) {
      const h = this.rastro[i], k = h && this.tRastro > 0 ? viva * Math.min(1, Math.max(0, sale - i)) * (1 + 0.22 * Math.sin(this.t * 6 - i * 0.8)) : 0;
      if (h) { o.position.set(h.x, this.alturaEn(h.x, h.z) + 0.12, h.z); o.rotation.y = h.rumbo; }
      o.scale.setScalar(Math.max(k, 0.0001)); o.updateMatrix(); this.huellas.setMatrixAt(i, o.matrix);
    }
    this.huellas.instanceMatrix.needsUpdate = true;
  }

  // Montón de tierra removida con el hueso dentro
  monton(i, x, z) {
    const g = new THREE.Group(), tierra = new THREE.MeshStandardMaterial({ color: '#6b4526', roughness: 1 }), geo = new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const r = 1 + 0.12 * Math.sin(p.getX(k) * 13 + i) * Math.cos(p.getZ(k) * 11); p.setXYZ(k, p.getX(k) * r, p.getY(k) * 0.42 * r, p.getZ(k) * r); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, tierra); m.receiveShadow = m.castShadow = true; g.add(m);
    const h = crearHueso(); h.position.y = 0.24; h.rotation.set(0.3, i, 0.5); h.scale.setScalar(0.8); g.add(h);
    g.position.set(x, this.alturaEn(x, z) - 0.03, z); g.userData.hueso = h; this.scene.add(g); this.montones.set(i, g);
  }
  sacar(i) { const g = this.montones.get(i); if (!g) return; this.montones.delete(i); const h = g.userData.hueso; this.scene.attach(h); h.scale.setScalar(1.3); this.volando.push({ o: h, t: 0, y: h.position.y }); g.children[0].scale.y = 0.35; }

  chispas(x, y, z, { n = 30, color = '#ffd84a', vel = 3, dura = 1, g = 4 } = {}) {
    for (let k = 0; k < n; k++) {
      const i = this.sig = (this.sig + 1) % MAX_CHISPAS, c = this.ch[i], u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), f = vel * (0.6 + Math.random() * 0.4);
      c.v.set(r * Math.cos(a) * f, u * f + (g > 3 ? vel * 0.6 : 0), r * Math.sin(a) * f); c.t = c.dura = dura * (0.7 + Math.random() * 0.5); c.g = g; c.c.set(color); this.pos.set([x, y, z], i * 3);
    }
  }
  fiesta(x, z, seg = 25) { this.cohetes = seg; this.tCohete = 0; this.lugar = { x, z }; }

  actualizar(dt) {
    this.t += dt; if (this.tRastro > 0 || this._habia) { this._habia = this.tRastro > 0; this.tRastro = Math.max(0, this.tRastro - dt); this._pintar(); }
    for (const v of this.volando) { v.t += dt; v.o.position.y = v.y + 0.3 + Math.min(1, v.t * 1.6) * 1.1; v.o.rotation.set(0, v.t * 5, 0.4); if (v.t > 2.2) v.o.scale.setScalar(Math.max(0.001, 1.3 * (1 - (v.t - 2.2) * 3))); }
    this.volando = this.volando.filter(v => { if (v.t < 2.55) return true; v.o.removeFromParent(); return false; });
    let reventon = false;
    if (this.cohetes > 0 && (this.cohetes -= dt, this.tCohete -= dt) <= 0) {
      this.tCohete = 0.7 + Math.random() * 0.7; const c = ['#ff5a4f', '#ffd84a', '#6ee06a', '#5ac8ff', '#d68bff'][Math.floor(Math.random() * 5)], x = this.lugar.x + (Math.random() - 0.5) * 46, z = this.lugar.z - 34 + Math.random() * 14;
      this.chispas(x, this.alturaEn(this.lugar.x, this.lugar.z) + 11 + Math.random() * 9, z, { n: 90, color: c, vel: 8, dura: 1.7, g: 2.2 }); reventon = true;
    }
    for (let i = 0; i < MAX_CHISPAS; i++) {
      const c = this.ch[i]; if (c.t <= 0) continue; c.t -= dt; const k = i * 3; if (c.t <= 0) { this.pos[k + 1] = -999; continue; }
      c.v.y -= c.g * dt; c.v.multiplyScalar(1 - 0.9 * dt); this.pos[k] += c.v.x * dt; this.pos[k + 1] += c.v.y * dt; this.pos[k + 2] += c.v.z * dt;
      const b = Math.min(1, c.t / c.dura * 1.6); this.col[k] = c.c.r * b; this.col[k + 1] = c.c.g * b; this.col[k + 2] = c.c.b * b;
    }
    this.puntos.geometry.attributes.position.needsUpdate = this.puntos.geometry.attributes.color.needsUpdate = true;
    return reventon;
  }
}
