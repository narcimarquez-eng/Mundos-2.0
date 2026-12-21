// Guerrero León para el juego (uso: node componer.mjs salida.glb guerrero_leon_real_animado.glb soldado2_real_animado.glb [ratio=0.45] [textura=1024]).
// Pone en la mano derecha del guerrero la espada del Soldado de la Guardia (pieza SO_Espada, pesada al hueso RightHand),
// deja los clips útiles con los nombres del caballero, une las piezas en 3 primitivas (cuerpo, cabeza, espada: 3 draw
// calls) con una sola piel, simplifica, pasa las texturas a WebP y cuantiza + meshopt.
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, weld, simplify, textureCompress, quantize, meshopt, resample, unpartition } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const [salida, entrada, donante, ratio = '0.45', tam = '1024'] = process.argv.slice(2);
const doc = await io.read(entrada), dDoc = await io.read(donante);
const root = doc.getRoot(), buffer = root.listBuffers()[0];

const CLIPS = { Idle: 'Idle', Walk: 'Walk', Attack: 'Attack', Hit: 'Hit', Death: 'Death', ElementalShot: 'ElementalShot',
  armadura_run: 'run', armadura_jump: 'jump', armadura_dodge: 'dodge', armadura_normal_slash: 'normal_slash',
  armadura_normal_heavy: 'normal_heavy', armadura_arcane_tempest: 'arcane_tempest', armadura_victory: 'victory' };
for (const a of root.listAnimations()) { const n = CLIPS[a.getName()]; n ? a.setName(n) : a.dispose(); }

