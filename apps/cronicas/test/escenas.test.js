// Escenas (apps/cronicas/js/escenas.js): una por capítulo y el final, cortas y con sitios válidos.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);
test('cada capítulo tiene su escena, y el final también', async () => {
  const { ESCENAS, PLAZA, duracion } = await js('escenas.js'), { CAPITULOS } = await js('historia.js'), { VECINOS } = await js('encargos.js');
  assert.deepStrictEqual(Object.keys(ESCENAS).sort(), [...CAPITULOS.keys()].map(String).concat('doce', 'final', 'gromak', 'ondina', 'raigon', 'velador'));
  for (const [k, planos] of Object.entries(ESCENAS)) {
    const total = planos.reduce((s, p) => s + duracion(p.texto), 0);
    assert.ok(total < (k === 'final' ? 36 : 24), `la escena ${k} dura ${total.toFixed(1)} s`);
    for (const p of planos) {
      assert.ok(p.texto.length <= 110, p.texto); assert.ok(!p.quien || VECINOS[p.quien], p.quien); assert.strictEqual(!!p.quien, p.texto.startsWith('«'));
      for (const v of [p.de, p.a, p.mira, p.miraA]) if (v) { assert.strictEqual(v.length, 3); assert.ok(Math.abs(v[0]) < 256 && Math.abs(v[1]) < 256 && v[2] > 0); }
    }
  }
  for (const v of Object.keys(VECINOS)) assert.ok(PLAZA[v], 'falta en la plaza: ' + v);
});
