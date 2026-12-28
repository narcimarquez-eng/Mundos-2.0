// Plazas, murallas ceñidas, foso y castillo de los pueblos «villa» (js/pueblo-defensas.js, js/pueblo-terreno.js)
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', f)).href);
const E = require('../js/escenario-core.js');
const base = { style: 'european', houseDensity: 80, specialCount: 6, treeDensity: 70, roadWidth: 7, curve: 5, hasGardens: true, hasProps: true, hasWalls: true };
const esquinas = c => { const hx = c.hx || c.w / 2, hz = c.hz || c.d / 2; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: c.x + a * hx * Math.cos(c.rot) + b * hz * Math.sin(c.rot), z: c.z - a * hx * Math.sin(c.rot) + b * hz * Math.cos(c.rot) })); };

test('las listas del núcleo son las mismas que usa el generador, y cada estilo tiene su muralla', async () => {
  const D = await cargar('js/pueblo-defensas.js'), O = require('../js/escenario-core.js').OPCIONES_PUEBLO;
  assert.deepStrictEqual([...O.plaza.valores], D.PLAZAS); assert.deepStrictEqual([...O.muralla.valores], D.MURALLAS); assert.deepStrictEqual([...O.castillo.valores], D.CASTILLOS);
  for (const m of Object.values(D.MURALLA_DE)) assert.ok(D.MURALLAS.includes(m), m);
  assert.strictEqual(D.muroDe({ hasWalls: false, muralla: 'auto' }), null); assert.strictEqual(D.muroDe({ hasWalls: true }), null);
  assert.strictEqual(D.muroDe({ hasWalls: true, muralla: 'auto', style: 'andaluz' }), 'tapial');
});

test('un pueblo sin las opciones nuevas no tiene nada de ellas: sale como siempre', async () => {
  const { planificarPueblo, opcionesPlano } = await cargar('js/pueblo-plano.js'), f = o => JSON.stringify(planificarPueblo(opcionesPlano({ ...base, size: 3, seed: 11, ...o })));
  const p = planificarPueblo(opcionesPlano({ ...base, size: 3, seed: 11 }));
  assert.ok(!p.plaza && !p.castillo && !p.muralla);
  assert.strictEqual(f({}), f({ plaza: 'redonda', muralla: 'clasica', castillo: 'ninguno', foso: true }));
});

test('la muralla ceñida guarda dentro casas y edificios, y abre una puerta en cada camino', async () => {
  const { planificarPueblo, opcionesPlano } = await cargar('js/pueblo-plano.js'), { fueraDe, verticesDe, PLAZAS } = await cargar('js/pueblo-defensas.js');
  const exits = [{ angle: 80 }, { angle: 250 }], formas = new Set();
  for (const size of [2, 3, 5]) for (let k = 0; k < 6; k++) {
    const que = size + '/' + k, p = planificarPueblo(opcionesPlano({ ...base, size, seed: 40 + k * 13, exits, plaza: PLAZAS[k % 4], muralla: 'auto', foso: k % 2 === 0, castillo: ['ninguno', 'torre', 'castillo'][k % 3] }));
    assert.ok(p.muralla && p.muralla.lados.length >= 6, que);
    let fuera = 0; const todo = p.casas.concat(p.edificios);
    for (const c of todo) { // dentro, o en el campo (graneros y casas de labor), pero nunca pisando el muro ni el foso
      const ds = esquinas(c).map(q => fueraDe(p.muralla.lados, q.x, q.z).d); if (Math.min(...ds) > 6) { fuera++; continue; }
      assert.ok(Math.max(...ds) < -1.2, que + ': ' + c.id + ' toca la muralla (' + Math.max(...ds).toFixed(1) + ')');
    }
    assert.ok(fuera <= 4, que + ': ' + fuera + ' fuera');
    assert.ok(p.muralla.puertas.length >= 2, que + ': puertas');
    for (const e of exits) assert.ok(p.muralla.puertas.some(q => { const a = Math.atan2(q.z, q.x) * 180 / Math.PI; return Math.abs(((a - e.angle) % 360 + 540) % 360 - 180) < 30; }), que + ': sin puerta hacia ' + e.angle);
    if (k % 3) assert.ok(p.castillo && !p.enCalle(p.castillo.x, p.castillo.z), que + ': castillo'); else assert.ok(!p.castillo);
    if (k % 2 === 0) assert.strictEqual(p.muralla.foso.pasos.length, p.muralla.puertas.length, que + ': un puente por puerta');
    formas.add(verticesDe(p.muralla.lados).map(v => Math.round(Math.hypot(v.x, v.z))).join());
  }
  assert.strictEqual(formas.size, 18, 'cada pueblo, su contorno');
});

