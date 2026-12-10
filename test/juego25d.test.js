// Juego de plataformas 2.5D: la plantilla 'plataformas_25d' crea un nivel jugable y la física 2D (js/juego25d/fisica.mjs)
// se comporta como se espera (saltos, plataformas de un sentido, bloques, paredes del terreno, fosos).
const test = require('node:test');
const assert = require('node:assert');
const E = require('../js/escenario-core.js');
const P = require('../js/plataformas-25d.js');

P.registrar(E);
const esc = E.crear({ plantilla: 'plataformas_25d', semilla: 1 });
let F = null;
const fisica = async () => F || (F = await import('../js/juego25d/fisica.mjs'));

function mundo(e) { return P.extraerMundo2D(e || esc, E); }

// Simula hasta aterrizar (o caer al agua). guion(c, t) → entrada
function simular(f, c, guion, tMax) {
  let t = 0, despego = false;
  const dt = 1 / 60;
  while (t < (tMax || 6)) {
    const ev = f.avanzar(c, guion(c, t), dt, t + dt);
    t += dt;
    if (ev.some(s => s.tipo === 'salto' || s.tipo === 'rebote')) despego = true;
    if (ev.some(s => s.tipo === 'caida')) return { cayo: true, t };
    if (despego && c.enSuelo) return { cayo: false, t, soporte: c.soporte, x: c.x, y: c.y };
  }
  return { cayo: false, t, soporte: c.soporte, x: c.x, y: c.y, sinAterrizar: true };
}

test('la plantilla crea un nivel 2.5D completo', () => {
  assert.ok(E.PLANTILLAS.plataformas_25d, 'plantilla registrada');
  assert.strictEqual(esc.terreno.tam, 640);
  assert.strictEqual(esc.terreno.res, 513);
  assert.strictEqual(esc.juego.tipo, 'plataformas_25d');
  const m = mundo();
  assert.ok(m.inicio && m.meta, 'inicio y meta');
  assert.ok(m.meta.x > m.inicio.x + 400, 'el nivel es largo');
  assert.strictEqual(m.gemas.length, 3);
  assert.strictEqual(m.controles.length, 3);
  assert.ok(m.monedas.length >= 60);
  assert.ok(m.plataformas.some(p => p.mov), 'hay plataformas móviles');
  assert.ok(m.plataformas.some(p => p.tipo === 'solido' && p.sorpresa > 0), 'hay bloques con monedas');
  assert.ok(m.plataformas.some(p => p.tipo === 'trampolin'));
  assert.ok(m.peligros.length >= 6 && m.geiseres.length === 1 && m.vientos.length === 1);
  // la salida y la meta están en tierra firme, por encima del agua
  assert.ok(m.suelo(m.inicio.x) > m.agua + 2 && m.suelo(m.meta.x) > m.agua + 2);
});

test('el nivel se guarda y se vuelve a abrir igual (es un escenario normal)', () => {
  const datos = JSON.parse(JSON.stringify(E.serializar(esc)));
  const { escenario } = E.deserializar(datos);
  const a = mundo(), b = mundo(escenario);
  assert.strictEqual(b.plataformas.length, a.plataformas.length);
  assert.strictEqual(b.monedas.length, a.monedas.length);
  assert.strictEqual(b.peligros.length, a.peligros.length);
  for (const x of [-250, -100, 0, 100, 200]) assert.ok(Math.abs(b.suelo(x) - a.suelo(x)) < 1e-4);
});

test('física: salto variable, de unos 4 m manteniendo y bajo si se suelta pronto', async () => {
  const { Fisica2D, crearCuerpo, AJUSTES } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const x0 = -275, y0 = m.suelo(x0);
  for (const [mantener, min, max] of [[true, 3.8, 4.6], [false, 0.6, 2.4]]) {
    const c = crearCuerpo(x0, y0);
    let yMax = y0;
    simular(f, c, (c, t) => { yMax = Math.max(yMax, c.y); return { saltar: mantener || t < 0.04, saltarPulsado: t === 0 }; });
    assert.ok(yMax - y0 >= min && yMax - y0 <= max, `altura de salto ${(yMax - y0).toFixed(2)} (mantener=${mantener})`);
    assert.ok(Math.abs(c.y - y0) < 0.05 && c.enSuelo, 'vuelve al suelo');
  }
  assert.ok(AJUSTES.vCorrer > AJUSTES.vAndar);
});

