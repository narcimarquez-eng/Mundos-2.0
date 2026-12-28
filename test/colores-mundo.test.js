import test from 'node:test';
import assert from 'node:assert/strict';
import { ColoresMundo } from '../js/colores-mundo.js';

test('colores del mundo: cada familia de tonos se apaga y vuelve por su lado', () => {
  const c = new ColoresMundo(); assert.ok(c.normal); c.poner({ azul: 0 }, 2); assert.ok(c.normal, 'empieza en el fotograma siguiente'); c.avanzar(1); assert.ok(Math.abs(c.k[0] - 0.5) < 1e-6); assert.equal(c.k[1], 1); c.avanzar(5); assert.equal(c.k[0], 0); assert.ok(!c.normal); assert.equal(c.media, 0.75);
  c.poner({ verde: 0.4 }); assert.deepEqual(c.k, [0, 1, 0.4, 1], 'lo que no se dice se queda como estaba'); c.poner(null); assert.ok(c.normal); c.ponerBase(9); assert.equal(c.base, 1.5); assert.ok(!c.normal);
});
test('sin pasada que los pinte, un filtro en el lienzo; con ella, ninguno', () => {
  const c = new ColoresMundo(), l = { style: { filter: '' } }; c.poner({ azul: 0, ambar: 0, verde: 0, violeta: 0 }); c.lienzo(l, false); assert.equal(l.style.filter, 'saturate(0.00)'); c.lienzo(l, true); assert.equal(l.style.filter, ''); c.poner(null); c.lienzo(l, false); assert.equal(l.style.filter, '');
});
