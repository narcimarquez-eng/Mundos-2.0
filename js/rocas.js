// Rocas del campo con fotos reales de roca (assets/rocas/, recortadas del atlas del terreno: ambientCG, CC0)
// y formas variadas hechas por código: canto rodado, losa, bloque fracturado, aguja y roca partida.
// La textura se proyecta desde los tres ejes del mundo (sin costuras ni estiramientos), con su mapa de relieve,
// y una segunda pasada a otra escala rompe la repetición. Cada roca puede llevar su tinte (color de instancia).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const rutaMundos = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r; // MUNDOS_BASE: carpeta de esta copia (p. ej. 'vendor/mundos/')

export const FORMAS_ROCA = [['variada', 'Variadas'], ['canto', 'Canto rodado'], ['losa', 'Losa'], ['bloque', 'Bloque fracturado'], ['aguja', 'Aguja'], ['partida', 'Roca partida'], ['risco', 'Risco (columna de caras planas)']];
export const PIEDRAS = [['mezcla', 'Mezcla'], ['granito', 'Granito con líquenes'], ['gris', 'Caliza gris'], ['musgo', 'Con musgo'], ['estratos', 'En estratos'], ['ocre', 'Arenisca ocre'], ['oscura', 'Pizarra oscura'], ['nevada', 'Roca con nieve']];
const FORMAS = ['canto', 'losa', 'bloque', 'aguja', 'partida', 'risco'];
// Calibración equilibrada para las texturas PBR HD 512px de roca (conserva detalle en sombra sin quemar luces)
const GANANCIA = { granito: 1.05, gris: 1.08, musgo: 1.10, estratos: 1.05, ocre: 1.08, oscura: 1.20, nevada: 1.06 };

// Ruido de valor 3D sencillo (determinista)
function ruido3(semilla) {
  const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + semilla * 17.3) * 43758.5453; return s - Math.floor(s); };
  const n = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let fx = x - ix, fy = y - iy, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(ix, iy, iz), h(ix + 1, iy, iz), fx), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), fx), fy),
      l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), fx), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), fx), fy), fz) * 2 - 1;
  };
  return (x, y, z) => n(x, y, z) * 0.6 + n(x * 2.1, y * 2.1, z * 2.1) * 0.28 + n(x * 4.7, y * 4.7, z * 4.7) * 0.12;
}

