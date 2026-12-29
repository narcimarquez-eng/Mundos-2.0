// Las doce hogueras (apps/cronicas/js/doce.js): estados, prueba de memoria, objetivo, mapa y guardado.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('de cerrado a hecho, sin saltarse pasos, y se guarda', async () => {
  const D = await js('doce.js'), S = await js('estado.js'), H = await js('historia.js'), { marcadoresMapa } = await js('mapa.js');
  const p = S.crearPartida(), mundo = { altarSellos: { bosque: {}, cascada: {}, bastion: {} }, portal: {}, hogueras: [], cofres: [] }, enMapa = () => marcadoresMapa(p, mundo, [], () => null).filter(m => m.tipo === 'apagada').length;
  assert.strictEqual(D.estadoDoce(p), 'cerrado'); assert.ok(!D.aceptarDoce(p) && !D.encenderApagada(p, 'hoguera_linde')); assert.strictEqual(enMapa(), 0);
  for (const s in p.sellos) p.sellos[s] = true; p.jefeDerrotado = true;
  assert.match(H.objetivo(p).texto, /Ermitaño/); assert.ok(!D.encenderApagada(p, 'hoguera_linde'), 'antes hay que aceptar'); assert.ok(D.aceptarDoce(p));
  assert.strictEqual(enMapa(), 6); assert.ok(!D.acabarDoce(p));
  D.APAGADAS.forEach((h, i) => { assert.ok(D.encenderApagada(p, h.id)); assert.ok(!D.encenderApagada(p, h.id)); assert.strictEqual(enMapa(), 5 - i); assert.strictEqual(p.ultimaHoguera, h.id); });
  assert.strictEqual(D.estadoDoce(p), 'volver'); const q = S.deserializarPartida(S.serializarPartida(p)); assert.strictEqual(D.estadoDoce(q), 'volver');
  const antes = S.crearEstadoJugador(q).danoExtra; assert.ok(D.acabarDoce(q)); assert.ok(S.crearEstadoJugador(q).danoExtra > antes); assert.strictEqual(D.estadoDoce(S.deserializarPartida(S.serializarPartida(q))), 'hecho');
  assert.strictEqual(D.diarioDoce(q).filter(x => x.hecho).length, 6); assert.strictEqual(S.deserializarPartida({ ...JSON.parse(S.serializarPartida(p)), doce: 'x' }).doce, null);
});

test('memoria: tres rondas, un fallo repite la ronda', async () => {
  const D = await js('doce.js');
  for (let v = 0; v < 50; v++) { const m = D.crearMemoria(); m.sec.forEach((n, i) => assert.ok(n >= 0 && n < 4 && n !== m.sec[i - 1])); }
  const m = D.crearMemoria(() => 0.3), toca = () => D.notasRonda(m).slice().map(n => D.tocarPiedra(m, n)).pop();
  assert.strictEqual(D.tocarPiedra(m, m.sec[0]), 'bien'); assert.strictEqual(D.tocarPiedra(m, (m.sec[1] + 1) % 4), 'fallo'); assert.deepStrictEqual([m.ronda, m.k], [0, 0]);
  assert.deepStrictEqual([toca(), toca(), toca()], ['ronda', 'ronda', 'resuelto']);
});

test('doce en total, separadas, dentro del mapa y con su claro en el Blueprint', async () => {
  const D = await js('doce.js'), bp = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'mundo', 'cronicas-umbral-roto.blueprint.json'), 'utf8')), viejas = bp.pois.filter(q => q.type === 'campfire' && !q.id.startsWith('puesto_'));
  assert.strictEqual(viejas.length + D.APAGADAS.length, D.TOTAL_HOGUERAS); assert.ok(viejas.some(h => h.id === D.ORIGEN_RELEVO)); assert.strictEqual(new Set(D.APAGADAS.map(h => h.reto)).size, 6);
  for (const h of D.APAGADAS) {
    assert.ok(Math.hypot(h.x, h.z) < 250 && bp.paint.some(q => q.pos && q.pos.x === h.x && q.pos.z === h.z), h.id);
    for (const v of viejas) assert.ok(Math.hypot(h.x - v.pos.x, h.z - v.pos.z) > 60, h.id + ' está pegada a ' + v.id);
  }
});
