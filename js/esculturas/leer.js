// Lee las piezas esculpidas con Blender (tools/blender/): mallas ligeras que conservan las normales y la sombra de la
// pieza detallada. Devuelve { geo, sombra }: la geometría con position, normal e índice, y cuánto cielo ve cada vértice (0–1).
import * as THREE from 'three';

export function leerEscultura(pieza) {
  const [n, m, paso, datos] = pieza, s = atob(datos), u = new Uint8Array(s.length);
  for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i);
  const b = u.buffer, q = n * 6 + m * 2, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(b, 0, n * 3), v => v * paso), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(b, q, n * 3), v => v / 127), 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(n * 6, q)), 1));
  return { geo, sombra: Float32Array.from(new Uint8Array(b, q + n * 3, n), v => v / 255) };
}
