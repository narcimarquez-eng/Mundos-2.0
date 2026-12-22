// Arquero (apps/cronicas/js/enemigos.js): dispara, acierta a quien se queda quieto, falla si te apartas, y la flecha se
// corta, cuenta para la esquiva perfecta y no atraviesa lomas. Sin navegador: terreno, efectos y barra de mentira.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// alturaEn: función del terreno. Devuelve { g, jugador, e, golpes, esquivas, pasar(s, cadaFotograma) }
async function duelo(alturaEn = () => 0, dist = 18) {
  const THREE = await import('three');
  const { GestorEnemigos } = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'enemigos.js')).href);
  globalThis.document = globalThis.document || { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) };
  const obj = () => ({ obj: { position: new THREE.Vector3(), rotation: {} }, apuntar() {} });
  const golpes = [], esquivas = [];
  const vfx = new Proxy({}, { get: (o, k) => (k === 'telegrafo' || k === 'mira' ? obj : () => {}) });
  const g = new GestorEnemigos({ scene: new THREE.Scene(), E: { alturaEn: (esc, x, z) => alturaEn(x, z), aguaEn: () => -Infinity }, esc: {}, vfx, audio: null,
    callbacks: { danarJugador: (d, desde, tipo) => golpes.push(tipo + d), esquivado: () => esquivas.push(1) } });
  const e = g.crear('arquero', 0, 0), jugador = { pos: new THREE.Vector3(0, alturaEn(0, dist), dist), enAire: false, esquiva: null }, cam = { quaternion: new THREE.Quaternion() };
  const pasar = (s, fn, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) { if (fn) fn(dt); g.actualizar(dt, jugador, cam); } };
  const hasta = (cond, fn) => { for (let k = 0; k < 600 && !cond(); k++) pasar(1 / 31, fn); assert.ok(cond(), 'ocurre en menos de 20 s'); };
  return { g, e, jugador, golpes, esquivas, pasar, hasta };
}

test('a quien se queda quieto le acierta; también a 15 fotogramas por segundo', async () => {
  for (const dt of [1 / 60, 1 / 15]) {
    const d = await duelo();
    d.pasar(7, null, dt);
    assert.ok(d.golpes.length >= 1 && d.golpes[0] === 'flecha14', JSON.stringify(d.golpes));
  }
});

test('apartarse cuando la puntería se fija evita la flecha', async () => {
  const d = await duelo();
  d.hasta(() => d.e.estado === 'prepara' && d.e.tEstado > 1);
  d.hasta(() => d.e.estado === 'recupera', dt => { d.jugador.pos.x += 5 * dt; });
  d.pasar(1.2);
  assert.deepStrictEqual(d.golpes, []);
});

test('esquiva perfecta: la flecha pasa por donde estabas al empezar a esquivar', async () => {
  const d = await duelo();
  d.hasta(() => d.g.flechas.length > 0);
  d.jugador.esquiva = d.jugador.pos.clone(); d.jugador.pos.x += 3;
  d.pasar(1);
  assert.deepStrictEqual([d.golpes.length, d.esquivas.length], [0, 1]);
});

test('un tajo corta la flecha y un golpe de lanza interrumpe el tiro', async () => {
  const d = await duelo();
  d.hasta(() => d.g.flechas.some(f => f.m.position.z > 15));
  assert.strictEqual(d.g.cortarFlechas(d.jugador.pos, 3), 1);
  d.pasar(0.6);
  assert.strictEqual(d.golpes.length, 0);
  d.hasta(() => d.e.estado === 'prepara');
  d.g.golpear(d.e, 10, 'lanza', null);
  assert.strictEqual(d.e.estado, 'aturdido');
  assert.strictEqual(d.e.telegrafo, null);
});

test('con una loma en medio no dispara', async () => {
  const d = await duelo((x, z) => (z > 8 && z < 11 ? 6 : 0));
  d.pasar(6);
  assert.strictEqual(d.golpes.length + d.g.flechas.length, 0);
});

test('una roca del motor (sdk.raycast) impide el tiro y, si aparece después, para la flecha', async () => {
  const d = await duelo();
  let roca = 9;
  d.g.sdk = { raycast: (o, dir, max) => (dir.z > 0.5 && roca - o.z < max ? { distancia: (roca - o.z) / dir.z } : null) };
  d.pasar(6);
  assert.strictEqual(d.g.flechas.length + d.golpes.length, 0);
  roca = Infinity;
  d.hasta(() => d.e.estado === 'prepara');
  roca = 9;
  d.hasta(() => d.g.flechas.some(f => f.clavada));
  assert.ok(Math.abs(d.g.flechas[0].m.position.z - 9) < 0.5);
  assert.strictEqual(d.golpes.length, 0);
});
