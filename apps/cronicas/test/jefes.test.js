// Jefes de los Sellos (apps/cronicas/js/jefes.js): cuándo esperan, el haz de Raigón y la canción de Ondina.
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const js = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('el jefe espera entre la prueba y el Sello, también al cargar la partida', async () => {
  const J = await js('jefes.js'), S = await js('estado.js'), otra = p => S.deserializarPartida(S.serializarPartida(p));
  const p = S.crearPartida(); assert.deepStrictEqual(J.jefesPendientes(p), []);
  p.totems.resuelto = true; assert.deepStrictEqual(J.jefesPendientes(otra(p)), ['bosque']);
  p.resonancia.resuelto = true; assert.deepStrictEqual(J.jefesPendientes(otra(p)), ['bosque', 'cascada']);
  p.sellos.bosque = p.sellos.cascada = true; assert.deepStrictEqual(J.jefesPendientes(otra(p)), []); // Sellos de partidas anteriores
  p.braseros.resuelto = true; assert.deepStrictEqual(J.jefesPendientes(otra(p)), ['bastion']);
  p.sellos.bastion = true; assert.deepStrictEqual(J.jefesPendientes(otra(p)), []);
});

test('cada jefe tiene su escena, sus ecos y una reliquia que hace algo', async () => {
  const J = await js('jefes.js'), S = await js('estado.js'), { ESCENAS } = await js('escenas.js'), base = S.crearEstadoJugador({}, 'soldado');
  for (const d of Object.values(J.JEFES)) { assert.ok(ESCENAS[d.escena].some(q => q.jefe) && S.AJUSTES.ecos[d.tipo] > S.AJUSTES.ecos.campeon); assert.ok(d.sale > d.entra + 20); }
  assert.ok(S.crearEstadoJugador({ reliquias: ['perla'] }, 'soldado').costeLanza < base.costeLanza);
  const j = S.crearEstadoJugador({ reliquias: ['savia'] }, 'soldado'); j.vida = 1; assert.ok(S.beberVial(j)); assert.strictEqual(j.vida, 1 + Math.round(S.AJUSTES.curaVial * 1.25));
  base.vida = 1; S.beberVial(base); assert.strictEqual(base.vida, 1 + S.AJUSTES.curaVial);
  const q = S.crearEstadoJugador({ reliquias: ['cuerno'] }, 'soldado'), n = S.crearEstadoJugador({}, 'soldado'); for (const k of [q, n]) { k.esencia = k.esenciaMax; assert.ok(S.activarSobrecarga(k)); } assert.ok(q.sobrecarga > n.sobrecarga * 1.3);
  assert.ok(J.CORAZA.dura < 0.25 && J.CORAZA.herida >= 1);
});

test('Raigón: distancia al haz y dónde despierta', async () => {
  const { distanciaATramo: d, lejosDelHaz } = await js('jefes.js'), t = [0, 0, 10, 0];
  assert.strictEqual(d(5, 3, t), 3); assert.strictEqual(d(14, 3, t), 5); assert.strictEqual(d(-3, 4, t), 5); assert.strictEqual(d(3, 4, [0, 0, 0, 0]), 5);
  assert.deepStrictEqual(lejosDelHaz([[5, 1], [5, 9], [0, 2]], [t]), [5, 9]); assert.deepStrictEqual(lejosDelHaz([[1, 1], [2, 2]], []), [1, 1]);
});

test('Ondina: la canción crece con el combate y se responde en orden', async () => {
  const { componerCancion, responder, parte } = await js('jefes.js');
  assert.deepStrictEqual([1, 0.67, 0.6, 0.34, 0.2, 0].map(parte), [1, 1, 2, 2, 3, 3]);
  for (let i = 0; i < 200; i++) { const c = componerCancion(3); assert.ok(c.notas.length === 3 && c.notas.every((n, k) => n >= 0 && n < 3 && n !== c.notas[k - 1])); }
  assert.ok(componerCancion(3).tiempo > componerCancion(1).tiempo);
  const c = { notas: [2, 0], dadas: 0 }; assert.strictEqual(responder(c, 1), 'fallo'); assert.strictEqual(c.dadas, 0); assert.strictEqual(responder(c, 2), 'acierto'); assert.strictEqual(responder(c, 0), 'completa');
});

test('Gromak: contra qué pebetero se estrella, y todos quedan a su alcance', async () => {
  const { pebeteroEn, PEBETEROS, FRAGUA, CHOQUE } = await js('jefes.js'), si = () => true, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), c = [FRAGUA.x, FRAGUA.z], T = [FRAGUA.templete.x, FRAGUA.templete.z];
  PEBETEROS.forEach(([x, z], i) => {
    const k = 17.4 / d(c, [x, z]), fin = [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]; // embestida desde el centro hacia él
    assert.strictEqual(pebeteroEn(...c, ...fin, si), i); assert.strictEqual(pebeteroEn(...c, ...fin, q => q !== i), -1); assert.strictEqual(pebeteroEn(...fin, fin[0] + (x - c[0]), fin[1] + (z - c[1]), si), -1);
    assert.ok(d(c, [x, z]) < 17.5 && d(T, [x, z]) > FRAGUA.templete.r + CHOQUE); for (const q of PEBETEROS) assert.ok(q === PEBETEROS[i] || d(q, [x, z]) > 12);
  });
  assert.strictEqual(pebeteroEn(-190, -133, -140, -140, si), 0); // de dos en fila, el primero
});