test('física: plataformas de un sentido, bloques sólidos y paredes del terreno', async () => {
  const { Fisica2D, crearCuerpo, TERRENO } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  // se atraviesa la repisa 1 desde abajo y se aterriza encima
  const r1 = m.plataformas.find(p => p.id === esc.juego.ids.repisa1);
  let c = crearCuerpo((r1.x0 + r1.x1) / 2, m.suelo((r1.x0 + r1.x1) / 2));
  let res = simular(f, c, (c, t) => ({ saltar: true, saltarPulsado: t === 0 }));
  assert.ok(!res.cayo && res.soporte === r1, 'aterriza en la repisa');
  assert.ok(Math.abs(c.y - r1.y1) < 1e-6);
  // bajo los bloques de suministros: la cabeza choca y suena el cabezazo
  const b = m.plataformas.find(p => p.sorpresa === 6);
  c = crearCuerpo((b.x0 + b.x1) / 2, m.suelo((b.x0 + b.x1) / 2));
  let cabezazo = null, yMax = c.y;
  simular(f, c, (c, t) => { yMax = Math.max(yMax, c.y); return { saltar: true, saltarPulsado: t === 0 }; });
  f.actualizarPlataformas(0, true);
  const c2 = crearCuerpo((b.x0 + b.x1) / 2, m.suelo((b.x0 + b.x1) / 2));
  for (let t = 0; t < 1.2 && !cabezazo; t += 1 / 60) cabezazo = f.avanzar(c2, { saltar: true, saltarPulsado: t === 0 }, 1 / 60, t).find(s => s.tipo === 'cabezazo');
  assert.ok(cabezazo && cabezazo.bloque === b, 'da con la cabeza en el bloque');
  assert.ok(yMax + f.A.alto <= b.y0 + 0.05, 'no lo atraviesa');
  // la pared de la mesa (x ≈ 150) para al que corre por abajo
  c = crearCuerpo(146, m.suelo(146));
  for (let t = 0; t < 2; t += 1 / 60) f.avanzar(c, { der: true, correr: true }, 1 / 60, t);
  assert.ok(c.x < 151 && c.enSuelo && c.soporte === TERRENO && Math.abs(c.y - 10) < 0.6, `se queda al pie de la pared (x=${c.x.toFixed(2)}, y=${c.y.toFixed(2)})`);
});

test('física: caer a un foso es caer al agua', async () => {
  const { Fisica2D, crearCuerpo } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const c = crearCuerpo(-172, m.suelo(-172));
  const res = simular(f, c, () => ({ der: true }), 4);
  assert.ok(res.cayo, 'cae al agua del primer foso');
});

test('se puede correr desde la salida hasta el primer foso sin caer', async () => {
  const { Fisica2D, crearCuerpo } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const c = crearCuerpo(m.inicio.x, m.inicio.y);
  let t = 0;
  while (c.x < -172 && t < 30) { const ev = f.avanzar(c, { der: true, correr: true }, 1 / 60, t + 1 / 60); t += 1 / 60; assert.ok(!ev.some(s => s.tipo === 'caida')); }
  assert.ok(c.x >= -172, 'llega al foso');
  assert.ok(t < 20, 'en un tiempo razonable');
});

test('cada salto de la ruta sobre el vacío se puede hacer con la física del juego', async () => {
  const { Fisica2D, crearCuerpo, AJUSTES } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  for (const s of esc.juego.saltos) {
    const intentos = [];
    let ok = false;
    for (const v of [AJUSTES.vAndar * 0.6, AJUSTES.vAndar, 10, AJUSTES.vCorrer]) {
      for (const planear of [false, true]) {
        f.actualizarPlataformas(0, true);
        const c = crearCuerpo(s.desde.x - 0.1, s.desde.y);
        const sp = f.soporte(c.x, c.y - 0.1, c.y + 0.1);
        assert.ok(sp, 'hay suelo en el punto de salto ' + JSON.stringify(s.desde));
        c.soporte = sp.p; c.vx = v;
        // como un jugador: hacia delante hasta pasar el punto más alto y luego hacia el centro del destino
        const dest = s.hasta === 'suelo' ? (s.x0 + Math.min(s.x1, s.x0 + 3)) / 2 : (() => { const p = m.plataformas.find(q => q.id === s.hasta); return (p.x0 + p.x1) / 2; })();
        const res = simular(f, c, (c, t) => {
          const dir = c.vy > 0 || t < 0.05 ? 1 : (c.x < dest - 0.4 ? 1 : c.x > dest + 0.4 ? -1 : 0);
          return { der: dir > 0, izq: dir < 0, correr: v > AJUSTES.vAndar, saltar: t === 0 || planear || c.vy > 0, saltarPulsado: t === 0 };
        });
        const bien = !res.cayo && !res.sinAterrizar && (s.hasta === 'suelo'
          ? res.soporte && res.soporte.tipo === 'terreno' && res.x >= s.x0 - 0.5 && res.x <= s.x1 + 2 && Math.abs(res.y - s.y) < 0.8
          : res.soporte && res.soporte.id === s.hasta);
        intentos.push(`v=${v.toFixed(1)}${planear ? ' planeando' : ''}: ${res.cayo ? 'cae' : (res.soporte && (res.soporte.id || res.soporte.tipo)) + ' x=' + (res.x || 0).toFixed(1)}`);
        if (bien) ok = true;
      }
    }
    assert.ok(ok, `salto desde ${JSON.stringify(s.desde)} a ${s.hasta}: ${intentos.join(' | ')}`);
  }
});
