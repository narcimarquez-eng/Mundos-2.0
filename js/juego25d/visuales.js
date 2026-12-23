// Detalles visuales del juego 2.5D: luz de contorno del robot, sombra de contacto, estela del impulso, escudo, partículas
// de ambiente, el fantasma del récord, las bolas de hielo de la jefa y los fuegos artificiales de la meta.
import * as THREE from 'three';
import { crearSombraBajo } from '../criaturas.js';
import { formaEstrella } from '../piezas-juego.js';

// Contorno luminoso (fresnel) en los materiales de un modelo: lo separa del fondo, sobre todo de noche y en calidad baja
export function ponerContorno(raiz, color, fuerza) {
  const u = { uContorno: { value: new THREE.Color(color) }, uFuerzaContorno: { value: fuerza } }, hechos = new Set();
  raiz.traverse(o => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (hechos.has(m) || !m.isMeshStandardMaterial) continue;
      hechos.add(m);
      const antes = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => {
        if (antes) antes.call(m, s, r);
        Object.assign(s.uniforms, u);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uContorno; uniform float uFuerzaContorno;')
          .replace('#include <opaque_fragment>', `float cBorde = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.4);
          outgoingLight += uContorno * uFuerzaContorno * cBorde + diffuseColor.rgb * uFuerzaContorno * 0.16;
          #include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => 'contorno25d';
      m.needsUpdate = true;
    }
  });
  return u;
}

// Sombra redonda del robot: se queda en el suelo mientras salta y se encoge con la altura (enseña dónde va a caer)
export class SombraRobot {
  constructor(scene) { this.m = crearSombraBajo(1.7, 1.15, 0.6); scene.add(this.m); }
  actualizar(c, ySuelo, z, visible) {
    const h = c.y - ySuelo;
    this.m.visible = visible && ySuelo > -1e3 && h < 16 && h > -0.6;
    if (!this.m.visible) return;
    const k = 1 - THREE.MathUtils.clamp(h / 16, 0, 1);
    this.m.position.set(c.x, ySuelo + 0.05, z); this.m.scale.set(0.8 + 0.9 * k, 1, 0.55 + 0.6 * k);
    this.m.material.opacity = 0.22 + 0.4 * k;
  }
}

// Estela: una cinta de luz detrás del robot en el impulso, el planeo y a toda velocidad
export class Estela {
  constructor(scene, color) {
    const N = this.N = 20, geo = new THREE.BufferGeometry(), idx = [];
    this.pos = new Float32Array(N * 6); this.col = new Float32Array(N * 6); this.color = new THREE.Color(color || '#7fe0ff');
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    for (let i = 0; i < N - 1; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    geo.setIndex(idx);
    this.m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.m.frustumCulled = false; this.m.renderOrder = 5; scene.add(this.m);
    this.puntos = []; this.nivel = 0;
  }
  cortar() { this.puntos.length = 0; this.nivel = 0; }
  actualizar(dt, x, y, z, fuerza) {
    this.nivel += (fuerza - this.nivel) * Math.min(1, dt * (fuerza > this.nivel ? 30 : 6));
    const P = this.puntos, u0 = P[0];
    if (!u0 || Math.hypot(u0.x - x, u0.y - y) > 0.18) P.unshift({ x, y, n: this.nivel, t: 0 }); else { u0.x = x; u0.y = y; }
    for (const p of P) p.t += dt;
    while (P.length > this.N || (P.length && P[P.length - 1].t > 0.42)) P.pop();
    this.m.visible = P.length > 2 && P.some(p => p.n > 0.03);
    if (!this.m.visible) return;
    for (let i = 0; i < this.N; i++) {
      const p = P[Math.min(i, P.length - 1)], q = P[Math.min(i + 1, P.length - 1)], r = P[Math.max(0, Math.min(i, P.length - 1) - 1)];
      let dx = r.x - q.x, dy = r.y - q.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const v = i < P.length ? Math.max(0, 1 - p.t / 0.42) : 0, a = 0.5 * v, b = p.n * v * v * 0.75, k = i * 6;
      this.pos[k] = p.x - dy * a; this.pos[k + 1] = p.y + dx * a; this.pos[k + 2] = z - 0.1;
      this.pos[k + 3] = p.x + dy * a; this.pos[k + 4] = p.y - dx * a; this.pos[k + 5] = z - 0.1;
      for (const j of [0, 3]) { this.col[k + j] = this.color.r * b; this.col[k + j + 1] = this.color.g * b; this.col[k + j + 2] = this.color.b * b; }
    }
    this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.color.needsUpdate = true;
  }
}

// Escudo de la racha: una burbuja que brilla en el borde y se rompe al recibir un golpe
export class Escudo {
  constructor(scene) {
    this.u = { uT: { value: 0 }, uN: { value: 0 } };
    this.m = new THREE.Mesh(new THREE.SphereGeometry(1.45, 28, 18), new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); vP = position; gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform float uT; uniform float uN; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.6); float o = 0.5 + 0.5 * sin(vP.y * 7.0 - uT * 4.0);
          gl_FragColor = vec4(mix(vec3(0.3, 0.75, 1.0), vec3(1.0, 0.86, 0.45), o * 0.5), 1.0) * (f * (0.75 + 0.25 * o) + 0.03) * uN; }`
    }));
    this.m.scale.set(0.85, 1, 0.85); this.m.renderOrder = 6; this.m.visible = false; scene.add(this.m);
  }
  actualizar(dt, t, c, z, puesto) {
    this.u.uT.value = t; this.u.uN.value += ((puesto ? 1 : 0) - this.u.uN.value) * Math.min(1, dt * 8);
    this.m.visible = this.u.uN.value > 0.02; this.m.position.set(c.x, c.y + 1.1, z);
  }
}

