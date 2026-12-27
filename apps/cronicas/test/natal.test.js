// Los pueblos donde nacieron los héroes (apps/cronicas/js/natal.js): su historia, su gente, su mazmorra y las puertas.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href), motor = f => import(pathToFileURL(path.join(__dirname, '..', '..', '..', 'js', f)).href);
const json = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'mundo', f), 'utf8'));

test('la historia de Aelis: del pueblo a la mazmorra, y de allí al reino', async () => {
  const O = await js('origenes.js'), N = await js('natal.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js'), { cambiarMundo, MAPAS } = await js('regiones.js'), pasos = O.ORIGENES.arquera.pasos;
  assert.deepStrictEqual(pasos.map(x => x.tipo), ['habla', 'marcas', 'pelea', 'bajar', 'campanas', 'esquirla', 'pelea', 'jefe', 'rescate', 'habla', 'puerta', 'llegar']);
  let p = crearPartida('arquera'); assert.strictEqual(p.lugar, 'cantalba'); assert.deepStrictEqual(O.inicioPrologo(p), O.ORIGENES.arquera.inicio); assert.strictEqual(crearPartida('sombra').lugar, 'reino'); assert.strictEqual(crearPartida().lugar, 'reino');
  const vuelve = MAPAS.cantalba.puertas[0], i = t => pasos.findIndex(x => x.tipo === t);
  for (let k = 0; k < pasos.length - 1; k++) {
    p = deserializarPartida(serializarPartida(p)); assert.strictEqual(p.prologo.paso, k); assert.strictEqual(p.lugar, 'cantalba');
    assert.strictEqual(vuelve.abierta(p), pasos[k].tipo === 'puerta', 'nadie se va sin Ivo'); assert.strictEqual(N.bocaAbierta(p, 'cantalba'), k >= i('bajar')); assert.strictEqual(N.callado(p, 'cantalba'), k <= i('rescate'));
    if (pasos[k].tipo === 'puerta') break; const n = O.CUANTAS(pasos[k]); if (n) for (let q = 0; q < n; q++) O.tocarMarca(p, q); else O.avanzarPrologo(p);
  }
  assert.ok(O.cruzaPrologo(p, 'reino')); assert.ok(cambiarMundo(p, 'reino', { x: 262, z: 92 })); assert.strictEqual(p.verCap, -1); p = deserializarPartida(serializarPartida(p));
  assert.strictEqual(O.pasoPrologo(p).tipo, 'llegar'); assert.deepStrictEqual(O.inicioPrologo(p), O.ORIGENES.arquera.llega); assert.strictEqual(O.escenaPrologo(p), O.ORIGENES.arquera.llegaEscena);
  assert.ok(O.cruzaPrologo(p, 'cantalba'), 'puede volver a casa sin perder el hilo'); assert.ok(!O.cruzaPrologo(p, 'gremios')); assert.ok(!N.callado(p, 'cantalba'));
});

test('las partidas de Aelis de antes siguen donde estaban', async () => {
  const O = await js('origenes.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js');
  const p = crearPartida('arquera'); p.lugar = 'reino'; p.prologo = { paso: 1, hechas: [0] }; delete p.natal; const q = deserializarPartida(serializarPartida(p));
  assert.strictEqual(O.pasoPrologo(q).tipo, 'llegar'); assert.strictEqual(q.lugar, 'reino'); assert.strictEqual(q.natal.cantalba.visitada, false); assert.strictEqual(O.aprendidas(q), 1);
  const r = crearPartida('vitral'); r.prologo = { paso: 1, hechas: [] }; assert.strictEqual(deserializarPartida(serializarPartida(r)).prologo.paso, 1, 'a los demás no se les toca');
});

test('la puerta del reino: para quien nació en Cantalba, o si ya va con el grupo', async () => {
  const { MAPAS } = await js('regiones.js'), { crearPartida } = await js('estado.js'), q = MAPAS.reino.puertas.find(d => d.a === 'cantalba'), p = crearPartida('sombra'); p.prologo = null;
  assert.ok(!q.abierta(p)); assert.ok(q.dormida); const a = crearPartida('arquera'); a.lugar = 'reino'; assert.ok(q.abierta(a)); const l = crearPartida('sombra'); l.prologo = null; l.libre = true; assert.ok(q.abierta(l));
});

