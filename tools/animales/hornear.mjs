// Hornea animales de animaJS (https://github.com/maxliebscher/animaJS, MIT) como .glb ligeros: una malla
// simplificada, un material y clips normales. Los movimientos salen de sus muestreadores; los golpes, el daño y la muerte,
// que animaJS no trae, se componen aquí con sus mismas posturas. `mutar` da las versiones corrompidas: más corpulentas,
// con púas soldadas a los huesos y vetas de luz (mapa emisivo).
// Uso, en una carpeta aparte:
//   npm i three@0.187 @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp github:maxliebscher/animaJS#5ae1bd4
//   node hornear.mjs motor|fieras carpeta-de-salida [ciervo,oso,…]   y después, con cada uno,
//   node apps/cronicas/herramientas/comprimir-modelo.mjs salida/oso.glb assets/models/animales/oso.glb   (las fieras, a apps/cronicas/modelos/)
import * as T from 'three';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsEmissiveStrength } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
globalThis.self ??= globalThis;
const ANIMA = new URL('./', import.meta.resolve('animajs').replace(/src\/index\.js$/, ''));
const { makeAnimalMotion, makeSurface, animalLibrary } = await import('animajs');
const { makeFrame, orient } = await import(new URL('src/frame.js', ANIMA));
await MeshoptSimplifier.ready;

const { smoothstep: ss, clamp, lerp } = T.MathUtils, FPS = 24;
const LUZ = { fuego: '#ff4a16', violeta: '#7a3cff', espectro: '#5fe0ff' };

// v: m/s del paso y de la carrera. Los clips con función devuelven los fotogramas (ver `Taller`)
const FIERAS = {
  jabali: { pack: 'boars', key: 'wild-boar', tris: 7600, v: [1, 6.2], mutar: { pelo: '#5a4038', bulto: 0.34, puas: 13, luz: LUZ.fuego, colmillos: 0.22 },
    clips: { Walk: 'walk', Run: 'gallop', Idle: ['alert', 4], Root: ['root', 4], Attack: t => t.cabezazo(0.55, 0.8, -0.75), Stun: t => t.mareo(), Hit: t => t.dolor(), Death: t => t.muerte('rest') } },
  oso: { pack: 'predators', key: 'brown-bear', tris: 8400, v: [1, 4.6], mutar: { pelo: '#3d3348', bulto: 0.3, puas: 15, luz: LUZ.violeta },
    clips: { Walk: 'walk', Run: 'run', Idle: ['idle', 4.5], Attack: t => t.aplaste(), Bite: t => t.cabezazo(0.5, 0.75, -0.5), Roar: t => t.erguido(), Sleep: ['sleep', 4], Hit: t => t.dolor(), Death: t => t.muerte('sleep') } },
  ciervoEspectral: { pack: 'deer', key: 'red-deer', tris: 8400, v: [1.2, 8], mutar: { pelo: '#4d7488', bulto: 0.12, puas: 0, aura: 0.16, luz: LUZ.espectro, astas: true },
    clips: { Walk: 'walk', Run: 'gallop', Idle: ['alert', 4.5], Roar: ['roar', 3.4, true], Attack: t => t.cabezazo(0.7, 1, -1.15), Hit: t => t.dolor(), Death: t => t.muerte('rest') } }
};

