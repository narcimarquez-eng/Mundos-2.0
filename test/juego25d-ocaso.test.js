// Juego 2.5D, nivel 3 «Ruinas del Ocaso» (plantilla 'plataformas_25d_ocaso'): la hora avanza con el recorrido, una
// tirolina cruza el barranco (con una corriente de aire y la gema 1), la pluma da doble salto (gema 2), la lava quema,
// un puente de piedra cruza la grieta de lava, un cofre guarda la gema 3 y la meta es una puerta rúnica.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../js/escenario-core.js');
const P = require('../js/plataformas-25d.js');
const O = require('../js/plataformas-25d-ocaso.js');

P.registrar(E);
O.registrar(E);
const esc = E.crear({ plantilla: 'plataformas_25d_ocaso', semilla: 1 });
const ids = esc.juego.ids;
let F = null;
const fisica = async () => F || (F = await import('../js/juego25d/fisica.mjs'));
let M = null;
const mundo = () => M || (M = P.extraerMundo2D(esc, E));

function correr(f, c, guion, fin, tMax, t0) {
  const dt = 1 / 60, todos = [];
  let t = t0 || 0;
  const tFin = t + (tMax || 6);
  while (t < tFin) {
    const ev = f.avanzar(c, guion(c, t), dt, t + dt);
    t += dt;
    todos.push(...ev);
    if (fin && fin(c, t, ev)) break;
  }
  return { t, sucesos: todos };
}
const hay = (r, tipo) => r.sucesos.some(s => s.tipo === tipo);
async function enSuelo(f, x, y) {
  const { crearCuerpo } = await fisica();
  const c = crearCuerpo(x, y == null ? mundo().suelo(x) : y);
  f.actualizarPlataformas(0, true);
  const sp = f.soporte(c.x, c.y - 0.1, c.y + 0.1);
  if (sp) { c.y = sp.y; c.soporte = sp.p; }
  return c;
}
// Salta desde la peña (x) hacia la derecha y se agarra a la tirolina
async function agarrarTirolina(f) {
  const tr = mundo().tirolinas[0];
  const c = await enSuelo(f, tr.x0 + 1);
  const r = correr(f, c, (c, t) => ({ der: t < 0.3, saltar: t < 0.5, saltarPulsado: t < 0.02 }), (c, t, ev) => ev.some(q => q.tipo === 'tirolina'), 2);
  return { c, r, tr };
}

test('la plantilla del ocaso crea el nivel 3: lava, tirolina, pluma, cofre y puerta rúnica', () => {
  assert.ok(E.PLANTILLAS.plataformas_25d_ocaso, 'plantilla registrada');
  assert.strictEqual(esc.juego.nivel, 3);
  const m = mundo();
  assert.ok(m.inicio && m.meta && m.meta.x > m.inicio.x + 400, 'inicio y meta, nivel largo');
  assert.strictEqual(m.meta.puerta, ids.puerta, 'la meta es la puerta rúnica');
  assert.strictEqual(m.gemas.length, 3);
  assert.strictEqual(m.controles.length, 3);
  assert.ok(m.monedas.length >= 60);
  assert.deepStrictEqual(m.lavas.map(l => l.id).sort(), [ids.lava, ids.grieta].sort());
  assert.strictEqual(m.aguas.length, 0, 'en este nivel no se nada');
  assert.strictEqual(m.tirolinas.length, 1);
  assert.deepStrictEqual(m.potenciadores.map(p => p.tipo), ['doble_salto']);
  assert.strictEqual(m.cofres.length, 1);
  assert.strictEqual(m.gemas.find(g => g.orden === 3).cofre, ids.cofre, 'la gema 3 está en el cofre');
  assert.ok(m.plataformas.filter(p => p.puente === ids.puente).length > 10, 'tablero del puente de piedra');
  assert.ok(m.peligros.filter(p => p.clase === 'llamarada').length >= 5, 'llamaradas');
  assert.ok(m.peligros.filter(p => p.clase === 'pendulo').length === 2, 'péndulos');
  // la hora avanza con el recorrido: del atardecer a la noche
  const h = esc.juego.horas;
  for (let k = 1; k < h.length; k++) assert.ok(h[k][0] > h[k - 1][0] && h[k][1] > h[k - 1][1], 'horas crecientes');
  assert.ok(O.horaEn(h, m.inicio.x) < 17.5 && O.horaEn(h, m.meta.x) > 20, 'empieza de tarde y acaba de noche');
  assert.strictEqual(esc.ambiente.hora, h[0][1]);
  for (const tipo of ['hoguera', 'cascada', 'fumarola_lava', 'cristal_magico', 'portal_magico', 'monolito', 'arco_roca', 'antorcha'])
    assert.ok(esc.elementos.some(e => e.tipo === tipo), 'hay ' + tipo);
});

