// Une el cuerpo MakeHuman (sin ojos ni dientes, tapados por el yelmo) y la armadura en un solo .glb estático
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup, unpartition } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE);
const [salida, ...entradas] = process.argv.slice(2);
const doc = await io.read(entradas[0]);
for (const f of entradas.slice(1)) mergeDocuments(doc, await io.read(f));
const root = doc.getRoot();
const escena = root.listScenes()[0];
for (const s of root.listScenes().slice(1)) { for (const n of s.listChildren()) escena.addChild(n); s.dispose(); }
root.setDefaultScene(escena);
for (const n of root.listNodes()) if (/^(Eye_L|Eye_R|Teeth|Top|Shorts|MPFB_Eye.*)$/.test(n.getName())) n.dispose();
// El cuerpo queda por debajo de la armadura como cota de malla oscura: sin textura de piel y
// metido hacia dentro 1,2 cm por la normal para que no asome entre las placas.
const body = root.listNodes().find(n => n.getName() === 'Body');
for (const prim of body.getMesh().listPrimitives()) {
  const mat = prim.getMaterial();
  mat.setName('CotaMalla').setBaseColorTexture(null).setBaseColorFactor([0.11, 0.105, 0.11, 1]).setMetallicFactor(0.75).setRoughnessFactor(0.55);
  const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL');
  const v = [], n = [];
  for (let i = 0; i < P.getCount(); i++) {
    P.getElement(i, v); N.getElement(i, n);
    P.setElement(i, [v[0] - n[0] * 0.012, v[1] - n[1] * 0.012, v[2] - n[2] * 0.012]);
  }
}
await doc.transform(prune(), dedup(), unpartition());
await io.write(salida, doc);
console.log('nodos', root.listNodes().map(n => n.getName()).filter(n => n).length, 'mallas', root.listMeshes().length);
