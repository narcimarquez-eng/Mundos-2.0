// Piezas de juego con acabado propio que dibuja Escena3D: la moneda acuñada y el faro (punto de control con
// props.estilo: 'faro'). Comparten geometrías y materiales: cien monedas son cien mallas de una sola geometría.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Pinta una geometría con un tono de gris por vértice (multiplica el color del material)
function tono(geo, k) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(k), 3));
  g.deleteAttribute('uv');
  return g;
}
export function formaEstrella(r1, r2, puntas = 5) {
  const f = new THREE.Shape();
  for (let k = 0; k < puntas * 2; k++) {
    const a = Math.PI / 2 + k * Math.PI / puntas, r = k % 2 ? r2 : r1;
    if (k) f.lineTo(Math.cos(a) * r, Math.sin(a) * r); else f.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return f.closePath();
}

// ----- Moneda: canto grueso y redondeado, fondo hundido más oscuro y una estrella en relieve en las dos caras -----
let GEO_MONEDA = null;
export function geoMoneda() { // radio 0,6, mirando a ±Z
  if (GEO_MONEDA) return GEO_MONEDA;
  const R = 0.6, e = 0.085, perfil = [];
  // sección del canto (de la cara de atrás a la de delante), en (radio, altura)
  for (const [r, y] of [[0.46, -e * 0.55], [0.48, -e], [0.555, -e], [R, -e * 0.55], [R, e * 0.55], [0.555, e], [0.48, e], [0.46, e * 0.55]]) perfil.push(new THREE.Vector2(r, y));
  const canto = tono(new THREE.LatheGeometry(perfil, 30).rotateX(Math.PI / 2), 1);
  const cara = tono(new THREE.CylinderGeometry(0.47, 0.47, e * 1.1, 26).rotateX(Math.PI / 2), 0.62);
  const piezas = [canto, cara];
  for (const s of [1, -1]) {
    const est = new THREE.ExtrudeGeometry(formaEstrella(0.33, 0.15), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, steps: 1 });
    est.translate(0, 0, e * 0.5); if (s < 0) est.rotateY(Math.PI);
    piezas.push(tono(est, 1.15));
  }
  GEO_MONEDA = mergeGeometries(piezas.map(g => { g.computeVertexNormals(); return g; }));
  GEO_MONEDA.computeBoundingSphere();
  return GEO_MONEDA;
}
const MATS = new Map();
export function matMoneda(color) {
  const k = String(color || '#f1c40f').toLowerCase();
  if (!MATS.has(k)) {
    const c = new THREE.Color(k), brasa = c.clone().multiply(new THREE.Color('#ffb43a'));
    // sin mapa de entorno (calidad baja) un metal puro se ve negro: algo menos metálica y con luz propia cálida
    MATS.set(k, new THREE.MeshStandardMaterial({ color: c, vertexColors: true, metalness: 0.55, roughness: 0.28, emissive: brasa, emissiveIntensity: 0.42 }));
  }
  return MATS.get(k);
}
export function crearMoneda(color, tam) {
  const g = new THREE.Group(), m = new THREE.Mesh(geoMoneda(), matMoneda(color));
  m.castShadow = true; m.position.y = 1; m.scale.setScalar(tam || 1); m.userData.girar = true;
  g.add(m);
  return g;
}

