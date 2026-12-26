// Sierra Callada (js/nieve.js) y la dureza por grado (js/nivel.js), lógica pura
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('nivel: sin la armadura que toca, el doble de duro; con ella, como siempre', async () => {
  const N = await js('nivel.js'), S = await js('estado.js'), M = await js('mundo.js').catch(() => null), { MAPAS } = await js('regiones.js'), p = S.crearPartida();
  assert.deepStrictEqual(N.dureza(p, 0), { dano: 1, vida: 1, falta: 0 }); let antes = 1;
  for (const g of [1, 2, 3, 4]) { const d = N.dureza(p, g); assert.ok(d.dano > antes && d.vida > 1 && d.falta === g || g === 4); antes = d.dano; }
  assert.match(N.avisoGrado(p, 2), /grado C, y vas sin armadura/); p.armaduras.mago = 2; assert.strictEqual(N.nivelHeroe(p), 2); assert.strictEqual(N.avisoGrado(p, 2), ''); assert.strictEqual(N.dureza(p, 3).falta, 1); assert.match(N.consejoCaida(p, 3), /grado B/);
  p.libre = true; assert.strictEqual(N.dureza(p, 5).dano, 1);
  for (const m of ['gremios', 'nieve', 'desierto']) for (const z of Object.keys(N.PIDE[m])) assert.ok(MAPAS[m].zonas.some(q => q.id === z), z);
  if (M) for (const z of Object.keys(N.PIDE.reino)) assert.ok(z === 'cripta' || M.REGIONES.some(q => q.id === z), z);
  assert.deepStrictEqual(N.sanearEntreno({ C: 'va', B: 'x', Z: 'va' }), { C: 'va' });
});

test('nieve: la puerta se abre cuando te envían, y la lección va por pasos', async () => {
  const N = await js('nieve.js'), S = await js('estado.js'), p = S.crearPartida(), n = p.nieve;
  assert.strictEqual(N.estadoNieve(p), 'cerrado'); assert.ok(!N.puertaNieve(p)); p.armaduras.pesada = 1; assert.strictEqual(N.estadoNieve(p), 'cerrado'); p.sellos.cascada = true; assert.strictEqual(N.estadoNieve(p), 'pedir'); assert.ok(!N.puertaNieve(p));
  n.pedida = true; assert.ok(N.puertaNieve(p)); assert.strictEqual(N.pasoNieve(p).va, 'sabina'); n.hablada = true; assert.strictEqual(N.pasoNieve(p).va, 'almenara'); assert.strictEqual(N.momento(n), 1);
  assert.strictEqual(N.encenderAlmenara(n, 'nada'), null); assert.deepStrictEqual(N.ALMENARAS.map(a => N.encenderAlmenara(n, a.id).quedan), [2, 1, 0]); assert.strictEqual(N.encenderAlmenara(n, 'mudo'), null);
  assert.ok(N.glaciarAbierto(n)); assert.strictEqual(N.pasoNieve(p).va, 'glaciar'); assert.strictEqual(N.contarNieve(p, 'pesada'), null); n.jefe = true; assert.strictEqual(N.pasoNieve(p).va, 'puerta');
  assert.ok(N.contarNieve(p, 'pesada')); assert.strictEqual(p.materiales.hierro, N.PAGA_NIEVE.piezas); assert.strictEqual(N.pasoNieve(p), null);
  assert.deepStrictEqual(S.deserializarPartida(S.serializarPartida(p)).nieve, n); assert.deepStrictEqual(N.sanearNieve({ almenaras: ['mudo', 'x', 'mudo'] }).almenaras, ['mudo']);
  const v = JSON.parse(S.serializarPartida(S.crearPartida())); delete v.nieve; delete v.entreno; assert.deepStrictEqual(S.deserializarPartida(JSON.stringify(v)).nieve, N.nieveNueva());
  for (const t of N.SABINA) assert.ok(t.length < 620); for (const id of Object.keys(N.FRASES)) for (const i of [0, 1, 2, 3]) assert.ok(N.FRASES[id][i].length && N.GENTE_NIEVE.some(h => h.id === id));
});

test('nieve: da tiempo a ir de fuego en fuego, pero no a quedarse parado', async () => {
  const N = await js('nieve.js'), t = o => { let v = 0, s = 0; while (v < N.FRIO.tope && s < 999) { v = N.enfriar(v, 0.1, o); s += 0.1; } return s; };
  assert.ok(t({}) > 60 && t({}) < 120, 'parado: ' + t({})); assert.ok(t({ corre: true }) > t({}) + 25); assert.ok(t({ noche: true }) < t({})); assert.ok(t({ ventisca: true }) < 5 && t({ ventisca: true, curtido: true }) < 5); assert.strictEqual(t({ curtido: true }) > 900, true); assert.ok(N.enfriar(100, 3, { fuego: true }) < 25);
  // entre un fuego y el siguiente, corriendo, no se llena la barra
  const { MAPAS } = await js('regiones.js'), bp = require('../mundo/sierra-callada.blueprint.json'), fuegos = MAPAS.nieve.hogueras.map(([id]) => bp.pois.find(q => q.id === id).pos).concat(N.ALMENARAS);
  for (const a of fuegos) { const d = Math.min(...fuegos.filter(b => b !== a).map(b => Math.hypot(a.x - b.x, a.z - b.z))); assert.ok(d / 5.5 < t({ corre: true }), `${a.x},${a.z}: ${d.toFixed(0)} m`); }
  for (const c of MAPAS.nieve.cofres) assert.ok(c.ecos > 0);
});
