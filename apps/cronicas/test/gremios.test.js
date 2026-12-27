// Gremios, armaduras por grado, bestiario y viaje entre mapas (lógica pura): node --test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const RAIZ = path.join(__dirname, '..'), js = f => import(pathToFileURL(path.join(RAIZ, 'js', f)).href), existe = url => fs.existsSync(new URL(url));

test('armaduras: el grado se gana por orden, protege a toda la clase y el conjunto solo cambia aspecto y arma', async () => {
  const A = await js('armaduras.js'), S = await js('estado.js'), p = S.crearPartida();
  assert.strictEqual(A.gradoDe(p, 'pesada'), null); assert.match(A.faltaForja(p, 'pesada', 3, 3), /Alístate/);
  const antes = S.crearEstadoJugador(p, 'draconico');
  A.alistar(p, 'pesada'); assert.strictEqual(A.gradoDe(p, 'pesada'), 'D'); assert.ok(!A.alistar(p, 'pesada'));
  assert.ok(!A.vestir(p, 'draconico', 'fenix'), 'grado A sin tenerlo'); assert.ok(!A.vestir(p, 'draconico', 'lobo'), 'de otro gremio');
  assert.ok(A.vestir(p, 'draconico', 'centinela')); assert.strictEqual(A.modeloDe(p, 'draconico'), 'conjunto_centinela'); assert.strictEqual(A.modeloDe(p, 'arquera'), 'arquera');
  for (const [g, hechos, jefes] of [['C', 1, 0], ['B', 2, 0], ['A', 3, 1], ['SR', 3, 3]]) {
    const f = A.FORJA[g]; p.ecos = f.ecos; p.materiales.hierro = f.piezas;
    if (g === 'C') { assert.match(A.faltaForja(p, 'pesada', 1, 0), /Sierra Callada/); assert.strictEqual(A.faltaForja(p, 'pesada', 2, 0), null, 'quien iba más allá no lo necesita'); p.nieve.jefe = true; }
    if (g === 'B') { assert.match(A.faltaForja(p, 'pesada', 2, 0), /Arenas de Nahir/); assert.strictEqual(A.faltaForja(p, 'pesada', 3, 0), null, 'quien iba más allá no lo necesita'); p.desierto.jefe = true; }
    if (g === 'A') { assert.match(A.faltaForja(p, 'pesada', 3, 0), /Fragua Honda/); p.volcan.jefe = true; }
    if (g === 'SR') { assert.match(A.faltaForja(p, 'pesada', 3, 3), /los Doce/); p.jefeDerrotado = true; assert.strictEqual(A.faltaForja(p, 'pesada', 3, 3), null, 'quien ya acabó la historia y venció a los tres señores'); p.jefeDerrotado = false; p.corro.jefe = true; }
    assert.ok(A.faltaForja(p, 'pesada', hechos - 1, jefes)); assert.strictEqual(A.forjar(p, 'pesada', hechos, jefes), g); assert.strictEqual(p.ecos + p.materiales.hierro, 0);
  }
  assert.strictEqual(A.siguienteGrado(p, 'pesada'), null); assert.strictEqual(p.viste.draconico, 'dragon', 'lo recién forjado se lleva puesto');
  const j = S.crearEstadoJugador(p, 'draconico'); assert.ok(j.armadura < antes.armadura && j.vidaMax > antes.vidaMax);
  A.vestir(p, 'draconico', 'fenix'); assert.ok(S.crearEstadoJugador(p, 'draconico').ritmo < 1, 'el mandoble es lento');
  const q = S.deserializarPartida(S.serializarPartida(p, null, null)); assert.deepStrictEqual([q.armaduras, q.viste, q.materiales], [p.armaduras, p.viste, p.materiales]);
  q.armaduras.pesada = 1; assert.strictEqual(S.deserializarPartida(S.serializarPartida(q, null, null)).viste.draconico, undefined, 'no se conserva lo que ya no se puede llevar');
});

