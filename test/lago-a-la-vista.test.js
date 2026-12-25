// El agua realista solo se paga cuando se ve (js/lago-wateryjs.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = async () => {
  global.window = global.window || {}; window.Escenario = E;
  return { THREE: await import('three'), L: await import(pathToFileURL(path.join(__dirname, '..', 'js', 'lago-wateryjs.js')).href) };
};

test('un lago tras un monte no cuenta, y basta con que asome para que cuente', async () => {
  const { THREE, L } = await cargar();
  const lago = { y: 0, caja: new THREE.Box3(new THREE.Vector3(80, -40, -20), new THREE.Vector3(120, 2, 20)) }, ojo = new THREE.Vector3(0, 2, 0);
  const llano = () => -1, monte = x => (Math.abs(x - 40) < 6 ? 12 : -1), medio = (x, z) => (Math.abs(x - 40) < 6 && z < 2 ? 12 : -1);
  assert.strictEqual(L.aguaTapada(lago, ojo, llano), false);
  assert.strictEqual(L.aguaTapada(lago, ojo, monte), true);
  assert.strictEqual(L.aguaTapada(lago, ojo, medio), false);
  assert.strictEqual(L.aguaTapada(lago, new THREE.Vector3(0, 60, 0), monte), false); // desde lo alto se ve por encima
  assert.strictEqual(L.aguaTapada(lago, new THREE.Vector3(100, -3, 0), () => 50), false); // dentro del agua, siempre
});

test('solo se compone el agua si está en cuadro', async () => {
  const { THREE, L } = await cargar(), esc = E.crearVacio({ tam: 256, res: 65 });
  const y = E.alturaEn(esc, 0, 0) + 0.5;
  esc.elementos.push({ id: 'l', tipo: 'lago', x: 0, z: 0, escala: 1, props: { radio: 20, realista: true, nivel: 0.5 } });
  let veces = 0;
  const clase = Object.values(L).find(c => typeof c === 'function' && c.prototype && c.prototype.dibujar);
  const w = new clase({ esc, objetos: new Map(), renderer: { info: { autoReset: true, reset() {} } }, scene: {}, o: {}, gCaminos: null });
  w.estado = 'listo'; w.agua = { set() {}, render() { veces++; } };
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 1000), destino = {};
  const mirar = (x, z) => { cam.position.set(60, y + 6, 0); cam.lookAt(x, y, z); w.actualizar(0.3, cam); };
  mirar(0, 0); assert.strictEqual(w.dibujar({}, cam, destino), true);
  mirar(200, 0); assert.strictEqual(w.dibujar({}, cam, destino), false); assert.strictEqual(veces, 1);
  assert.strictEqual(w.dibujar({}, cam, null), true); // sin efectos, como siempre
});

test('la poza de una cascada solo es agua aparte si no toca un río, un lago o el mar', async () => {
  const { pozaUnida } = await import('../js/lago-wateryjs.js');
  const rio = (x, z) => (z > 4 && Math.abs(x) < 3 ? 2 : -Infinity); // nace a 4 m del centro
  assert.strictEqual(pozaUnida(rio, 0, 0, 4, 2.3), true);
  assert.strictEqual(pozaUnida(rio, 0, -20, 4, 2.3), false);        // lejos del río
  assert.strictEqual(pozaUnida(() => 0, 0, 0, 4, 12), false);        // el mar, 12 m más abajo
  assert.strictEqual(pozaUnida(() => -Infinity, 0, 0, 4, 2), false);
});
