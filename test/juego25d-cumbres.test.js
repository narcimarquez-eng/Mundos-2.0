// Juego 2.5D, nivel 4 «Cumbres Heladas» (plantilla 'plataformas_25d_cumbres', bioma nevado): de la noche al amanecer,
// el hielo patina, un tobogán de hielo lanza al lago helado, las placas de hielo se hunden al pisarlas y el agua del
// agujero congela, la poza termal se nada, un géiser lanza a la gema 1, la ventisca frena y empuja (gema 3) y la rampa
// helada solo se sube con carrerilla.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../js/escenario-core.js');
const P = require('../js/plataformas-25d.js');
const K = require('../js/plataformas-25d-cumbres.js');

P.registrar(E);
K.registrar(E);
const esc = E.crear({ plantilla: 'plataformas_25d_cumbres', semilla: 1 });
const ids = esc.juego.ids;
let F = null;
const fisica = async () => F || (F = await import('../js/juego25d/fisica.mjs'));
const mundo = () => P.extraerMundo2D(esc, E); // nuevo en cada prueba: las placas guardan su estado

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
// la misma regla que el juego para coger una gema
const tocaGema = (g, c) => Math.abs(g.x - c.x) <= 1.2 && g.y >= c.y - 1 && g.y <= c.y + 2.9;
async function nueva() {
  const { Fisica2D, crearCuerpo } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const en = (x, y) => {
    const c = crearCuerpo(x, y == null ? m.suelo(x) : y);
    f.actualizarPlataformas(0, true);
    const sp = f.soporte(c.x, c.y - 0.1, c.y + 0.1);
    if (sp) { c.y = sp.y; c.soporte = sp.p; }
    return c;
  };
  return { m, f, en };
}

test('la plantilla de las cumbres crea el nivel 4 nevado: hielo, placas, agua helada, poza, ventisca y monasterio', () => {
  assert.ok(E.PLANTILLAS.plataformas_25d_cumbres, 'plantilla registrada');
  assert.strictEqual(esc.juego.nivel, 4);
  assert.strictEqual(esc.terreno.bioma, 'nevado');
  const m = mundo();
  assert.ok(m.inicio && m.meta && m.meta.x > m.inicio.x + 400, 'inicio y meta, nivel largo');
  assert.strictEqual(m.meta.puerta, ids.puerta, 'la meta es la puerta del monasterio');
  assert.strictEqual(m.gemas.length, 3);
  assert.strictEqual(m.controles.length, 3);
  assert.ok(m.monedas.length >= 50);
  assert.strictEqual(m.hielos.length, 3, 'tobogán y lago, salida del lago y rampa helada');
  assert.deepStrictEqual(m.lavas.map(l => [l.id, l.helada]), [[ids.agujero, true]], 'el agujero del lago es agua helada');
  assert.deepStrictEqual(m.aguas.map(a => a.id), [ids.poza], 'la poza termal se nada');
  const placas = m.plataformas.filter(p => p.cae > 0);
  assert.deepStrictEqual(placas.map(p => p.id), ids.placas, 'cuatro placas de hielo que se hunden');
  assert.ok(placas.every(p => p.hielo), 'las placas patinan');
  assert.ok(m.vientos.length === 1 && m.vientos[0].fx < 0 && m.vientos[0].fy === 0, 'la ventisca sopla hacia atrás');
  assert.strictEqual(m.geiseres.length, 1);
  assert.ok(m.peligros.filter(p => p.clase === 'rodante').length >= 3, 'bolas de nieve');
  assert.ok(m.peligros.filter(p => p.clase === 'rodante').every(p => p.el.props.aspecto === 'bola_nieve'));
  assert.strictEqual(m.peligros.filter(p => p.clase === 'pendulo').length, 2, 'troncos helados');
  assert.ok(m.plataformas.filter(p => p.puente === ids.puente).length > 10, 'tablero del puente de cuerda');
  // de la noche al amanecer, y nieva más en el paso de la ventisca
  const h = esc.juego.horas;
  for (let k = 1; k < h.length; k++) assert.ok(h[k][0] > h[k - 1][0] && h[k][1] > h[k - 1][1], 'horas crecientes');
  assert.ok(K.horaEn(h, m.inicio.x) < 5.5 && K.horaEn(h, m.meta.x) > 8, 'empieza de noche y acaba de mañana');
  assert.strictEqual(esc.ambiente.clima, 'nieve');
  assert.ok(esc.ambiente.luna > 0, 'con luz de luna');
  const cl = esc.juego.clima.tramos, nevada = x => { for (let k = 1; k < cl.length; k++) if (x <= cl[k][0]) return cl[k - 1][1] + (cl[k][1] - cl[k - 1][1]) * (x - cl[k - 1][0]) / (cl[k][0] - cl[k - 1][0]); return cl[cl.length - 1][1]; };
  assert.ok(nevada(40) > 0.9 && nevada(-200) < 0.5 && nevada(220) < 0.1, 'ventisca en el paso, apenas nieva en la cumbre');
  for (const tipo of ['hoguera', 'cascada', 'geiser', 'casa_pueblo', 'monolito', 'antorcha', 'bosque', 'zona_deslizar'])
    assert.ok(esc.elementos.some(e => e.tipo === tipo), 'hay ' + tipo);
  assert.ok(esc.elementos.some(e => e.tipo === 'cascada' && e.props.estiloAgua === 'hielo'), 'cascada helada');
  assert.ok(esc.elementos.some(e => e.tipo === 'cascada' && e.props.estiloAgua === 'termal'), 'cascada termal');
});

