// Convierte lo que saca estudio.mjs (unas 25 mallas con texturas de 1024) en un vecino ligero para el juego: una malla con
// ocho huesos y dos materiales (todo en una lámina, y el pelo con recorte), recoloreado según vecinos.mjs.
// Huesos sin giro de reposo, para moverlos por código (js/vecinos.js): Cuerpo (en el suelo) > Cabeza, Brazo, Antebrazo y
// Mano, D (derecha, -X) e I (izquierda, +X).
// Con `anda` en vecinos.mjs añade piernas (Muslo y Pantorrilla, D e I), la falda sigue a los muslos, pesa menos de la mitad y
// lleva otra malla, «Lejos», para dibujarlo a distancia.
// Uso: con las dependencias de ../comprimir-modelo.mjs, node componer.mjs <vecino> entrada.glb salida.glb
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { VECINOS } from './vecinos.mjs';
const [quien, entrada, salida] = process.argv.slice(2), V = VECINOS[quien];
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }), raiz = (await io.read(entrada)).getRoot();
const LADO = 2048, MEDIO = 1024, ligero = !!V.anda, MENOS = ligero ? 0.4 : 1;
// [nombre, lado en la lámina, triángulos que se dejan por pieza]
const CUPO = [['Piel_Rostro', 1024, 5200], ['Tunica|Jubon|Peto|Camisa', 1024, 4600], ['Falda', 1024, 6500], ['Manga', 256, 1300], ['Guantelete', 256, 1300], ['Bota', 256, 1500], ['Faja|Cinturon', 512, 2200], ['Boina|Sombrero', 512, 4000], ['Corona|Capucha|Panuelo', 512, 1800], ['Hombrera|Muslera', 256, 1000], ['Calzon', 256, 900], ['Piel_Manos', 256, 700], ['Guante_', 64, 700], ['Piel_antebrazo', 128, 300], ['Piel_cuello', 128, 500], ['Piel_torso', 64, 400], ['Calzas', 32, 500], ['pantalon', 64, 500], ['torso', 64, 500], ['forro', 64, 420], ['baston', 128, 900], ['ojo', 128, 420], ['liso', 16, 300]];
const cupo = n => { const c = CUPO.find(c => new RegExp('^(' + c[0] + ')').test(n)); if (!c) throw new Error('pieza sin cupo: ' + n); return c; };
const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), lim = v => Math.max(0, Math.min(1, v)), paso = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const aHsl = (r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; if (!d) return [0, 0, l]; const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]; };
const aRgb = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, q = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6]; return q.map(v => v + m); };

const ruido = (a, b) => 0.5 + 0.25 * (Math.sin(a * 3.1 + Math.sin(b * 2.3)) + Math.sin(b * 4.7 + a));
function recolor(nombre, c, a, b) {
  // la piel del estudio es amarillenta y aquí la luz del cielo la dejaría blanca
  if (/^Piel/.test(nombre)) { const [h, s, l] = aHsl(...c); if (h > 8 && h < 45 && s > 0.2) return aRgb(h - 8, lim(s * 1.25), l * 0.86); }
  const t = V.tono[Object.keys(V.tono).filter(k => k && nombre.startsWith(k)).sort((a, b) => b.length - a.length)[0] || (/Mago|Asesino|Alba|Leon|Arquero|Guante_/.test(nombre) ? '' : '-')]; if (!t) return c;
  let [h, s, l] = aHsl(...c); const luz = t.luz || 1;
  if (t.minimo) l = Math.max(l, t.minimo * (0.7 + 0.6 * ruido(a * 0.05, b * 0.05)));
  if (t.lino) { const q = hex(t.lino), pl = Math.sin(a * Math.PI * 14 / 128 + 1.6 * Math.sin(b * Math.PI / 32)); return q.map(v => lim(v * (0.86 + 0.13 * pl + ((a + b) % 2) * 0.05))); } // pliegues y trama
  if (t.de) { const [d1, d2] = t.de, w = d2 > d1 ? h > d1 && h < d2 : h > d1 || h < d2; if (w && s > 0.12) return aRgb(t.a, lim(s * t.sat), lim(l * luz)); }
  if (t.tinte && s < 0.3) { const q = hex(t.tinte), m = Math.max(...q); return q.map(v => lim(v / m * l * 1.25 * luz)); }
  if (t.acero && s < 0.25 && l > 0.3) return [l, l, l * 1.03].map(v => lim(v * t.acero));
  if (t.oro && h > 25 && h < 62 && s > 0.3) return aRgb(h - 6, s * t.oro, l * 0.72);
  return c;
}