test('armaduras: se empieza con ropa humilde; la de leyenda se gana, y las partidas de antes no pierden aspecto', async () => {
  const A = await js('armaduras.js'), S = await js('estado.js'), P = await js('personajes.js'), p = S.crearPartida();
  for (const h of Object.keys(P.PERSONAJES)) { assert.ok(existe(A.fotoConjunto(A.ROPA[h].foto)), h); assert.strictEqual(A.vestido(p, h), null); assert.ok(!A.vestir(p, h, A.leyendaDe(h)), h + ' de gala sin ganárselo'); assert.strictEqual(A.CONJUNTOS[A.conjuntosDe(h)[0]].grado, 'D'); assert.strictEqual(A.CONJUNTOS[A.conjuntosDe(h)[0]].arma, A.ROPA[h].arma, h + ': la primera armadura no le cambia el arma'); }
  A.alistar(p, 'ligera'); assert.deepStrictEqual(p.viste, { arquera: 'lobo', sombra: 'corsario' }, 'todo el gremio estrena armadura');
  const lee = o => { const d = JSON.parse(S.serializarPartida(p, null, null)); delete d.ropa; return S.deserializarPartida(JSON.stringify({ ...d, viste: {}, ...o })).viste; };
  assert.deepStrictEqual(lee({ armaduras: { ligera: 4, pesada: 1 } }), { arquera: 'alba', sombra: 'corsario', draconico: 'centinela' });
  assert.deepStrictEqual(lee({ armaduras: { ligera: 4 }, ropa: 1 }), {}, 'quien elige su ropa, se la queda');
});

test('armaduras: cada conjunto tiene su modelo, su foto y su arma, y cada clase, algo de todos los grados', async () => {
  const A = await js('armaduras.js'), P = await js('personajes.js'), M = A.modelosConjuntos();
  for (const [id, c] of Object.entries(A.CONJUNTOS)) { assert.ok(A.ARMAS[c.arma], id); assert.ok(existe(A.fotoConjunto(id)), 'foto ' + id); if (c.de) assert.ok(P.PERSONAJES[c.de]); assert.ok(existe(M['conjunto_' + id].url), 'modelo ' + id); }
  for (const c of Object.keys(A.CLASES)) for (const g of A.GRADOS) assert.ok(Object.values(A.CONJUNTOS).some(k => k.clase === c && k.grado === g), c + ' ' + g);
  for (const h of Object.keys(P.PERSONAJES)) {
    assert.ok(A.CLASES[A.claseDe(h)].heroes.includes(h), h + ' sin gremio');
    // cada héroe, algo que ponerse en todos los grados, siempre con una de sus armas
    for (const g of A.GRADOS) assert.ok(A.conjuntosDe(h).some(id => A.CONJUNTOS[id].grado === g), h + ' sin nada de grado ' + g);
    for (const id of A.conjuntosDe(h)) assert.ok(A.ARMAS_DE[h].includes(A.CONJUNTOS[id].arma), h + ' con ' + id);
  }
});

test('gremios: tres contratos por aldea, y con los tres señores vencidos se abre el SR', async () => {
  const G = await js('gremios.js'), A = await js('armaduras.js'), S = await js('estado.js'), p = S.crearPartida(); p.libre = true; p.nieve.jefe = p.nieve.contada = p.desierto.jefe = p.desierto.contada = p.volcan.jefe = p.volcan.contada = p.corro.jefe = p.corro.contada = true;
  assert.match(G.pasoValle(p, 'arquera').texto, /Leandra/); assert.match(G.pasoValle(p, 'vitral').texto, /Isaura/);
  for (const c of Object.keys(G.GREMIOS)) {
    assert.strictEqual(G.hablarMaestro(p, c).que, 'alista');
    for (let i = 0; i < 3; i++) {
      const k = G.contratoDe(p, c); if (i) assert.strictEqual(G.hablarMaestro(p, c).que, 'contrato');
      assert.strictEqual(G.hablarMaestro(p, c).que, 'espera'); assert.deepStrictEqual(G.avanzarContratos(p, 'nadie'), []);
      for (let n = 0; n < k.pide.n; n++) assert.strictEqual(G.avanzarContratos(p, k.pide.tipo)[0].listo, n === k.pide.n - 1);
      assert.ok(G.cumplido(p, c)); assert.strictEqual(G.avanzarContratos(p, k.pide.tipo).length, 0);
      const e = p.ecos; assert.strictEqual(G.hablarMaestro(p, c).que, 'cobra'); assert.strictEqual(p.ecos, e + k.ecos);
    }
    assert.strictEqual(G.hablarMaestro(p, c).que, 'fin');
  }
  assert.strictEqual(G.jefesVencidos(p), 3); assert.strictEqual(G.pasoValle(p, 'vitral'), null);
  p.armaduras.mago = 4; p.libre = false; Object.assign(p, { ecos: 9999 }); p.materiales.eter = 99; assert.strictEqual(A.forjar(p, 'mago', 3, 3), 'SR');
  assert.deepStrictEqual(S.deserializarPartida(S.serializarPartida(p, null, null)).gremios, p.gremios);
});

