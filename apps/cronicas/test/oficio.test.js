// El oficio de forjador y los cotos de caza (apps/cronicas/js/oficio.js y cotos.js): qué se gana, qué cuesta y cómo se guarda
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);
const todo = async () => ({ O: await js('oficio.js'), C: await js('cotos.js'), A: await js('arsenal.js'), S: await js('estado.js'), R: await js('armaduras.js') });
const conGrado = (S, n) => S.deserializarPartida({ ...JSON.parse(S.serializarPartida(S.crearPartida('arquera'))), armaduras: { pesada: n, ligera: n, mago: n } });

test('cada grado tiene su coto, con sitio para todos sus campamentos y un cabecilla', async () => {
  const { C, R, O } = await todo(), { SUELTA } = await js('arsenal.js'), bp = JSON.parse(fs.readFileSync(path.join(__dirname, '../mundo/cronicas-umbral-roto.blueprint.json'), 'utf8'));
  assert.deepStrictEqual(Object.values(C.COTOS).map(c => c.grado), R.GRADOS);
  for (const [id, c] of Object.entries(C.COTOS)) {
    const h = bp.pois.find(p => p.id === c.puesto); assert.ok(h, id); 
    for (const [x, z, l] of c.grupos) { assert.ok(Math.max(Math.abs(x), Math.abs(z)) < bp.size / 2 - 18, id); assert.ok(Math.hypot(x - c.x, z - c.z) < c.r, `${id} ${x},${z}`); assert.ok(Math.hypot(x - h.pos.x, z - h.pos.z) > 19, `${id}: ${x},${z} junto a la hoguera`); for (const s of l) assert.ok(SUELTA[C.partes(s).tipo], s); }
    for (const otro of Object.keys(C.COTOS)) if (otro !== id) assert.ok(Math.hypot(C.COTOS[otro].x - c.x, C.COTOS[otro].z - c.z) > c.r * 2 + 60);
    assert.ok(O.forjablesDe(c.grado).length >= 2);
  }
});

test('racha, piezas, recetas y cabecilla cada doce', async () => {
  const { O, S } = await todo(), p = S.crearPartida('arquera');
  assert.deepStrictEqual([1, 4, 5, 10, 20, 50].map(O.multRacha), [1, 1, 1.25, 1.5, 2, 2]);
  assert.strictEqual(O.ganarMonedas(p, 0), 5); assert.strictEqual(O.ganarMonedas(p, 4, { racha: 20 }), 56); assert.strictEqual(O.ganarMonedas(p, 1, { jefe: true }), 72); assert.strictEqual(p.oficio.monedas, 133);
  let r; for (let i = 0; i < 12; i++) { r = O.botinCoto(p, 'barbechos', 'D', { azar: () => 0.3 }); assert.strictEqual(r.llama, i === 11); } assert.strictEqual(p.oficio.piezas.D, 12); assert.deepStrictEqual(p.oficio.recetas, []);
  const vistas = new Set(); for (let i = 0; i < 3; i++) { r = O.botinCoto(p, 'barbechos', 'D', { cabecilla: true, azar: () => 0.99 }); assert.ok(r.receta && r.piezas === 3); vistas.add(r.receta); }
  assert.strictEqual(vistas.size, 3); r = O.botinCoto(p, 'barbechos', 'D', { cabecilla: true }); assert.deepStrictEqual([r.receta, r.piezas], [null, 6]); assert.strictEqual(p.oficio.caza.barbechos, 0);
});