// ----- Faro: pedestal de piedra, dos alas de metal y un cristal que se enciende al activarlo, con un haz de luz -----
let GEO_FARO = null;
function geosFaro() {
  if (GEO_FARO) return GEO_FARO;
  const piedra = [];
  const pieza = (r0, r1, h, y, lados = 8, giro = Math.PI / 8) => { const g = new THREE.CylinderGeometry(r1, r0, h, lados).rotateY(giro); g.translate(0, y + h / 2, 0); piedra.push(g); };
  pieza(1.15, 1.05, 0.3, 0); pieza(0.92, 0.82, 0.26, 0.3); pieza(0.46, 0.34, 1.75, 0.56); pieza(0.4, 0.62, 0.24, 2.31); pieza(0.66, 0.66, 0.14, 2.55);
  // ala: tres plumas curvas que abrazan el cristal
  const ala = [];
  for (let k = 0; k < 3; k++) {
    const f = new THREE.Shape(), l = 1.55 - k * 0.34;
    f.moveTo(0, 0); f.quadraticCurveTo(0.5 + k * 0.14, l * 0.35, 0.34 + k * 0.2, l); f.quadraticCurveTo(0.16 + k * 0.1, l * 0.45, -0.1, 0.12); f.closePath();
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, steps: 1, curveSegments: 6 });
    g.translate(0, 0, -0.025 - k * 0.05); ala.push(g);
  }
  const unaAla = mergeGeometries(ala), otra = unaAla.clone().rotateY(Math.PI);
  unaAla.translate(0.34, 2.62, 0); otra.translate(-0.34, 2.62, 0);
  const haz = new THREE.CylinderGeometry(0.85, 0.3, 11, 20, 1, true).translate(0, 5.5, 0), n = haz.attributes.position, col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) col.fill(Math.pow(1 - n.getY(i) / 11, 1.6), i * 3, i * 3 + 3);
  haz.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return (GEO_FARO = { piedra: mergeGeometries(piedra), alas: mergeGeometries([unaAla, otra]), cristal: new THREE.OctahedronGeometry(0.4, 0).scale(0.8, 1.5, 0.8), haz, aro: new THREE.RingGeometry(1.25, 1.42, 40).rotateX(-Math.PI / 2) });
}
// matPiedra: material de la piedra (con su foto). userData.setActivo(v, alInstante) lo enciende o lo apaga
export function crearFaro(p, matPiedra) {
  const G = geosFaro(), g = new THREE.Group(), color = new THREE.Color(p.color || '#46c8ff'), apagado = new THREE.Color('#5d6b78');
  const malla = (geo, mt) => { const m = new THREE.Mesh(geo, mt); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  malla(G.piedra, matPiedra);
  malla(G.alas, new THREE.MeshStandardMaterial({ color: '#d9b45a', metalness: 0.6, roughness: 0.35, emissive: '#6b4a12', emissiveIntensity: 0.45 }));
  const mCristal = new THREE.MeshStandardMaterial({ color: apagado, roughness: 0.15, metalness: 0.1, emissive: apagado, emissiveIntensity: 0.25, flatShading: true });
  const cristal = malla(G.cristal, mCristal);
  const luz = o => new THREE.MeshBasicMaterial(Object.assign({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }, o));
  const haz = new THREE.Mesh(G.haz, luz({ vertexColors: true })); haz.position.y = 3.4; haz.visible = false; g.add(haz);
  const aro = new THREE.Mesh(G.aro, luz({})); aro.position.y = 0.34; aro.visible = false; g.add(aro);
  let nivel = 0, objetivo = 0;
  g.userData.setActivo = (v, yaMismo) => { objetivo = v ? 1 : 0; if (yaMismo) nivel = objetivo; };
  g.userData.animar = (t, dt) => {
    nivel += (objetivo - nivel) * Math.min(1, (dt || 0.016) * 4);
    cristal.position.y = 3.35 + Math.sin(t * 1.8) * 0.09 + nivel * 0.18; cristal.rotation.y = t * (0.5 + nivel * 1.6);
    mCristal.color.copy(apagado).lerp(color, nivel); mCristal.emissive.copy(mCristal.color); mCristal.emissiveIntensity = 0.25 + nivel * (1.1 + Math.sin(t * 4) * 0.2);
    haz.visible = aro.visible = nivel > 0.02;
    haz.material.opacity = nivel * (0.34 + Math.sin(t * 2.3) * 0.05); haz.rotation.y = t * 0.3;
    const u = (t * 0.6) % 1; aro.scale.setScalar(0.75 + u * 0.9); aro.material.opacity = nivel * 0.7 * (1 - u);
  };
  return g;
}
