// Entrada de una mazmorra en el mapa: pórtico de piedra con un hueco por el que se baja (js/mazmorras/).
import * as THREE from 'three';
import { Taller, arcoPiedra } from '../mazmorras/piezas.js';
import { crearMaterialPolyHaven, asegurarUV2 } from '../fotorrealismo.js';

export function crearEntradaMazmorra() {
  const T = new Taller(); T.en(0, 0, 0);
  const cuerpo = (...a) => T.caja(...a);
  cuerpo(0, -1.2, -2.4, 5.8, 5.4, 4); cuerpo(0, 4.2, -2.3, 6.3, 0.35, 4.4, 0.08); // cuerpo y cornisa
  for (const s of [-1, 1]) { cuerpo(s * 2.05, -1.2, 0.45, 1.3, 1.75, 1.7, 0.08); cuerpo(s * 2.05, 0.55, 0.45, 0.95, 3.1, 1.25, 0, 0.94); cuerpo(s * 2.05, 3.65, 0.45, 1.25, 0.45, 1.55, 0.08); }
  cuerpo(0, 4.1, 0.45, 5.5, 0.6, 1.5, 0.08);
  T.cara([[-2.9, 4.7, 1.1], [2.9, 4.7, 1.1], [0, 6.2, 1.1]], [0, 0, 1]); T.cara([[-2.9, 4.7, -0.3], [2.9, 4.7, -0.3], [0, 6.2, -0.3]], [0, 0, -1]); // frontón
  for (const s of [-1, 1]) T.cara([[s * 3.1, 4.65, 1.25], [0, 6.3, 1.25], [0, 6.3, -0.45], [s * 3.1, 4.65, -0.45]], [s * 0.47, 0.88, 0]);
  arcoPiedra(T, 1.45, 2.1, 1.1, 0.5, 0.7, 0.05, 11);
  for (const s of [-1, 1]) cuerpo(s * 1.7, -0.6, 0.05, 0.5, 2.7, 0.7);
  cuerpo(0, -0.9, 0.45, 2.8, 1.03, 1.75); // umbral
  for (let k = 0; k < 3; k++) cuerpo(0, -0.9, 1.5 + k * 0.38, 4.4, 0.9 - k * 0.14 + 0.02, 0.5, 0.03);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(T.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T.uv.map(v => v / 2.6), 2)); g.setIndex(T.idx); asegurarUV2(g);
  const m = new THREE.Mesh(g, crearMaterialPolyHaven('sandstone_blocks_05', { vertexColors: false, color: '#a39c92' })); m.castShadow = m.receiveShadow = true;
  const forma = new THREE.Shape(); forma.moveTo(-1.45, 0); forma.lineTo(-1.45, 2.1); for (let k = 1; k < 16; k++) { const a = Math.PI * (1 - k / 16); forma.lineTo(Math.cos(a) * 1.45, 2.1 + Math.sin(a) * 1.1); } forma.lineTo(1.45, 2.1); forma.lineTo(1.45, 0);
  const hueco = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshBasicMaterial({ color: '#020304' })); hueco.position.set(0, 0.1, -0.36);
  const grupo = new THREE.Group(); grupo.add(m, hueco); grupo.userData.esMazmorra = true;
  return grupo;
}