// --- piezas: geometría en coordenadas del mundo, con su hueso y su material
const mundo = {}; for (const n of raiz.listNodes()) mundo[n.getName()] = n.getWorldMatrix().slice(12, 15);
const HUESO = [...(V.anda ? [['Shin_L', 'PantorrillaI'], ['Shin_R', 'PantorrillaD'], ['Thigh_L', 'MusloI'], ['Thigh_R', 'MusloD']] : []), ['hand_L', 'ManoI'], ['hand_R', 'ManoD'], ['Forearm_L', 'AntebrazoI'], ['Forearm_R', 'AntebrazoD'], ['UpperArm_L', 'BrazoI'], ['UpperArm_R', 'BrazoD'], ['Neck', 'Cuello'], ['Head', 'Cabeza']];
const piezas = [], mats = new Map();
for (const n of raiz.listNodes()) {
  if (!n.getMesh()) continue; let h = 'Cuerpo'; for (let q = n; q; q = q.getParentNode()) { const e = HUESO.find(e => e[0] === q.getName()); if (e) { h = e[1]; break; } }
  for (const pr of n.getMesh().listPrimitives()) {
    const m = pr.getMaterial(); let nombre = m.getName().replace(/_\d+$/, ''); if (nombre === 'Pestanas') continue;
    if (nombre === 'Material') nombre = h === 'Cabeza' ? 'ojo' : !m.getBaseColorTexture() ? 'liso' : h === 'ManoD' ? 'baston' : /Muslo|Pantorrilla|Pelvis/.test(h) ? 'pantalon' : h === 'Cuerpo' && V.anda ? 'torso' : 'forro';
    const clave = m.getName() + '|' + nombre; if (!mats.has(clave)) mats.set(clave, { m, nombre });
    const M = n.getWorldMatrix(), P = pr.getAttribute('POSITION'), N = pr.getAttribute('NORMAL'), U = pr.getAttribute('TEXCOORD_0'), C = pr.getAttribute('COLOR_0'), c = P.getCount(), v = [], pos = new Float32Array(c * 3), at = new Float32Array(c * 8);
    for (let i = 0; i < c; i++) {
      P.getElement(i, v); for (let k = 0; k < 3; k++) pos[i * 3 + k] = M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + M[12 + k];
      N.getElement(i, v); const q = [0, 1, 2].map(k => M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2]), l = Math.hypot(...q) || 1; at.set([q[0] / l, q[1] / l, q[2] / l], i * 8);
      if (U) { U.getElement(i, v); at.set([v[0], v[1]], i * 8 + 3); } if (C) { C.getElement(i, v); at.set(v.slice(0, 3), i * 8 + 5); } else at.set([1, 1, 1], i * 8 + 5);
    }
    piezas.push({ h, mat: mats.get(clave), pos, at, idx: new Uint32Array(pr.getIndices().getArray()) });
  }
}
const suelo = Math.min(...piezas.filter(p => !/^Mano/.test(p.h)).map(p => { let m = 9; for (let i = 1; i < p.pos.length; i += 3) m = Math.min(m, p.pos[i]); return m; }));
for (const p of piezas) for (let i = 1; i < p.pos.length; i += 3) p.pos[i] -= suelo;
for (const k in mundo) mundo[k][1] -= suelo;

