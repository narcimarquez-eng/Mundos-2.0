const test = require('node:test'), assert = require('node:assert');

// Un mundo de mentira: cada objeto suma sus triángulos al dibujarse
function mundo() {
  const scene = { name: '' }, g = n => ({ name: n, parent: scene });
  const E = { gTerreno: g(''), gCaminos: g(''), objetos: new Map(), esc: { elementos: [{ id: 'a', tipo: 'pueblo' }] } };
  const casa = { parent: scene, name: 'casa', tri: 77, geo: { index: { count: 3 } } }; E.objetos.set('a', casa);
  const objs = [{ parent: E.gTerreno, tri: 10 }, { parent: casa, tri: 500 }, { parent: scene, tri: 5, name: 'nubes' }, { parent: scene, renderOrder: -900, tri: 2, name: 'x' }];
  const pantalla = { parent: null, tri: 1 };
  for (const o of [...objs, pantalla]) o.geo = { index: { count: o.tri * 3 } };
  E.post = { bloomPass: { enabled: true }, ssaoPass: { enabled: false } };
  const renderer = { info: { render: { triangles: 0 } }, getContext: () => ({ getExtension: () => null, RENDERER: 1, getParameter: () => 'ANGLE (Mali-G57)' }), dibujados: [],
    renderBufferDirect(c, s, ge, m, o) { this.info.render.triangles += o.tri; this.dibujados.push(o); } };
  const original = renderer.renderBufferDirect;
  return { m: { scene, escena: E, renderer }, original, pinta: () => { renderer.dibujados = []; for (const o of [...objs, pantalla]) renderer.renderBufferDirect(0, scene, o.geo, 0, o, 0); renderer.renderBufferDirect(0, null, casa.geo, 0, casa, 0); return renderer.dibujados.map(o => o.tri); } };
}

test('la prueba gráfica añade el mundo por partes y dice con cuál se cayó', async () => {
  const { PruebaGrafica, nombreGrafica } = await import('../js/diagnostico-grafico.js');
  const { m, original, pinta } = mundo(), pasos = []; let texto = '';
  assert.equal(nombreGrafica(m.renderer), 'Mali-G57');
  const p = new PruebaGrafica(m, { segundos: 0, final: 0, alPaso: q => pasos.push(q.grupo), alAcabar: (t, ok, g) => { texto = t + ' ' + g; } });
  assert.deepEqual(pinta(), [], 'mientras cuenta no dibuja nada');
  for (let i = 0; i < 3; i++) { p.actualizar(); pinta(); }
  assert.deepEqual(p.orden, ['lo que hizo la carga', 'la pantalla vacía', 'cielo', 'suelo', 'nubes', 'pueblo', 'sombras', 'resplandor (bloom)']);
  assert.equal(m.dibujar, false, 'primero espera sin dibujar'); assert.equal(m.escena.post.bloomPass.enabled, false);
  const hasta = n => { for (let i = 0; pasos.length < n && i < 60; i++) { p.actualizar(); pinta(); } return pinta(); };
  assert.deepEqual(hasta(2), [1], 'solo la pantalla'); assert.equal(m.dibujar, true);
  assert.deepEqual(hasta(3), [2, 1]);
  assert.deepEqual(hasta(6), [10, 500, 5, 2, 1], 'aún sin sombras');
  assert.deepEqual(hasta(7), [10, 500, 5, 2, 1, 77]);
  p.perdido();
  assert.match(texto, /después de añadir «sombras» \(paso 7 de 8\)/); assert.match(texto, /Mali-G57/);
  assert.equal(m.renderer.renderBufferDirect, original, 'se deja el renderer como estaba'); assert.equal(m.escena.post.bloomPass.enabled, true);
  texto = ''; p.perdido(); p.actualizar(); assert.equal(texto, '', 'acaba una sola vez');
});

test('si la gráfica muere durante la carga, no culpa a ninguna pieza', async () => {
  const { PruebaGrafica } = await import('../js/diagnostico-grafico.js');
  const { m, pinta } = mundo(); let texto = '', muerta = false;
  m.renderer.getContext = () => ({ getParameter: () => null, isContextLost: () => muerta, getExtension: () => null, bindFramebuffer() {}, createFramebuffer: () => 1, createRenderbuffer: () => 1, bindRenderbuffer() {}, renderbufferStorage() {}, framebufferRenderbuffer() {}, isEnabled: () => false, colorMask() {}, clearBufferfv(a, b, c) { this.v = Math.round(c[0] * 255); }, readPixels(x, y, w, h, f, t, p) { p[0] = this.v; } });
  const p = new PruebaGrafica(m, { alAcabar: t => { texto = t; } });
  for (let i = 0; i < 4; i++) { pinta(); p.actualizar(); }
  muerta = true; p.actualizar(); assert.match(texto, /por lo que hizo la carga/);
});

test('si aguanta con todo a la vista, también lo dice', async () => {
  const { PruebaGrafica } = await import('../js/diagnostico-grafico.js');
  const { m, pinta } = mundo(); let texto = '';
  const p = new PruebaGrafica(m, { segundos: 0, final: 0, alAcabar: t => { texto = t; } });
  for (let i = 0; !texto && i < 60; i++) { pinta(); p.actualizar(); }
  assert.match(texto, /No se ha caído/);
});
