// La dragona de hielo del nivel 4
const test = require('node:test'), assert = require('node:assert'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '../js/juego25d', f)).href);
const E = require('../js/escenario-core.js'), P = require('../js/plataformas-25d.js'), C = require('../js/plataformas-25d-cumbres.js');
const DT = 1 / 120, arena = { x0: 0, x1: 30, y: 10, xEspera: 24 };
const hasta = (j, d, cond, max) => { const ev = []; for (let t = 0; t < max; t += DT) { ev.push(...d.avanzar(DT, j)); if (cond()) return ev; } return null; };

test('duerme hasta que la despiertan y sigue su ciclo dentro de la arena', async () => {
  const { Jefe } = await cargar('jefe.mjs'), d = new Jefe(arena), j = { x: 10, y: 10 };
  assert.ok(!d.activa); d.despertar();
  const ev = hasta(j, d, () => { assert.ok(d.x >= arena.x0 && d.x <= arena.x1 && d.y >= arena.y - 0.01); return d.estado === 'posada'; }, 20);
  assert.ok(ev, 'llega a posarse');
  const tipos = ev.map(e => e.tipo);
  assert.strictEqual(tipos.filter(t => t === 'escupe').length, 3); assert.ok(tipos.indexOf('aviso') < tipos.indexOf('pasada') && tipos.includes('posa'));
});
test('la bola va a donde está el jugador y, devuelta, la derriba', async () => {
  const { Jefe } = await cargar('jefe.mjs'), d = new Jefe(arena), j = { x: 8, y: 10 };
  d.despertar(); hasta(j, d, () => d.bolas.length, 10);
  const b = d.bolas[0]; let cerca = 99;
  for (let t = 0; t < 2 && !b.rota; t += DT) { d.avanzar(DT, j); cerca = Math.min(cerca, Math.hypot(b.x - j.x, b.y - j.y - 1)); }
  assert.ok(cerca < 1, 'pasa a ' + cerca);
  const ev = hasta(j, d, () => { for (const q of d.bolas) d.devolver(q); return d.estado === 'posada'; }, 6);
  assert.ok(ev.some(e => e.tipo === 'derribada'));
});
test('tres golpes la vencen; volando no se le puede dar', async () => {
  const { Jefe } = await cargar('jefe.mjs'), d = new Jefe(arena), j = { x: 8, y: 10 };
  d.despertar(); const res = [];
  for (let k = 0; k < 3; k++) { assert.ok(hasta(j, d, () => { if (d.estado === 'vuelo') assert.strictEqual(d.golpear(false), null); return d.estado === 'posada'; }, 25)); res.push(d.golpear(false)); assert.strictEqual(d.golpear(false), null); }
  assert.deepStrictEqual(res, ['golpeada', 'golpeada', 'muere']);
  assert.ok(hasta(j, d, () => d.estado === 'vencida', 5).some(e => e.tipo === 'vencida')); assert.ok(!d.activa);
});
test('su arena del nivel 4 es llana, está después del último faro y antes de la puerta', () => {
  const esc = (C.registrar(E), E.crear({ plantilla: 'plataformas_25d_cumbres', semilla: 1 })), m = P.extraerMundo2D(esc, E), A = esc.juego.jefe;
  for (let x = A.x0; x <= A.x1; x += 0.5) assert.ok(Math.abs(m.suelo(x) - A.y) < 0.1, 'x=' + x);
  assert.ok(Math.max(...m.controles.map(k => k.x)) < A.x0 && m.meta.x > A.x1);
  for (const p of m.peligros) if (p.clase === 'pinchos') assert.ok(p.el.x < A.x0 - 3, 'sin pinchos en la arena');
});
