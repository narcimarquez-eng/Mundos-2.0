import test from 'node:test';
import assert from 'node:assert/strict';
import { crearPartida, crearEstadoJugador, recalcularJugador, danoGolpe, serializarPartida, deserializarPartida } from '../js/estado.js';
import { COMIDAS, DURA_COMIDA, FRASCOS_MAX, RUNAS, NIVEL_RUNA_MAX, costeFrasco, costeRuna, comprarFrasco, comprarComida, digerir, rumorNuevo, comprarRumor, grabarRuna, ponerRuna, runaPuesta } from '../js/comercio.js';
import { CAMPEONES } from '../js/enemigos.js';
import { presentes } from '../js/ciudadanos.js';
import { opcionales } from '../js/historia.js';

const rica = (ecos = 5000) => Object.assign(crearPartida(), { ecos });

test('Samir: los frascos suman viales, cuestan más cada vez y se acaban', () => {
  const p = rica(costeFrasco(0) - 1), base = crearEstadoJugador(p, 'soldado').vialesMax;
  assert.equal(comprarFrasco(p), false); assert.equal(p.ecos, costeFrasco(0) - 1);
  p.ecos = 5000;
  for (let i = 0; i < FRASCOS_MAX; i++) { const antes = p.ecos; assert.ok(comprarFrasco(p)); assert.equal(antes - p.ecos, costeFrasco(i)); }
  assert.equal(comprarFrasco(p), false);
  assert.equal(crearEstadoJugador(p, 'soldado').vialesMax, base + FRASCOS_MAX);
});

test('Samir: la comida sube lo suyo, no se acumula y se pasa', () => {
  const p = rica(), j = crearEstadoJugador(p, 'soldado'), b = { vida: j.vidaMax, al: j.estaminaMax, d: danoGolpe(j, 0) };
  assert.ok(comprarComida(p, 'estofado')); recalcularJugador(j, p, 'soldado');
  assert.equal(j.vidaMax, b.vida + COMIDAS.estofado.vida); assert.equal(j.vida, j.vidaMax);
  assert.ok(comprarComida(p, 'guindillas')); recalcularJugador(j, p, 'soldado');
  assert.equal(j.vidaMax, b.vida); assert.ok(danoGolpe(j, 0) > b.d);
  assert.equal(digerir(p, DURA_COMIDA - 1), false); assert.equal(digerir(p, 2), true); assert.equal(digerir(p, 1), false);
  recalcularJugador(j, p, 'soldado');
  assert.equal(danoGolpe(j, 0), b.d); assert.equal(j.vida, b.vida);
  assert.equal(comprarComida(p, 'nada'), false);
});

test('Samir: un rumor marca lo más cercano que no conoces, una sola vez', () => {
  const p = rica(), sitios = [{ id: 'lejos', tipo: 'cofre', x: 200, z: 0 }, { id: 'cerca', tipo: 'campeon', x: 10, z: 100 }, { id: 'visto', tipo: 'cofre', x: 0, z: 150 }], conoce = s => s.id === 'visto';
  const a = rumorNuevo(p, sitios, conoce); assert.equal(a.id, 'cerca'); assert.ok(comprarRumor(p, a));
  const b = rumorNuevo(p, sitios, conoce); assert.equal(b.id, 'lejos'); assert.ok(comprarRumor(p, b));
  assert.equal(rumorNuevo(p, sitios, conoce), null); assert.equal(comprarRumor(p, null), false);
});

test('Bruno: cada runa pide el trofeo de su campeón y sube tres niveles', () => {
  const p = rica();
  for (const [id, r] of Object.entries(RUNAS)) {
    assert.ok(CAMPEONES[r.campeon], id); assert.equal(r.valores.length, NIVEL_RUNA_MAX);
    assert.equal(grabarRuna(p, id), false, 'sin trofeo'); p.campeones.push(r.campeon);
    p.ecos = 5000;
    for (let n = 0; n < NIVEL_RUNA_MAX; n++) { const antes = p.ecos; assert.ok(grabarRuna(p, id)); assert.equal(antes - p.ecos, costeRuna(n)); assert.equal(runaPuesta(p).valor, r.valores[n]); }
    assert.equal(grabarRuna(p, id), false);
  }
  assert.equal(runaPuesta(p).id, 'trueno'); assert.ok(ponerRuna(p, 'ascua')); assert.equal(runaPuesta(p).id, 'ascua');
  assert.equal(ponerRuna(crearPartida(), 'ascua'), false); assert.equal(runaPuesta(crearPartida()), null);
});

test('el comercio se guarda, y una partida anterior a él sigue valiendo', () => {
  const p = rica(); p.campeones.push('grom'); comprarFrasco(p); comprarComida(p, 'hogaza'); grabarRuna(p, 'escarcha'); p.rumores.push('cofre_bosque');
  const q = deserializarPartida(serializarPartida(p));
  for (const k of ['frascos', 'comida', 'runas', 'runa', 'rumores']) assert.deepEqual(q[k], p[k], k);
  const vieja = JSON.parse(serializarPartida(p)); for (const k of ['frascos', 'comida', 'runas', 'runa', 'rumores']) delete vieja[k];
  const v = deserializarPartida(vieja); assert.equal(v.frascos, 0); assert.deepEqual(v.runas, {}); assert.equal(runaPuesta(v), null); assert.ok(grabarRuna(v, 'escarcha'));
  const mala = deserializarPartida({ ...vieja, frascos: 99, runas: { ascua: 9, x: 1 }, runa: 'x', comida: { id: 'x', t: 5 }, rumores: 4 });
  assert.equal(mala.frascos, FRASCOS_MAX); assert.deepEqual(mala.runas, { ascua: 3 }); assert.equal(mala.runa, null); assert.equal(mala.comida, null); assert.deepEqual(mala.rumores, []);
});

test('quienes comercian están también en calidad baja, y el diario habla de ellos', () => {
  const p = crearPartida(); p.sellos.bosque = p.sellos.cascada = true;
  const l = presentes(p, 5).map(c => c.id); assert.equal(l.length, 5); assert.ok(l.includes('samir') && l.includes('bruno') && l.includes('anselmo'));
  assert.ok(opcionales(p).some(o => /Bruno/.test(o.texto))); assert.ok(!opcionales(crearPartida()).some(o => /Bruno/.test(o.texto)));
});
