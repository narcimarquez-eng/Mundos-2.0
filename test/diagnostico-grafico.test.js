const test = require('node:test'), assert = require('node:assert');

// Un mundo de mentira: cada objeto suma sus triángulos al dibujarse
function mundo() {
  const scene = { name: '' }, g = n => ({ name: n, parent: scene });
  const E = { gTerreno: g(''), gCaminos: g(''), objetos: new Map(), esc: { elementos: [{ id: 'a', tipo: 'pueblo' }] } };
  const casa = { parent: scene, name: 'casa' }; E.objetos.set('a', casa);
  const objs = [{ parent: E.gTerreno, tri: 10 }, { parent: casa, tri: 500 }, { parent: scene, tri: 5, name: 'nubes' }, { parent: scene, renderOrder: -900, tri: 2, name: 'x' }];
  const pantalla = { parent: null, tri: 1 };
  const renderer = { info: { render: { triangles: 0 } }, getContext: () => ({ getExtension: () => null, RENDERER: 1, getParameter: () => 'ANGLE (Mali-G57)' }), dibujados: [],
    renderBufferDirect(c, s, ge, m, o) { this.info.render.triangles += o.tri; this.dibujados.push(o); } };
  const original = renderer.renderBufferDirect;
  return { m: { scene, escena: E, renderer }, original, pinta: () => { renderer.dibujados = []; for (const o of [...objs, pantalla]) renderer.renderBufferDirect(0, 0, 0, 0, o, 0); return renderer.dibujados.map(o => o.tri); } };
}

test('la prueba gráfica añade el mundo por partes y dice con cuál se cayó', async () => {
  const { PruebaGrafica, nombreGrafica } = await import('../js/diagnostico-grafico.js');
  const { m, original, pinta } = mundo(), pasos = []; let texto = '';
  assert.equal(nombreGrafica(m.renderer), 'Mali-G57');
  const p = new PruebaGrafica(m, { segundos: 0, final: 0, alPaso: q => pasos.push(q.grupo), alAcabar: t => { texto = t; } });
  for (let i = 0; i < 3; i++) { pinta(); p.actualizar(); }
  assert.deepEqual(p.orden, ['cielo', 'suelo', 'nubes', 'pueblo'], 'cielo y suelo primero y el resto de menos a más');
  assert.deepEqual(pinta(), [2, 1], 'al principio, solo el cielo y los efectos de pantalla');
  for (let i = 0; pasos.length < 4 && i < 40; i++) { p.actualizar(); pinta(); }
  assert.deepEqual(pasos, p.orden); assert.equal(pinta().length, 5);
  p.perdido();
  assert.match(texto, /después de añadir «pueblo» \(paso 4 de 4\)/); assert.match(texto, /Mali-G57/);
  assert.equal(m.renderer.renderBufferDirect, original, 'se deja el renderer como estaba');
  texto = ''; p.perdido(); p.actualizar(); assert.equal(texto, '', 'acaba una sola vez');
});

test('si aguanta con todo a la vista, también lo dice', async () => {
  const { PruebaGrafica } = await import('../js/diagnostico-grafico.js');
  const { m, pinta } = mundo(); let texto = '';
  const p = new PruebaGrafica(m, { segundos: 0, final: 0, alAcabar: t => { texto = t; } });
  for (let i = 0; !texto && i < 60; i++) { pinta(); p.actualizar(); }
  assert.match(texto, /No se ha caído/);
});
