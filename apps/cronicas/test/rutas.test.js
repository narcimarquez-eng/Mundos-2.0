// Los enemigos rodean casas y muros (js/navegacion.js del motor) en vez de atravesarlos.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../../../js/escenario-core.js');
const cargar = f => import(pathToFileURL(path.join(__dirname, f)).href);

async function campo(muros) {
  const THREE = await import('three');
  const { MundoSDK } = await cargar('../../../js/mundo-sdk.js'), { Navegacion } = await cargar('../../../js/navegacion.js'), { GestorEnemigos } = await cargar('../js/enemigos.js');
  const esc = E.crearVacio({ tam: 128, res: 65 }); esc.elementos = [];
  const sdk = new MundoSDK(esc, { core: E });
  for (const [x, z, a, f] of muros) sdk._agregarColisionador({ x, z, hx: a / 2, hz: f / 2, cos: 1, sin: 0, rotY: 0, yMin: -1, yMax: 5, forma: 'obb', transitable: false, tipo: 'muro' });
  const nav = new Navegacion(sdk); await nav.construir();
  let t = 0; nav.reloj = () => t;
  const nada = new Proxy({}, { get: () => () => ({ obj: new THREE.Object3D(), apuntar() {} }) }), golpes = [];
  const G = new GestorEnemigos({ scene: new THREE.Scene(), E, esc, sdk, vfx: nada, audio: null, callbacks: { danarJugador: d => golpes.push(d) } });
  G.nav = nav;
  const dentro = e => muros.some(([x, z, a, f]) => Math.abs(e.pos.x - x) < a / 2 && Math.abs(e.pos.z - z) < f / 2);
  const correr = (s, jugador, cada) => { for (let k = 0; k < s * 60; k++) { t += 1000 / 60; G.actualizar(1 / 60, jugador, new THREE.PerspectiveCamera()); if (cada) cada(); } };
  return { THREE, G, nav, dentro, correr, golpes };
}

test('un centinela rodea el muro y llega a atacar', async () => {
  const { THREE, G, dentro, correr, golpes } = await campo([[0, 0, 24, 1.5]]);
  const e = G.crear('centinela', 0, -5), jugador = { pos: new THREE.Vector3(0, 0, 5) };
  let lado = 0;
  correr(20, jugador, () => { assert.ok(!dentro(e), `${e.pos.x},${e.pos.z}`); lado = Math.max(lado, Math.abs(e.pos.x)); });
  assert.ok(lado > 12, String(lado)); assert.ok(golpes.length > 0);
});

test('no golpea a través de una pared: la rodea', async () => {
  const { THREE, G, correr, golpes } = await campo([[0, 0, 16, 0.6]]);
  const e = G.crear('centinela', 0, -1.3), jugador = { pos: new THREE.Vector3(0, 0, 1.3) };
  let antes = null;
  correr(15, jugador, () => { if (golpes.length && antes === null) antes = e.pos.z; });
  assert.ok(antes > 0, String(antes));
});

test('ni una manada saltando ni los empujones meten a nadie en un muro', async () => {
  const { THREE, G, dentro, correr } = await campo([[0, 0, 14, 1.2], [10, 6, 1.2, 14]]);
  for (let k = 0; k < 4; k++) G.crear('lobo', -2 + k * 1.5, -6, { manada: 1 });
  G.crear('acolito', 3, -7); G.crear('arquero', -4, -9);
  const jugador = { pos: new THREE.Vector3(2, 0, 3) };
  correr(25, jugador, () => { for (const e of G.lista) assert.ok(!dentro(e), `${e.tipo} ${e.pos.x},${e.pos.z}`); });
});

test('si no se puede llegar, espera en el borde en vez de cruzar', async () => {
  const { THREE, G, dentro, correr } = await campo([[0, 10, 20, 1], [0, 30, 20, 1], [-10, 20, 1, 21], [10, 20, 1, 21]]);
  const e = G.crear('centinela', 0, 4), jugador = { pos: new THREE.Vector3(0, 0, 14) };
  correr(12, jugador, () => assert.ok(!dentro(e)));
  assert.ok(e.pos.z < 10);
});
