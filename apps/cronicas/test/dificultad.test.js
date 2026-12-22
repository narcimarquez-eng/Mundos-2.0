// Dificultad (apps/cronicas/js/dificultad.js): orden de los niveles y preferencia guardada.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
test('tres niveles ordenados; lo desconocido o sin almacén es Aventura', async () => {
  const D = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'dificultad.js')).href), { historia: h, aventura: a, leyenda: l } = D.DIFICULTADES;
  assert.ok(h.dano < a.dano && a.dano < l.dano && h.vida < a.vida && a.vida < l.vida && l.ecos > a.ecos); assert.deepStrictEqual([a.dano, a.vida, a.ecos], [1, 1, 1]);
  const m = new Map(), s = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.strictEqual(D.leerDificultad(s), 'aventura'); D.guardarDificultad('leyenda', s); assert.strictEqual(D.leerDificultad(s), 'leyenda');
  D.guardarDificultad('x', s); assert.strictEqual(D.leerDificultad(s), 'aventura'); assert.strictEqual(D.leerDificultad({ getItem() { throw new Error(); } }), 'aventura');
});
