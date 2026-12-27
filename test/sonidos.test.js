// Sonidos sintetizados (js/sonidos-sintesis.js) y cómo se oyen según el sitio (js/sonido-lugares.js)
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);
const nivel = (d, a = 0, b = d.length) => { let s = 0; for (let i = a; i < b; i++) s += d[i] * d[i]; return Math.sqrt(s / (b - a)); };

test('bucles y golpes: sin cortes, sin saturar y siempre iguales con la misma semilla', async () => {
  const { sintetizar } = await cargar('sonidos-sintesis.js'), sr = 12000;
  for (const k of ['agua', 'cascada', 'fuego', 'gentio', 'grillos', 'pajaros', 'martillo', 'campana']) {
    const d = sintetizar(k, { sr }), e = sintetizar(k, { sr }); assert.deepStrictEqual(d, e, k);
    assert.ok(d.every(v => Number.isFinite(v) && Math.abs(v) <= 1), k); assert.ok(nivel(d) > 0.04, k + ' ' + nivel(d));
    if (k === 'martillo' || k === 'campana') assert.ok(Math.abs(d[0]) < 0.01 && Math.abs(d[d.length - 1]) < 0.01 && nivel(d, 0, 1000) > 3 * nivel(d, d.length - 1000), k);
  }
  assert.throws(() => sintetizar('nada'));
});

test('voz: sigue el ritmo del texto, con timbre en toda la frase y el tono pedido', async () => {
  const { sintetizarVoz, sonidosDe } = await cargar('sonidos-sintesis.js'), sr = 24000;
  assert.strictEqual(sonidosDe('que guiso').filter(q => q.c === 'v').length, 3); // la u de «que» y «gui» no suena
  assert.strictEqual(sonidosDe('¡Hola!').at(-2).fin, '!');
  const corta = sintetizarVoz('Hola.', { sr }), larga = sintetizarVoz('Hola. Cuánto tiempo sin verte por aquí, amigo.', { sr }); assert.ok(larga.length > corta.length * 3);
  assert.ok(sintetizarVoz('la '.repeat(300), { sr }).length <= 7.2 * sr); assert.ok(sintetizarVoz('', { sr }).every(v => v === 0));
  // periodo por autocorrelación, en las dos frases (también tras la pausa)
  const periodo = (d, i0) => { let m = 0, p = 0; for (let l = 80; l < 400; l++) { let s = 0; for (let i = i0; i < i0 + 1200; i++) s += d[i] * d[i + l]; if (s > m) { m = s; p = l; } } return sr / p; };
  for (const tono of [100, 200]) {
    const d = sintetizarVoz('aaaaaaaa. aaaaaaaa.', { sr, tono }), n = d.length;
    for (const i0 of [Math.floor(n * 0.2), Math.floor(n * 0.62)]) { const f = periodo(d, i0); assert.ok(f > tono * 0.8 && f < tono * 1.35, tono + ' → ' + f); }
  }
});

test('de lejos se oye menos y más apagado, y cada cosa por su lado', async () => {
  const { comoSeOye } = await cargar('sonido-lugares.js'), yo = { x: 0, z: 0, rumbo: 0 }; // mira a +z: el oeste (-x) le queda a la derecha
  const a = comoSeOye(yo, 0, 5, 40), b = comoSeOye(yo, 0, 25, 40); assert.ok(a.fuerza > b.fuerza && b.fuerza > 0 && a.brillo > b.brillo); assert.strictEqual(comoSeOye(yo, 0, 41, 40).fuerza, 0);
  assert.ok(comoSeOye(yo, -10, 0, 40).lado > 0.7 && comoSeOye(yo, 10, 0, 40).lado < -0.7 && Math.abs(a.lado) < 1e-9);
  assert.ok(comoSeOye({ x: 0, z: 0, rumbo: Math.PI }, 10, 0, 40).lado > 0.7); // mirando al norte, el este queda a la derecha
  assert.deepStrictEqual(comoSeOye(yo), { fuerza: 1, lado: 0, brillo: 12000 });
});

test('martillo: sube, cae y golpea abajo', async () => {
  const { golpeMartillo } = await cargar('habitantes.js'); assert.ok(golpeMartillo(0.58).k > 0.99 && golpeMartillo(0.72).k < 0.01 && golpeMartillo(0).k === 0 && golpeMartillo(0.4).brazo < golpeMartillo(0.8).brazo);
});
