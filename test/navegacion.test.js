// Navegación de personajes (js/navegacion.js, js/navegacion-malla.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', f)).href);

async function mundo(elementos = [], preparar) {
  const { MundoSDK } = await cargar('js/mundo-sdk.js'), { Navegacion } = await cargar('js/navegacion.js');
  const e = E.crearVacio({ tam: 128, res: 65 });
  if (preparar) preparar(e);
  e.elementos = elementos.map((q, i) => Object.assign({ id: 'e' + i, y: 0, rotY: 0, escala: 1, props: {} }, q));
  const sdk = new MundoSDK(e, { core: E }), nav = new Navegacion(sdk);
  await nav.construir();
  return { e, sdk, nav };
}
const muro = (x, z, ancho, fondo) => ({ x, z, hx: ancho / 2, hz: fondo / 2, cos: 1, sin: 0, rotY: 0, yMin: -1, yMax: 5, forma: 'obb', transitable: false, tipo: 'muro' });
const alturas = (e, fn) => { const r = e.terreno.res; for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) e.terreno.alturas[j * r + i] = fn((i / (r - 1) - 0.5) * e.terreno.tam, (j / (r - 1) - 0.5) * e.terreno.tam); };

test('en llano la ruta es recta aunque cruce muchas losetas', async () => {
  const { nav } = await mundo();
  const r = nav.ruta({ x: -50, z: -45 }, { x: 50, z: 45 });
  assert.ok(r.completa); assert.ok(r.largo < Math.hypot(100, 90) * 1.02, String(r.largo));
});

test('rodea un muro y, al quitarlo, pasa por en medio', async () => {
  const { sdk, nav } = await mundo();
  const m = muro(0, 0, 60, 1);
  sdk._agregarColisionador(m);
  assert.ok(await nav.rehacer() > 0);
  const r = nav.ruta({ x: 0, z: -10 }, { x: 0, z: 10 });
  assert.ok(r.completa); assert.ok(r.largo > 60, String(r.largo));
  for (let i = 1; i < r.puntos.length; i++) for (let k = 0; k <= 40; k++) {
    const x = r.puntos[i - 1].x + (r.puntos[i].x - r.puntos[i - 1].x) * k / 40, z = r.puntos[i - 1].z + (r.puntos[i].z - r.puntos[i - 1].z) * k / 40;
    assert.ok(Math.abs(x) > 30 || Math.abs(z) > 0.5, `${x},${z}`);
  }
  assert.strictEqual(await nav.rehacer(), 0); // sin cambios no recalcula nada
  m.desactivado = true;
  await nav.rehacer();
  assert.ok(nav.ruta({ x: 0, z: -10 }, { x: 0, z: 10 }).largo < 21);
});

test('no cruza agua profunda ni paredes, pero sí un puente', async () => {
  const foso = e => { alturas(e, (x) => (Math.abs(x) < 8 ? -6 : 1)); e.terreno.agua = Object.assign({}, e.terreno.agua, { activa: true, nivel: 0 }); };
  const sin = await mundo([], foso);
  assert.strictEqual(sin.nav.ruta({ x: -30, z: 0 }, { x: 30, z: 0 }).completa, false);
  const con = await mundo([{ tipo: 'puente_colgante', x: 0, z: 20, rotY: 90, props: { largo: 24, flecha: 0.3, ancho: 4 } }], foso);
  const c = con.sdk.colisionadores.find(q => q.forma === 'puente_colgante');
  c.baseY = 1.2;
  await con.nav.rehacer();
  const r = con.nav.ruta({ x: -30, z: 0 }, { x: 30, z: 0 });
  assert.ok(r.completa, JSON.stringify(r)); assert.ok(r.puntos.some(p => Math.abs(p.z - 20) < 3 && Math.abs(p.x) < 14));
});

test('lo alto de un objeto suelto no cuenta como suelo', async () => {
  const { nav } = await mundo([{ tipo: 'roca', x: 10, z: 10, props: { tam: 4 } }]);
  const p = nav.puntoCerca(10, 10);
  assert.ok(p && p.y < 0.5, JSON.stringify(p)); assert.ok(Math.hypot(p.x - 10, p.z - 10) > 2.5);
  assert.ok(nav.ruta({ x: -30, z: 0 }, { x: 10, z: 10 }).completa);
});

test('un grupo rodea el muro, llega y no se amontona', async () => {
  const { sdk, nav } = await mundo();
  sdk._agregarColisionador(muro(0, 0, 30, 1));
  await nav.rehacer();
  const l = [0, 1, 2, 3, 4, 5].map(i => nav.agente({ x: -5 + i * 2, z: -8, velocidad: 4 }));
  l.forEach((a, i) => assert.ok(a.irA(-5 + i * 2, 12)));
  for (let k = 0; k < 30 * 25; k++) {
    nav.actualizar(1 / 30);
    for (const a of l) assert.ok(Math.abs(a.pos.x) > 15 || Math.abs(a.pos.z) > 0.5, `${a.pos.x},${a.pos.z}`);
  }
  assert.ok(l.every(a => a.llego), JSON.stringify(l.map(a => a.pos)));
  for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(l[i].pos.x - l[j].pos.x, l[i].pos.z - l[j].pos.z) > 0.8);
  l[0].quitar(); assert.strictEqual(nav.agentes.size, 5);
});

test('sube una escalinata de peldaños corrientes (rampa de 33°) hasta su plataforma', async () => {
  const { sdk, nav } = await mundo();
  const c = (z, hz, mas) => sdk._agregarColisionador(Object.assign({ x: 0, z, hx: 4, hz, cos: 1, sin: 0, rotY: 0, yMin: 0, transitable: true, tipo: 'muro' }, mas));
  c(0, 2.3, { forma: 'rampa', alto: 3, yMax: 3 }); c(6.3, 4, { forma: 'obb', yMax: 3 });
  await nav.construir();
  const r = nav.ruta({ x: 0, z: -12 }, { x: 0, y: 3, z: 6 }); assert.ok(r && r.completa); assert.ok(Math.abs(r.puntos[r.puntos.length - 1].y - 3) < 0.4);
});