test('el nivel 3 se guarda y se vuelve a abrir igual', () => {
  const datos = JSON.parse(JSON.stringify(E.serializar(esc)));
  const { escenario } = E.deserializar(datos);
  const a = mundo(), b = P.extraerMundo2D(escenario, E);
  for (const k of ['plataformas', 'monedas', 'lavas', 'tirolinas', 'potenciadores', 'cofres']) assert.strictEqual(b[k].length, a[k].length, k);
  assert.deepStrictEqual(b.meta, a.meta);
  assert.deepStrictEqual(escenario.juego.horas, esc.juego.horas);
  for (const x of [-200, -90, -25, 40, 90, 200]) assert.ok(Math.abs(b.suelo(x) - a.suelo(x)) < 1e-4);
});

test('tirolina: se agarra saltando desde la peña y cruza el barranco colgado', async () => {
  const { Fisica2D, alturaCable, AJUSTES } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const { c, r, tr } = await agarrarTirolina(f);
  assert.ok(hay(r, 'tirolina') && c.colgado === tr, 'se agarra al cable');
  // va colgado (los pies a 'colgar' m bajo el cable), ganando velocidad, sin tocar el fondo
  let vMax = 0, minSobreSuelo = Infinity;
  const r2 = correr(f, c, c => {
    if (c.colgado) { vMax = Math.max(vMax, c.vx); assert.ok(Math.abs(alturaCable(tr, c.x) - AJUSTES.colgar - c.y) < 1e-6); minSobreSuelo = Math.min(minSobreSuelo, c.y - Math.max(m.suelo(c.x), m.agua)); }
    return {};
  }, (c, t) => c.enSuelo && t > 0.5, 10);
  assert.ok(!hay(r2, 'caida') && !hay(r2, 'lava'), 'no cae');
  assert.ok(hay(r2, 'soltar'), 'suelta al final del cable');
  assert.ok(vMax > 12, `baja deprisa (${vMax.toFixed(1)} m/s)`);
  assert.ok(minSobreSuelo > 1, 'nunca roza el suelo');
  assert.ok(c.enSuelo && c.x > tr.x1 - 3 && Math.abs(c.y - m.suelo(c.x)) < 0.05 && c.y > 7, `aterriza al otro lado (x=${c.x.toFixed(1)}, y=${c.y.toFixed(1)})`);
});

test('tirolina: soltándose en la corriente de aire y planeando se llega a la gema 1 y luego al otro lado', async () => {
  const { Fisica2D } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const gema = m.gemas.find(g => g.orden === 1), w = m.vientos[0];
  const { c } = await agarrarTirolina(f);
  // colgado hasta la corriente de aire, y ahí se suelta de un salto
  let r = correr(f, c, c => ({ saltarPulsado: c.colgado && c.x > w.x0 + 0.6, saltar: true }), c => !c.colgado, 6);
  assert.ok(c.x > w.x0 && c.x < w.x1, 'se suelta en la corriente');
  // manteniendo Espacio planea y la corriente lo sube hasta la gema
  let yMax = c.y, cogida = false;
  r = correr(f, c, c => {
    yMax = Math.max(yMax, c.y);
    if (Math.abs(gema.x - c.x) < 1.2 && gema.y >= c.y - 1 && gema.y <= c.y + 2.9) cogida = true;
    const centro = (w.x0 + w.x1) / 2;
    return { saltar: true, der: c.x < centro - 0.5, izq: c.x > centro + 0.5 };
  }, () => cogida, 12);
  assert.ok(cogida, `llega a la gema 1 (y máx ${yMax.toFixed(1)}, gema ${gema.y.toFixed(1)})`);
  // y planeando hacia la derecha (y dejando de planear al pasar el borde) aterriza al otro lado del barranco
  r = correr(f, c, c => ({ saltar: c.x < -100, der: c.x < -97 }), c => c.enSuelo, 12);
  assert.ok(!hay(r, 'caida') && c.enSuelo && c.x > -104 && c.y > 7, `aterriza al otro lado (x=${c.x.toFixed(1)}, y=${c.y.toFixed(1)})`);
});

