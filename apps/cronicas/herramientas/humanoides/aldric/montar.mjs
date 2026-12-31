// nuevo.json -> glb con una sola piel: el cuerpo con el material del original y el mandoble con el suyo. node montar.mjs original.glb espada.glb nuevo.json salida.glb [web] [clips...]
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {resample,meshopt,prune,unpartition,quantize,dequantize,dedup,copyToDocument} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
let [orig,esp,js,sal,...solo]=process.argv.slice(2);const web=solo[0]==='web';if(web)solo=[];
const d=await io.read(orig),e=await io.read(esp),r=d.getRoot(),o=JSON.parse(fs.readFileSync(js)),buf=r.listBuffers()[0];await d.transform(dequantize());
const cuerpo=r.listNodes().find(n=>n.getName()==='ES_Cuerpo').getMesh().listPrimitives()[0].getMaterial().setName('aldric'),me=e.getRoot().listMaterials()[0],acero=copyToDocument(d,e,[me]).get(me);
for(const b of r.listBuffers())if(b!==buf)for(const a of r.listAccessors())a.setBuffer(buf);
for(const a of r.listAnimations()){for(const c of a.listChannels())c.dispose();for(const s of a.listSamplers())s.dispose();a.dispose()}
const raiz=r.listNodes().find(n=>n.getName()==='Humanoide_Animado');for(const n of r.listNodes())if(n!==raiz&&n!==raiz.getParentNode())n.dispose();for(const m of r.listMeshes())m.dispose();for(const s of r.listSkins())s.dispose();
const acc=(t,a,n)=>d.createAccessor().setType(t).setArray(a).setNormalized(!!n).setBuffer(buf),F=a=>new Float32Array(a),by={},sk=d.createSkin('Aldric'),ib=[];
for(const h of o.huesos){const n=d.createNode(h.n).setTranslation(h.t);by[h.n]=n;(h.p?by[h.p]:raiz).addChild(n);sk.addJoint(n);ib.push(1,0,0,0,0,1,0,0,0,0,1,0,-h.q[0],-h.q[1],-h.q[2],1)}
sk.setInverseBindMatrices(acc('MAT4',F(ib))).setSkeleton(by.Hips);
const nv=o.P.length/3,malla=d.createMesh('Aldric');
for(const arma of [false,true]){const idx=o.idx.filter((_,i)=>o.mallas[i].startsWith('Mandoble')===arma).flat(),us=[...new Set(idx)].sort((a,b)=>a-b),de=new Map(us.map((v,i)=>[v,i])),t=(a,k)=>us.flatMap(v=>a.slice(v*k,v*k+k));
malla.addPrimitive(d.createPrimitive().setMaterial(arma?acero:cuerpo).setIndices(acc('SCALAR',new Uint16Array(idx.map(v=>de.get(v))))).setAttribute('POSITION',acc('VEC3',F(t(o.P,3)))).setAttribute('NORMAL',acc('VEC3',F(t(o.N,3)))).setAttribute('TEXCOORD_0',acc('VEC2',F(t(o.UV,2)))).setAttribute('JOINTS_0',acc('VEC4',new Uint8Array(t(o.J,4)))).setAttribute('WEIGHTS_0',acc('VEC4',F(t(o.W,4)))))}
raiz.addChild(d.createNode('Aldric').setMesh(malla).setSkin(sk));
const corto=v=>new Int16Array(v.map(x=>Math.round(Math.max(-1,Math.min(1,x))*32767)));
for(const a of o.anims){if(solo.length&&!solo.includes(a.name))continue;const an=d.createAnimation(a.name),t=acc('SCALAR',F(a.t)),ch=(n,path,s)=>{s=d.createAnimationSampler().setInput(t).setOutput(s).setInterpolation('LINEAR');an.addSampler(s).addChannel(d.createAnimationChannel().setTargetNode(by[n]).setTargetPath(path).setSampler(s))};
o.huesos.forEach((h,i)=>ch(h.n,'rotation',acc('VEC4',corto(a.rot[i]),true)));ch('Hips','translation',acc('VEC3',F(a.pos)));ch('Mandoble','translation',acc('VEC3',F(a.pe)))}
await d.transform(resample({tolerance:1e-4}),dedup(),prune({keepAttributes:false,keepLeaves:true}),unpartition());
if(web)await d.transform(quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}));
else for(const x of r.listExtensionsUsed())if(x.extensionName==='EXT_meshopt_compression'||x.extensionName==='KHR_mesh_quantization')x.dispose();   // Godot no los lee
await io.write(sal,d);console.log(sal,fs.statSync(sal).size);
