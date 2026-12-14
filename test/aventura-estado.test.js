// Pruebas de la lógica pura del Modo Aventura (js/aventura/estado.js): combate, Sobrecarga, viales, puzles y guardado.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'aventura', 'estado.js')).href);

test('aventura: daño, i-frames de la esquiva y muerte', async () => {
  const S = await cargar();
  const j = S.crearEstadoJugador();
  assert.strictEqual(j.vida, 100);
  j.iframes = S.AJUSTES.iframesEsquiva;
  assert.strictEqual(S.recibirDano(j, 40), 0, 'la esquiva anula el daño');
  S.actualizarJugador(j, 1, {});
  assert.strictEqual(S.recibirDano(j, 40), 40);
  assert.strictEqual(S.recibirDano(j, 500), 60);
  assert.ok(j.muerto);
  S.descansar(j);
  assert.ok(!j.muerto && j.vida === j.vidaMax && j.viales === 3);
});

test('aventura: Sobrecarga Rúnica multiplica el daño y consume la esencia', async () => {
  const S = await cargar();
  const j = S.crearEstadoJugador();
  const base = S.danoGolpe(j, 2);
  assert.ok(!S.activarSobrecarga(j), 'sin esencia no se activa');
  S.ganarEsencia(j, 500);
  assert.ok(S.puedeSobrecarga(j));
  assert.ok(S.activarSobrecarga(j));
  assert.strictEqual(j.esencia, 0);
  assert.ok(S.danoGolpe(j, 2) > base * 1.7);
  S.actualizarJugador(j, S.AJUSTES.duracionSobrecarga + 0.1, {});
  assert.strictEqual(S.danoGolpe(j, 2), base);
});

test('aventura: viales de éter (3 cargas) y reliquias', async () => {
  const S = await cargar();
  const j = S.crearEstadoJugador({ reliquias: ['corazon', 'filo'] });
  assert.strictEqual(j.vidaMax, 125);
  assert.ok(S.danoLanza(j) > S.AJUSTES.danoLanza);
  assert.ok(!S.beberVial(j), 'con vida completa no se bebe');
  j.vida = 10;
  for (let k = 0; k < 3; k++) assert.ok(S.beberVial(j));
  assert.ok(!S.beberVial(j));
  assert.strictEqual(j.viales, 0);
});

test('aventura: puzle de tótems resoluble girando y no resuelto al inicio', async () => {
  const S = await cargar();
  const p = S.crearPuzleTotems();
  assert.ok(!S.cadenaTotems(p).resuelto);
  // 0 → 2 → 1 → altar
  while (p.apunta[0] !== 2) S.girarTotem(p, 0);
  while (p.apunta[2] !== 1) S.girarTotem(p, 2);
  while (p.apunta[1] !== 3 && !p.resuelto) S.girarTotem(p, 1);
  assert.ok(p.resuelto);
  assert.deepStrictEqual(S.cadenaTotems(p).recorrido, [0, 2, 1, 3]);
});

test('aventura: resonancia en secuencia, fallo y decaimiento', async () => {
  const S = await cargar();
  const p = S.crearPuzleResonancia(3);
  assert.strictEqual(S.golpearCristal(p, 0), 'inactivo');
  S.iniciarResonancia(p);
  const malo = [0, 1, 2].find(i => i !== p.secuencia[0]);
  assert.strictEqual(S.golpearCristal(p, malo), 'fallo');
  S.iniciarResonancia(p);
  assert.ok(S.actualizarResonancia(p, p.limite + 1), 'decae al agotarse el tiempo');
  S.iniciarResonancia(p);
  assert.strictEqual(S.golpearCristal(p, p.secuencia[0]), 'acierto');
  assert.strictEqual(S.golpearCristal(p, p.secuencia[1]), 'acierto');
  assert.strictEqual(S.golpearCristal(p, p.secuencia[2]), 'resuelto');
  assert.ok(p.resuelto);
});

test('aventura: braseros, objetivos y guardado ida y vuelta', async () => {
  const S = await cargar();
  const partida = S.crearPartida();
  assert.match(S.objetivoActual(partida), /0\/3/);
  for (let i = 0; i < 3; i++) assert.ok(S.encenderBrasero(partida.braseros, i));
  assert.ok(!S.encenderBrasero(partida.braseros, 1));
  assert.ok(partida.braseros.resuelto);
  partida.sellos.bastion = true; partida.sellos.bosque = true; partida.sellos.cascada = true;
  assert.strictEqual(S.sellosActivos(partida), 3);
  assert.match(S.objetivoActual(partida), /Portal/);
  assert.match(S.objetivoActual(partida, 'jefe2'), /Cristales de Enlace/);
  const j = S.crearEstadoJugador(); j.viales = 1; j.esencia = 42.4;
  const txt = S.serializarPartida(partida, j, { x: 12.345, z: -6.78 });
  const back = S.deserializarPartida(txt);
  assert.ok(back.sellos.bastion && back.braseros.resuelto);
  assert.strictEqual(back.viales, 1);
  assert.strictEqual(back.esencia, 42);
  assert.deepStrictEqual(back.pos, { x: 12.3, z: -6.8 });
  assert.strictEqual(S.deserializarPartida('{basura'), null);
  assert.strictEqual(S.deserializarPartida('{"version":9}'), null);
});
