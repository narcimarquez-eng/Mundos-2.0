// Une las piezas quietas de un objeto que comparten material en una sola malla: menos órdenes de dibujo, misma imagen.
//
// Una puerta, una cueva o una hoguera se construyen con decenas de mallas pequeñas. Dibujarlas una a una cuesta más
// que sus triángulos. Aquí las que comparten material y opciones de dibujo pasan a una sola malla en el espacio de su
// raíz. Escena3D lo aplica a cada elemento recién construido (TIPOS_UNIBLES); una app puede usarlo con sus objetos.
//
// Qué NO se une, para no cambiar nada de lo que se ve o se mueve:
//  · Las piezas que el constructor anima: van en un nodo con userData.movil = true. Lo que cuelga de ese nodo se une
//    entre sí, en su espacio, y sigue moviéndose con él (una hoja de puerta, las aspas de un molino).
//    Si añades una animación que mueve, gira, escala u oculta una malla, marca esa malla o su grupo como movil.
//  · Transparentes (su orden de dibujo importa), instanciadas, con esqueleto, multimaterial, ocultas, con hijos,
//    con datos en userData o con un shader propio (salvo material.userData.unible: su shader solo usa la posición
//    del mundo).
import * as THREE from 'three';

// Elementos del motor cuyos constructores marcan sus partes móviles
export const TIPOS_UNIBLES = new Set([
  'puerta_monumental', 'cueva', 'hoguera', 'antorcha', 'molino', 'monolito', 'ruina', 'arco_roca', 'cascada',
  'portal_magico', 'cofre_tesoro', 'puente_colgante', 'faro', 'barca', 'vidriera'
]);

const MAX_VERTICES = 400000; // por malla unida: por encima se parte, para no crear búferes enormes
const _m = new THREE.Matrix4();

function sinDatos(o) {
  for (const k in o.userData) if (k !== 'movil') return false;
  return true;
}

function materialUnible(m) {
  if (!m || Array.isArray(m) || m.transparent || m.isShaderMaterial) return false;
  const propio = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
  return !propio || !!(m.userData && m.userData.unible);
}

function unible(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh) return false;
  if (!o.visible || o.children.length || o.userData.movil || !sinDatos(o) || !materialUnible(o.material)) return false;
  if (o.customDepthMaterial || o.customDistanceMaterial || o.layers.mask !== 1 || !o.frustumCulled) return false;
  if (o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return false;
  const g = o.geometry;
  if (!g || !g.attributes.position || Object.keys(g.morphAttributes).length || g.isInstancedBufferGeometry) return false;
  if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
  for (const k in g.attributes) if (g.attributes[k].isInterleavedBufferAttribute) return false;
  return true;
}

// Solo se juntan mallas que la tarjeta dibujaría igual: mismo material, sombras, orden y atributos
function claveDe(o) {
  const at = o.geometry.attributes;
  const attrs = Object.keys(at).sort().map(k => k + ':' + at[k].itemSize + (at[k].normalized ? 'n' : '') + at[k].array.constructor.name).join();
  return [o.material.uuid, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, o.renderOrder, o.name, attrs].join('|');
}

function juntar(piezas) {
  const primera = piezas[0].malla.geometry;
  let nV = 0, nI = 0;
  for (const p of piezas) { const g = p.malla.geometry; nV += g.attributes.position.count; nI += g.index ? g.index.count : g.attributes.position.count; }
  const res = new THREE.BufferGeometry();
  const destinos = {};
  for (const k of Object.keys(primera.attributes)) {
    const a = primera.attributes[k];
    destinos[k] = new a.array.constructor(nV * a.itemSize);
    res.setAttribute(k, new THREE.BufferAttribute(destinos[k], a.itemSize, a.normalized));
  }
  const indice = nV > 65535 ? new Uint32Array(nI) : new Uint16Array(nI);
  let v0 = 0, i0 = 0;
  for (const { malla, matriz } of piezas) {
    // copia transformada (posición, normal y tangente); el original puede ser compartido y no se toca
    const g = new THREE.BufferGeometry();
    for (const k in malla.geometry.attributes) {
      const a = malla.geometry.attributes[k];
      g.setAttribute(k, k === 'position' || k === 'normal' || k === 'tangent' ? a.clone() : a);
    }
    g.applyMatrix4(matriz);
    for (const k in destinos) { const a = g.attributes[k]; destinos[k].set(a.array.subarray(0, a.count * a.itemSize), v0 * a.itemSize); }
    const n = g.attributes.position.count, idx = malla.geometry.index, m = idx ? idx.count : n;
    const espejo = matriz.determinant() < 0; // una escala negativa da la vuelta a las caras
    for (let i = 0; i < m; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      indice[i0 + i] = v0 + a; indice[i0 + i + 1] = v0 + (espejo ? c : b); indice[i0 + i + 2] = v0 + (espejo ? b : c);
    }
    v0 += n; i0 += m;
  }
  res.setIndex(new THREE.BufferAttribute(indice, 1));
  const o = piezas[0].malla, malla = new THREE.Mesh(res, o.material);
  malla.name = o.name; malla.castShadow = o.castShadow; malla.receiveShadow = o.receiveShadow; malla.renderOrder = o.renderOrder;
  malla.userData.piezasUnidas = piezas.length;
  return malla;
}

// Un nodo con funciones propias (animar, alColocar…) o marcado como movil manda sobre lo que cuelga de él
function esRaizPropia(o) {
  if (o.userData.movil || o.userData.girar) return true;
  for (const k in o.userData) if (typeof o.userData[k] === 'function') return true;
  return false;
}

function unirBajo(raiz, res) {
  const grupos = new Map();
  const visitar = (o, matriz) => {
    for (const h of o.children) {
      if (!h.visible) continue; // lo oculto puede aparecer luego por su cuenta: se deja como está
      if (h.isSkinnedMesh || h.isInstancedMesh) continue;
      if (esRaizPropia(h)) { unirBajo(h, res); continue; }
      if (h.matrixAutoUpdate) h.updateMatrix();
      const mh = new THREE.Matrix4().multiplyMatrices(matriz, h.matrix);
      if (unible(h)) {
        const k = claveDe(h);
        let g = grupos.get(k); if (!g) grupos.set(k, g = []);
        g.push({ malla: h, matriz: mh });
      }
      if (h.children.length) visitar(h, mh);
    }
  };
  visitar(raiz, _m.identity().clone());
  for (const piezas of grupos.values()) {
    for (let i = 0; i < piezas.length;) {
      const lote = []; let nV = 0;
      while (i < piezas.length) {
        const n = piezas[i].malla.geometry.attributes.position.count;
        if (lote.length && nV + n > MAX_VERTICES) break;
        nV += n; lote.push(piezas[i++]);
      }
      if (lote.length < 2) continue;
      const unida = juntar(lote);
      for (const { malla } of lote) malla.parent.remove(malla);
      raiz.add(unida);
      res.antes += lote.length; res.despues++;
    }
  }
}

// Une las piezas de «raiz» (Object3D). Devuelve { antes, despues }: mallas que han pasado a cuántas.
// Las geometrías originales no se liberan aquí: recién construidas no están en la tarjeta, y pueden ser compartidas.
export function unirPiezas(raiz) {
  const res = { antes: 0, despues: 0 };
  if (raiz && raiz.children.length) unirBajo(raiz, res);
  return res;
}
