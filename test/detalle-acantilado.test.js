// Detalle de los acantilados (js/detalle-acantilado.js): lienzos en la pared, piedras al pie y nada donde estorbe
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cargar = m => import(pathToFileURL(path.join(__dirname, '..', 'js', m)).href);

// Pared de 20 m que mira a +z: arriba en z < 0, baja entre z = 0 y z = 4, y llano después
const alturaEn = (x, z) => 20 * (1 - Math.min(1, Math.max(0, z / 4)));
const azar = (a, b, c) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
const candidatos = [];
for (let x = -40; x <= 40; x += 2.5) candidatos.push({ x, z: 2, nx: 0, nz: 1, score: 1 });
const base = { alturaEn, azar, bloqueado: () => false, maxLienzos: 60, maxPiedras: 80 };

test('los lienzos cubren la pared entera, pegados a ella e inclinados como ella', async () => {
  const { repartirDetalle, tramoPared } = await cargar('detalle-acantilado.js');
  const t = tramoPared(alturaEn, 0, 2, 0, 1);
  assert.ok(t.alto > 19.5 && Math.abs(t.pie.y) < 0.1);
  const { lienzos } = repartirDetalle(candidatos, base);
  assert.ok(lienzos.length >= 12, 'pocos: ' + lienzos.length);
  for (const p of lienzos) {
    assert.ok(Math.abs(alturaEn(p.x, p.z) - p.y) < 1.5, 'despegado de la pared');
    assert.ok(Math.abs(p.yaw) < 0.05);
    assert.ok(Math.abs(p.caida - Math.atan2(4, 20)) < 0.06, 'caída ' + p.caida);
  }
  assert.ok(Math.max(...lienzos.map(p => p.y)) > 12 && Math.min(...lienzos.map(p => p.y)) < 6);
});

test('las piedras caen al pie, sobre el suelo, y salen siempre igual', async () => {
  const { repartirDetalle } = await cargar('detalle-acantilado.js');
  const a = repartirDetalle(candidatos, base);
  assert.ok(a.piedras.length > 20);
  for (const p of a.piedras) { assert.ok(p.z >= 3.5 && p.z < 13); assert.strictEqual(p.y, alturaEn(p.x, p.z)); }
  assert.deepStrictEqual(repartirDetalle(candidatos, base), a);
});

test('respeta los topes, lo bloqueado y el agua; en un llano no pone nada', async () => {
  const { repartirDetalle } = await cargar('detalle-acantilado.js');
  const pocos = repartirDetalle(candidatos, { ...base, maxLienzos: 5, maxPiedras: 7 });
  assert.ok(pocos.lienzos.length === 5 && pocos.piedras.length === 7);
  const medio = repartirDetalle(candidatos, { ...base, bloqueado: x => x > 0 });
  assert.ok(medio.lienzos.length && [...medio.lienzos, ...medio.piedras].every(p => p.x <= 0));
  assert.strictEqual(repartirDetalle(candidatos, { ...base, nivelAgua: 3 }).piedras.length, 0);
  const llano = repartirDetalle(candidatos, { ...base, alturaEn: () => 0 });
  assert.ok(!llano.lienzos.length && !llano.piedras.length);
});
