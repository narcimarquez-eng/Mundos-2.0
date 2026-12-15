// Copia clips del robot alado (mismo esqueleto de 19 huesos del auto-rig de Salón, reposo sin rotación)
// al caballero. Las rotaciones locales pasan tal cual; la traslación de Hips se reescala a la altura del
// caballero respecto a su pose de reposo. Uso: node fusionar.mjs salida.glb caballero.glb robot.glb [clip,...]
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, unpartition } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE);
const [salida, fCab, fRob, lista, quitar] = process.argv.slice(2);
const doc = await io.read(fCab), rob = await io.read(fRob);
const nodosCab = new Map(doc.getRoot().listSkins()[0].listJoints().map(n => [n.getName(), n]));
const nodosRob = new Map(rob.getRoot().listSkins()[0].listJoints().map(n => [n.getName(), n]));
const restCab = nodosCab.get('Hips').getTranslation(), restRob = nodosRob.get('Hips').getTranslation();
const k = restCab[1] / restRob[1];
const buffer = doc.getRoot().listBuffers()[0];
const elegidos = lista ? lista.split(',') : null;
if (quitar) for (const a of doc.getRoot().listAnimations()) if (quitar.split(',').includes(a.getName())) a.dispose();
let n = 0;
for (const a of rob.getRoot().listAnimations()) {
  const nombre = a.getName();
  const destino = elegidos ? elegidos.find(e => e.split(':')[0] === nombre) : nombre;
  if (!destino) continue;
  const nuevoNombre = destino.split(':')[1] || nombre;
  const anim = doc.createAnimation(nuevoNombre);
  for (const ch of a.listChannels()) {
    const nodo = nodosCab.get(ch.getTargetNode().getName());
    if (!nodo) continue;
    const s = ch.getSampler(), ruta = ch.getTargetPath();
    const entrada = doc.createAccessor().setType('SCALAR').setArray(s.getInput().getArray().slice()).setBuffer(buffer);
    let datos = s.getOutput().getArray().slice();
    if (ruta === 'translation') {
      if (nodo.getName() !== 'Hips') continue;
      for (let i = 0; i < datos.length; i += 3) for (let c = 0; c < 3; c++) datos[i + c] = restCab[c] + (datos[i + c] - restRob[c]) * k;
    } else if (ruta === 'scale') continue;
    const salidaAcc = doc.createAccessor().setType(s.getOutput().getType()).setArray(datos).setBuffer(buffer);
    const smp = doc.createAnimationSampler().setInput(entrada).setOutput(salidaAcc).setInterpolation(s.getInterpolation());
    anim.addSampler(smp).addChannel(doc.createAnimationChannel().setTargetNode(nodo).setTargetPath(ruta).setSampler(smp));
  }
  n++;
}
await doc.transform(prune(), dedup(), unpartition());
await io.write(salida, doc);
console.log('clips copiados', n, 'escala Hips', k.toFixed(3), 'total', doc.getRoot().listAnimations().map(a => a.getName()).join(','));
