// Vidrieras al aire libre (`vidriera`, WorldAPI stained_glass): un lienzo de muro gótico con su cristal de colores. De día lo enciende el
// sol y tiñe el suelo del otro lado; de noche brilla por dentro, si está encendida. Los dibujos son los de las catedrales de las mazmorras
// (js/mazmorras/vidrieras.js), así que no hay archivos que descargar. Los campos están en js/escenario-core.js y los choques, en
// js/mundo-sdk.js, con medidasVidriera (escenario-core.js).
//   ojival: una ventana en su pieza de muro · triple: tres, la de en medio más alta · roseton: una fachada con rosetón y su arco abajo
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pintarVidrieras } from '../mazmorras/vidrieras.js';
import { trozoVentana, TROZO_ROSETON, TRAZADO } from '../mazmorras/trazado.js';
import { ojiva } from '../mazmorras/catedral.js';
import { luzFaroles } from '../farolas.js';
import { materialRoca } from '../rocas.js';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';
import { E, clamp, crearRnd, prepararGeoDetalle } from './comun.js';

const PI = Math.PI, V2 = (x, y) => new THREE.Vector2(x, y);
let _foto = null; // una sola imagen para todas
function foto() {
  if (_foto) return _foto;
  _foto = new THREE.CanvasTexture(pintarVidrieras(1024)); _foto.colorSpace = THREE.SRGBColorSpace; _foto.anisotropy = 4; return _foto;
}
// Tono del muro (sillares) y de lo labrado: marcos, trazado y pináculos
const PIEDRA = { caliza: [[1.5, 1.44, 1.4], '#ffe9c4'], granito: [[1.36, 1.46, 1.66], '#f0eeea'], oscura: [[0.72, 0.76, 0.86], '#a7a19c'], musgo: [[0.98, 1.14, 1.02], '#cdd3ac'] };

