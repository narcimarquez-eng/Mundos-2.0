// Prepara un cuadrúpedo de Salón 3D (lobo, dragón, poni) para el juego: una sola malla y un solo material, sin los clips
// que no se usan. Las piezas sin textura (dientes, cuernos, cascos…) pasan a leer el punto más claro de la textura del
// cuerpo, teñido con su color por vértice.
// Uso (con las dependencias de ../comprimir-modelo.mjs): node preparar.mjs entrada.glb salida.glb Clip,Clip… [--poni]
//   --poni: el esqueleto automático del poni no coincidía con su cuerpo (las patas de hueso, medio metro más adelante que
//   las de la malla): recoloca los huesos y rehace los pesos
// Después: node ../comprimir-modelo.mjs salida.glb ../../modelos/<nombre>.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { joinPrimitives, prune, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
const [entrada, salida, clips, op] = process.argv.slice(2), CLIPS = new Set(clips.split(','));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(entrada), raiz = doc.getRoot();
for (const a of raiz.listAnimations()) if (!CLIPS.has(a.getName())) a.dispose();
const buf = raiz.listBuffers()[0];
const nodos = raiz.listNodes().filter(n => n.getMesh() && n.getSkin());
const prims = nodos.flatMap(n => n.getMesh().listPrimitives().map(p => ({ n, p }))).sort((a, b) => b.p.getIndices().getCount() - a.p.getIndices().getCount());
const base = prims.find(x => x.p.getMaterial().getBaseColorTexture()), mat = base.p.getMaterial(), tex = mat.getBaseColorTexture();

// punto más claro de la textura (media de 5×5): blanco sobre el que teñir las piezas de color liso
const { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
let mejor = -1, claro = null;
for (let y = 4; y < info.height - 4; y += 3) for (let x = 4; x < info.width - 4; x += 3) {
  const c = [0, 0, 0];
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (let k = 0; k < 3; k++) c[k] += data[((y + j) * info.width + x + i) * info.channels + k] / 25;
  const v = Math.min(...c); if (v > mejor) { mejor = v; claro = { u: (x + 0.5) / info.width, v: (y + 0.5) / info.height, c: c.map(q => Math.pow(q / 255, 2.2)) }; }
}
const huesos = base.n.getSkin().listJoints(), nombres = huesos.map(j => j.getName());
if (op === '--poni') recolocarPoni();
for (const { p, n } of prims) {
  const N = p.getAttribute('POSITION').getCount(), m = p.getMaterial(), texturada = m.getBaseColorTexture() === tex;
  const col = new Float32Array(N * 3), uv = p.getAttribute('TEXCOORD_0'), f = m.getBaseColorFactor();
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) col[i * 3 + k] = texturada ? 1 : Math.min(1, f[k] / claro.c[k]);
  p.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(col).setBuffer(buf));
  if (!texturada) for (let i = 0; i < N; i++) uv.setElement(i, [claro.u, claro.v]);
  // los índices de hueso se pasan a los de la piel del cuerpo (mismo esqueleto, puede cambiar el orden)
  const mios = n.getSkin().listJoints().map(j => nombres.indexOf(j.getName())), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), P = p.getAttribute('POSITION');
  const j4 = [], w4 = [], v = [];
  for (let i = 0; i < N; i++) {
    J.getElement(i, j4); W.getElement(i, w4); P.getElement(i, v);
    for (let k = 0; k < 4; k++) j4[k] = mios[j4[k]];
    if (op === '--poni') pesosPoni(v, j4, w4);
    J.setElement(i, j4); W.setElement(i, w4);
  }
  p.setMaterial(mat);
}
for (const [k] of mat.listExtensions().map(e => [e.extensionName])) mat.setExtension(k, null);
mat.setBaseColorFactor([1, 1, 1, 1]);
const tipos = new Set(['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0', 'COLOR_0']);
for (const { p } of prims) for (const s of p.listSemantics()) if (!tipos.has(s)) p.setAttribute(s, null);
const union = joinPrimitives(prims.map(x => x.p));
base.n.setMesh(doc.createMesh('Cuerpo').addPrimitive(union));
for (const { n } of prims) if (n !== base.n) n.dispose();
await doc.transform(prune({ keepAttributes: true }), weld());
await io.write(salida, doc);
console.log(salida, union.getIndices().getCount() / 3, 'triángulos; blanco', mejor.toFixed(0));

