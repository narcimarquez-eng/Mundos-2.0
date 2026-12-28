// Los pueblos donde nacieron los héroes (apps/cronicas/js/natal.js): su historia, su gente, su mazmorra y las puertas.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href), motor = f => import(pathToFileURL(path.join(__dirname, '..', '..', '..', 'js', f)).href);
const json = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'mundo', f), 'utf8'));

test('la historia de Aelis: del pueblo a la mazmorra, y de allí al reino', async () => {
  const O = await js('origenes.js'), N = await js('natal.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js'), { cambiarMundo, MAPAS } = await js('regiones.js'), pasos = O.ORIGENES.arquera.pasos;
  assert.deepStrictEqual(pasos.map(x => x.tipo), ['habla', 'marcas', 'pelea', 'bajar', 'campanas', 'esquirla', 'pelea', 'jefe', 'rescate', 'habla', 'puerta', 'llegar']);
  let p = crearPartida('arquera'); assert.strictEqual(p.lugar, 'cantalba'); assert.deepStrictEqual(O.inicioPrologo(p), O.ORIGENES.arquera.inicio); assert.strictEqual(crearPartida().lugar, 'reino');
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
  const r = crearPartida('vitral'); r.lugar = 'reino'; r.prologo = { paso: 1, hechas: [] }; delete r.natal; const l = deserializarPartida(serializarPartida(r)); assert.strictEqual(O.pasoPrologo(l).tipo, 'llegar', 'y las de Lyra'); assert.strictEqual(l.lugar, 'reino');
});

test('la puerta del reino: para quien nació en Cantalba, o si ya va con el grupo', async () => {
  const { MAPAS } = await js('regiones.js'), { crearPartida } = await js('estado.js'), q = MAPAS.reino.puertas.find(d => d.a === 'cantalba'), p = crearPartida('vitral'); p.lugar = 'reino'; p.prologo = null;
  assert.ok(!q.abierta(p)); assert.ok(q.dormida); const a = crearPartida('arquera'); a.lugar = 'reino'; assert.ok(q.abierta(a)); const l = crearPartida('vitral'); l.prologo = null; l.libre = true; assert.ok(q.abierta(l));
});

test('Las Raíces Hondas: el plano tiene lo que cuenta la historia y se recorre entero', async () => {
  const N = await js('natal.js'), P = json('raices-hondas.plano.json'), { Rejilla } = await motor('mazmorras/rejilla.js'), { BESTIAS } = await js('bestiario.js'), R = new Rejilla(P);
  const c = N.salasToque(P), s = N.sima(P), j = N.sala(P); assert.strictEqual(c.length, 3); assert.ok(s && j); for (const e of [...c, j]) assert.ok(e.alto > N.CAMPANA.alto + 1, 'cabe una campana colgada');
  const ini = P.puntos.inicio, en = q => ({ x: q.x, y: 0, z: q.z }), va = q => R.ruta(en(ini), en(q), { abrePuertas: () => true });
  for (const e of [...c, s]) assert.ok(va(N.centroDe(e)), 'se llega a la sala ' + e.id); for (const q of P.puntos.cofres) assert.ok(va(q), 'se llega al cofre ' + q.id);
  const m = N.centroDe(s), u = R.suelo(m.x, 0, m.z); assert.ok(u && Math.abs(u.altura) < 0.05, 'la esquirla está sobre suelo firme'); assert.ok(P.puntos.cofres.every(q => Math.hypot(q.x - m.x, q.z - m.z) > 4));
  assert.strictEqual(P.puntos.cofres.length, 5); assert.strictEqual(P.puntos.cofres.filter(q => q.rico).length, 1); assert.strictEqual(P.puntos.cofres.filter(q => q.llave).length, 1);
  const todos = N.poblacion(P, 'cantalba'), sin = N.poblacion(P, 'cantalba', [0, 1, 2]); assert.ok(todos.length >= 6 && !sin.length); for (const q of todos) { assert.ok(BESTIAS[q.tipo], q.tipo); assert.ok(R.suelo(q.x, 0, q.z), 'pisa suelo'); }
  for (const t of [...N.NATALES.cantalba.tipos, ...N.oleada('cantalba')]) assert.ok(BESTIAS[t], t);
  const poi = json('cantalba.blueprint.json').pois.find(q => q.id === N.NATALES.cantalba.mazmorra.id); assert.ok(poi && poi.type === 'dungeon');
});

