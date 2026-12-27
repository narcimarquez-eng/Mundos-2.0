// La historia (apps/cronicas/js/historia.js): capítulos en orden, pruebas cerradas hasta que tocan y partidas antiguas.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);
const todo = async () => [await cargar('historia.js'), await cargar('encargos.js'), await cargar('estado.js'), await cargar('cripta.js'), await cargar('gremios.js')];
// Lo que haría quien sigue la guía en el valle de los gremios, hasta que la historia le mande volver al reino. Devuelve sus pasos
const valle = ([H, , , , G], p, c, heroe) => {
  const A = p.armaduras, dicho = []; p.lugar = 'gremios'; delete p.sitios.gremios; p.sitios.reino = {};
  for (let i = 0; i < 30; i++) {
    const a = H.pasoActual(p); if (!a || a.paso.destino.tipo !== 'puerta') break;
    const s = G.pasoValle(p, heroe, a.cap.entreno); assert.ok(s && s.texto.length > 5, a.cap.num); dicho.push(s.va);
    if (s.va === 'armero' && H.hayQueDecidir(p) && (p.entreno || {}).C === 'salta') break;
    const r = a.cap.entreno && W.mejorReceta(p, ARM.siguienteGrado(p, c) || 'A'), arma = !W.armaDeGrado(p, ARM.siguienteGrado(p, c) || 'A'); // antes de cada armadura, su arma
    if (s.va === 'maestro') G.hablarMaestro(p, c);
    else if (/^Un arma de grado/.test(s.texto)) p.arsenal.trofeos[r.caza] += 8; // cazar
    else if (s.va === 'armero' && arma && ARM.siguienteGrado(p, c) !== 'D' && /las armas/.test(s.texto)) { p.ecos += 500; assert.ok(W.forjarArma(p, r.t), s.texto); }
    else if (s.va === 'volcan') { Object.assign(p.volcan, { visitada: true, hablada: true, fraguas: ['fuelle', 'ciega', 'colada'], jefe: true }); }
    else if (s.va === 'corro') { Object.assign(p.corro, { visitada: true, hablada: true, rondas: ['frio', 'arena', 'fuego'], jefe: true }); }
    else if (s.va === 'nieve') { Object.assign(p.nieve, { visitada: true, hablada: true, almenaras: ['mudo', 'dientes', 'puerto'], jefe: true }); }
    else if (s.va === 'desierto') { Object.assign(p.desierto, { visitada: true, hablada: true, relojes: ['dunas', 'garganta', 'colosos'], jefe: true }); }
    else if (s.va === 'armero') assert.ok(ARM.forjar(p, c, G.hechos(p, c), G.jefesVencidos(p)));
    else if (p.gremios[c].activo) { const { pide } = G.contratoDe(p, c); G.avanzarContratos(p, pide.tipo); }
    else { p.materiales[ARM.CLASES[c].material] += 8; p.ecos += 200; } // reunir lo que falta
  }
  p.lugar = 'reino'; p.sitios = { gremios: {} }; return dicho;
};
let ARM = null, W = null;
const gremio = (G, p, c, n = 3) => { const libre = p.libre; p.libre = true; p.nieve.contada = p.desierto.contada = p.volcan.contada = p.corro.contada = true; for (let i = 0; i < n; i++) { G.hablarMaestro(p, c); const { pide } = G.contratoDe(p, c); for (let n = 0; n < pide.n; n++) G.avanzarContratos(p, pide.tipo); assert.strictEqual(G.hablarMaestro(p, c).que, 'cobra'); } p.libre = libre; };
// Juega la historia entera por donde lleva la guía. salta: no vuelve a entrenar cuando se le pregunta
async function jugar(salta) {
  const T = await todo(), [H, Q, S, C, G] = T, p = S.crearPartida(), dicho = []; ARM = await cargar('armaduras.js'); W = await cargar('arsenal.js');
  for (let i = 0; i < 60 && !p.jefeDerrotado; i++) {
    const g = H.hayQueDecidir(p); if (g) { H.decidir(p, g, salta ? 'salta' : 'va'); assert.strictEqual(H.hayQueDecidir(p), null); }
    const { cap, paso } = H.pasoActual(p), { tipo, id } = paso.destino;
    dicho.push(cap.num + ':' + tipo + (id ? '-' + id : ''));
    assert.ok(paso.texto(p).length > 5 && H.objetivo(p).capitulo.startsWith(cap.num));
    if (tipo === 'vecino' && cap.cripta) assert.ok(C.aceptarCripta(p) || C.contarCripta(p) === C.PAGA);
    else if (tipo === 'cripta') { const c = p.cripta; if (!c.visitada) c.visitada = true; else if (c.lamparas.length < 3) C.encenderLampara(c, c.lamparas.length); else c.jefe = true; }
    else if (tipo === 'vecino' && cap.gremios) { assert.strictEqual(G.estadoPuerta(p), 'pedir'); assert.ok(!Q.aceptarEncargo(p, 'rosario'), 'sin armadura no hay lobos'); p.puertaPedida = true; assert.strictEqual(G.estadoPuerta(p), 'buscar'); }
    else if (tipo === 'vecino') { const k = Q.encargoDe(p, id); assert.ok(Q.encargoListo(p, k) ? Q.cobrarEncargo(p, k) : Q.aceptarEncargo(p, k), `${id} no atiende`); }
    else if (tipo === 'encargo') { const d = Q.ENCARGOS[id]; for (let n = 0; n < d.total; n++) assert.ok(Q.avanzarEncargo(p, d.suceso, ['saco', 'oveja'].includes(d.suceso) ? n : undefined)); }
    else if (tipo === 'forja') { p.ecos = 90; assert.ok(S.comprarMejora(p, 'vigor')); }
    else if (tipo === 'sello') { assert.ok(H.selloAbierto(p, id)); if (id === 'bosque') p.totems.resuelto = true; else if (id === 'cascada') p.resonancia.resuelto = true; else p.sellos[id] = true; }
    else if (tipo === 'guardian') p.sellos[id] = true; // vencer a su jefe enciende el Sello
    else if (tipo === 'puerta') { assert.ok(!H.cimaAbierta(p) && G.puertaAbierta(p)); const v = valle(T, p, 'ligera', 'arquera'); dicho.push(v.filter((x, i) => x !== v[i - 1]).join('>')); assert.ok(H.pasoActual(p).cap !== cap || H.hayQueDecidir(p), cap.num + ' no acaba'); }
    else if (tipo === 'cumbre') { assert.ok(H.cimaAbierta(p)); p.regiones.push('cumbre'); }
    else p.jefeDerrotado = true;
  }
  return { H, p, dicho };
}

