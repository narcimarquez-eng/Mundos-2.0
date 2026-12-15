// Juego 2.5D, nivel 2 «Río de las Cascadas» (plantilla 'plataformas_25d_rio'): pozas donde se nada, puentes, una cueva
// que se atraviesa por dentro (con techo y un abismo con puente) y la física del nado (js/juego25d/fisica.mjs).
const test = require('node:test');
const assert = require('node:assert');
const E = require('../js/escenario-core.js');
const P = require('../js/plataformas-25d.js');
const R = require('../js/plataformas-25d-rio.js');

P.registrar(E);
R.registrar(E);
const esc = E.crear({ plantilla: 'plataformas_25d_rio', semilla: 1 });
const ids = esc.juego.ids;
let F = null;
const fisica = async () => F || (F = await import('../js/juego25d/fisica.mjs'));
let M = null;
const mundo = () => M || (M = P.extraerMundo2D(esc, E));

// Avanza la simulación con guion(c, t) → entrada hasta que fin(c, t, sucesos) sea cierto. Devuelve los sucesos.
function correr(f, c, guion, fin, tMax) {
  const dt = 1 / 60, todos = [];
  let t = 0;
  while (t < (tMax || 6)) {
    const ev = f.avanzar(c, guion(c, t), dt, t + dt);
    t += dt;
    todos.push(...ev);
    if (fin && fin(c, t, ev)) break;
  }
  return { t, sucesos: todos };
}

// Cuerpo nadando en la poza (en reposo en la superficie)
async function enElAgua(f, idAgua, x) {
  const { crearCuerpo } = await fisica();
  const aw = mundo().aguas.find(a => a.id === idAgua);
  const c = crearCuerpo(x, aw.y - 1.4);
  c.enSuelo = false; c.soporte = null;
  correr(f, c, () => ({}), null, 2.5);
  return { c, aw };
}

test('la plantilla del río crea el nivel 2 con agua, puentes y una cueva', () => {
  assert.ok(E.PLANTILLAS.plataformas_25d_rio, 'plantilla registrada');
  assert.strictEqual(esc.juego.tipo, 'plataformas_25d');
  assert.strictEqual(esc.juego.nivel, 2);
  const m = mundo();
  assert.ok(m.inicio && m.meta && m.meta.x > m.inicio.x + 400, 'inicio y meta, nivel largo');
  assert.strictEqual(m.gemas.length, 3);
  assert.strictEqual(m.controles.length, 3);
  assert.ok(m.monedas.length >= 60);
  // cuatro zonas de agua donde se nada (las charcas de decorado no cuentan)
  assert.deepStrictEqual(m.aguas.map(a => a.id).sort(), [ids.poza1, ids.lago, ids.poza2, ids.canal].sort());
  for (const a of m.aguas) assert.ok(m.suelo((a.x0 + a.x1) / 2) < a.y - 2, 'la poza ' + a.id + ' cubre');
  // puentes: el colgante de la garganta y el de madera del río dan tableros pisables
  for (const id of [ids.puente1, ids.puente2]) assert.ok(m.plataformas.filter(p => p.puente === id).length > 10, 'tablero del puente ' + id);
  // cascadas
  assert.strictEqual(esc.elementos.filter(e => e.tipo === 'cascada').length, 5);
  // la cueva está en el carril: techo sólido, un abismo y su puente
  assert.strictEqual(m.cuevas.length, 1);
  const cv = m.cuevas[0];
  assert.ok(cv.x1 - cv.x0 > 50, 'la cueva se atraviesa (' + (cv.x1 - cv.x0).toFixed(1) + ' m)');
  assert.ok(cv.techo.length > 20 && cv.techo.every(q => q.y > cv.suelo + 4.5), 'hay techo y cabe el robot');
  assert.strictEqual(cv.abismos.length, 1);
  assert.strictEqual(cv.puentes.length, 1);
  const ab = cv.abismos[0], pb = cv.puentes[0];
  assert.ok(pb.xa < ab.x0 && pb.xb > ab.x1, 'el puente cruza el abismo');
  assert.ok(m.suelo((ab.x0 + ab.x1) / 2) < m.muerteY, 'el abismo es mortal');
  assert.ok(m.plataformas.some(p => p.techo && p.tipo === 'solido'));
  // salida y meta en tierra firme
  assert.ok(m.suelo(m.inicio.x) > m.agua + 2 && m.suelo(m.meta.x) > m.agua + 2);
});