test('los cofres de la mazmorra: la llave, la despensa y el Reclamo', async () => {
  const N = await js('natal.js'), { crearEstadoJugador } = await js('estado.js'), c = N.natalNuevo().cantalba;
  assert.deepStrictEqual(N.abrirCofreNatal(c, { id: 'c0', llave: 'llave' }, 'cantalba'), { llave: true, ecos: 10 }); assert.ok(c.llave); assert.strictEqual(N.abrirCofreNatal(c, { id: 'c0', llave: 'llave' }, 'cantalba'), null); assert.strictEqual(N.abrirCofreNatal(c, { id: 'c3', rico: true }, 'cantalba').reliquia, 'reclamo'); assert.strictEqual(N.abrirCofreNatal(N.natalNuevo().altaguarda, { id: 'c2', rico: true }, 'altaguarda').reliquia, 'cuerno_guardia');
  assert.strictEqual(crearEstadoJugador({ reliquias: ['reclamo'] }).estaminaMax, crearEstadoJugador({}).estaminaMax + 15); assert.strictEqual(crearEstadoJugador({ reliquias: ['cuerno_guardia'] }).vidaMax, crearEstadoJugador({}).vidaMax + 15);
  assert.deepStrictEqual(N.sanearNatal({ cantalba: { visitada: 1, vistas: [1, 'x'], cofres: ['c0', 3], llave: true } }).cantalba, { visitada: true, vistas: [1], cofres: ['c0'], llave: true, reja: false, visto: false, llegado: false }); assert.deepStrictEqual(N.sanearNatal(null), N.natalNuevo());
});

test('la gente de Cantalba tiene algo que decir en cada momento', async () => {
  const N = await js('natal.js'), { crearPartida } = await js('estado.js'), p = crearPartida('arquera');
  for (const h of N.GENTE_CANTALBA) { assert.strictEqual(h.frases.length, 3); assert.ok(h.frases[1].length && h.frases[2].length && (h.cuando || h.frases[0].length)); for (const t of h.frases.flat()) assert.ok(t.length <= 90, t); assert.ok(h.voz); }
  assert.strictEqual(N.momentoNatal(p, 'cantalba'), 0); assert.ok(!N.GENTE_CANTALBA.find(h => h.id === 'ivo').cuando(p)); p.prologo = null; assert.strictEqual(N.momentoNatal(p, 'cantalba'), 1); assert.ok(N.GENTE_CANTALBA.find(h => h.id === 'ivo').cuando(p)); p.jefeDerrotado = true; assert.strictEqual(N.momentoNatal(p, 'cantalba'), 2); assert.ok(N.fraseNatal(N.GENTE_CANTALBA[0], p, 'cantalba', 5));
});

