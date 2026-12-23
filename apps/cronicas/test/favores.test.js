import test from 'node:test';
import assert from 'node:assert/strict';
import { FAVORES, IDS, TINTES, CERDOS, favoresNuevos, sanearFavores, favorAbierto, favorListo, favorDe, aceptarFavor, avanzarFavor, cobrarFavor, favoresHechos, diarioFavores, ausentes, PAN, PUERTA, CARRETA } from '../js/favores.js';
import { CIUDADANOS, presentes } from '../js/ciudadanos.js';
import { COMIDAS } from '../js/comercio.js';
import { crearPartida, serializarPartida, deserializarPartida } from '../js/estado.js';

const con = n => { const p = crearPartida(); ['bosque', 'cascada', 'bastion'].slice(0, n).forEach(s => { p.sellos[s] = true; }); return p; };

test('cada favor lo pide alguien que ya ha vuelto cuando se abre', () => {
  for (const k of IDS) {
    const d = FAVORES[k], c = CIUDADANOS.find(q => q.id === d.quien);
    assert.ok(c && c.desde <= d.desde, k); assert.ok(d.pedir && d.falta && d.hecho && d.despues && d.gancho && d.boton, k); assert.ok(d.ecos > 0 && (!d.comida || COMIDAS[d.comida]), k);
  }
  assert.equal(new Set(IDS.map(k => FAVORES[k].quien)).size, IDS.length);
  assert.equal(FAVORES.jimena.total, TINTES.length); assert.equal(FAVORES.elvira.total, CERDOS.length);
  assert.ok(PAN.hogueras.length && PUERTA.oleadas.length && CARRETA.asaltos.every(([k], i, l) => k > 0 && k < 1 && (!i || k > l[i - 1][0])));
});
test('disponible → activo → listo → cobrado, una sola vez', () => {
  const p = con(1);
  assert.equal(aceptarFavor(p, 'lope'), false); assert.equal(avanzarFavor(p, 'jimena', 0), null);
  assert.equal(favorDe(p, 'jimena'), 'jimena'); assert.equal(aceptarFavor(p, 'jimena'), true); assert.equal(aceptarFavor(p, 'jimena'), false);
  assert.deepEqual([0, 0, 2].map(i => (avanzarFavor(p, 'jimena', i) || {}).n), [1, undefined, 2]); assert.equal(cobrarFavor(p, 'jimena'), 0);
  assert.equal(avanzarFavor(p, 'jimena', 1).listo, true); assert.equal(avanzarFavor(p, 'jimena', 3), null); assert.equal(favorListo(p, 'jimena'), true);
  assert.equal(cobrarFavor(p, 'jimena'), FAVORES.jimena.ecos); assert.equal(cobrarFavor(p, 'jimena'), 0); assert.equal(favorDe(p, 'jimena'), null); assert.equal(favoresHechos(p), 1);
});
test('se guardan, y una partida antigua o rota no se cae', () => {
  const p = con(2); aceptarFavor(p, 'elvira'); avanzarFavor(p, 'elvira', 3);
  assert.deepEqual(deserializarPartida(serializarPartida(p)).favores, p.favores);
  const v = JSON.parse(serializarPartida(p)); delete v.favores; assert.deepEqual(deserializarPartida(JSON.stringify(v)).favores, favoresNuevos());
  const r = sanearFavores({ elvira: { estado: 'activo', hechos: [1, 1, 9, 'x', -1] }, lope: { estado: 'raro' }, otro: 1 }); assert.deepEqual(r.elvira.hechos, [1]); assert.equal(r.lope.estado, 'disponible'); assert.equal(r.otro, undefined);
});
test('el diario enseña lo que se puede hacer, y las adivinanzas de Jimena', () => {
  assert.equal(diarioFavores(con(0)).length, 0); assert.equal(diarioFavores(con(3)).length, IDS.length);
  const p = con(1); aceptarFavor(p, 'jimena'); avanzarFavor(p, 'jimena', 0); const t = diarioFavores(p).map(q => q.texto).join('\n');
  assert.match(t, /1\/3/); assert.ok(!t.includes(TINTES[0].pista) && t.includes(TINTES[1].pista) && t.includes('habla con Anselmo'));
});
test('quien está en un favor no pasea a la vez por la ciudad, y quien pide algo no falta en calidad baja', () => {
  const p = con(3); assert.deepEqual(ausentes(p), []); aceptarFavor(p, 'benito'); aceptarFavor(p, 'lope'); assert.deepEqual(ausentes(p), ['nico', 'lope']);
  assert.ok(!presentes(p, 99, [], ausentes(p)).some(c => ['nico', 'lope'].includes(c.id)));
  assert.ok(presentes(con(2), 5, ['elvira']).some(c => c.id === 'elvira')); avanzarFavor(p, 'benito', 0); assert.deepEqual(ausentes(p), ['lope']); assert.equal(favorAbierto(p, 'lope'), true);
});