test('el nivel 2 se guarda y se vuelve a abrir igual', () => {
  const datos = JSON.parse(JSON.stringify(E.serializar(esc)));
  const { escenario } = E.deserializar(datos);
  const a = mundo(), b = P.extraerMundo2D(escenario, E);
  assert.strictEqual(b.plataformas.length, a.plataformas.length);
  assert.strictEqual(b.monedas.length, a.monedas.length);
  assert.strictEqual(b.aguas.length, a.aguas.length);
  assert.strictEqual(b.cuevas.length, a.cuevas.length);
  for (const x of [-200, -90, -25, 40, 90, 200]) assert.ok(Math.abs(b.suelo(x) - a.suelo(x)) < 1e-4);
});

test('nado: se cae a la poza, se flota con el pecho fuera, se bucea con ↓ y se vuelve a subir', async () => {
  const { Fisica2D, crearCuerpo, AJUSTES } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const aw = m.aguas.find(a => a.id === ids.poza1);
  // andando desde la orilla se cae al agua: chapuzón, sin morir
  const c = crearCuerpo(aw.x0 - 4, m.suelo(aw.x0 - 4));
  let r = correr(f, c, (c, t) => ({ der: t < 1.2 }), null, 4);
  assert.ok(r.sucesos.some(s => s.tipo === 'chapuzon'), 'chapuzón');
  assert.ok(!r.sucesos.some(s => s.tipo === 'caida'), 'en la poza no se muere');
  assert.ok(c.nadando, 'nada');
  const pecho = () => c.y + AJUSTES.alto * AJUSTES.pecho;
  assert.ok(Math.abs(pecho() - aw.y) < 0.25, `flota con el pecho en la superficie (${(pecho() - aw.y).toFixed(2)})`);
  // bucear
  correr(f, c, () => ({ abajo: true }), null, 1.6);
  assert.ok(c.y < aw.y - 2.5 && c.nadando, `bucea (y=${c.y.toFixed(2)})`);
  assert.ok(c.y >= m.suelo(c.x) - 1e-6, 'no atraviesa el fondo');
  // soltando, vuelve a la superficie
  correr(f, c, () => ({}), null, 3);
  assert.ok(Math.abs(pecho() - aw.y) < 0.25, 'vuelve a flotar');
  // nadar hacia la derecha avanza, y a brazadas se sube
  const x0 = c.x;
  r = correr(f, c, (c, t) => ({ der: true, saltarPulsado: Math.abs(t - 0.5) < 0.01 }), null, 1);
  assert.ok(c.x > x0 + 3 && c.x < x0 + 8, 'nada a unos 5 m/s');
});

test('nado: desde cada poza se sale de un salto a la orilla de la derecha', async () => {
  const { Fisica2D } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  for (const s of esc.juego.salidasAgua) {
    const { c, aw } = await enElAgua(f, s.agua, s.x - 2.5);
    assert.ok(c.nadando, 'nada en ' + s.agua);
    // nada hasta la orilla y salta (pulsando al llegar)
    let pulsado = false;
    const r = correr(f, c, (c, t) => {
      const e = { der: true };
      if (!pulsado && c.nadando && (c.x > s.x - 0.6 || t > 1.5)) { e.saltarPulsado = true; e.saltar = true; pulsado = true; }
      else if (pulsado && c.vy > 0) e.saltar = true;
      return e;
    }, (c, t, ev) => ev.some(q => q.tipo === 'aterrizar'), 4);
    const at = r.sucesos.find(q => q.tipo === 'aterrizar');
    assert.ok(at && (at.soporte.tipo === 'terreno' || at.soporte.puente) && c.x >= s.hasta - 1.5 && c.y > aw.y + 0.5,
      `sale de ${s.agua} a la orilla (x=${c.x.toFixed(2)}, y=${c.y.toFixed(2)}, nadando=${c.nadando})`);
  }
});

test('nado: el géiser del fondo de la Gran Poza lanza hasta la gema 3', async () => {
  const { Fisica2D } = await fisica();
  const m = mundo(), f = new Fisica2D(m);
  const g = m.geiseres.find(q => q.x > 30 && q.x < 50);
  const gema = m.gemas.find(q => q.orden === 3);
  assert.ok(g && gema && g.y < m.aguas.find(a => a.id === ids.poza2).y, 'géiser bajo el agua');
  const { c } = await enElAgua(f, ids.poza2, g.x);
  let yMax = -Infinity;
  const r = correr(f, c, c => { yMax = Math.max(yMax, c.y); return { abajo: true }; },
    (c, t, ev) => ev.some(q => q.tipo === 'geiser'), 6);
  assert.ok(r.sucesos.some(q => q.tipo === 'geiser'), 'el géiser lanza al que bucea encima');
  yMax = c.y;
  correr(f, c, c => { yMax = Math.max(yMax, c.y); return {}; }, c => c.vy < 0, 3);
  // el juego coge la gema si queda entre 1 m por debajo de los pies y 2,9 m por encima
  assert.ok(yMax + 2.9 >= gema.y && yMax < gema.y + 3, `llega a la gema (y máx ${yMax.toFixed(2)}, gema ${gema.y.toFixed(2)})`);
});

