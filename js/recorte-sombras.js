// Quita trabajo a los mapas de sombra sin que se note:
//   ajustarRecorte(luz)      descarta en ese mapa las piezas que caen fuera de él. Three.js solo mira la esfera que
//                            envuelve la pieza, y la de un pueblo o una muralla es enorme: aquí se mira además su caja.
//   aligerarSombras(raiz)    a las piezas quietas con muchos triángulos les añade versiones bastas para las cascadas
//                            media y lejana, donde un texel mide 25 y 60 cm. La cercana dibuja la completa, y de las
//                            piezas grandes (las casas de un pueblo, unidas) solo las losetas que caen en su mapa.
//                            Para que una pieza no las use: malla.userData.sombraCompleta = true.
// Todas las versiones van en el mismo índice, detrás de la completa: no se gastan vértices ni órdenes de dibujo.
import * as THREE from 'three';

const CELDAS = [0.25, 0.6];  // m: lo que se funde en las cascadas media y lejana (su texel)
const LOSETA = 16;           // m: lado de las losetas en que se parte una pieza grande para la cascada cercana
const MIN_PARTIR = 24;       // m de radio a partir de los cuales se parte
const MAX_TANDAS = 4;        // órdenes de dibujo que puede gastar en la cascada cercana
const MIN_TRIANGULOS = 2500; // piezas con menos no compensan
const MAX_COPIAS = 512;      // con más copias, la caja de un InstancedMesh cuesta más de lo que ahorra

const _m = new THREE.Matrix4(), _c = new THREE.Vector3(), _h = new THREE.Vector3();
const cajas = new WeakMap(); // InstancedMesh → { caja, version, count }

function cajaDe(o) {
  if (o.isSkinnedMesh || o.isBatchedMesh || o.customDepthMaterial || o.morphTargetInfluences) return null;
  if (!o.isInstancedMesh) {
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    return o.geometry.boundingBox;
  }
  if (o.count > MAX_COPIAS) return null;
  let r = cajas.get(o);
  if (!r || r.version !== o.instanceMatrix.version || r.count !== o.count) {
    if (!r) cajas.set(o, r = { caja: null });
    r.version = o.instanceMatrix.version; r.count = o.count;
    o.computeBoundingBox(); r.caja = o.boundingBox;
  }
  return r.caja;
}

// ¿Queda la caja (en local, con su matriz) entera al otro lado de alguno de los planos?
export function cajaFuera(planos, caja, matriz, n = planos.length) {
  if (caja.isEmpty()) return false;
  caja.getCenter(_c).applyMatrix4(matriz); caja.getSize(_h).multiplyScalar(0.5);
  const e = matriz.elements;
  for (let i = 0; i < n; i++) {
    const N = planos[i].normal;
    const alcance = _h.x * Math.abs(N.x * e[0] + N.y * e[1] + N.z * e[2]) + _h.y * Math.abs(N.x * e[4] + N.y * e[5] + N.z * e[6]) +
      _h.z * Math.abs(N.x * e[8] + N.y * e[9] + N.z * e[10]);
    if (planos[i].distanceToPoint(_c) < -alcance) return true;
  }
  return false;
}

export function ajustarRecorte(luz) {
  const f = luz.shadow.getFrustum();
  if (f._conCajas) return;
  f._conCajas = true;
  const esferas = f.intersectsObject;
  f.intersectsObject = function (o) {
    if (!esferas.call(this, o)) return false;
    if (!o.isMesh) return true;
    const e = o.boundingSphere || o.geometry.boundingSphere;
    if (!e || e.radius < 4) return true; // en una pieza pequeña la esfera ya es bastante justa
    const caja = cajaDe(o);
    return !(caja && cajaFuera(this.planes, caja, o.matrixWorld, 4)); // los 4 lados; hacia la luz no se recorta
  };
}

// Índice que funde en uno los vértices que caen en la misma celda y tira los triángulos que se quedan en nada
export function indiceBasto(geo, celda) {
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count;
  const rep = new Int32Array(p.count).fill(-1), celdas = new Map(), vistos = new Set(), sal = [];
  const de = v => {
    if (rep[v] >= 0) return rep[v];
    const k = (Math.floor(p.getX(v) / celda) + 8192) * 268435456 + (Math.floor(p.getY(v) / celda) + 8192) * 16384 + Math.floor(p.getZ(v) / celda) + 8192;
    let r = celdas.get(k);
    if (r === undefined) celdas.set(k, r = v);
    return (rep[v] = r);
  };
  for (let i = 0; i + 2 < n; i += 3) {
    let a = de(ix ? ix.getX(i) : i), b = de(ix ? ix.getX(i + 1) : i + 1), c = de(ix ? ix.getX(i + 2) : i + 2);
    if (a === b || b === c || a === c) continue;
    if (b < a && b < c) [a, b, c] = [b, c, a]; else if (c < a && c < b) [a, b, c] = [c, a, b];
    const k = a + '_' + b + '_' + c;
    if (vistos.has(k)) continue;
    vistos.add(k); sal.push(a, b, c);
  }
  return sal;
}