test('la plaza sigue su forma: nada la invade y la iglesia de la escalonada va en alto', async () => {
  const { planificarPueblo, opcionesPlano } = await cargar('js/pueblo-plano.js'); let altas = 0;
  for (const plaza of ['soportales', 'triangular', 'escalones']) for (let k = 0; k < 8; k++) {
    const p = planificarPueblo(opcionesPlano({ ...base, size: 3, seed: 5 + k * 31, plaza })), que = plaza + ' ' + k;
    assert.strictEqual(p.plaza.tipo, plaza); assert.ok(p.dentroPlaza(0, 0), que);
    for (const c of p.casas) for (const q of esquinas(c)) assert.ok(!p.dentroPlaza(q.x, q.z), que + ': ' + c.id + ' invade la plaza');
    if (plaza === 'escalones' && p.edificios.some(e => e.type === 'temple' && e.alza > 1)) altas++;
  }
  assert.ok(altas >= 6, 'iglesias en alto: ' + altas);
});

test('el foso se cava, se vuelve a cavar igual, tiene agua y se rellena al quitarlo o mover el pueblo', async () => {
  const { asentarDefensas, asentarSiCambia, defensasDe } = await cargar('js/pueblo-terreno.js');
  const esc = E.crearVacio({ tam: 400, res: 257 }), t = esc.terreno, el = E.crearElemento(esc, 'pueblo', 0, 0, {});
  esc.elementos.includes(el) || esc.elementos.push(el);
  Object.assign(el.props.cfg, { ...base, trazado: 'villa', size: 2, seed: 9, muralla: 'auto', foso: true, castillo: 'torre' });
  const antes = Float32Array.from(t.alturas); assert.ok(asentarDefensas(E, esc, el));
  const d = el.props.defensas, cavadas = t.alturas.reduce((s, h, i) => s + (h < antes[i] - 0.5 ? 1 : 0), 0); assert.ok(cavadas > 100, 'cavadas ' + cavadas);
  assert.ok(defensasDe(el).trazaMuralla.length === d.lados.length && d.agua.length === d.lados.length);
  let agua = 0; for (let a = 0; a < 360; a += 3) for (let r = 40; r < 110; r++) if (E.enDefensas(el, r * Math.cos(a), r * Math.sin(a), 0) && E.aguaEn(esc, r * Math.cos(a), r * Math.sin(a))) { agua++; break; }
  assert.ok(agua > 60, 'rumbos con agua: ' + agua);
  const una = Float32Array.from(t.alturas); assert.strictEqual(asentarSiCambia(E, esc, el), false); asentarDefensas(E, esc, el);
  assert.ok(t.alturas.every((h, i) => Math.abs(h - una[i]) < 0.35), 'cavarlo dos veces no lo hunde más');
  el.x = 30; assert.ok(asentarSiCambia(E, esc, el)); el.props.cfg.foso = false; el.props.cfg.castillo = 'ninguno'; assert.ok(asentarSiCambia(E, esc, el));
  assert.ok(!el.props.defensas); assert.ok(t.alturas.every((h, i) => Math.abs(h - antes[i]) < 0.6), 'el terreno vuelve a su sitio');
});
