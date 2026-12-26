// Lo que hay suelto por el suelo, sembrado por js/plantas-silvestres.js como dos especies más: guijarros y ramitas con hojas
// secas. Mismos canales que las gramíneas (posición, normal, color lineal) y muy bajos: el viento no los mueve.
import * as THREE from 'three';

export const PIEZAS_SUELO = new Set(['guijarros', 'ramitas']);
const _geos = new Map();
export function geoPiezaSuelo(sp, nivel) {
  const k = sp + '|' + nivel; if (_geos.has(k)) return _geos.get(k);
  const lejos = nivel === 'far', P = [], N = [], C = [], I = [];
  let s = sp === 'guijarros' ? 9127 : 4409; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const pon = (p, n, c) => { P.push(...p); N.push(...n); C.push(...c); return P.length / 3 - 1; };
  if (sp === 'guijarros') {
    const base = lejos ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0), q = base.attributes.position;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.39996 + r(), f = Math.sqrt(r()) * 0.42, t = i ? 0.018 + r() * r() * 0.045 : 0.075, giro = r() * 6.28, g = r();
      const ex = t * (0.9 + r() * 0.5), ey = t * (0.45 + r() * 0.25), ez = t * (0.7 + r() * 0.3), v = 0.75 + r() * 0.5;
      const cx = Math.cos(a) * f, cz = Math.sin(a) * f, tono = g < 0.5 ? [0.20, 0.185, 0.16] : g < 0.8 ? [0.26, 0.21, 0.15] : [0.145, 0.135, 0.12];
      if (lejos && i > 4) break;
      for (let j = 0; j < q.count; j += 3) {
        const v3 = [0, 1, 2].map(o => { // cada esquina, siempre con la misma abolladura
          const x = q.getX(j + o), y = q.getY(j + o), z = q.getZ(j + o), b = 0.86 + 0.28 * Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + i * 5.1));
          const X = x * ex * b, Z = z * ez * b; return [cx + X * Math.cos(giro) - Z * Math.sin(giro), y * ey * b + ey * 0.35, cz + X * Math.sin(giro) + Z * Math.cos(giro), x, y, z];
        });
        if (Math.max(...v3.map(e => e[1])) <= 0.012) continue; // enterrada
        for (const e of v3) { const nx = e[3] * Math.cos(giro) - e[5] * Math.sin(giro), nz = e[3] * Math.sin(giro) + e[5] * Math.cos(giro), lim = 0.7 + 0.3 * Math.max(0, e[4]); I.push(pon(e.slice(0, 3), [nx * 0.8, e[4] * 0.8 + 0.4, nz * 0.8], tono.map(c => c * v * lim))); }
      }
    }
    base.dispose();
  } else {
    const palo = (x, z, a, largo, g, y) => { // ramita: prisma de tres caras algo combado
      const ca = Math.cos(a), sa = Math.sin(a), c = [0.105, 0.08, 0.055].map(q => q * (0.8 + r() * 0.6)), comba = (r() - 0.5) * 0.3, b = P.length / 3, n = lejos ? 1 : 3;
      for (let j = 0; j <= n; j++) {
        const t = j / n, l = largo * t, d = comba * largo * Math.sin(t * 3.14), gg = g * (1 - t * 0.55);
        for (let e = 0; e < 3; e++) { const w = e * 2.0944 + 0.5236, lat = Math.cos(w), alt = Math.sin(w); pon([x + ca * l - sa * (d + lat * gg), y + gg * 0.6 + alt * gg + Math.sin(t * 3.14) * g, z + sa * l + ca * (d + lat * gg)], [-sa * lat, alt * 0.7 + 0.5, ca * lat], c); }
      }
      for (let j = 0; j < n; j++) for (let e = 0; e < 3; e++) { const o = b + j * 3 + e, q = b + j * 3 + (e + 1) % 3; I.push(o, q, o + 3, q, q + 3, o + 3); }
    };
    for (let i = 0; i < 3; i++) {
      const a = r() * 6.28, x = (r() - 0.5) * 0.5, z = (r() - 0.5) * 0.5, l = 0.18 + r() * 0.3, g = 0.004 + r() * 0.005;
      palo(x, z, a, l, g, 0.012); if (i < 2) palo(x + Math.cos(a) * l * 0.45, z + Math.sin(a) * l * 0.45, a + 0.6, l * 0.45, g * 0.6, 0.014);
    }
    const tonos = [[0.20, 0.105, 0.042], [0.145, 0.085, 0.045], [0.27, 0.165, 0.06], [0.12, 0.085, 0.055]];
    for (let i = 0; i < (lejos ? 12 : 22); i++) { // hojas caídas: rombo doblado por el nervio
      const a = i * 2.39996, f = Math.sqrt(r()) * 0.55, g = r() * 6.28, L = (0.032 + r() * 0.03) * (lejos ? 1.35 : 1), W = L * 0.55, x = Math.cos(a) * f, z = Math.sin(a) * f, y = 0.014 + r() * 0.016;
      const c = tonos[i % 4].map(q => q * (0.75 + r() * 0.5)), cg = Math.cos(g), sg = Math.sin(g), up = 0.25 + r() * 0.5, inc = (r() - 0.5) * 0.5;
      const v = (l, w, h) => pon([x + cg * l - sg * w, y + h + l * inc, z + sg * l + cg * w], [-sg * Math.sign(w) * -0.35, 0.93, cg * Math.sign(w) * -0.35], c);
      const p0 = v(-L, 0, 0), p1 = v(0, W, W * up), p2 = v(L, 0, 0.004), p3 = v(0, -W, W * up); I.push(p0, p1, p2, p0, p2, p3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeBoundingSphere(); g.userData.compartida = true; g.userData.material = { roughness: 0.92 };
  _geos.set(k, g); return g;
}
