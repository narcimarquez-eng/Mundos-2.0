// Efectos visuales ligeros del juego 2.5D: polvo, chispas, salpicaduras, ondas de choque y monedas que saltan.
import * as THREE from 'three';
import { geoMoneda, matMoneda } from '../piezas-juego.js';

const GEO_PART = new THREE.IcosahedronGeometry(1, 0);
const GEO_ANILLO = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
export const GEO_MONEDA = geoMoneda().clone().scale(0.8, 0.8, 0.8); // las mismas monedas que las del nivel
export const MAT_MONEDA = matMoneda('#f1c40f');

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
  // Nubecillas: sprites suaves
  _nube(x, y, z, o) {
    if (this.vivos.length > 260) return;
    if (!this.texNube) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const k = cv.getContext('2d');
      for (const [a, b, r] of [[32, 34, 26], [22, 38, 18], [42, 38, 18], [32, 24, 18]]) { const g = k.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); }
      this.texNube = new THREE.CanvasTexture(cv);
    }
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texNube, color: o.color, transparent: true, depthWrite: false, rotation: Math.random() * 6 }));
    m.position.set(x, y, z); m.scale.setScalar(o.tam); this.grupo.add(m);
    this.vivos.push(Object.assign({ m, t: 0, tam0: o.tam, giro: 0 }, o));
  }
  polvo(x, y, z, n, color, fuerza) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, v = (fuerza || 2) * (0.4 + Math.random());
      this._nube(x + (Math.random() - 0.5) * 0.6, y + 0.25, z + (Math.random() - 0.5) * 0.6, { color: color || '#d8c8a8', tam: 0.55 + Math.random() * 0.45,
        vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6, vy: 0.6 + Math.random() * 1.6, g: -1, vida: 0.45 + Math.random() * 0.35, crece: 1.3, opac: 0.8 });
    }
  }
  chispas(x, y, z, color, n) {
    for (let k = 0; k < (n || 10); k++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, v = 2.5 + Math.random() * 3;
      this._part(x, y, z, { color: color || '#fff2a0', aditivo: true, tam: 0.07 + Math.random() * 0.06, vx: Math.cos(a) * Math.cos(b) * v,
        vy: Math.sin(b) * v + 1.5, vz: Math.sin(a) * Math.cos(b) * v, g: 6, vida: 0.35 + Math.random() * 0.25, opac: 1, rot: true });
    }
  }
  // fuerza: 1 caída fuerte … 0,4 entrar o salir del agua con suavidad
  salpicadura(x, y, z, fuerza) {
    const f = fuerza == null ? 1 : fuerza;
    for (let k = 0; k < Math.round(26 * f); k++) {
      const a = Math.random() * Math.PI * 2, v = (1 + Math.random() * 3) * (0.6 + f * 0.4);
      this._part(x, y, z, { color: '#e6f6ff', tam: 0.1 + Math.random() * 0.12, vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6, vy: (4 + Math.random() * 6) * (0.5 + f * 0.5),
        g: 18, vida: 0.7 + Math.random() * 0.4, opac: 0.9 });
    }
    this.onda(x, y + 0.05, z, '#ffffff', 1.4 + 1.4 * f);
  }
  // Burbujas que suben hasta la superficie (yMax) y se deshacen
  burbujas(x, y, z, yMax, n) {
    for (let k = 0; k < (n || 3); k++) {
      const vy = 1.6 + Math.random() * 1.2, vida = Math.max(0.15, Math.min(1.6, (yMax - y) / (vy + 0.6)));
      this._part(x + (Math.random() - 0.5) * 0.3, y + Math.random() * 0.2, z + (Math.random() - 0.5) * 0.3, { color: '#d9f4ff', tam: 0.05 + Math.random() * 0.07,
        vx: (Math.random() - 0.5) * 0.4, vy, vz: 0, g: -0.8, vida, opac: 0.75, crece: 0.4 });
    }
  }
  // ¡! sobre un enemigo que va a atacar
  signo(x, y, z) {
    if (!this.texSigno) {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 96; const k = cv.getContext('2d');
      k.font = '900 92px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineWidth = 12; k.strokeStyle = '#5a1206'; k.fillStyle = '#ffd23a'; k.lineJoin = 'round';
      k.strokeText('!', 32, 52); k.fillText('!', 32, 52); this.texSigno = new THREE.CanvasTexture(cv); this.texSigno.colorSpace = THREE.SRGBColorSpace;
    }
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texSigno, transparent: true, depthTest: false, toneMapped: false })); m.position.set(x, y, z); m.renderOrder = 9;
    this.grupo.add(m); this.vivos.push({ m, signo: true, vida: 0.65, t: 0, y });
  }
  // Estallido de fuegos artificiales
  fuego(x, y, z, color) {
    for (let k = 0; k < 34; k++) {
      const a = k * 2.399, b = Math.acos(1 - 2 * (k + 0.5) / 34), v = 5.5 + Math.random() * 1.5;
      this._part(x, y, z, { color: k % 4 ? color : '#ffffff', aditivo: true, tam: 0.12, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v, vz: Math.sin(b) * Math.sin(a) * v, g: 4.5, vida: 0.9 + Math.random() * 0.5, opac: 1 });
    }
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
      if (p.signo) { const e = Math.min(1, u * 5); p.m.scale.set(0.9 * e, 1.35 * e, 1); p.m.position.y = p.y + Math.sin(Math.min(1, u * 3) * Math.PI) * 0.3; p.m.material.opacity = u > 0.75 ? (1 - u) * 4 : 1; continue; }
      if (p.onda) { p.m.scale.setScalar(0.3 + p.radio * Math.sqrt(u)); p.m.material.opacity = p.opac * (1 - u); continue; }
      if (p.moneda) { p.vy -= p.g * dt; p.m.position.y += p.vy * dt; p.m.rotation.y += dt * 18; continue; }
      p.vy -= p.g * dt;
      p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.m.scale.setScalar(p.tam0 * (1 + p.crece * u) * (p.crece ? 1 : 1 - u * 0.6));
      p.m.material.opacity = p.opac * (1 - u);
    }
  }
}