const GEOS = {};
// Geometría de una roca de radio ~1, apoyada en y = 0 (con un poco enterrado). variante: 0, 1, 2…
export function geoRocaForma(forma, variante = 0) {
  const vIdx = Math.abs(Math.floor(Number(variante) || 0));
  if (!FORMAS.includes(forma)) forma = FORMAS[vIdx % FORMAS.length];
  const clave = forma + vIdx;
  if (GEOS[clave]) return GEOS[clave];
  const sem = vIdx * 7.31 + FORMAS.indexOf(forma) * 3.17 + 1;
  const N = ruido3(sem);
  let azarS = Math.floor(sem * 1000) + 7;
  const azar = () => { azarS = (azarS * 16807) % 2147483647; return azarS / 2147483647; };
  let g = new THREE.IcosahedronGeometry(1, 5);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const esc = { canto: [1, 0.72, 0.86], losa: [1.35, 0.32, 1.0], bloque: [1, 0.9, 0.85], aguja: [0.5, 1.9, 0.55], partida: [1.05, 0.8, 0.9], risco: [0.62, 2.1, 0.55] }[forma];
  const amp = { canto: 0.12, losa: 0.08, bloque: 0.16, aguja: 0.14, partida: 0.12, risco: 0.07 }[forma];
  // planos de fractura: caras planas como de roca rota (los cantos rodados casi no tienen)
  const nPlanos = { canto: 1, losa: 4, bloque: 7, aguja: 5, partida: 4, risco: 13 }[forma];
  const planos = [];
  for (let k = 0; k < nPlanos; k++) {
    const t = azar() * Math.PI * 2;
    // risco: caras casi verticales (columna de roca rota) y dos o tres cortes inclinados arriba
    const f = forma === 'risco' ? (k < 10 ? Math.PI / 2 + (azar() - 0.5) * 0.35 : 0.35 + azar() * 0.6) : Math.acos(azar() * 1.6 - 0.6);
    const n = new THREE.Vector3(Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t));
    const d = forma === 'canto' ? 0.85 : forma === 'risco' ? (k < 10 ? 0.5 + azar() * 0.25 : 0.62 + azar() * 0.2) : 0.55 + azar() * 0.3;
    planos.push({ n, d, dureza: forma === 'canto' ? 0.5 : forma === 'risco' ? 1 : 0.92 });
  }
  const v = new THREE.Vector3();
  const grieta = forma === 'partida' ? new THREE.Vector3(Math.cos(sem), 0.15, Math.sin(sem)).normalize() : null;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const r = 1 + N(v.x * 1.6, v.y * 1.6, v.z * 1.6) * amp * 2.2;
    v.multiplyScalar(r);
    for (const pl of planos) { const d = v.dot(pl.n); if (d > pl.d) v.addScaledVector(pl.n, -(d - pl.d) * pl.dureza); }
    if (grieta) { // la grieta: un surco profundo que parte la roca en dos
      const d = v.dot(grieta), w = 0.09;
      if (Math.abs(d) < w) v.addScaledVector(v.clone().setY(0).normalize(), -0.45 * (1 - Math.abs(d) / w) * Math.max(0, v.y + 0.3));
      v.addScaledVector(grieta, Math.sign(d) * 0.06);
    }
    v.set(v.x * esc[0], v.y * esc[1], v.z * esc[2]);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y, alto = g.boundingBox.max.y - y0;
  g.translate(0, -y0 - alto * 0.24, 0); // bien enterrada: en las laderas no se queda en el aire
  // aplana lo que queda bajo el suelo para que no asome por las laderas
  for (let i = 0; i < p.count; i++) if (p.getY(i) < -alto * 0.14) p.setY(i, -alto * 0.14 + (p.getY(i) + alto * 0.14) * 0.6);
  g.computeVertexNormals();
  // color por vértice: más oscuro abajo (suciedad y sombra de contacto), algo más claro arriba
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / alto;
    const c = Math.min(1.08, 0.58 + Math.min(1, Math.max(0, y + 0.1) * 2.2) * 0.42 + N(p.getX(i) * 3, p.getY(i) * 3, p.getZ(i) * 3) * 0.08);
    col[i * 3] = c; col[i * 3 + 1] = c * 0.98; col[i * 3 + 2] = c * 0.95;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const norm = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const ax = Math.abs(norm.getX(i)), ay = Math.abs(norm.getY(i)), az = Math.abs(norm.getZ(i));
    let u, vv;
    if (ay >= ax && ay >= az) { u = px * 0.55; vv = pz * 0.55; }
    else if (ax >= az) { u = pz * 0.55; vv = py * 0.55; }
    else { u = px * 0.55; vv = py * 0.55; }
    uv[i * 2] = u;
    uv[i * 2 + 1] = vv;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.userData.compartida = true;
  return (GEOS[clave] = g);
}

// Geometría orgánica específica para bloques/salientes de roca 3D en paredes de acantilados (centrada para empotrarse)
let GEO_BOULDER_ACANTILADO = null;
export function geoBoulderAcantilado() {
  if (GEO_BOULDER_ACANTILADO) return GEO_BOULDER_ACANTILADO;
  const N = ruido3(47.13);
  let azarS = 9137;
  const azar = () => { azarS = (azarS * 16807) % 2147483647; return azarS / 2147483647; };
  let g = new THREE.IcosahedronGeometry(1, 4);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;

  // Planos de fractura geológica y cornisas angulares para captar luz rasante y proyectar sombras nítidas
  const planos = [];
  for (let k = 0; k < 10; k++) {
    const t = azar() * Math.PI * 2;
    const f = k < 3 ? (0.18 + azar() * 0.45) : Math.acos(azar() * 1.7 - 0.85);
    const n = new THREE.Vector3(Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)).normalize();
    const d = 0.56 + azar() * 0.28;
    planos.push({ n, d, dureza: 0.86 });
  }

  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const nMacro = N(v.x * 1.45, v.y * 1.75, v.z * 1.45);
    const nEstrato = Math.sin(v.y * 6.5 + nMacro * 2.2) * 0.085;
    const r = 1 + nMacro * 0.28 + nEstrato;
    v.multiplyScalar(r);
    for (const pl of planos) {
      const d = v.dot(pl.n);
      if (d > pl.d) v.addScaledVector(pl.n, -(d - pl.d) * pl.dureza);
    }
    // Proporción de bloque saliente de acantilado (ancho en estratos, buen volumen frontal)
    v.set(v.x * 1.18, v.y * 0.86, v.z * 0.96);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();

  // Sombreado de cavidad sutil por vértice (mantiene detalle en sombra sin ennegrecer)
  const col = new Float32Array(p.count * 3);
  const norm = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const ny = norm.getY(i);
    const c = Math.min(1.12, 0.80 + Math.max(0, ny * 0.5 + 0.5) * 0.22 + N(px * 2.8, py * 2.8, pz * 2.8) * 0.08);
    col[i * 3] = c; col[i * 3 + 1] = c * 0.98; col[i * 3 + 2] = c * 0.95;
    const ax = Math.abs(norm.getX(i)), ay = Math.abs(ny), az = Math.abs(norm.getZ(i));
    if (ay >= ax && ay >= az) { uv[i * 2] = px * 0.42; uv[i * 2 + 1] = pz * 0.42; }
    else if (ax >= az) { uv[i * 2] = pz * 0.42; uv[i * 2 + 1] = py * 0.42; }
    else { uv[i * 2] = px * 0.42; uv[i * 2 + 1] = py * 0.42; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.userData.compartida = true;
  return (GEO_BOULDER_ACANTILADO = g);
}

