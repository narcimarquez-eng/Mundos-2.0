// Las cuatro historias (apps/cronicas/js/origenes.js): prólogos, encuentros, lo que se aprende y las partidas de antes.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('cada héroe tiene su prólogo completo: textos, sitios y escenas', async () => {
  const { ORIGENES, NOMBRE, VOZ_HEROE, PUERTA, CUANTAS, encuadre } = await js('origenes.js'), { PERSONAJES } = await js('personajes.js'), { duracion } = await js('escenas.js');
  assert.deepStrictEqual(Object.keys(ORIGENES).sort(), Object.keys(PERSONAJES).sort());
  const inicios = Object.values(ORIGENES).filter(o => !o.lugar).map(o => o.inicio); // quien nació en otro mapa (natal.js) no estorba a nadie
  for (const [k, o] of Object.entries(ORIGENES)) {
    assert.ok(NOMBRE[k] && VOZ_HEROE[k] && PERSONAJES[k].nombre.startsWith(NOMBRE[k])); assert.strictEqual(o.dichos.length, 4);
    assert.ok(inicios.every(q => q === o.inicio || Math.hypot(q.x - o.inicio.x, q.z - o.inicio.z) > 80), 'cada uno empieza en su sitio');
    assert.strictEqual(o.pasos.filter(x => x.tipo === 'esquirla').length, 1); assert.strictEqual(o.pasos.at(-1).tipo, 'llegar');
    const e = o.pasos.findIndex(x => x.tipo === 'esquirla'); assert.ok(o.pasos.slice(e + 1).some(x => x.tipo === 'pelea' && x.usa), 'tras aprender, dónde probarla'); assert.ok(o.pasos.slice(0, e).some(x => x.tipo === 'pelea'));
    let q = [o.inicio.x, o.inicio.z]; const cerca = o.lugar ? 125 : 45; // en su pueblo se anda por caminos
    for (const x of o.pasos) {
      for (const s of x.sitios || (x.en ? [x.en] : [])) { assert.ok(Math.abs(s[0]) < 250 && Math.abs(s[1]) < 250); assert.ok(Math.hypot(s[0] - q[0], s[1] - q[1]) < cerca, `${k}: ${x.tipo} queda lejos`); q = s; }
      if (x.dichos) assert.strictEqual(x.dichos.length, CUANTAS(x)); assert.ok(x.texto && x.texto.length < 75, x.texto);
    }
    if (o.lugar) q = [o.llega.x, o.llega.z];
    assert.ok(Math.hypot(q[0] - PUERTA.x, q[1] - PUERTA.z) < 330);
    for (const n of ['inicioEscena', 'esquirla', 'encuentro', ...(o.lugar ? ['llegaEscena'] : [])]) { assert.ok(o[n].reduce((s, p) => s + duracion(p.texto), 0) < 24); for (const p of o[n]) { assert.ok(p.texto.length <= 110, p.texto); assert.strictEqual(!!p.quien, p.texto.startsWith('«')); if (o.lugar && !p.en) { assert.ok(p.de && p.a && p.mira); continue; } assert.strictEqual(p.en, k); const c = encuadre(p.cuadro, { x: 0, z: 0, yaw: 1 }); assert.ok([c.de, c.a, c.mira].every(v => v.length === 3 && v.every(Number.isFinite))); } }
    assert.ok(o.junto.startsWith('«') && o.junto.length <= 110);
  }
});

test('el prólogo avanza paso a paso y se puede dejar a medias', async () => {
  const { ORIGENES, tocarMarca, marcasVivas, avanzarPrologo, cerrarPrologo, aprendidas, despejado, CUANTAS } = await js('origenes.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js'), { pasoActual, objetivo, diario } = await js('historia.js');
  for (const k of Object.keys(ORIGENES)) {
    let p = crearPartida(k); assert.strictEqual(p.hora, ORIGENES[k].hora); assert.strictEqual(pasoActual(p).n, -1); assert.match(objetivo(p).capitulo, /^Prólogo · /); assert.strictEqual(diario(p)[0].estado, 'actual');
    for (const x of ORIGENES[k].pasos) {
      assert.strictEqual(pasoActual(p).paso.texto(p).startsWith(x.texto), true); assert.strictEqual(aprendidas(p), ORIGENES[k].pasos.indexOf(x) > ORIGENES[k].pasos.findIndex(q => q.tipo === 'esquirla') ? 1 : 0);
      if (CUANTAS(x)) { if (x.orden) assert.ok(!tocarMarca(p, 2) && marcasVivas(p).length === 1); Array.from({ length: CUANTAS(x) }, (_, i) => i).forEach(i => { p = deserializarPartida(serializarPartida(p)); assert.strictEqual(tocarMarca(p, i), i === CUANTAS(x) - 1); }); } else avanzarPrologo(p);
    }
    assert.strictEqual(p.prologo, null); assert.strictEqual(pasoActual(p).n, 0); assert.strictEqual(diario(p)[0].estado, 'hecho'); assert.strictEqual(aprendidas(p), 1);
    const q = crearPartida(k), i = ORIGENES[k].llega || ORIGENES[k].inicio; assert.ok(despejado(q, i.x + 10, i.z) && !despejado(q, 0, 0), 'sin fieras donde se empieza'); assert.ok(cerrarPrologo(q)); assert.ok(!despejado(q, i.x, i.z)); assert.strictEqual(pasoActual(q).n, 0); assert.strictEqual(aprendidas(q), 1);
  }
});

