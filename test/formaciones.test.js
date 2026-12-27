// Formaciones de GeoloJS 0.9 (farallón, torre, columnas, calzada, mesa): malla, choques, asiento y lo que sabe la IA
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { MundoSDK } = require('../js/mundo-sdk.js');
const E = require('../js/escenario-core.js'), A = E.AFLORAMIENTOS;
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('cada formación cabe en su caja con cualquier semilla, y sus choques siguen la silueta', async () => {
  const { mallaFormacion } = await js('geo/formaciones-malla.js');
  for (const [forma, d] of Object.entries(A.nuevas)) for (const semilla of [1, 7, 42, 311]) {
    const m = mallaFormacion({ kind: d.kind, form: d.form, semilla, lod: 'mid', raiz: 0.7, cajas: true }), [mn, mx] = d.caja, donde = forma + ' ' + semilla;
    for (let i = 0; i < m.positions.length; i += 3) { assert.ok(m.positions[i] > mn[0] - 0.8 && m.positions[i] < mx[0] + 0.8 && m.positions[i + 2] > mn[2] - 0.8 && m.positions[i + 2] < mx[2] + 0.8 && m.positions[i + 1] < mx[1] + 0.3, donde); }
    assert.ok(m.normals.every(Number.isFinite) && m.colors.every(Number.isFinite), donde);
    assert.ok(m.cajas.length > 3 && m.cajas.length < 330, donde + ': ' + m.cajas.length + ' cajas');
    const alta = Math.max(...m.cajas.map(c => c[4])); assert.ok(alta > mx[1] * 0.8, donde + ': llega arriba');
    const area = m.cajas.reduce((s, c) => s + c[2] * c[3] * 4, 0); assert.ok(area < (mx[0] - mn[0]) * (mx[2] - mn[2]) * 1.05, donde);
  }
});

test('las formas de siempre no cambian y las nuevas eligen roca válida', () => {
  assert.deepStrictEqual([A.resolver({}).roca, A.resolver({}).forma, A.resolver({ roca: 'caliza', forma: 'torre' }).forma], ['arenisca', 'pared', 'pared']);
  assert.strictEqual(A.resolver({ roca: 'basalto', forma: 'pared' }).forma, 'columnas');
  for (const f of Object.keys(A.nuevas)) assert.ok(Object.values(A.validas).some(l => l.includes(f)), f);
});

test('el farallón se apoya en el agua y baja hasta el fondo; en tierra, en el suelo; y choca', () => {
  const esc = E.crear({ plantilla: 'vacio', semilla: 3, res: 65 });
  const h = E.alturaEn(esc, 0, 0); Object.assign(esc.terreno.agua, { activa: true, nivel: h + 9 });
  const el = E.crearElemento(esc, 'afloramiento', 0, 0, { roca: 'basalto', forma: 'farallon', tam: 2 }), a = A.asiento(esc, el);
  assert.ok(a.y > h + 8 && a.y < h + 9 && a.y - a.raiz * a.k < a.suelo, JSON.stringify(a));
  esc.terreno.agua.activa = false; assert.ok(A.asiento(esc, el).y <= h);
  esc.terreno.agua.activa = true;
  const sdk = new MundoSDK(esc, { core: E });
  assert.ok(sdk.colisionadores.some(c => c.tipo === 'afloramiento' && c.yMax > h + 15));
});

test('la IA conoce las formas y las escribe en inglés', async () => {
  const { FORMAS_ROCA, esForma, ajustarRoca } = await js('world-ayuda.js');
  for (const f of Object.keys(A.nuevas)) assert.ok(Object.values(FORMAS_ROCA).includes(f), f);
  assert.ok(esForma({ form: 'sea stack' }, 'farallon') && esForma({ props: { forma: 'farallon' } }, 'farallon') && !esForma({ form: 'wall' }, 'farallon'));
  const p = { roca: 'arenisca', forma: 'torre' }; assert.deepStrictEqual(ajustarRoca(E, p, {}, 'x'), []); assert.strictEqual(p.roca, 'granito');
  const q = { roca: 'gohrisch', forma: 'mesa' }; assert.match(ajustarRoca(E, q, { style: 'gohrisch' }, 'x')[0], /no existe/); assert.strictEqual(q.roca, 'arenisca');
  const doc = fs.readFileSync(path.join(__dirname, '..', 'js', 'world-api.js'), 'utf8'), prompt = fs.readFileSync(path.join(__dirname, '..', 'js', 'ia-modal.js'), 'utf8');
  for (const f of ['sea_stack', 'tor', 'columns', 'causeway', 'mesa']) { assert.ok(new RegExp('outcropForms:.*\\b' + f + ':').test(doc), f); assert.ok(prompt.includes(f), f); }
});