// Calcula normales nítidas en aristas mayores al ángulo umbral (mantiene caras planas limpias y aristas vivas)
function aplicarNormalesAristas(geo, cosUmbral) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const nTri = Math.floor(pos.count / 3);
  const fNorm = new Float32Array(nTri * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), fn = new THREE.Vector3();
  const grupos = new Map();

  for (let t = 0; t < nTri; t++) {
    const i0 = t * 3, i1 = i0 + 1, i2 = i0 + 2;
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    c.fromBufferAttribute(pos, i2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    fn.crossVectors(ab, ac);
    const len = fn.length();
    if (len > 1e-8) fn.divideScalar(len); else fn.set(0, 1, 0);
    fNorm[t * 3] = fn.x; fNorm[t * 3 + 1] = fn.y; fNorm[t * 3 + 2] = fn.z;
    for (let k = 0; k < 3; k++) {
      const vi = i0 + k;
      const key = `${Math.round(pos.getX(vi) * 1000)},${Math.round(pos.getY(vi) * 1000)},${Math.round(pos.getZ(vi) * 1000)}`;
      let arr = grupos.get(key);
      if (!arr) { arr = []; grupos.set(key, arr); }
      arr.push(vi);
    }
  }

  const outN = new Float32Array(pos.count * 3);
  for (const verts of grupos.values()) {
    for (let i = 0; i < verts.length; i++) {
      const vi = verts[i], ti = Math.floor(vi / 3) * 3;
      const fx = fNorm[ti], fy = fNorm[ti + 1], fz = fNorm[ti + 2];
      let nx = fx, ny = fy, nz = fz;
      for (let j = 0; j < verts.length; j++) {
        if (i === j) continue;
        const tj = Math.floor(verts[j] / 3) * 3;
        const gx = fNorm[tj], gy = fNorm[tj + 1], gz = fNorm[tj + 2];
        if (fx * gx + fy * gy + fz * gz >= cosUmbral) {
          nx += gx; ny += gy; nz += gz;
        }
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      outN[vi * 3] = nx / l; outN[vi * 3 + 1] = ny / l; outN[vi * 3 + 2] = nz / l;
    }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(outN, 3));
  return g;
}

function rellenarAtributosFormacion(g, ruido, sesgoOscuro) {
  const p = g.attributes.position;
  const norm = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const uv = new Float32Array(p.count * 2);
  const base = sesgoOscuro || 0.94;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const nx = norm.getX(i), ny = norm.getY(i), nz = norm.getZ(i);
    // Color de vértice neutro y luminoso para fundirse 1:1 con el shader del acantilado sin oscurecerse
    const luzArriba = Math.max(0, ny * 0.5 + 0.5);
    const c = Math.min(1.06, Math.max(0.84, base + (luzArriba - 0.45) * 0.14 + ruido(px * 2.2, py * 2.2, pz * 2.2) * 0.06));
    col[i * 3] = c; col[i * 3 + 1] = c * 0.995; col[i * 3 + 2] = c * 0.985;
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    if (ay >= ax && ay >= az) { uv[i * 2] = px * 0.35; uv[i * 2 + 1] = pz * 0.35; }
    else if (ax >= az) { uv[i * 2] = pz * 0.35; uv[i * 2 + 1] = py * 0.35; }
    else { uv[i * 2] = px * 0.35; uv[i * 2 + 1] = py * 0.35; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.computeBoundingSphere();
  g.userData.compartida = true;
  return g;
}

// Formaciones rocosas globales de acantilado (contrafuertes angulosos, estratos, columnas de basalto u obsidiana)
const GEO_FORMACION = {};
export function geoFormacionAcantilado(estilo) {
  const key = (estilo === 'caliza_estratificada' || estilo === 'granito_anguloso' || estilo === 'basalto_columnar' || estilo === 'volcanica_obsidiana')
    ? estilo : 'granito_anguloso';
  if (GEO_FORMACION[key]) return GEO_FORMACION[key];

  if (key === 'basalto_columnar') {
    const N = ruido3(911);
    const cols = [
      { x: 0.00, z: 0.00, r: 0.44, h: 2.38, y0: -0.04, rx: 0.02, rz: -0.02, rot: 0.10 },
      { x: -0.56, z: 0.18, r: 0.39, h: 1.96, y0: -0.22, rx: -0.04, rz: 0.05, rot: 0.42 },
      { x: 0.56, z: 0.14, r: 0.38, h: 2.08, y0: -0.18, rx: 0.03, rz: -0.04, rot: 0.85 },
      { x: -0.30, z: -0.46, r: 0.41, h: 2.26, y0: -0.06, rx: -0.03, rz: -0.02, rot: 0.25 },
      { x: 0.34, z: -0.44, r: 0.40, h: 2.18, y0: -0.10, rx: 0.02, rz: 0.03, rot: 0.62 },
      { x: -0.18, z: 0.52, r: 0.35, h: 1.54, y0: -0.42, rx: 0.05, rz: 0.02, rot: 0.98 },
      { x: 0.38, z: 0.50, r: 0.33, h: 1.38, y0: -0.50, rx: 0.04, rz: -0.05, rot: 0.52 }
    ];
    const partes = [];
    const mtx = new THREE.Matrix4();
    const eul = new THREE.Euler();
    const posM = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3(1, 1, 1);
    for (let idx = 0; idx < cols.length; idx++) {
      const c = cols[idx];
      const cyl = new THREE.CylinderGeometry(c.r * 0.96, c.r * 1.05, c.h, 6, 3, false);
      const cp = cyl.attributes.position;
      const tiltX = (idx % 2 === 0 ? 1 : -1) * 0.11;
      const tiltZ = ((idx % 3) - 1) * 0.09;
      for (let i = 0; i < cp.count; i++) {
        let vx = cp.getX(i), vy = cp.getY(i), vz = cp.getZ(i);
        // Plano de fractura inclinado en la coronación de cada prisma hexagonal
        if (vy > c.h * 0.38) vy += vx * tiltX + vz * tiltZ;
        // Micro-escalones horizontales de enfriamiento del basalto
        const qy = Math.sin(vy * 5.2 + idx * 1.7) * 0.018;
        vx *= 1 + qy; vz *= 1 + qy;
        cp.setXYZ(i, vx, vy, vz);
      }
      eul.set(c.rx, c.rot, c.rz, 'YXZ');
      quat.setFromEuler(eul);
      posM.set(c.x, c.y0, c.z);
      mtx.compose(posM, quat, scl);
      cyl.applyMatrix4(mtx);
      partes.push(cyl.toNonIndexed());
    }
    let totalVerts = 0;
    for (const pt of partes) totalVerts += pt.attributes.position.count;
    const mergedPos = new Float32Array(totalVerts * 3);
    let off = 0;
    for (const pt of partes) {
      mergedPos.set(pt.attributes.position.array, off);
      off += pt.attributes.position.array.length;
      pt.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    g.computeVertexNormals();
    rellenarAtributosFormacion(g, N, 0.95);
    return (GEO_FORMACION[key] = g);
  }

  let sem = 823, sx = 1.24, sy = 1.38, sz = 1.10, cosUmbral = 0.82;
  if (key === 'caliza_estratificada') { sem = 617; sx = 1.50; sy = 1.04; sz = 1.12; cosUmbral = 0.84; }
  else if (key === 'volcanica_obsidiana') { sem = 947; sx = 1.12; sy = 1.54; sz = 1.06; cosUmbral = 0.92; }

  const raw = new THREE.IcosahedronGeometry(1, 3);
  const p = raw.attributes.position;
  const N = ruido3(sem);
  let s = sem * 131 + 19;
  const azar = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  const planos = [];
  if (key === 'caliza_estratificada') {
    // 2 planos de techo/base horizontales + 10 diaclasas verticales/oblicuas nítidas
    planos.push({ n: new THREE.Vector3(0.06, 0.995, -0.05).normalize(), d: 0.72, dureza: 0.96 });
    planos.push({ n: new THREE.Vector3(-0.05, -0.996, 0.04).normalize(), d: 0.76, dureza: 0.94 });
    for (let k = 0; k < 10; k++) {
      const ang = (k / 10) * Math.PI * 2 + (azar() - 0.5) * 0.42;
      const tilt = (azar() - 0.5) * 0.36;
      const n = new THREE.Vector3(Math.cos(ang), tilt, Math.sin(ang)).normalize();
      planos.push({ n, d: 0.62 + azar() * 0.22, dureza: 0.96 });
    }
  } else if (key === 'volcanica_obsidiana') {
    // 16 fracturas muy afiladas y diagonales con aristas vivas
    for (let k = 0; k < 16; k++) {
      const t = (k / 16) * Math.PI * 2 + (azar() - 0.5) * 0.35;
      const f = k < 4 ? (0.28 + azar() * 0.35) : (0.72 + azar() * 1.45);
      const n = new THREE.Vector3(Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)).normalize();
      planos.push({ n, d: 0.48 + azar() * 0.28, dureza: 0.985 });
    }
  } else {
    // Granito anguloso: 14 grandes planos de fractura monolítica formando contrafuertes macizos
    for (let k = 0; k < 14; k++) {
      const t = (k / 14) * Math.PI * 2 + (azar() - 0.5) * 0.45;
      const f = k < 3 ? (0.22 + azar() * 0.40) : Math.acos(azar() * 1.65 - 0.82);
      const n = new THREE.Vector3(Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)).normalize();
      planos.push({ n, d: 0.54 + azar() * 0.26, dureza: 0.97 });
    }
  }

  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const nMacro = N(v.x * 1.35, v.y * 1.45, v.z * 1.35);
    let r = 1.0 + nMacro * 0.24;
    if (key === 'caliza_estratificada') {
      // Estratos horizontales escalonados muy marcados en caliza
      const banda = Math.sin(v.y * 10.5 + nMacro * 1.1);
      const escalon = Math.tanh(banda * 2.4) * 0.11 + Math.sin(v.y * 21.0) * 0.025;
      r += escalon;
    } else if (key === 'volcanica_obsidiana') {
      // Crestas afiladas verticales y fractura concoidea
      const arista = Math.abs(N(v.x * 2.4, v.y * 1.1, v.z * 2.4));
      r += (0.5 - arista) * 0.28;
    } else {
      // Granito: bloques rotos con leves planos subhorizontales
      r += Math.sin(v.y * 4.8 + nMacro * 2.0) * 0.045;
    }
    v.multiplyScalar(r);
    for (const pl of planos) {
      const d = v.dot(pl.n);
      if (d > pl.d) v.addScaledVector(pl.n, -(d - pl.d) * pl.dureza);
    }
    // Ensanchar ligeramente la base para que el contrafuerte se asiente firme en la ladera
    const baseExpand = 1.0 + Math.max(0, -v.y) * (key === 'volcanica_obsidiana' ? 0.22 : 0.16);
    v.set(v.x * sx * baseExpand, v.y * sy, v.z * sz * baseExpand);
    p.setXYZ(i, v.x, v.y, v.z);
  }

  const g = aplicarNormalesAristas(raw, cosUmbral);
  raw.dispose();
  rellenarAtributosFormacion(g, N, 0.95);
  return (GEO_FORMACION[key] = g);
}

