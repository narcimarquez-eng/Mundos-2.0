// Lo que se le cuenta al jugador de cada botón y cada habilidad (apps/cronicas/js/ayuda.js)
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('cada habilidad explica lo que hace de verdad, con sus números', async () => {
  const Y = await js('ayuda.js'), H = await js('habilidades.js'), S = await js('estado.js'), j = S.crearEstadoJugador(null, 'arquera');
  for (const h of Object.values(H.HABILIDADES).flat()) {
    const l = Y.efectos(h, j), t = l.map(x => x[1]).join(' | '); assert.ok(Y.CONSEJO[h.id], h.id); assert.ok(!/undefined|NaN/.test(t), h.id + ': ' + t);
    assert.strictEqual(/Ralentiza/.test(t), !!h.frio, h.id); assert.strictEqual(/Prende fuego/.test(t), !!h.quema, h.id); assert.strictEqual(/nadie te puede dar/.test(t), !!h.esquiva, h.id); assert.match(t, /de daño/); assert.match(t, /Vuelve en \d/);
  }
  assert.deepStrictEqual(Object.keys(Y.CONSEJO).sort(), Object.values(H.HABILIDADES).flat().map(h => h.id).sort());
  const g = Y.efectos(H.HABILIDADES.arco[0], j).map(x => x[1]).join(' '); assert.match(g, /Hace 40 de daño/); assert.match(g, /4 segundos: se mueven y atacan al 45 %/);
  const mas = S.crearEstadoJugador({ mejoras: { filo: 5 } }, 'arquera'); assert.match(Y.efectos(H.HABILIDADES.arco[0], mas)[0][1], new RegExp(`Hace ${Math.round(S.danoHabilidad(mas, 40))} `), 'con las mejoras, el número sube');
});

test('todos los botones de la pantalla están explicados, con cualquier héroe', async () => {
  const fs = require('node:fs'), Y = await js('ayuda.js'), S = await js('estado.js'), O = await js('origenes.js'), tactil = fs.readFileSync(path.join(__dirname, '..', 'js', 'tactil.js'), 'utf8');
  for (const k of Object.keys(O.ORIGENES)) for (const t of [true, false]) {
    const j = S.crearEstadoJugador(null, k), html = Y.htmlAyuda({ j, tactil: t, n: 1, como: O.COMO_SE_APRENDE }); assert.ok(!/undefined|NaN/.test(html + Y.htmlBasico(j, t)), k);
    assert.strictEqual((html.match(/av-cerrada/g) || []).length, 2); for (const q of O.COMO_SE_APRENDE.slice(1)) assert.ok(html.includes(q));
    if (t) for (const [, acc, ico] of tactil.matchAll(/acc: '(\w+)', ico: '([^']+)'/g)) if (!/^hab|golpe/.test(acc)) assert.ok(html.includes(`<i class="av-ic">${ico}</i>`), `falta el botón ${acc}`);
  }
});