test('gremios: el segundo y el tercer contrato llegan con la historia, y antes del grado C, la nieve, y del B, la arena', async () => {
  const G = await js('gremios.js'), A = await js('armaduras.js'), S = await js('estado.js'), W = await js('arsenal.js'), R = await js('regiones.js'), p = S.crearPartida(), c = 'ligera', va = g => G.pasoValle(p, 'arquera', g);
  const cumple = () => { const { pide } = G.contratoDe(p, c); for (let n = 0; n < pide.n; n++) G.avanzarContratos(p, pide.tipo); return G.hablarMaestro(p, c).que; };
  p.sellos.bosque = true; G.hablarMaestro(p, c); assert.strictEqual(cumple(), 'cobra');
  assert.strictEqual(G.hablarMaestro(p, c).que, 'paciencia'); assert.ok(!p.gremios.ligera.activo);
  p.sellos.cascada = true; assert.strictEqual(va('C').va, 'maestro'); assert.strictEqual(G.hablarMaestro(p, c).que, 'leccion'); assert.ok(p.nieve.pedida); assert.strictEqual(va('C').va, 'nieve');
  p.nieve.jefe = true; assert.strictEqual(va('C').va, 'maestro'); const e = p.ecos; assert.strictEqual(G.hablarMaestro(p, c).que, 'aprendido'); assert.ok(p.ecos > e && p.nieve.contada);
  p.ecos = 0; assert.match(va('C').texto, /arma de grado C/); assert.ok(R.MAPAS.gremios.sitios[va('C').va]); p.arsenal.trofeos.colmillos = 22; assert.match(va('C').texto, /Para forjar el grado C/); p.ecos = 120; assert.match(va('C').texto, /armas del Lobo/); assert.ok(W.forjarArma(p, 'lobo')); assert.strictEqual(p.ecos, 0); assert.match(va('C').texto, /Para forjar el grado C: te faltan .* ecos/); p.ecos = 150; p.materiales.cuero = 6; assert.strictEqual(va('C').va, 'armero'); assert.strictEqual(A.forjar(p, c, 1, 0), 'C'); assert.strictEqual(p.viste.arquera, 'vibora'); assert.strictEqual(p.viste.sombra, 'escorpion');
  assert.strictEqual(G.hablarMaestro(p, c).que, 'paciencia'); p.sellos.bastion = true; assert.strictEqual(G.hablarMaestro(p, c).que, 'contrato'); assert.strictEqual(cumple(), 'cobra');
  assert.strictEqual(va('B').va, 'maestro'); const r = G.hablarMaestro(p, c); assert.deepStrictEqual([r.que, r.leccion.id], ['leccion', 'desierto']); assert.ok(p.desierto.pedida); assert.strictEqual(va('B').va, 'desierto'); assert.notStrictEqual(A.forjar(p, c, 2, 0), 'B');
  p.desierto.jefe = true; assert.strictEqual(va('B').va, 'maestro'); assert.strictEqual(G.hablarMaestro(p, c).que, 'aprendido'); assert.strictEqual(p.armaduras[c], 2); p.ecos = 9999; p.materiales.cuero = 99; assert.match(va('B').texto, /arma de grado B/); W.caeColoso(p, 'mammorak'); assert.strictEqual(va('B').va, 'armero'); assert.strictEqual(A.forjar(p, c, 2, 0), 'B');
  assert.strictEqual(G.hablarMaestro(p, c).que, 'paciencia'); p.cripta.jefe = true; assert.strictEqual(G.hablarMaestro(p, c).que, 'contrato');
});

test('gremios: cada señor vencido da su secreto, y cada secreto ayuda contra el Guardián Colosal', async () => {
  const G = await js('gremios.js'), S = await js('estado.js'), p = S.crearPartida(), hechos = c => { p.gremios[c] = { hechos: 2, activo: true, n: 1 }; p.armaduras[c] = 1; return G.hablarMaestro(p, c); };
  assert.deepStrictEqual(G.ayudas(p), { dano: 1, aviso: 1, enlaces: 3 });
  assert.ok(hechos('pesada').secreto); assert.ok(G.ayudas(p).dano > 1 && G.ayudas(p).enlaces === 3); assert.ok(hechos('ligera').secreto); assert.ok(G.ayudas(p).aviso > 1);
  p.jefeDerrotado = true; assert.strictEqual(hechos('mago').secreto, null, 'con el Guardián vencido ya no hace falta'); assert.strictEqual(G.ayudas(p).enlaces, 2); assert.strictEqual(G.secretos(p).length, 3);
  assert.strictEqual(S.deserializarPartida(S.serializarPartida({ ...p, verCap: 5 })).verCap, 5); assert.strictEqual(S.deserializarPartida(S.serializarPartida({ ...p, verCap: 'x' })).verCap, null);
});

