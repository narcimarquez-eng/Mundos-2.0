// Cada tipo de camino se distingue de los demás: su propia foto, y la foto existe (js/suelos.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test('adoquín, losas, grava y tierra usan fotos distintas y que existen', async () => {
  global.window = global.window || {}; window.Escenario = require('../js/escenario-core.js');
  const { CAPAS, capaCamino } = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'suelos.js')).href);
  const fotos = ['adoquin', 'piedra', 'grava', 'tierra'].map(t => CAPAS[capaCamino(t)].hd);
  assert.strictEqual(new Set(fotos).size, 4);
  for (const f of fotos) for (const fin of ['.jpg', '_n.jpg']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets', 'texturas', 'terreno_hd', f + fin)), f + fin);
});
