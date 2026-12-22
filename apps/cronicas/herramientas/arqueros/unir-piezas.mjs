// Prepara un arquero de Salón 3D para el juego: junta en una malla las piezas que comparten esqueleto y textura (de 13–16
// órdenes de dibujo a 3: cuerpo, cuerda y flecha), quita los clips que no se usan y, si se pide, reduce triángulos.
// Uso (con las mismas dependencias que ../comprimir-modelo.mjs): node unir-piezas.mjs entrada.glb salida.glb [fracción]
// Después: node ../comprimir-modelo.mjs salida.glb ../../modelos/<nombre>.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { joinPrimitives, prune, weld, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
const CLIPS = new Set(['Idle', 'Walk', 'Attack', 'Hit', 'Death']);
const [entrada, salida, fraccion] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(entrada), raiz = doc.getRoot();
for (const a of raiz.listAnimations()) if (!CLIPS.has(a.getName())) a.dispose();

// Las pieles solo se pueden juntar si sus huesos y matrices de enlace son los mismos
const firma = s => s.listJoints().map(j => j.getName()).join() + Array.from(s.getInverseBindMatrices().getArray()).map(v => v.toFixed(4)).join();
const grupos = new Map();
for (const n of raiz.listNodes()) {
  if (!n.getMesh() || !n.getSkin()) continue;
  for (const p of n.getMesh().listPrimitives()) {
    const m = p.getMaterial(), t = m.getBaseColorTexture(), k = firma(n.getSkin()) + (t ? 'tex' + raiz.listTextures().indexOf(t) : 'mat' + raiz.listMaterials().indexOf(m));
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push({ n, p });
  }
}
console.log(grupos.size, 'grupos de', [...grupos.values()].reduce((a, g) => a + g.length, 0), 'piezas');
for (const g of grupos.values()) {
  if (g.length < 2) continue;
  g.sort((a, b) => b.p.getIndices().getCount() - a.p.getIndices().getCount());
  const mat = g[0].p.getMaterial(); // manda el material de la pieza mayor (solo cambia un poco la rugosidad)
  for (const { p } of g) p.setMaterial(mat);
  const union = joinPrimitives(g.map(x => x.p));
  const malla = doc.createMesh('Cuerpo').addPrimitive(union);
  g[0].n.setMesh(malla);
  for (const { n } of g.slice(1)) n.dispose();
}
await doc.transform(prune({ keepAttributes: true }), weld());
if (fraccion) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: +fraccion, error: 0.004 }));
await io.write(salida, doc);
console.log('triángulos', raiz.listMeshes().reduce((a, m) => a + m.listPrimitives().reduce((b, p) => b + p.getIndices().getCount() / 3, 0), 0));
