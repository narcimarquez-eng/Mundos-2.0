// Plantas silvestres entre la hierba (js/plantas-silvestres.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = () => { global.window = global.window || {}; window.Escenario = E; return import(pathToFileURL(path.join(__dirname, '..', 'js', 'plantas-silvestres.js')).href); };
const azar = (ix, iz, k) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(k + 1, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Una Pradera de mentira: solo lo que mira la siembra
const pradera = (esc, extra) => Object.assign({ esc, _N: E.crearRuido(5), _autoCfg: () => ({ flores: true }), _bosqueEn: () => null, _orillaJuncos: () => null, _bordeCamino: () => 99, _libre: () => true }, extra);
const mundo = () => { const e = E.crearVacio({ tam: 128, res: 65 }); e.terreno.agua.activa = false; e.terreno.materiales.fill(1); e.terreno.hierbaAuto = 0.8; return e; };
const contar = (s, p) => { const r = {}; for (let x = -4; x < 4; x++) for (let z = -4; z < 4; z++) { const t = s.sembrar(p, x, z, 16, azar); for (const k in t) r[k] = (r[k] || 0) + t[k].length / 5; } return r; };
const suma = r => Object.values(r).reduce((a, b) => a + b, 0);

test('cada lugar tiene sus plantas y siempre salen en el mismo sitio', async () => {
  const { PlantasSilvestres, LUGARES } = await cargar(), s = new PlantasSilvestres({ calidad: 'media', uTiempo: { value: 0 } }), esc = mundo();
  const de = (l, r) => Object.keys(r).every(k => LUGARES[l].some(([sp]) => sp === k)) && suma(r) > 20;
  const p = contar(s, pradera(esc));
  assert.ok(de('pradera', p), JSON.stringify(p));
  assert.deepStrictEqual(contar(s, pradera(esc)), p);
  assert.ok(de('bosque', contar(s, pradera(esc, { _bosqueEn: () => ({ el: { props: {} }, t: 0.3, dentro: 1 }) }))));
  assert.ok(de('orilla', contar(s, pradera(esc, { _orillaJuncos: () => ({ tipo: 'juncos', d: 1 }) }))));
  assert.ok(de('camino', contar(s, pradera(esc, { _bordeCamino: () => 1 }))));
});

test('se pueden quitar, y respetan lo que ya decide el mapa', async () => {
  const { PlantasSilvestres } = await cargar(), s = new PlantasSilvestres({ calidad: 'media', uTiempo: { value: 0 } }), esc = mundo(), p = pradera(esc);
  const n = suma(contar(s, p));
  esc.terreno.plantasSilvestres = 0; assert.strictEqual(suma(contar(s, p)), 0);
  esc.terreno.plantasSilvestres = 1; assert.ok(suma(contar(s, p)) > n);
  delete esc.terreno.plantasSilvestres;
  esc.terreno.hierbaAuto = 0; assert.strictEqual(suma(contar(s, p)), 0, 'sin hierba automática no hay plantas');
  esc.terreno.hierbaAuto = 0.8;
  esc.terreno.hierbaAlto = 0.35; assert.strictEqual(suma(contar(s, p)), 0, 'el césped corto va limpio');
  delete esc.terreno.hierbaAlto;
  E.pintarVegetacion(esc, { x: 0, z: 0, radio: 200, tipo: 'hierba', densidad: 1 });
  assert.strictEqual(suma(contar(s, p)), 0, 'lo pintado a mano manda');
});
