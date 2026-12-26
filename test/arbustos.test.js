// Arbustos que salen solos (js/arbustos.js) y gramíneas (js/gramineas.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = f => { global.window = global.window || {}; window.Escenario = E; return import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href); };
const mundo = () => { const e = E.crearVacio({ tam: 256, res: 129 }); e.terreno.agua.activa = false; e.terreno.materiales.fill(1); e.terreno.hierbaAuto = 0.8; return e; };
async function sembrar(esc, extra) {
  const { Arbustos } = await cargar('arbustos.js');
  const a = new Arbustos({ calidad: 'media', pradera: Object.assign({ _bosques: [], _villas: [], _bosqueEn: () => null, _libre: () => true, _bordeCamino: () => 99 }, extra) });
  a.usar(esc); a._N = E.crearRuido(5); a._mirarEstorbos();
  const l = []; for (let x = -5; x < 5; x++) for (let z = -5; z < 5; z++) l.push(...a.sembrar(x, z));
  return l;
}

test('los arbustos salen siempre en el mismo sitio y se pueden quitar', async () => {
  const esc = mundo(), l = await sembrar(esc);
  assert.ok(l.length > 20, String(l.length)); assert.deepStrictEqual(await sembrar(esc), l);
  assert.ok(l.every(o => o.m.every(Number.isFinite)));
  esc.terreno.arbustos = 1; assert.ok((await sembrar(esc)).length > l.length);
  esc.terreno.arbustos = 0; assert.strictEqual((await sembrar(esc)).length, 0);
  delete esc.terreno.arbustos; esc.terreno.hierbaAuto = 0; assert.strictEqual((await sembrar(esc)).length, 0, 'en llano, solo con hierba');
  esc.terreno.hierbaAuto = 0.8; esc.terreno.bioma = 'desierto'; assert.strictEqual((await sembrar(esc)).length, 0);
});

test('se apartan de los caminos y de lo que hay en el mapa', async () => {
  const esc = mundo(), l = await sembrar(esc), o = l[0];
  assert.strictEqual((await sembrar(esc, { _bordeCamino: () => 0.5 })).length, 0);
  esc.elementos.push({ id: 'c', tipo: 'cofre_tesoro', x: o.x, z: o.z, escala: 1, props: {} });
  const m = await sembrar(esc);
  assert.ok(m.length < l.length && m.every(q => Math.hypot(q.x - o.x, q.z - o.z) > 2));
});

test('arbustos y gramíneas son ligeros, sobre todo de lejos', async () => {
  const { ARBUSTOS, geometriaArbusto } = await cargar('arbustos.js'), { GRAMINEAS, geoGraminea } = await cargar('gramineas.js');
  const tri = g => { assert.ok(g.attributes.position.array.every(Number.isFinite)); return g.index.count / 3; };
  for (const sp in ARBUSTOS) { assert.ok(tri(geometriaArbusto(sp, false)) <= 260, sp); assert.ok(tri(geometriaArbusto(sp, true)) <= 45, sp); }
  for (const sp in GRAMINEAS) { console.log(sp, tri(geoGraminea(sp, 'mid')), tri(geoGraminea(sp, 'far'))); assert.ok(tri(geoGraminea(sp, 'mid')) <= 480, sp); assert.ok(tri(geoGraminea(sp, 'far')) <= 130, sp); }
});
