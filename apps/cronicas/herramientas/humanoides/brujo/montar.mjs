// original + nuevo.json -> glb (malla, texturas y huesos originales; pesos, huesos nuevos y clips del json)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {resample,meshopt,prune,unpartition,quantize,dequantize} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [orig,js,sal]=process.argv.slice(2),d=await io.read(orig),r=d.getRoot(),o=JSON.parse(fs.readFileSync(js)),buf=r.listBuffers()[0];await d.transform(dequantize());
for(const a of r.listAnimations()){for(const c of a.listChannels())c.dispose();for(const s of a.listSamplers())s.dispose();a.dispose()}
const acc=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(buf),F=a=>new Float32Array(a),by=Object.fromEntries(r.listNodes().map(n=>[n.getName(),n])),sk=r.listSkins()[0],ib=[...sk.getInverseBindMatrices().getArray()];
for(const b of o.nuevos){const n=d.createNode(b.n).setTranslation(b.t).setRotation(b.r);by[b.p].addChild(n);by[b.n]=n;sk.addJoint(n);const k=1/o.sc,M=b.m;for(let c=0;c<3;c++)ib.push(M[c][0]*k,M[c][1]*k,M[c][2]*k,0);for(let f=0;f<3;f++)ib.push(-k*(M[0][f]*b.q[0]+M[1][f]*b.q[1]+M[2][f]*b.q[2]));ib.push(1)}
sk.setInverseBindMatrices(acc('MAT4',F(ib)));const p=r.listMeshes()[0].listPrimitives()[0];
p.setAttribute('POSITION',acc('VEC3',F(o.P))).setAttribute('JOINTS_0',acc('VEC4',new Uint8Array(o.J))).setAttribute('WEIGHTS_0',acc('VEC4',F(o.W)));

{const n=by.Hips,q=n.getTranslation();n.setTranslation([q[0],q[1]+o.sueloY,q[2]])}   // la pose de reposo también pisa el suelo: hay juegos que miden ahí la altura
for(const a of o.anims){const an=d.createAnimation(a.name),t=acc('SCALAR',F(a.t));const ch=(n,path,ty,v,m='LINEAR')=>{const s=d.createAnimationSampler().setInput(t).setOutput(acc(ty,F(v))).setInterpolation(m);an.addSampler(s).addChannel(d.createAnimationChannel().setTargetNode(by[n]).setTargetPath(path).setSampler(s))};
o.nm.forEach((n,i)=>ch(n,'rotation','VEC4',a.rot[i]));ch('Hips','translation','VEC3',a.pos);}
await d.transform(prune({keepAttributes:true,keepLeaves:true}),resample({tolerance:1e-4}),unpartition(),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}));
await io.write(sal,d);console.log(sal,fs.statSync(sal).size);
