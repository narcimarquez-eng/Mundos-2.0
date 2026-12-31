// Lanzamiento de hacha del Saqueador (js/enemigos.js), con su modelo de verdad: sale de la mano, acierta a quien se queda quieto,
// falla si te apartas, se corta con la espada, se interrumpe con un golpe fuerte y no la tiran los demás centinelas.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

let datos = null;
async function modelo() {
  if (datos) return datos;
  const THREE = await import('three'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js'), { MODELOS } = await js('modelos.js');
  globalThis.self = globalThis.self || globalThis; globalThis.ProgressEvent = globalThis.ProgressEvent || class {};
  const b = fs.readFileSync(path.join(__dirname, '..', 'modelos', 'orco_saqueador.glb')), l = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  l.register(p => ({ name: 'sin-texturas', loadTexture: () => Promise.resolve(new THREE.Texture()) })); // en Node no hay imágenes
  const g = await l.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''), clips = {}; for (const c of g.animations) clips[c.name] = c;
  g.scene.updateMatrixWorld(true);
  return datos = { scene: g.scene, clips, escala: MODELOS.orco.altura / MODELOS.orco.mide, def: MODELOS.orco, ySuelo: -new THREE.Box3().setFromObject(g.scene).min.y, centro: { x: 0, z: 0 } };
}

async function duelo(dist = 11, clave = 'orco') {
  const THREE = await import('three'), { GestorEnemigos } = await js('enemigos.js');
  globalThis.document = globalThis.document || { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) };
  const obj = () => ({ obj: { position: new THREE.Vector3(), rotation: {} }, apuntar() {} }), golpes = [];
  const vfx = new Proxy({}, { get: (o, k) => (k === 'telegrafo' || k === 'mira' || k === 'telegrafoRecto' ? obj : () => {}) });
  const g = new GestorEnemigos({ scene: new THREE.Scene(), E: { alturaEn: () => 0, aguaEn: () => -Infinity }, esc: {}, vfx, audio: null, modelos: { orco: await modelo() }, callbacks: { danarJugador: (d, desde, tipo) => golpes.push(tipo + d), esquivado() {} } });
  const e = g.crear('centinela', 0, 0, clave ? { modelo: clave } : {}), jugador = { pos: new THREE.Vector3(0, 0, dist), enAire: false, esquiva: null }, cam = { quaternion: new THREE.Quaternion() };
  const lejos = () => { e.pos.x = 0; e.pos.z = jugador.pos.z - dist; }; // que no llegue a acercarse
  const pasar = (s, fn, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) { if (fn) fn(dt); g.actualizar(dt, jugador, cam); } };
  const hasta = (c, fn) => { for (let k = 0; k < 600 && !c(); k++) pasar(1 / 31, fn); assert.ok(c(), 'ocurre en menos de 20 s'); };
  return { THREE, g, e, jugador, golpes, lejos, pasar, hasta };
}
const carga = d => d.hasta(() => d.e.ataqueActual && d.e.ataqueActual.tipo === 'hacha', d.lejos);

test('en reposo pisa el suelo y trae sus siete clips', async () => {
  const m = await modelo(); assert.ok(Math.abs(m.ySuelo) < 0.02, 'suelo a ' + m.ySuelo);
  for (const c of ['Idle', 'Walk', 'run', 'Attack', 'AxeThrow', 'Hit', 'Death']) assert.ok(m.clips[c], c);
});
test('a media distancia lanza el hacha: sale de la mano y acierta a quien no se mueve', async () => {
  const d = await duelo(); carga(d); d.hasta(() => d.g.flechas.length > 0);
  const f = d.g.flechas[0], mano = d.e.modelo.userData.anim.huesos.RightHand.getWorldPosition(new d.THREE.Vector3());
  assert.ok(mano.y > 1.6 && Math.abs(f.m.position.y - mano.y) < 0.8, `mano ${mano.y}, hacha ${f.m.position.y}`);
  const c = new d.THREE.Box3().setFromObject(f.m, true).getSize(new d.THREE.Vector3()); assert.ok(Math.hypot(c.y, c.z) > 1 && Math.hypot(c.y, c.z) < 2.6, 'tamaño ' + c.toArray());
  d.pasar(1); assert.deepStrictEqual(d.golpes, ['flecha16']);
});
test('apartarse cuando la puntería se fija evita el hacha', async () => {
  const d = await duelo(); carga(d); d.hasta(() => d.e.tEstado > 0.68); d.hasta(() => d.e.estado === 'recupera', dt => { d.jugador.pos.x += 5 * dt; });
  d.pasar(0.9, dt => { d.jugador.pos.x += 5 * dt; }); assert.deepStrictEqual(d.golpes, []);
});
test('un tajo la corta y un golpe fuerte antes de soltarla la interrumpe', async () => {
  const d = await duelo(); carga(d); d.hasta(() => d.g.flechas.some(f => f.m.position.z > 8)); assert.strictEqual(d.g.cortarFlechas(d.jugador.pos, 3.5), 1);
  d.pasar(0.5); assert.strictEqual(d.golpes.length, 0);
  carga(d); d.g.golpear(d.e, 22, 'espada', null); assert.strictEqual(d.e.estado, 'aturdido'); assert.strictEqual(d.e.mira, null); d.pasar(0.3); assert.strictEqual(d.g.flechas.length, 0);
});
test('de cerca pega tajos, y el centinela sin hacha nunca la lanza', async () => {
  const d = await duelo(2.2); d.hasta(() => d.golpes.length > 0); assert.ok(d.golpes[0].startsWith('tajo'));
  const o = await duelo(11, null); o.pasar(9, o.lejos); assert.strictEqual(o.g.flechas.length + o.golpes.length, 0);
});
test('persigue corriendo con el clip run', async () => {
  const d = await duelo(16); d.e.tHacha = Infinity; d.pasar(1.2); assert.strictEqual(d.e.modelo.userData.anim.nombre, 'run');
});
