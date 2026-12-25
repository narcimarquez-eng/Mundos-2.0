// La Cripta de los Doce (apps/cronicas/js/cripta.js): qué va en cada sala del plano, el recorrido y el guardado.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href), motor = f => import(pathToFileURL(path.join(__dirname, '../../../js/mazmorras', f)).href);
const bp = JSON.parse(fs.readFileSync(path.join(__dirname, '../mundo/cronicas-umbral-roto.blueprint.json'), 'utf8')), poi = bp.pois.find(p => p.id === 'cripta_doce');
const plano = async () => JSON.parse(fs.readFileSync(path.join(__dirname, '../mundo/cripta.plano.json'), 'utf8')); // hecho con herramientas/cripta/plano.mjs

test('el plano del mapa trae lo que la aventura necesita', async () => {
  assert.strictEqual(poi.type, 'dungeon');
  const C = await js('cripta.js'), p = await plano(), L = C.salasLampara(p);
  assert.strictEqual(L.length, 3); assert.strictEqual(new Set(L.map(e => e.id)).size, 3); assert.deepStrictEqual(L.map(e => e.piso), [0, 0, 1]);
  assert.ok(p.puntos.llave && p.puntos.tesoro && p.puntos.jefe && p.puntos.mirador); assert.ok(p.espacios[p.puntos.jefe.e].rol === 'catedral');
  const D = C.puertasCatedral(p); assert.ok(D.alta.tribuna); assert.ok(D.bajas.length >= 1);
  const N = C.naveCatedral(p), r = p.espacios[p.puntos.jefe.e].rects[0]; assert.strictEqual(N.pebeteros.length, 4);
  for (const q of [...N.pebeteros, N.centro, N.entrada, N.jefe]) assert.ok(q.x > r[0] + 2 && q.x < r[2] - 2 && q.z > r[1] + 2 && q.z < r[3] - 2);
  for (const q of N.pebeteros) assert.ok(N.pebeteros.every(k => k === q || Math.hypot(k.x - q.x, k.z - q.z) > 9));
});

test('sin pasar por la catedral se llega andando a las lámparas, la llave y el tesoro', async () => {
  const C = await js('cripta.js'), p = await plano(), { Rejilla } = await motor('rejilla.js'), r = new Rejilla(p), D = C.puertasCatedral(p), I = p.puntos.inicio;
  const cat = p.puntos.jefe.e, ini = { x: I.x, y: C.alturaPiso(I), z: I.z }, alto = q => ({ x: q.x, y: C.alturaPiso(q), z: q.z });
  const abre = q => ![D.alta, ...D.bajas].some(k => k.id === q.id), va = b => r.ruta(b, ini, { abrePuertas: abre });
  for (const e of C.salasLampara(p)) { const q = p.puntos.enemigos.find(k => k.e === e.id); assert.ok(va(alto(q)), 'sala ' + e.id); }
  for (const k of ['llave', 'tesoro']) { const c = va(alto(p.puntos[k])); assert.ok(c, k); assert.ok(c.every(q => { const s = r.celda(q.x, q.y + 0.3, q.z); return !s || s.e.id !== cat; }), k + ': pasa por la catedral'); }
  assert.ok(r.ruta(ini, alto(p.puntos.jefe), { abrePuertas: true }));
});

test('la población: ni en la entrada ni en la catedral, sin salas abarrotadas y con Urzog junto a la última lámpara', async () => {
  const C = await js('cripta.js'), p = await plano(), l = C.poblacion(p, C.criptaNueva()), n = {};
  for (const q of l) { n[q.e] = (n[q.e] || 0) + 1; assert.ok(!['inicio', 'tesoro', 'catedral'].includes(p.espacios[q.e].rol)); assert.ok(['centinela', 'arquero', 'acolito'].includes(q.tipo)); }
  assert.ok(Object.values(n).every(k => k <= 4)); assert.ok(l.length >= 18 && l.length <= 34, l.length + ' enemigos');
  for (const e of C.salasLampara(p)) assert.ok(n[e.id] >= 1);
  assert.deepStrictEqual(l.filter(q => q.nombre).map(q => [q.nombre, q.e]), [['urzog', C.salasLampara(p)[2].id]]);
  assert.ok(!C.poblacion(p, { ...C.criptaNueva(), urzog: true }).some(q => q.nombre));
});

test('lámparas, cofres, puerta alta y textos', async () => {
  const C = await js('cripta.js'), S = await js('estado.js'), p = S.crearPartida(), c = p.cripta;
  assert.ok(!C.criptaAbierta(p)); assert.strictEqual(C.diarioCripta(p), null); p.sellos.bastion = true; assert.ok(C.criptaAbierta(p)); assert.ok(!C.diarioCripta(p).hecho);
  assert.deepStrictEqual(C.encenderLampara(c, 1), { quedan: 2 }); assert.strictEqual(C.encenderLampara(c, 1), null); assert.strictEqual(C.encenderLampara(c, 9), null); assert.strictEqual(c.ultima, 1);
  assert.ok(!C.puertaAlta(c)); C.encenderLampara(c, 0); assert.match(C.objetivoCripta(c, true).texto, /2\/3/); C.encenderLampara(c, 2); assert.ok(C.puertaAlta(c)); assert.match(C.objetivoCripta(c, true).texto, /Orvan/);
  assert.ok(C.abrirCofreCripta(c, { id: 'c1', llave: 'llave' }).llave); assert.ok(c.llave); assert.match(C.pistaCripta(c), /llave/); assert.strictEqual(C.abrirCofreCripta(c, { id: 'c1', llave: 'llave' }), null);
  assert.strictEqual(C.abrirCofreCripta(c, { id: 'c2', rico: true }).reliquia, 'caliz');
  c.jefe = true; p.reliquias.push('caliz'); assert.ok(C.diarioCripta(p).hecho); assert.strictEqual(C.pistaCripta(c), '');
});

