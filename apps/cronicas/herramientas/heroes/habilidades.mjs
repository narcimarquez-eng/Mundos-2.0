// Las animaciones de las tres habilidades de un arma (js/habilidades.js), en un archivo aparte que comparten todos los que la
// llevan: el esqueleto es el mismo. Sale solo el esqueleto y los clips h1, h2 y h3, sin mallas, más los que les falten a los conjuntos (COMUNES).
// Uso: con lo mismo que componer.mjs, node habilidades.mjs <arma> entrada.bruto.glb salida.glb heroe.bruto.glb
// La entrada es cualquier conjunto con esa arma sacado con estudio.mjs. Con PICOS=1 dice a qué velocidad va cada mano y cuándo.
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, meshopt, resample } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import * as THREE from 'three'; import fs from 'node:fs';
import { HABILIDADES, COMUNES } from './heroes.mjs';
const [arma, entrada, salida, heroe] = process.argv.slice(2), CLIPS = HABILIDADES[arma];
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), raiz = (await io.read(entrada)).getRoot();
const NOM = { Pelvis: 'Hips', Torso: 'Chest', Neck: 'Neck', Head: 'Head', Shoulder_L: 'LeftArm', Shoulder_R: 'RightArm', Elbow_L: 'LeftForeArm', Elbow_R: 'RightForeArm', Wrist_L: 'LeftHand', Wrist_R: 'RightHand', Hip_L: 'LeftUpLeg', Hip_R: 'RightUpLeg', Knee_L: 'LeftLeg', Knee_R: 'RightLeg', Ankle_L: 'LeftFoot', Ankle_R: 'RightFoot' };
const anims = CLIPS.map(c => raiz.listAnimations().find(a => a.getName() === c) || (() => { throw new Error('falta ' + c); })());
const movidos = new Set(anims.flatMap(a => a.listChannels().map(c => c.getTargetNode()))), util = new Set();
for (const n of raiz.listNodes()) if (NOM[n.getName()] || (movidos.has(n) && n.getName() !== 'BowArrow')) for (let q = n; q; q = q.getParentNode()) util.add(q);
const out = new Document(), buf = out.createBuffer(), esc = out.createScene('Habilidades'), nuevo = new Map();
const copia = (n, pad) => { const c = out.createNode(NOM[n.getName()] || n.getName()).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()); pad.addChild(c); nuevo.set(n, c); for (const h of n.listChildren()) if (util.has(h)) copia(h, c); };
for (const n of raiz.listScenes()[0].listChildren()) if (util.has(n)) copia(n, esc);
const acc = (t, a) => out.createAccessor().setType(t).setArray(a).setBuffer(buf);
const otra = (await io.read(heroe)).getRoot(), porNombre = new Map([...nuevo].map(([n, c]) => [n.getName(), c])), extra = Object.entries(COMUNES[arma]).map(([c, nombre]) => [otra.listAnimations().find(a => a.getName() === c), nombre]);
[...anims.map((a, k) => [a, 'h' + (k + 1)]), ...extra].forEach(([a, nombre]) => { const b = out.createAnimation(nombre);
  for (const c of a.listChannels()) { const n = c.getTargetNode(), d = porNombre.get(n.getName()), ruta = c.getTargetPath(); if (!d || (ruta === 'scale' && !/^Bow/.test(n.getName()))) continue;
    const s = c.getSampler(), v = s.getOutput().getArray().slice();
    // en su sitio, como en componer.mjs: quien avanza es el jugador
    if (n.getName() === 'Pelvis' && ruta === 'translation') { const r = n.getTranslation(); for (let i = 0; i < v.length; i += 3) for (const q of [0, 2]) v[i + q] = r[q] + Math.max(-0.12, Math.min(0.12, v[i + q] - r[q])); }
    const sm = out.createAnimationSampler().setInput(acc('SCALAR', new Float32Array(s.getInput().getArray()))).setOutput(acc(ruta === 'rotation' ? 'VEC4' : 'VEC3', new Float32Array(v)));
    b.addSampler(sm).addChannel(out.createAnimationChannel().setTargetNode(d).setTargetPath(ruta).setSampler(sm)); } });
if (process.env.PICOS) for (const a of out.getRoot().listAnimations()) { // velocidad de las manos respecto a la cadera, por tramos de 0,1 s
  const m = new Map(), ir = (n, p) => { const o = new THREE.Object3D(); o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale()); p.add(o); m.set(n, o); m.set(n.getName(), o); n.listChildren().forEach(h => ir(h, o)); }, e = new THREE.Object3D(); esc.listChildren().forEach(n => ir(n, e));
  const T = Math.max(...a.listSamplers().map(s => s.getInput().getArray().at(-1))), F = 60, n = Math.floor(T * F), filas = { RightHand: [], LeftHand: [], Hips: [] }, ant = {}, v3 = new THREE.Vector3(), qa = new THREE.Quaternion();
  for (let i = 0; i <= n; i++) { const t = i / F; for (const c of a.listChannels()) { const o = m.get(c.getTargetNode()), s = c.getSampler(), en = s.getInput().getArray(); let k = 0; while (k < en.length - 2 && en[k + 1] < t) k++; const u = Math.max(0, Math.min(1, (t - en[k]) / (en[k + 1] - en[k] || 1))), A = s.getOutput().getElement(k, []), B = s.getOutput().getElement(Math.min(k + 1, en.length - 1), []);
      if (c.getTargetPath() === 'rotation') o.quaternion.fromArray(A).slerp(qa.fromArray(B), u); else if (c.getTargetPath() === 'translation') o.position.fromArray(A).lerp(v3.fromArray(B), u); }
    e.updateMatrixWorld(true); for (const h of Object.keys(filas)) { const p = m.get(h).localToWorld(new THREE.Vector3(0, h === 'Hips' ? 0 : -0.6, 0)); filas[h].push(h === 'Hips' ? p.y : ant[h] ? p.distanceTo(ant[h]) * F : 0); ant[h] = p; } }
  console.log(arma, a.getName(), T.toFixed(2) + ' s'); for (const [h, l] of Object.entries(filas)) console.log('  ' + h.padEnd(9), Array.from({ length: Math.ceil(l.length / 6) }, (_, i) => (h === 'Hips' ? l[i * 6].toFixed(1) : Math.round(Math.max(...l.slice(i * 6, i * 6 + 6))))).join(' ')); }
await out.transform(resample(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
fs.writeFileSync(salida, await io.writeBinary(out)); console.log(arma, (fs.statSync(salida).size / 1024).toFixed(0) + ' KB', out.getRoot().listAnimations().length + ' clips');