test('la historia de Darian: del pueblo a la guardia, y de allí al reino', async () => {
  const O = await js('origenes.js'), N = await js('natal.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js'), { cambiarMundo, MAPAS } = await js('regiones.js'), pasos = O.ORIGENES.draconico.pasos, i = t => pasos.findIndex(x => x.tipo === t);
  assert.deepStrictEqual(pasos.map(x => x.tipo), ['habla', 'marcas', 'pelea', 'bajar', 'cadenas', 'esquirla', 'pelea', 'jefe', 'relevo', 'habla', 'puerta', 'llegar']);
  let p = crearPartida('draconico'); assert.strictEqual(p.lugar, 'altaguarda'); const vuelve = MAPAS.altaguarda.puertas[0];
  for (let k = 0; k < pasos.length - 1; k++) {
    p = deserializarPartida(serializarPartida(p)); assert.strictEqual(p.prologo.paso, k); assert.strictEqual(vuelve.abierta(p), pasos[k].tipo === 'puerta'); assert.strictEqual(N.bocaAbierta(p, 'altaguarda'), k >= i('bajar')); assert.strictEqual(N.callado(p, 'altaguarda'), k <= i('relevo')); assert.strictEqual(O.aprendidas(p), k > i('esquirla') ? 1 : 0);
    if (pasos[k].tipo === 'puerta') break; const n = O.CUANTAS(pasos[k]); if (n) for (let q = 0; q < n; q++) O.tocarMarca(p, q); else O.avanzarPrologo(p);
  }
  assert.ok(O.cruzaPrologo(p, 'reino')); assert.ok(cambiarMundo(p, 'reino', { x: 258, z: 196 })); assert.strictEqual(O.pasoPrologo(p).tipo, 'llegar'); assert.strictEqual(O.escenaPrologo(p), O.ORIGENES.draconico.llegaEscena); assert.ok(!O.cruzaPrologo(p, 'cantalba'), 'a casa de Aelis, más adelante');
  const v = crearPartida('draconico'); v.lugar = 'reino'; v.prologo = { paso: 1, hechas: [0] }; delete v.natal; const w = deserializarPartida(serializarPartida(v)); assert.strictEqual(O.pasoPrologo(w).tipo, 'llegar', 'las de antes siguen desde la Linde'); assert.strictEqual(w.lugar, 'reino'); assert.ok(w.natal.altaguarda);
  const q = MAPAS.reino.puertas.find(d => d.a === 'altaguarda'), z = crearPartida('vitral'); z.prologo = null; assert.ok(!q.abierta(z)); assert.ok(q.abierta(w)); for (const d of MAPAS.reino.puertas) assert.ok(json('cronicas-umbral-roto.blueprint.json').pois.some(o => o.id === d.poi), d.poi);
});

test('La Guardia Baja: cadenas, formación, lámparas y libro caben, y todo se alcanza', async () => {
  const N = await js('natal.js'), P = json('guardia-baja.plano.json'), { Rejilla } = await motor('mazmorras/rejilla.js'), { BESTIAS, nombreBestia } = await js('bestiario.js'), { SUELTA } = await js('arsenal.js'), R = new Rejilla(P);
  const c = N.salasToque(P), s = N.sima(P), j = N.sala(P), ini = P.puntos.inicio, en = q => ({ x: q.x, y: q.y || 0, z: q.z }), va = q => R.ruta(en(ini), en(q), { abrePuertas: () => true }); assert.strictEqual(c.length, 3);
  for (const e of [...c, s, j]) assert.ok(va(N.centroDe(e)), 'se llega a la sala ' + e.id); for (const q of P.puntos.cofres) assert.ok(va(q), 'se llega al cofre ' + q.id);
  assert.strictEqual(P.puntos.cofres.length, 5); assert.strictEqual(P.puntos.cofres.filter(q => q.rico).length, 1); assert.strictEqual(P.puntos.cofres.filter(q => q.llave).length, 1);
  const m = N.centroDe(s), u = R.suelo(m.x, 0, m.z); assert.ok(u && Math.abs(u.altura) < 0.05, 'la jaula está sobre suelo firme'); assert.ok(P.puntos.cofres.every(q => Math.hypot(q.x - m.x, q.z - m.z) > 4));
  for (const e of c) for (const g of N.formacion(e, P.puertas.filter(q => q.sala === e.id), 3)) { assert.ok(R.suelo(g.x, 0, g.z), 'pisa suelo'); assert.ok(Math.hypot(g.x - N.centroDe(e).x, g.z - N.centroDe(e).z) > 1.7, 'no pisa la cadena'); }
  assert.ok(j.alto > N.LAMPARA.alto + 1, 'cuelgan las lámparas'); const todos = N.poblacion(P, 'altaguarda'), luego = N.poblacion(P, 'altaguarda', [], true); assert.ok(todos.length >= 7 && !N.poblacion(P, 'altaguarda', [0, 1, 2]).length); assert.ok(luego.every(q => q.tipo === 'mordek'), 'con el relevo hecho, la guardia no vuelve');
  for (const t of [...N.NATALES.altaguarda.tipos, ...N.oleada('altaguarda'), ...todos.map(q => q.tipo)]) { assert.ok(BESTIAS[t], t); assert.ok(SUELTA[t], t); } assert.strictEqual(nombreBestia('leonid'), 'Guardia firme'); assert.ok(BESTIAS.sir_malrec.coraza < 1);
  const poi = json('altaguarda.blueprint.json').pois.find(q => q.id === N.NATALES.altaguarda.mazmorra.id); assert.ok(poi && poi.type === 'dungeon');
});