test('se guarda y se carga; las partidas de antes y los datos rotos empiezan de cero', async () => {
  const C = await js('cripta.js'), S = await js('estado.js'), otra = p => S.deserializarPartida(typeof p === 'string' ? p : S.serializarPartida(p)), p = S.crearPartida();
  Object.assign(p.cripta, { visitada: true, llave: true, lamparas: [2, 0], ultima: 0, cofres: ['c3'], vistas: [1, 4] }); assert.deepStrictEqual(otra(p).cripta, p.cripta);
  const vieja = JSON.parse(S.serializarPartida(p)); delete vieja.cripta; assert.deepStrictEqual(otra(JSON.stringify(vieja)).cripta, C.criptaNueva());
  assert.deepStrictEqual(C.sanearCripta({ lamparas: [0, 0, 7, 'x'], ultima: 2, cofres: [3, 'c1'], jefe: 'si', vistas: null }), { ...C.criptaNueva(), lamparas: [0], cofres: ['c1'] });
});

test('las reliquias de la Cripta: un vial más, y levantarse una vez hasta descansar', async () => {
  const S = await js('estado.js'), a = S.crearEstadoJugador({}, 'soldado'), b = S.crearEstadoJugador({ reliquias: ['caliz', 'vela'] }, 'soldado');
  assert.strictEqual(b.vialesMax, a.vialesMax + 1);
  S.recibirDano(a, 9999); assert.ok(a.muerto);
  S.recibirDano(b, 9999); assert.ok(!b.muerto && b.velaUsada); assert.strictEqual(b.vida, Math.round(b.vidaMax / 2)); assert.ok(b.iframes > 1);
  b.iframes = 0; S.recibirDano(b, 9999); assert.ok(b.muerto); S.descansar(b); assert.ok(!b.velaUsada);
});

test('nadie atraviesa un muro ni cae al piso de abajo desde un pasillo que pasa sobre un foso', async () => {
  const C = await js('cripta.js'), { Rejilla } = await motor('rejilla.js'), p = await plano(), r = new Rejilla(p), malos = [];
  // desde cada celda de pasillo o de sala, empujando un buen rato contra cada lado
  for (const e of p.espacios) for (const [x0, z0, x1, z1] of e.rects) for (let z = z0; z < z1; z += 2) for (let x = x0; x < x1; x += 2) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const y = C.alturaPiso(e), q = { x: x + 0.5, y, z: z + 0.5 }, c = r.celda(q.x, y + 0.2, q.z); if (e.tipo !== 'pasillo' || !c || c.e !== e) continue;
    for (let i = 0; i < 25; i++) { q.x += dx * 0.2; q.z += dz * 0.2; r.resolver(q, null, { radio: 0.45, alto: 1.8, pasoAlto: 0.7 }); const s = r.suelo(q.x, q.y, q.z); if (!s || (s.altura < y - 1 && s.espacio.tipo !== 'escalera' && s.espacio.rol !== 'catedral')) { malos.push([e.id, x, z, dx, dz]); break; } }
  }
  assert.deepStrictEqual(malos, []);
});

test('el enlace directo (?cripta) empieza en la Cripta con una partida válida y guardada aparte', async () => {
  const D = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'directo.js')).href), S = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'estado.js')).href), H = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'historia.js')).href);
  assert.deepStrictEqual(['?cripta', '?cripta=1', '?gremios', '', '?otra=1'].map(D.directoDe), ['cripta', 'cripta', 'gremios', null, null]);
  assert.strictEqual(D.claveGuardado(null), S.CLAVE_GUARDADO); assert.strictEqual(D.claveGuardado('cripta'), S.CLAVE_GUARDADO + '.cripta'); assert.notStrictEqual(D.claveGuardado('gremios'), S.CLAVE_GUARDADO);
  const g = S.deserializarPartida(S.serializarPartida(D.partidaGremios(), null, null)); assert.strictEqual(g.lugar, 'gremios');
  const p = S.deserializarPartida(S.serializarPartida(D.partidaCripta(), null, { x: 1, z: 2 }));
  assert.match(H.objetivo(p).texto, /Baja a la Cripta/); assert.ok(p.reliquias.length === 3 && p.reliquias.every(Boolean));
  Object.assign(p.cripta, { visitada: true, jefe: true }); assert.match(H.objetivo(p).texto, /Cuéntale al Ermitaño/);
});