// Animales del motor (assets/models/animales/, catálogo ANIMALES de js/escenario-core.js):
//   id: [paquete, clave, triángulos, m/s del paso, m/s de la carrera, acción de paso, de carrera, quieto, comer, descansar]
// «echado»: tumbado, sacado de «rise»; rebeco, íbice, bisonte y tejón no lo tienen y descansan de pie
const PEZUNA = ['walk', 'gallop', 'alert', 'graze', 'echado'], CAZA = ['walk', 'run', 'idle', 'sit', 'sleep'], HOZA = ['walk', 'gallop', 'alert', 'root', 'echado'], SALTA = ['bound', 'run', 'alert', 'forage', 'idle'], DEPIE = ['walk', 'gallop', 'alert', 'graze', 'rest'], ANDA = ['walk', 'run', 'alert', 'forage', 'idle'];
const ANIMALES = Object.fromEntries(Object.entries({
  ciervo: ['deer', 'red-deer', 4600, 1.2, 8, ...PEZUNA], cierva: ['deer', 'red-hind', 3400, 1.1, 8, ...PEZUNA], corzo: ['deer', 'roe-deer', 3400, 0.9, 6.5, ...PEZUNA],
  jabali: ['boars', 'wild-boar', 3400, 1, 6, ...HOZA], zorro: ['carnivores', 'red-fox', 3200, 0.8, 5.5, ...CAZA],
  lobo: ['predators', 'wolf', 3600, 1.1, 7, ...CAZA], lince: ['predators', 'lynx', 3400, 0.8, 5.5, ...CAZA], oso: ['predators', 'brown-bear', 4200, 1, 4.6, ...CAZA],
  conejo: ['woodlandEdge', 'wild-rabbit', 2200, 0.5, 4.5, ...SALTA], liebre: ['woodlandEdge', 'brown-hare', 2400, 0.7, 6.5, ...SALTA], ardilla: ['woodlandEdge', 'red-squirrel', 2200, 0.5, 3, ...SALTA],
  tejon: ['mustelids', 'badger', 2600, 0.6, 3.2, 'walk', 'run', 'alert', 'forage', 'rest'], nutria: ['mustelids', 'otter', 2600, 0.6, 3, 'walk', 'bound', 'alert', 'forage', 'rest'],
  rebeco: ['highlands', 'chamois', 3200, 0.9, 6.5, ...DEPIE], ibice: ['highlands', 'alpine-ibex', 3600, 0.9, 6, ...DEPIE], reno: ['highlands', 'reindeer', 4400, 1.1, 7, ...PEZUNA], alce: ['highlands', 'eurasian-elk', 4400, 1.3, 7.5, ...PEZUNA], bisonte: ['highlands', 'european-bison', 4000, 1.1, 7, ...DEPIE],
  marmota: ['burrows', 'alpine-marmot', 2200, 0.45, 2.4, ...ANDA],
  caballo: ['equines', 'horse', 4200, 1.4, 9.5, ...PEZUNA], burro: ['equines', 'donkey', 3800, 1.1, 7, ...PEZUNA], vaca: ['cattle', 'cow', 4000, 1.1, 5.5, ...PEZUNA], oveja: ['flock', 'sheep', 3200, 0.9, 5, ...PEZUNA], cabra: ['flock', 'goat', 3400, 0.9, 5.5, ...PEZUNA], cerdo: ['farmyard', 'pig', 3200, 0.8, 4.5, ...HOZA], perro: ['companions', 'border-collie', 3400, 1, 6.5, ...CAZA]
}).map(([id, [pack, key, tris, paso, carrera, W, R, I, G, D]]) => [id, { pack, key, tris, v: [paso, carrera], clips: { Walk: W, Run: [R], Idle: [I, 4], Graze: [G, 5], Rest: D === 'echado' ? t => t.echado() : [D, 4] } }]));
// El perro, además, ladra (dos ladridos seguidos)
ANIMALES.perro.clips.Bark = t => t.bucle('bark', 1.12, 0, 0, 0.1);
const JUEGOS = { motor: ANIMALES, fieras: FIERAS };

const [juego = 'motor', salida = '.', cuales] = process.argv.slice(2), packs = {};
async function modelo(pack, key) {
  if (!packs[pack]) { const b = readFileSync(fileURLToPath(new URL(`assets/animals-${pack}.glb`, ANIMA))), g = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); packs[pack] = animalLibrary(g); }
  return packs[pack].get(key);
}

