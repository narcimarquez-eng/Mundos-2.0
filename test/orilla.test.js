// Orilla del mar (js/orilla.js): el mapa de hondura coincide con el relieve y los shaders del agua lo llevan
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = m => import(pathToFileURL(path.join(__dirname, '..', 'js', m)).href);

test('el mapa de hondura es nivel menos terreno, y se rehace soltando el anterior', async () => {
  const THREE = await import('three'), O = await cargar('orilla.js'), e = E.crearVacio({ tam: 64, res: 33 });
  e.terreno.agua.activa = true; e.terreno.agua.nivel = 2;
  e.terreno.alturas.fill(1); e.terreno.alturas[5] = 6; e.terreno.alturas[7] = -4;
  const u = O.uniformesFondo(), viejo = u.uFondo.value; let suelto = 0;
  viejo.addEventListener('dispose', () => suelto++);
  O.ponerFondo(u, e);
  const d = [...u.uFondo.value.image.data].map(v => THREE.DataUtils.fromHalfFloat(v));
  assert.strictEqual(suelto, 1);
  assert.strictEqual(u.uFondo.value.image.width, e.terreno.res);
  assert.deepStrictEqual([d[0], d[5], d[7]], [1, -4, 6]);
  assert.deepStrictEqual(u.uFondoRect.value.toArray().slice(0, 3), [-e.terreno.tam / 2, -e.terreno.tam / 2, e.terreno.tam]);
});

test('los trozos de GLSL cuadran: llaves cerradas y el vaivén delante de las olas', async () => {
  const O = await cargar('orilla.js');
  for (const g of [O.GLSL_FONDO, O.GLSL_OLAS]) assert.strictEqual(g.split('{').length, g.split('}').length);
  const corte = O.GLSL_OLAS.indexOf('// x: espuma'); // js/agua.js usa solo lo de antes en el vértice
  assert.ok(corte > O.GLSL_OLAS.indexOf('float vaivenOrilla') && corte < O.GLSL_OLAS.indexOf('vec2 olasPlaya'));
});