// Reordena los triángulos por losetas (en planta, en curva de Morton para que las vecinas queden seguidas)
export function porLosetas(geo, lado) {
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, losetas = new Map(), indice = [], tramos = [];
  const v = new THREE.Vector3(), entre = q => { let r = 0; for (let i = 0; i < 12; i++) r += ((q >> i) & 1) * 4 ** i; return r; };
  for (let i = 0; i + 2 < n; i += 3) {
    const t = [0, 1, 2].map(k => (ix ? ix.getX(i + k) : i + k));
    const x = (p.getX(t[0]) + p.getX(t[1]) + p.getX(t[2])) / 3, z = (p.getZ(t[0]) + p.getZ(t[1]) + p.getZ(t[2])) / 3;
    const k = entre(Math.floor(x / lado) + 2048) + 2 * entre(Math.floor(z / lado) + 2048);
    let l = losetas.get(k);
    if (!l) losetas.set(k, l = { t: [], caja: new THREE.Box3() });
    for (const q of t) { l.t.push(q); l.caja.expandByPoint(v.fromBufferAttribute(p, q)); }
  }
  for (const k of [...losetas.keys()].sort((a, b) => a - b)) {
    const l = losetas.get(k);
    tramos.push({ desde: indice.length, n: l.t.length, caja: l.caja });
    for (const q of l.t) indice.push(q);
  }
  return { indice, tramos };
}

// Tandas de losetas seguidas que caen en el mapa; si salen muchas, junta las que tienen menos triángulos de por medio
export function tandas(tramos, dentro, maximo = MAX_TANDAS) {
  const r = [];
  for (const t of tramos) {
    if (!dentro(t.caja)) continue;
    const u = r[r.length - 1];
    if (u && u.fin === t.desde) u.fin += t.n; else r.push({ desde: t.desde, fin: t.desde + t.n });
  }
  while (r.length > maximo) {
    let k = 1;
    for (let i = 2; i < r.length; i++) if (r[i].desde - r[i - 1].fin < r[k].desde - r[k - 1].fin) k = i;
    r[k - 1].fin = r[k].fin; r.splice(k, 1);
  }
  return r;
}

const _frustum = new THREE.Frustum();
function antes(r, o, _cam, camSombra, g, material) {
  const s = g.userData.sombras, nivel = camSombra.userData.sombraBasta;
  if (nivel) { const t = s.bastas[nivel - 1]; g.setDrawRange(t[0], t[1]); return; }
  if (!s.losetas) return;
  _frustum.setFromProjectionMatrix(_m.multiplyMatrices(camSombra.projectionMatrix, camSombra.matrixWorldInverse), camSombra.coordinateSystem, camSombra.reversedDepth);
  const l = tandas(s.losetas, caja => !cajaFuera(_frustum.planes, caja, o.matrixWorld, 4));
  if (!l.length) { g.setDrawRange(0, -1); return; } // nada: Three.js no llega a dibujar
  for (let i = 0; i < l.length; i++) {
    g.setDrawRange(s.base + l[i].desde, l[i].fin - l[i].desde);
    if (i < l.length - 1) r.renderBufferDirect(camSombra, null, g, material, o, null); // la última la dibuja Three.js
  }
}
function despues(_r, _o, _cam, _s, g) { g.setDrawRange(0, g.userData.sombras.completa); }

function preparar(g, escala, radio, quieta) {
  const n = g.index ? g.index.count : g.attributes.position.count;
  const listas = CELDAS.map(c => indiceBasto(g, c / escala));
  const partida = quieta && radio > MIN_PARTIR ? porLosetas(g, LOSETA / escala) : null;
  if (listas[0].length > n * 0.85 && !(partida && partida.tramos.length > 1)) return false;
  const total = [];
  const sumar = l => { const d = total.length; for (let i = 0; i < l.length; i++) total.push(l[i]); return d; };
  if (g.index) sumar(g.index.array); else for (let i = 0; i < n; i++) total.push(i);
  const s = { completa: n, bastas: listas.map(l => (l.length ? [sumar(l), l.length] : [0, n])) };
  if (partida && partida.tramos.length > 1) { s.base = sumar(partida.indice); s.losetas = partida.tramos; }
  g.setIndex(total); g.setDrawRange(0, n);
  Object.defineProperty(g.userData, 'sombras', { value: s, enumerable: false }); // fuera del JSON; clone() la comparte, con el mismo índice
  return true;
}

// Devuelve cuántas piezas ha preparado. Se puede llamar las veces que haga falta: solo mira las nuevas.
export function aligerarSombras(raiz) {
  const nuevas = [];
  raiz.traverse(o => {
    if (!o.isMesh || !o.castShadow || o.userData.sombraVista) return;
    const g = o.geometry, m = o.material;
    if (!g || !g.attributes.position || o.isSkinnedMesh || o.isBatchedMesh) return;
    o.userData.sombraVista = true;
    if (o.userData.sombraCompleta || o.customDepthMaterial || g.isInstancedBufferGeometry || Array.isArray(m) || m.alphaTest > 0 || m.wireframe) return;
    if (Object.keys(g.morphAttributes).length || Object.prototype.hasOwnProperty.call(o, 'onBeforeShadow')) return;
    nuevas.push(o);
  });
  let hechas = 0;
  for (const o of nuevas) {
    const g = o.geometry;
    if (!g.userData.sombras) {
      if (g.userData.nCompleta || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) continue;
      const n = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (n < 200 || n * (o.isInstancedMesh ? o.instanceMatrix.count : 1) < MIN_TRIANGULOS) continue;
      o.updateWorldMatrix(true, false);
      if (o.isInstancedMesh) { o.getMatrixAt(0, _m); _m.premultiply(o.matrixWorld); } else _m.copy(o.matrixWorld);
      const escala = _m.getMaxScaleOnAxis();
      if (!(escala > 0)) continue;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (!preparar(g, escala, g.boundingSphere.radius * escala, !o.isInstancedMesh)) continue;
    }
    o.onBeforeShadow = antes; o.onAfterShadow = despues;
    hechas++;
  }
  return hechas;
}
