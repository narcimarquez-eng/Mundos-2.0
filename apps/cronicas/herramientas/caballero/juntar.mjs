// Deja solo los clips que usa el juego y une las piezas con la misma piel y material (menos draw calls).
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, unpartition, weld, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE);
const [salida, entrada, mantener] = process.argv.slice(2);
const doc = await io.read(entrada);
const root = doc.getRoot(), buffer = root.listBuffers()[0];
const keep = mantener.split(',');
for (const a of root.listAnimations()) if (!keep.includes(a.getName())) a.dispose();
await doc.transform(dedup());
// El cuerpo queda bajo la armadura: sin morphs ni UV, y simplificado
for (const n of root.listNodes()) if (n.getName() === 'Body') for (const p of n.getMesh().listPrimitives()) {
  for (const t of p.listTargets()) t.dispose();
  p.setAttribute('TEXCOORD_0', null);
  n.getMesh().setWeights([]);
}
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.45, error: 0.002 }));
const grupos = new Map();
for (const n of root.listNodes()) {
  const m = n.getMesh(); if (!m || !n.getSkin()) continue;
  const p = m.listPrimitives()[0];
  const clave = p.getMaterial().getName() + '|' + p.listSemantics().sort().join(',') + '|' + n.getSkin().getName();
  if (!grupos.has(p.getMaterial())) grupos.set(p.getMaterial(), []);
  grupos.get(p.getMaterial()).push({ n, p, clave, mat: n.getMatrix().map(v => v.toFixed(5)).join() });
}
for (const [mat, lista] of grupos) {
  const sub = new Map();
  for (const it of lista) { const k = it.clave + it.mat; if (!sub.has(k)) sub.set(k, []); sub.get(k).push(it); }
  for (const items of sub.values()) {
    if (items.length < 2) continue;
    const base = items[0], sems = base.p.listSemantics();
    const datos = {}, idx = [];
    let off = 0;
    for (const s of sems) datos[s] = [];
    for (const it of items) {
      for (const s of sems) datos[s].push(...it.p.getAttribute(s).getArray());
      const ix = it.p.getIndices().getArray();
      for (const i of ix) idx.push(i + off);
      off += it.p.getAttribute('POSITION').getCount();
    }
    const prim = doc.createPrimitive().setMaterial(mat).setMode(base.p.getMode());
    for (const s of sems) {
      const a0 = base.p.getAttribute(s);
      const Arr = a0.getArray().constructor;
      prim.setAttribute(s, doc.createAccessor().setType(a0.getType()).setArray(new Arr(datos[s])).setNormalized(a0.getNormalized()).setBuffer(buffer));
    }
    prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(off > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)).setBuffer(buffer));
    const nombre = items.map(i => i.n.getName()).join('+').slice(0, 60);
    base.n.setMesh(doc.createMesh(nombre).addPrimitive(prim)).setName(items[0].n.getName().split('_')[0] + '_' + (mat.getName() || 'mat'));
    for (const it of items.slice(1)) it.n.dispose();
  }
}
// Tono final del metal bajo el sol del juego (IBL fuerte): acero más satinado y acero oscuro pavonado
const tonos = [
  { nombre: 'Acero', es: c => Math.abs(c[0] - 0.60) < 0.02, color: [0.42, 0.425, 0.44, 1], rugosidad: 0.48, metal: 0.8 },
  { nombre: 'AceroOscuro', es: c => Math.abs(c[0] - 0.20) < 0.02, color: [0.12, 0.12, 0.13, 1], rugosidad: 0.6, metal: 0.7 },
  { nombre: 'Oro', es: c => Math.abs(c[0] - 0.86) < 0.02, color: [0.78, 0.56, 0.24, 1], rugosidad: 0.34, metal: 1 }
];
for (const m of root.listMaterials()) {
  const e = m.getEmissiveFactor();
  if (e[0] + e[1] + e[2] > 0.1) { m.setName('Runa'); continue; }
  const t = tonos.find(t => t.es(m.getBaseColorFactor()));
  if (t) m.setName(t.nombre).setBaseColorFactor(t.color).setRoughnessFactor(t.rugosidad).setMetallicFactor(t.metal);
  else if (!m.getName()) m.setName('Tela');
}
await doc.transform(prune(), unpartition());
await io.write(salida, doc);
console.log('prims', root.listMeshes().reduce((s, m) => s + m.listPrimitives().length, 0), 'materiales', root.listMaterials().length, 'clips', root.listAnimations().map(a => a.getName()).join(','));