test('una partida entera sigue la historia sin atascarse, en orden, y cada capítulo de entrenamiento da su grado', async () => {
  const { H, p, dicho } = await jugar(false);
  assert.deepStrictEqual(dicho, ['I:vecino-curro', 'I:encargo-curro', 'I:vecino-curro', 'I:forja', 'I:sello-bosque', 'I:guardian-bosque',
    'II:vecino-curro', 'II:puerta-gremios', 'maestro>espesura>maestro',
    'III:vecino-rosario', 'III:encargo-rosario', 'III:vecino-rosario', 'III:vecino-rosario', 'III:encargo-ovejas', 'III:vecino-rosario', 'III:sello-cascada', 'III:guardian-cascada',
    'IV:puerta-gremios', 'maestro>nieve>maestro>g_colmillos>armero',
    'V:vecino-ermitano', 'V:encargo-ermitano', 'V:vecino-ermitano', 'V:sello-bastion',
    'VI:puerta-gremios', 'maestro>claro>maestro>desierto>maestro>g_umbral>g_colmillos>armero',
    'VII:vecino-ermitano', 'VII:cripta', 'VII:cripta', 'VII:cripta', 'VII:cripta', 'VII:cripta', 'VII:vecino-ermitano',
    'VIII:puerta-gremios', 'maestro>laberinto>maestro>volcan>maestro>volcan>armero>maestro>corro>maestro>armero', 'X:cumbre', 'X:jefe']); // VIII y IX, sin salir del valle
  assert.strictEqual(p.armaduras.ligera, 5); assert.strictEqual(W.nivelArma(p), 4); assert.strictEqual(H.pasoActual(p), null); assert.match(H.objetivo(p).capitulo, /Epílogo/); assert.ok(H.diario(p).every(c => c.estado === 'hecho'));
});

