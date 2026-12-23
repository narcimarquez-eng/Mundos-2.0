// Prueba de rendimiento (js/rendimiento-nucleo.js)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', f)).href);
const r = (fps, extra) => Object.assign({ fps, fpsPeor: fps * 0.7, tirones: 0, cpu: 5, ancho: 100, alto: 50, carga: 3 }, extra);

test('resume los fotogramas: media, peores momentos y tirones', async () => {
  const { resumir } = await cargar('js/rendimiento-nucleo.js');
  const s = resumir([...Array(95).fill(16), ...Array(5).fill(100)], [4, 6]);
  assert.ok(Math.abs(s.fps - 1000 * 100 / (95 * 16 + 500)) < 1e-9);
  assert.strictEqual(Math.round(s.fpsPeor), 10); assert.strictEqual(s.tirones, 5); assert.strictEqual(s.cpu, 5);
  assert.strictEqual(resumir([]), null);
});

test('recomienda la calidad más alta que va fluida y avisa de los límites', async () => {
  const { recomendar, seguir } = await cargar('js/rendimiento-nucleo.js');
  assert.deepStrictEqual([recomendar({ baja: r(60), media: r(58), alta: r(31) })].map(x => [x.nivel, x.estado])[0], ['media', 'fluido']);
  assert.strictEqual(recomendar({ baja: r(60), media: r(60), alta: r(59) }).nivel, 'alta');
  assert.strictEqual(recomendar({ baja: r(60), media: { fallo: 'x' } }).nivel, 'baja');
  assert.deepStrictEqual((({ nivel, estado }) => [nivel, estado])(recomendar({ baja: r(40), media: r(29), alta: r(12) })), ['baja', 'jugable']);
  assert.strictEqual(recomendar({ baja: r(14) }).estado, 'pesado');
  assert.strictEqual(recomendar({ baja: { fallo: 'x' } }).estado, 'pesado');
  const lim = recomendar({ baja: r(30, { fpsPeor: 29 }), media: r(30, { fpsPeor: 28 }), alta: r(20) });
  assert.strictEqual(lim.limitado, true); assert.strictEqual(lim.nivel, 'media');
  assert.ok(seguir(r(30))); assert.ok(!seguir(r(20))); assert.ok(!seguir({ fallo: 'x' }));
});

test('la calidad medida se guarda para los juegos: la del mapa y, si no, la última', async () => {
  const C = await cargar('js/calidad-dispositivo.js'), { calidadJuegos } = await cargar('js/rendimiento-nucleo.js');
  const m = new Map(), a = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  assert.strictEqual(C.medidaDispositivo('x', a), null);
  assert.deepStrictEqual([true, false].map(tactil => C.calidadDispositivo({ tactil, almacen: a })), ['baja', 'media']);
  C.guardarMedida('mundos/a.json', 'alta', a, 1); C.guardarMedida('mundos/b.json', 'media', a, 2);
  assert.strictEqual(C.calidadDispositivo({ tactil: true, mapa: './mundos/a.json', almacen: a }), 'alta');
  assert.strictEqual(C.calidadDispositivo({ tactil: true, mapa: 'otro', almacen: a }), 'media');
  assert.strictEqual(C.guardarMedida('c', 'ultra', a), false);
  for (let i = 0; i < 30; i++) C.guardarMedida('m' + i, 'baja', a, 10 + i);
  assert.strictEqual(Object.keys(JSON.parse(m.get(C.CLAVE_MEDIDA))).length, 12);
  m.set(C.CLAVE_MEDIDA, '{roto'); assert.strictEqual(C.medidaDispositivo('x', a), null);
  const s = { fpsPeor: 29 };
  assert.strictEqual(calidadJuegos({ baja: r(30, s), media: r(30, s), alta: r(30, s) }), 'media'); // limitado a 30
  assert.strictEqual(calidadJuegos({ baja: r(60), media: r(56.8), alta: r(35.2) }), 'media');
  assert.strictEqual(calidadJuegos({ baja: { fallo: 'x' } }), 'baja');
});

test('el recorrido vale para cualquier mapa y no se sale de él', async () => {
  const { paradas } = await cargar('js/rendimiento-nucleo.js');
  const e = E.crearVacio({ tam: 512, res: 65 });
  const dentro = l => { assert.strictEqual(l.length, 5); for (const p of l) for (const v of [p.x, p.z, ...p.mira, ...p.dir]) assert.ok(Number.isFinite(v) && Math.abs(v) < 256); };
  dentro(paradas(E, e));
  e.elementos.push({ tipo: 'inicio', x: 10, z: 10, props: {} }, { tipo: 'ruina', x: -200, z: 150, props: {} }, { tipo: 'pueblo', x: 180, z: -180, props: { radio: 60 } }, { tipo: 'bosque', x: 50, z: 50, props: {} });
  const l = paradas(E, e); dentro(l);
  assert.deepStrictEqual(l[0].mira, [10, 10]);
  assert.ok(l.some(p => p.mira[0] === -200)); assert.ok(l.some(p => p.mira[0] === 180)); assert.ok(!l.some(p => p.mira[0] === 50));
});

test('prueba las mismas calidades que ofrece Crónicas', async () => {
  const { NIVELES_PRUEBA } = await cargar('js/rendimiento-nucleo.js'), { NIVELES } = await cargar('apps/cronicas/js/calidad.js');
  for (const [k, n] of Object.entries(NIVELES_PRUEBA)) for (const p of Object.keys(n)) assert.strictEqual(n[p], NIVELES[k][p], `${k}.${p}`);
});

test('la huella de los árboles queda en su sitio y no se sale de la textura', async () => {
  const { pintarHuellas } = await cargar('js/vegetacion.js'), n = 64, d = pintarHuellas([10, -20, 4, 400, 0, 5], new Uint8Array(n * n), n, 32);
  assert.ok(d[(32 - 20) * n + 42] > 200); assert.strictEqual(d[(32 + 20) * n + 42], 0); assert.strictEqual(d[0], 0);
  const lejos = pintarHuellas([0, 0, 3], new Uint8Array(n * n), n, 2000); // mapa enorme: se ve, pero tenue
  assert.ok(Math.max(...lejos) < 30);
});

test('el informe dice cuánto da cada lugar', async () => {
  const { informe } = await cargar('js/rendimiento-nucleo.js');
  const t = informe({ mapa: 'x', equipo: 'y', resultados: { baja: r(60), media: r(40, { lugares: [{ nombre: 'inicio', fps: 44.6, fpsPeor: 20 }, { nombre: 'cascada', fps: 31, fpsPeor: 12.2 }] }) } });
  assert.match(t, /FPS por lugar \(peores\): inicio 45 \(20\) · cascada 31 \(12\)/);
  assert.strictEqual(t.match(/por lugar/g).length, 1);
});

test('el informe cuenta en qué se va la carga y cuánto cuesta cada cosa', async () => {
  const { informe } = await cargar('js/rendimiento-nucleo.js');
  const t = informe({ mapa: 'x', equipo: 'y', resultados: { baja: r(60), media: r(40, { carga3d: { piezas: 2000, programas: 4500, texturas: 1000, sombras: 500 }, desglose: [{ lugar: 'inicio', nombre: 'todo', ms: 31.4 }, { lugar: 'inicio', nombre: 'sombras', ms: 25 }] }) } });
  assert.match(t, /carga 3 s \(piezas 2, programas 4,5, texturas 1, sombras 0,5\)/);
  assert.match(t, /Milisegundos por fotograma en inicio: todo 31,4 · sin sombras 25/);
});
