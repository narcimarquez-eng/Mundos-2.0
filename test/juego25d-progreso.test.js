// Estrellas, récord y rastro del juego 2.5D
const test = require('node:test'), assert = require('node:assert'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const alm = new Map();
global.localStorage = { getItem: k => alm.has(k) ? alm.get(k) : null, setItem: (k, v) => alm.set(k, String(v)), removeItem: k => alm.delete(k) };
const cargar = () => import(pathToFileURL(path.join(__dirname, '../js/juego25d/progreso.mjs')).href);
test('las estrellas se acumulan entre partidas y el récord solo mejora', async () => {
  const P = await cargar();
  const r1 = P.guardarResultado('9', { tiempo: 100, monedas: 10, totalMonedas: 100, gemas: 3, totalGemas: 3 });
  assert.deepStrictEqual([r1.estrellas.meta, r1.estrellas.gemas, r1.estrellas.monedas, r1.record], [true, true, false, true]);
  const r2 = P.guardarResultado('9', { tiempo: 120, monedas: 85, totalMonedas: 100, gemas: 0, totalGemas: 3 });
  assert.ok(r2.estrellas.monedas && !r2.estrellas.gemas && r2.junta.gemas && !r2.record); assert.strictEqual(r2.anterior, 100);
  assert.strictEqual(P.contarEstrellas(P.leerProgreso()['9']), 3); assert.strictEqual(P.contarEstrellas(undefined), 0);
});
test('el rastro se guarda y se lee en su sitio', async () => {
  const P = await cargar(), r = []; for (let k = 0; k < 50; k++) r.push(-280 + k * 1.7, 5 + Math.sin(k) * 3);
  P.guardarRastro('9', r); const q = P.leerRastro('9');
  for (let k = 0; k < 49; k++) { const p = P.puntoRastro(q, k * P.PASO_RASTRO); assert.ok(Math.abs(p.x - r[k * 2]) < 0.2 && Math.abs(p.y - r[k * 2 + 1]) < 0.2, k + ' ' + JSON.stringify(p)); }
  assert.ok(P.puntoRastro(q, 999).fin); assert.strictEqual(P.leerRastro('nada'), null);
});
