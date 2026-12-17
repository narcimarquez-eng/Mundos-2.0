// Comprime el soldado para el juego (uso: node comprimir.mjs salida.glb entrada.glb [ratio=0.55] [textura=1024]): clips útiles con los nombres del caballero, una sola piel/malla/material,
// simplificación suave, texturas 1024 WebP y geometría cuantizada + meshopt.
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, unpartition, weld, simplify, textureCompress, quantize, meshopt, resample } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const [salida, entrada, ratio = '0.55', tam = '1024'] = process.argv.slice(2);
const doc = await io.read(entrada);
const root = doc.getRoot(), buffer = root.listBuffers()[0];
const CLIPS = { Idle: 'Idle', Walk: 'Walk', Attack: 'Attack', Hit: 'Hit', Death: 'Death', ElementalShot: 'ElementalShot',
  armadura_run: 'run', armadura_jump: 'jump', armadura_dodge: 'dodge', armadura_normal_slash: 'normal_slash',
  armadura_normal_heavy: 'normal_heavy', armadura_arcane_tempest: 'arcane_tempest', armadura_victory: 'victory' };
for (const a of root.listAnimations()) { const n = CLIPS[a.getName()]; n ? a.setName(n) : a.dispose(); }
// Todas las pieles comparten huesos y matrices inversas (las de 19 son prefijo de la de 24): una sola piel
const skins = root.listSkins(), piel = skins.find(s => s.listJoints().length === 24);
for (const n of root.listNodes()) if (n.getSkin()) n.setSkin(piel);
for (const s of skins) if (s !== piel) s.dispose();
const mat = root.listMaterials()[0].setName('Soldado');
for (const m of root.listMaterials().slice(1)) m.dispose();
// Une las 22 piezas en una primitiva
const nodos = root.listNodes().filter(n => n.getMesh());
const prims = nodos.map(n => n.getMesh().listPrimitives()[0]);
const sems = prims[0].listSemantics(), datos = {}, idx = []; let off = 0;
for (const s of sems) datos[s] = [];
for (const p of prims) {
  p.setMaterial(mat);
  for (const s of sems) for (const v of p.getAttribute(s).getArray()) datos[s].push(v);
  for (const i of p.getIndices().getArray()) idx.push(i + off);
  off += p.getAttribute('POSITION').getCount();
}
const prim = doc.createPrimitive().setMaterial(mat);
for (const s of sems) { const a0 = prims[0].getAttribute(s); prim.setAttribute(s, doc.createAccessor().setType(a0.getType()).setArray(new (a0.getArray().constructor)(datos[s])).setNormalized(a0.getNormalized()).setBuffer(buffer)); }
prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buffer));
nodos[0].setMesh(doc.createMesh('Soldado').addPrimitive(prim)).setName('Soldado');
for (const n of nodos.slice(1)) n.dispose();
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
await doc.transform(
  dedup(), prune(), weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: 0.0008 }),
  resample(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+tam, +tam], quality: 82 }),
  prune(), unpartition(),
  quantize(), meshopt({ encoder: MeshoptEncoder, level: 'high' })
);
await io.write(salida, doc);
const p = root.listMeshes()[0].listPrimitives()[0];
console.log('prims', root.listMeshes().reduce((s, m) => s + m.listPrimitives().length, 0), 'vértices', p.getAttribute('POSITION').getCount(), 'triángulos', p.getIndices().getCount() / 3, 'clips', root.listAnimations().map(a => a.getName()).join(','));