// Matriz 4x4 (column-major) helpers
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const inv = m => { // inversa afín (rotación-escala 3x3 + traslación)
  const [a, b, c, , d, e, f, , g, h, i] = m, det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
  const r = [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det, 0, (f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det, 0, (d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det, 0, 0, 0, 0, 1];
  const t = [m[12], m[13], m[14]]; for (let k = 0; k < 3; k++) r[12 + k] = -(r[k] * t[0] + r[4 + k] * t[1] + r[8 + k] * t[2]); return r;
};
const ibmDe = (skin, hueso) => { const i = skin.listJoints().findIndex(j => j.getName() === hueso); return { i, m: Array.from(skin.getInverseBindMatrices().getArray().slice(i * 16, i * 16 + 16)) }; };

// Piel común del guerrero (todas las piezas tienen los mismos 19 huesos en el mismo orden)
const skins = root.listSkins(), piel = skins[0];
const nombres = piel.listJoints().map(j => j.getName()).join();
for (const s of skins) if (s.listJoints().map(j => j.getName()).join() !== nombres) throw new Error('pieles distintas');
for (const n of root.listNodes()) if (n.getSkin()) n.setSkin(piel);
for (const s of skins) if (s !== piel) s.dispose();

// Espada del soldado: de su espacio de unión al del guerrero (v' = IBM_guerrero⁻¹ · IBM_soldado · v en RightHand)
const nEsp = dDoc.getRoot().listNodes().find(n => n.getName() === 'SO_Espada');
if (!nEsp) throw new Error('el donante no tiene SO_Espada');
const pEsp = nEsp.getMesh().listPrimitives()[0];
const mano = ibmDe(piel, 'RightHand'), manoD = ibmDe(nEsp.getSkin(), 'RightHand');
const T = mul(inv(mano.m), manoD.m);
const pos = pEsp.getAttribute('POSITION').getArray(), nor = pEsp.getAttribute('NORMAL').getArray();
const nPos = new Float32Array(pos.length), nNor = new Float32Array(nor.length);
for (let i = 0; i < pos.length; i += 3) {
  const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], [u, v, w] = [nor[i], nor[i + 1], nor[i + 2]];
  for (let k = 0; k < 3; k++) { nPos[i + k] = T[k] * x + T[4 + k] * y + T[8 + k] * z + T[12 + k]; nNor[i + k] = T[k] * u + T[4 + k] * v + T[8 + k] * w; }
  const l = Math.hypot(nNor[i], nNor[i + 1], nNor[i + 2]) || 1; nNor[i] /= l; nNor[i + 1] /= l; nNor[i + 2] /= l;
}
const nV = pos.length / 3, jts = new Uint16Array(nV * 4), wts = new Float32Array(nV * 4);
for (let i = 0; i < nV; i++) { jts[i * 4] = mano.i; wts[i * 4] = 1; }
// Material de la espada con las texturas del soldado
const mD = pEsp.getMaterial();
const copiaTex = (t, nombre) => t && doc.createTexture(nombre).setImage(t.getImage()).setMimeType(t.getMimeType());
const matEsp = doc.createMaterial('Espada').setBaseColorFactor(mD.getBaseColorFactor()).setMetallicFactor(mD.getMetallicFactor()).setRoughnessFactor(mD.getRoughnessFactor())
  .setBaseColorTexture(copiaTex(mD.getBaseColorTexture(), 'Espada_color')).setMetallicRoughnessTexture(copiaTex(mD.getMetallicRoughnessTexture(), 'Espada_mr'));
const acc = (arr, tipo, norm = false) => doc.createAccessor().setType(tipo).setArray(arr).setNormalized(norm).setBuffer(buffer);
const primEsp = doc.createPrimitive().setMaterial(matEsp)
  .setAttribute('POSITION', acc(nPos, 'VEC3')).setAttribute('NORMAL', acc(nNor, 'VEC3'))
  .setAttribute('TEXCOORD_0', acc(new Float32Array(pEsp.getAttribute('TEXCOORD_0').getArray()), 'VEC2'))
  .setAttribute('JOINTS_0', acc(jts, 'VEC4')).setAttribute('WEIGHTS_0', acc(wts, 'VEC4'))
  .setIndices(acc(new Uint32Array(pEsp.getIndices().getArray()), 'SCALAR'));

// Une las piezas del guerrero por material (todas menos la cabeza comparten texturas): cuerpo + cabeza + espada
const nodos = root.listNodes().filter(n => n.getMesh());
const grupos = new Map();
for (const n of nodos) for (const p of n.getMesh().listPrimitives()) {
  const m = p.getMaterial(), clave = m.getBaseColorTexture();
  if (!grupos.has(clave)) grupos.set(clave, { mat: m, prims: [] });
  grupos.get(clave).prims.push(p);
}
const malla = doc.createMesh('GuerreroLeon');
let i = 0;
for (const { mat, prims } of grupos.values()) {
  mat.setName(i++ === 0 ? 'Guerrero' : 'Melena');
  const sems = ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'], datos = {}, idx = []; let off = 0;
  for (const s of sems) datos[s] = [];
  for (const p of prims) {
    for (const s of sems) for (const v of p.getAttribute(s).getArray()) datos[s].push(v);
    for (const k of p.getIndices().getArray()) idx.push(k + off);
    off += p.getAttribute('POSITION').getCount();
  }
  const prim = doc.createPrimitive().setMaterial(mat);
  for (const s of sems) { const a0 = prims[0].getAttribute(s); prim.setAttribute(s, acc(new (a0.getArray().constructor)(datos[s]), a0.getType(), a0.getNormalized())); }
  prim.setIndices(acc(new Uint32Array(idx), 'SCALAR'));
  malla.addPrimitive(prim);
}
malla.addPrimitive(primEsp);
nodos[0].setMesh(malla).setName('GuerreroLeon');
for (const n of nodos.slice(1)) n.dispose();
for (const m of root.listMaterials()) if (!malla.listPrimitives().some(p => p.getMaterial() === m)) m.dispose();

await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
await doc.transform(
  dedup(), prune(), weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: 0.0008 }),
  resample(),
  // la espada ocupa poco en pantalla: sus texturas (las del soldado) a la mitad
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+tam / 2, +tam / 2], quality: 82, pattern: /^Espada/ }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+tam, +tam], quality: 82 }),
  prune(), unpartition(),
  quantize(), meshopt({ encoder: MeshoptEncoder, level: 'high' })
);
await io.write(salida, doc);
const tri = root.listMeshes()[0].listPrimitives().map(p => p.getIndices().getCount() / 3);
console.log('primitivas', tri.length, 'triángulos', tri.join('+'), 'texturas', root.listTextures().length, 'clips', root.listAnimations().map(a => a.getName()).join(','));
