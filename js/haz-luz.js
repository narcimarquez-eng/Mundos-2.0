// Un rayo de luz de colores que va por varios puntos (js/espejos.js): una sola orden de dibujo, sin luces de Three.js. Lo que tiene más de
// `lejos` metros se va apagando. rayo.poner(puntos [{ x, y, z }]), rayo.color(c), rayo.fuerza(0–1) y rayo.actualizar(dt) cada fotograma.
import * as THREE from 'three';

export class HazLuz {
  constructor({ tramos = 8, ancho = 0.17, color = '#ffffff' } = {}) {
    this.tramos = tramos; this.ancho = ancho; const n = tramos * 8, pos = new Float32Array(n * 3), lado = new Float32Array(n), eje = new Float32Array(n * 3), l = new Float32Array(n), idx = [];
    // cada tramo, dos cintas en cruz
    for (let k = 0; k < tramos * 2; k++) { const b = k * 4; for (let q = 0; q < 4; q++) lado[b + q] = q & 1 ? 1 : -1; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    const g = this.geo = new THREE.BufferGeometry(); for (const [k, a, c] of [['position', pos, 3], ['aEje', eje, 3], ['aLado', lado, 1], ['aLargo', l, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, c).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({ name: 'haz-luz', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(color) }, uT: { value: 0 }, uK: { value: 1 }, uAncho: { value: ancho } },
      vertexShader: 'attribute vec3 aEje; attribute float aLado, aLargo; uniform float uAncho; varying float vL, vS; void main() { vL = aLargo; vS = aLado; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + aEje * uAncho, 1.0); }',
      fragmentShader: 'uniform vec3 uColor; uniform float uT, uK; varying float vL, vS; void main() { float d = 1.0 - abs(vS), nucleo = smoothstep(0.55, 0.95, d); float polvo = 0.82 + 0.18 * sin(vL * 3.1 - uT * 5.0) * sin(vL * 1.3 + uT * 1.7); gl_FragColor = vec4((uColor * d * d * 0.9 + mix(uColor, vec3(1.0), 0.6) * nucleo) * polvo * uK, 1.0); }' });
    this.malla = new THREE.Mesh(g, this.mat); this.malla.name = 'haz-luz'; this.malla.frustumCulled = false; this.malla.renderOrder = 4; this.malla.userData.movil = true;
  }
  poner(puntos) {
    const P = this.geo.attributes.position, A = this.geo.attributes.aEje, L = this.geo.attributes.aLargo, n = Math.min(this.tramos, puntos.length - 1); let hecho = 0, v = 0;
    for (let k = 0; k < n; k++) {
      const a = puntos[k], b = puntos[k + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1, h = Math.hypot(dx, dz) || 1;
      for (const [ex, ey, ez] of [[-dz / h, 0, dx / h], [0, 1, 0]]) for (let q = 0; q < 4; q++, v++) { const f = q > 1 ? b : a, s = q & 1 ? 1 : -1; P.setXYZ(v, f.x, f.y, f.z); A.setXYZ(v, ex * s, ey * s, ez * s); L.setX(v, hecho + (q > 1 ? d : 0)); } hecho += d;
    }
    for (const a of [P, A, L]) a.needsUpdate = true; this.geo.setDrawRange(0, n * 12);
  }
  color(c) { this.mat.uniforms.uColor.value.set(c); }
  fuerza(k) { this.mat.uniforms.uK.value = k; this.malla.visible = k > 0.01; }
  actualizar(dt) { this.mat.uniforms.uT.value += dt; }
  destruir() { this.geo.dispose(); this.mat.dispose(); }
}
