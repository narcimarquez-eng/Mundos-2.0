// Piezas de puerto: faro con linterna que gira al anochecer (`faro`, WorldAPI lighthouse) y barcas (`barca`, WorldAPI boat). Los campos y
// valores están en js/escenario-core.js; los choques, en js/mundo-sdk.js.
//   Faro: se enciende solo con la noche (js/farolas.js). En un juego, `escena.objetos.get(id)` → el hijo lleva userData.faro.encender(si)
//   Barca: la proa mira al frente (+Z). Con agua debajo, flota y se mece; en seco, queda varada, recostada sobre la quilla
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearMaterialPolyHaven } from '../fotorrealismo.js';
import { crearHalos, luzFaroles } from '../farolas.js';
import { E, clamp, crearRnd, prepararGeoDetalle } from './comun.js';

const C = v => new THREE.Color(v);
const madera = () => crearMaterialPolyHaven('wood_planks', { roughness: 0.82, normalScale: 0.9, fallbackCategoria: 'madera' });
const pintada = () => crearMaterialPolyHaven('plastered_wall', { roughness: 0.62, normalScale: 0.45, fallbackCategoria: 'ladrillo' }); // tabla pintada: la foto de madera se come el color
const hierro = () => MAT.hierro || (MAT.hierro = new THREE.MeshStandardMaterial({ color: '#2f3336', metalness: 0.75, roughness: 0.5 }));
const lona = () => MAT.lona || (MAT.lona = new THREE.MeshStandardMaterial({ color: '#efe4c8', roughness: 0.9, side: THREE.DoubleSide }));
const MAT = {};
// Una malla con todas esas piezas. `tinte`: color por vértice, si aún no lo llevan
function junta(piezas, mat, sombra = true) {
  const l = piezas.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'uv2', 'color'].includes(k)) q.deleteAttribute(k); return q; });
  const m = new THREE.Mesh(mergeGeometries(l), mat); m.castShadow = sombra; m.receiveShadow = true; return m;
}
const pinta = (g, color, metros = 1.4) => { const c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return prepararGeoDetalle(g, metros); };