test('elijas a quien elijas, los otros tres se unen con los tres Sellos', async () => {
  const { ORIGENES, encuentroPendiente, contarEncuentro, unidos, puedenReunirse, aprendidas, multRecarga, pistaDe } = await js('origenes.js'), { crearPartida, SELLOS, crearEstadoJugador } = await js('estado.js'), { usarHabilidad, habilidadesDe } = await js('habilidades.js');
  for (const k of Object.keys(ORIGENES)) {
    const p = crearPartida(k); p.prologo = null; const van = [k], n = [];
    for (const o of Object.keys(ORIGENES)) if (o !== k) assert.match(pistaDe(p, o), /bosque|lago|Bastión/);
    for (const s of SELLOS) { assert.strictEqual(encuentroPendiente(p, s), null); p.sellos[s] = true; const q = encuentroPendiente(p, s); assert.ok(q && !van.includes(q)); van.push(q); contarEncuentro(p, s); assert.strictEqual(encuentroPendiente(p, s), null); assert.deepStrictEqual(unidos(p).sort(), [...van].sort()); n.push(aprendidas(p)); }
    assert.deepStrictEqual(n, [2, 2, 3]); assert.ok(puedenReunirse(p)); p.juntos = true; assert.ok(!puedenReunirse(p)); assert.ok(multRecarga(p) < 1);
    const j = crearEstadoJugador(p, k), h = habilidadesDe(j.arma)[0]; usarHabilidad(j, 0); assert.ok(j.recargas[0] < h.recarga);
  }
});

test('el primer contrato de su gremio enseña a dominar las habilidades', async () => {
  const { MAESTRIA, domina } = await js('origenes.js'), { crearPartida, crearEstadoJugador } = await js('estado.js'), p = crearPartida('arquera'), antes = crearEstadoJugador(p, 'arquera').multHabilidad;
  p.gremios.ligera.hechos = 1; assert.ok(domina(p, 'arquera') && domina(p, 'sombra') && !domina(p, 'vitral'));
  assert.ok(Math.abs(crearEstadoJugador(p, 'arquera').multHabilidad - antes * MAESTRIA) < 1e-9);
});

test('una partida de antes conserva su héroe y lo que corresponde a sus Sellos', async () => {
  const { adoptar, unidos, aprendidas } = await js('origenes.js'), { crearPartida, serializarPartida, deserializarPartida } = await js('estado.js'), { DIRECTOS } = await js('directo.js');
  const vieja = crearPartida(); vieja.sellos.bosque = vieja.sellos.cascada = true; for (const k of ['heroe', 'lleva', 'prologo', 'encuentros', 'juntos', 'habVistas', 'libre']) delete vieja[k];
  const p = deserializarPartida(serializarPartida(vieja)); assert.strictEqual(adoptar(p, 'vitral'), 'vitral'); assert.strictEqual(p.prologo, null);
  assert.deepStrictEqual(unidos(p), ['draconico', 'arquera', 'vitral']); assert.strictEqual(aprendidas(p), 2); assert.strictEqual(p.habVistas, 2);
  p.lleva = 'sombra'; assert.strictEqual(adoptar(p, 'sombra'), 'vitral', 'a quien no se ha unido no se le puede llevar');
  const d = deserializarPartida(serializarPartida(DIRECTOS.cripta.partida())); assert.strictEqual(adoptar(d, 'sombra'), 'sombra'); assert.strictEqual(unidos(d).length, 4); assert.strictEqual(aprendidas(d), 3);
  assert.strictEqual(deserializarPartida(serializarPartida({ ...crearPartida('sombra'), prologo: { paso: 99 } })).prologo, null);
});

test('en las escenas de los héroes, la cámara no se mete en un árbol', async () => {
  const { encuadre, encuadreLibre, LIBRE } = await js('origenes.js'), q = { x: 10, z: 20, yaw: 0.9 };
  for (const c of ['cara', 'perfil', 'lejos', 'espalda']) assert.deepStrictEqual(encuadreLibre(c, q, [{ x: 200, z: 0 }]), encuadre(c, q));
  const [x, z] = encuadre('lejos', q).de, p = encuadreLibre('lejos', q, [{ x, z }]);
  for (const v of [p.de, p.a]) assert.ok(Math.hypot(v[0] - x, v[1] - z) >= LIBRE); assert.deepStrictEqual(p.mira, encuadre('lejos', q).mira);
});
