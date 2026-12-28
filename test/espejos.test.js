import test from 'node:test';
import assert from 'node:assert/strict';
import { tender, trazar, girar, RUMBOS } from '../js/espejos.js';

test('espejos: cada rompecabezas tiene solución y no nace resuelto', () => {
  for (let semilla = 1; semilla <= 40; semilla++) for (const n of [1, 2, 3]) {
    const j = tender([0, 0, 15, 13], n, { semilla }); assert.ok(j, `${semilla}/${n}`); assert.equal(j.cristales.length, n);
    const a = trazar(j); assert.equal(a.llega, false); assert.equal(a.tocados[0], j.cristales[0], 'el foco da en el primero');
    for (const c of j.cristales) { assert.notEqual(c.rumbo, c.bien); for (let k = 0; k < 8 && c.rumbo !== c.bien; k++) girar(c); }
    const b = trazar(j); assert.equal(b.llega, true); assert.equal(b.tocados.length, n); assert.equal(b.puntos.length, n + 2);
  }
});
test('espejos: la misma semilla coloca lo mismo, y lo ocupado se respeta', () => {
  assert.deepEqual(tender([0, 0, 14, 14], 2, { semilla: 5 }), tender([0, 0, 14, 14], 2, { semilla: 5 }));
  const vale = (x, z) => Math.hypot(x - 7, z - 7) > 3, j = tender([0, 0, 14, 14], 3, { semilla: 9, vale });
  for (const q of [j.foco, ...j.cristales, j.meta]) assert.ok(vale(q.x, q.z));
  assert.equal(tender([0, 0, 4, 4], 3, { semilla: 1 }), null, 'en un cuarto minúsculo no caben');
});
test('espejos: dos cristales que se miran no cuelgan el juego, y un muro corta la luz', () => {
  const j = { foco: { x: 0, z: 0, rumbo: 2 }, cristales: [{ x: 5, z: 0, rumbo: 0 }, { x: 5, z: 5, rumbo: 4 }], meta: { x: 0, z: 5 } };
  assert.equal(trazar(j).llega, false); girar(j.cristales[1], 2); assert.equal(j.cristales[1].rumbo, 6); assert.equal(trazar(j).llega, true);
  const r = trazar(j, { libre: () => false, tope: () => 3 }); assert.deepEqual(r.puntos[1], { x: 3, z: 0 }); assert.equal(RUMBOS.length, 8);
});