test('el nivel 4 se guarda y se vuelve a abrir igual', () => {
  const datos = JSON.parse(JSON.stringify(E.serializar(esc)));
  const { escenario } = E.deserializar(datos);
  const a = mundo(), b = P.extraerMundo2D(escenario, E);
  for (const k of ['plataformas', 'monedas', 'lavas', 'aguas', 'hielos', 'vientos', 'geiseres']) assert.strictEqual(b[k].length, a[k].length, k);
  assert.deepStrictEqual(b.meta, a.meta);
  assert.deepStrictEqual(escenario.juego.clima, esc.juego.clima);
  assert.strictEqual(escenario.ambiente.luna, esc.ambiente.luna);
});

test('hielo: al soltar se patina mucho más que en la nieve', async () => {
  const { f, en } = await nueva();
  const frenada = async x => {
    const c = en(x);
    c.vx = 7.5;
    const x0 = c.x;
    correr(f, c, () => ({}), c => Math.abs(c.vx) < 0.05, 6);
    return c.x - x0;
  };
  const nieve = await frenada(-60), hielo = await frenada(-122);
  assert.ok(nieve < 1.5, `en la nieve frena enseguida (${nieve.toFixed(2)} m)`);
  assert.ok(hielo > nieve * 8, `en el hielo sigue patinando (${hielo.toFixed(2)} m)`);
  // y pulsando hacia atrás se para antes
  const c = en(-122); c.vx = 7.5; const x0 = c.x;
  correr(f, c, () => ({ izq: true }), c => c.vx <= 0, 6);
  assert.ok(c.x - x0 < hielo * 0.6, `frenando con la tecla contraria (${(c.x - x0).toFixed(2)} m)`);
});

test('tobogán de hielo: sin tocar nada baja solo y llega lanzado al lago helado', async () => {
  const { f, en } = await nueva();
  const c = en(-145);
  correr(f, c, () => ({}), c => c.x > -120 || !c.enSuelo && c.y < 0, 8);
  assert.ok(c.x > -120, `llega al lago (x = ${c.x.toFixed(1)})`);
  assert.ok(c.vx > 10, `lanzado (vx = ${c.vx.toFixed(1)} m/s)`);
});

