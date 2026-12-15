// Pruebas de la calidad gráfica (apps/cronicas/js/calidad.js): niveles, preferencia guardada y aplicación al motor.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'calidad.js')).href);
const almacen = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('Automática: Baja en táctil, Media en escritorio; un nivel explícito se respeta', async () => {
  const C = await cargar();
  assert.strictEqual(C.resolverCalidad('auto', true), 'baja');
  assert.strictEqual(C.resolverCalidad('auto', false), 'media');
  assert.strictEqual(C.resolverCalidad('alta', true), 'alta');
  assert.strictEqual(C.resolverCalidad('rara', false), 'media');
});

test('la preferencia se guarda y un valor inválido vuelve a Automática', async () => {
  const C = await cargar();
  const a = almacen();
  assert.strictEqual(C.leerPreferencia(a), 'auto');
  C.guardarPreferencia('baja', a);
  assert.strictEqual(C.leerPreferencia(a), 'baja');
  a.setItem(C.CLAVE_CALIDAD, 'ultra');
  assert.strictEqual(C.leerPreferencia(a), 'auto');
});

test('solo entrar o salir de Baja exige recrear el mundo', async () => {
  const C = await cargar();
  assert.strictEqual(C.requiereRecarga('media', 'alta'), false);
  assert.strictEqual(C.requiereRecarga('alta', 'media'), false);
  assert.strictEqual(C.requiereRecarga('media', 'baja'), true);
  assert.strictEqual(C.requiereRecarga('baja', 'alta'), true);
});

test('aplicarCalidad configura el motor (perfil, resolución, efectos y hierba)', async () => {
  const C = await cargar();
  const llamadas = [];
  let hierba = null;
  const escena = { o: {}, setFotorrealismo: (p, o) => llamadas.push([p, o]), pradera: { setVisible: v => { hierba = v; } } };
  C.aplicarCalidad(escena, 'baja');
  assert.deepStrictEqual(llamadas[0][0], { perfil: 'movil', pixelRatio: 0.85, bloom: false, ssao: false, autoFps: false });
  assert.strictEqual(hierba, false);
  assert.strictEqual(escena.o.pradera, false);
  C.aplicarCalidad(escena, 'alta');
  assert.strictEqual(llamadas[1][0].perfil, 'cinematografico');
  assert.strictEqual(llamadas[1][0].ssao, true);
  assert.strictEqual(hierba, true);
});
