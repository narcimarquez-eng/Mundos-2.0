// Límites entre suelos (mezclaBorde en js/suelos.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cargar = async () => { global.window = global.window || {}; window.Escenario = window.Escenario || require('../js/escenario-core.js'); return import(pathToFileURL(path.join(__dirname, '..', 'js', 'suelos.js')).href); };
const HIERBA = 1, ROCA = 14, TIERRA = 3;
const recta = (a, b) => i => (i < 100 ? a : b);
const peso = (r, m) => (r ? (r.find(q => q[0] === m) || [0, 0])[1] : 0);

test('hierba y roca se mezclan a lenguas cerca del límite, y lejos no cambia nada', async () => {
  const { mezclaBorde } = await cargar(), en = recta(HIERBA, ROCA), entradas = new Set();
  for (let j = 0; j < 200; j++) {
    let n = 0;
    for (let i = 80; i < 120; i++) {
      const r = mezclaBorde(en, i, j, 1, i, j, 0);
      if (Math.abs(i - 100) > 5) assert.strictEqual(r, null);
      if (r) assert.ok(r.reduce((s, q) => s + q[1], 0) >= 250, 'pesos incompletos');
      if (i < 100) n += peso(r, ROCA);
    }
    entradas.add(n);
  }
  assert.ok(entradas.size > 6, 'el borde sigue siendo una raya');
});

test('en la pared no crece prado; la tierra y lo pintado a mano conservan su borde', async () => {
  const { mezclaBorde } = await cargar();
  for (let j = 0; j < 100; j++) for (let i = 100; i < 105; i++) assert.strictEqual(peso(mezclaBorde(recta(HIERBA, ROCA), i, j, 1, i, j, 1.4), HIERBA), 0);
  for (const otro of [TIERRA, 0]) for (let j = 0; j < 60; j++) {
    assert.strictEqual(mezclaBorde(recta(HIERBA, otro), 101, j, 1, 101, j, 0), null);
    assert.strictEqual(peso(mezclaBorde(recta(HIERBA, otro), 98, j, 1, 98, j, 0), otro), 0);
  }
});
