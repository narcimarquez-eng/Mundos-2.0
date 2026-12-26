// Los troncos de los bosques frenan al jugador (js/mundo-sdk.js) y los personajes los rodean (js/navegacion.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

async function mundo(lista) {
  const { MundoSDK } = await cargar('mundo-sdk.js');
  const esc = E.crearVacio({ tam: 64, res: 33 }); esc.elementos = [];
  const troncos = { listas: new Map([['b', lista]]), version: 1 };
  return { esc, troncos, sdk: new MundoSDK(esc, { core: E, escena3D: { troncos } }) };
}
const T = (x, z, radio = 0.5) => ({ x, y: 0, z, radio, alto: 8 });

test('cada árbol con modelo tiene su tronco medido, y sigue el giro del árbol', () => {
  for (const id of Object.keys(Object.assign({}, E.ARBOLES_GLB, E.ARBOLES_EZ, E.ARBOLES_PROC))) assert.ok(E.TRONCOS[id], id);
  const a = E.troncoArbol('palmera_datilera', 10, 20, 13.6, 0), b = E.troncoArbol('palmera_datilera', 10, 20, 13.6, Math.PI);
  assert.ok(a.x < 9 && b.x > 11, `${a.x} ${b.x}`);
  assert.ok(Math.abs(a.x + b.x - 20) < 1e-9 && Math.abs(a.z + b.z - 40) < 1e-9);
});

test('el jugador no atraviesa un tronco; al quitar el bosque, pasa', async () => {
  const { sdk, troncos } = await mundo([T(0, 0)]);
  const andar = () => { const p = { x: 0, y: E.alturaEn(sdk.esc, 0, -4), z: -4 }; for (let k = 0; k < 160; k++) { p.z += 0.05; sdk.resolverCapsula(p, null, { radio: 0.45 }); } return p; };
  assert.ok(andar().z < -0.9);
  assert.equal(sdk.colisionadores.filter(c => c.origen === 'bosque').length, 1, 'sin repetidos');
  troncos.listas.delete('b'); troncos.version++;
  assert.ok(andar().z > 3.9);
});

test('las flechas dan en el tronco y una cámara puede ignorarlo', async () => {
  const { sdk } = await mundo([T(0, 0)]), o = { x: 0, y: E.alturaEn(sdk.esc, 0, 0) + 1.5, z: -5 }, d = { x: 0, y: 0, z: 1 };
  assert.ok(Math.abs(sdk.raycast(o, d, 12).distancia - 4.5) < 0.05);
  assert.equal(sdk.raycast(o, d, 12, { sinTroncos: true }), null);
});

test('la navegación rodea los troncos y se entera si cambia el bosque', async () => {
  const { sdk, troncos } = await mundo([-2, -1, 0, 1, 2].map(k => T(k * 1.2, 0))), { Navegacion } = await cargar('navegacion.js');
  const nav = new Navegacion(sdk); await nav.construir();
  const r = nav.ruta({ x: 0, z: -6 }, { x: 0, z: 6 });
  assert.ok(r.completa && r.largo > 13, String(r.largo));
  troncos.listas.clear(); troncos.version++; assert.ok(await nav.rehacer() > 0);
  assert.ok(nav.ruta({ x: 0, z: -6 }, { x: 0, z: 6 }).largo < 12.3);
});