// Contorno de una ventana de semiancho a (6a de alto): recta 4a y ojiva 2a
const contorno = (a, x, y, m = 0, n = 16) => { const l = [V2(x - a - m, y - m), V2(x + a + m, y - m)]; for (let i = 0; i <= n; i++) { const u = Math.cos(PI * i / n); l.push(V2(x + u * (a + m), y + 4 * a + (2 * a + m) * ojiva(u))); } return l; };
const circulo = (r, x, y, n = 36) => Array.from({ length: n }, (_, i) => V2(x + Math.cos(2 * PI * i / n) * r, y + Math.sin(2 * PI * i / n) * r));
const lanceta = (a, x, y, s) => { const L = TRAZADO, l = [V2(x + a * (s * L.centro - L.lanceta), y + a * 0.12), V2(x + a * (s * L.centro + L.lanceta), y + a * 0.12)]; for (let i = 0; i <= 10; i++) { const u = Math.cos(PI * i / 10); l.push(V2(x + a * (s * L.centro + u * L.lanceta), y + a * (L.arranque + L.flecha * ojiva(u)))); } return l; };
function plancha(fuera, huecos, fondo, z = 0) { const s = new THREE.Shape(fuera); for (const h of huecos) s.holes.push(new THREE.Path(h)); const g = new THREE.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: false, curveSegments: 4 }); return g.translate(0, 0, z - fondo / 2); }
const caja = (w, h, d, x, y, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
// Contrafuerte con su talud y su pináculo. h: hasta dónde llega el cuerpo
function contrafuerte(l, x, h, w, d, pinaculo) {
  l.push(caja(w, h * 0.55, d, x, 0), caja(w * 0.84, h * 0.45, d * 0.74, x, h * 0.55), caja(w * 1.12, h * 0.018 + 0.08, d * 1.08, x, h * 0.55), caja(w * 0.98, h * 0.016 + 0.08, d * 0.88, x, h));
  if (pinaculo) l.push(new THREE.ConeGeometry(w * 0.5, w * 2.3, 4).rotateY(PI / 4).translate(x, h + w * 1.15 + 0.1, 0), new THREE.OctahedronGeometry(w * 0.17).translate(x, h + w * 2.45, 0));
}

export function crearVidriera(el, ctx) {
  const p = el.props || {}, M = E.medidasVidriera(p), { estilo, H, W, T } = M, rnd = crearRnd((Number(p.semilla) || 1) * 13 + 5), rota = !!p.rota, piedra = [], labrada = [], cristal = [], g = new THREE.Group();
  const paneles = []; // { x, y, a (semiancho), alto, trozo, rosa }
  const cristalEn = (contorno, x, y, a, alto, t, rosa) => {
    const q = new THREE.ShapeGeometry(new THREE.Shape(contorno)), P = q.attributes.position, uv = q.attributes.uv;
    for (let i = 0; i < P.count; i++) { const u = (P.getX(i) - x) / a, v = (P.getY(i) - y) / alto; uv.setXY(i, (t.u0 + t.u1) / 2 + u * (t.u1 - t.u0) * (rosa ? 0.496 : 0.5), t.v0 + v * (t.v1 - t.v0)); }
    cristal.push(q); paneles.push({ x, y, a, alto, trozo: t, rosa });
  };
  const ventana = (x, y, a, dibujo) => {
    const f = contorno(a, x, y); cristalEn(f, x, y, a, 6 * a, trozoVentana(dibujo)); const m = Math.max(0.12, a * 0.2);
    labrada.push(plancha(contorno(a, x, y, m), [f], T + 0.24), plancha(contorno(a, x, y, 0.02), [lanceta(a, x, y, -1), lanceta(a, x, y, 1), circulo(a * TRAZADO.radio, x, y + a * TRAZADO.oculo, 20)], Math.max(0.14, a * 0.16)), caja(a * 2 + m * 3.4, Math.max(0.16, a * 0.16), T + 0.6, x, y - m - Math.max(0.16, a * 0.16)));
    return f;
  };
  const dib = clamp(Math.round(Number(p.dibujo) || 0), 0, 2);
  if (estilo === 'roseton') {
    const { R, yR, puerta } = M; // rosetón arriba, puerta abajo
    const arco = []; for (let i = 0; i <= 14; i++) { const u = Math.cos(PI * i / 14); arco.push(V2(u * puerta.a, puerta.h - puerta.f + puerta.f * ojiva(u))); }
    const c = circulo(R, 0, yR), k = H * 0.72; // el hastial, mellado si está en ruinas
    const borde = [V2(-W / 2, -0.4), V2(-puerta.a, -0.4), ...arco.reverse(), V2(puerta.a, -0.4), V2(W / 2, -0.4)];
    const lado = (s, roto) => { const l = []; if (!roto) l.push(V2(s * W / 2, k), V2(s * W * 0.06, H)); else { let x = W / 2, y = k * 0.86; l.push(V2(s * x, y)); while (x > R * 0.5) { const dx = 0.5 + rnd() * 0.9, dy = 0.35 + rnd() * 0.7; x = Math.max(R * 0.5, x - dx); l.push(V2(s * x, y)); y = Math.min(Math.max(yR + R + 0.9, H - 0.4), y + dy); l.push(V2(s * x, y)); } } return l; };
    borde.push(...lado(1, false), ...lado(-1, rota).reverse()); piedra.push(plancha(borde, [c], T));
    labrada.push(plancha(circulo(R + R * 0.17, 0, yR, 40), [circulo(R - 0.02, 0, yR, 40)], T + 0.3)); cristalEn(circulo(R, 0, yR, 40), 0, yR - R, R, R * 2, TROZO_ROSETON, true);
    // trazado del rosetón: ocho radios y tres anillos
    for (const r of [0.18, 0.44, 0.785]) labrada.push(new THREE.TorusGeometry(R * r, R * 0.028 + 0.02, 6, 36).translate(0, yR, 0)); for (let i = 0; i < 8; i++) labrada.push(new THREE.CylinderGeometry(R * 0.022 + 0.02, R * 0.022 + 0.02, R * 0.62, 6).translate(0, R * 0.48, 0).rotateZ(i * PI / 4).translate(0, yR, 0));
    // la puerta: tres arquivoltas y sus columnas
    for (let i = 0; i < 3; i++) { const m = 0.12 + i * 0.24, z = T / 2 + 0.34 - i * 0.12, l = [], n = 14; for (let q = 0; q <= n; q++) { const u = Math.cos(PI * q / n); l.push(new THREE.Vector3(u * (puerta.a + m), puerta.h - puerta.f + (puerta.f + m) * ojiva(u), 0)); } const curva = new THREE.CatmullRomCurve3(l); for (const s of [1, -1]) { labrada.push(new THREE.TubeGeometry(curva, 26, 0.12, 6).translate(0, 0, s * (z - 0.1))); for (const d of [1, -1]) labrada.push(new THREE.CylinderGeometry(0.11, 0.13, puerta.h - puerta.f, 8).translate(d * (puerta.a + m), (puerta.h - puerta.f) / 2, s * (z - 0.1))); } }
    labrada.push(caja(W + 0.3, 0.3, T + 0.3, 0, yR - R * 1.17 - 0.6)); contrafuerte(piedra, W / 2 + 0.45, H * 0.8, 1.3, T + 1.9, true); contrafuerte(piedra, -W / 2 - 0.45, H * (rota ? 0.52 : 0.8), 1.3, T + 1.9, !rota);
  } else {
    const huecos = M.ventanas.map(q => ventana(q.x, q.y, q.a, (dib + (q.d || 0)) % 3)), l = [V2(-W / 2, -0.4), V2(W / 2, -0.4)], alero = H * 0.8;
    if (rota) { let y = alero * 0.7, x = -W / 2; l.push(V2(W / 2, alero), V2(W * 0.05, H)); const cimas = []; while (x < -0.2) { cimas.push(V2(x, y)); x = Math.min(-0.1, x + 0.35 + rnd() * 0.5); cimas.push(V2(x, y)); y = Math.min(H, Math.max(M.techo(x + 0.5), y + 0.3 + rnd() * 0.6)); } l.push(...cimas.reverse()); } else l.push(V2(W / 2, alero), V2(0, H), V2(-W / 2, alero));
    piedra.push(plancha(l, huecos, T)); piedra.push(caja(W + 0.3, 0.42, T + 0.34, 0, -0.1));
    const s = Math.max(0.42, W * 0.12); contrafuerte(piedra, W / 2 + s * 0.35, alero * 0.92, s, T * 1.9 + 0.3, true); contrafuerte(piedra, -W / 2 - s * 0.35, alero * (rota ? 0.55 : 0.92), s, T * 1.9 + 0.3, !rota);
  }
  const [muro, talla] = PIEDRA[p.piedra] || PIEDRA.caliza;
  // La base, más oscura por la humedad
  const junta = (l, metros, mat) => {
    const q = mergeGeometries(l.map(q => { q = q.index ? q.toNonIndexed() : q; const P = q.attributes.position, n = P.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.94 * (0.68 + 0.32 * clamp(P.getY(i) / 1.8, 0, 1)); c[i * 3] = k; c[i * 3 + 1] = k; c[i * 3 + 2] = k * 0.985; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); return prepararGeoDetalle(q, metros); }));
    const m = new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = true; g.add(m);
  };
  junta(piedra, 2.4, crearMaterialPolyHaven('medieval_blocks_05', { color: new THREE.Color(...muro), roughness: 0.9, normalScale: 1.1, fallbackCategoria: 'piedra' }));
  junta(labrada, 1.6, materialRoca('granito', 1.6, new THREE.Color(talla), 0.3));
  const mat = new THREE.MeshStandardMaterial({ name: 'vidriera', color: '#0a0a0c', roughness: 0.18, metalness: 0, emissive: '#ffffff', emissiveMap: foto(), side: THREE.DoubleSide, envMapIntensity: 0.6 });
  const v = new THREE.Mesh(mergeGeometries(cristal), mat); v.castShadow = false; v.userData.movil = true; g.add(v);
  const suelo = manchaDeColor(paneles, el, ctx); if (suelo) g.add(suelo.malla);
  g.userData.actualizarLuzDia = L => {
    const dia = L && L.dia != null ? L.dia : 1, noche = p.encendido === false ? 0 : luzFaroles(); mat.emissiveIntensity = 1.5 * dia + 1.1 * noche; mat.emissive.set('#ffffff'); if (noche > 0) mat.emissive.lerp(CALIDO, noche * 0.8);
    if (suelo) suelo.poner(L && L.dirSol, dia * (L && L.intensidadSol != null ? Math.min(1.4, L.intensidadSol) : 1));
  };
  g.userData.actualizarLuzDia(ctx && ctx.estadoLuzDia); return g;
}
const CALIDO = new THREE.Color('#ffc88a');

