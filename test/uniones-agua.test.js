// Desembocaduras, afluentes y ríos que nacen de una cascada (js/uniones-agua.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'uniones-agua.js')).href);

// Un llano a 3 m que baja suave hacia el sur; con mar, la costa queda hacia z = 60
function mapa(mar) {
  const e = E.crearVacio({ tam: 256, res: 129 }), t = e.terreno, p = E.paso(e);
  for (let j = 0; j < t.res; j++) for (let i = 0; i < t.res; i++) { const z = -t.tam / 2 + j * p; t.alturas[j * t.res + i] = z < 0 ? 3 - z * 0.03 : 3 - z * 0.05; }
  t.agua.activa = !!mar; t.agua.nivel = 0;
  return e;
}
function rio(e, puntos, ancho = 6) {
  const c = E.crearCamino(e, { tipo: 'riachuelo', ancho, puntos: puntos.map(([x, z]) => ({ x, z })) });
  if (!e.caminos.includes(c)) e.caminos.push(c);
  E.ajustarTerrenoACamino(e, c); return c;
}
const unir = (U, e, c, pies) => { const mu = E.muestrearCamino(c, 1.35); return { mu, r: U.unirRio(E, e, c, mu, E.nivelesRio(e, c, mu), pies) }; };
const sanos = r => { for (const k of ['niv', 'borra', 'mezcla', 'abre', 'espuma']) { assert.strictEqual(r[k].length, r.mu.length, k); assert.ok(r[k].every(Number.isFinite), k); } };

test('en el mar, el río llega a su nivel, se abre y se desvanece del todo', async () => {
  const U = await cargar(), e = mapa(true), { r } = unir(U, e, rio(e, [[0, -60], [4, 0], [0, 80]])), n = r.mu.length - 1;
  sanos(r);
  assert.ok(Math.abs(r.niv[n]) < 0.05, 'a ras del mar: ' + r.niv[n]);
  assert.ok(r.borra[n] > 0.95 && r.mezcla[n] > 0.95 && r.abre[n] > 1.5);
  for (let k = 1; k <= n; k++) assert.ok(Math.abs(r.niv[k] - r.niv[k - 1]) < 0.6, 'sin escalón en ' + k);
  assert.strictEqual(r.borra[Math.floor(n / 3)], 0);
});

test('un río que se acaba nada más entrar en un lago sigue un poco para fundirse', async () => {
  const U = await cargar(), e = mapa(false), c = rio(e, [[0, -70], [0, -13]]);
  const p = E.paso(e), t = e.terreno;
  for (let j = 0; j < t.res; j++) for (let i = 0; i < t.res; i++) if (Math.hypot(-128 + i * p, -128 + j * p) < 16) t.alturas[j * t.res + i] = 0;
  const l = E.crearElemento(e, 'lago', 0, 0, { radio: 16, nivel: 2.5 }); if (!e.elementos.includes(l)) e.elementos.push(l);
  const { mu, r } = unir(U, e, c), n = r.mu.length - 1;
  sanos(r);
  assert.ok(r.mu.length > mu.length, 'se alarga');
  assert.ok(r.borra[n] > 0.95 && Math.abs(r.niv[n] - 2.57) < 0.02);
  assert.ok(r.color[n] && r.color[n].id === l.id);
});

test('el afluente gira río abajo y acaba al nivel del grande', async () => {
  const U = await cargar(), e = mapa(false), grande = rio(e, [[0, -90], [0, 90]], 10), chico = rio(e, [[60, 0], [0, 0]], 4);
  const { r } = unir(U, e, chico), n = r.mu.length - 1, muG = E.muestrearCamino(grande, 1.35), nivG = E.nivelesRio(e, grande, muG);
  sanos(r);
  assert.strictEqual(r.afluente, grande.id);
  assert.ok(r.mu[n].z > 8, 'río abajo: ' + r.mu[n].z);
  let k = 0; muG.forEach((m, q) => { if (Math.abs(m.z - r.mu[n].z) < Math.abs(muG[k].z - r.mu[n].z)) k = q; });
  assert.ok(Math.abs(r.niv[n] - nivG[k]) < 0.1);
  assert.ok(r.borra[n] > 0.95);
  assert.strictEqual(unir(U, e, grande).r.afluente, null, 'el grande no es afluente del chico');
});

test('dos tramos empalmados por la punta no se desvanecen en la junta', async () => {
  const U = await cargar(), e = mapa(false), a = rio(e, [[0, -80], [0, 0]]), b = rio(e, [[0, 0], [0, 80]]);
  const ra = unir(U, e, a).r, rb = unir(U, e, b).r;
  assert.strictEqual(ra.borra[ra.mu.length - 1], 0);
  assert.strictEqual(rb.borra[0], 0);
  assert.ok(ra.borra[0] > 0.9, 'el manantial sí se afina');
});

test('el río nace en la poza de la cascada, con espuma que se deshace', async () => {
  const U = await cargar(), e = mapa(false), c = rio(e, [[0, -50], [0, 40]]), { r } = unir(U, e, c, [{ x: 0, z: -57, ancho: 8 }]);
  sanos(r);
  assert.ok(Math.abs(r.mu[0].z + 57) < 0.01);
  const en = d => r.espuma[r.mu.findIndex(m => m.d >= d)];
  assert.ok(en(3) > 0.5 && en(12) < en(3) && en(40) < 0.02);
  const lejos = unir(U, e, c, [{ x: 60, z: 0, ancho: 8 }]).r;
  assert.ok(lejos.espuma.every(v => v === 0), 'una cascada lejana no cuenta');
});

test('junto al mar el agua del río baja hasta su nivel, no se queda por encima', () => {
  const e = mapa(true), c = rio(e, [[0, -60], [0, 80]]), niv = E.nivelesRio(e, c);
  assert.ok(Math.abs(niv[niv.length - 1]) < 1e-6);
  for (let k = 1; k < niv.length; k++) assert.ok(niv[k] <= niv[k - 1] + 1e-6);
});