test('forjar pide grado, receta, piezas y monedas, y las gasta; el temple sube el daño', async () => {
  const { O, S, A } = await todo(), p = conGrado(S, 1), o = p.oficio; assert.match(O.faltaForjar(S.crearPartida('arquera'), 'hueso'), /gremio/);
  o.monedas = 0; o.recetas = []; assert.strictEqual(O.faltaForjar(p, 'hueso'), 'Falta la receta'); assert.match(O.faltaForjar(p, 'leon'), /grado C/); o.recetas.push('hueso', 'lobo');
  assert.match(O.faltaForjar(p, 'hueso'), /piezas toscas/); o.piezas.D = 6; assert.match(O.faltaForjar(p, 'hueso'), /80 monedas/); o.monedas = 100;
  assert.ok(O.forjarAPiezas(p, 'hueso')); assert.deepStrictEqual([o.piezas.D, o.monedas], [0, 20]); assert.ok(A.tieneArma(p, 'hueso')); assert.ok(!O.forjarAPiezas(p, 'hueso'));
  A.empunar(p, 'arquera', 'hueso'); const antes = S.crearEstadoJugador(p, 'arquera').multEspada; o.monedas = 999; o.piezas.D = 99;
  for (let i = 0; i < 3; i++) assert.ok(O.templar(p, 'hueso')); assert.ok(!O.templar(p, 'hueso')); const ya = S.crearEstadoJugador(p, 'arquera').multEspada;
  assert.ok(Math.abs(ya / antes - (1 + A.DANO.D + 0.12) / (1 + A.DANO.D)) < 1e-9); assert.ok(1 + A.DANO.D + 0.12 < 1 + A.DANO.A);
  const c = o.piezas.C; o.piezas.D = 4; assert.ok(O.fundir(p, 'D')); assert.deepStrictEqual([o.piezas.D, o.piezas.C], [0, c + 1]); assert.ok(!O.fundir(p, 'D')); o.piezas.SR = 9; assert.ok(!O.fundir(p, 'SR'));
  assert.ok(O.comprarReceta(p, 'bronce')); assert.ok(!O.comprarReceta(p, 'bronce')); assert.ok(!O.comprarReceta(p, 'dragon'));
});

test('las tareas se aceptan, avanzan solo en su coto y se cobran una vez', async () => {
  const { O, S, C } = await todo(), p = conGrado(S, 2), l = O.ofertas(p, C.COTOS); assert.strictEqual(O.gradoDeTarea(p), 'B'); assert.ok(l.length === 3 && l[0].coto === 'cantera' && l[2].coto === 'encinar');
  assert.ok(O.aceptarTarea(p, l[0])); assert.ok(!O.aceptarTarea(p, l[1])); assert.strictEqual(O.avanzarTarea(p, 'encinar'), null);
  for (let i = 0; i < l[0].pide; i++) { assert.ok(!O.tareaLista(p)); assert.ok(O.avanzarTarea(p, 'cantera')); } assert.ok(O.tareaLista(p)); const m = p.oficio.monedas, r = O.cobrarTarea(p, C.COTOS);
  assert.ok(r.monedas > 0 && p.oficio.monedas === m + r.monedas && p.oficio.hechas === 1); assert.strictEqual(O.cobrarTarea(p, C.COTOS), null);
  O.aceptarTarea(p, O.ofertas(p, C.COTOS)[1]); assert.strictEqual(p.oficio.tarea.tipo, 'racha'); O.avanzarTarea(p, 'cantera', { racha: 5 }); assert.strictEqual(O.avanzarTarea(p, 'cantera', { racha: 1 }), null); O.avanzarTarea(p, 'cantera', { racha: 9 }); assert.ok(O.tareaLista(p));
  for (const n of [0, 1, 5]) for (const h of [0, 1, 2]) { const q = conGrado(S, n); q.oficio.hechas = h; for (const t of O.ofertas(q, C.COTOS)) assert.ok(!/undefined/.test(O.textoTarea(t, C.COTOS)) && O.premioTarea(t, C.COTOS).piezas); }
});

test('se guarda entero, aguanta datos rotos y una partida antigua empieza con lo que le tocaba', async () => {
  const { O, S } = await todo(), p = conGrado(S, 3); p.oficio.monedas = 55; p.oficio.piezas.B = 7; p.oficio.temple = { recluta: 2, dragon: 3 }; O.aceptarTarea(p, { tipo: 'caza', coto: 'tumulos', pide: 10, n: 0 });
  const q = S.deserializarPartida(S.serializarPartida(p)); assert.strictEqual(q.oficio.monedas, 55); assert.strictEqual(q.oficio.piezas.B, 7); assert.deepStrictEqual(q.oficio.temple, { recluta: 2 }); assert.strictEqual(q.oficio.tarea.coto, 'tumulos');
  const v = JSON.parse(S.serializarPartida(p)); delete v.oficio; const w = S.deserializarPartida(v).oficio; assert.ok(w.monedas === 340 && w.recetas.includes('hueso') && w.recetas.includes('leon') && !w.recetas.includes('dragon'));
  v.oficio = { monedas: -4, piezas: 'x', recetas: ['nada', 'cruzado', 'lobo'], temple: { nada: 9 }, tarea: { tipo: 'x' } }; const z = S.deserializarPartida(v).oficio; assert.deepStrictEqual([z.monedas, z.piezas.D, z.recetas, z.temple, z.tarea], [0, 0, ['lobo'], {}, null]);
});