test('mapas: cada uno guarda lo suyo, y las partidas de antes están en el reino', async () => {
  const R = await js('regiones.js'), S = await js('estado.js'), p = S.crearPartida();
  Object.assign(p, { hogueras: ['hoguera_aldea'], ultimaHoguera: 'hoguera_aldea', regiones: ['valle'], marca: { x: 1, z: 2 } });
  assert.ok(R.cambiarMundo(p, 'gremios', { x: 5, z: 6 })); assert.ok(!R.cambiarMundo(p, 'gremios') && !R.cambiarMundo(p, 'nada'));
  assert.deepStrictEqual([p.lugar, p.pos, p.hogueras, p.marca, p.regiones], ['gremios', null, [], null, []]);
  p.hogueras.push('hoguera_cruce');
  const q = S.deserializarPartida(S.serializarPartida(p, null, { x: 9, z: 9 })); assert.strictEqual(q.lugar, 'gremios');
  R.cambiarMundo(q, 'reino', { x: 0, z: 70 });
  assert.deepStrictEqual([q.lugar, q.pos, q.hogueras, q.ultimaHoguera, q.marca, q.regiones], ['reino', { x: 5, z: 6 }, ['hoguera_aldea'], 'hoguera_aldea', { x: 1, z: 2 }, ['valle']]);
  assert.deepStrictEqual(q.sitios.gremios.hogueras, ['hoguera_cruce']);
  const v = JSON.parse(S.serializarPartida(S.crearPartida(), null, null)); delete v.lugar; delete v.sitios; delete v.gremios; delete v.armaduras; delete v.materiales; delete v.viste;
  const w = S.deserializarPartida(JSON.stringify(v)); assert.strictEqual(w.lugar, 'reino'); assert.strictEqual(w.gremios.pesada.hechos, 0); assert.strictEqual(w.materiales.hierro, 0);
});

test('mapas: lo que nombran los datos existe en su Blueprint, en el bestiario y en disco', async () => {
  const { MAPAS, zonaDe } = await js('regiones.js'), { BESTIAS } = await js('bestiario.js'), { GREMIOS } = await js('gremios.js'), { MATERIALES, CONJUNTOS } = await js('armaduras.js'), K = await import(pathToFileURL(path.join(RAIZ, '..', '..', 'js', 'enemigos-kit-datos.js')).href);
  const bp = f => new Set(JSON.parse(fs.readFileSync(path.join(RAIZ, 'js', f), 'utf8')).pois.map(q => q.id));
  const reino = bp('../mundo/cronicas-umbral-roto.blueprint.json'); for (const q of MAPAS.reino.puertas) assert.ok(reino.has(q.poi), q.poi);
  for (const [id, b] of Object.entries(BESTIAS)) { assert.ok(K.KIT[id], id); assert.ok(fs.existsSync(path.join(RAIZ, '..', '..', 'assets', 'models', 'enemigos', id + '.glb')), id); assert.ok(b.vida > 0 && b.dano > 0 && b.ecos > 0 && (MATERIALES[b.suelta[0]] || b.suelta[0] === 'propio'), id); }
  for (const [id, M] of Object.entries(MAPAS)) {
    if (id === 'reino') continue;
    const hay = bp(M.blueprint);
    for (const q of [...M.hogueras.map(h => h[0]), ...M.puertas.map(q => q.poi)]) assert.ok(hay.has(q), id + ' ' + q);
    for (const q of M.puertas) assert.ok(MAPAS[q.a]);
    for (const [t, x, z] of M.bestias) { assert.ok(BESTIAS[t], t); assert.ok(!(zonaDe(id, x, z) || {}).gremio, t + ' dentro de una aldea'); }
    for (const c of M.cofres) assert.ok((MATERIALES[c.material] || c.material === 'propio') && c.n > 0, c.id);
    for (const h of M.gente) { assert.ok(h.x != null || h.sitios.length, h.id); assert.ok(h.modelo || h.cuerpo || CONJUNTOS[h.viste], h.id); }
  }
  // cada contrato se puede cumplir: su enemigo ronda su sitio, y hay bastantes de una vez
  for (const [c, G] of Object.entries(GREMIOS)) {
    const M = MAPAS.gremios; assert.ok(M.gente.some(h => h.id === G.maestro.id && h.aldea === c && h.oficio === 'maestro')); assert.ok(M.gente.some(h => h.id === G.armero.id && h.oficio === 'armero'));
    for (const k of G.contratos) { const [x, z] = M.sitios[k.sitio], l = M.bestias.filter(b => b[0] === k.pide.tipo && Math.hypot(b[1] - x, b[2] - z) < 125); assert.ok(l.reduce((n, b) => n + b[3], 0) >= k.pide.n, k.nombre); }
  }
});
