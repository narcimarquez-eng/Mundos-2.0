// El Corro de los Doce (corro.js), las ayudas de los compañeros (auxilios.js) y la memoria del reflejo (reflejo.js)
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

// Juega una ronda matando a cada enemigo a los `tarda` segundos. dentro(t): si está en el círculo
const jugar = (C, id, { tarda = 4, dentro = () => true, max = 400 } = {}) => {
  const q = C.rondaNueva(id), R = C.RONDAS.find(r => r.id === id), n = {}; let vivos = [], t = 0;
  for (; t < max; t += 0.05) {
    vivos = vivos.map(v => v - 0.05).filter(v => v > 0);
    for (const s of C.avanzarRonda(q, 0.05, vivos.length, dentro(t))) { n[s] = (n[s] || 0) + 1; if (s === 'oleada') R.oleadas[q.oleada - 1].forEach((_, i) => vivos.push(tarda * (i + 1))); if (s === 'hecho') return { n, t }; }
  }
  return { n, t: null };
};

test('corro: las tres rondas se ganan en orden, dan tres votos cada una y el duelo los tres últimos', async () => {
  const C = await js('corro.js'), n = C.corroNuevo(); assert.strictEqual(C.VOTOS.length, 12); assert.strictEqual(C.VOTOS.at(-1), 'Vharek');
  assert.strictEqual(C.ganarRonda(n, 'fuego'), null, 'no se saltan'); const votan = [];
  for (const [i, r] of C.RONDAS.entries()) { assert.ok(!C.espejoAbierto(n)); assert.strictEqual(C.rondaQueToca(n), r); const s = C.ganarRonda(n, r.id); assert.strictEqual(s.quedan, 2 - i); votan.push(...s.votan); assert.strictEqual(C.votos(n), 3 * (i + 1)); }
  assert.deepStrictEqual(votan, C.VOTOS.slice(0, 9)); assert.ok(C.espejoAbierto(n)); n.jefe = true; assert.strictEqual(C.votos(n), 12); assert.strictEqual(C.momento(n), 3);
  assert.deepStrictEqual(C.sanearCorro(JSON.parse(JSON.stringify(n))), n); assert.deepStrictEqual(C.sanearCorro({ rondas: ['x', 'arena'], jefe: 0 }).rondas, ['arena']); assert.deepStrictEqual(C.sanearCorro(null), C.corroNuevo());
});

test('corro: cada ronda tiene lo suyo y ninguna se atasca', async () => {
  const C = await js('corro.js'), { BESTIAS } = await js('bestiario.js');
  for (const r of C.RONDAS) for (const o of r.oleadas) for (const t of o) { assert.ok(BESTIAS[t] && !BESTIAS[t].jefe && !BESTIAS[t].coloso, t); if (r.id === 'fuego') assert.ok(BESTIAS[t].rojo, t + ' ha de estar al rojo'); }
  const f = jugar(C, 'frio'), a = jugar(C, 'arena'), g = jugar(C, 'fuego');
  for (const [r, s] of [['frio', f], ['arena', a], ['fuego', g]]) { assert.ok(s.t > 20 && s.t < 90, r + ' ' + s.t); assert.strictEqual(s.n.oleada, 3); assert.strictEqual(s.n.hecho, 1); }
  assert.ok(f.n.hielo > 5 && !g.n.hielo); assert.ok(g.n.campana >= 2 && g.n.aviso >= g.n.campana && !a.n.campana);
  // la arena: fuera del círculo no se gana, y saliendo a ratos se tarda más
  assert.strictEqual(jugar(C, 'arena', { dentro: () => false, max: 60 }).t, null); assert.ok(jugar(C, 'arena', { dentro: t => t % 10 < 7 }).t > a.t);
});

