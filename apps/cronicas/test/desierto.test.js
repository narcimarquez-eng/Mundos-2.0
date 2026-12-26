// Las Arenas de Nahir (js/desierto.js), lógica pura
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('desierto: la puerta se abre con el segundo contrato, y la lección va por pasos', async () => {
  const D = await js('desierto.js'), S = await js('estado.js'), p = S.crearPartida(), n = p.desierto;
  assert.strictEqual(D.estadoDesierto(p), 'cerrado'); assert.ok(!D.puertaDesierto(p)); p.armaduras.pesada = 1; p.gremios.pesada.hechos = 1; assert.strictEqual(D.estadoDesierto(p), 'cerrado');
  p.gremios.pesada.hechos = 2; assert.strictEqual(D.estadoDesierto(p), 'pedir'); assert.ok(!D.puertaDesierto(p)); n.pedida = true; assert.ok(D.puertaDesierto(p));
  assert.strictEqual(D.pasoDesierto(p).va, 'zulema'); n.hablada = true; assert.strictEqual(D.pasoDesierto(p).va, 'reloj'); assert.strictEqual(D.momento(n), 1);
  assert.strictEqual(D.despertarReloj(n, 'nada'), null); assert.deepStrictEqual(D.RELOJES.map(r => D.despertarReloj(n, r.id).quedan), [2, 1, 0]); assert.strictEqual(D.despertarReloj(n, 'dunas'), null);
  assert.ok(D.tumbaAbierta(n)); assert.strictEqual(D.pasoDesierto(p).va, 'tumba'); assert.strictEqual(D.contarDesierto(p, 'pesada'), null); n.jefe = true; assert.strictEqual(D.pasoDesierto(p).va, 'puerta');
  assert.ok(D.contarDesierto(p, 'pesada')); assert.strictEqual(p.materiales.hierro, D.PAGA_DESIERTO.piezas); assert.strictEqual(D.pasoDesierto(p), null);
  assert.deepStrictEqual(S.deserializarPartida(S.serializarPartida(p)).desierto, n); assert.deepStrictEqual(D.sanearDesierto({ relojes: ['garganta', 'x', 'garganta'] }).relojes, ['garganta']);
  const v = JSON.parse(S.serializarPartida(S.crearPartida())); delete v.desierto; assert.deepStrictEqual(S.deserializarPartida(JSON.stringify(v)).desierto, D.desiertoNuevo());
  for (const t of D.ZULEMA) assert.ok(t.length < 640, String(t.length)); for (const id of Object.keys(D.FRASES)) for (const i of [0, 1, 2, 3]) assert.ok(D.FRASES[id][i].length && D.GENTE_DESIERTO.some(h => h.id === id));
});

test('desierto: aguantar en el círculo gana; salirse hace retroceder el sol', async () => {
  const D = await js('desierto.js'), corre = (dentro, vivos, q = D.pruebaNueva('dunas')) => { const l = []; let s = 0; for (; s < 200; s += 0.05) { const r = D.aguantar(q, 0.05, dentro(s), vivos(s)); if (r) l.push(r); if (r === 'hecho' || r === 'perdida') break; } return { l, s }; };
  const lento = corre(() => true, () => 2), rapido = corre(() => true, s => (s % 14 < 7 ? 2 : 0));
  assert.deepStrictEqual(lento.l, ['oleada', 'oleada', 'oleada', 'hecho']); assert.ok(Math.abs(lento.s - D.RELOJ.dura) < 0.5); assert.ok(rapido.s < lento.s - 8, 'vencerlos acorta la espera');
  assert.strictEqual(corre(s => s < 10, () => 1).l.at(-1), 'perdida'); assert.ok(corre(s => s < 10, () => 1).s > 13, 'da tiempo a volver');
  const s1 = corre(s => s < 1, () => 1).s; assert.ok(s1 > 4.5 && s1 < 6, 'margen aunque se acabe de empezar: ' + s1);
  const vaiven = corre(s => s % 10 < 8, () => 2); assert.strictEqual(vaiven.l.filter(x => x === 'oleada').length, 3, 'cada oleada sale una vez'); assert.strictEqual(vaiven.l.at(-1), 'hecho');
});

test('desierto: relojes, losas y enemigos están donde dicen, y se puede llegar a una losa a tiempo', async () => {
  const D = await js('desierto.js'), { MAPAS } = await js('regiones.js'), { BESTIAS } = await js('bestiario.js'), M = MAPAS.desierto;
  for (const r of D.RELOJES) { assert.strictEqual(r.oleadas.length, D.RELOJ.oleadas.length); for (const t of r.oleadas.flat()) assert.ok(BESTIAS[t], t); assert.ok(M.zonas.some(z => Math.hypot(z.x - r.x, z.z - r.z) < z.r), r.id); for (const [, x, z] of M.bestias) assert.ok(Math.hypot(x - r.x, z - r.z) > 25, r.id); }
  for (const [x, z] of D.LOSAS) assert.ok(Math.hypot(x - D.TUMBA.x, z - D.TUMBA.z) < D.TUMBA.r - 8);
  for (let x = -28; x <= 28; x += 4) for (let z = -28; z <= 28; z += 4) if (Math.hypot(x, z) < 28) assert.ok(Math.min(...D.LOSAS.map(([a, b]) => Math.hypot(a - D.TUMBA.x - x, b - D.TUMBA.z - z))) - D.LOSA.r < 4 * 5, `${x},${z}`);
  assert.strictEqual(BESTIAS.nekhemet.jefe.truco, 'arena'); assert.strictEqual(M.bestias.filter(b => b[0] === 'nekhemet').length, 1);
});