test('la gente de Altaguarda tiene algo que decir en cada momento, y nadie se llama como otro', async () => {
  const N = await js('natal.js'), { crearPartida } = await js('estado.js'), p = crearPartida('draconico'), otros = [...N.GENTE_CANTALBA, ...(await js('valle.js')).GENTE_VALLE, ...(await js('nieve.js')).GENTE_NIEVE, ...(await js('desierto.js')).GENTE_DESIERTO, ...(await js('volcan.js')).GENTE_VOLCAN, ...(await js('ciudadanos.js')).CIUDADANOS].map(h => h.id);
  for (const h of N.GENTE_ALTAGUARDA) { assert.ok(!otros.includes(h.id), h.id); assert.strictEqual(h.frases.length, 3); for (const t of h.frases.flat()) assert.ok(t.length <= 90, t); assert.ok(h.frases.every(l => l.length)); assert.ok(h.voz); }
  assert.strictEqual(N.momentoNatal(p, 'altaguarda'), 0); assert.strictEqual(N.momentoNatal(p, 'cantalba'), 1, 'en Cantalba, para Darian, ya cantan'); p.prologo = null; assert.strictEqual(N.momentoNatal(p, 'altaguarda'), 1);
});

test('la historia de Zuri: del embarcadero a la caja fuerte, y de allí al reino', async () => {
  const O = await js('origenes.js'), N = await js('natal.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js'), { cambiarMundo, MAPAS } = await js('regiones.js'), pasos = O.ORIGENES.sombra.pasos, i = t => pasos.findIndex(x => x.tipo === t);
  assert.deepStrictEqual(pasos.map(x => x.tipo), ['habla', 'marcas', 'pelea', 'bajar', 'cerrojos', 'esquirla', 'pelea', 'jefe', 'prendas', 'habla', 'puerta', 'llegar']);
  let p = crearPartida('sombra'); assert.strictEqual(p.lugar, 'calallave'); const vuelve = MAPAS.calallave.puertas[0], marina = N.GENTE_CALALLAVE[0];
  for (let k = 0; k < pasos.length - 1; k++) {
    p = deserializarPartida(serializarPartida(p)); assert.strictEqual(p.prologo.paso, k); assert.strictEqual(vuelve.abierta(p), pasos[k].tipo === 'puerta'); assert.strictEqual(N.bocaAbierta(p, 'calallave'), k >= i('bajar')); assert.strictEqual(N.callado(p, 'calallave'), k <= i('prendas')); assert.strictEqual(marina.muda(p), k <= i('prendas'), 'Marina recupera la voz'); assert.strictEqual(O.aprendidas(p), k > i('esquirla') ? 1 : 0);
    if (pasos[k].tipo === 'puerta') break; const n = O.CUANTAS(pasos[k]); if (n) { assert.strictEqual(pasos[k].dichos ? pasos[k].dichos.length : n, n); for (let q = 0; q < n; q++) O.tocarMarca(p, q); } else O.avanzarPrologo(p);
  }
  assert.ok(O.cruzaPrologo(p, 'reino')); assert.ok(cambiarMundo(p, 'reino', { x: -111, z: -49.5 })); assert.strictEqual(O.pasoPrologo(p).tipo, 'llegar'); assert.strictEqual(O.escenaPrologo(p), O.ORIGENES.sombra.llegaEscena); assert.ok(!O.cruzaPrologo(p, 'altaguarda'));
  const v = crearPartida('sombra'); v.lugar = 'reino'; v.prologo = { paso: 1, hechas: [0] }; delete v.natal; const w = deserializarPartida(serializarPartida(v)); assert.strictEqual(O.pasoPrologo(w).tipo, 'llegar', 'las de antes siguen desde el reino'); assert.strictEqual(w.lugar, 'reino'); assert.ok(w.natal.calallave);
  const q = MAPAS.reino.puertas.find(d => d.a === 'calallave'), z = crearPartida('vitral'); z.prologo = null; assert.ok(!q.abierta(z)); assert.ok(q.abierta(w));
});