test('corro: se abre con el grado A, hay que contarlo para cobrar, y solo entonces suben los demás', async () => {
  const C = await js('corro.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js'), A = await js('armaduras.js'), p = crearPartida(); p.lugar = 'gremios';
  assert.strictEqual(C.estadoCorro(p), 'cerrado'); assert.ok(!C.puertaCorro(p)); p.armaduras.mago = 4; p.gremios.mago.hechos = 3; assert.strictEqual(C.estadoCorro(p), 'pedir'); assert.ok(!C.puertaCorro(p));
  p.corro.pedida = true; assert.ok(C.puertaCorro(p) && !C.acompanan(p)); assert.match(A.faltaForja(p, 'mago', 3, 1), /los Doce/); Object.assign(p.corro, { visitada: true, jefe: true }); const q = deserializarPartida(serializarPartida(p));
  assert.ok(C.acompanan(q)); assert.strictEqual(C.estadoCorro(q), 'volver'); const ecos = q.ecos; assert.ok(C.contarCorro(q, 'mago')); assert.strictEqual(q.ecos - ecos, C.PAGA_CORRO.ecos); assert.strictEqual(C.contarCorro(q, 'mago'), null);
  q.ecos = 5000; q.materiales[A.CLASES.mago.material] = 99; assert.strictEqual(A.forjar(q, 'mago', 3, 1), 'SR');
});

test('corro: quien habla y los textos', async () => {
  const C = await js('corro.js'), { ORIGENES } = await js('origenes.js'); for (const r of C.RONDAS) for (const yo of Object.keys(ORIGENES)) for (let n = 0; n < 3; n++) { const g = C.gritoDe(r.id, Object.keys(ORIGENES).filter(k => k !== yo), n); assert.ok(g && g.quien !== yo && g.texto.length < 60); }
  assert.strictEqual(C.gritoDe('frio', [], 0), null); assert.strictEqual(C.ERMITANO.length, 4);
  const bp = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'mundo', 'el-corro-de-los-doce.blueprint.json'), 'utf8')); // las piedras, donde la escena las espera
  for (let i = 0; i < 12; i++) { const q = bp.pois.find(x => x.id === 'piedra_' + (i + 1)), a = (i + 0.5) / 12 * Math.PI * 2; assert.ok(q && Math.hypot(q.pos.x - C.CORRO.x - Math.sin(a) * C.CORRO.r, q.pos.z - C.CORRO.z - Math.cos(a) * C.CORRO.r) < 0.6, 'piedra ' + (i + 1)); }
});

test('compañeros: cada uno ayuda cuando toca, y primero lo más urgente', async () => {
  const { AUXILIOS, quienAyuda, AMPARO, MARCA } = await js('auxilios.js'), { ORIGENES } = await js('origenes.js'), todos = Object.keys(AUXILIOS); assert.deepStrictEqual(todos.sort(), Object.keys(ORIGENES).sort());
  assert.ok(AMPARO < 1 && MARCA > 1); const s = (vida, cerca, alguien = cerca > 0) => ({ vida, cerca, alguien });
  assert.strictEqual(quienAyuda(todos, s(1, 0)), null); assert.strictEqual(quienAyuda(todos, s(0.3, 2)), 'vitral'); assert.strictEqual(quienAyuda(['draconico', 'arquera', 'sombra'], s(0.6, 2)), 'draconico');
  assert.strictEqual(quienAyuda(todos, s(1, 3)), 'arquera'); assert.strictEqual(quienAyuda(todos, s(1, 1)), 'sombra'); assert.strictEqual(quienAyuda(['vitral'], s(1, 3)), null);
});

test('reflejo: para el golpe que se repite, lo olvida si cambias, y sabe hacer todas las habilidades', async () => {
  const { REFLEJO, memoriaNueva, recordar, golpesDe } = await js('reflejo.js'), { HABILIDADES } = await js('habilidades.js'), m = memoriaNueva(); let t = 0;
  for (let i = 0; i < REFLEJO.aprende; i++) assert.ok(!recordar(m, 'espada', t += 0.5)); assert.ok(recordar(m, 'espada', t += 0.5)); assert.ok(!recordar(m, 'lanza', t += 0.5)); assert.ok(!recordar(m, 'espada', t += 0.5), 'cambiar lo despista');
  for (let i = 0; i < REFLEJO.aprende; i++) recordar(m, 'espada', t += 0.5); assert.ok(!recordar(m, 'espada', t += REFLEJO.olvida + 1), 'con una pausa se le olvida'); for (let i = 0; i < 20; i++) assert.ok(!recordar(m, 'titanico', t += 0.1), 'las habilidades no se aprenden');
  for (const l of Object.values(HABILIDADES)) for (const h of l) { const g = golpesDe(h); assert.ok(g.length, h.id); for (const q of g) { assert.ok(q.avisa >= 0.45 && q.en >= q.avisa - 1e-9, h.id + ': siempre avisa'); assert.ok(q.k <= 1.6); } }
});