// Fotograma = matrices de los huesos con el cuerpo ya colocado (x adelante, y arriba). Todo se compone sobre ellos.
class Taller {
  constructor(m, v) {
    this.m = m; this.v = v; this.n = m.anchors.skin; this.g = m.parts[0].geo; this.suelo = makeSurface(); this.movs = {}; this.marco = makeFrame(); this.B = new T.Matrix4();
    const P = this.g.attributes.position, J = this.g.attributes.skinIndex, W = this.g.attributes.skinWeight, s = Array.from({ length: this.n }, () => [0, 0, 0, 0]);
    for (let i = 0; i < P.count; i++) for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k), a = s[J.getComponent(i, k)]; if (w > 0) { a[0] += P.getX(i) * w; a[1] += P.getY(i) * w; a[2] += P.getZ(i) * w; a[3] += w; } }
    this.piv = s.map(a => new T.Vector3(a[0], a[1], a[2]).multiplyScalar(1 / (a[3] || 1)));
    this.cuello = new T.Vector3().fromArray(m.anchors.neck || m.anchors.chest); this.testa = new T.Vector3().fromArray(m.anchors.head);
    this.g.computeBoundingBox(); this.alto = this.g.boundingBox.max.y - this.g.boundingBox.min.y;
    // cuánto pertenece cada hueso a la cabeza
    this.wc = this.piv.map(p => p.y < this.g.boundingBox.min.y + this.alto * 0.38 ? 0 : ss(p.x, this.cuello.x - this.alto * 0.12, lerp(this.cuello.x, this.testa.x, 0.75)));
  }
  pose(act, t, v = 0, extra) {
    const mo = this.movs[act + v] ??= makeAnimalMotion({ model: this.m, ground: this.suelo, activity: act, path: (q, o) => o.set(v * q, 0) });
    const p = mo({ seconds: t, ...extra }), f = orient(this.marco, p.up, p.forward, p.bank, p.pitch);
    this.B.makeBasis(f.forward, f.up, f.across).setPosition(p.position.x - v * t, p.position.y, p.position.z);
    return p.skin.map(q => new T.Matrix4().multiplyMatrices(this.B, q));
  }
  dif(a, b) { let s = 0; const u = new T.Vector3(), w = new T.Vector3(); for (let i = 0; i < this.n; i++) s += u.copy(this.piv[i]).applyMatrix4(a[i]).distanceTo(w.copy(this.piv[i]).applyMatrix4(b[i])); return s / this.n; }
  mezcla(a, b, k) { return a.map((A, i) => { const p = [new T.Vector3(), new T.Vector3()], q = [new T.Quaternion(), new T.Quaternion()], s = [new T.Vector3(), new T.Vector3()], C = new T.Matrix4().makeTranslation(this.piv[i]), D = new T.Matrix4().makeTranslation(this.piv[i].clone().negate()); new T.Matrix4().multiplyMatrices(A, C).decompose(p[0], q[0], s[0]); new T.Matrix4().multiplyMatrices(b[i], C).decompose(p[1], q[1], s[1]); return new T.Matrix4().compose(p[0].lerp(p[1], k), q[0].slerp(q[1], k), s[0].lerp(s[1], k)).multiply(D); }); }
  // Zancada: la repetición más parecida a sí misma entre 0,25 y 2 s; el final se funde con el principio
  zancada(act, v) {
    const t0 = 2, ref = [0, 0.09, 0.21].map(d => this.pose(act, t0 + d, v)); let mejor = 1e9, L = 1; const e = [];
    for (let k = 0.25; k < 2; k += 1 / 120) { const d = ref.reduce((s, r, i) => s + this.dif(r, this.pose(act, t0 + [0, 0.09, 0.21][i] + k, v)), 0); e.push([k, d]); mejor = Math.min(mejor, d); }
    L = e.find(([, d], i) => d < mejor * 1.35 + this.alto * 0.004 && (i + 1 >= e.length || e[i + 1][1] >= d))[0];
    return this.bucle(act, L, v, t0, 0.12);
  }
  bucle(act, L, v = 0, t0 = 1, f = 0.7) { const n = Math.max(8, Math.round(L * FPS * (L < 1 ? 1.6 : 1))), l = []; for (let k = 0; k <= n; k++) { const t = L * k / n, a = this.pose(act, t0 + t, v), q = clamp((t - (L - f)) / f, 0, 1); l.push([t, q > 0 ? this.mezcla(a, this.pose(act, t0 + t - L, v), q * q * (3 - 2 * q)) : a]); } return l; }
  echado() { // los 4 s con el lomo más bajo de los 16 que dura «rise» (echarse y levantarse)
    const lomo = t => this.pose('rise', t).reduce((a, M, i) => a + this.piv[i].clone().applyMatrix4(M).y, 0); let t0 = 0, m = 1e9;
    for (let t = 0; t <= 11.5; t += 0.5) { const h = lomo(t) + lomo(t + 2) + lomo(t + 4); if (h < m) { m = h; t0 = t; } }
    return this.bucle('rise', 4, 0, t0);
  }
  tramo(act, L) { const l = []; for (let k = 0; k <= L * FPS; k++) l.push([k / FPS, this.pose(act, k / FPS, 0, { actionTime: k / FPS })]); return l; }
  girar(M, ang, eje = [0, 0, 1], pesos = this.wc, centro = this.cuello) { const i0 = this.piv.reduce((b, p, i) => p.distanceTo(centro) < this.piv[b].distanceTo(centro) ? i : b, 0), c = centro.clone().applyMatrix4(M[i0]), ax = new T.Vector3(...eje); return M.map((A, i) => pesos[i] ? new T.Matrix4().makeTranslation(c).multiply(new T.Matrix4().makeRotationAxis(ax, ang * pesos[i])).multiply(new T.Matrix4().makeTranslation(c.clone().negate())).multiply(A) : A); }
  mover(M, x, y, cab = 0) { return M.map(A => new T.Matrix4().makeTranslation(x, y, 0).multiply(new T.Matrix4().makeRotationZ(cab)).multiply(A)); }
  minimo(M) { const P = this.g.attributes.position, J = this.g.attributes.skinIndex, W = this.g.attributes.skinWeight, v = new T.Vector3(); let m = 1e9; for (let i = 0; i < P.count; i += 7) { let y = 0; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w) y += w * v.fromBufferAttribute(P, i).applyMatrix4(M[J.getComponent(i, k)]).y; } m = Math.min(m, y); } return m; }
  quieto(t = 0) { return this.pose(this.m.key === 'brown-bear' || this.m.key === 'red-fox' ? 'idle' : 'alert', 1 + t); }
  serie(L, f) { const l = []; for (let k = 0; k <= Math.round(L * FPS); k++) l.push([k / FPS, f(k / FPS, this.quieto(k / FPS))]); return l; }
  // Baja la cabeza y la lanza hacia arriba: golpe en `golpe` s
  cabezazo(golpe, L, baja) { return this.serie(L, (t, M) => { const c = ss(t, 0, golpe * 0.72), g = ss(t, golpe * 0.78, golpe), v = 1 - ss(t, golpe + 0.08, L), a = baja * c * (1 - g) + 0.5 * g * v, H = this.alto; return this.mover(this.girar(M, a), -H * 0.1 * c * (1 - g) + H * 0.16 * g * v, 0); }); }
  dolor() { return this.serie(0.42, (t, M) => { const k = Math.sin(Math.PI * clamp(t / 0.42, 0, 1)) ** 0.8; return this.mover(this.girar(this.girar(M, 0.42 * k), 0.35 * k, [0, 1, 0]), -this.alto * 0.07 * k, 0); }); }
  mareo() { const L = 1.6, w = Math.PI * 2 / L; return this.serie(L, (t, M) => this.girar(this.girar(this.quieto(0), -0.42 + 0.09 * Math.sin(w * t * 2)), 0.42 * Math.sin(w * t), [0, 1, 0])); }
  // Cede de patas, cae de lado y se queda tumbado
  muerte(act) { const fin = this.pose(act, 6), pie = this.quieto(0); return this.serie(1.25, t => { const k = ss(t, 0.05, 0.62), r = ss(t, 0.3, 0.95) * 1.12; let M = this.girar(this.mezcla(pie, fin, k), -0.35 * ss(t, 0.2, 0.9)); M = M.map(A => new T.Matrix4().makeRotationX(r).multiply(A)); return this.mover(M, 0, -this.minimo(M)); }); }
  // Oso: se alza (su propio gesto) y se deja caer con las dos zarpas; el golpe llega a 1,25 s
  aplaste() { const l = []; for (let k = 0; k <= 1.75 * FPS; k++) { const t = k / FPS, s = t < 0.85 ? lerp(0.3, 1.55, t / 0.85) : t < 1.02 ? 1.6 : t < 1.27 ? lerp(5.76, 7.36, ((t - 1.02) / 0.25) ** 1.3) : 7.4 + (t - 1.27) * 0.6, imp = ss(t, 1.12, 1.27) * (1 - ss(t, 1.3, 1.7)); l.push([t, this.girar(this.mover(this.pose('rear', s), this.alto * 0.12 * imp, 0), -0.45 * imp)]); } return l; }
  erguido() { const l = []; for (let k = 0; k <= 2.6 * FPS; k++) { const t = k / FPS, s = t < 0.9 ? lerp(0.3, 1.6, t / 0.9) : t < 1.7 ? 1.6 + (t - 0.9) : lerp(5.76, 7.4, (t - 1.7) / 0.9), r = ss(t, 0.7, 1) * (1 - ss(t, 1.6, 1.9)); l.push([t, this.girar(this.pose('rear', s), 0.45 * r + 0.05 * r * Math.sin(t * 40))]); } return l; }
}