// ---------------------------------------------------------------- Faro
export const FRANJAS_FARO = { roja: '#b23a2c', azul: '#2f5f8c', negra: '#33343a', ninguna: null };
export function crearFaroMar(el) {
  const p = el.props || {}, H = clamp(Number(p.alto) || 16, 7, 34), g = new THREE.Group(), s = H / 16, R = 2.35 * Math.sqrt(s) * (0.86 + 0.14 * s), hT = H * 0.74, r = y => R * (1 - 0.4 * Math.pow(y / hT, 0.82));
  const cal = crearMaterialPolyHaven('plastered_wall', { roughness: 0.9, normalScale: 0.8, fallbackCategoria: 'ladrillo' }), piedra = crearMaterialPolyHaven('medieval_blocks_05', { roughness: 0.92, normalScale: 1.2, fallbackCategoria: 'roca' });
  const franja = FRANJAS_FARO[p.franja === undefined ? 'roja' : p.franja], torre = [], zocalo = [], hier = [], mad = [];
  // zócalo de sillares, hundido por si hay cuesta
  zocalo.push(prepararGeoDetalle(new THREE.CylinderGeometry(R * 1.5, R * 1.62, 3.2, 8).translate(0, -1.1, 0), 2.4), prepararGeoDetalle(new THREE.CylinderGeometry(R * 1.12, R * 1.24, 0.7, 28).translate(0, 0.8, 0), 2.2));
  const tramo = (a, b, color) => { const l = []; for (let k = 0; k <= 5; k++) { const y = a + (b - a) * k / 5; l.push(new THREE.Vector2(r(y), y)); } torre.push(pinta(new THREE.LatheGeometry(l, 28), color, 2.6)); };
  const cortes = franja ? [0, 0.3, 0.44, 0.66, 0.8, 1] : [0, 1]; for (let k = 1; k < cortes.length; k++) tramo(cortes[k - 1] * hT, cortes[k] * hT, k % 2 ? '#f0eadc' : franja);
  // puerta, y ventanucos que suben en espiral
  const arcoP = (w, h) => { const f = new THREE.Shape(); f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(w / 2, h - w / 2); f.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); return f; };
  zocalo.push(prepararGeoDetalle(new THREE.ExtrudeGeometry(arcoP(1.75, 2.65), { depth: 0.7, bevelEnabled: false }).translate(0, 0.5, R - 0.36), 1.4)); mad.push(pinta(new THREE.ExtrudeGeometry(arcoP(1.2, 2.25), { depth: 0.12, bevelEnabled: false }).translate(0, 0.5, R + 0.27), '#3e6d86', 1));
  for (let k = 0; k < 3; k++) zocalo.push(prepararGeoDetalle(new THREE.BoxGeometry(2.3, 0.24, 0.45).translate(0, 0.36 - k * 0.24, R + 0.5 + k * 0.4), 1.4));
  for (let k = 1; k < 5; k++) { const y = hT * (0.12 + k * 0.17), a = k * 1.9; zocalo.push(prepararGeoDetalle(new THREE.BoxGeometry(0.86, 1.2, 0.3).translate(0, y, r(y) - 0.04).rotateY(a), 1.2)); hier.push(new THREE.BoxGeometry(0.46, 0.82, 0.3).translate(0, y, r(y) + 0.03).rotateY(a)); }
  // galería volada sobre ménsulas, con su barandilla
  const rt = r(hT), rg = rt * 1.62; torre.push(pinta(new THREE.CylinderGeometry(rt * 1.28, rt, 0.7, 28).translate(0, hT + 0.3, 0), '#f0eadc', 2)); zocalo.push(prepararGeoDetalle(new THREE.CylinderGeometry(rg, rg * 0.96, 0.24, 28).translate(0, hT + 0.76, 0), 1.6));
  const yb = hT + 0.88; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; hier.push(new THREE.CylinderGeometry(0.03, 0.03, 1.02, 5).translate(Math.cos(a) * rg * 0.94, yb + 0.5, Math.sin(a) * rg * 0.94)); } for (const y of [0.52, 1.02]) hier.push(new THREE.TorusGeometry(rg * 0.94, 0.035, 5, 32).rotateX(Math.PI / 2).translate(0, yb + y, 0));
  // linterna: murete, montantes, cristal y cúpula
  const rl = rt * 0.92, hl = H * 0.13; torre.push(pinta(new THREE.CylinderGeometry(rl, rl, 0.7, 20).translate(0, yb + 0.35, 0), '#f0eadc', 1.6)); const y0 = yb + 0.7;
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; hier.push(new THREE.BoxGeometry(0.09, hl, 0.09).translate(Math.cos(a) * rl * 0.96, y0 + hl / 2, Math.sin(a) * rl * 0.96)); }
  hier.push(new THREE.CylinderGeometry(rl * 1.16, rl * 1.2, 0.16, 20).translate(0, y0 + hl, 0), new THREE.CylinderGeometry(0.05, 0.05, 1.5, 5).translate(0, y0 + hl + rl * 0.95 + 0.7, 0), new THREE.SphereGeometry(rl * 0.17, 10, 8).translate(0, y0 + hl + rl * 0.93, 0), new THREE.CylinderGeometry(rl * 0.16, rl * 0.24, hl * 0.4, 8).translate(0, y0 + hl * 0.2, 0));
  const cupula = junta([pinta(new THREE.SphereGeometry(rl * 1.12, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.82, 1).translate(0, y0 + hl + 0.06, 0), franja || '#4a5a5e', 1.6)], cal);
  const cristal = new THREE.Mesh(new THREE.CylinderGeometry(rl * 0.93, rl * 0.93, hl, 20, 1, true).translate(0, y0 + hl / 2, 0), new THREE.MeshStandardMaterial({ color: '#cfe6ea', roughness: 0.12, transparent: true, opacity: 0.22, depthWrite: false, emissive: '#ffd890', emissiveIntensity: 0 })); cristal.renderOrder = 2;
  const lente = new THREE.Mesh(new THREE.SphereGeometry(rl * 0.42, 14, 10).scale(1, 1.25, 1).translate(0, y0 + hl * 0.52, 0), new THREE.MeshStandardMaterial({ color: '#f4efdc', roughness: 0.2, emissive: '#ffcf7a', emissiveIntensity: 0.1 }));
  g.add(junta(zocalo, piedra), junta(torre, cal), cupula, junta(hier, hierro()), junta(mad, madera()), lente, cristal);
  // el haz: dos conos opuestos que giran, solo de noche
  const giro = new THREE.Group(), L = clamp(H * 6, 60, 150), haz = materialHaz(), cono = new THREE.CylinderGeometry(L * 0.075, rl * 0.3, L, 18, 1, true).translate(0, L / 2, 0).rotateX(Math.PI / 2 + 0.03);
  giro.userData.movil = true; giro.position.y = y0 + hl * 0.52; for (const s of [0, Math.PI]) { const m = new THREE.Mesh(cono, haz); m.rotation.y = s; m.castShadow = false; m.renderOrder = 4; m.raycast = () => {}; giro.add(m); }
  const halo = crearHalos([{ x: 0, y: giro.position.y, z: 0 }], H * 0.75); halo.userData.movil = true; g.add(giro, halo);
  let k = p.encendido === false ? 0 : 1, meta = k;
  g.userData.faro = { encender(si, ya) { meta = si ? 1 : 0; if (ya) k = meta; }, get encendido() { return meta > 0; }, y: giro.position.y };
  g.userData.animar = (t, dt = 0.016) => {
    k += Math.sign(meta - k) * Math.min(Math.abs(meta - k), dt * 0.6); const v = k * luzFaroles();
    giro.visible = v > 0.02; halo.visible = k > 0.5; haz.uniforms.uK.value = v; giro.rotation.y = t * 0.42 + (el.x || 0); lente.material.emissiveIntensity = 0.1 + 6 * v; cristal.material.emissiveIntensity = 0.5 * v;
  };
  g.userData.animar(0); return g;
}
function materialHaz() {
  return new THREE.ShaderMaterial({ name: 'haz-faro', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } },
    vertexShader: 'varying float vU; varying vec3 vN, vV; void main() { vU = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying float vU; varying vec3 vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))), a = pow(f, 2.2) * pow(1.0 - vU, 1.6) * 0.34 * uK * smoothstep(1.0, 9.0, length(vV)); gl_FragColor = vec4(vec3(1.0, 0.84, 0.56) * a, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
}