test('cueva: se cruza andando por el puente del abismo sin caer y el techo para la cabeza', async () => {
  const { Fisica2D, crearCuerpo } = await fisica();
  const m = mundo(), f = new Fisica2D(m), cv = m.cuevas[0];
  const c = crearCuerpo(cv.x0 - 6, m.suelo(cv.x0 - 6));
  const caja = m.plataformas.find(p => p.tipo === 'solido' && !p.techo && p.x0 > cv.x0 && p.x1 < cv.x1);
  const meta = caja ? caja.x0 - 1 : cv.x1 - 2;
  const r = correr(f, c, () => ({ der: true }), c => c.x >= meta - 0.5, 20);
  assert.ok(!r.sucesos.some(s => s.tipo === 'caida'), 'no cae al abismo');
  assert.ok(c.x >= meta - 0.5 && c.enSuelo, `cruza la cueva (x=${c.x.toFixed(2)})`);
  // un salto bajo el techo da con la cabeza
  const xs = (cv.techo[0].x0 + cv.techo[0].x1) / 2 + 3, c2 = crearCuerpo(xs, m.suelo(xs));
  f.actualizarPlataformas(0, true);
  const sp = f.soporte(c2.x, c2.y - 0.1, c2.y + 0.1); c2.soporte = sp.p;
  const r2 = correr(f, c2, (c, t) => ({ saltar: true, saltarPulsado: t < 0.02 }), (c, t) => t > 0.2 && c.enSuelo, 3);
  const techo = cv.techo.find(q => xs >= q.x0 && xs <= q.x1);
  const yMax = Math.max(...r2.sucesos.filter(s => s.tipo === 'cabezazo').map(s => s.y), -Infinity);
  assert.ok(r2.sucesos.some(s => s.tipo === 'cabezazo' && s.bloque.techo), 'cabezazo con el techo');
  assert.ok(yMax + f.A.alto <= techo.y + 0.05, 'no lo atraviesa');
});

test('nivel 2: cada salto de la ruta sobre el vacío se puede hacer', async () => {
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
        const dest = s.hasta === 'suelo' ? (s.x0 + Math.min(s.x1, s.x0 + 3)) / 2 : (() => { const p = m.plataformas.find(q => q.id === s.hasta); return (p.x0 + p.x1) / 2; })();
        let despego = false;
        const r = correr(f, c, (c, t) => {
          const dir = c.vy > 0 || t < 0.05 ? 1 : (c.x < dest - 0.4 ? 1 : c.x > dest + 0.4 ? -1 : 0);
          return { der: dir > 0, izq: dir < 0, correr: v > AJUSTES.vAndar, saltar: t === 0 || planear || c.vy > 0, saltarPulsado: t === 0 };
        }, (c, t, ev) => { if (ev.some(q => q.tipo === 'salto')) despego = true; return ev.some(q => q.tipo === 'caida' || q.tipo === 'chapuzon') || (despego && c.enSuelo); }, 6);
        const res = r.sucesos.some(q => q.tipo === 'caida' || q.tipo === 'chapuzon') ? null : c;
        const bien = res && res.enSuelo && (s.hasta === 'suelo'
          ? res.soporte && res.soporte.tipo === 'terreno' && res.x >= s.x0 - 0.5 && res.x <= s.x1 + 2 && Math.abs(res.y - s.y) < 0.8
          : res.soporte && res.soporte.id === s.hasta);
        intentos.push(`v=${v.toFixed(1)}${planear ? ' planeando' : ''}: ${!res ? 'al agua' : (res.soporte && (res.soporte.id || res.soporte.tipo)) + ' x=' + res.x.toFixed(1)}`);
        if (bien) ok = true;
      }
    }
    assert.ok(ok, `salto desde ${JSON.stringify(s.desde)} a ${s.hasta}: ${intentos.join(' | ')}`);
  }
});