test('quien no quiere entrenar llega al final con la primera armadura, pero necesita la marca de un gremio', async () => {
  const { H, p, dicho } = await jugar(true), N = await cargar('nivel.js');
  assert.ok(!dicho.some(d => /^(IV|VI|IX):/.test(d))); assert.ok(dicho.includes('VIII:puerta-gremios')); assert.strictEqual(p.armaduras.ligera, 1); assert.ok(H.diario(p).every(c => c.estado === 'hecho'));
  p.jefeDerrotado = false; assert.ok(N.dureza(p, 5).dano >= 4); assert.strictEqual(H.saltado(p).grado, 'C'); // y puede echarse atrás
  H.decidir(p, 'C', 'va'); assert.strictEqual(H.pasoActual(p).cap.num, 'IV');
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
  assert.strictEqual(H.pasoActual(con(p => { p.sellos = { bosque: true, cascada: true, bastion: true }; })).cap.num, 'VI');
  // la Cripta ya hecha antes de que la pidiera el Ermitaño: solo queda contárselo
  const c = con(p => { p.sellos = { bosque: true, cascada: true, bastion: true }; Object.assign(p.cripta, { visitada: true, lamparas: [0, 1, 2], jefe: true }); });
  assert.match(H.objetivo(c).texto, /Cuéntale al Ermitaño/); c.cripta.contada = true; assert.strictEqual(H.pasoActual(c).cap.num, 'VIII');
  // un gremio ya hecho antes de que tocara: queda forjar el grado A, o decir que no
  gremio(G, c, 'mago'); assert.strictEqual(H.hayQueDecidir(c), 'A'); H.decidir(c, 'A', 'salta'); assert.strictEqual(H.pasoActual(c).cap.num, 'X', 'sin el grado A no se habla del SR'); assert.ok(H.cimaAbierta(S.deserializarPartida(S.serializarPartida(c))));
  const s0 = con(p => gremio(G, p, 'mago')); assert.ok(!H.cimaAbierta(s0) && H.pasoActual(s0).cap.num === 'I', 'sin los Sellos no basta');
  // el Guardián vencido sin bajar: la historia acaba igual, y la Cripta espera en el diario
  const f = con(p => { p.sellos = { bosque: true, cascada: true, bastion: true }; p.jefeDerrotado = true; });
  assert.ok(H.cimaAbierta(f));
  assert.strictEqual(H.pasoActual(f), null); assert.deepStrictEqual(H.diario(f).map(q => q.estado), ['hecho', 'hecho', 'hecho', 'hecho', 'hecho', 'hecho', 'actual', 'actual', 'hecho', 'hecho']);
  // Sellos en otro orden: falta el del bosque, y el resto no se vuelve a pedir
  const b = con(p => { p.sellos.cascada = p.sellos.bastion = true; p.encargos.rosario = { estado: 'activo', n: 2, hechos: [] }; });
  assert.strictEqual(H.pasoActual(b).cap.num, 'I'); assert.deepStrictEqual(H.encargosAparte(b), ['rosario']);
  b.sellos.bosque = true; assert.strictEqual(H.pasoActual(b).cap.num, 'VI');
  // braseros a medias: se pueden terminar sin el ascua
  assert.ok(H.selloAbierto(con(p => { p.braseros.encendidos[0] = true; }), 'bastion'));
  // con la dragona ya vencida y el encargo de los lobos cobrado, solo falta contarlo
  const d = con(p => { p.sellos.bosque = p.sellos.cascada = true; p.encargos.ermitano = { estado: 'activo', n: 1, hechos: [] }; });
  assert.match(H.objetivo(d).texto, /Vuelve con el Ermitaño/);
});

