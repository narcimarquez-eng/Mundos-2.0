// Copias (InstancedMesh) repartidas por distancia: las cercanas con la pieza completa y las lejanas con otra más ligera.
// Con una sola malla, las cuarenta farolas de un pueblo se dibujan enteras aunque se esté a 200 m.
//   const r = new RepartoLejano(THREE, malla, { distancia: 35, lejos: 'sencilla' });  padre.add(r.lejana)
//   r.actualizar(camara)     posición de la cámara en las coordenadas del padre de la malla; rehace solo si se ha movido
// lejos: 'sencilla' (el segundo tramo del índice, js/pieza-sencilla.js), una geometría, o null (de lejos no se dibuja).
// La malla no debe cambiar después: las matrices y los colores se copian al empezar.
import { usarTramo } from './pieza-sencilla.js';

const completa = (_r, _s, _c, geo) => usarTramo(geo, false), sencilla = (_r, _s, _c, geo) => usarTramo(geo, true);
const PASO = 1.5; // m que se mueve la cámara entre dos repartos

export class RepartoLejano {
  constructor(THREE, malla, { distancia, lejos = null }) {
    this.malla = malla; this.distancia = distancia; this.n = malla.count;
    this.matrices = malla.instanceMatrix.array.slice(0, this.n * 16);
    this.colores = malla.instanceColor ? malla.instanceColor.array.slice(0, this.n * 3) : null;
    this.lejana = null; this.pos = null;
    if (lejos) {
      const l = this.lejana = new THREE.InstancedMesh(lejos === 'sencilla' ? malla.geometry : lejos, malla.material, this.n);
      if (this.colores) l.instanceColor = new THREE.InstancedBufferAttribute(this.colores.slice(), 3);
      l.name = malla.name; l.userData = Object.assign({}, malla.userData);
      l.castShadow = malla.castShadow; l.receiveShadow = malla.receiveShadow; l.renderOrder = malla.renderOrder;
      if (lejos === 'sencilla') {
        l.onBeforeRender = sencilla; malla.onBeforeRender = completa;
        l.onBeforeShadow = malla.onBeforeShadow; l.onAfterShadow = malla.onAfterShadow;
      }
      l.count = 0; l.visible = false;
    }
  }
  actualizar(p) {
    if (this.pos && (p.x - this.pos.x) ** 2 + (p.y - this.pos.y) ** 2 + (p.z - this.pos.z) ** 2 < PASO * PASO) return false;
    this.pos = { x: p.x, y: p.y, z: p.z };
    const M = this.matrices, d2 = this.distancia * this.distancia;
    let firma = '', nc = 0, nl = 0;
    const lejos = new Uint8Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const o = i * 16 + 12;
      lejos[i] = (M[o] - p.x) ** 2 + (M[o + 1] - p.y) ** 2 + (M[o + 2] - p.z) ** 2 > d2 ? 1 : 0;
      firma += lejos[i];
    }
    if (firma === this.firma) return false;
    this.firma = firma;
    for (let i = 0; i < this.n; i++) {
      const m = lejos[i] ? this.lejana : this.malla, k = lejos[i] ? nl++ : nc++;
      if (!m) continue;
      m.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), k * 16);
      if (this.colores) m.instanceColor.array.set(this.colores.subarray(i * 3, i * 3 + 3), k * 3);
    }
    this._fijar(this.malla, nc);
    if (this.lejana) this._fijar(this.lejana, nl);
    return true;
  }
  _fijar(m, n) {
    m.count = n; m.visible = n > 0;
    if (!n) return;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.boundingSphere = null; m.computeBoundingSphere(); // esfera justa: si las cercanas quedan detrás, no se dibujan
  }
}

// Copas de tarjetas (4 vértices y 2 triángulos por hoja) para verlas de lejos: una hoja de cada `cada`, más grande
export function ralearHojas({ pos, nrm, uv, idx }, cada, escala = Math.sqrt(cada)) {
  const nq = Math.floor(pos.length / 12), quedan = [];
  for (let q = 0; q < nq; q += cada) quedan.push(q);
  const s = { pos: new Float32Array(quedan.length * 12), nrm: new Float32Array(quedan.length * 12), uv: new Float32Array(quedan.length * 8), idx: new Uint16Array(quedan.length * 6) };
  quedan.forEach((q, k) => {
    for (let e = 0; e < 3; e++) {
      let c = 0;
      for (let v = 0; v < 4; v++) c += pos[q * 12 + v * 3 + e] / 4;
      for (let v = 0; v < 4; v++) s.pos[k * 12 + v * 3 + e] = c + (pos[q * 12 + v * 3 + e] - c) * escala;
    }
    s.nrm.set(nrm.subarray(q * 12, q * 12 + 12), k * 12);
    s.uv.set(uv.subarray(q * 8, q * 8 + 8), k * 8);
    for (let i = 0; i < 6; i++) s.idx[k * 6 + i] = idx[q * 6 + i] - q * 4 + k * 4;
  });
  return s;
}

// De un ramaje, solo el tronco y las ramas más grandes (piezas sueltas de la malla) hasta `maximo` triángulos
export function ramasGruesas(ramas, maximo) {
  const { pos, idx } = ramas, n = pos.length / 3, padre = Int32Array.from({ length: n }, (_, i) => i);
  const raiz = i => { while (padre[i] !== i) i = padre[i] = padre[padre[i]]; return i; };
  for (let i = 0; i < idx.length; i += 3) { const a = raiz(idx[i]); padre[raiz(idx[i + 1])] = a; padre[raiz(idx[i + 2])] = a; }
  const piezas = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const r = raiz(idx[i]);
    let p = piezas.get(r);
    if (!p) piezas.set(r, p = { area: 0, idx: [] });
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    p.area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    p.idx.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  const sal = [];
  for (const p of [...piezas.values()].sort((a, b) => b.area - a.area)) {
    if (sal.length && (sal.length + p.idx.length) / 3 > maximo) break;
    for (const v of p.idx) sal.push(v);
  }
  return Object.assign({}, ramas, { idx: Uint16Array.from(sal) });
}