test('la cerradura: se abre a la tercera, cada vez más deprisa, y a la segunda se oye', async () => {
  const C = await js('cerradura.js'), hasta = c => { for (let k = 0; k < 2000 && C.desvio(c.a, c.hueco) > 0.1; k++) C.girar(c, 1 / 60); assert.ok(C.desvio(c.a, c.hueco) <= 0.1, 'la aguja pasa por el hueco'); }; assert.ok(Math.abs(C.desvio(6.2, 0.1) - 0.1832) < 0.01);
  for (const r of [0, 0.5, 0.999]) {
    const c = C.cerraduraNueva(() => r); assert.strictEqual(C.empujar(c), 'falla'); assert.ok(!C.despierta(c)); hasta(c); assert.strictEqual(C.empujar(c, () => r), 'bien'); const d = c.dir;
    assert.strictEqual(C.empujar(c), 'falla', 'el hueco se ha movido'); assert.ok(C.despierta(c)); assert.strictEqual(c.k, 1, 'lo ganado no se pierde'); hasta(c); assert.strictEqual(C.empujar(c, () => r), 'bien'); assert.strictEqual(c.dir, -d); hasta(c); assert.strictEqual(C.empujar(c), 'abierta');
  }
  for (let k = 0; k < 3; k++) assert.ok(C.GANZUA.ancho[k] / C.GANZUA.vel[k] > 0.24, 'da tiempo a pulsar'); assert.ok(C.GANZUA.vel[2] > C.GANZUA.vel[0]);
});

test('La Caja Honda: cerraduras, huchas y arca caben, y todo se alcanza', async () => {
  const N = await js('natal.js'), P = json('caja-honda.plano.json'), { Rejilla } = await motor('mazmorras/rejilla.js'), { BESTIAS } = await js('bestiario.js'), { SUELTA } = await js('arsenal.js'), R = new Rejilla(P);
  const c = N.salasToque(P), s = N.sima(P), j = N.sala(P), en = q => ({ x: q.x, y: q.y || 0, z: q.z }), va = q => R.ruta(en(P.puntos.inicio), en(q), { abrePuertas: () => true }); assert.strictEqual(c.length, 3); assert.strictEqual(N.CERROJOS.length, 3);
  for (const e of [...c, s, j]) assert.ok(va(N.centroDe(e)), 'se llega a la sala ' + e.id); for (const q of P.puntos.cofres) assert.ok(va(q), 'se llega al cofre ' + q.id);
  assert.strictEqual(P.puntos.cofres.length, 5); assert.strictEqual(P.puntos.cofres.filter(q => q.rico).length, 1); assert.strictEqual(P.puntos.cofres.filter(q => q.llave).length, 1);
  const m = N.centroDe(s), u = R.suelo(m.x, 0, m.z); assert.ok(u && Math.abs(u.altura) < 0.05, 'la caja está sobre suelo firme'); assert.ok(P.puntos.cofres.every(q => Math.hypot(q.x - m.x, q.z - m.z) > 4));
  const todos = N.poblacion(P, 'calallave'), luego = N.poblacion(P, 'calallave', [], true); assert.ok(todos.length >= 7 && !N.poblacion(P, 'calallave', [0, 1, 2]).length); assert.ok(luego.length && luego.every(q => q.tipo === 'skrit'), 'saldada la deuda, solo quedan ratas');
  for (const t of [...N.NATALES.calallave.tipos, ...N.oleada('calallave'), ...todos.map(q => q.tipo)]) { assert.ok(BESTIAS[t], t); assert.ok(SUELTA[t], t); } const v = BESTIAS.varn; assert.ok(v.coraza < 0.5 && v.flanco && v.jefe.truco === 'avaro' && BESTIAS[v.siervo]);
  const pois = json('calallave.blueprint.json').pois; assert.strictEqual(pois.find(q => q.id === N.NATALES.calallave.mazmorra.id).type, 'dungeon'); assert.ok(pois.some(q => q.type === 'lighthouse'));
});