// Partículas de ambiente alrededor de la cámara: pétalos, hojas, luciérnagas o ascuas (un solo dibujo de puntos)
const AMBIENTES = {
  petalos: { n: 70, color: '#ffc4d8', tam: 0.17, v: [-0.9, -0.55, 0.15], vaiven: 0.9, op: 0.9 },
  hojas: { n: 60, color: '#e8a045', tam: 0.19, v: [-1.1, -0.7, 0.2], vaiven: 1.1, op: 0.9 },
  luciernagas: { n: 60, color: '#d9ff8a', tam: 0.13, v: [0.1, 0.06, 0], vaiven: 1.6, op: 1, brilla: true },
  ascuas: { n: 70, color: '#ff9a3a', tam: 0.1, v: [0.35, 0.8, 0], vaiven: 0.7, op: 1, brilla: true }
};
function texParticula(brilla) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  if (brilla) { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  else { x.fillStyle = '#fff'; x.translate(16, 16); x.rotate(0.6); x.beginPath(); x.moveTo(0, -14); x.quadraticCurveTo(10, -2, 0, 14); x.quadraticCurveTo(-10, -2, 0, -14); x.fill(); }
  return new THREE.CanvasTexture(c);
}
export function crearAmbiente(scene, tipo) {
  const A = AMBIENTES[tipo];
  if (!A) return null;
  const n = A.n, pos = new Float32Array(n * 3), sem = new Float32Array(n), geo = new THREE.BufferGeometry(), L = [38, 20, 16];
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = Math.random() * L[k]; sem[i] = Math.random(); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('sem', new THREE.BufferAttribute(sem, 1));
  const u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uL: { value: new THREE.Vector3(...L) }, uV: { value: new THREE.Vector3(...A.v) }, uTam: { value: A.tam }, uAlto: { value: 400 },
    uVaiven: { value: A.vaiven }, uColor: { value: new THREE.Color(A.color) }, uOp: { value: A.op }, uBrilla: { value: A.brilla ? 1 : 0 }, uLuz: { value: 1 }, uMapa: { value: texParticula(A.brilla) } };
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: A.brilla ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute float sem; uniform float uT, uTam, uAlto, uVaiven; uniform vec3 uC, uL, uV; varying float vA; varying float vS;
      void main(){ vec3 p = position + uV * uT * (0.6 + sem * 0.8); p.x += sin(uT * (0.7 + sem) + sem * 40.0) * uVaiven; p.y += cos(uT * (0.5 + sem) + sem * 70.0) * uVaiven * 0.5;
        p = mod(p - uC + uL * 0.5, uL) - uL * 0.5; vec3 b = abs(p) / (uL * 0.5); vA = 1.0 - smoothstep(0.75, 1.0, max(b.x, max(b.y, b.z)));
        vS = sem; vec4 q = viewMatrix * vec4(p + uC, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = uTam * (0.7 + sem * 0.7) * uAlto / max(0.5, -q.z); }`,
    fragmentShader: `uniform sampler2D uMapa; uniform vec3 uColor; uniform float uOp, uT, uBrilla, uLuz; varying float vA; varying float vS;
      void main(){ float g = (1.0 - uBrilla) * (uT * (0.8 + vS) + vS * 6.0); vec2 q = gl_PointCoord - 0.5; q = mat2(cos(g), -sin(g), sin(g), cos(g)) * q; q.x /= mix(0.35 + 0.65 * abs(cos(uT * (1.0 + vS) + vS * 9.0)), 1.0, uBrilla);
        if (abs(q.x) > 0.5 || abs(q.y) > 0.5) discard;
        float a = texture2D(uMapa, q + 0.5).a * vA * uOp * mix(1.0, 0.35 + 0.65 * sin(uT * (1.5 + vS * 2.0) + vS * 30.0), uBrilla); if (a < 0.02) discard;
        gl_FragColor = vec4(uColor * (0.8 + vS * 0.4) * mix(uLuz, 1.0, uBrilla), a); }`
  }));
  m.frustumCulled = false; m.renderOrder = 5; m.name = 'ambiente-' + tipo; scene.add(m);
  return { m, u, actualizar(t, x, y, z, altoPx, luz) { u.uT.value = t; u.uC.value.set(x, y + 3, z - 2); u.uAlto.value = altoPx * 1.37; u.uLuz.value = luz; } };
}

// El fantasma del récord: una luz con forma de estrella que recorre tu mejor carrera
export class Fantasma {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.g.visible = false;
    this.mat = new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.e = new THREE.Mesh(new THREE.ShapeGeometry(formaEstrella(0.42, 0.17, 4)), this.mat); this.g.add(this.e);
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 32), this.mat); this.g.add(this.halo);
    this.estela = new Estela(scene, '#8f7bff');
  }
  actualizar(dt, t, p, z) {
    this.g.visible = !!p;
    if (!p) { this.estela.m.visible = false; return; }
    this.g.position.set(p.x, p.y + 1.2 + Math.sin(t * 3) * 0.1, z - 0.8); this.e.rotation.z = t * 1.4; this.halo.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
    this.estela.actualizar(dt, p.x, p.y + 1.2, z - 0.8, 0.55);
  }
}

// Bolas de hielo de la jefa: un carámbano erizado con halo; al devolverlas se ponen doradas
export class BolasHielo {
  constructor(scene) {
    this.scene = scene; this.mapa = new Map();
    this.geo = new THREE.IcosahedronGeometry(0.42, 0); this.halo = new THREE.IcosahedronGeometry(0.66, 1);
    this.fria = new THREE.MeshStandardMaterial({ color: '#c9ecff', emissive: '#4fb4ff', emissiveIntensity: 0.9, roughness: 0.2, flatShading: true });
    this.oro = new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffb02e', emissiveIntensity: 1.4, roughness: 0.3, flatShading: true });
    this.hFrio = new THREE.MeshBasicMaterial({ color: '#4fb4ff', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
    this.hOro = new THREE.MeshBasicMaterial({ color: '#ffb02e', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  }
  actualizar(bolas, t, z) {
    const vivas = new Set();
    for (const b of bolas) {
      vivas.add(b.id);
      let g = this.mapa.get(b.id);
      if (!g) { g = new THREE.Group(); g.add(new THREE.Mesh(this.geo, this.fria), new THREE.Mesh(this.halo, this.hFrio)); this.scene.add(g); this.mapa.set(b.id, g); }
      g.children[0].material = b.devuelta ? this.oro : this.fria; g.children[1].material = b.devuelta ? this.hOro : this.hFrio;
      g.position.set(b.x, b.y, z); g.rotation.set(t * 5, t * 7, 0); g.children[1].scale.setScalar(1 + Math.sin(t * 20) * 0.1);
    }
    for (const [id, g] of this.mapa) if (!vivas.has(id)) { this.scene.remove(g); this.mapa.delete(id); }
  }
}
