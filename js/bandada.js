// Bandadas de pájaros que dan vueltas sobre un sitio: una sola orden de dibujo, movidas enteras en el shader (batir de alas, planeo,
// alturas y velocidades distintas). No chocan ni saben nada del mapa: es ambiente.
//   const b = new Bandada({ x, y, z, radio: 26, n: 40, color: '#20242c' }); scene.add(b.malla);
//   b.actualizar(dt)            cada fotograma
//   b.soltar(segundos)          salen todos del centro, desde abajo, y se abren hasta su vuelo (b.recoger() los esconde)
import * as THREE from 'three';

// Un pájaro de 1 m de punta a punta, mirando a +Z. aAla: cuánto sube y baja cada vértice al batir (0 en el cuerpo)
function pajaro() {
  const v = [], ala = [], t = (a, b, c) => { for (const [x, y, z, w] of [a, b, c]) { v.push(x, y, z); ala.push(w); } };
  const pico = [0, 0.02, 0.3, 0], cola = [0, 0, -0.34, 0], izq = [-0.05, 0, 0, 0], der = [0.05, 0, 0, 0], lomo = [0, 0.05, 0.04, 0], panza = [0, -0.05, 0.04, 0];
  t(pico, izq, lomo); t(pico, lomo, der); t(cola, lomo, izq); t(cola, der, lomo); t(pico, panza, izq); t(pico, der, panza); t(cola, izq, panza); t(cola, panza, der);
  for (const s of [-1, 1]) { const a = [s * 0.04, 0.01, 0.12, 0], b = [s * 0.04, 0.01, -0.1, 0], c = [s * 0.27, 0.01, 0.13, 0.5], d = [s * 0.25, 0.01, -0.07, 0.5], e = [s * 0.52, 0.01, -0.03, 1.25]; t(a, b, c); t(c, b, d); t(c, d, e); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('aAla', new THREE.Float32BufferAttribute(ala, 1)); return g;
}

export class Bandada {
  constructor({ x = 0, y = 0, z = 0, radio = 24, alto = 14, n = 40, tam = 0.7, color = '#23262e', azar = Math.random } = {}) {
    const g = pajaro(), a = new Float32Array(n * 4), b = new Float32Array(n * 2); g.instanceCount = n;
    for (let i = 0; i < n; i++) { a.set([radio * (0.3 + 0.7 * Math.sqrt(azar())), alto * (azar() - 0.3), (0.8 + azar() * 0.5) * (azar() < 0.8 ? 1 : -1), azar() * Math.PI * 2], i * 4); b.set([tam * (0.75 + azar() * 0.5), 1.6 + azar() * 1.1], i * 2); }
    g.setAttribute('aVuelo', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aSuyo', new THREE.InstancedBufferAttribute(b, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radio * 1.5 + alto);
    this.u = { uT: { value: 0 }, uK: { value: 1 } };
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = 'attribute float aAla; attribute vec4 aVuelo; attribute vec2 aSuyo; uniform float uT, uK;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
        float w = aVuelo.z * 6.5 / aVuelo.x, an = aVuelo.w + uT * w, s = sign( aVuelo.z );
        float brio = 0.35 + 0.65 * smoothstep( -0.2, 0.5, sin( uT * 0.7 + aVuelo.w * 5.0 ) );
        vec3 q = position * aSuyo.x; q.y += aAla * aSuyo.x * 0.34 * sin( uT * 6.2832 * aSuyo.y * 1.7 + aVuelo.w * 9.0 ) * brio;
        float r = aVuelo.x * uK * ( 1.0 + 0.16 * sin( an * 3.0 + aVuelo.w ) );
        float c = cos( an ), d = sin( an ), lado = -0.42 * s * q.x; q.y += lado;
        vec3 transformed = vec3( c * r, aVuelo.y * uK - ( 1.0 - uK ) * 16.0 + sin( uT * 0.5 + aVuelo.w * 3.0 ) * 1.4, d * r )
          + vec3( c, 0.0, d ) * q.x * s + vec3( 0.0, 1.0, 0.0 ) * q.y + vec3( -d, 0.0, c ) * q.z * s;`);
    };
    m.customProgramCacheKey = () => 'bandada';
    this.malla = new THREE.Mesh(g, m); this.malla.position.set(x, y, z); this.malla.name = 'bandada'; this.malla.userData.sinRecorte = true;
    this._va = 0;
  }
  soltar(segundos = 7) { this.u.uK.value = 0.02; this._va = 1 / segundos; this.malla.visible = true; }
  recoger() { this.malla.visible = false; this._va = 0; }
  posar() { this.u.uK.value = 1; this._va = 0; this.malla.visible = true; } // ya en vuelo
  actualizar(dt) { if (!this.malla.visible) return; this.u.uT.value += dt; if (this._va) { this.u.uK.value = Math.min(1, this.u.uK.value + dt * this._va); if (this.u.uK.value >= 1) this._va = 0; } }
  destruir() { this.malla.removeFromParent(); this.malla.geometry.dispose(); this.malla.material.dispose(); }
}
