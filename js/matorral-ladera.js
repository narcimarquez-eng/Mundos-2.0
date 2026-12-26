// Vegetación de transición global en laderas de pendiente intermedia (~15° a ~32°):
// añade matorral bajo y parches de roca encastrada para suavizar el paso
// entre la pradera verde y las paredes rocosas peladas, compatible con cualquier .escenario.json.
import * as THREE from 'three';
import { materialRoca } from './rocas.js';
import { textura, GLSL_OPACIDAD } from './arbustos.js';

const E = window.Escenario;

// Suelos excluidos para arbustos/matorrales de ladera (arena, nieve, hielo, asfalto, adoquín, baldosa)
const SUELOS_SIN_MATORRAL = new Set([5, 6, 11, 12, 13, 14, 15, 16, 17]);
const SUELOS_SIN_ROCA = new Set([11, 12, 13, 14, 15, 16]);

const CAPAS = {
  matorral: { tesela: 24, paso: 3.1, radio: { baja: 85, media: 135, alta: 185 }, viento: 1.0 },
  roca: { tesela: 24, paso: 5.4, radio: { baja: 105, media: 165, alta: 225 }, viento: 0 }
};

function hash(ix, iz, k) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(k + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Geometría ligera de roca angular de ladera (~320 triángulos) compatible con materialRoca triplanar
function geometriaRocaLadera() {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  const planos = [
    { n: new THREE.Vector3(0.72, 0.54, 0.43).normalize(), d: 0.72, k: 0.78 },
    { n: new THREE.Vector3(-0.68, 0.42, 0.60).normalize(), d: 0.74, k: 0.74 },
    { n: new THREE.Vector3(0.18, 0.56, -0.81).normalize(), d: 0.70, k: 0.78 },
    { n: new THREE.Vector3(-0.45, -0.25, -0.86).normalize(), d: 0.76, k: 0.65 }
  ];
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1.0 + 0.16 * Math.sin(v.x * 3.7 + v.z * 2.9) * Math.cos(v.y * 4.1 - v.x * 2.3) + 0.08 * Math.cos(v.z * 5.2 + v.y * 3.4);
    v.multiplyScalar(n);
    for (const pl of planos) {
      const d = v.dot(pl.n);
      if (d > pl.d) v.addScaledVector(pl.n, -(d - pl.d) * pl.k);
    }
    v.set(v.x * 1.15, v.y * 0.68, v.z * 0.96);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y, alto = Math.max(0.1, g.boundingBox.max.y - y0);
  g.translate(0, -y0 - alto * 0.28, 0);
  g.computeVertexNormals();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const yn = THREE.MathUtils.clamp((p.getY(i) / alto) + 0.25, 0, 1);
    const c = 0.66 + 0.36 * yn;
    col[i * 3] = c * 0.96; col[i * 3 + 1] = c * 0.99; col[i * 3 + 2] = c * 1.03;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

// 3 planos cruzados en estrella para matorral voluminoso desde cualquier ángulo en modo Paseo
function geometriaMatorral() {
  const pos = [], nor = [], uv = [], idx = [];
  for (let p = 0; p < 3; p++) {
    const a = p * Math.PI / 3;
    const cx = Math.cos(a) * 0.55, cz = Math.sin(a) * 0.55;
    const nx = -Math.sin(a), nz = Math.cos(a);
    const b = pos.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const s = u * 2 - 1;
      pos.push(cx * s, v, cz * s);
      const n = new THREE.Vector3(nx * 0.38, 0.88, nz * 0.38).normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(u, v);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const NORMAL_SIN_GIRO = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');

function crearMaterialMatorral(uTiempo, fade) {
  const mat = new THREE.MeshStandardMaterial({
    map: textura(),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.90,
    metalness: 0,
    envMapIntensity: 1.0
  });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTiempo = uTiempo;
    sh.uniforms.uFade = fade;
    sh.vertexShader = 'attribute vec4 aRect;\nuniform float uTiempo;\nvarying float vDistCam;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = aRect.xy + uv * aRect.zw;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 oM = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float fM = oM.x * 0.29 + oM.z * 0.21;
        transformed.x += sin(uTiempo * 1.9 + fM) * 0.055 * transformed.y * transformed.y;
        transformed.z += cos(uTiempo * 1.5 + fM * 1.2) * 0.045 * transformed.y * transformed.y;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vDistCam = -mvPosition.z;');
    sh.fragmentShader = 'uniform vec2 uFade;\nvarying float vDistCam;\n' + sh.fragmentShader
      .replace('#include <normal_fragment_begin>', NORMAL_SIN_GIRO)
      .replace('#include <map_fragment>', GLSL_OPACIDAD)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        float fD = clamp((vDistCam - uFade.x) / max(1.0, uFade.y - uFade.x), 0.0, 1.0);
        if (fD > 0.001 && fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) < fD) discard;`);
  };
  mat.customProgramCacheKey = () => 'matorralLadera-v2';
  return mat;
}

// Láminas de js/arbustos.js: fresno, roble (dos veces) y brezo (u, v, ancho, alto)
const CELDAS_MATORRAL = [
  [0, 0.5, 1 / 3, 0.5],
  [1 / 3, 0.5, 1 / 3, 0.5],
  [1 / 3, 0, 1 / 3, 0.5],
  [1 / 3, 0.5, 1 / 3, 0.5]
];

export class MatorralLadera {
  // opts: { calidad, libre(x, z, esJuncos, y) → bool }
  constructor(opts) {
    this.o = opts || {};
    this.grupo = new THREE.Group();
    this.grupo.name = 'matorral-ladera';
    this.uTiempo = { value: 0 };
    this.cache = { matorral: new Map(), roca: new Map() };
    this.mallas = null;
    this.centro = null;
    this._preparar();
  }

  _preparar() {
    const cal = this.o.calidad || 'media';
    this.mallas = {};

    // 1) Matorrales bajos y helechos en planos cruzados
    {
      const c = CAPAS.matorral;
      const radio = c.radio[cal] || c.radio.media;
      const cap = Math.min(7200, Math.ceil(Math.PI * (radio + c.tesela) ** 2 / (c.paso * c.paso) * 0.55));
      const geo = geometriaMatorral();
      geo.setAttribute('aRect', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage));
      const fade = { value: new THREE.Vector2(radio * 0.80, radio) };
      const m = new THREE.InstancedMesh(geo, crearMaterialMatorral(this.uTiempo, fade), cap);
      m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      this.grupo.add(m);
      this.mallas.matorral = { malla: m, radio, c };
    }

    // 2) Parches de roca pizarrosa encastrada en laderas de transición
    {
      const c = CAPAS.roca;
      const radio = c.radio[cal] || c.radio.media;
      const cap = Math.min(3600, Math.ceil(Math.PI * (radio + c.tesela) ** 2 / (c.paso * c.paso) * 0.42));
      const geo = geometriaRocaLadera();
      const mat = materialRoca('gris', 2.4);
      const m = new THREE.InstancedMesh(geo, mat, cap);
      m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = cal === 'alta';
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      this.grupo.add(m);
      this.mallas.roca = { malla: m, radio, c };
    }
  }

  usar(esc) { this.esc = esc; this.invalidar(); }
  invalidar() {
    this.cache.matorral.clear();
    this.cache.roca.clear();
    this.centro = null;
  }

  _normalLadera(x, z) {
    const e = 1.4;
    const hx = E.alturaEn(this.esc, x + e, z) - E.alturaEn(this.esc, x - e, z);
    const hz = E.alturaEn(this.esc, x, z + e) - E.alturaEn(this.esc, x, z - e);
    return new THREE.Vector3(-hx / (2 * e), 1, -hz / (2 * e)).normalize();
  }

  // Evalúa si (x, z) cae en la franja de ladera de transición (~15° a ~32° para vegetación, ~16° a ~36° para rocas)
  _sitio(capa, x, z) {
    const esc = this.esc, t = esc.terreno;
    if (!E.dentro(esc, x, z)) return null;
    const g = E.aRejilla(esc, x, z), i = Math.round(g.gi), j = Math.round(g.gj), k = j * t.res + i;
    const esRoca = capa === 'roca';
    if (!esRoca && t.vegetacion && t.vegetacion[k] === E.VEG_NADA) return null;
    const bio = t.bioma || 'templado';
    if (!esRoca && bio === 'desierto') return null;

    const pend = E.pendienteIdx(esc, i, j);
    // tan(15°) ≈ 0.268, tan(32°) ≈ 0.625
    const minP = esRoca ? 0.28 : 0.25;
    const maxP = esRoca ? 0.76 : 0.65;
    if (pend < minP || pend > maxP) return null;

    const suelo = E.materialEn(esc, i, j, E.rangoCache(esc));
    if (esRoca ? SUELOS_SIN_ROCA.has(suelo) : SUELOS_SIN_MATORRAL.has(suelo)) return null;

    const y = E.alturaEn(esc, x, z);
    const agua = t.agua && t.agua.activa ? t.agua.nivel : -Infinity;
    if (y < agua + 0.45) return null;

    // Campana suave centrada en la pendiente intermedia (~19°–28°), más natural en ambos extremos
    const centroP = esRoca ? 0.50 : 0.43;
    const anchoP = esRoca ? 0.26 : 0.22;
    const pesoPend = Math.max(0.18, 1.0 - Math.abs(pend - centroP) / anchoP);
    return { y, pend, pesoPend, bio };
  }

  _tesela(capa, tx, tz) {
    const cache = this.cache[capa], clave = tx + ',' + tz;
    let t = cache.get(clave);
    if (t) return t;
    if (performance.now() > this._limite) { this._pendiente = true; return null; }

    const c = CAPAS[capa], n = Math.ceil(c.tesela / c.paso), p = c.tesela / n;
    const m = [], col = [], rect = [];
    const q = new THREE.Quaternion(), qSlope = new THREE.Quaternion();
    const v = new THREE.Vector3(), s = new THREE.Vector3(), m4 = new THREE.Matrix4();
    const ejeY = new THREE.Vector3(0, 1, 0);
    const N = this._N;
    const sal = capa === 'matorral' ? 37 : 73;

    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const ix = tx * n + a, iz = tz * n + b;
      const r1 = hash(ix, iz, 1 + sal), r2 = hash(ix, iz, 2 + sal), r3 = hash(ix, iz, 3 + sal), r4 = hash(ix, iz, 4 + sal);
      const x = (ix + r1) * p, z = (iz + hash(ix, iz, 5 + sal)) * p;
      const sitio = this._sitio(capa, x, z);
      if (!sitio) continue;

      const mancha = N.fbm(x / 36 + 5.1, z / 36 - 4.3, 3) * 0.5 + 0.5;
      const corro = N.ruido(x / 8.5 - 2.4, z / 8.5 + 6.7) * 0.5 + 0.5;
      const baseDens = capa === 'matorral' ? 0.64 : 0.44;
      const d = baseDens * sitio.pesoPend * (0.35 + mancha * 1.15) * (0.45 + corro * 0.85);
      if (r2 > d) continue;
      if (this.o.libre && !this.o.libre(x, z, false, sitio.y)) continue;

      const nLad = this._normalLadera(x, z);

      if (capa === 'roca') {
        // Parche de 1–2 rocas encastradas en la ladera
        const piezas = r4 > 0.42 ? 2 : 1;
        for (let k = 0; k < piezas; k++) {
          const rk = hash(ix + k * 7, iz - k * 13, 9 + sal);
          const angOff = r3 * Math.PI * 2 + k * 2.1;
          const distOff = k === 0 ? 0 : (0.55 + rk * 0.85);
          const rx = x + Math.cos(angOff) * distOff;
          const rz = z + Math.sin(angOff) * distOff;
          const ry = k === 0 ? sitio.y : E.alturaEn(this.esc, rx, rz);
          const tam = (k === 0 ? (0.42 + r4 * 0.58) : (0.24 + rk * 0.34)) * (0.85 + sitio.pend * 0.4);
          q.setFromAxisAngle(ejeY, (r3 + k * 0.37) * Math.PI * 2);
          qSlope.setFromUnitVectors(ejeY, nLad.clone().lerp(ejeY, 0.55).normalize());
          q.premultiply(qSlope);
          m4.compose(v.set(rx, ry - tam * 0.36, rz), q, s.set(tam * (1.05 + rk * 0.45), tam * (0.58 + r1 * 0.25), tam * (0.95 + r2 * 0.35)));
          for (const el of m4.elements) m.push(el);
          // Tinte gris-pizarra húmedo con ligera variación mineral
          const lum = 0.72 + rk * 0.24;
          col.push(lum * 0.94, lum * 0.97, lum * 1.02);
        }
      } else {
        const tamW = 0.42 + r4 * 0.5;
        const tamH = tamW * (0.65 + r1 * 0.42);
        q.setFromAxisAngle(ejeY, r3 * Math.PI * 2);
        qSlope.setFromUnitVectors(ejeY, nLad.clone().lerp(ejeY, 0.68).normalize());
        q.premultiply(qSlope);
        m4.compose(v.set(x, sitio.y - 0.08, z), q, s.set(tamW, tamH, tamW));
        for (const el of m4.elements) m.push(el);
        const celda = CELDAS_MATORRAL[Math.floor(hash(ix, iz, 15 + sal) * CELDAS_MATORRAL.length) % CELDAS_MATORRAL.length];
        rect.push(celda[0], celda[1], celda[2], celda[3]);

        const vTone = hash(ix, iz, 18 + sal);
        if (sitio.bio === 'otono') {
          col.push(0.84 + vTone * 0.16, 0.76 + vTone * 0.14, 0.56 + vTone * 0.10);
        } else {
          col.push(0.50 + vTone * 0.14, 0.47 + vTone * 0.14, 0.29 + vTone * 0.10);
        }
      }
    }

    t = {
      m: new Float32Array(m),
      col: new Float32Array(col),
      rect: capa === 'matorral' ? new Float32Array(rect) : null,
      n: col.length / 3
    };
    cache.set(clave, t);
    if (cache.size > 1100) cache.delete(cache.keys().next().value);
    return t;
  }

  _juntar(cx, cz) {
    const sem = (this.esc.terreno.gen && this.esc.terreno.gen.semilla) || 1;
    if (!this._N || this._N.sem !== sem) {
      this._N = E.crearRuido(sem * 19 + 521);
      this._N.sem = sem;
      this.invalidar();
    }
    this._limite = performance.now() + 3;
    this._pendiente = false;
    const mitad = this.esc.terreno.tam / 2;

    for (const [capa, { malla, radio, c }] of Object.entries(this.mallas)) {
      const T = c.tesela, tMax = Math.ceil(radio / T) + 1;
      const tcx = Math.floor(cx / T), tcz = Math.floor(cz / T);
      const orden = [];
      for (let a = -tMax; a <= tMax; a++) for (let b = -tMax; b <= tMax; b++) orden.push([a, b, a * a + b * b]);
      orden.sort((p, q) => p[2] - q[2]);

      const rectAttr = capa === 'matorral' ? malla.geometry.attributes.aRect : null;
      let cuenta = 0;
      for (const [a, b] of orden) {
        const tx = tcx + a, tz = tcz + b, x0 = tx * T, z0 = tz * T;
        if (x0 > mitad || z0 > mitad || x0 + T < -mitad || z0 + T < -mitad) continue;
        const dx = Math.max(x0 - cx, 0, cx - x0 - T), dz = Math.max(z0 - cz, 0, cz - z0 - T);
        if (Math.hypot(dx, dz) > radio) continue;
        const t = this._tesela(capa, tx, tz);
        if (!t || !t.n) continue;
        const nn = Math.min(t.n, malla.instanceMatrix.count - cuenta);
        if (nn <= 0) break;
        malla.instanceMatrix.array.set(nn === t.n ? t.m : t.m.subarray(0, nn * 16), cuenta * 16);
        malla.instanceColor.array.set(nn === t.n ? t.col : t.col.subarray(0, nn * 3), cuenta * 3);
        if (rectAttr && t.rect) rectAttr.array.set(nn === t.n ? t.rect : t.rect.subarray(0, nn * 4), cuenta * 4);
        cuenta += nn;
      }

      malla.count = cuenta;
      const attrs = [[malla.instanceMatrix, 16], [malla.instanceColor, 3]];
      if (rectAttr) attrs.push([rectAttr, 4]);
      for (const [at, k] of attrs) {
        at.clearUpdateRanges();
        if (cuenta) at.addUpdateRange(0, cuenta * k);
        at.needsUpdate = cuenta > 0;
      }
    }
  }

  actualizar(camara, dt) {
    this.uTiempo.value += dt;
    if (!this.esc || !this.mallas) return;
    const cx = camara.position.x, cz = camara.position.z;
    if (!this.centro || this._pendiente || Math.hypot(cx - this.centro.x, cz - this.centro.z) > 5) {
      this.centro = { x: cx, z: cz };
      this._juntar(cx, cz);
    }
  }

  resumen() {
    return this.mallas ? Object.fromEntries(Object.entries(this.mallas).map(([k, v]) => [k, v.malla.count])) : {};
  }
}