test('pluma: con doble salto se alcanza la gema 2 sobre la columna; sin él, no', async () => {
  const { Fisica2D } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const gema = m.gemas.find(g => g.orden === 2);
  const col = m.plataformas.find(p => p.id === ids.col3);
  const alcance = async doble => {
    const c = await enSuelo(f, gema.x, col.y1);
    assert.strictEqual(c.soporte, col, 'de pie sobre la columna');
    c.dobleSalto = doble;
    let yMax = c.y, saltos = 0;
    correr(f, c, (c, t) => {
      yMax = Math.max(yMax, c.y);
      return { saltar: true, saltarPulsado: t === 0 || (t > 0.1 && c.vy < 0.5 && c.vy > -0.5 && !c.usoDoble) };
    }, (c, t, ev) => { saltos += ev.filter(q => q.tipo === 'salto').length; return c.enSuelo && t > 0.3; }, 4);
    return { yMax, saltos };
  };
  const sin = await alcance(false), con = await alcance(true);
  assert.ok(sin.yMax + 2.9 < gema.y, `sin pluma no llega (${(sin.yMax + 2.9).toFixed(2)} < ${gema.y.toFixed(2)})`);
  assert.ok(con.saltos === 2 && con.yMax + 2.9 >= gema.y, `con pluma llega (${(con.yMax + 2.9).toFixed(2)} ≥ ${gema.y.toFixed(2)})`);
});

test('las columnas del templo se suben sin la pluma (la ruta no la necesita)', async () => {
  const { Fisica2D, AJUSTES } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const cols = [ids.col1, ids.col2, ids.col3].map(id => m.plataformas.find(p => p.id === id));
  // de una a la siguiente, corriendo y saltando
  for (let k = 0; k < cols.length; k++) {
    const desde = k ? cols[k - 1] : null, hasta = cols[k];
    const x0 = desde ? desde.x1 - 0.5 : hasta.x0 - 4, y0 = desde ? desde.y1 : m.suelo(hasta.x0 - 4);
    let ok = false;
    for (const v of [AJUSTES.vAndar, AJUSTES.vCorrer]) {
      const c = await enSuelo(f, x0, y0);
      c.vx = v;
      const dest = (hasta.x0 + hasta.x1) / 2;
      correr(f, c, (c, t) => ({ der: c.vy > 0 || t < 0.05 || c.x < dest - 0.3, izq: c.vy <= 0 && t > 0.05 && c.x > dest + 0.3, correr: v > AJUSTES.vAndar, saltar: c.vy > 0 || t < 0.02, saltarPulsado: t < 0.02 }),
        (c, t) => t > 0.1 && c.enSuelo, 4);
      if (c.soporte === hasta) ok = true;
    }
    assert.ok(ok, 'se sube a la columna ' + (k + 1));
  }
});

test('lava: quema al caer en ella (y no en el puente de piedra que cruza la grieta)', async () => {
  const { Fisica2D } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const lv = m.lavas.find(l => l.id === ids.lava);
  let c = await enSuelo(f, lv.x0 - 3);
  let r = correr(f, c, () => ({ der: true }), (c, t, ev) => ev.some(q => q.tipo === 'lava'), 4);
  assert.ok(hay(r, 'lava') && !hay(r, 'caida'), 'se quema en el lago de lava');
  // el puente de piedra se cruza andando
  const gr = m.lavas.find(l => l.id === ids.grieta);
  c = await enSuelo(f, gr.x0 - 3);
  r = correr(f, c, () => ({ der: true }), c => c.x > gr.x1 + 3, 10);
  assert.ok(!hay(r, 'lava') && !hay(r, 'caida') && c.x > gr.x1 + 3 && c.enSuelo, 'cruza el puente sobre la grieta');
});

