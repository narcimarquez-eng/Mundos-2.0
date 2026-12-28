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

test('la fortaleza sola: recinto con puerta en cada camino, torre, palacio y cuartel, sin casas y sin pisarse', async () => {
  const { planificarPueblo, opcionesPlano, FORMAS } = await cargar('js/pueblo-plano.js'), { fueraDe, medidasPueblo } = await cargar('js/pueblo-defensas.js'), { RedCalles, sitiosDePueblo } = await cargar('js/pueblo-vida.js');
  assert.ok(!FORMAS.includes('fortaleza') && E.OPCIONES_PUEBLO.forma.valores.includes('fortaleza'));
  for (const size of [2, 3, 4, 5]) for (let k = 0; k < 6; k++) {
    const cfg = { ...base, trazado: 'villa', forma: 'fortaleza', size, seed: 3 + k * 17, specialCount: 4, hasWalls: k % 2 === 0, foso: k === 2, exits: [[], [{ angle: 80 }], [{ angle: 80 }, { angle: 230 }]][k % 3] }, p = planificarPueblo(opcionesPlano(cfg)), F = p.fortaleza, que = size + '/' + k;
    assert.strictEqual(p.casas.length, 0); assert.ok(F.torre && F.palacio && F.cuartel && F.pozo, que); assert.strictEqual(p.edificios.length, 3, que);
    assert.strictEqual(p.muralla.puertas.length, Math.max(1, cfg.exits.length), que + ': puertas');
    const cajas = [{ x: F.torre.x, z: F.torre.z, hx: F.torre.r, hz: F.torre.r, rot: F.torre.rot }, F.palacio, F.cuartel, ...p.edificios];
    for (const c of cajas) for (const q of esquinas(c)) { assert.ok(fueraDe(p.muralla.lados, q.x, q.z).d < -1.2, que + ': toca la muralla'); assert.ok(!p.enCalle(q.x, q.z), que + ': en la calle'); }
    for (let i = 0; i < cajas.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(cajas[i].x - cajas[j].x, cajas[i].z - cajas[j].z) > 7, que + ': encimados');
    const red = new RedCalles(p); for (const s of sitiosDePueblo(p)) assert.ok(red.ruta(0, 9, s.x, s.z), que + ': no se llega a ' + s.tema);
    const M = medidasPueblo(cfg); assert.strictEqual(M.mitad, E.mitadTerrenoPueblo(cfg)); assert.ok(p.R === M.R && E.radioPueblo(size, cfg) > M.R);
    const v = { ...cfg, forma: 'auto' }; assert.strictEqual(medidasPueblo(v).mitad, E.mitadTerrenoPueblo(v));
  }
  const solo = o => planificarPueblo(opcionesPlano({ ...base, trazado: 'villa', forma: 'fortaleza', size: 3, seed: 8, ...o })).fortaleza;
  assert.ok(solo({ castillo: 'torre' }).torre && !solo({ castillo: 'torre' }).palacio); assert.ok(!solo({ castillo: 'ninguno' }).torre);
});

test('la fortaleza llana su cerro, y deja sitio a la mazmorra que tenga dentro', async () => {
  const { asentarDefensas, defensasDe } = await cargar('js/pueblo-terreno.js'), { fueraDe } = await cargar('js/pueblo-defensas.js');
  const esc = E.crearVacio({ tam: 400, res: 257 }), t = esc.terreno; for (let j = 0; j < t.res; j++) for (let i = 0; i < t.res; i++) t.alturas[j * t.res + i] = i * 0.06 + Math.sin(j * 0.1);
  const el = E.crearElemento(esc, 'pueblo', 0, 0, {}), m = E.crearElemento(esc, 'mazmorra', 0, -22, {}); for (const o of [el, m]) if (!esc.elementos.includes(o)) esc.elementos.push(o);
  Object.assign(el.props.cfg, { ...base, trazado: 'villa', forma: 'fortaleza', size: 3, seed: 12, hasWalls: true, specialCount: 4 });
  assert.ok(asentarDefensas(E, esc, el)); const d = el.props.defensas; assert.ok(d.lados.length >= 4 && d.obra.length === 3);
  const ys = []; for (let a = 0; a < 6.28; a += 0.4) for (const r of [5, 15, 25]) if (fueraDe(d.lados, Math.cos(a) * r, Math.sin(a) * r).d < -1) ys.push(E.alturaEn(esc, Math.cos(a) * r, Math.sin(a) * r));
  assert.ok(Math.max(...ys) - Math.min(...ys) < 0.01, 'patio llano');
  for (const q of d.obra) assert.ok(Math.hypot(q.x - m.x, q.z - m.z) > Math.min(q.w, q.d) / 2 + 4, 'encima de la mazmorra');
  assert.strictEqual(asentarDefensas(E, esc, el), asentarDefensas(E, esc, el)); assert.ok(defensasDe(el));
});
