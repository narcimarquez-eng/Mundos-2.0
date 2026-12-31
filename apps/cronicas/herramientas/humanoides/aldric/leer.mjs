// GLB -> json: cada malla en el espacio del modelo en reposo (cada una trae su propia piel) y los huesos en el mundo
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dequantize} from '@gltf-transform/functions';import {MeshoptDecoder} from 'meshoptimizer';import fs from 'fs';
await MeshoptDecoder.ready;const d=await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}).read(process.argv[2]);await d.transform(dequantize());
const r=d.getRoot(),mul=(a,b)=>{const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let f=0;f<4;f++)for(let k=0;k<4;k++)o[c*4+f]+=a[k*4+f]*b[c*4+k];return o};
const o={huesos:[],prims:[],anims:r.listAnimations().map(a=>({n:a.getName(),ch:a.listChannels().map(c=>[c.getTargetNode().getName(),c.getTargetPath(),[...c.getSampler().getInput().getArray()],[...c.getSampler().getOutput().getArray()]])}))};
const vistos=new Set();
for(const n of r.listNodes()){const m=n.getMesh();if(!m)continue;const s=n.getSkin();let js=[],Ms=[];
if(s){js=s.listJoints();const ib=s.getInverseBindMatrices().getArray();Ms=js.map((j,k)=>mul(j.getWorldMatrix(),[...ib.slice(k*16,k*16+16)]));for(const j of js)if(!vistos.has(j.getName())){vistos.add(j.getName());o.huesos.push({n:j.getName(),p:j.getParentNode()?.getName(),M:j.getWorldMatrix(),t:j.getTranslation(),r:j.getRotation(),s:j.getScale()})}}
else Ms=[n.getWorldMatrix()];
const M=Ms[0];const err=Math.max(...Ms.map(m=>Math.max(...m.map((x,i)=>Math.abs(x-M[i])))));
for(const p of m.listPrimitives()){const q={malla:n.getName(),err,mat:r.listMaterials().indexOf(p.getMaterial()),idx:[...p.getIndices().getArray()],hu:js.map(j=>j.getName())};
for(const k of p.listSemantics()){const a=p.getAttribute(k),v=[],w=[];for(let i=0;i<a.getCount();i++){a.getElement(i,v);if(k==='POSITION'||k==='NORMAL'){const [x,y,z]=v,e=k==='POSITION'?1:0;const t=[0,1,2].map(f=>M[f]*x+M[4+f]*y+M[8+f]*z+e*M[12+f]);if(!e){const l=Math.hypot(...t)||1;t.forEach((c,i)=>t[i]=c/l)}w.push(...t)}else w.push(...v)}q[k]=w}o.prims.push(q)}}
fs.writeFileSync(process.argv[3],JSON.stringify(o));