test('el diario no desvela lo que falta', async () => {
  const [H, , S] = await todo(), p = S.crearPartida(), l = H.diario(p);
  assert.deepStrictEqual(l.map(c => c.estado), ['actual', ...Array(9).fill('oculto')]);
  assert.ok(l[0].pasos.length === 1 && l[0].pasos[0].actual && l[1].nombre === '¿?' && !l[1].intro);
  assert.ok(H.opcionales(p, 5).every(o => !o.hecho) && !H.opcionales(p, 5).some(o => /Gremios/.test(o.texto)));
});

test('la puerta de piedra: apagada hasta el primer Sello, y quien ya la cruzó no se queda fuera ni perdido', async () => {
  const [H, , S, , G] = await todo(), con = f => { const p = S.crearPartida(); f(p); return S.deserializarPartida(S.serializarPartida(p)); }, II = p => H.pasoActual(p).cap.num === 'II' && H.objetivo(p).texto;
  const n = S.crearPartida(); assert.ok(!G.puertaAbierta(n) && G.estadoPuerta(n) === 'cerrado' && !G.dichoPuerta(n)); assert.ok(H.DORMIDO.puerta);
  assert.ok(G.puertaAbierta(con(p => { p.sitios.gremios = {}; })), 'cruzada antes de que durmiera');
  // el Sello del bosque encendido: Curro lo explica; en el valle, lo que toca es alistarse, y luego el contrato
  assert.match(II(con(p => { p.sellos.bosque = true; })), /Curro/); assert.match(II(con(p => { p.sellos.bosque = p.puertaPedida = true; })), /Cruza la puerta/);
  const v = con(p => { p.sellos.bosque = true; p.lugar = 'gremios'; }); assert.match(II(v), /Alístate/); assert.ok(!v.llegada); G.hablarMaestro(v, 'mago'); assert.match(II(v), /primer contrato/);
  gremio(G, v, 'mago', 1); assert.strictEqual(H.pasoActual(v).cap.num, 'III');
  // quien ya iba por los lobos o por el tercer Sello no vuelve atrás
  assert.strictEqual(H.pasoActual(con(p => { p.sellos.bosque = true; p.encargos.rosario.estado = 'activo'; })).cap.num, 'III');
  assert.strictEqual(H.pasoActual(con(p => { p.sellos.bosque = p.sellos.cascada = true; })).cap.num, 'IV');
  assert.strictEqual(H.pasoActual(con(p => { p.sellos.bosque = p.sellos.cascada = true; p.encargos.ermitano.estado = 'activo'; })).cap.num, 'V', 'quien ya iba a por la dragona sigue con ella');
  for (const k of [1, 2, 3]) assert.ok(G.DICHOS_PUERTA.sellos[k]);
});

test('saltarse un entrenamiento: siempre se sabe qué viene después y cuánto cuesta', async () => {
  const [H, , S] = await todo(), N = await cargar('nivel.js'), p = S.crearPartida(), l = H.CAPITULOS.filter(c => c.entreno); assert.deepStrictEqual(l.map(c => c.entreno), ['C', 'B', 'A', 'SR']);
  assert.deepStrictEqual(l.map(c => H.trasEntreno(c).num), ['V', 'VII', 'X', 'X']); for (const c of l) assert.ok(N.dureza(p, H.trasEntreno(c).pide).vida > 1);
});
