// Enemigos con conducta, impulso alado y sitio de cada enemigo en los cuatro niveles
const test = require('node:test'), assert = require('node:assert'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const raiz = path.join(__dirname, '..');
const cargar = f => import(pathToFileURL(path.join(raiz, 'js/juego25d', f)).href);
const E = require('../js/escenario-core.js');
const P = require('../js/plataformas-25d.js');
const mods = [P, require('../js/plataformas-25d-rio.js'), require('../js/plataformas-25d-ocaso.js'), require('../js/plataformas-25d-cumbres.js')];
const DT = 1 / 120;
const el = (criatura, extra) => ({ props: P.propsEnemigo(criatura, 0, 12, 5, 0, extra) });

P.registrar(E);

test('el que embiste avisa, carga sin salir de su zona, se cansa y vuelve', async () => {
  const { Enemigo, TIEMPOS } = await cargar('enemigos.mjs');
  const m = new Enemigo(el('jabali')), vistos = [];
  let tAlerta = null, tCarga = null;
  for (let t = 0; t < 5; t += DT) {
    for (const ev of m.avanzar(DT, { x: 9, y: 5 })) { vistos.push(ev); if (ev === 'alerta' && tAlerta === null) tAlerta = t; if (ev === 'carga' && tCarga === null) tCarga = t; }
    assert.ok(m.x >= 0 && m.x <= 12);
    if (m.estado === 'cansado') assert.ok(!m.peligroso && m.golpeable, 'cansado no daña y se le puede pisar');
  }
  assert.deepStrictEqual(vistos.slice(0, 3), ['alerta', 'carga', 'cansado']);
  assert.ok(tCarga - tAlerta >= TIEMPOS.alerta - 0.02, 'da tiempo a reaccionar');
});
test('no ve al jugador si pasa muy por encima ni si está lejos', async () => {
  const { Enemigo } = await cargar('enemigos.mjs');
  for (const j of [{ x: 6, y: 11 }, { x: 40, y: 5 }, null]) { const m = new Enemigo(el('lobo')); for (let t = 0; t < 4; t += DT) assert.deepStrictEqual(m.avanzar(DT, j), []); }
});
test('el dragón pequeño se lanza en picado y vuelve a subir', async () => {
  const { Enemigo } = await cargar('enemigos.mjs');
  const m = new Enemigo(el('dragon')); let baja = 1e9; const vistos = [];
  for (let t = 0; t < 2.6; t += DT) { vistos.push(...m.avanzar(DT, { x: 6, y: 5 })); baja = Math.min(baja, m.y); }
  assert.ok(vistos.includes('picado')); assert.ok(baja < 6.2 && baja >= 5.2, 'baja hasta el jugador, no al suelo: ' + baja);
  assert.ok(m.y > 8, 'vuelve arriba');
});
test('vida: el orco aguanta dos golpes y no se le da dos veces seguidas', async () => {
  const { Enemigo } = await cargar('enemigos.mjs');
  const m = new Enemigo(el('orco'));
  assert.strictEqual(m.golpear(-1), 'golpeado'); assert.strictEqual(m.golpear(-1), null);
  for (let t = 0; t < 0.6; t += DT) m.avanzar(DT, null);
  assert.strictEqual(m.golpear(-1), 'muere'); assert.ok(!m.vivo);
  for (let t = 0; t < 1.3; t += DT) m.avanzar(DT, null);
  assert.ok(m.fuera); assert.ok(m.reiniciar().vivo);
});
test('impulso alado: uno por salto, recto, y avanza lo que dice', async () => {
  const { Fisica2D, crearCuerpo } = await cargar('fisica.mjs');
  const mundo = Object.assign(P.extraerMundo2D(E.crear({ plantilla: 'plataformas_25d', semilla: 1 }), E), { suelo: () => 0, bloques: [], trampolines: [] });
  const f = new Fisica2D(mundo), c = crearCuerpo(0, 0);
  let T = 0; const paso = e => f.avanzar(c, e, DT, (T += DT));
  paso({}); paso({ saltarPulsado: true, saltar: true });
  for (let k = 0; k < 40; k++) paso({ saltar: true });
  const x0 = c.x, y0 = c.y;
  paso({ impulsoPulsado: true, saltar: true });
  assert.ok(c.tImpulso > 0); let n = 0;
  while (c.tImpulso > 0 && n++ < 100) { paso({}); assert.ok(Math.abs(c.y - y0) < 0.3, 'vuela recto'); }
  assert.ok(c.x - x0 > 4 && c.x - x0 < 6, 'avanza ' + (c.x - x0));
  paso({ impulsoPulsado: true }); assert.ok(!(c.tImpulso > 0), 'solo uno por salto');
  for (let k = 0; k < 600 && !c.enSuelo; k++) paso({});
  assert.ok(c.enSuelo && !c.usoImpulso, 'al caer se recupera');
});
test('un enemigo sigue la cuesta', async () => {
  const { Enemigo } = await cargar('enemigos.mjs'), m = new Enemigo(el('lobo'), x => 5 + x * 0.2);
  for (let t = 0; t < 4; t += DT) { m.avanzar(DT, null); assert.ok(Math.abs(m.y - 5 - m.x * 0.2) < 1e-6); }
});
mods.forEach(M => M.registrar(E));
for (const id of ['', '_rio', '_ocaso', '_cumbres']) test('los enemigos pisan suelo firme y dejan libres los controles: plataformas_25d' + id, () => {
  const m = P.extraerMundo2D(E.crear({ plantilla: 'plataformas_25d' + id, semilla: 1 }), E); let n = 0;
  const libres = m.controles.map(k => k.x).concat(m.inicio.x);
  for (const p of m.peligros) {
    const q = p.el.props; if (!q.criatura) continue; n++;
    if (q.conducta !== 'vuela' && !(q.criatura === 'bestia' && q.conducta === 'patrulla')) // (la bestia que pasea vive en la cueva)
      for (let x = q.a.x; x < q.b.x; x += 0.5) {
        assert.ok(Math.abs(m.suelo(x) - q.suelo) < 2.5, `${q.criatura} x=${x}: suelo ${m.suelo(x)}, enemigo ${q.suelo}`);
        assert.ok(Math.abs(m.suelo(x + 0.5) - m.suelo(x)) < 0.6, `${q.criatura}: escalón en x=${x}`);
      }
    for (const k of libres) assert.ok(k < q.a.x - 2 || k > q.b.x + 2, `${q.criatura} en ${q.a.x}…${q.b.x} pisa el control de ${k}`);
  }
  assert.ok(n >= 3, 'hay enemigos: ' + n);
});
