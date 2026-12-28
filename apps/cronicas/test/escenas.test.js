// Escenas (apps/cronicas/js/escenas.js): una por capítulo y el final, cortas y con sitios válidos.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);
test('cada capítulo tiene su escena, y el final también', async () => {
  const { ESCENAS, escenaDe, PLAZA, LLEGADAS, escenaLlegada, MAESTROS_FINAL, escenaFinal, escenaCuatro, COMPAS_FINAL, RONDA, duracion } = await js('escenas.js'), { GREMIOS } = await js('gremios.js'), { MAPAS } = await js('regiones.js'), { CAPITULOS } = await js('historia.js'), { VECINOS } = await js('encargos.js');
  assert.deepStrictEqual(Object.keys(ESCENAS).sort(), [...CAPITULOS.keys()].map(String).concat('arco', 'brontes', 'cryon', 'cuatro', 'doce', 'final', 'gromak', 'malrec', 'nekhemet', 'nerthul', 'ondina', 'raigon', 'reflejo', 'silvan', 'varn', 'velador').sort());
  for (const [k, planos] of Object.entries({ ...ESCENAS, ...Object.fromEntries(Object.keys(GREMIOS).map(c => ['llegada-' + c, escenaLlegada('gremios', c)])), maestros: Object.values(MAESTROS_FINAL).map(m => m.plano) })) {
    const total = planos.reduce((s, p) => s + duracion(p.texto), 0);
    assert.ok(total < (k === 'final' ? 36 : 24), `la escena ${k} dura ${total.toFixed(1)} s`);
    for (const p of planos) {
      assert.ok(p.texto.length <= 110, p.texto); assert.ok(!p.quien || VECINOS[p.quien] || k === 'maestros' || p.quien === 'maestro' || p.quien === GREMIOS[k.slice(8)].maestro.id, p.quien); assert.strictEqual(!!p.quien, p.texto.startsWith('«'));
      for (const v of [p.de, p.a, p.mira, p.miraA]) if (v) { assert.strictEqual(v.length, 3); assert.ok(Math.abs(v[0]) < (k.startsWith('llegada') ? 384 : 256) && Math.abs(v[1]) < (k.startsWith('llegada') ? 384 : 256) && v[2] > 0); }
    }
  }
  for (const n of CAPITULOS.keys()) for (const c of Object.keys(GREMIOS)) for (const p of escenaDe(n, c)) assert.ok(!p.quien || VECINOS[p.quien] || p.quien === GREMIOS[c].maestro.id, p.quien);
  for (const m of Object.keys(LLEGADAS)) assert.ok(MAPAS[m].blueprint, m);
  // quien dirige cada gremio habla en el final, antes del último plano, solo si se ha ganado su marca
  for (const [c, m] of Object.entries(MAESTROS_FINAL)) assert.strictEqual(m.plano.quien, GREMIOS[c].maestro.id);
  assert.deepStrictEqual(escenaFinal([]), ESCENAS.final); assert.strictEqual(escenaFinal([], true).at(-2), COMPAS_FINAL.plano);
  const c = escenaCuatro(); assert.strictEqual(c.length, 7); assert.ok(c.reduce((t, p) => t + duracion(p.texto), 0) < 48); assert.deepStrictEqual(c.filter(p => p.en).map(p => p.en), Object.keys(RONDA));
  assert.deepStrictEqual(escenaFinal(['mago']).slice(-2).map(p => p.quien), ['isaura', undefined]);
  for (const v of Object.keys(VECINOS)) assert.ok(PLAZA[v], 'falta en la plaza: ' + v);
});