test('Las Raíces Hondas: el plano tiene lo que cuenta la historia y se recorre entero', async () => {
  const N = await js('natal.js'), P = json('raices-hondas.plano.json'), { Rejilla } = await motor('mazmorras/rejilla.js'), { BESTIAS } = await js('bestiario.js'), R = new Rejilla(P);
  const c = N.salasCampana(P), s = N.sima(P), j = N.sala(P); assert.strictEqual(c.length, 3); assert.ok(s && j); for (const e of [...c, j]) assert.ok(e.alto > N.CAMPANA.alto + 1, 'cabe una campana colgada');
  const ini = P.puntos.inicio, en = q => ({ x: q.x, y: 0, z: q.z }), va = q => R.ruta(en(ini), en(q), { abrePuertas: () => true });
  for (const e of [...c, s]) assert.ok(va(N.centroDe(e)), 'se llega a la sala ' + e.id); for (const q of P.puntos.cofres) assert.ok(va(q), 'se llega al cofre ' + q.id);
  const m = N.centroDe(s), u = R.suelo(m.x, 0, m.z); assert.ok(u && Math.abs(u.altura) < 0.05, 'la esquirla está sobre suelo firme'); assert.ok(P.puntos.cofres.every(q => Math.hypot(q.x - m.x, q.z - m.z) > 4));
  assert.strictEqual(P.puntos.cofres.length, 5); assert.strictEqual(P.puntos.cofres.filter(q => q.rico).length, 1); assert.strictEqual(P.puntos.cofres.filter(q => q.llave).length, 1);
  const todos = N.poblacion(P), sin = N.poblacion(P, [0, 1, 2]); assert.ok(todos.length >= 6 && !sin.length); for (const q of todos) { assert.ok(BESTIAS[q.tipo], q.tipo); assert.ok(R.suelo(q.x, 0, q.z), 'pisa suelo'); }
  for (const t of [...N.NATALES.cantalba.tipos, ...N.OLEADA]) assert.ok(BESTIAS[t], t);
  const poi = json('cantalba.blueprint.json').pois.find(q => q.id === N.NATALES.cantalba.mazmorra.id); assert.ok(poi && poi.type === 'dungeon');
});

test('los cofres de la mazmorra: la llave, la despensa y el Reclamo', async () => {
  const N = await js('natal.js'), { crearEstadoJugador } = await js('estado.js'), c = N.natalNuevo().cantalba;
  assert.deepStrictEqual(N.abrirCofreNatal(c, { id: 'c0', llave: 'llave' }), { llave: true, ecos: 10 }); assert.ok(c.llave); assert.strictEqual(N.abrirCofreNatal(c, { id: 'c0', llave: 'llave' }), null); assert.strictEqual(N.abrirCofreNatal(c, { id: 'c3', rico: true }).reliquia, N.ARCA);
  assert.strictEqual(crearEstadoJugador({ reliquias: [N.ARCA] }).estaminaMax, crearEstadoJugador({}).estaminaMax + 15);
  assert.deepStrictEqual(N.sanearNatal({ cantalba: { visitada: 1, vistas: [1, 'x'], cofres: ['c0', 3], llave: true } }).cantalba, { visitada: true, vistas: [1], cofres: ['c0'], llave: true, reja: false, visto: false, llegado: false }); assert.deepStrictEqual(N.sanearNatal(null), N.natalNuevo());
});

test('la gente de Cantalba tiene algo que decir en cada momento', async () => {
  const N = await js('natal.js'), { crearPartida } = await js('estado.js'), p = crearPartida('arquera');
  for (const h of N.GENTE_CANTALBA) { assert.strictEqual(h.frases.length, 3); assert.ok(h.frases[1].length && h.frases[2].length && (h.cuando || h.frases[0].length)); for (const t of h.frases.flat()) assert.ok(t.length <= 90, t); assert.ok(h.voz); }
  assert.strictEqual(N.momentoNatal(p), 0); assert.ok(!N.GENTE_CANTALBA.find(h => h.id === 'ivo').cuando(p)); p.prologo = null; assert.strictEqual(N.momentoNatal(p), 1); assert.ok(N.GENTE_CANTALBA.find(h => h.id === 'ivo').cuando(p)); p.jefeDerrotado = true; assert.strictEqual(N.momentoNatal(p), 2); assert.ok(N.fraseNatal(N.GENTE_CANTALBA[0], p, 5));
});