const TEX = {}, MATS = {};
let pbrRocasActivo = true;
const ATMO_ROCA = {
  uNeblinaCalida: { value: 0.65 },
  uColorBrumaCalida: { value: new THREE.Color('#b6c8d6') },
  uBaseAltura: { value: 4.5 }
};
export function setAtmosferaRocas(intensidad, color, baseAltura) {
  if (intensidad != null) ATMO_ROCA.uNeblinaCalida.value = intensidad;
  if (color) ATMO_ROCA.uColorBrumaCalida.value.copy(color);
  if (baseAltura != null) ATMO_ROCA.uBaseAltura.value = baseAltura;
}
export function setPBRRocas(activo) {
  pbrRocasActivo = !!activo;
  const ns = pbrRocasActivo ? 1.56 : 0.0;
  for (const m of Object.values(MATS)) {
    if (m.normalScale) m.normalScale.set(ns, ns);
    m.roughness = pbrRocasActivo ? 0.90 : 0.72;
    m.envMapIntensity = pbrRocasActivo ? 1.55 : 0.75;
  }
}
function textura(nombre, normal) {
  const k = nombre + (normal ? '_n' : '');
  if (!TEX[k]) {
    const t = new THREE.TextureLoader().load(rutaMundos('assets/rocas/' + k + '.jpg'));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (!normal) t.colorSpace = THREE.SRGBColorSpace;
    TEX[k] = t;
  }
  return TEX[k];
}

