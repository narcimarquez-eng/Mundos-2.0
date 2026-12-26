// Matas de gramíneas para js/plantas-silvestres.js: festuca (almohadilla azulada), dactilo (espigas en ramillete),
// molinia (mata alta y dorada) y laston (paja seca y vencida). Mismos canales que WeedsJS: posición, normal y color lineal.
import * as THREE from 'three';

// n: briznas [medio, lejano]; largo y ancho en m; abre: cuánto se tumban; tonos: [pie, punta]; espigas: [n, alto, forma]
export const GRAMINEAS = {
  festuca: { n: [54, 20], largo: 0.3, ancho: 0.007, radio: 0.06, abre: 1.0, tonos: [[0.05, 0.075, 0.035], [0.21, 0.27, 0.15]], espigas: [5, 0.46, 'fina'] },
  dactilo: { n: [30, 12], largo: 0.42, ancho: 0.011, radio: 0.09, abre: 0.75, tonos: [[0.035, 0.065, 0.014], [0.15, 0.22, 0.055]], espigas: [7, 0.85, 'ramillete'] },
  molinia: { n: [52, 18], largo: 0.62, ancho: 0.010, radio: 0.12, abre: 0.85, tonos: [[0.07, 0.085, 0.02], [0.36, 0.29, 0.10]], espigas: [9, 1.05, 'pluma'] },
  laston: { n: [40, 16], largo: 0.4, ancho: 0.010, radio: 0.11, abre: 1.15, tonos: [[0.12, 0.09, 0.035], [0.42, 0.33, 0.16]], espigas: [3, 0.55, 'fina'] }
};
const _geos = new Map();
export function geoGraminea(sp, nivel) {
  const k = sp + '|' + nivel; if (_geos.has(k)) return _geos.get(k);
  const G = GRAMINEAS[sp], lejos = nivel === 'far', P = [], N = [], C = [], I = [];
  let s = 311 + sp.length * 977 + sp.charCodeAt(0); const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  // Cinta que sale de (x, y, z) hacia el ángulo a y se vence: devuelve el punto en t
  const cinta = (x, y, z, a, largo, ancho, tumba, c0, c1, tramos) => {
    const ca = Math.cos(a), sa = Math.sin(a), en = t => { const av = largo * Math.sin(tumba) * t * (0.45 + 0.55 * t); return [x + ca * av, y + largo * t * (1 - (1 - Math.cos(tumba)) * t), z + sa * av]; };
    const b = P.length / 3, g = a + Math.PI / 2 + (r() - 0.5) * 0.9, lx = Math.cos(g) * ancho, lz = Math.sin(g) * ancho;
    for (let j = 0; j <= tramos; j++) {
      const t = j / tramos, p = en(t), w = j === tramos ? 0 : 1 - t * 0.35, c = c0.map((v, i) => v + (c1[i] - v) * Math.pow(t, 0.8));
      for (const q of j === tramos ? [0] : [-1, 1]) { P.push(p[0] + lx * w * q, p[1], p[2] + lz * w * q); N.push(ca * 0.35, 0.87, sa * 0.35); C.push(...c); }
      if (j < tramos) { const o = b + j * 2; I.push(o, o + 1, o + 2); if (j < tramos - 1) I.push(o + 1, o + 3, o + 2); }
    }
    return en;
  };
  const engorda = lejos ? 2.6 : 1;
  for (let i = 0; i < G.n[lejos ? 1 : 0]; i++) {
    const a = i * 2.39996 + r() * 0.6, f = Math.sqrt(r()), v = 0.75 + r() * 0.5;
    cinta(Math.cos(a) * G.radio * f, 0, Math.sin(a) * G.radio * f, a, G.largo * (0.6 + r() * 0.5), G.ancho * engorda, G.abre * (0.25 + f * 0.75) * (0.8 + r() * 0.4), G.tonos[0].map(q => q * v), G.tonos[1].map(q => q * v), lejos ? 2 : 3);
  }
  const [nE, alto, forma] = G.espigas, paja = [0.40, 0.32, 0.16], grano = forma === 'pluma' ? [0.30, 0.19, 0.17] : forma === 'fina' ? [0.46, 0.38, 0.22] : [0.36, 0.33, 0.17];
  for (let i = 0; i < Math.ceil(nE * (lejos ? 0.6 : 1)); i++) {
    const a = i * 2.39996 + r(), f = r(), L = alto * (0.78 + r() * 0.35), tum = 0.12 + f * 0.4, en = cinta(Math.cos(a) * G.radio * f * 0.6, 0, Math.sin(a) * G.radio * f * 0.6, a, L, 0.0035 * engorda, tum, G.tonos[0], paja, 2);
    const n = forma === 'fina' ? 2 : forma === 'pluma' ? (lejos ? 3 : 9) : (lejos ? 3 : 7), v = 0.8 + r() * 0.4;
    for (let j = 0; j < n; j++) { // granos o ramitas de la espiga
      const t = forma === 'fina' ? 0.8 : 0.66 + 0.3 * j / n, p = en(t), l = forma === 'fina' ? L * 0.24 : forma === 'pluma' ? 0.13 * (1.2 - j / n) + 0.03 : 0.075;
      cinta(p[0], p[1], p[2], a + j * 2.4, l, (forma === 'ramillete' ? 0.013 : 0.007) * (lejos ? 1.9 : 1), forma === 'fina' ? tum : 0.55, grano.map(q => q * v * 0.8), grano.map(q => q * v * 1.15), forma === 'ramillete' ? 2 : 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeBoundingSphere(); g.userData.compartida = true; g.userData.material = { roughness: 0.85 };
  _geos.set(k, g); return g;
}
