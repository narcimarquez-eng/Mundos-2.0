// Arsenal (js/arsenal.js) y colosos (js/colosos.js): armas por grado, trofeos, recetas, qué cambia cada una y cómo se guarda.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { pathToFileURL, fileURLToPath } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href), existe = u => fs.existsSync(fileURLToPath(u.startsWith('file:') ? u : pathToFileURL(path.join(__dirname, '../../..', u)).href));

test('arsenal: cada familia tiene su pieza y su foto para las cinco armas, y una sola manera clara de conseguirse', async () => {
  const W = await js('arsenal.js'), A = await js('armaduras.js');
  for (const [t, F] of Object.entries(W.FAMILIAS)) {
    for (const tipo of Object.keys(W.NOMBRE_TIPO)) { assert.ok(existe(W.urlArma(t, tipo)), t + ' ' + tipo); assert.ok(existe(W.fotoArma(t, tipo)), 'foto ' + t + ' ' + tipo); }
    assert.ok(existe(W.urlArma(t, 'escudo')), 'escudo ' + t); assert.ok(A.GRADOS.includes(F.grado)); assert.ok(W.textoArma(t).startsWith('+')); assert.ok(!/undefined|NaN/.test(W.textoArma(t)));
    assert.strictEqual([F.regalo, F.pide, F.coloso, F.colosos, F.cofre].filter(Boolean).length, 1, t); for (const k of Object.keys(F.pide || {})) assert.ok(W.TROFEOS[k], t + ' ' + k);
  }
  for (const g of A.GRADOS) assert.ok(Object.values(W.FAMILIAS).filter(F => F.grado === g).length >= 4, g);
});

test('arsenal: los trofeos salen de enemigos que existen, y la guía sabe dónde cazarlos', async () => {
  const W = await js('arsenal.js'), { BESTIAS } = await js('bestiario.js'), { MAPAS } = await js('regiones.js');
  for (const [k, [t, n]] of Object.entries(W.SUELTA)) assert.ok(W.TROFEOS[t] && n > 0, k);
  for (const k of Object.keys(BESTIAS)) if (!BESTIAS[k].coloso) assert.ok(W.SUELTA[k], k + ' no suelta nada');
  for (const [k, t] of Object.entries(W.TROFEOS)) {
    const mapa = MAPAS[t.caza] ? t.caza : 'gremios', suelta = MAPAS[mapa].bestias.filter(b => (W.SUELTA[b[0]] || [])[0] === k); assert.ok(MAPAS[t.caza] || MAPAS.gremios.sitios[t.caza], k); assert.ok(suelta.length, `${k}: nadie lo suelta en ${mapa}`);
    if (mapa === 'gremios') { const [x, z] = MAPAS.gremios.sitios[t.caza]; assert.ok(suelta.some(b => Math.hypot(b[1] - x, b[2] - z) < 90), `${k}: nadie lo suelta donde manda la guía`); }
  }
});

test('arsenal: se forja con trofeos y ecos, un grado por delante como mucho, y se empuña la mejor', async () => {
  const W = await js('arsenal.js'), S = await js('estado.js'), A = await js('armaduras.js'), G = await js('gremios.js'), p = S.crearPartida();
  assert.strictEqual(W.armaPuesta(p, 'draconico'), null); assert.match(W.faltaArma(p, 'hueso'), /Alístate/); G.hablarMaestro(p, 'pesada'); assert.strictEqual(W.armaPuesta(p, 'draconico'), 'recluta');
  assert.match(W.faltaArma(p, 'hueso'), /Te faltan 10 de huesos/); let avisa = 0; for (let i = 0; i < 10; i++) { const r = W.ganarTrofeo(p, 'gruben'); assert.deepStrictEqual([r.id, r.n], ['huesos', 1]); avisa += r.lista.length; } assert.strictEqual(avisa, 1, 'avisa una vez');
  assert.strictEqual(W.ganarTrofeo(p, 'nadie'), null); assert.match(W.faltaArma(p, 'hueso'), /ecos/); p.ecos = 40; assert.ok(W.forjarArma(p, 'hueso')); assert.ok(!W.forjarArma(p, 'hueso')); assert.deepStrictEqual([p.ecos, p.arsenal.trofeos.huesos], [0, 0]);
  Object.assign(p.arsenal.trofeos, { colmillos: 90, huesos: 90 }); p.ecos = 9999; assert.match(W.faltaArma(p, 'leon'), /armadura de grado C/); assert.strictEqual(W.faltaArma(p, 'lobo'), null); assert.ok(W.forjarArma(p, 'lobo')); assert.strictEqual(W.armaPuesta(p, 'draconico'), 'lobo');
  assert.ok(W.empunar(p, 'draconico', 'hueso')); assert.strictEqual(W.armaPuesta(p, 'draconico'), 'hueso'); assert.ok(!W.empunar(p, 'draconico', 'vacio')); assert.ok(W.empunar(p, 'draconico', '')); assert.strictEqual(W.piezas(p, 'draconico'), null);
  const base = S.crearEstadoJugador(p, 'draconico'); W.empunar(p, 'draconico', 'lobo'); const j = S.crearEstadoJugador(p, 'draconico'); assert.ok(j.multEspada > base.multEspada * 1.09 && j.espalda > base.espalda);
  const q = S.deserializarPartida(S.serializarPartida(p, null, null)); assert.deepStrictEqual(q.arsenal, p.arsenal);
  const viejo = JSON.parse(S.serializarPartida(p, null, null)); delete viejo.arsenal; assert.ok(S.deserializarPartida(JSON.stringify(viejo)).arsenal.tiene.includes('recluta'), 'quien ya estaba en un gremio recibe la primera');
  assert.ok(A.nivelGrado(p, 'pesada'));
});

