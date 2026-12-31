// GLB -> json con las primitivas de todas las mallas y toda la jerarquía
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dequantize} from '@gltf-transform/functions';import {MeshoptDecoder} from 'meshoptimizer';import {writeFileSync} from 'fs';
await MeshoptDecoder.ready;const d=await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}).read(process.argv[2]);await d.transform(dequantize());
const r=d.getRoot(),N=r.listNodes(),s=r.listSkins()[0];
const o={nodes:N.map(n=>({n:n.getName(),t:n.getTranslation(),r:n.getRotation(),s:n.getScale(),p:N.indexOf(n.getParentNode()),m:!!n.getMesh()})),pieles:r.listSkins().length,joints:s.listJoints().map(j=>N.indexOf(j)),ibm:[...s.getInverseBindMatrices().getArray()],prims:[],anims:r.listAnimations().map(a=>({n:a.getName(),ch:a.listChannels().map(c=>[c.getTargetNode().getName(),c.getTargetPath(),[...c.getSampler().getInput().getArray()],[...c.getSampler().getOutput().getArray()]])}))};
for(const m of r.listMeshes())for(const p of m.listPrimitives()){const q={idx:[...p.getIndices().getArray()],mat:p.getMaterial().getName()};for(const k of p.listSemantics()){const a=p.getAttribute(k),v=[],w=[];for(let i=0;i<a.getCount();i++)w.push(...a.getElement(i,v));q[k]=w}o.prims.push(q)}
writeFileSync(process.argv[3],JSON.stringify(o));
