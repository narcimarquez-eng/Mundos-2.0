// El Chamán (js/enemigos.js) con su modelo de verdad: trae sus clips, el orbe nace en el cristal del bastón al acabar el gesto,
// termina de lanzarlo antes de moverse, y anda y corre con su clip.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

let datos = null;
async function modelo() {
  if (datos) return datos;
  const THREE = await import('three'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js'), { MODELOS } = await js('modelos.js');
  globalThis.self = globalThis.self || globalThis; globalThis.ProgressEvent = globalThis.ProgressEvent || class {};
  const b = fs.readFileSync(path.join(__dirname, '..', 'modelos', 'orco_brujo.glb')), l = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  l.register(p => ({ name: 'sin-texturas', loadTexture: () => Promise.resolve(new THREE.Texture()) })); // en Node no hay imágenes
  const g = await l.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''), clips = {}; for (const c of g.animations) clips[c.name] = c;
  g.scene.updateMatrixWorld(true);
  return datos = { scene: g.scene, clips, escala: MODELOS.chaman.altura / MODELOS.chaman.mide, def: MODELOS.chaman, ySuelo: -new THREE.Box3().setFromObject(g.scene).min.y, centro: { x: 0, z: 0 } };
}

async function duelo(dist = 12) {
  const THREE = await import('three'), { GestorEnemigos } = await js('enemigos.js');
  globalThis.document = globalThis.document || { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) };
  const obj = () => ({ obj: { position: new THREE.Vector3(), rotation: {} }, apuntar() {} }), golpes = [];
  const vfx = new Proxy({}, { get: (o, k) => (k === 'telegrafo' || k === 'mira' || k === 'telegrafoRecto' ? obj : () => {}) });
  const g = new GestorEnemigos({ scene: new THREE.Scene(), E: { alturaEn: () => 0, aguaEn: () => -Infinity }, esc: {}, vfx, audio: null, modelos: { chaman: await modelo() }, callbacks: { danarJugador: d => golpes.push(d), esquivado() {} } });
  const e = g.crear('acolito', 0, 0, {}), jugador = { pos: new THREE.Vector3(0, 0, dist), enAire: false, esquiva: null }, cam = { quaternion: new THREE.Quaternion() };
  const pasar = s => { for (let t = 0; t < s; t += 1 / 30) g.actualizar(1 / 30, jugador, cam); };
  const hasta = c => { for (let k = 0; k < 600 && !c(); k++) pasar(1 / 31); assert.ok(c(), 'ocurre en menos de 20 s'); };
  return { THREE, g, e, golpes, pasar, hasta, anim: e.modelo.userData.anim };
}

test('en reposo pisa el suelo y trae sus seis clips', async () => {
  const m = await modelo(); assert.ok(Math.abs(m.ySuelo) < 0.02, 'suelo a ' + m.ySuelo);
  for (const c of ['Idle', 'Walk', 'run', 'ElementalShot', 'Hit', 'Death']) assert.ok(m.clips[c], c);
});
test('el orbe nace en el cristal, por delante, y acierta a quien no se mueve', async () => {
  const d = await duelo(); d.hasta(() => d.g.orbes.length > 0); const o = d.g.orbes[0].m.position, c = d.anim.huesos.Cristal.getWorldPosition(new d.THREE.Vector3());
  assert.ok(o.distanceTo(c) < 1.2, 'a ' + o.distanceTo(c)); assert.ok(Math.hypot(o.x - d.e.pos.x, o.z - d.e.pos.z) > 0.7 && o.y > 1 && o.y < 3, o.toArray().join());
  assert.strictEqual(d.e.estado, 'recupera'); d.pasar(2); assert.strictEqual(d.golpes.length, 1);
});
test('acaba el gesto sin moverse y luego sigue', async () => {
  const d = await duelo(); d.hasta(() => d.e.estado === 'recupera'); const x = d.e.pos.x, z = d.e.pos.z; d.pasar(0.4);
  assert.strictEqual(d.anim.nombre, 'ElementalShot'); assert.ok(Math.hypot(d.e.pos.x - x, d.e.pos.z - z) < 0.05); d.hasta(() => d.e.estado === 'persigue');
});
test('se acerca corriendo con el clip run', async () => {
  const d = await duelo(21); d.pasar(1.2); assert.strictEqual(d.anim.nombre, 'run');
});
