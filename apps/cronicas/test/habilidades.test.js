// Habilidades del héroe (lógica pura) y sus animaciones: node --test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const RAIZ = path.join(__dirname, '..'), js = f => import(pathToFileURL(path.join(RAIZ, 'js', f)).href);
const clips = f => { const b = fs.readFileSync(path.join(RAIZ, 'modelos', f)), g = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))); return new Map(g.animations.map(a => [a.name, Math.max(...a.samplers.map(s => g.accessors[s.input].max[0]))])); };

test('habilidades: tres por arma, bien escritas y con su animación', async () => {
  const H = await js('habilidades.js'), A = await js('armaduras.js'), ids = new Set();
  assert.deepStrictEqual(Object.keys(H.HABILIDADES).sort(), Object.keys(A.ARMAS).sort());
  for (const [arma, l] of Object.entries(H.HABILIDADES)) {
    const c = clips(`habilidades/${arma}.glb`); assert.strictEqual(l.length, 3); assert.ok(H.ICONO_ARMA[arma]);
    l.forEach((h, i) => {
      assert.ok(!ids.has(h.id), h.id); ids.add(h.id); assert.ok(h.nombre && h.icono && h.texto && /^#[0-9a-f]{6}$/.test(h.color), h.id);
      assert.ok(h.desde >= 0 && h.hasta <= c.get('h' + (i + 1)) + 0.02, `${h.id}: el clip dura ${c.get('h' + (i + 1))}`);
      h.golpes.forEach((g, k) => assert.ok(g >= h.desde && g <= h.hasta && (!k || g > h.golpes[k - 1]), h.id)); assert.ok(H.duracion(h) > 0.4 && H.duracion(h) < 2, h.id + ' dura ' + H.duracion(h));
      if (h.tipo === 'haz') assert.ok(H.momento(h, 0) + h.durante <= H.duracion(h) + 0.01, h.id);
    });
    assert.ok(l[0].recarga < l[1].recarga && l[1].recarga < l[2].recarga);
  }
});

test('habilidades: gastan aliento, tardan en volver y ninguna arma deja atrás a las demás', async () => {
  const H = await js('habilidades.js'), S = await js('estado.js'), j = S.crearEstadoJugador(S.crearPartida(), 'vitral'), h = H.habilidadesDe(j.arma)[0];
  assert.strictEqual(j.arma, 'baston'); const al = j.estamina; assert.strictEqual(H.usarHabilidad(j, 0), h); assert.strictEqual(j.estamina, al - h.aliento);
  assert.strictEqual(H.faltaHabilidad(j, 0), 'recarga'); assert.strictEqual(H.usarHabilidad(j, 0), null); assert.strictEqual(H.faltaHabilidad(j, 1), null);
  S.actualizarJugador(j, h.recarga + 0.01, {}); assert.strictEqual(H.faltaHabilidad(j, 0), null);
  j.estamina = 1; assert.strictEqual(H.faltaHabilidad(j, 0), 'aliento'); j.muerto = true; assert.strictEqual(H.faltaHabilidad(j, 0), 'no'); assert.strictEqual(H.faltaHabilidad(j, 7), 'no');
  const total = {}; for (const [a, l] of Object.entries(H.HABILIDADES)) total[a] = l.reduce((n, q) => n + H.danoTotal(q) / q.recarga, 0);
  const v = Object.values(total); assert.ok(Math.max(...v) / Math.min(...v) < 1.6, JSON.stringify(total));
});

test('habilidades: el grado y las mejoras las hacen más fuertes, y cambian con el arma que se lleva', async () => {
  const S = await js('estado.js'), A = await js('armaduras.js'), p = S.crearPartida(), j = S.crearEstadoJugador(p, 'draconico'), antes = S.danoHabilidad(j, 50);
  assert.strictEqual(j.arma, 'mandoble'); p.armaduras.pesada = 5; A.vestir(p, 'draconico', 'centinela'); j.recargas[0] = 4; S.recalcularJugador(j, p, 'draconico');
  assert.strictEqual(j.arma, 'espada'); assert.strictEqual(j.recargas[0], 4, 'cambiar de armadura no las recarga'); const con = S.danoHabilidad(j, 50); assert.ok(con >= antes);
  for (const h of ['arquera', 'vitral']) assert.ok(S.danoHabilidad(S.crearEstadoJugador({ ...p, armaduras: { ligera: 5, mago: 5 } }, h), 50) > S.danoHabilidad(S.crearEstadoJugador(null, h), 50), h);
  p.mejoras.filo = 3; assert.ok(S.danoHabilidad(S.crearEstadoJugador(p, 'draconico'), 50) > con);
});
