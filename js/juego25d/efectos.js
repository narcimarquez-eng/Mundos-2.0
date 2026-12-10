// Efectos visuales ligeros del juego 2.5D: polvo, chispas, salpicaduras, ondas de choque y monedas que saltan.
import * as THREE from 'three';

const GEO_PART = new THREE.IcosahedronGeometry(1, 0);
const GEO_ANILLO = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
export const GEO_MONEDA = new THREE.CylinderGeometry(0.48, 0.48, 0.12, 22).rotateX(Math.PI / 2);
export const MAT_MONEDA = new THREE.MeshStandardMaterial({ color: '#f1c40f', metalness: 0.8, roughness: 0.3, emissive: '#f1c40f', emissiveIntensity: 0.25 });

export class Efectos {
  constructor(scene) {
    this.grupo = new THREE.Group(); this.grupo.name = 'efectos';
    scene.add(this.grupo);
    this.vivos = [];
    this.mats = new Map();
  }
  _mat(color, aditivo) {
    const k = color + (aditivo ? '+' : '');
    if (!this.mats.has(k)) this.mats.set(k, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending }));
    return this.mats.get(k);
  }
  _part(x, y, z, o) {
    if (this.vivos.length > 260) return;
    const mat = this._mat(o.color, o.aditivo).clone();
    const m = new THREE.Mesh(o.geo || GEO_PART, mat);
    m.position.set(x, y, z); m.scale.setScalar(o.tam);
    if (o.rot) m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    this.grupo.add(m);
    this.vivos.push({ m, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, vida: o.vida, t: 0, tam0: o.tam, crece: o.crece || 0, opac: o.opac == null ? 0.85 : o.opac, giro: o.giro || 0 });
  }
  polvo(x, y, z, n, color, fuerza) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, v = (fuerza || 2) * (0.4 + Math.random());
      this._part(x + (Math.random() - 0.5) * 0.6, y + 0.15, z + (Math.random() - 0.5) * 0.6, { color: color || '#d8c8a8', tam: 0.16 + Math.random() * 0.14,
        vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6, vy: 0.6 + Math.random() * 1.6, g: -2, vida: 0.45 + Math.random() * 0.35, crece: 1.6, opac: 0.55 });
    }
  }
  chispas(x, y, z, color, n) {
    for (let k = 0; k < (n || 10); k++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, v = 2.5 + Math.random() * 3;
      this._part(x, y, z, { color: color || '#fff2a0', aditivo: true, tam: 0.07 + Math.random() * 0.06, vx: Math.cos(a) * Math.cos(b) * v,
        vy: Math.sin(b) * v + 1.5, vz: Math.sin(a) * Math.cos(b) * v, g: 6, vida: 0.35 + Math.random() * 0.25, opac: 1, rot: true });
    }
  }
  salpicadura(x, y, z) {
    for (let k = 0; k < 26; k++) {
      const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 3;
      this._part(x, y, z, { color: '#e6f6ff', tam: 0.1 + Math.random() * 0.12, vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6, vy: 4 + Math.random() * 6,
        g: 18, vida: 0.7 + Math.random() * 0.4, opac: 0.9 });
    }
    this.onda(x, y + 0.05, z, '#ffffff', 2.8);
  }
  onda(x, y, z, color, radio) {
    const mat = this._mat(color || '#ffffff').clone();
    const m = new THREE.Mesh(GEO_ANILLO, mat); m.position.set(x, y, z); m.scale.setScalar(0.3);
    this.grupo.add(m);
    this.vivos.push({ m, onda: true, radio: radio || 3, vida: 0.45, t: 0, opac: 0.8 });
  }
  // Moneda que sale de un bloque: sube girando y desaparece con chispas
  monedaSalta(x, y, z) {
    const m = new THREE.Mesh(GEO_MONEDA, MAT_MONEDA); m.position.set(x, y, z);
    this.grupo.add(m);
    this.vivos.push({ m, moneda: true, vy: 9, g: 26, vida: 0.5, t: 0, x, z });
  }
  actualizar(dt) {
    for (let i = this.vivos.length - 1; i >= 0; i--) {
      const p = this.vivos[i];
      p.t += dt;
      const u = p.t / p.vida;
      if (u >= 1) {
        if (p.moneda) this.chispas(p.m.position.x, p.m.position.y, p.m.position.z, '#ffe27a', 8);
        this.grupo.remove(p.m); if (!p.moneda) p.m.material.dispose(); this.vivos.splice(i, 1); continue;
      }
      if (p.onda) { p.m.scale.setScalar(0.3 + p.radio * Math.sqrt(u)); p.m.material.opacity = p.opac * (1 - u); continue; }
      if (p.moneda) { p.vy -= p.g * dt; p.m.position.y += p.vy * dt; p.m.rotation.y += dt * 18; continue; }
      p.vy -= p.g * dt;
      p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.m.scale.setScalar(p.tam0 * (1 + p.crece * u) * (p.crece ? 1 : 1 - u * 0.6));
      p.m.material.opacity = p.opac * (1 - u);
    }
  }
}
