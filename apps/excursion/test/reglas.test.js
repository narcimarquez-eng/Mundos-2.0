import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALBUM, CORRAL, HUESOS, OVEJAS, completa, huellas, leerPartida, olfato, susto } from '../js/reglas.js';

test('la partida guardada se lee aunque esté rota o traiga cosas raras', () => {
  const nueva = { huesos: [], ovejas: [], album: [], fin: false };
  for (const t of [null, '', '{', '3', '[]', '{"huesos":7}']) assert.deepEqual(leerPartida(t), nueva);
  assert.deepEqual(leerPartida('{"huesos":[1,1,99,"a"],"ovejas":[0],"album":["zorro","dragón"]}'), { huesos: [1], ovejas: [0], album: ['zorro'], fin: false });
});

test('el olfato lleva a lo más cercano que falta, y al corral si viene una oveja', () => {
  const p = leerPartida(''), [x, z] = HUESOS[2];
  assert.deepEqual(olfato(p, { x, z }), { tipo: 'hueso', i: 2, x, z });
  p.huesos.push(2);
  assert.notEqual(olfato(p, { x, z }).i === 2 && olfato(p, { x, z }).tipo === 'hueso', true);
  assert.equal(olfato(p, { x: 0, z: 0 }, { sigue: [1] }).tipo, 'corral');
  p.huesos = HUESOS.map((_, i) => i); p.ovejas = OVEJAS.map((_, i) => i);
  assert.equal(olfato(p, { x: 0, z: 0 }), null);
  assert.equal(olfato(p, { x: 0, z: 0 }, { animales: { zorro: { x: 5, z: 5 } } }).especie, 'zorro');
  assert.equal(completa(p), false); p.album = Object.keys(ALBUM); assert.equal(completa(p), true);
});

test('el rastro va hacia la meta y no la pasa', () => {
  const l = huellas({ x: 0, z: 0 }, { x: 0, z: 12 });
  assert.ok(l.length > 5 && l.every((h, i) => h.z <= 12 && (!i || h.z > l[i - 1].z) && Math.abs(h.x) < 1.6));
  assert.equal(huellas({ x: 0, z: 0 }, { x: 0.2, z: 0 }).length, 0);
});

test('correr asusta más que andar, y ladrar más que correr', () => { assert.ok(susto(0) < susto(2) && susto(2) < susto(7) && susto(7) < susto(0, true)); });

test('todo cabe en el mapa y cada animal del álbum vive en él', () => {
  const bp = JSON.parse(fs.readFileSync(new URL('../mundo/valle.blueprint.json', import.meta.url), 'utf8')), m = bp.size / 2 - 12;
  for (const [x, z] of [...HUESOS, ...OVEJAS, [CORRAL.x, CORRAL.z]]) assert.ok(Math.abs(x) < m && Math.abs(z) < m);
  assert.deepEqual(new Set(bp.pois.filter(p => p.type === 'wildlife').map(p => p.species)), new Set(Object.keys(ALBUM)));
});
