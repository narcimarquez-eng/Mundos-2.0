// Arroyo con puentes, iglesias, paseo y costados de los pueblos «villa»
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', f)).href);
const E = require('../js/escenario-core.js');
const base = { style: 'european', houseDensity: 80, specialCount: 6, treeDensity: 70, roadWidth: 7, curve: 5, hasGardens: true, hasProps: true, hasWalls: false };
const esquinas = c => { const hx = c.hx || c.w / 2, hz = c.hz || c.d / 2, s = Math.sin(c.rot), k = Math.cos(c.rot); return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]].map(([a, b]) => ({ x: c.x + a * hx * k + b * hz * s, z: c.z - a * hx * s + b * hz * k })); };

test('las listas del núcleo son las del generador, y sin las opciones el pueblo sale como siempre', async () => {
  const P = await cargar('js/pueblo-plano.js'), { ARROYOS } = await cargar('js/pueblo-arroyo.js'), O = E.OPCIONES_PUEBLO;
  assert.deepStrictEqual([...O.arroyo.valores], ARROYOS); assert.deepStrictEqual([...O.iglesia.valores], P.IGLESIAS); assert.deepStrictEqual([...O.paseo.valores], P.PASEOS);
  const f = o => JSON.stringify(P.planificarPueblo(P.opcionesPlano({ ...base, size: 3, seed: 11, ...o })));
  assert.strictEqual(f({}), f({ arroyo: 'ninguno', iglesia: 'clasica', paseo: 'ninguno' }));
  for (const s of ['andaluz', 'european', 'l2_fantasy', 'frontier', 'fortified', 'trade', 'dwarven', 'elven']) for (const size of [2, 4]) assert.ok(P.IGLESIAS.includes(P.iglesiaDe('auto', s, 7, size)), s);
});

test('el arroyo cruza cada calle por un puente y no toca casas ni edificios', async () => {
  const { planificarPueblo, opcionesPlano } = await cargar('js/pueblo-plano.js'), { enCauce, enPaso } = await cargar('js/pueblo-arroyo.js');
  for (const size of [2, 3, 5]) for (let k = 0; k < 4; k++) {
    const p = planificarPueblo(opcionesPlano({ ...base, size, seed: 40 + k * 13, exits: [{ angle: 80 }, { angle: 250 }], arroyo: k % 2 ? 'canal' : 'arroyo', iglesia: 'auto', paseo: 'alameda' })), a = p.arroyo, que = size + '/' + k; assert.ok(a && a.pasos.length, que);
    for (const c of p.casas.concat(p.edificios)) for (const q of esquinas(c)) assert.ok(enCauce(a, q.x, q.z).d > 0.4, que + ': ' + (c.id || c.type) + ' en el cauce');
    for (const c of p.calles) for (const q of c.pts) if (enCauce(a, q.x, q.z).d < 0) assert.ok(a.pasos.some(s => enPaso(s, q.x, q.z) < 0.5), que + ': ' + c.id + ' cruza sin puente');
    assert.ok(p.casas.length > 12, que + ': casas ' + p.casas.length);
  }
});

test('la iglesia reserva su sitio y el paseo no pisa calles, casas ni puertas', async () => {
  const { planificarPueblo, opcionesPlano, SUELO } = await cargar('js/pueblo-plano.js'), { IGLESIAS_3D } = await cargar('js/pueblo-iglesias.js'); let con = 0;
  Object.keys(IGLESIAS_3D).forEach((iglesia, k) => ['alameda', 'setos', 'flores'].forEach((paseo, j) => {
    const p = planificarPueblo(opcionesPlano({ ...base, size: 3, seed: 5 + k * 31 + j, iglesia, paseo })), que = iglesia + ' ' + paseo, t = p.edificios.find(e => e.type === 'temple'); assert.ok(t && t.modelo === iglesia && t.hz >= 7.5, que);
    for (const c of p.casas) for (const q of esquinas(c)) { const x = q.x - t.x, z = q.z - t.z, u = x * Math.cos(t.rot) - z * Math.sin(t.rot), v = x * Math.sin(t.rot) + z * Math.cos(t.rot); assert.ok(Math.abs(u) > t.hx - 0.1 || Math.abs(v) > t.hz - 0.1, que + ': ' + c.id + ' dentro de la iglesia'); }
    if (p.paseo.tramos.length > 5) con++;
    for (const s of p.paseo.tramos) for (const q of s.pts) assert.strictEqual(p.rejilla.en(q.x, q.z), SUELO.CESPED, que);
    assert.ok(p.arboles.some(a => a.papel === 'paseo'), que + ': sin árboles');
  }));
  assert.ok(con >= 13, 'paseos con franjas: ' + con);
});