test('la gente de Calallave tiene algo que decir en cada momento, y nadie se llama como otro', async () => {
  const N = await js('natal.js'), otros = [...N.GENTE_CANTALBA, ...N.GENTE_ALTAGUARDA, ...(await js('valle.js')).GENTE_VALLE, ...(await js('nieve.js')).GENTE_NIEVE, ...(await js('desierto.js')).GENTE_DESIERTO, ...(await js('volcan.js')).GENTE_VOLCAN, ...(await js('ciudadanos.js')).CIUDADANOS].map(h => h.id);
  for (const h of N.GENTE_CALALLAVE) { assert.ok(!otros.includes(h.id), h.id); assert.strictEqual(h.frases.length, 3); for (const t of h.frases.flat()) assert.ok(t.length <= 90, t); assert.ok(h.frases.every(l => l.length)); assert.ok(h.voz); }
  const { crearEstadoJugador } = await js('estado.js'); assert.strictEqual(N.abrirCofreNatal(N.natalNuevo().calallave, { id: 'c2', rico: true }, 'calallave').reliquia, 'ganzua'); assert.strictEqual(crearEstadoJugador({ reliquias: ['ganzua'] }).esenciaMax, crearEstadoJugador({}).esenciaMax + 15);
});

test('la historia de Lyra: tres gotas de color, tres vidrieras, y los colores se van y vuelven', async () => {
  const O = await js('origenes.js'), N = await js('natal.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js'), { cambiarMundo, MAPAS } = await js('regiones.js'), pasos = O.ORIGENES.vitral.pasos, i = t => pasos.findIndex(x => x.tipo === t);
  assert.deepStrictEqual(pasos.map(x => x.tipo), ['habla', 'marcas', 'pelea', 'bajar', 'luces', 'esquirla', 'pelea', 'jefe', 'vidriera', 'habla', 'puerta', 'llegar']);
  let p = crearPartida('vitral'); assert.strictEqual(p.lugar, 'claraluz'); const vuelve = MAPAS.claraluz.puertas[0], suma = q => q.azul + q.ambar + q.verde;
  for (let k = 0; k < pasos.length - 1; k++) {
    p = deserializarPartida(serializarPartida(p)); assert.strictEqual(p.prologo.paso, k); assert.strictEqual(vuelve.abierta(p), pasos[k].tipo === 'puerta'); assert.strictEqual(N.bocaAbierta(p, 'claraluz'), k >= i('bajar')); assert.strictEqual(N.callado(p, 'claraluz'), k <= i('vidriera')); assert.strictEqual(O.aprendidas(p), k > i('esquirla') ? 1 : 0);
    const q = N.coloresDe(p); if (k > i('vidriera')) assert.strictEqual(q, null, 'todo como siempre'); else { assert.strictEqual(q.violeta, 1, 'el violeta no se va'); if (k > i('marcas') && k < i('luces')) assert.ok(suma(q) < 0.3, 'sin color'); if (k > i('luces')) assert.ok(suma(q) > 2.5); }
    if (pasos[k].tipo === 'puerta') break; const n = O.CUANTAS(pasos[k]); if (!n) { O.avanzarPrologo(p); continue; }
    assert.strictEqual(pasos[k].dichos.length, n); for (let m = 0; m < n; m++) { const antes = N.coloresDe(p)[N.COLORES[m].tono]; O.tocarMarca(p, m); const luego = N.coloresDe(p)[N.COLORES[m].tono]; assert.ok(pasos[k].tipo === 'luces' ? luego > antes || m === 2 : luego < antes, `${pasos[k].tipo} ${m}`); }
  }
  assert.ok(O.cruzaPrologo(p, 'reino')); assert.ok(cambiarMundo(p, 'reino', { x: 224.6, z: 12.8 })); assert.strictEqual(O.pasoPrologo(p).tipo, 'llegar'); assert.strictEqual(O.escenaPrologo(p), O.ORIGENES.vitral.llegaEscena); assert.strictEqual(N.coloresDe(crearPartida('arquera')), null);
  const q = MAPAS.reino.puertas.find(d => d.a === 'claraluz'), z = crearPartida('sombra'); z.prologo = null; assert.ok(!q.abierta(z)); assert.ok(q.abierta(p)); assert.ok(json('cronicas-umbral-roto.blueprint.json').pois.some(o => o.id === q.poi));
});

