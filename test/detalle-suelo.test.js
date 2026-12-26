// Calvas de tierra, hojarasca y piezas sueltas del suelo (js/detalle-suelo.js, js/piezas-suelo.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = f => { global.window = global.window || {}; window.Escenario = E; return import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href); };
const mundo = () => { const e = E.crearVacio({ tam: 128, res: 129 }); e.terreno.agua.activa = false; e.terreno.materiales.fill(0); e.terreno.alturas.fill(2); e.terreno.bioma = 'templado'; return e; };
const parte = (f, p) => { let s = 0, n = 0; for (let x = -150; x < 150; x += 1.7) for (let z = -150; z < 150; z += 1.7) { const v = f(x, z); assert.ok(v >= 0 && v <= 1); s += v; n++; } return s / n; };

test('las calvas crecen con la cantidad, sin comerse el prado, y son siempre las mismas', async () => {
  const { calva } = await cargar('detalle-suelo.js'), c = [0, 0.25, 0.5, 1].map(d => parte((x, z) => calva(x, z, d, 1)));
  assert.strictEqual(c[0], 0); assert.ok(c[1] < c[2] && c[2] < c[3], c.join()); assert.ok(c[2] > 0.03 && c[2] < 0.12, String(c[2])); assert.ok(c[3] < 0.35);
  assert.strictEqual(calva(12.3, -4.5, 0.5, 1), calva(12.3, -4.5, 0.5, 1));
});

test('hay hojas bajo los árboles que las sueltan, y no fuera ni en el desierto', async () => {
  const { bosquesConHojas, hojarasca, hojasDe } = await cargar('detalle-suelo.js'), esc = mundo();
  E.crearElemento(esc, 'bosque', 0, 0, { radio: 30, especie: 'roble_real' });
  const b = bosquesConHojas(esc); assert.strictEqual(b.length, 1);
  assert.ok(hojarasca(b, 0, 0) > 0.2); assert.strictEqual(hojarasca(b, 40, 0), 0);
  assert.ok(hojasDe('pino_pinonero') < hojasDe('roble')); assert.strictEqual(hojasDe('palmera_datilera'), 0);
  esc.terreno.bioma = 'desierto'; assert.strictEqual(bosquesConHojas(esc).length, 0);
  esc.terreno.bioma = 'templado'; esc.terreno.detalleSuelo = 0; assert.strictEqual(bosquesConHojas(esc).length, 0);
});

test('la mezcla lleva la capa de hojas solo donde toca y respeta lo pintado a mano', async () => {
  const { crearMezcla, actualizarMezcla, CAPAS } = await cargar('suelos.js'), esc = mundo(), r = 129, reg = { i0: 0, i1: r - 1, j0: 0, j1: r - 1 }, rango = { min: 0, max: 10 };
  assert.ok(CAPAS.length <= 24 && CAPAS[23].hd === 'hojarasca');
  const suma = () => { const m = crearMezcla(r); actualizarMezcla(m, esc, reg, rango); let s = 0; for (let k = 0; k < r * r; k++) s += m.image.data[5 * r * r * 4 + k * 4 + 3]; return [s, m]; };
  assert.strictEqual(suma()[0], 0);
  E.crearElemento(esc, 'bosque', 0, 0, { radio: 30, especie: 'roble_real' });
  const [s, m] = suma(); assert.ok(s > 0 && m.userData.capas.has(23));
  esc.terreno.materiales.fill(1); assert.strictEqual(suma()[0], 0, 'pintado a mano');
});

test('guijarros y ramitas son ligeros y van pegados al suelo', async () => {
  const { PIEZAS_SUELO, geoPiezaSuelo } = await cargar('piezas-suelo.js');
  for (const sp of PIEZAS_SUELO) for (const [nivel, tope] of [['mid', 220], ['far', 90]]) {
    const g = geoPiezaSuelo(sp, nivel); g.computeBoundingBox();
    assert.ok(g.attributes.position.array.every(Number.isFinite)); assert.ok(g.index.count / 3 <= tope, `${sp} ${nivel} ${g.index.count / 3}`);
    assert.ok(g.boundingBox.max.y < 0.12 && g.boundingBox.min.y > -0.08, sp);
  }
});

test('el borde de un camino lleva tierra en el prado, pero en la arena se queda en arena', async () => {
  const { crearMezcla, actualizarMezcla } = await cargar('suelos.js'), r = 129, reg = { i0: 0, i1: r - 1, j0: 0, j1: r - 1 };
  const capas = mat => { const esc = mundo(); esc.terreno.materiales.fill(mat); esc.caminos = [{ id: 'c', tipo: 'piedra', ancho: 4, puntos: [{ x: -40, z: 0 }, { x: 40, z: 0 }] }]; const m = crearMezcla(r); actualizarMezcla(m, esc, reg, { min: 0, max: 10 }); const k = 64 * r + 64; return c => m.image.data[(c >> 2) * r * r * 4 + k * 4 + (c & 3)]; };
  const prado = capas(1), arena = capas(5); assert.ok(prado(2) > 100, String(prado(2))); assert.strictEqual(arena(2), 0); assert.ok(arena(4) > 60 && arena(4) > arena(8), arena(4) + ' ' + arena(8));
});