test('el cauce se cava, sale igual al volver a cavarlo, se sabe que hay agua y se rellena al quitarlo', async () => {
  const { asentarDefensas, asentarSiCambia } = await cargar('js/pueblo-terreno.js'), { enPaso } = await cargar('js/pueblo-arroyo.js');
  for (const tipo of ['arroyo', 'canal']) {
    const esc = E.crearVacio({ tam: 400, res: 257 }), t = esc.terreno, el = E.crearElemento(esc, 'pueblo', 0, 0, {}); esc.elementos.includes(el) || esc.elementos.push(el);
    Object.assign(el.props.cfg, { ...base, trazado: 'villa', size: 2, seed: 9, arroyo: tipo });
    const antes = Float32Array.from(t.alturas); assert.ok(asentarDefensas(E, esc, el)); const a = el.props.defensas.arroyo, cavado = Float32Array.from(t.alturas); assert.ok(a && a.pts.length > 20);
    let hondo = 0; const libres = a.pts.filter(p => a.pasos.every(s => enPaso(s, p.x, p.z, 3) > 0)); libres.forEach(p => { if (p.y - E.alturaEn(esc, a.x + p.x, a.z + p.z) > 0.25) hondo++; }); assert.ok(hondo > libres.length * 0.85, tipo + ': con agua ' + hondo + ' de ' + libres.length);
    const m = libres[Math.floor(libres.length / 2)], w = E.aguaEn(esc, el.x + m.x, el.z + m.z); assert.ok(w != null && w !== false, tipo + ': aguaEn');
    for (const s of a.pasos) { const x = (s.a.x + s.b.x) / 2, z = (s.a.z + s.b.z) / 2; assert.ok(Math.abs(E.alturaEn(esc, a.x + x, a.z + z) - E.alturaEn(esc, a.x + s.a.x, a.z + s.a.z)) < 0.6, tipo + ': el puente está hundido'); }
    asentarDefensas(E, esc, el); assert.ok(t.alturas.every((h, i) => Math.abs(h - cavado[i]) < 0.12), tipo + ': al volver a cavar cambia');
    el.props.cfg.arroyo = 'ninguno'; asentarSiCambia(E, esc, el); assert.ok(t.alturas.every((h, i) => Math.abs(h - antes[i]) < 0.1), tipo + ': no se rellena'); assert.ok(!(el.props.defensas || {}).arroyo);
  }
});

test('los costados trabajados no cambian la casa y lo que tienen arrimado choca', async () => {
  const { disenarCasa, cajasCasa } = await cargar('js/pueblo-casas.js'), { planificarPueblo, opcionesPlano } = await cargar('js/pueblo-plano.js'), p = planificarPueblo(opcionesPlano({ ...base, size: 3, seed: 21 })); let mas = 0;
  p.casas.forEach(h => {
    const a = disenarCasa(h, { ...base, seed: 21 }), b = disenarCasa(h, { ...base, seed: 21, costados: true }); assert.ok(!a.costados && b.costados);
    const { costados, tiro, trasera, ...r } = b; assert.deepStrictEqual(JSON.parse(JSON.stringify(r)), JSON.parse(JSON.stringify(a))); if (cajasCasa(b).length > cajasCasa(a).length) mas++;
  });
  assert.ok(mas > p.casas.length * 0.3, 'con algo que choca: ' + mas);
});