test('La Catedral Hundida: todo se alcanza, y en cada sala cabe su rompecabezas de luz', async () => {
  const N = await js('natal.js'), P = json('catedral-hundida.plano.json'), { Rejilla } = await motor('mazmorras/rejilla.js'), { tender, trazar } = await motor('espejos.js'), { BESTIAS } = await js('bestiario.js'), { SUELTA } = await js('arsenal.js'), R = new Rejilla(P);
  const c = N.salasToque(P), s = N.sima(P), j = N.sala(P), en = q => ({ x: q.x, y: (q.y || 0) - (q.piso || 0) * 12, z: q.z }), va = q => R.ruta(en(P.puntos.inicio), en(q), { abrePuertas: () => true }); assert.strictEqual(c.length, 3); assert.strictEqual(N.VIDRIOS.length, 3); assert.strictEqual(j.rol, 'catedral');
  for (const e of [...c, s, j]) assert.ok(va(N.centroDe(e)), 'se llega a la sala ' + e.id); for (const q of P.puntos.cofres) assert.ok(va(q), 'se llega al cofre ' + q.id); assert.strictEqual(P.puntos.cofres.filter(q => q.rico).length, 1); assert.strictEqual(P.puntos.cofres.filter(q => q.llave).length, 1);
  c.forEach((e, n) => { const y = en(N.centroDe(e)).y, libre = (a, b) => R.libre(a.x, y + 1.3, a.z, b.x, y + 1.3, b.z), vale = (x, z) => !R.resolver({ x, y, z }, null, { radio: 0.85 }).choco; const t = tender(e.rects[0], n + 1, { semilla: 5, libre, vale }); assert.ok(t, 'sala ' + n); assert.ok(!trazar(t, { libre }).llega); });
  // los tres charcos caben en la nave, entre las columnas, y dan la vuelta
  const m = { ...N.centroDe(j) }; m.z -= 11; for (let t = 0; t < 20; t += 0.7) for (const q of N.charcos(m, t, true)) assert.ok(q.x > j.rects[0][0] + 7 && q.x < j.rects[0][2] - 7); assert.strictEqual(new Set(N.COLORES.map(q => q.tono)).size, 3);
  const todos = N.poblacion(P, 'claraluz'), luego = N.poblacion(P, 'claraluz', [], true); assert.ok(todos.length >= 6 && !N.poblacion(P, 'claraluz', [0, 1, 2]).length); assert.ok(luego.every(q => q.tipo === 'demonio_almizclera'));
  for (const t of [...N.NATALES.claraluz.tipos, ...N.oleada('claraluz')]) { assert.ok(BESTIAS[t], t); assert.ok(SUELTA[t], t); } const v = BESTIAS.nerthul; assert.ok(v.coraza < 0.5 && v.farol && v.jefe.truco === 'farol' && BESTIAS[v.siervo]);
  const pois = json('claraluz.blueprint.json').pois; assert.strictEqual(pois.find(q => q.id === 'catedral_hundida').type, 'dungeon'); assert.ok(pois.filter(q => q.type === 'stained_glass').length > 4);
});

test('la gente de Claraluz tiene algo que decir en cada momento, y nadie se llama como otro', async () => {
  const N = await js('natal.js'), otros = [...N.GENTE_CANTALBA, ...N.GENTE_ALTAGUARDA, ...N.GENTE_CALALLAVE, ...(await js('valle.js')).GENTE_VALLE, ...(await js('nieve.js')).GENTE_NIEVE, ...(await js('desierto.js')).GENTE_DESIERTO, ...(await js('volcan.js')).GENTE_VOLCAN, ...(await js('ciudadanos.js')).CIUDADANOS].map(h => h.id);
  for (const h of N.GENTE_CLARALUZ) { assert.ok(!otros.includes(h.id), h.id); assert.strictEqual(h.frases.length, 3); for (const t of h.frases.flat()) assert.ok(t.length <= 90, t); assert.ok(h.frases.every(l => l.length)); assert.ok(h.voz); }
  const { crearEstadoJugador } = await js('estado.js'); assert.strictEqual(N.abrirCofreNatal(N.natalNuevo().claraluz, { id: 'c5', rico: true }, 'claraluz').reliquia, 'prisma'); assert.ok(crearEstadoJugador({ reliquias: ['prisma'] }, 'vitral').multHabilidad > crearEstadoJugador({}, 'vitral').multHabilidad);
});
