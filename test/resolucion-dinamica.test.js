// Resolución dinámica (js/resolucion-dinamica.js) contra equipos simulados
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'resolucion-dinamica.js')).href);

// Equipo simulado: ms por fotograma = fijo + pixeles·factor², con la espera de la pantalla (hz)
function correr(R, { fijo, pixeles, hz = 144, seg = 60, ruido = 0, alCambiar }) {
  let t = R._t || 0, cambios = 0; const v = 1000 / hz; let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647 - 0.5;
  for (const fin = t + seg * 1000; t < fin;) {
    const ms = (fijo + pixeles * R.factor * R.factor) * (1 + ruido * azar());
    t += Math.max(v, hz > 100 ? ms : Math.ceil(ms / v - 0.05) * v);
    if (R.fotograma(t)) { cambios++; if (alCambiar) alCambiar(R.factor, t); }
  }
  return cambios;
}

test('una tableta a 37 FPS en Alta llega cerca de 60 bajando la resolución, y se queda quieta', async () => {
  const { ResolucionDinamica } = await cargar();
  const R = new ResolucionDinamica(); R.configurar({ objetivo: 60, minima: 0.9 }, 2);
  correr(R, { fijo: 6, pixeles: 21, ruido: 0.15, seg: 15 });
  assert.ok(R.fps > 52, 'fps ' + R.fps); assert.ok(R.factor >= 0.6 && R.factor < 0.9, 'factor ' + R.factor);
  assert.ok(correr(R, { fijo: 6, pixeles: 21, ruido: 0.15, seg: 120 }) <= 10);
});

test('no toca nada si ya va fluido, ni baja del mínimo si va muy corto', async () => {
  const { ResolucionDinamica } = await cargar();
  const A = new ResolucionDinamica(); A.configurar({ objetivo: 60, minima: 0.9 }, 2);
  assert.strictEqual(correr(A, { fijo: 5, pixeles: 9, hz: 60 }), 0);
  const B = new ResolucionDinamica(); B.configurar({ objetivo: 60, minima: 0.9 }, 2);
  correr(B, { fijo: 5, pixeles: 200, alCambiar: f => assert.ok(f >= 0.4499) });
  assert.ok(Math.abs(B.factor - 0.45) < 1e-6);
  const C = new ResolucionDinamica(); C.configurar({ objetivo: 60, minima: 0.9 }, 0.8);
  assert.strictEqual(C.minimo, 1, 'una pantalla que ya está por debajo del mínimo no se toca');
});

test('si frena el procesador, deshace la bajada y no insiste', async () => {
  const { ResolucionDinamica } = await cargar();
  const R = new ResolucionDinamica(); R.configurar({ objetivo: 60, minima: 0.9 }, 2);
  const cambios = correr(R, { fijo: 30, pixeles: 0.2, seg: 55 });
  assert.strictEqual(cambios, 2); assert.strictEqual(R.factor, 1);
});

test('recupera la resolución cuando la escena se aligera, y con 60 Hz espacia las pruebas', async () => {
  const { ResolucionDinamica } = await cargar();
  const R = new ResolucionDinamica(); R.configurar({ objetivo: 60, minima: 0.9 }, 2);
  correr(R, { fijo: 4, pixeles: 30, seg: 20 }); assert.ok(R.factor < 0.8);
  correr(R, { fijo: 4, pixeles: 6, seg: 20 }); assert.strictEqual(R.factor, 1);
  const S = new ResolucionDinamica(); S.configurar({ objetivo: 60, minima: 0.9 }, 2);
  correr(S, { fijo: 5, pixeles: 20, hz: 60, seg: 20 });
  assert.ok(S.factor < 1);
  assert.ok(correr(S, { fijo: 5, pixeles: 20, hz: 60, seg: 300 }) <= 14, 'no oscila');
});

test('ignora tirones de carga y pestañas ocultas', async () => {
  const { ResolucionDinamica } = await cargar();
  const R = new ResolucionDinamica(); R.configurar({ objetivo: 60, minima: 0.9 }, 2);
  let t = 0; for (let i = 0; i < 3000; i++) { t += i % 40 === 0 ? 900 : 12; assert.strictEqual(R.fotograma(t), false); }
});