test('colosos: cada uno está en su mapa con su arma, y los cuatro juntos dan la del Vacío', async () => {
  const W = await js('arsenal.js'), C = await js('colosos.js'), S = await js('estado.js'), { BESTIAS } = await js('bestiario.js'), { MAPAS } = await js('regiones.js'), { pideEn } = await js('nivel.js'), p = S.crearPartida(), dadas = [];
  for (const [id, c] of Object.entries(C.COLOSOS)) {
    assert.ok(BESTIAS[id].coloso && BESTIAS[id].arma === c.arma && BESTIAS[id].mide >= 6.5, id); assert.strictEqual(W.FAMILIAS[c.arma].coloso, id); assert.strictEqual(C.colosoDe(c.mapa), id);
    const M = MAPAS[c.mapa], b = M.bestias.find(q => q[0] === id); assert.deepStrictEqual(b.slice(1), [c.x, c.z, 1]); const z = M.zonas.find(q => Math.hypot(q.x - c.x, q.z - c.z) < q.r); assert.ok(/_ensayo$/.test(z.id)); assert.strictEqual(pideEn(c.mapa, z.id), c.pide);
    assert.ok(!W.colosoVencido(p, id)); dadas.push(...W.caeColoso(p, id)); assert.ok(W.colosoVencido(p, id)); assert.deepStrictEqual(W.caeColoso(p, id), []);
  }
  assert.deepStrictEqual(dadas, ['cruzado', 'glaciar', 'tormenta', 'vacio', 'soberano']);
});

test('colosos: de pie aguantan; con golpes seguidos caen de rodillas y entonces duele', async () => {
  const C = await js('colosos.js'); let r = 0, de = 0, n = 0, cae = false; while (!cae && n < 999) { const g = C.golpeColoso(3000, r, false, 30); r = g.rodilla; de += g.dano; cae = g.cae; n++; }
  assert.ok(n > 6 && n < 25, n + ' golpes'); assert.ok(de < 30 * n); assert.ok(C.golpeColoso(3000, 0, true, 30).dano > 45);
  const l = Array.from({ length: 8 }, (_, i) => C.ataqueColoso(i + 1, 5, 9, true)); for (const t of ['barrido', 'pisoton', 'lluvia']) assert.ok(l.includes(t), t); assert.ok(['salto', 'lluvia'].includes(C.ataqueColoso(1, 30, 9, false)));
});

test('Cripta: Urzog y la cámara del tesoro guardan un arma cada uno, también para quien ya pasó por allí', async () => {
  const W = await js('arsenal.js'), S = await js('estado.js'), p = S.crearPartida(); assert.deepStrictEqual(W.debeCripta(p, false), []); p.cripta.urzog = true; assert.deepStrictEqual(W.debeCripta(p, true), ['carmesi', 'cristal']);
  for (const t of W.debeCripta(p, true)) W.conseguir(p, t); assert.deepStrictEqual(W.debeCripta(p, true), []); assert.ok(W.armaDeGrado(p, 'A'));
});
