// Colinas y montañas que cierran el mapa (js/montes-borde.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = () => { global.window = global.window || {}; window.Escenario = E; return import(pathToFileURL(path.join(__dirname, '..', 'js', 'montes-borde.js')).href); };
const mundo = (bordes, alturaDe) => {
  const e = E.crearVacio({ tam: 256, res: 65 }), t = e.terreno, p = E.paso(e);
  for (let j = 0; j < 65; j++) for (let i = 0; i < 65; i++) t.alturas[j * 65 + i] = alturaDe(-128 + i * p, -128 + j * p);
  t.bordes = bordes; return e;
};

test('la ladera nace a la altura del borde y cierra el mapa por todos lados', async () => {
  const { relieveMontes } = await cargar();
  for (const bordes of ['colinas', 'montanas']) {
    const e = mundo(bordes, (x, z) => 6 + Math.sin(x / 20) * 2 + Math.cos(z / 25) * 2); e.terreno.agua.activa = false;
    const R = relieveMontes(E, e);
    for (let g = 0; g < 360; g += 5) {
      const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180), k = 128 / Math.max(Math.abs(c), Math.abs(s));
      const h0 = E.alturaEn(e, c * k, s * k);
      assert.ok(Math.abs(R.altura(c * k * 1.0001, s * k * 1.0001) - h0) < 0.15, bordes + ' escalón en ' + g);
      let alto = -Infinity; for (let d = 10; d < R.ancho; d += 10) alto = Math.max(alto, R.altura(c * (k + d), s * (k + d)) - h0);
      assert.ok(alto > R.alto * 0.45, `${bordes}: hueco en ${g} (${alto.toFixed(1)} m)`);
    }
  }
});

test('donde el borde está bajo el agua sigue el mar, con la sierra al fondo', async () => {
  const { relieveMontes } = await cargar(), e = mundo('montanas', x => (x > 40 ? -6 : 8));
  Object.assign(e.terreno.agua, { activa: true, nivel: 0 });
  const R = relieveMontes(E, e);
  assert.ok(R.hayMar && R.haySeco);
  for (const d of [5, 30, 80]) { assert.ok(R.altura(128 + d, 0) < -0.5, 'mar a ' + d); assert.ok(R.altura(-128 - d, 0) > 8, 'ladera a ' + d); }
  let fondo = -Infinity; for (let d = 150; d < R.ancho; d += 5) fondo = Math.max(fondo, R.altura(128 + d, 0));
  assert.ok(fondo > 15, 'otra orilla ' + fondo);
});

test('los árboles van en la ladera, fuera del mapa, sin pisar agua ni roca, y se pueden quitar', async () => {
  const { relieveMontes, sitiosLadera, ARBOLES_LADERA } = await cargar(), e = mundo('colinas', x => (x > 40 ? -6 : 8));
  Object.assign(e.terreno.agua, { activa: true, nivel: 0 });
  const R = relieveMontes(E, e), a = sitiosLadera(E, e, R, R.altura, 'media');
  assert.ok(a.length > 40 && a.length <= ARBOLES_LADERA.tope.media, 'árboles: ' + a.length);
  for (const q of a) { assert.ok(Math.max(Math.abs(q.x), Math.abs(q.z)) > 132); assert.ok(q.y > 0.5); assert.ok(Math.abs(q.y - R.altura(q.x, q.z)) < 0.6); }
  assert.deepStrictEqual(sitiosLadera(E, e, R, R.altura, 'media'), a);
  e.terreno.arbolesBorde = 0; assert.strictEqual(sitiosLadera(E, e, R, R.altura, 'media').length, 0);
});