test('el ascensor lleva a la repisa del cofre', async () => {
  const { Fisica2D, crearCuerpo } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const asc = m.plataformas.find(p => p.id === ids.ascensor), rep = m.plataformas.find(p => p.id === ids.repisa);
  const cofre = m.cofres[0];
  assert.ok(cofre.x > rep.x0 && cofre.x < rep.x1 && Math.abs(cofre.y - rep.y1) < 0.05, 'el cofre está en la repisa');
  // de pie en el ascensor cuando está abajo; al llegar arriba salta a la derecha
  const periodo = asc.mov.periodo;
  let tAbajo = 0;
  let yMin = Infinity; for (let t = 0; t < periodo; t += 0.01) { f.actualizarPlataformas(t); if (asc.cy1 < yMin) { yMin = asc.cy1; tAbajo = t; } }
  f.actualizarPlataformas(tAbajo, true);
  const c = crearCuerpo((asc.cx0 + asc.cx1) / 2, asc.cy1); c.soporte = asc;
  let saltado = false;
  const r = correr(f, c, c => {
    const arriba = asc.cy1 > yMin + 2 * asc.mov.amplitud - 0.3;
    if (!saltado && arriba && c.soporte === asc) { saltado = true; return { der: true, saltar: true, saltarPulsado: true }; }
    return { der: saltado && c.x < cofre.x - 1, saltar: saltado && c.vy > 0 };
  }, (c, t) => saltado && c.enSuelo && t > 0.2 && c.soporte !== asc, periodo * 2, tAbajo);
  assert.ok(!hay(r, 'caida') && c.soporte === rep, `llega a la repisa (soporte ${c.soporte && (c.soporte.id || c.soporte.tipo)})`);
});

test('nivel 3: cada salto de la ruta sobre la lava se puede hacer', async () => {
  const { Fisica2D, AJUSTES } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  for (const s of esc.juego.saltos) {
    let ok = false;
    const intentos = [];
    for (const v of [AJUSTES.vAndar, 10, AJUSTES.vCorrer]) {
      const c = await enSuelo(f, s.desde.x, s.desde.y);
      c.vx = v;
      const dest = s.hasta === 'suelo' ? (s.x0 + Math.min(s.x1, s.x0 + 3)) / 2 : (() => { const p = m.plataformas.find(q => q.id === s.hasta); return (p.x0 + p.x1) / 2; })();
      let despego = false;
      const r = correr(f, c, (c, t) => {
        const dir = c.vy > 0 || t < 0.05 ? 1 : (c.x < dest - 0.4 ? 1 : c.x > dest + 0.4 ? -1 : 0);
        return { der: dir > 0, izq: dir < 0, correr: v > AJUSTES.vAndar, saltar: t === 0 || c.vy > 0, saltarPulsado: t === 0 };
      }, (c, t, ev) => { if (ev.some(q => q.tipo === 'salto')) despego = true; return ev.some(q => q.tipo === 'lava' || q.tipo === 'caida') || (despego && c.enSuelo); }, 5);
      const quemado = hay(r, 'lava') || hay(r, 'caida');
      const bien = !quemado && c.enSuelo && (s.hasta === 'suelo' ? c.soporte && c.soporte.tipo === 'terreno' && c.x >= s.x0 - 0.5 : c.soporte && c.soporte.id === s.hasta);
      intentos.push(`v=${v}: ${quemado ? 'lava' : (c.soporte && (c.soporte.id || c.soporte.tipo)) + ' x=' + c.x.toFixed(1)}`);
      if (bien) ok = true;
    }
    assert.ok(ok, `salto desde ${JSON.stringify(s.desde)} a ${s.hasta}: ${intentos.join(' | ')}`);
  }
});