// Malla: color, forma y simplificación. Devuelve arrays con las posiciones en metros del animal original
function malla(t, o) {
  const g = t.g, N = g.attributes.position.count, P = Float32Array.from(g.attributes.position.array), C = new Float32Array(N * 3), UV = new Float32Array(N * 2), b = g.boundingBox, L = b.max.x - b.min.x, A = t.alto, mu = o.mutar, A3 = t.m.anchors, q = new T.Color(), pelo = mu && new T.Color(mu.pelo), astas = b.max.y - (mu && mu.astas ? A * 0.3 : -1);
  const ojos = (A3.eyes || []).map(e => new T.Vector3().fromArray(e)), v = new T.Vector3();
  for (let i = 0; i < N; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], u = (x - b.min.x) / L, h = (y - b.min.y) / A; q.fromBufferAttribute(g.attributes.color, i);
    if (mu) {
      const k = ss(u, 0.4, 0.66) * (1 - 0.75 * ss(u, 0.82, 1)) * ss(h, 0.3, 0.6) * mu.bulto, cy = b.min.y + A * 0.6; P[i * 3 + 1] = cy + (y - cy) * (1 + k); P[i * 3 + 2] = z * (1 + k * 1.25);
      const l = q.r * 0.35 + q.g * 0.5 + q.b * 0.15; q.copy(pelo).multiplyScalar(0.4 + l * 2.1);
      UV[i * 2] = 0.5 + 0.5 * Math.sin(x * 11 / L + Math.sin(y * 8 / A) * 1.5 + Math.sin(z * 12 / A + x * 5 / L) * 1.3);
      UV[i * 2 + 1] = 0.5 * ss(h, 0.16, 0.34) * (1 - ss(u, 0.86, 0.95));
      if (y > astas && x > t.cuello.x) { UV[i * 2 + 1] = 1; q.set('#bfefff'); }
      for (const e of ojos) if (v.set(x, y, z).distanceTo(e) < A * 0.022) UV[i * 2 + 1] = 1;
    }
    q.toArray(C, i * 3);
  }
  // simplificar teniendo en cuenta color y vetas
  const ind = new Uint32Array(g.index.array), at = new Float32Array(N * 5); for (let i = 0; i < N; i++) at.set([C[i * 3], C[i * 3 + 1], C[i * 3 + 2], UV[i * 2] * 0.4, UV[i * 2 + 1]], i * 5);
  // vértices repetidos en las costuras: se funden por posición para poder simplificar
  const mapa = new Map(), rep = new Uint32Array(N); for (let i = 0; i < N; i++) { const k = [0, 1, 2].map(c => Math.round(P[i * 3 + c] * 2e4)).join(); if (!mapa.has(k)) mapa.set(k, i); rep[i] = mapa.get(k); }
  const I0 = []; for (let k = 0; k < ind.length; k += 3) { const [a, c, d] = [rep[ind[k]], rep[ind[k + 1]], rep[ind[k + 2]]]; if (a !== c && c !== d && a !== d) I0.push(a, c, d); }
  const [I] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I0), P, 3, at, 5, [0.35, 0.35, 0.35, 0.05, 0.3], null, o.tris * 3, 0.2, ['Prune']);
  const usa = new Map(), out = { pos: [], col: [], uv: [], j: [], w: [], ix: [] }, J = g.attributes.skinIndex, W = g.attributes.skinWeight;
  for (const i of I) { if (!usa.has(i)) { usa.set(i, out.pos.length / 3); out.pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); out.col.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); out.uv.push(UV[i * 2], UV[i * 2 + 1]); for (let k = 0; k < 4; k++) { out.j.push(J.getComponent(i, k)); out.w.push(W.getComponent(i, k)); } } out.ix.push(usa.get(i)); }
  const M = out.pos.length / 3, cono = (x, y, z, geo, col, uv, near) => { const v0 = out.pos.length / 3; for (let i = 0; i < geo.attributes.position.count; i++) { out.pos.push(geo.attributes.position.getX(i) + x, geo.attributes.position.getY(i) + y, geo.attributes.position.getZ(i) + z); out.col.push(...col); out.uv.push(...uv); out.j.push(...out.j.slice(near * 4, near * 4 + 4)); out.w.push(...out.w.slice(near * 4, near * 4 + 4)); } for (const k of geo.index.array) out.ix.push(k + v0); };
  for (let e = 0; mu && e < mu.puas; e++) {
    const u = 0.2 + 0.58 * e / mu.puas, x0 = b.min.x + L * u; let mj = -1, my = -9; for (let i = 0; i < M; i++) if (Math.abs(out.pos[i * 3] - x0) < L * 0.022 && Math.abs(out.pos[i * 3 + 2]) < A * 0.07 && out.pos[i * 3 + 1] > my) { my = out.pos[i * 3 + 1]; mj = i; } if (mj < 0) continue;
    const alto = A * (0.12 + 0.15 * Math.sin(u * 3.1)) * (0.85 + 0.3 * ((e * 7) % 5) / 4); cono(out.pos[mj * 3], my, out.pos[mj * 3 + 2], new T.ConeGeometry(A * 0.03, alto, 5, 1, true).translate(0, alto / 2 - A * 0.025, 0).rotateZ(0.6).rotateX((e % 2 ? 1 : -1) * 0.2), [0.05, 0.04, 0.045], [0, 0], mj);
  }
  if (mu && mu.colmillos) for (const s of [1, -1]) { // colmillos junto al hocico
    let mj = -1, d = 9; const p = new T.Vector3(t.testa.x + (b.max.x - t.testa.x) * 0.72, 0, 0); p.y = -9; for (let i = 0; i < M; i++) if (Math.abs(out.pos[i * 3] - p.x) < L * 0.02 && out.pos[i * 3 + 2] * s > 0) { const c = -out.pos[i * 3 + 2] * s; if (c < d) { d = c; mj = i; } } if (mj < 0) continue;
    cono(out.pos[mj * 3], out.pos[mj * 3 + 1], out.pos[mj * 3 + 2], new T.ConeGeometry(A * 0.026, A * mu.colmillos, 6, 1, true).translate(0, A * mu.colmillos * 0.42, 0).rotateX(0.45 * s).rotateZ(-0.35), [0.75, 0.68, 0.5], [0, 0], mj);
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(out.pos, 3)); G.setIndex(out.ix); G.computeVertexNormals(); out.nor = G.attributes.normal.array; return out;
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
// Vetas: fila de abajo, nada; en medio, líneas finas; arriba, todo encendido
async function texturaVetas(aura = 0) { const w = 256, h = 64, d = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (y + 0.5) / h, u = (x + 0.5) / w, a = Math.max(0, 1 - Math.abs(u - 0.5) / 0.085) ** 1.7, k = Math.max(a, aura) * ss(v, 0.12, 0.45) * (1 - ss(v, 0.6, 0.8)) + ss(v, 0.62, 0.92); d.fill(Math.round(255 * clamp(k, 0, 1)), (y * w + x) * 3, (y * w + x) * 3 + 3); } return sharp(d, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer(); }