for (const p of piezas) { // menos triángulos, respetando normales, dibujo y costuras
  const pelo = p.mat.nombre === 'Cabello', meta = (pelo ? 9000 * (ligero ? 0.33 : 1) : MENOS * cupo(p.mat.nombre)[2] * (p.mat.nombre === 'Bota' || /^Bota/.test(p.mat.nombre) ? 2 : p.h === 'Cuerpo' && p.mat.nombre === 'forro' ? 1.5 : 1)) * 3 | 0;
  if (p.idx.length > meta) { for (let i = 0; i < p.pos.length; i++) p.pos[i] = Math.round(p.pos[i] * 2e4) / 2e4; // sin esto, las costuras se abren al simplificar
    const sold = new Map(), u = new Uint32Array(p.pos.length / 3); for (let i = 0; i < u.length; i++) { const k = [0, 1, 2].map(q => Math.round(p.pos[i * 3 + q] * 2e4)).join() + '|' + [3, 4].map(q => Math.round(p.at[i * 8 + q] * 4096)).join(); if (!sold.has(k)) sold.set(k, i); u[i] = sold.get(k); }
    [p.idx] = MeshoptSimplifier.simplifyWithAttributes(p.idx.map(i => u[i]), p.pos, 3, p.at, 8, [0.4, 0.4, 0.4, 0.6, 0.6, 0.1, 0.1, 0.1], null, Math.floor(meta / 3) * 3, pelo ? 0.06 : 0.03, pelo ? [] : ['Prune']); }
}

// --- láminas de color, relieve y brillo
const usados = [...new Set(piezas.map(p => p.mat))].filter(m => m.nombre !== 'Cabello').map(m => ({ m, lado: cupo(m.nombre)[1] })).sort((a, b) => b.lado - a.lado);
const col = Buffer.alloc(LADO * LADO * 3), nor = Buffer.alloc(MEDIO * MEDIO * 3), mr = Buffer.alloc(MEDIO * MEDIO * 3); for (let i = 0; i < MEDIO * MEDIO; i++) nor.set([128, 128, 255], i * 3);
const leer = async (t, w) => (t ? sharp(Buffer.from(t.getImage())).removeAlpha().toColourspace('srgb').resize(w, w, { fit: 'fill' }).raw().toBuffer() : null);
let hueco = 0; // los cuadrados, de mayor a menor en orden Z, encajan sin dejar huecos
for (const u of usados) {
  const { m, lado } = u; let x = 0, y = 0; for (let b = 0; b < 8; b++) { const q = Math.floor(hueco / 256); x |= (q >> (2 * b) & 1) << b; y |= (q >> (2 * b + 1) & 1) << b; } x *= 16; y *= 16; hueco += lado * lado; if (hueco > LADO * LADO) throw new Error('no cabe en la lámina');
  Object.assign(m, { x, y, lado }); const f = m.m.getBaseColorFactor(), info = m.m.getBaseColorTextureInfo(), tr = info && info.getExtension('KHR_texture_transform'), rep = tr ? tr.getScale() : [1, 1];
  const [tc, tn, tm] = await Promise.all([leer(m.m.getBaseColorTexture(), lado), leer(m.m.getNormalTexture(), lado), leer(m.m.getMetallicRoughnessTexture(), lado)]), en = (a, b) => { const q = ((Math.floor(b * rep[1]) % lado) * lado + Math.floor(a * rep[0]) % lado) * 3; return q; };
  for (let b = 0; b < lado; b++) for (let a = 0; a < lado; a++) { const q = en(a, b), c = recolor(m.nombre, [0, 1, 2].map(k => lim(srgb((tc ? lin(tc[q + k] / 255) : 1) * f[k]))), a, b); for (let k = 0; k < 3; k++) col[((y + b) * LADO + x + a) * 3 + k] = Math.round(c[k] * 255); }
  for (let b = 0; b < lado; b += 2) for (let a = 0; a < lado; a += 2) { const q = en(a, b), d = (((y + b) >> 1) * MEDIO + ((x + a) >> 1)) * 3, piel = /^Piel/.test(m.nombre); if (tn) nor.set([tn[q], tn[q + 1], tn[q + 2]], d);
    mr.set([255, Math.round(tm ? Math.max(70, tm[q + 1]) : (piel ? 0.62 : m.nombre === 'ojo' ? 0.2 : 0.85) * 255), tm ? Math.round(tm[q + 2] * (V.tono['']?.oro || 1)) : 0], d); }
}
// --- una malla con huesos
const out = new Document(), buf = out.createBuffer(), esc = out.createScene('Vecino'), tex = async (n, d, w, q, sale = w) => out.createTexture(n).setMimeType('image/webp').setImage(await sharp(d, { raw: { width: w, height: w, channels: 3 } }).resize(sale, sale).webp({ quality: q }).toBuffer());
const { EXTTextureWebP } = await import('@gltf-transform/extensions'); out.createExtension(EXTTextureWebP).setRequired(true);
const cuerpoM = out.createMaterial('Vecino').setDoubleSided(true).setBaseColorTexture(await tex('color', col, LADO, 82, ligero ? 1024 : 1536)).setNormalTexture(await tex('relieve', nor, MEDIO, 78, ligero ? 512 : 1024)).setMetallicRoughnessTexture(await tex('brillo', mr, MEDIO, 74, ligero ? 256 : 512)).setRoughnessFactor(1).setMetallicFactor(1);
const mp = [...mats.values()].find(m => m.nombre === 'Cabello')?.m, peloM = mp && out.createMaterial('Pelo').setAlphaMode('MASK').setAlphaCutoff(0.35).setDoubleSided(true).setRoughnessFactor(0.6).setMetallicFactor(0).setBaseColorFactor(mp.getBaseColorFactor())
  .setBaseColorTexture(out.createTexture('pelo').setMimeType('image/webp').setImage(await sharp(Buffer.from(mp.getBaseColorTexture().getImage())).resize(ligero ? 256 : 512, ligero ? 256 : 512).webp({ quality: 82, alphaQuality: 90 }).toBuffer()));
