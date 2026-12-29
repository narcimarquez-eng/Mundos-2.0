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

test('en la plaza de escalones, cualquier iglesia cabe en lo alto de su escalinata', async () => {
  const { planificarPueblo, opcionesPlano, IGLESIAS } = await cargar('js/pueblo-plano.js');
  for (const iglesia of IGLESIAS.filter(i => i !== 'auto')) for (const size of [2, 3]) for (const seed of [41, 77]) {
    const p = planificarPueblo(opcionesPlano({ ...base, style: 'fortified', specialCount: 4, hasWalls: true, muralla: 'mamposteria', forma: 'ladera', plaza: 'escalones', size, seed, iglesia }));
    assert.ok(p.edificios.some(e => e.type === 'temple' && e.alza), iglesia + ' ' + size + '/' + seed + ': fuera de la escalinata');
  }
});

test('con el terreno de malla gruesa, la tierra no asoma dentro del canal', async () => {
  const { asentarDefensas } = await cargar('js/pueblo-terreno.js'), { enPaso } = await cargar('js/pueblo-arroyo.js');
  for (const tam of [320, 640]) {
    const esc = E.crearVacio({ tam, res: 257 }), t = esc.terreno, el = E.crearElemento(esc, 'pueblo', 0, 0, {}); esc.elementos.includes(el) || esc.elementos.push(el);
    for (let j = 0; j < 257; j++) for (let i = 0; i < 257; i++) t.alturas[j * 257 + i] = 10 + 2 * Math.sin(i * 0.03) + 1.5 * Math.cos(j * 0.025);
    Object.assign(el.props.cfg, { ...base, trazado: 'villa', size: 2, seed: 31, arroyo: 'canal' }); assert.ok(asentarDefensas(E, esc, el)); const a = el.props.defensas.arroyo;
    for (let i = 0; i < a.pts.length - 4; i++) {
      const p = a.pts[i], q = a.pts[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z);
      for (const d of [-1, -0.5, 0, 0.5, 1]) { const x = p.x - (q.z - p.z) / l * d * p.m, z = p.z + (q.x - p.x) / l * d * p.m; if (a.pasos.some(s => enPaso(s, x, z, s.m - s.medio) < 0)) continue; assert.ok(E.alturaEn(esc, a.x + x, a.z + z) < p.y, tam + ': asoma en ' + i); }
    }
  }
});

test('el arroyo no nace ni acaba encima de un camino del mapa', async () => {
  const { asentarDefensas } = await cargar('js/pueblo-terreno.js');
  const hacer = camino => {
    const esc = E.crearVacio({ tam: 400, res: 257 }), el = E.crearElemento(esc, 'pueblo', 0, 0, {}); esc.elementos.includes(el) || esc.elementos.push(el);
    if (camino) esc.caminos.push({ id: 'k', tipo: 'tierra', ancho: 4, puntos: camino });
    Object.assign(el.props.cfg, { ...base, trazado: 'villa', size: 2, seed: 31, arroyo: 'canal' }); asentarDefensas(E, esc, el); return (el.props.defensas || {}).arroyo;
  };
  const libre = hacer(null), f = libre.pts[libre.pts.length - 1], r = Math.hypot(f.x, f.z), u = { x: f.x / r, z: f.z / r }; assert.ok(r > 68);
  const puntos = [-30, 0, 30].map(k => ({ x: f.x - u.z * k, z: f.z + u.x * k })), otro = hacer(puntos); assert.ok(otro);
  const lejos = p => Math.min(...puntos.slice(1).map((b, i) => { const a = puntos[i], vx = b.x - a.x, vz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.z - a.z) * vz) / (vx * vx + vz * vz))); return Math.hypot(p.x - a.x - vx * t, p.z - a.z - vz * t); }));
  for (const p of [otro.pts[0], otro.pts[otro.pts.length - 1]]) assert.ok(lejos(p) > otro.medio + 2, 'un extremo cae en el camino');
});

test('lo que se dibuja del canal y del arroyo mira hacia fuera y el agua lleva todos sus datos', async () => {
  const THREE = await import('three'), { Taller } = await cargar('js/pueblo-piezas.js'), { levantarArroyo } = await cargar('js/pueblo-arroyo-piezas.js'), { planificarPueblo, opcionesPlano } = await cargar('js/pueblo-plano.js');
  for (const arroyo of ['canal', 'arroyo']) {
    const plano = planificarPueblo(opcionesPlano({ ...base, size: 2, seed: 31, arroyo })), t = new Taller(THREE, { agua: new THREE.MeshBasicMaterial() }, () => 0), ctx = { cfg: base, sueltas: [], arroyo: { agua: plano.arroyo.pts.map(() => -0.8) } };
    levantarArroyo(t, plano, ctx, () => {}, {}); let n = 0, mal = 0;
    for (const [mat, l] of t.lotes) if (!mat.startsWith('mies')) for (let i = 0; i < l.i.length; i += 3) { // las cañas se ven por los dos lados
      const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3().fromArray(l.p, l.i[i + k] * 3)), g = b.sub(a).cross(c.sub(a)); if (g.lengthSq() < 1e-8) continue; n++;
      if (g.dot(new THREE.Vector3().fromArray(l.n, l.i[i] * 3)) < -1e-4) mal++;
    }
    assert.ok(n > 200, arroyo + ': triángulos ' + n); assert.strictEqual(mal, 0, arroyo + ': ' + mal + ' caras del revés');
    const g = ctx.sueltas.find(m => m.name === 'arroyo-agua').geometry; for (const k of ['uv', 'aProf', 'aOrilla', 'aRapido']) assert.strictEqual(g.attributes[k].count, g.attributes.position.count, arroyo + ': ' + k);
  }
});

test('ninguna calle va por la orilla excavada del canal sin un puente debajo', async () => {
  const { planificarPueblo, opcionesPlano } = await cargar('js/pueblo-plano.js'), { roceArroyo } = await cargar('js/pueblo-arroyo.js');
  for (const [size, forma, seed, celda] of [[2, 'radial', 31, 2.5], [2, 'radial', 88, 2], [3, 'ladera', 88, 1.25], [3, 'radial', 31, 2.5]]) {
    const p = planificarPueblo(opcionesPlano({ ...base, size, seed, forma, arroyo: 'canal' }, { celda })), m = roceArroyo(p.arroyo, p.arroyo.pasos, p.calles.map(c => ({ medio: c.width / 2, pts: c.pts })));
    assert.ok(m < 4, [size, forma, seed].join(' ') + ': ' + m.toFixed(1) + ' m de calle en la orilla');
  }
});

test('un canal en un terreno basto trae un aviso con arreglo; uno fino, o un arroyo, no', async () => {
  const { revisar } = await cargar('js/world-revision.js');
  const avisos = (arroyo, tam) => { const esc = E.crearVacio({ tam, res: 129 }); esc.elementos = [{ id: 'p', tipo: 'pueblo', x: 0, z: 0, y: 0, rotY: 0, escala: 1, props: { _bpId: 'villa', cfg: { ...base, trazado: 'villa', size: 2, arroyo } } }]; return revisar(E, esc).avisos.filter(w => w.code === 'CANAL_COARSE'); };
  const a = avisos('canal', 512); assert.strictEqual(a.length, 1); assert.deepStrictEqual(a[0].fix, { updatePois: [{ id: 'villa', props: { stream: 'brook' } }] });
  assert.strictEqual(avisos('canal', 256).length, 0); assert.strictEqual(avisos('arroyo', 512).length, 0);
});