for (const nombre of cuales ? cuales.split(',') : Object.keys(JUEGOS[juego])) {
  const o = JUEGOS[juego][nombre], t = new Taller(await modelo(o.pack, o.key), o.v), m = malla(t, o), doc = new Document(), buf = doc.createBuffer();
  const R = new T.Matrix4().makeRotationY(-Math.PI / 2), Ri = R.clone().invert(), gira = a => { const r = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { r[i] = -a[i + 2]; r[i + 1] = a[i + 1]; r[i + 2] = a[i]; } return r; };
  const acc = (tipo, arr) => doc.createAccessor().setType(tipo).setArray(arr).setBuffer(buf), piv = t.piv.map(p => p.clone().applyMatrix4(R));
  // los pies de la postura de reposo, a la altura del suelo de las animaciones (y = 0)
  let baja = 1e9; for (let i = 1; i < m.pos.length; i += 3) baja = Math.min(baja, m.pos[i]); for (let i = 1; i < m.pos.length; i += 3) m.pos[i] -= baja; const rep = piv.map(p => p.clone().setY(p.y - baja));
  const mat = doc.createMaterial(nombre).setRoughnessFactor(o.mutar ? 0.7 : 0.85).setMetallicFactor(0).setDoubleSided(false);
  const prim = doc.createPrimitive().setIndices(acc('SCALAR', new Uint16Array(m.ix))).setAttribute('POSITION', acc('VEC3', gira(m.pos))).setAttribute('NORMAL', acc('VEC3', gira(m.nor))).setAttribute('COLOR_0', acc('VEC3', new Float32Array(m.col.map(x => clamp(x, 0, 1))))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(m.j))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(m.w))).setMaterial(mat);
  if (o.mutar) { const c = new T.Color(o.mutar.luz); prim.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(m.uv))); mat.setEmissiveTexture(doc.createTexture('vetas').setImage(await texturaVetas(o.mutar.aura)).setMimeType('image/png')).setEmissiveFactor([c.r, c.g, c.b]).setExtension('KHR_materials_emissive_strength', doc.createExtension(KHRMaterialsEmissiveStrength).createEmissiveStrength().setEmissiveStrength(2.4)); mat.getEmissiveTextureInfo().setWrapS(33071).setWrapT(33071).setMinFilter(9729).setMagFilter(9729); /* sin mipmaps: mezclarían las franjas y de lejos brillaría todo */ }
  const raiz = doc.createNode(nombre), huesos = rep.map((p, i) => doc.createNode('H' + i).setTranslation(p.toArray())), ibm = new Float32Array(16 * t.n); rep.forEach((p, i) => new T.Matrix4().makeTranslation(p.clone().negate()).toArray(ibm, i * 16));
  const piel = doc.createSkin().setInverseBindMatrices(acc('MAT4', ibm)); for (const h of huesos) { piel.addJoint(h); raiz.addChild(h); }
  raiz.addChild(doc.createNode('Cuerpo').setMesh(doc.createMesh('Cuerpo').addPrimitive(prim)).setSkin(piel)); doc.createScene().addChild(raiz);
  let error = 0; const inf = [];
  for (const [clip, def] of Object.entries(o.clips)) {
    const cor = clip === 'Run', fr = cor || clip === 'Walk' ? t.zancada([def].flat()[0], o.v[cor ? 1 : 0]) : typeof def === 'function' ? def(t) : def[2] ? t.tramo(def[0], def[1]) : t.bucle(def[0], def[1]);
    const an = doc.createAnimation(clip), ti = acc('SCALAR', new Float32Array(fr.map(f => f[0]))), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), X = new T.Matrix4(); inf.push(clip + ' ' + fr.at(-1)[0].toFixed(2));
    for (let i = 0; i < t.n; i++) {
      const tr = [], ro = [], es = []; let ant = null, difS = 0;
      for (const [, M] of fr) { X.copy(R).multiply(M[i]).multiply(Ri).multiply(new T.Matrix4().makeTranslation(piv[i])); X.decompose(p, q, s); if (ant && ant.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); ant = q.clone(); tr.push(...p); ro.push(q.x, q.y, q.z, q.w); es.push(...s); difS = Math.max(difS, Math.abs(s.x - 1), Math.abs(s.y - 1), Math.abs(s.z - 1)); const c = new T.Matrix4().compose(p, q, s); for (let k = 0; k < 12; k++) error = Math.max(error, Math.abs(c.elements[k] - X.elements[k])); }
      const pista = (camino, tipo, arr) => { const sm = doc.createAnimationSampler().setInput(ti).setOutput(acc(tipo, new Float32Array(arr))); an.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(huesos[i]).setTargetPath(camino).setSampler(sm)); };
      pista('translation', 'VEC3', tr); pista('rotation', 'VEC4', ro); if (difS > 0.015) pista('scale', 'VEC3', es);
    }
  }
  await io.write(`${salida}/${nombre}.glb`, doc);
  console.log(nombre, m.ix.length / 3 | 0, 'tri', m.pos.length / 3, 'vért', t.n, 'huesos; cizalla máx', error.toFixed(3), '·', inf.join(' · '));
}