// Material de roca con la foto «piedra» (granito, gris, musgo, estratos, ocre, oscura) proyectada en 3 ejes.
// metrosPorFoto: cuántos metros cubre una repetición de la foto.
// tinte (opcional): color que multiplica la foto (para rocas sueltas; las instanciadas lo llevan por instancia).
export function materialRoca(piedra, metrosPorFoto, tinte) {
  if (!PIEDRAS.some(p => p[0] === piedra) || piedra === 'mezcla') piedra = 'granito';
  const clave = piedra + (metrosPorFoto || 2.2) + (tinte ? '#' + tinte.getHexString() : '');
  if (MATS[clave]) return MATS[clave];
  const ns = pbrRocasActivo ? 1.56 : 0.0;
  const m = new THREE.MeshStandardMaterial({
    map: textura(piedra), normalMap: textura(piedra, true), normalScale: new THREE.Vector2(ns, ns),
    vertexColors: true, roughness: pbrRocasActivo ? 0.90 : 0.72, metalness: 0,
    envMapIntensity: pbrRocasActivo ? 1.55 : 0.75
  });
  if (tinte) m.color.copy(tinte);
  const esc = { value: 1 / (metrosPorFoto || 2.2) }, gan = { value: GANANCIA[piedra] || 1.25 }, nieve = { value: piedra === 'nevada' ? 1.0 : 0.0 };
  m.userData.unible = true; // el shader solo usa la posición del mundo (js/unir-piezas.js)
  m.onBeforeCompile = sh => {
    sh.uniforms.uEscalaRoca = esc;
    sh.uniforms.uGananciaRoca = gan;
    sh.uniforms.uNieveRoca = nieve;
    sh.uniforms.uNeblinaCalida = ATMO_ROCA.uNeblinaCalida;
    sh.uniforms.uColorBrumaCalida = ATMO_ROCA.uColorBrumaCalida;
    sh.uniforms.uBaseAltura = ATMO_ROCA.uBaseAltura;
    sh.vertexShader = 'varying vec3 vPosRoca;\nvarying vec3 vNorRoca;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        vec4 pR = vec4(transformed, 1.0);
        vec3 nR = objectNormal;
        #ifdef USE_INSTANCING
          pR = instanceMatrix * pR;
          nR = mat3(instanceMatrix) * nR;
        #endif
        vPosRoca = (modelMatrix * pR).xyz;
        vNorRoca = normalize(mat3(modelMatrix) * nR);
      }`);
    sh.fragmentShader = `uniform float uEscalaRoca;
      uniform float uGananciaRoca;
      uniform float uNieveRoca;
      uniform float uNeblinaCalida;
      uniform float uBaseAltura;
      uniform vec3 uColorBrumaCalida;
      varying vec3 vPosRoca;
      varying vec3 vNorRoca;
      float ruidoRoca(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
        float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
    ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 nRoca = normalize(vNorRoca);
        vec3 bRoca = pow(abs(nRoca), vec3(4.0)); bRoca /= (bRoca.x + bRoca.y + bRoca.z);
        vec3 pRoca = vPosRoca * uEscalaRoca;
        mat2 giroR = mat2(0.8, -0.6, 0.6, 0.8);
        vec2 qX = giroR * (pRoca.zy * 0.29) + vec2(0.31, 0.17);
        vec2 qY = giroR * (pRoca.xz * 0.29) + vec2(0.19, 0.43);
        vec2 qZ = giroR * (pRoca.xy * 0.29) + vec2(0.41, 0.23);
        float nMezR = smoothstep(0.20, 0.80,
          ruidoRoca(pRoca.zy * 0.24 + 4.1) * bRoca.x +
          ruidoRoca(pRoca.xz * 0.24 - 2.7) * bRoca.y +
          ruidoRoca(pRoca.xy * 0.24 + 7.3) * bRoca.z
        );
        float wMacroR = mix(0.18, 0.80, nMezR);
        vec4 cRoca = texture2D(map, pRoca.zy) * bRoca.x + texture2D(map, pRoca.xz) * bRoca.y + texture2D(map, pRoca.xy) * bRoca.z;
        vec4 c2Roca = texture2D(map, qX) * bRoca.x + texture2D(map, qY) * bRoca.y + texture2D(map, qZ) * bRoca.z;
        vec3 colRoca = mix(cRoca.rgb, c2Roca.rgb, wMacroR);
        // Variación mineral pizarra fría + contraste de vetas/grietas para evitar bloques lisos y pardos
        float varMinR = ruidoRoca(vPosRoca.xy * 0.055 + vec2(vPosRoca.z * 0.045, 3.7));
        float grietaR = smoothstep(0.18, 0.84, ruidoRoca(vPosRoca.xz * 0.16 + vec2(vPosRoca.y * 0.24, -1.9)));
        float lumRoca = dot(colRoca, vec3(0.299, 0.587, 0.114));
        vec3 pizarraR = vec3(lumRoca) * mix(vec3(0.84, 0.88, 0.93), vec3(0.97, 0.99, 1.02), varMinR);
        colRoca = mix(colRoca, pizarraR, 0.42);
        colRoca *= mix(0.80, 1.14, grietaR);
        if (uNieveRoca > 0.5) {
          float nNieve = (ruidoRoca(vPosRoca.xz * 0.42 + 2.1) - 0.5) * 0.26;
          float mantoNieve = smoothstep(0.46, 0.84, nRoca.y + nNieve);
          colRoca = mix(colRoca, vec3(0.89, 0.93, 0.97), mantoNieve * 0.68);
        } else {
          // Parches orgánicos de musgo oscuro en caras superiores de las rocas (normal Y alta)
          float nMusgoR = ruidoRoca(vPosRoca.xz * 0.28 + 5.4) * 0.62 + ruidoRoca(vPosRoca.xz * 0.92 - 3.1) * 0.38;
          float parMusgoR = smoothstep(0.46, 0.80, nRoca.y + (nMusgoR - 0.48) * 0.42) * smoothstep(0.28, 0.72, nMusgoR);
          vec3 colMusgoR = mix(vec3(0.16, 0.24, 0.13), vec3(0.24, 0.32, 0.18), varMinR);
          colRoca = mix(colRoca, colMusgoR, parMusgoR * 0.52);
        }
        diffuseColor *= vec4(colRoca * uGananciaRoca, cRoca.a);`)
      .replace('#include <normal_fragment_maps>', `
        {
          vec3 nx = mix(texture2D(normalMap, pRoca.zy).xyz, texture2D(normalMap, qX).xyz, wMacroR * 0.65) * 2.0 - 1.0;
          vec3 ny = mix(texture2D(normalMap, pRoca.xz).xyz, texture2D(normalMap, qY).xyz, wMacroR * 0.65) * 2.0 - 1.0;
          vec3 nz = mix(texture2D(normalMap, pRoca.xy).xyz, texture2D(normalMap, qZ).xyz, wMacroR * 0.65) * 2.0 - 1.0;
          nx = vec3(nx.xy * normalScale + nRoca.zy, abs(nx.z) * nRoca.x);
          ny = vec3(ny.xy * normalScale + nRoca.xz, abs(ny.z) * nRoca.y);
          nz = vec3(nz.xy * normalScale + nRoca.xy, abs(nz.z) * nRoca.z);
          vec3 wRoca = normalize(nx.zyx * bRoca.x + ny.xzy * bRoca.y + nz.xyz * bRoca.z);
          normal = normalize((viewMatrix * vec4(wRoca, 0.0)).xyz);
        }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        {
          // Suelo mínimo de luz ambiental/IBL en caras en sombra para no empastar a negro y conservar el relieve del normalMap
          vec3 nPertW = normalize((vec4(geometryNormal, 0.0) * viewMatrix).xyz);
          float relieveSky = clamp(0.56 + 0.44 * (nPertW.y * 0.68 + 0.32), 0.36, 1.12);
          float relieveFacet = 0.86 + 0.24 * clamp(dot(nPertW, normalize(vec3(0.45, 0.75, -0.48))) * 0.5 + 0.5, 0.0, 1.0);
          float facRelieve = relieveSky * relieveFacet;
          vec3 cieloRef = vec3(0.24, 0.28, 0.34);
          #if ( NUM_HEMI_LIGHTS > 0 )
            cieloRef = max(hemisphereLights[ 0 ].skyColor * 0.55 + hemisphereLights[ 0 ].groundColor * 0.45, vec3(0.05));
          #endif
          float luzDirL = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
          float enSombra = 1.0 - smoothstep(0.02, 0.32, luzDirL);
          vec3 pisoAmb = cieloRef * (0.48 * facRelieve);
          irradiance = max(irradiance, pisoAmb * (0.65 + 0.35 * enSombra));
          iblIrradiance = max(iblIrradiance, pisoAmb * (0.38 + 0.32 * enSombra));
        }`)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        {
          if (uNeblinaCalida > 0.001) {
            float dCamR = length(cameraPosition - vPosRoca);
            float fDistR = smoothstep(26.0, 138.0, dCamR);
            float altRelR = smoothstep(5.0, 40.0, vPosRoca.y - uBaseAltura);
            float brumaR = clamp((fDistR * 0.24 + fDistR * altRelR * 0.22) * uNeblinaCalida, 0.0, 0.38);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uColorBrumaCalida, brumaR);
            // Perspectiva aérea suave sincronizada con el horizonte del skybox en rocas y riscos lejanos
            float fLejosR = smoothstep(72.0, 310.0, dCamR);
            float altHorizR = smoothstep(3.0, 52.0, vPosRoca.y - uBaseAltura);
            float brumaHorizR = clamp(fLejosR * (0.44 + 0.34 * altHorizR) * smoothstep(0.0, 0.35, uNeblinaCalida) * (0.62 + 0.38 * uNeblinaCalida), 0.0, 0.78);
            #ifdef USE_FOG
              vec3 colHorizR = mix(uColorBrumaCalida, fogColor, 0.84);
            #else
              vec3 colHorizR = uColorBrumaCalida;
            #endif
            gl_FragColor.rgb = mix(gl_FragColor.rgb, colHorizR, brumaHorizR);
          }
        }`);
  };
  m.customProgramCacheKey = () => 'roca-triplanar-v7';
  return (MATS[clave] = m);
}

// Piedras que usa un pedregal en modo «mezcla», según su semilla (dos parecidas, como en un mismo terreno)
export function piedrasDe(piedra, semilla) {
  if (piedra && piedra !== 'mezcla') return [piedra];
  const juegos = [['granito', 'gris'], ['gris', 'musgo'], ['granito', 'musgo'], ['estratos', 'gris'], ['ocre', 'estratos'], ['oscura', 'gris']];
  return juegos[Math.abs(semilla | 0) % juegos.length];
}

// Tinte de las rocas a partir del color elegido: el gris por defecto deja la foto tal cual; otro color la tiñe
export function tinteRoca(color) {
  const c = new THREE.Color(color || '#7d7a74');
  const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return c.multiplyScalar(1 / Math.max(0.05, l)).lerp(new THREE.Color(1, 1, 1), 0.35);
}
// Forma de cada roca en el modo «variada»: más cantos y bloques, menos agujas
export function formaAzar(t) {
  return t < 0.33 ? 'canto' : t < 0.58 ? 'bloque' : t < 0.74 ? 'losa' : t < 0.9 ? 'partida' : 'aguja';
}
