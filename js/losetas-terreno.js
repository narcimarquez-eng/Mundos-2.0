// El terreno es una sola malla del tamaño del mapa: sin esto se dibuja entera aunque solo se vea un trozo (en un mapa de 768 m son
// casi 300 000 triángulos, y otra vez por cada mapa de sombra). partirEnLosetas ordena sus triángulos por losetas y, en cada
// dibujo, pide solo las que caen en esa cámara o en ese mapa de sombra. La forma, el material y los vértices son los mismos.
import * as THREE from 'three';
import { cajaFuera, porLosetas, tandas } from './recorte-sombras.js';

const LADO = 48, MAX_ORDENES = 6; // m de lado de cada loseta; órdenes de dibujo que puede gastar en una pasada
const _f = new THREE.Frustum(), _m = new THREE.Matrix4();

const queSeVe = (malla, cam, planos) => {
  _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
  return tandas(malla.userData.losetas, caja => !cajaFuera(_f.planes, caja, malla.matrixWorld, planos), MAX_ORDENES);
};
// Dibuja todas las tandas menos la última, que deja puesta para que la dibuje Three.js
function pedir(r, malla, cam, escena, geo, material, l) {
  if (!l.length) { geo.setDrawRange(0, -1); return; }
  if (l.length > 1) malla.normalMatrix.getNormalMatrix(malla.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, malla.matrixWorld)); // Three.js las calcula después de esto: sin ellas, la luz de estas tandas sería la de la cámara anterior
  l.forEach((t, i) => { geo.setDrawRange(t.desde, t.fin - t.desde); if (i < l.length - 1) r.renderBufferDirect(cam, escena, geo, material, malla, null); });
}

export function partirEnLosetas(malla, lado = LADO) {
  const { indice, tramos } = porLosetas(malla.geometry, lado); if (tramos.length < 4) return 0;
  malla.geometry.setIndex(indice); malla.userData.losetas = tramos;
  malla.onBeforeRender = function (r, escena, cam, geo, material) { pedir(r, this, cam, escena, geo, material, queSeVe(this, cam, 6)); };
  malla.onAfterRender = (r, e, c, geo) => geo.setDrawRange(0, Infinity);
  malla.onBeforeShadow = function (r, o, cam, camSombra, geo, material) { pedir(r, this, camSombra, null, geo, material, queSeVe(this, camSombra, 4)); }; // hacia la luz no se recorta
  malla.onAfterShadow = (r, o, c, s, geo) => geo.setDrawRange(0, Infinity);
  return tramos.length;
}
// Tras cambiar las alturas: las cajas de las losetas
export function medirLosetas(malla) {
  const l = malla.userData.losetas; if (!l) return; const p = malla.geometry.attributes.position, ix = malla.geometry.index, v = new THREE.Vector3();
  for (const t of l) { t.caja.makeEmpty(); for (let i = t.desde; i < t.desde + t.n; i++) t.caja.expandByPoint(v.fromBufferAttribute(p, ix.getX(i))); }
}
