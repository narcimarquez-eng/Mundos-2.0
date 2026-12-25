// La historia (apps/cronicas/js/historia.js): capítulos en orden, pruebas cerradas hasta que tocan y partidas antiguas.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);
const todo = async () => [await cargar('historia.js'), await cargar('encargos.js'), await cargar('estado.js'), await cargar('cripta.js'), await cargar('gremios.js')];
// Los tres contratos de un gremio, hablando con quien lo dirige
const gremio = (G, p, c) => { for (let i = 0; i < 3; i++) { G.hablarMaestro(p, c); const { pide } = G.contratoDe(p, c); for (let n = 0; n < pide.n; n++) G.avanzarContratos(p, pide.tipo); assert.strictEqual(G.hablarMaestro(p, c).que, 'cobra'); } };

test('una partida entera sigue la historia sin atascarse y en orden', async () => {
  const [H, Q, S, C, G] = await todo(), p = S.crearPartida(), dicho = [];
  for (let i = 0; i < 40 && !p.jefeDerrotado; i++) {
    const { cap, paso } = H.pasoActual(p), { tipo, id } = paso.destino;
    dicho.push(cap.num + ':' + tipo + (id ? '-' + id : ''));
    assert.ok(paso.texto(p).length > 5 && H.objetivo(p).capitulo.startsWith(cap.num));
    if (tipo === 'vecino' && cap.cripta) assert.ok(C.aceptarCripta(p) || C.contarCripta(p) === C.PAGA);
    else if (tipo === 'cripta') { const c = p.cripta; if (!c.visitada) c.visitada = true; else if (c.lamparas.length < 3) C.encenderLampara(c, c.lamparas.length); else c.jefe = true; }
    else if (tipo === 'vecino') { const k = Q.encargoDe(p, id); assert.ok(Q.encargoListo(p, k) ? Q.cobrarEncargo(p, k) : Q.aceptarEncargo(p, k), `${id} no atiende`); }
    else if (tipo === 'encargo') { const d = Q.ENCARGOS[id]; for (let n = 0; n < d.total; n++) assert.ok(Q.avanzarEncargo(p, d.suceso, ['saco', 'oveja'].includes(d.suceso) ? n : undefined)); }
    else if (tipo === 'forja') { p.ecos = 90; assert.ok(S.comprarMejora(p, 'vigor')); }
    else if (tipo === 'sello') { assert.ok(H.selloAbierto(p, id)); if (id === 'bosque') p.totems.resuelto = true; else if (id === 'cascada') p.resonancia.resuelto = true; else p.sellos[id] = true; }
    else if (tipo === 'guardian') p.sellos[id] = true; // vencer a su jefe enciende el Sello
    else if (tipo === 'puerta') { assert.ok(!H.cimaAbierta(p)); if (p.lugar === 'reino') p.lugar = 'gremios'; else if (!p.armaduras.ligera) G.hablarMaestro(p, 'ligera'); else { gremio(G, p, 'ligera'); p.lugar = 'reino'; assert.ok(H.cimaAbierta(p)); } }
    else if (tipo === 'cumbre') p.regiones.push('cumbre');
    else p.jefeDerrotado = true;
  }
  assert.deepStrictEqual(dicho, ['I:vecino-curro', 'I:encargo-curro', 'I:vecino-curro', 'I:forja', 'I:sello-bosque', 'I:guardian-bosque',
    'II:vecino-rosario', 'II:encargo-rosario', 'II:vecino-rosario', 'II:vecino-rosario', 'II:encargo-ovejas', 'II:vecino-rosario', 'II:sello-cascada', 'II:guardian-cascada',
    'III:vecino-ermitano', 'III:encargo-ermitano', 'III:vecino-ermitano', 'III:sello-bastion',
    'IV:vecino-ermitano', 'IV:cripta', 'IV:cripta', 'IV:cripta', 'IV:cripta', 'IV:cripta', 'IV:vecino-ermitano', 'V:puerta-gremios', 'V:puerta-gremios', 'V:puerta-gremios', 'VI:cumbre', 'VI:jefe']);
  assert.strictEqual(H.pasoActual(p), null); assert.match(H.objetivo(p).capitulo, /Epílogo/); assert.ok(H.diario(p).every(c => c.estado === 'hecho'));
});

