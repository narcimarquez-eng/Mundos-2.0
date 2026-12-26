// La Fragua Honda (js/volcan.js): la lección del fuego, de la puerta roja al grado A.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('volcán: se abre con el tercer contrato, y al volver paga una vez', async () => {
  const V = await js('volcan.js'), S = await js('estado.js'), G = await js('gremios.js'), A = await js('armaduras.js'), p = S.crearPartida(); p.nieve.contada = p.desierto.contada = p.nieve.jefe = p.desierto.jefe = true;
  assert.strictEqual(V.estadoVolcan(p), 'cerrado'); A.alistar(p, 'mago'); p.gremios.mago.hechos = 3; p.armaduras.mago = 3; assert.strictEqual(V.estadoVolcan(p), 'pedir'); assert.ok(!V.puertaVolcan(p));
  const r = G.hablarMaestro(p, 'mago'); assert.deepStrictEqual([r.que, r.leccion.id], ['leccion', 'volcan']); assert.ok(V.puertaVolcan(p)); assert.match(A.faltaForja(p, 'mago', 3, 1), /Fragua Honda/);
  assert.strictEqual(V.contarVolcan(p, 'mago'), null); for (const f of V.FRAGUAS) { assert.ok(!V.calderaAbierta(p.volcan)); assert.ok(V.calmarFragua(p.volcan, f.id)); assert.strictEqual(V.calmarFragua(p.volcan, f.id), null); } assert.ok(V.calderaAbierta(p.volcan));
  p.volcan.jefe = true; assert.strictEqual(G.hablarMaestro(p, 'mago').que, 'aprendido'); assert.ok(p.volcan.contada); assert.strictEqual(G.hablarMaestro(p, 'mago').que, 'fin');
  assert.deepStrictEqual(S.deserializarPartida(S.serializarPartida(p, null, null)).volcan, p.volcan); assert.deepStrictEqual(V.sanearVolcan({ jefe: 1, fraguas: ['x'] }).fraguas.length, 3);
});

test('volcán: el hierro se golpea en amarillo; ni antes ni después', async () => {
  const V = await js('volcan.js'), q = V.hierroNuevo('fuelle'), hasta = c => { q.calor = 0; while (q.calor < c) assert.strictEqual(V.calentar(q, 0.02), null); };
  hasta(0.3); assert.strictEqual(V.martillar(q), 'frio'); hasta(0.95); assert.strictEqual(V.martillar(q), 'blando'); assert.strictEqual(q.golpes, 0);
  for (const r of ['bien', 'bien', 'hecho']) { hasta(0.75); assert.strictEqual(V.martillar(q), r); }
  const n = V.hierroNuevo('ciega'); let t = 0, pasado = null; while (!pasado && t < 9) { pasado = V.calentar(n, 0.02); t += 0.02; } assert.strictEqual(pasado, 'pasado'); assert.strictEqual(n.calor, 0); // y da tiempo a verlo: medio segundo largo de amarillo
  for (const s of V.HIERRO.tarda) assert.ok((V.HIERRO.bien[1] - V.HIERRO.bien[0]) * s > 0.48);
});

test('volcán: lo que está al rojo quema de cerca; frío, se parte', async () => {
  const R = await js('rojo.js'), sucesos = [], G = { al: { rojo: (e, q) => sucesos.push(q) }, vfx: { emitir() {} } }, e = { tibio: 0, pos: { x: 0, y: 0, z: 0 }, radio: 1, modelo: { userData: { altura: 2 } } };
  assert.ok(R.filtroRojo(G, e, 100, 'espada') < 50); assert.deepStrictEqual(sucesos, ['quema']); assert.ok(R.filtroRojo(G, e, 100, 'espada') < 50); assert.strictEqual(sucesos.length, 1, 'no quema dos veces seguidas'); assert.strictEqual(R.filtroRojo(G, e, 100, 'quema'), 0);
  R.enfriarRojo(G, e, 5); R.enfriarRojo(G, e, 3); assert.strictEqual(e.tibio, 5); assert.strictEqual(sucesos.at(-1), 'frio'); assert.ok(R.filtroRojo(G, e, 100, 'espada') > 150);
});

test('volcán: cada fragua tiene su capataz, sus cubas y sitio alrededor, y la gente dice algo en cada momento', async () => {
  const V = await js('volcan.js'), { MAPAS } = await js('regiones.js'), { BESTIAS } = await js('bestiario.js'), M = MAPAS.volcan;
  for (const f of V.FRAGUAS) { assert.strictEqual(M.bestias.filter(b => b[0] === 'durgrim' && Math.hypot(b[1] - f.x, b[2] - f.z) < 26).length, 1, f.id); assert.ok(V.CUBAS.filter(c => Math.hypot(c[0] - f.x, c[1] - f.z) < 18 && Math.hypot(c[0] - f.x, c[1] - f.z) > 6).length >= 2, f.id); }
  assert.strictEqual(V.CUBAS.filter(c => Math.hypot(c[0] - V.CALDERA.x, c[1] - V.CALDERA.z) < V.CALDERA.r - V.CUBA.radio).length, 4);
  for (const t of ['durgrim', 'brontes', 'demonio_toro']) assert.ok(BESTIAS[t].rojo.frio < V.CUBA.frio);
  assert.strictEqual(V.CANDELA.length, 4); for (const l of Object.values(V.FRASES)) assert.strictEqual(l.length, 4); for (const h of V.GENTE_VOLCAN) if (h.id !== 'candela') assert.ok(V.FRASES[h.id]);
});