// La luz que cae al otro lado: cada ventana proyectada sobre el terreno en la dirección del sol. Multiplica lo que haya pintado debajo
const NX = 6, NY = 9;
function manchaDeColor(paneles, el, ctx) {
  const esc = ctx && ctx.esc; if (!esc || !E) return null;
  const n = paneles.length * (NX + 1) * (NY + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), borde = new Float32Array(n), idx = [], s = el.escala || 1, giro = (el.rotY || 0) * PI / 180, y0 = ctx.baseY ?? E.alturaEn(esc, el.x, el.z);
  let k = 0; for (const p of paneles) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) {
    const u = i / NX, v = j / NY, t = p.trozo; uv[k * 2] = t.u0 + (t.u1 - t.u0) * u; uv[k * 2 + 1] = t.v0 + (t.v1 - t.v0) * v; borde[k] = 1; if (i < NX && j < NY) idx.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aFuerza', new THREE.BufferAttribute(borde, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ name: 'vidriera-mancha', transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, uniforms: { uFoto: { value: foto() }, uK: { value: 0 } },
    vertexShader: 'attribute float aFuerza; varying vec2 vUv; varying float vF, vZ; void main() { vUv = uv; vF = aFuerza; vec4 v = modelViewMatrix * vec4(position, 1.0); vZ = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform sampler2D uFoto; uniform float uK; varying vec2 vUv; varying float vF, vZ; void main() { vec3 c = (texture2D(uFoto, vUv, 2.4).rgb + texture2D(uFoto, vUv + vec2(0.002, 0.003), 2.4).rgb + texture2D(uFoto, vUv - vec2(0.002, 0.003), 2.4).rgb) / 3.0; gl_FragColor = vec4(pow(c, vec3(0.8)) * uK * vF * (1.0 - smoothstep(60.0, 110.0, vZ)), 1.0); }' });
  const malla = new THREE.Mesh(g, m); malla.name = 'vidriera-mancha'; malla.userData.movil = true; malla.renderOrder = 3; malla.castShadow = malla.receiveShadow = false; let antes = null;
  const poner = (sol, fuerza) => {
    const alto = sol ? sol.y : 0; m.uniforms.uK.value = 3.8 * clamp(fuerza, 0, 1.4) * clamp((alto - 0.12) / 0.2, 0, 1); malla.visible = m.uniforms.uK.value > 0.02; if (!malla.visible || (antes && antes.distanceToSquared(sol) < 4e-5)) return; antes = sol.clone();
    // la dirección del sol, en los ejes de la vidriera; si va muy bajo, la mancha no se alarga sin fin
    const c = Math.cos(giro), q = Math.sin(giro), dx = sol.x * c - sol.z * q, dz = sol.x * q + sol.z * c, dy = Math.max(0.42, sol.y), cw = Math.cos(-giro), sw = Math.sin(-giro); let k = 0;
    const deLado = clamp((Math.abs(dz) / Math.hypot(dx, dz, 1e-4) - 0.12) / 0.3, 0, 1); // casi de canto, el sol no atraviesa la ventana
    for (const p of paneles) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) {
      const x = p.x + (i / NX * 2 - 1) * p.a, y = p.y + p.alto * j / NY; let lx = x, lz = 0, h = 0;
      for (let paso = 0; paso < 3; paso++) { const t = (y - h) / dy; lx = x - dx * t; lz = -dz * t; h = (E.alturaEn(esc, el.x + (lx * cw - lz * sw) * s, el.z + (lx * sw + lz * cw) * s) - y0) / s; if (h > y) break; }
      pos[k * 3] = lx; pos[k * 3 + 1] = h + 0.06; pos[k * 3 + 2] = lz; borde[k] = deLado;
    }
    g.attributes.position.needsUpdate = g.attributes.aFuerza.needsUpdate = true; g.computeBoundingSphere();
  };
  return { malla, poner };
}
