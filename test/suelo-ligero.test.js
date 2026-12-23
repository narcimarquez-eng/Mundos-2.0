// Lo que abarata el suelo (js/suelos.js) y la carga de texturas (js/subir-texturas.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
global.window = global.window || global;
global.Escenario = global.Escenario || require('../js/escenario-core.js');

test('la textura de ruido guarda en cada casilla las cuatro esquinas', async () => {
  const { texturaRuido } = await import('../js/suelos.js'), { data, width } = texturaRuido().image, N = 256;
  assert.strictEqual(width, N);
  const v = (x, y, c) => data[((y & 255) * N + (x & 255)) * 4 + c];
  let suma = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    suma += v(x, y, 0);
    if (v(x, y, 1) !== v(x + 1, y, 0) || v(x, y, 2) !== v(x, y + 1, 0) || v(x, y, 3) !== v(x + 1, y + 1, 0)) assert.fail(`casilla ${x},${y}`);
  }
  assert.ok(Math.abs(suma / (N * N) - 127.5) < 3);
});

test('ningún onBeforeCompile modifica las definiciones del propio material (se compilaría dos veces)', () => {
  const dir = path.join(__dirname, '../js');
  for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.js'))) assert.doesNotMatch(fs.readFileSync(path.join(dir, f), 'utf8'), /Object\.assign\((sh|shader)\.defines/, f);
});

test('las fotos se suben descomprimidas y la textura recupera su imagen', async () => {
  const { ColaTexturas, adelantable } = await import('../js/subir-texturas.js');
  global.location = { origin: 'http://x' };
  const img = src => ({ tagName: 'IMG', src, width: 1024, height: 1024 }), cerrados = [], pedidas = [];
  global.createImageBitmap = async (b, o) => ({ mapa: b, o, width: 1024, height: 1024, close() { cerrados.push(b); } });
  const anterior = global.fetch;
  global.fetch = async s => { pedidas.push(s); return { ok: !/rota/.test(s), blob: async () => s }; };
  const tex = (im, m) => ({ version: 1, flipY: true, source: { uuid: im.src, data: im }, get image() { return this.source.data; }, ...m });
  const a = img('http://x/a.jpg'), t = [tex(a), tex(a), tex(img('http://x/rota.jpg')), tex(img('http://otra/b.jpg')), tex({ width: 0 })], subidas = [];
  const imagenes = t.map(q => q.source.data);
  try {
    await new ColaTexturas(t).subir({ initTexture: q => subidas.push(q.source.data) }, async () => {});
  } finally { global.fetch = anterior; delete global.createImageBitmap; delete global.location; }
  assert.deepStrictEqual(pedidas, ['http://x/a.jpg', 'http://x/rota.jpg']);
  assert.strictEqual(subidas.length, 4);
  assert.strictEqual(subidas[0].o.imageOrientation, 'flipY');
  assert.strictEqual(subidas[2], imagenes[2]); assert.strictEqual(subidas[3], imagenes[3]);
  assert.deepStrictEqual(cerrados, ['http://x/a.jpg']);
  t.forEach((q, i) => assert.strictEqual(q.source.data, imagenes[i]));
  assert.strictEqual(adelantable(tex(img('http://x/a.svg')), 'http://x'), null);
});
