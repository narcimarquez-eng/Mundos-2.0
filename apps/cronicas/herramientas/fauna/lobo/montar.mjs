// lobo original (textura y material) + lobo_nuevo.json -> glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {resample,meshopt,prune,unpartition,quantize} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [orig,js,sal]=process.argv.slice(2),d=await io.read(orig),r=d.getRoot(),o=JSON.parse(fs.readFileSync(js)),buf=r.listBuffers()[0];
for(const a of r.listAnimations()){for(const c of a.listChannels())c.dispose();for(const s of a.listSamplers())s.dispose();a.dispose()}
const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf),F=a=>new Float32Array(a);
const by=Object.fromEntries(r.listNodes().map(n=>[n.getName(),n]));
o.order.forEach((n,i)=>{if(!by[n]){by[n]=d.createNode(n);by[o.order[o.par[i]]].addChild(by[n])}by[n].setTranslation(o.rel[i]).setRotation([0,0,0,1]).setScale([1,1,1])});
const mn=r.listNodes().find(n=>n.getMesh()),mat=r.listMaterials()[0],old=mn.getMesh(),sk=mn.getSkin();
const ib=[];for(const q of o.Q)ib.push(1,0,0,0,0,1,0,0,0,0,1,0,-q[0],-q[1],-q[2],1);
const s2=d.createSkin(sk.getName()).setSkeleton(by.Hips).setInverseBindMatrices(acc('MAT4',F(ib)));for(const n of o.order)s2.addJoint(by[n]);
const p=d.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR',new Uint16Array(o.I))).setAttribute('POSITION',acc('VEC3',F(o.P))).setAttribute('NORMAL',acc('VEC3',F(o.N))).setAttribute('TEXCOORD_0',acc('VEC2',F(o.uv))).setAttribute('COLOR_0',acc('VEC3',F(o.C))).setAttribute('JOINTS_0',acc('VEC4',new Uint8Array(o.J))).setAttribute('WEIGHTS_0',acc('VEC4',F(o.W)));
mn.setMesh(d.createMesh('Cuerpo').addPrimitive(p)).setSkin(s2).setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);old.dispose();sk.dispose();
for(const a of o.anims){const an=d.createAnimation(a.name),t=acc('SCALAR',F(a.t));const ch=(n,path,ty,v)=>{const s=d.createAnimationSampler().setInput(t).setOutput(acc(ty,F(v))).setInterpolation('LINEAR');an.addSampler(s).addChannel(d.createAnimationChannel().setTargetNode(by[n]).setTargetPath(path).setSampler(s))};
o.order.forEach((n,i)=>ch(n,'rotation','VEC4',a.rot[i]));ch('Hips','translation','VEC3',a.pos)}
await d.transform(prune({keepAttributes:true}),resample({tolerance:1e-4}),unpartition(),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}));
await io.write(sal,d);console.log(sal,fs.statSync(sal).size);