const LISTA = ['Cuerpo', 'Cabeza', 'BrazoD', 'BrazoI', 'AntebrazoD', 'AntebrazoI', 'ManoD', 'ManoI'], sitio = { Cuerpo: [0, 0, 0], Cabeza: mundo.Head }; if (V.anda) LISTA.push('MusloD', 'MusloI', 'PantorrillaD', 'PantorrillaI'); for (const [a, b] of HUESO) if (b !== 'Cuello') sitio[b] = mundo[a];
const padre = { Cabeza: 'Cuerpo', BrazoD: 'Cuerpo', BrazoI: 'Cuerpo', AntebrazoD: 'BrazoD', AntebrazoI: 'BrazoI', ManoD: 'AntebrazoD', ManoI: 'AntebrazoI', MusloD: 'Cuerpo', MusloI: 'Cuerpo', PantorrillaD: 'MusloD', PantorrillaI: 'MusloI' }, nodo = {};
for (const h of LISTA) { const o = padre[h] ? sitio[padre[h]] : [0, 0, 0]; nodo[h] = out.createNode(h).setTranslation(sitio[h].map((v, k) => v - o[k])); (padre[h] ? nodo[padre[h]] : esc).addChild(nodo[h]); }
const acc = (t, a) => out.createAccessor().setType(t).setArray(a).setBuffer(buf), piel = out.createSkin('Vecino').setSkeleton(nodo.Cuerpo).setInverseBindMatrices(acc('MAT4', new Float32Array(LISTA.flatMap(h => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -sitio[h][0], -sitio[h][1], -sitio[h][2], 1])))); LISTA.forEach(h => piel.addJoint(nodo[h]));
let tri = 0; const yC = mundo.Head[1], yN = mundo.Neck[1], yM = V.anda ? mundo.Thigh_L[1] : 0, cuenta = [];
for (const lejos of V.anda ? [false, true] : [false]) {
const malla = out.createMesh(lejos ? 'Lejos' : 'Vecino'); tri = 0;
for (const pelo of [false, true]) {
  const P = [], N = [], U = [], C = [], J = [], W = [], I = [];
  for (const p of piezas) {
    if ((p.mat.nombre === 'Cabello') !== pelo) continue; const nuevo = new Map(), { x, y, lado } = p.mat, borde = 1 / (lado || 1);
    for (const i of p.idx) {
      if (!nuevo.has(i)) {
        nuevo.set(i, P.length / 3); const Y = p.pos[i * 3 + 1]; P.push(...p.pos.subarray(i * 3, i * 3 + 3)); N.push(...p.at.subarray(i * 8, i * 8 + 3)); C.push(...[5, 6, 7].map(k => lim(p.at[i * 8 + k]))); let [u, v] = p.at.subarray(i * 8 + 3, i * 8 + 5);
        if (!pelo) { u = (x + Math.max(borde, Math.min(1 - borde, u)) * lado) / LADO; v = (y + Math.max(borde, Math.min(1 - borde, v)) * lado) / LADO; } U.push(u, v);
        // el cuello se tuerce con la cabeza; el pelo largo, cada vez menos hacia abajo
        const w = p.h === 'Cuello' ? paso(yN - 0.01, yC + 0.03, Y) : pelo ? paso(yC - 0.26, yC - 0.03, Y) : 1, h = p.h === 'Cuello' ? 1 : LISTA.indexOf(p.h);
        if (yM && p.h === 'Cuerpo' && /^Falda/.test(p.mat.nombre)) { const c = 0.9 * paso(yM + 0.02, yM - 0.42, Y), d = paso(-0.1, 0.1, p.pos[i * 3]); J.push(0, LISTA.indexOf('MusloI'), LISTA.indexOf('MusloD'), 0); W.push(1 - c, c * d, c * (1 - d), 0); } // las dos telas acompañan el paso
        else { J.push(h, 0, 0, 0); W.push(w, 1 - w, 0, 0); }
      } I.push(nuevo.get(i));
    }
  }
  if (!I.length) continue; // con almófar no hay pelo
  if (lejos) { const f = new Float32Array(P), at = new Float32Array(P.length / 3 * 5); for (let i = 0; i < P.length / 3; i++) at.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]], i * 5); let [q] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I), f, 3, at, 5, [0.15, 0.15, 0.15, 0.5, 0.5], null, (pelo ? 500 : 1900) * 3, 0.2, ['Permissive', 'Prune']); I.length = 0; for (const i of q) I.push(i); }
  tri += I.length / 3; malla.addPrimitive(out.createPrimitive().setMaterial(pelo ? peloM : cuerpoM).setIndices(acc('SCALAR', P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I))).setAttribute('POSITION', acc('VEC3', new Float32Array(P))).setAttribute('NORMAL', acc('VEC3', new Float32Array(N))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(U)))
    .setAttribute('COLOR_0', acc('VEC3', new Float32Array(C))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(J))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(W))));
}
esc.addChild(out.createNode(lejos ? 'Lejos' : 'Malla').setMesh(malla).setSkin(piel)); cuenta.push(tri | 0);
}
await out.transform(dedup(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
const glb = await io.writeBinary(out); (await import('node:fs')).writeFileSync(salida, glb);
console.log(quien, cuenta.join(' y '), 'triángulos,', Math.round(glb.length / 1024), 'KB, texturas', out.getRoot().listTextures().map(t => `${t.getName()} ${Math.round(t.getImage().length / 1024)}`).join(' '), '| alto', Math.max(...piezas.filter(p => p.h === 'Cabeza').map(p => { let m = 0; for (let i = 1; i < p.pos.length; i += 3) m = Math.max(m, p.pos[i]); return m; })).toFixed(2));