test('placas de hielo: crujen al pisarlas, se hunden y el agua helada congela; luego vuelven', async () => {
  const { m, f, en } = await nueva();
  const placa = m.plataformas.find(p => p.id === ids.placas[1]);
  const c = en((placa.x0 + placa.x1) / 2, placa.y1);
  assert.strictEqual(c.soporte, placa, 'de pie en la placa');
  const r = correr(f, c, () => ({}), (c, t, ev) => ev.some(q => q.tipo === 'lava'), 5);
  const cruje = r.sucesos.find(q => q.tipo === 'cruje'), cae = r.sucesos.find(q => q.tipo === 'cae'), frio = r.sucesos.find(q => q.tipo === 'lava');
  assert.ok(cruje && cae && frio, 'cruje, cae y el robot toca el agua');
  assert.strictEqual(frio.helada, true, 'es agua helada (no lava)');
  assert.ok(r.t > 0.75, `aguanta un momento (${r.t.toFixed(2)} s)`);
  // lejos de ella, la placa vuelve
  c.x = -60; c.y = m.suelo(-60); c.vy = 0; c.enSuelo = true; c.soporte = null;
  const r2 = correr(f, c, () => ({}), (c, t, ev) => ev.some(q => q.tipo === 'vuelve'), 6, r.t);
  assert.ok(hay(r2, 'vuelve') && !placa.inactiva, 'la placa vuelve a su sitio');
  f.reiniciarCaidizas();
  assert.ok(m.plataformas.filter(p => p.cae > 0).every(p => !p.inactiva && !p.estadoCae));
});

test('nivel 4: cada salto obligado de la ruta (placas, bloque y pilar de la ventisca) se puede hacer', async () => {
  const { AJUSTES } = await fisica();
  for (const s of esc.juego.saltos) {
    let ok = false;
    const intentos = [];
    for (const v of [AJUSTES.vAndar, 10, AJUSTES.vCorrer]) {
      const { m, f, en } = await nueva();
      const c = en(s.desde.x, s.desde.y);
      c.vx = v;
      const dest = s.hasta === 'suelo' ? (s.x0 + Math.min(s.x1, s.x0 + 3)) / 2 : (() => { const p = m.plataformas.find(q => q.id === s.hasta); return (p.x0 + p.x1) / 2; })();
      let despego = false;
      const r = correr(f, c, (c, t) => {
        const dir = c.vy > 0 || t < 0.05 ? 1 : (c.x < dest - 0.4 ? 1 : c.x > dest + 0.4 ? -1 : 0);
        return { der: dir > 0, izq: dir < 0, correr: v > AJUSTES.vAndar, saltar: t === 0 || c.vy > 0, saltarPulsado: t === 0 };
      }, (c, t, ev) => { if (ev.some(q => q.tipo === 'salto')) despego = true; return ev.some(q => q.tipo === 'lava' || q.tipo === 'caida') || (despego && c.enSuelo); }, 5);
      const frio = hay(r, 'lava') || hay(r, 'caida');
      const bien = !frio && c.enSuelo && (s.hasta === 'suelo' ? c.soporte && c.soporte.tipo === 'terreno' && c.x >= s.x0 - 0.5 : c.soporte && c.soporte.id === s.hasta);
      intentos.push(`v=${v}: ${frio ? 'agua' : (c.soporte && (c.soporte.id || c.soporte.tipo)) + ' x=' + c.x.toFixed(1)}`);
      if (bien) ok = true;
    }
    assert.ok(ok, `salto desde ${JSON.stringify(s.desde)} a ${s.hasta}: ${intentos.join(' | ')}`);
  }
});

