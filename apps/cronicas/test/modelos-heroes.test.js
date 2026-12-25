// Los héroes y sus armaduras se mueven enteros: cada miembro del esqueleto lleva pegada su parte del cuerpo.
// (Una vez, las armaduras de los gremios salieron con todo el cuerpo atado a la cadera: el héroe se deslizaba tieso.)
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const raiz = path.join(__dirname, '..');

// { hueso: suma de pesos } y clips de un .glb comprimido con meshopt
async function pesos(archivo) {
  const { MeshoptDecoder } = await import(pathToFileURL(path.join(raiz, '../../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js')).href); await MeshoptDecoder.ready;
  const b = fs.readFileSync(archivo), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const vista = i => { const x = j.bufferViews[i].extensions.EXT_meshopt_compression, d = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(d, x.count, x.byteStride, bin.subarray(x.byteOffset || 0, (x.byteOffset || 0) + x.byteLength), x.mode, x.filter); return { d, paso: x.byteStride }; };
  const leer = i => { const a = j.accessors[i], { d, paso } = vista(a.bufferView), v = new DataView(d.buffer), t = a.componentType, tam = t === 5121 ? 1 : t === 5123 ? 2 : 4, max = t === 5121 ? 255 : t === 5123 ? 65535 : 1; return (f, k) => { const o = (a.byteOffset || 0) + f * paso + k * tam, q = tam === 1 ? v.getUint8(o) : tam === 2 ? v.getUint16(o, true) : v.getFloat32(o, true); return a.normalized ? q / max : q; }; };
  const o = {}, malla = j.nodes.find(q => q.skin !== undefined), huesos = j.skins[malla.skin].joints.map(q => j.nodes[q].name);
  for (const p of j.meshes[malla.mesh].primitives) { const J = leer(p.attributes.JOINTS_0), W = leer(p.attributes.WEIGHTS_0); for (let f = 0; f < j.accessors[p.attributes.POSITION].count; f++) for (let k = 0; k < 4; k++) { const w = W(f, k); if (w > 0) o[huesos[J(f, k)]] = (o[huesos[J(f, k)]] || 0) + w; } }
  return { o, clips: j.animations.map(a => a.name) };
}

const clipsDe = async f => { const b = fs.readFileSync(path.join(raiz, f)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))).animations.map(a => a.name); };

test('los cuatro héroes y todas sus armaduras mueven brazos y piernas', async () => {
  const { CONJUNTOS, modelosConjuntos } = await import(pathToFileURL(path.join(raiz, 'js/armaduras.js')).href), defs = modelosConjuntos(), MODELOS = Object.keys(CONJUNTOS).filter(k => !CONJUNTOS[k].glb).map(k => `modelos/conjuntos/${k}.glb`);
  assert.ok(MODELOS.length >= 20);
  for (const f of ['darian', 'aelis', 'zuri', 'lyra', 'caballero_dragon', 'arquera_alba', 'sombra_carmesi', 'maga_vitral'].map(k => `modelos/${k}.glb`).concat(MODELOS)) {
    const { o, clips } = await pesos(path.join(raiz, f)), total = Object.values(o).reduce((a, b) => a + b, 0);
    for (const h of [['Head'], ['Chest'], ['LeftForeArm', 'LeftHand'], ['RightForeArm', 'RightHand'], ['LeftUpLeg'], ['RightUpLeg'], ['LeftLeg'], ['RightLeg'], ['LeftFoot'], ['RightFoot']]) assert.ok(h.reduce((t, k) => t + (o[k] || 0), 0) > 40, `${f}: nada se mueve con ${h[0]}`);
    assert.ok(Math.max(...Object.values(o)) < total * 0.65, `${f}: casi todo cuelga de un hueso`);
    const d = defs['conjunto_' + path.basename(f, '.glb')], suyos = d ? (await clipsDe(`modelos/habilidades/${d.arma}.glb`)).concat(clips) : clips; // cada arma, sus golpes
    if (d) for (const c of [...d.animacion.golpes.map(q => q.clip), d.animacion.lanzar.clip, 'h1', 'h2', 'h3']) assert.ok(suyos.includes(c), `${f}: falta ${c} (${d.arma})`);
    if (d && d.arma === 'arco') assert.ok(o.BowLimbUpper > 10, `${f}: sin arco`);
    for (const c of ['Idle', 'Walk', 'run', 'Death']) assert.ok(clips.includes(c), `${f}: falta ${c}`);
  }
});