test('cada prueba duerme hasta que su vecino entrega lo que la despierta', async () => {
  const [H, Q, S] = await todo(), p = S.crearPartida();
  for (const s of S.SELLOS) { assert.ok(!H.selloAbierto(p, s)); assert.ok(H.DORMIDO[s]); }
  assert.ok(!Q.aceptarEncargo(p, 'rosario') && !Q.aceptarEncargo(p, 'ermitano') && !Q.encargoAbierto(p, 'ovejas'));
  p.encargos.curro.estado = 'cobrado'; assert.deepStrictEqual(S.SELLOS.map(s => H.selloAbierto(p, s)), [true, false, false]);
  for (const c of H.CAPITULOS.filter(c => c.sello)) assert.ok(c.encargos.some(k => Q.ENCARGOS[k].premio && Q.ENCARGOS[k].premio.sello === c.sello), c.nombre);
});

test('partidas anteriores a la historia: lo ya hecho cuenta y nada se atasca', async () => {
  const [H, , S, , G] = await todo(), con = f => { const p = S.crearPartida(); f(p); return S.deserializarPartida(S.serializarPartida(p)); };
  // los tres Sellos sin hacer ningún encargo: directo a la cumbre
  assert.strictEqual(H.pasoActual(con(p => { p.sellos = { bosque: true, cascada: true, bastion: true }; })).cap.num, 'IV');
  // la Cripta ya hecha antes de que la pidiera el Ermitaño: solo queda contárselo
  const c = con(p => { p.sellos = { bosque: true, cascada: true, bastion: true }; Object.assign(p.cripta, { visitada: true, lamparas: [0, 1, 2], jefe: true }); });
  assert.match(H.objetivo(c).texto, /Cuéntale al Ermitaño/); c.cripta.contada = true; assert.strictEqual(H.pasoActual(c).cap.num, 'V');
  // un gremio ya hecho antes de que tocara: el capítulo V se da por hecho y la cúpula se abre
  gremio(G, c, 'mago'); assert.strictEqual(H.pasoActual(c).cap.num, 'VI'); assert.ok(H.cimaAbierta(S.deserializarPartida(S.serializarPartida(c))));
  const s0 = con(p => gremio(G, p, 'mago')); assert.ok(!H.cimaAbierta(s0) && H.pasoActual(s0).cap.num === 'I', 'sin los Sellos no basta');
  // el Guardián vencido sin bajar: la historia acaba igual, y la Cripta espera en el diario
  const f = con(p => { p.sellos = { bosque: true, cascada: true, bastion: true }; p.jefeDerrotado = true; });
  assert.ok(H.cimaAbierta(f));
  assert.strictEqual(H.pasoActual(f), null); assert.deepStrictEqual(H.diario(f).slice(0, 5).map(q => q.estado), ['hecho', 'hecho', 'hecho', 'actual', 'actual']);
  // Sellos en otro orden: falta el del bosque, y el resto no se vuelve a pedir
  const b = con(p => { p.sellos.cascada = p.sellos.bastion = true; p.encargos.rosario = { estado: 'activo', n: 2, hechos: [] }; });
  assert.strictEqual(H.pasoActual(b).cap.num, 'I'); assert.deepStrictEqual(H.encargosAparte(b), ['rosario']);
  b.sellos.bosque = true; assert.strictEqual(H.pasoActual(b).cap.num, 'IV');
  // braseros a medias: se pueden terminar sin el ascua
  assert.ok(H.selloAbierto(con(p => { p.braseros.encendidos[0] = true; }), 'bastion'));
  // con la dragona ya vencida y el encargo de los lobos cobrado, solo falta contarlo
  const d = con(p => { p.sellos.bosque = p.sellos.cascada = true; p.encargos.ermitano = { estado: 'activo', n: 1, hechos: [] }; });
  assert.match(H.objetivo(d).texto, /Vuelve con el Ermitaño/);
});

test('el diario no desvela lo que falta', async () => {
  const [H, , S] = await todo(), p = S.crearPartida(), l = H.diario(p);
  assert.deepStrictEqual(l.map(c => c.estado), ['actual', 'oculto', 'oculto', 'oculto', 'oculto', 'oculto']);
  assert.ok(l[0].pasos.length === 1 && l[0].pasos[0].actual && l[1].nombre === '¿?' && !l[1].intro);
  assert.ok(H.opcionales(p, 5).every(o => !o.hecho));
});
