// Hierba pisada (js/hierba-pisada.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'hierba-pisada.js')).href);

test('andar deja un rastro continuo que se levanta solo', async () => {
  const { HierbaPisada } = await cargar(), h = new HierbaPisada();
  h.actualizar(0, 0, 0.016);
  h.pisar('a', -4, 0, 0.4, 0); h.pisar('a', 3, 0, 0.4, 0); // 7 m en un fotograma: el rastro no tiene huecos
  for (let x = -3.5; x <= 2.5; x += 0.5) assert.ok(h.en(x, 0.1).tumbada > 0.6, 'hueco en x=' + x);
  assert.ok(h.en(0, 0.2).x > 0.3, 'cae hacia donde se anda');
  assert.ok(h.en(0, 0.6).z > 0 && h.en(0, -0.6).z < 0, 'a los lados se abre');
  assert.strictEqual(h.en(0, 3).tumbada, 0);
  h.actualizar(0, 0, 4); const m = h.en(0, 0.1).tumbada; assert.ok(m > 0.1 && m < 0.7, 'a medio levantar: ' + m);
  h.actualizar(0, 0, 6); assert.strictEqual(h.en(0, 0.1).tumbada, 0); assert.strictEqual(h.vivas, 0);
  assert.ok(h.datos.every((v, k) => k % 4 > 1 || v === 128), 'la textura queda en reposo');
});

test('saltando o al teletransportarse no hay rastro, y las celdas viejas no reaparecen al moverse la cámara', async () => {
  const { HierbaPisada, LADO } = await cargar(), h = new HierbaPisada();
  h.actualizar(0, 0, 0.016);
  h.pisar('a', 0, 0, 0.4, 1.5); assert.strictEqual(h.en(0, 0).tumbada, 0);
  h.pisar('b', -15, 5, 0.4, 0); h.pisar('b', 15, 5, 0.4, 0);
  assert.strictEqual(h.en(0, 5).tumbada, 0); assert.ok(h.en(15, 5).tumbada > 0.5);
  // El hueco de la textura se repite cada LADO metros: a esa distancia la hierba está de pie
  assert.strictEqual(h.en(15 + LADO, 5).tumbada, 0);
  h.actualizar(LADO, 0, 0.016); assert.strictEqual(h.vivas, 0);
  h.pisar('c', 500, 500, 0.4, 0); assert.strictEqual(h.vivas, 0, 'lejos de la cámara no cuesta nada');
});
