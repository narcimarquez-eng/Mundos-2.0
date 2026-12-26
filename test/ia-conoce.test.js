// Lo que se le cuenta a la IA (esquema, prompts y catálogo) incluye la vegetación, los caminos y las uniones del agua
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = f => { global.window = global.window || {}; window.Escenario = E; return import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href); };

test('el esquema y los prompts de la IA hablan de arbustos, plantas, caminos y ríos', async () => {
  const w = await cargar('world-api.js'), m = await cargar('ia-modal.js');
  const esquema = w.getBlueprintSchema(E);
  const p = m.buildBridgePrompt(esquema, 'un valle'), regla = p.slice(p.indexOf('Reglas importantes'));
  for (const c of ['shrubs', 'wildPlants', 'grassHeight', 'grassDensity', 'groundDetail']) { assert.ok(JSON.stringify(esquema).includes(`"${c}"`), c); assert.ok(regla.includes(c), c); assert.ok(m.buildReviewBridgePrompt({}, {}).includes(c), c); }
  for (const c of ['gramíneas', 'rodadas', 'desemboque', 'afluente']) assert.ok(p.includes(c), c);
});
test('MundoAPI.capacidades conoce la vegetación automática', async () => {
  const { obtenerCapacidades } = await cargar('api.js');
  assert.deepStrictEqual(Object.keys(obtenerCapacidades(E).vegetacionAuto), ['hierbaAuto', 'hierbaAlto', 'plantasSilvestres', 'arbustos', 'detalleSuelo']);
});
