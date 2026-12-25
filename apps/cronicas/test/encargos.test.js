// Encargos de los vecinos (apps/cronicas/js/encargos.js): aceptar, avanzar, cobrar y guardado.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('un encargo solo avanza activo, se cobra una vez y paga sus ecos', async () => {
  const Q = await cargar('encargos.js'), S = await cargar('estado.js'), p = S.crearPartida(); p.sellos.bosque = true;
  assert.strictEqual(Q.avanzarEncargo(p, 'lobo'), null);
  assert.ok(!Q.aceptarEncargo(p, 'rosario'), 'antes, la armadura de un gremio'); p.gremios.ligera.hechos = 1;
  assert.ok(Q.aceptarEncargo(p, 'rosario') && !Q.aceptarEncargo(p, 'rosario'));
  for (let i = 1; i <= 6; i++) { assert.strictEqual(Q.cobrarEncargo(p, 'rosario'), 0); assert.strictEqual(Q.avanzarEncargo(p, 'lobo').listo, i === 6); }
  assert.strictEqual(Q.avanzarEncargo(p, 'lobo'), null);
  assert.strictEqual(Q.cobrarEncargo(p, 'rosario'), Q.VECINOS.rosario.encargo.ecos);
  assert.strictEqual(Q.cobrarEncargo(p, 'rosario'), 0);
});

test('los sacos cuentan una vez cada uno y solo se ven con el encargo en marcha', async () => {
  const Q = await cargar('encargos.js'), S = await cargar('estado.js'), p = S.crearPartida();
  assert.strictEqual(Q.sacosPendientes(p).length, 0);
  Q.aceptarEncargo(p, 'curro'); assert.strictEqual(Q.sacosPendientes(p).length, 4);
  Q.avanzarEncargo(p, 'saco', 2); assert.strictEqual(Q.avanzarEncargo(p, 'saco', 2), null);
  assert.deepStrictEqual(Q.sacosPendientes(p).map(s => s.i), [0, 1, 3]);
  const v = S.deserializarPartida(S.serializarPartida(p));
  assert.deepStrictEqual(v.encargos, p.encargos);
});

test('si la dragona ya cayó, el Ermitaño lo sabe', async () => {
  const Q = await cargar('encargos.js'), S = await cargar('estado.js'), p = S.crearPartida();
  p.sellos.cascada = true; p.campeones.push('brasa'); Q.aceptarEncargo(p, 'ermitano'); assert.ok(Q.encargoListo(p, 'ermitano'));
});

test('partidas antiguas o estropeadas: encargos y hora por defecto', async () => {
  const S = await cargar('estado.js'), o = JSON.parse(S.serializarPartida(S.crearPartida()));
  delete o.encargos; delete o.hora;
  const v = S.deserializarPartida(JSON.stringify(o)); assert.ok(v.encargos.curro.estado === 'disponible' && v.hora === 14);
  o.encargos = { curro: { estado: 'activo', n: 99, hechos: [0, 0, 9, 'x'] }, rosario: { estado: 'raro' }, ermitano: 3 }; o.hora = 'x';
  const w = S.deserializarPartida(JSON.stringify(o)); assert.deepStrictEqual([w.encargos.curro.n, w.encargos.rosario.estado, w.hora], [1, 'disponible', 14]);
});

test('la escama de la dragona reduce el daño', async () => {
  const S = await cargar('estado.js'), p = S.crearPartida(), a = S.crearEstadoJugador(p).armadura;
  p.reliquias.push('escama'); assert.ok(Math.abs(S.crearEstadoJugador(p).armadura - a * 0.9) < 1e-9);
});

test('Rosario pide las ovejas cuando los lobos ya han escarmentado, y Trufa se va contigo', async () => {
  const Q = await cargar('encargos.js'), S = await cargar('estado.js'), p = S.crearPartida(); p.sellos.bosque = true;
  assert.strictEqual(Q.encargoDe(p, 'rosario'), 'rosario'); assert.ok(!Q.aceptarEncargo(p, 'ovejas')); assert.strictEqual(p.perro, null);
  p.encargos.rosario.estado = 'cobrado'; assert.strictEqual(Q.encargoDe(p, 'rosario'), 'ovejas'); assert.strictEqual(Q.encargoDe(p, 'curro'), 'curro');
  assert.ok(Q.aceptarEncargo(p, 'ovejas')); assert.strictEqual(p.perro, 'contigo'); assert.strictEqual(Q.ovejasPendientes(p).length, 3); assert.match(Q.textoEncargos(p), /0\/3/);
  assert.strictEqual(Q.avanzarEncargo(p, 'oveja', 1).n, 1); assert.strictEqual(Q.avanzarEncargo(p, 'oveja', 1), null); assert.deepStrictEqual(Q.ovejasPendientes(p).map(o => o.i), [0, 2]);
  const v = S.deserializarPartida(S.serializarPartida(p)); assert.deepStrictEqual([v.encargos.ovejas, v.perro], [p.encargos.ovejas, 'contigo']);
  Q.avanzarEncargo(p, 'oveja', 0); assert.ok(Q.avanzarEncargo(p, 'oveja', 2).listo); assert.match(Q.textoEncargos(p), /Vuelve con Rosario/);
  assert.strictEqual(Q.cobrarEncargo(p, 'ovejas'), Q.ENCARGOS.ovejas.ecos); assert.strictEqual(Q.encargoDe(p, 'rosario'), 'ovejas');
  // una partida anterior, sin este encargo ni perra, sigue valiendo
  const o = JSON.parse(S.serializarPartida(p)); delete o.encargos.ovejas; delete o.perro; const w = S.deserializarPartida(JSON.stringify(o)); assert.deepStrictEqual([w.encargos.ovejas.estado, w.perro], ['disponible', null]);
});
