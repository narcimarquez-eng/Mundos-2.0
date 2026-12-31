import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dequantize} from '@gltf-transform/functions';import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]);await d.transform(dequantize());const {writeFileSync}=await import('fs');
const p=d.getRoot().listMeshes()[0].listPrimitives()[0],s=d.getRoot().listSkins()[0];
const o={joints:s.listJoints().map(j=>({n:j.getName(),t:j.getTranslation(),r:j.getRotation(),p:s.listJoints().indexOf(j.getParentNode())})),ibm:[...s.getInverseBindMatrices().getArray()],idx:[...p.getIndices().getArray()],mesh:d.getRoot().listNodes().filter(n=>n.getMesh()).map(n=>n.getMatrix()),anims:d.getRoot().listAnimations().map(a=>({n:a.getName(),ch:a.listChannels().map(c=>[c.getTargetNode().getName(),c.getTargetPath(),[...c.getSampler().getInput().getArray()],[...c.getSampler().getOutput().getArray()]])}))};
for(const k of ['POSITION','JOINTS_0','WEIGHTS_0','COLOR_0','TEXCOORD_0','NORMAL']){const a=p.getAttribute(k),v=[];const r=[];for(let i=0;i<a.getCount();i++)r.push(...a.getElement(i,v));o[k]=r}
writeFileSync(process.argv[3],JSON.stringify(o));