test('gema 2: se coge saltando de una placa a la siguiente (y no desde el hielo de la orilla)', async () => {
  const { m, f, en } = await nueva();
  const g = m.gemas.find(q => q.orden === 2);
  const placa = m.plataformas.find(p => p.id === ids.placas[1]), sig = m.plataformas.find(p => p.id === ids.placas[2]);
  let mejor = null;
  for (const x0 of [placa.x1 - 1.6, placa.x1 - 1.2, placa.x1 - 0.8]) for (const v of [4, 6, 7.5]) {
    const { f: f2, en: en2 } = await nueva();
    const c = en2(x0, placa.y1); c.vx = v;
    let cogida = false;
    correr(f2, c, (c, t) => ({ der: c.x < (sig.x0 + sig.x1) / 2, saltar: c.vy > 0 || t === 0, saltarPulsado: t === 0 }), (c, t, ev) => { if (tocaGema(g, c)) cogida = true; return t > 0.1 && c.enSuelo || ev.some(q => q.tipo === 'lava'); }, 3);
    if (cogida && c.soporte && c.soporte.id === sig.id) { mejor = { x0, v }; break; }
  }
  assert.ok(mejor, 'la gema 2 se coge entre la placa 2 y la 3 y se aterriza en la 3');
  // la gema no se alcanza desde la orilla de hielo
  const c = en(-99.3); let cogida = false;
  correr(f, c, (c, t) => ({ saltar: c.vy > 0 || t === 0, saltarPulsado: t === 0 }), (c, t) => { if (tocaGema(g, c)) cogida = true; return t > 0.1 && c.enSuelo; }, 3);
  assert.ok(!cogida, 'desde la orilla no');
});

test('poza termal: se nada en ella (no congela) y se sale por el otro lado', async () => {
  const { m, f, en } = await nueva();
  const pz = m.aguas[0];
  const c = en(pz.x0 - 2);
  const r = correr(f, c, (c, t) => ({ der: true, saltar: c.vy > 0 || (c.nadando && c.x > pz.x1 - 3), saltarPulsado: c.nadando && c.x > pz.x1 - 3 && Math.floor(t * 4) % 2 === 0 }), (c, t) => !c.nadando && c.enSuelo && c.x > pz.x1 + 0.5, 12);
  assert.ok(hay(r, 'chapuzon'), 'se mete en el agua');
  assert.ok(!hay(r, 'lava') && !hay(r, 'caida'), 'el agua templada no mata');
  assert.ok(c.x > pz.x1 + 0.5 && c.enSuelo, `sale por el otro lado (x = ${c.x.toFixed(1)})`);
});

test('géiser: lanza al robot hasta la repisa de la gema 1', async () => {
  const { m, f, en } = await nueva();
  const gs = m.geiseres[0], g = m.gemas.find(q => q.orden === 1);
  const repisa = m.plataformas.find(p => p.id === ids.repisaGeiser);
  const c = en(gs.x);
  let cogida = false;
  // espera de pie sobre el géiser; al salir disparado, se dirige a la repisa
  correr(f, c, (c) => ({ der: c.vy < 12 && !c.enSuelo && c.x < (repisa.x0 + repisa.x1) / 2 }),
    (c, t) => { if (tocaGema(g, c)) cogida = true; return c.enSuelo && c.soporte === repisa; }, 10);
  assert.strictEqual(c.soporte, repisa, `aterriza en la repisa (x ${c.x.toFixed(1)}, y ${c.y.toFixed(1)})`);
  assert.ok(cogida, 'y coge la gema 1');
  // sin el géiser la repisa queda muy alta
  assert.ok(repisa.y1 - m.suelo(gs.x) > 10);
});

test('ventisca: contra el viento se avanza más despacio, pero corriendo se saltan las grietas', async () => {
  const { m, f, en } = await nueva();
  const avance = (x) => { const c = en(x); const x0 = c.x; correr(f, c, () => ({ der: true }), null, 2); return c.x - x0; };
  const sin = avance(-12), con = avance(10);
  assert.ok(con < sin * 0.75, `andando contra la ventisca avanza menos (${con.toFixed(1)} m frente a ${sin.toFixed(1)} m)`);
  for (const id of ['grieta1', 'grieta2']) {
    const cu = K.CUENCAS.find(q => q.id === id);
    const c = en(cu.x0 - 7);
    const r = correr(f, c, (c, t) => ({ der: true, correr: true, saltar: c.vy > 0 || c.x > cu.x0 - 1.2, saltarPulsado: c.enSuelo && c.x > cu.x0 - 1.2 }), (c) => c.x > cu.x1 + 1 && c.enSuelo, 5);
    assert.ok(!hay(r, 'caida') && c.x > cu.x1, `corriendo salta la ${id} (x = ${c.x.toFixed(1)})`);
  }
  // de pie en la nieve el viento no arrastra
  const c = en(30); const x0 = c.x;
  correr(f, c, () => ({}), null, 2);
  assert.ok(Math.abs(c.x - x0) < 0.3, 'quieto en la nieve aguanta');
  void m;
});