// ---------------------------------------------------------------- Barcas
export const PINTURAS = { azul: ['#2f6f9a', '#f1ece0'], roja: ['#a8382c', '#f1ece0'], verde: ['#3c7a58', '#f0dfa8'], blanca: ['#efe9db', '#2f6f9a'], amarilla: ['#d6a63a', '#2d5d78'], madera: ['#8a6a4a', '#5a4230'] };
export const ESLORA = { remos: 4.8, vela: 7.6, recogida: 7.6 };
export function crearBarca(el, ctx) {
  const p = el.props || {}, tipo = ESLORA[p.estilo] ? p.estilo : 'remos', L = ESLORA[tipo] * clamp(Number(p.tam) || 1, 0.6, 2), B = L * (tipo === 'remos' ? 0.31 : 0.29), H = L * (tipo === 'remos' ? 0.135 : 0.14);
  const rnd = crearRnd((Number(p.semilla) || 1) * 7 + Math.round((el.x || 0) * 3 + (el.z || 0) * 5)), [casco, banda] = PINTURAS[p.color] || PINTURAS.azul, piezas = [], palos = [], tela = [];
  const manga = t => B / 2 * (t > 0 ? Math.pow(1 - Math.pow(t, 2.5), 0.72) : 1 - 0.42 * Math.pow(-t, 2.6)), borda = t => H * (1 + (t > 0 ? 0.62 * t * t : 0.24 * t * t)), quilla = t => H * (t > 0 ? 0.95 * Math.pow(t, 7) : 0.16 * Math.pow(-t, 5));
  const pto = (t, s, k = 1, sube = 0) => { const a = Math.abs(s) * Math.PI / 2, q = quilla(t) + sube, b = borda(t); return [Math.sign(s) * manga(t) * k * Math.pow(Math.sin(a), 0.72), q + (b - q) * Math.pow(1 - Math.cos(a), 0.92), t * L / 2 * (sube ? 0.985 : 1)]; };
  // una tira del casco, de s0 a s1, por las dos bandas; dentro: la cara de dentro
  const tira = (s0, s1, color, dentro) => {
    const N = 22, M = 4, pos = [], idx = []; for (const lado of [1, -1]) { const o = pos.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) pos.push(...pto(-1 + 2 * i / N, lado * (s0 + (s1 - s0) * j / M), dentro ? 0.93 : 1, dentro ? H * 0.36 : 0)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = o + i * (M + 1) + j, b = a + M + 1; if ((lado > 0) !== !!dentro) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); piezas.push(pinta(g, color, 1.3));
  };
  tira(0, 0.52, p.color === 'madera' ? '#5a4230' : '#6e3a30'); tira(0.52, 0.84, casco); tira(0.84, 1, banda); tira(0, 1, '#a07d56', true);
  // el espejo de popa, por las dos caras
  { const l = []; for (let j = -8; j <= 8; j++) l.push(pto(-1, j / 8)); const pos = [], y = (l[0][1] + l[8][1]) / 2, z = -L / 2; for (const c of [0, 1]) for (let j = 0; j < 16; j++) { const a = l[j + (c ? 1 : 0)], b = l[j + (c ? 0 : 1)]; pos.push(0, y + H * 0.3, z + c * 0.06, a[0], a[1], z + c * 0.06, b[0], b[1], z + c * 0.06); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); piezas.push(pinta(g, casco, 1.3)); }
  // regala: un tubo por el borde
  for (const lado of [1, -1]) { const l = []; for (let i = 0; i <= 16; i++) { const [x, y, z] = pto(-1 + 2 * i / 16, lado); l.push(new THREE.Vector3(x, y, z)); } piezas.push(pinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 22, L * 0.0085, 5), '#7a5a3c')); }
  for (const t of tipo === 'remos' ? [-0.62, -0.1, 0.4] : [-0.7, -0.25, 0.35]) piezas.push(pinta(new THREE.BoxGeometry(manga(t) * 1.8, 0.05, L * 0.055).translate(0, borda(t) * 0.7, t * L / 2), '#b08d62')); // bancadas
  piezas.push(pinta(new THREE.BoxGeometry(0.07, H * 1.25, 0.09).translate(0, borda(1) * 0.86, L / 2 - 0.02), '#7a5a3c'), pinta(new THREE.BoxGeometry(0.05, H * 1.5, L * 0.05).translate(0, H * 0.66, -L / 2 - L * 0.02), '#7a5a3c')); // roda y timón
  if (tipo === 'remos') for (const s of [1, -1]) palos.push(new THREE.CylinderGeometry(0.03, 0.025, L * 0.6, 5).rotateX(Math.PI / 2 - 0.05).translate(s * B * 0.17, H * 0.86, -L * 0.03), new THREE.BoxGeometry(0.14, 0.03, L * 0.12).translate(s * B * 0.17, H * 0.9, L * 0.31));
  else {
    // palo y entena, a la latina
    const zp = L * 0.1, hp = L * 0.82, a = [0, H * 1.5, L * 0.47], b = [0, L * 1.12, -L * 0.3], V = q => new THREE.Vector3(...q);
    palos.push(new THREE.CylinderGeometry(L * 0.009, L * 0.014, hp, 7).translate(0, hp / 2 + H * 0.2, zp), new THREE.TubeGeometry(new THREE.LineCurve3(V(a), V(b)), 1, L * 0.008, 6));
    const punto = f => a.map((v, i) => v + (b[i] - v) * f);
    if (tipo === 'vela') {
      const puno = [L * 0.1, H * 2.2, -L * 0.44], N = 10, pos = [], idx = [], uv = []; // el puño, a sotavento
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const q = punto(0.03 + 0.95 * i / N), w = j / N, bolsa = Math.sin(w * Math.PI * 0.8) * Math.sin(Math.PI * (0.15 + 0.7 * i / N)) * L * 0.09; pos.push(q[0] + (puno[0] - q[0]) * w + bolsa, q[1] + (puno[1] - q[1]) * w, q[2] + (puno[2] - q[2]) * w); uv.push(i / N, w); }
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = i * (N + 1) + j; idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); tela.push(g);
      palos.push(new THREE.TubeGeometry(new THREE.LineCurve3(V(puno), new THREE.Vector3(0, borda(-0.9), -L * 0.46)), 1, 0.018, 4));
    } else { const l = []; for (let k = 0; k <= 12; k++) { const q = punto(0.06 + 0.88 * k / 12); l.push(new THREE.Vector3(q[0], q[1] - L * 0.02 - Math.sin(k * 2.2) * 0.02, q[2])); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 26, L * 0.022, 7), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) * (0.8 + 0.3 * Math.sin(q.getY(i) * 5))); g.computeVertexNormals(); tela.push(g); }
    for (const s of [1, -1]) palos.push(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0, hp * 0.97, zp), new THREE.Vector3(s * manga(-0.05) * 0.96, borda(0), -L * 0.03)), 1, 0.014, 3)); // obenques
  }
  const cuerpo = new THREE.Group(); cuerpo.userData.movil = true; cuerpo.add(junta(piezas, pintada()), junta(palos.map(q => pinta(q, '#94724c', 1)), pintada())); if (tela.length) cuerpo.add(junta(tela, lona()));
  const g = new THREE.Group(); g.add(cuerpo); const f = flotar(el, ctx && ctx.esc, ctx && ctx.baseY, H * (el.escala || 1)), esca = el.escala || 1, fase = rnd() * 6.28, calma = 4.8 / L; g.userData.flota = f.flota;
  if (!f.flota) { const lado = rnd() < 0.5 ? 1 : -1; cuerpo.rotation.z = lado * 0.24; cuerpo.position.y = B * 0.045; return g; } // varada
  const y0 = f.y / esca - H * 0.24; g.userData.animar = t => { cuerpo.position.y = y0 + Math.sin(t * 0.9 + fase) * 0.045; cuerpo.rotation.set(Math.sin(t * 0.7 + fase) * 0.02 * calma, Math.sin(t * 0.23 + fase * 2) * 0.05, Math.sin(t * 1.05 + fase * 1.7) * 0.045 * calma); };
  g.userData.animar(0); return g;
}
// ¿Hay agua para flotar? y: su altura sobre la base del elemento
export function flotar(el, esc, baseY, calado) {
  if (!esc || !E) return { flota: false, y: 0 }; const agua = E.aguaEn(esc, el.x, el.z), suelo = E.alturaEn(esc, el.x, el.z); return { flota: agua > -1e8 && agua - suelo > calado * 0.4, y: agua - (baseY ?? suelo) };
}