function recolocarPoni() {
  const Q = { Hips: [0, 0.87, -0.52], Spine1: [0, 0.9, -0.3], Spine2: [0, 0.92, -0.08], Chest: [0, 0.92, 0.1], Neck: [0, 1.0, 0.3], Head: [0, 1.12, 0.58], Tail1: [0, 0.95, -0.72], Tail2: [0, 0.8, -0.77], Tail3: [0, 0.6, -0.77], Tail4: [0, 0.4, -0.76] };
  for (const [l, x] of [['Left', 1], ['Right', -1]]) Object.assign(Q, {
    [l + 'FrontShoulder']: [0.08 * x, 0.85, 0.12], [l + 'FrontUpperLeg']: [0.12 * x, 0.62, 0.12], [l + 'FrontLowerLeg']: [0.12 * x, 0.36, 0.12], [l + 'FrontFoot']: [0.12 * x, 0.1, 0.12], [l + 'FrontToe']: [0.12 * x, 0, 0.15],
    [l + 'HindShoulder']: [0.06 * x, 0.85, -0.55], [l + 'HindUpperLeg']: [0.11 * x, 0.62, -0.55], [l + 'HindLowerLeg']: [0.1 * x, 0.38, -0.62], [l + 'HindFoot']: [0.1 * x, 0.1, -0.6], [l + 'HindToe']: [0.1 * x, 0, -0.57]
  });
  // en reposo ningún hueso está girado: basta con mover su origen
  const antes = huesos[nombres.indexOf('Hips')].getTranslation();
  for (const j of huesos) { const p = Q[j.getParentNode().getName()] || [0, 0, 0]; j.setTranslation(Q[j.getName()].map((v, k) => v - p[k])); }
  for (const a of raiz.listAnimations()) for (const c of a.listChannels()) if (c.getTargetPath() === 'translation') {
    const o = c.getSampler().getOutput(), v = [];
    for (let i = 0; i < o.getCount(); i++) { o.getElement(i, v); o.setElement(i, v.map((x, k) => x + Q.Hips[k] - antes[k])); }
  }
  for (const n of nodos) { const ib = n.getSkin().getInverseBindMatrices(); n.getSkin().listJoints().forEach((j, i) => { const p = Q[j.getName()]; ib.setElement(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1]); }); }
}
function pesosPoni([x, y, z], j4, w4) {
  const L = x > 0 ? 'Left' : 'Right', suave = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); }, w = {};
  const sumar = (k, v) => { if (v > 1e-3) w[k] = (w[k] || 0) + v; };
  if (z < -0.66 && Math.abs(x) < 0.09 && y > 0.12 && (z < -0.7 || y > 0.75)) { // cola
    const a = suave(0.98, 0.84, y), b = suave(0.78, 0.62, y), c = suave(0.55, 0.42, y);
    sumar('Hips', 1 - a); sumar('Tail1', a * (1 - b)); sumar('Tail2', a * b * (1 - c)); sumar('Tail3', a * b * c);
  } else {
    const del = z > -0.22, zp = del ? 0.12 : -0.57, enPata = suave(0.24, 0.15, Math.abs(z - zp)) * suave(0.72, 0.5, y), P = L + (del ? 'Front' : 'Hind'), rod = del ? 0.36 : 0.38;
    const muslo = suave(rod - 0.05, rod + 0.05, y), pie = suave(0.14, 0.08, y);
    sumar(P + 'UpperLeg', enPata * muslo); sumar(P + 'LowerLeg', enPata * (1 - muslo) * (1 - pie)); sumar(P + 'Foot', enPata * (1 - muslo) * pie);
    const t = 1 - enPata, paso = [['Hips', -0.45], ['Spine1', -0.2], ['Spine2', 0.02], ['Chest', 0.27], ['Neck', 0.52], ['Head', 9]];
    let queda = t; // tronco: de la grupa a la cabeza, mezclando 9 cm a cada lado de cada unión
    for (const [k, fin] of paso) { const u = suave(fin - 0.09, fin + 0.09, z - (k === 'Neck' ? (1.1 - y) * 0.15 : 0)); sumar(k, queda * (1 - u)); queda *= u; }
  }
  const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, q) => a + q[1], 0);
  for (let k = 0; k < 4; k++) { j4[k] = e[k] ? nombres.indexOf(e[k][0]) : 0; w4[k] = e[k] ? e[k][1] / s : 0; }
}