test('ventisca: el bloque y el pilar de hielo se suben desde la izquierda (contra el viento) y arriba está la gema 3', async () => {
  const { m, f, en } = await nueva();
  const g = m.gemas.find(q => q.orden === 3), pilar = m.plataformas.find(p => p.id === ids.pilar), bloque = m.plataformas.find(p => p.id === ids.bloque);
  assert.ok(bloque.x1 <= pilar.x0 + 0.01, 'el bloque (escalón) está antes del pilar');
  const salto = (c, t) => ({ saltar: c.vy > 0 || t === 0, saltarPulsado: t === 0 });
  // del suelo al bloque, corriendo hacia la derecha contra el viento
  const c = en(bloque.x0 - 6);
  const pulsa = c => c.enSuelo && c.x > bloque.x0 - 3.5 && c.x < bloque.x0;
  correr(f, c, (c) => ({ der: true, correr: true, saltar: c.vy > 0 || pulsa(c), saltarPulsado: pulsa(c) }),
    (c, t) => c.enSuelo && c.soporte === bloque, 4);
  assert.strictEqual(c.soporte, bloque, `sube al bloque (x ${c.x.toFixed(1)}, y ${c.y.toFixed(1)})`);
  // del bloque al pilar: un salto hacia la derecha
  correr(f, c, (c, t) => Object.assign({ der: c.x < (pilar.x0 + pilar.x1) / 2 }, salto(c, t)), (c, t) => t > 0.1 && c.enSuelo, 3);
  assert.strictEqual(c.soporte, pilar, `sube al pilar (x ${c.x.toFixed(1)}, y ${c.y.toFixed(1)})`);
  // arriba, desde el lado derecho del pilar, un salto en el sitio: el viento lo lleva hasta la gema y cae en el pilar
  correr(f, c, c => ({ der: c.x < pilar.x1 - 0.9 }), c => c.x >= pilar.x1 - 0.9 && Math.abs(c.vx) < 0.5, 3);
  let cogida = false;
  correr(f, c, salto, (c, t) => { if (tocaGema(g, c)) cogida = true; return t > 0.1 && c.enSuelo; }, 3);
  assert.ok(cogida, 'desde lo alto del pilar se coge la gema 3');
  assert.strictEqual(c.soporte, pilar, 'y vuelve a caer en el pilar');
  // y se baja por la derecha para seguir
  correr(f, c, () => ({ der: true, correr: true }), (c, t) => c.enSuelo && c.soporte && c.soporte.tipo === 'terreno' && c.x > pilar.x1, 4);
  assert.ok(c.x > pilar.x1 && c.soporte.tipo === 'terreno', 'baja por el otro lado y sigue');
  // desde el bloque o el suelo no se llega a la gema
  for (const [x, y] of [[(bloque.x0 + bloque.x1) / 2, bloque.y1], [g.x + 3, null]]) {
    const d = en(x, y); let co = false;
    correr(f, d, salto, (d, t) => { if (tocaGema(g, d)) co = true; return t > 0.1 && d.enSuelo; }, 3);
    assert.ok(!co, `desde x ${x.toFixed(1)} no se llega`);
  }
});

test('rampa helada: parado no se sube (resbala), con carrerilla sí', async () => {
  const { f, en } = await nueva();
  const [a, b] = K.HIELOS[2];
  let c = en(a + 1);
  correr(f, c, () => ({ der: true, correr: true }), null, 4);
  assert.ok(c.x < b - 4, `sin carrerilla no llega arriba (x = ${c.x.toFixed(1)})`);
  c = en(a - 14);
  correr(f, c, () => ({ der: true, correr: true }), c => c.x > b + 1, 6);
  assert.ok(c.x > b + 1, `con carrerilla sube la rampa (x = ${c.x.toFixed(1)})`);
});
