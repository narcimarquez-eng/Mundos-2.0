// Mazmorras (js/mazmorras/): planos que siempre se pueden recorrer, choques, luz calculada y piezas del mapa.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const mod = f => import(pathToFileURL(path.join(__dirname, '..', 'js', 'mazmorras', f)).href);
const E = require('../js/escenario-core.js');

const CASOS = [{ semilla: 1, salas: 30, pisos: 2 }, { semilla: 7, salas: 30, pisos: 2 }, { semilla: 5, salas: 12, pisos: 1 }, { semilla: 3, salas: 60, pisos: 3 }, { semilla: 11, salas: 120, pisos: 4 }];
const enMundo = (p, alto) => ({ x: p.x, y: -(p.piso || 0) * alto + (p.y || 0) + 0.05, z: p.z });

test('todas las salas se alcanzan, y la llave sin abrir la verja que la necesita', async () => {
  const { generarPlano, ALTO_PISO } = await mod('plano.js'), { Rejilla } = await mod('rejilla.js');
  for (const c of CASOS) {
    const p = generarPlano(c), r = new Rejilla(p), q = p.puntos, n = p.espacios.filter(e => e.tipo === 'sala').length, t = JSON.stringify(c);
    assert.ok(n >= c.salas * 0.8, `${t}: solo ${n} salas`);
    assert.equal(new Set(p.espacios.map(e => e.piso)).size, c.pisos, t);
    r.huecos(); const vistos = new Set([r.celda(q.inicio.x, enMundo(q.inicio, ALTO_PISO).y + 0.3, q.inicio.z).e.id]);
    for (const id of vistos) for (const [v] of r.vecinos[id]) vistos.add(v);
    assert.equal(vistos.size, p.espacios.length, `${t}: espacios aislados`);
    const ini = enMundo(q.inicio, ALTO_PISO);
    assert.ok(r.ruta(ini, enMundo(q.jefe, ALTO_PISO), { abrePuertas: true }), `${t}: no se llega al salón final`);
    if (q.llave) assert.ok(r.ruta(ini, enMundo(q.llave, ALTO_PISO), { abrePuertas: true }), `${t}: no se llega a la llave`);
  }
});

test('la misma semilla da siempre la misma mazmorra y otra distinta, otra', async () => {
  const { generarPlano } = await mod('plano.js'), f = s => JSON.stringify(generarPlano({ semilla: s, salas: 30, pisos: 2 }));
  assert.equal(f(7), f(7)); assert.notEqual(f(7), f(8));
});

test('el plano no depende de cómo ordene cada navegador: con otro sort, el mismo', async () => {
  const { generarPlano } = await mod('plano.js'), opc = [{ semilla: 7, salas: 30, pisos: 2 }, { semilla: 39, salas: 18, pisos: 2, catedrales: 1 }, { semilla: 11, salas: 60, pisos: 3, tamano: 'grandes' }];
  const antes = opc.map(o => JSON.stringify(generarPlano(o))), suyo = Array.prototype.sort;
  // otro algoritmo estable (inserción): mismo resultado si el criterio es de verdad, otro si es al azar
  Array.prototype.sort = function (c) { if (!c) return suyo.call(this); for (let i = 1; i < this.length; i++) { const v = this[i]; let j = i - 1; while (j >= 0 && c(this[j], v) > 0) { this[j + 1] = this[j]; j--; } this[j + 1] = v; } return this; };
  try { opc.forEach((o, i) => assert.ok(JSON.stringify(generarPlano(o)) === antes[i], 'semilla ' + o.semilla)); } finally { Array.prototype.sort = suyo; }
});

test('ningún muro de pasillo se atraviesa, tampoco encima de una sala con foso', async () => {
  const { generarPlano, ALTO_PISO } = await mod('plano.js'), { Rejilla } = await mod('rejilla.js'); let sobreFoso = 0;
  for (const c of [{ semilla: 1, salas: 30, pisos: 2 }, { semilla: 3, salas: 60, pisos: 3 }, { semilla: 5, salas: 30, pisos: 2, catedrales: 1 }]) {
    const p = generarPlano(c), r = new Rejilla(p), malos = [], fosos = p.espacios.filter(e => e.desniveles && e.desniveles.length && e.rol !== 'catedral');
    for (const e of p.espacios) if (e.tipo === 'pasillo') for (const [x0, z0, x1, z1] of e.rects) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const y = -e.piso * ALTO_PISO, k = r.celda(x + 0.5, y + 0.2, z + 0.5); if (!k || k.e !== e) continue;
      if (fosos.some(f => f.piso > e.piso && x >= f.rects[0][0] && x < f.rects[0][2] && z >= f.rects[0][1] && z < f.rects[0][3])) sobreFoso++; else if ((x + z) % 3) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = { x: x + 0.5, y, z: z + 0.5 };
        for (let i = 0; i < 20; i++) { q.x += dx * 0.2; q.z += dz * 0.2; r.resolver(q, null, { radio: 0.45, alto: 1.8, pasoAlto: 0.7 }); const s = r.suelo(q.x, q.y, q.z); if (!s || (s.altura < y - 1 && s.espacio.tipo !== 'escalera' && s.espacio.rol !== 'catedral')) { malos.push([e.id, x, z]); break; } } }
    }
    assert.deepEqual(malos, [], JSON.stringify(c));
  }
  assert.ok(sobreFoso > 20, 'los casos ya no tienen pasillos sobre un foso: elige otras semillas (' + sobreFoso + ')');
});

test('un cuerpo recorre andando la ruta hasta el salón final, escaleras incluidas, sin atravesar muros', async () => {
  const { generarPlano, ALTO_PISO } = await mod('plano.js'), { Rejilla } = await mod('rejilla.js');
  const p = generarPlano({ semilla: 7, salas: 30, pisos: 2 }), r = new Rejilla(p); for (const d of r.puertas) d.abierta = true;
  const fin = enMundo(p.puntos.jefe, ALTO_PISO), pos = enMundo(p.puntos.inicio, ALTO_PISO), vel = { x: 0, y: 0, z: 0 }, ruta = r.ruta(pos, fin, { abrePuertas: true });
  let i = 0, quieto = 0, cerca = Infinity; // «quieto»: fotogramas sin acercarse al siguiente punto
  while (i < ruta.length && quieto < 240) {
    const o = ruta[i], d = Math.hypot(o.x - pos.x, o.z - pos.z); if (d < 0.35) { i++; quieto = 0; cerca = Infinity; continue; }
    if (d < cerca - 0.01) { cerca = d; quieto = 0; } else quieto++; vel.x = (o.x - pos.x) / d * 4; vel.z = (o.z - pos.z) / d * 4; vel.y -= 21 / 60; pos.x += vel.x / 60; pos.y += vel.y / 60; pos.z += vel.z / 60;
    r.resolver(pos, vel, { radio: 0.38, alto: 1.75, pasoAlto: 0.5 });
    assert.ok(r.celda(pos.x, pos.y + 0.3, pos.z), 'el cuerpo se ha salido de la mazmorra');
  }
  assert.equal(i, ruta.length, `atascado en el punto ${i} de ${ruta.length}`);
  // contra un muro no pasa, y un rayo tampoco
  const s = p.espacios.find(e => e.rol === 'inicio').rects[0], h = r.rayo((s[0] + s[2]) / 2, 1.5, (s[1] + s[3]) / 2, 0.6, 0, 0.8, 200);
  assert.ok(h && h.t < 60);
});

test('la luz calculada cabe en una textura de móvil y no deja la sala de entrada a oscuras ni quemada', async () => {
  const { generarPlano } = await mod('plano.js'), { Rejilla } = await mod('rejilla.js'), { LuzHorneada, repartir, hornear } = await mod('luz.js'), { levantarSuperficies } = await mod('superficies.js'), { ESTILOS } = await mod('estilos.js');
  const p = generarPlano({ semilla: 4, salas: 8, pisos: 1 }), r = new Rejilla(p), luz = new LuzHorneada(r, ESTILOS.cripta), { partes, rects } = levantarSuperficies(r), m = repartir(rects);
  assert.ok(m.ancho <= 4096 && m.alto <= 4096 && partes.length === p.espacios.length);
  const h = await hornear(luz, rects, m, {}); let suma = 0, n = 0, tope = 0;
  for (let i = 0; i < h.color.length; i += 4) if (h.color[i + 3] || h.color[i]) { suma += h.color[i]; n++; if (h.color[i] >= 254) tope++; }
  assert.ok(n > 0 && suma / n > 20 && suma / n < 215, 'brillo medio ' + suma / n); assert.ok(tope / n < 0.08, 'demasiado quemada');
});

test('se sigue guardando y cargando un escenario con mazmorra', () => {
  const esc = E.crear({ plantilla: 'rpg', semilla: 9, res: 129 });
  esc.elementos = [E.crearElemento(esc, 'mazmorra', 3, 4, { semilla: 9, salas: 60 })];
  const v = E.deserializar(E.serializar(esc)).escenario.elementos.find(e => e.tipo === 'mazmorra');
  assert.ok(E.serializar(esc).elementos.length === 1);
  assert.equal(v.props.semilla, 9); assert.equal(v.props.salas, 60); assert.equal(v.props.nivel, 10); assert.equal(v.props.estilo, 'cripta');
});

test('tamaños, catedrales y techos: todo se alcanza andando, y la catedral atraviesa los pisos de encima', async () => {
  const { generarPlano, ALTO_PISO } = await mod('plano.js'), { Rejilla } = await mod('rejilla.js'), { ponerObstaculos } = await mod('piezas.js');
  for (const c of [{ semilla: 2, salas: 12, pisos: 2, catedrales: 1 }, { semilla: 4, salas: 12, pisos: 1, catedrales: 1, tamano: 'grandes' }, { semilla: 3, salas: 60, pisos: 4, catedrales: 3 }, { semilla: 9, salas: 20, pisos: 2, tamano: 'enormes', techos: 'altos' }, { semilla: 8, salas: 16, pisos: 3, catedrales: 1, tamano: 'pequenas', medidas: { almacen: { peso: 0 }, cripta: { w: [21, 23], d: 15, alto: 10 } } }]) {
    const p = generarPlano(c), r = new Rejilla(p), t = JSON.stringify(c), cat = p.espacios.filter(e => e.rol === 'catedral'); ponerObstaculos(r);
    assert.equal(cat.length, c.catedrales || 0, t); r.huecos();
    const ini = enMundo(p.puntos.inicio, ALTO_PISO), vistos = new Set([r.celda(ini.x, ini.y + 0.3, ini.z).e.id]); for (const id of vistos) for (const [v] of r.vecinos[id]) vistos.add(v);
    assert.equal(vistos.size, p.espacios.length, `${t}: espacios aislados`);
    assert.ok(r.ruta(ini, enMundo(p.puntos.jefe, ALTO_PISO), { abrePuertas: true }), `${t}: no se llega al salón final`);
    if (cat.length) { assert.ok(cat[0].alto > 25, t); assert.ok(r.ruta(enMundo(p.puntos.mirador, ALTO_PISO), enMundo(p.puntos.jefe, ALTO_PISO), { abrePuertas: true }), `${t}: no se baja de la tribuna`); }
    for (const e of cat) for (const q of p.espacios) if (q.piso < e.piso) for (const x of q.rects) for (const y of e.rects) assert.ok(x[2] <= y[0] || x[0] >= y[2] || x[3] <= y[1] || x[1] >= y[3], `${t}: ${q.nombre} dentro de la catedral`);
    if (c.medidas) { assert.ok(!p.espacios.some(e => e.rol === 'almacen')); for (const e of p.espacios) if (e.rol === 'cripta') { const [a, b, u, v] = e.rects[0]; assert.ok(Math.min(u - a, v - b) >= 15 && e.alto === 10); } }
  }
});

test('se baja andando por la escalinata de la catedral sin caerse ni atravesar la barandilla', async () => {
  const { generarPlano, ALTO_PISO } = await mod('plano.js'), { Rejilla } = await mod('rejilla.js'), { ponerObstaculos } = await mod('piezas.js');
  const p = generarPlano({ semilla: 2, salas: 12, pisos: 2, catedrales: 1 }), r = new Rejilla(p); ponerObstaculos(r); for (const d of r.puertas) d.abierta = true;
  const e = p.espacios.find(q => q.rol === 'catedral'), m = enMundo(p.puntos.mirador, ALTO_PISO), a = p.puntos.mirador.r * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a), pie = -e.piso * ALTO_PISO;
  const andar = (pos, vx, vz, n) => { const vel = { x: 0, y: 0, z: 0 }; let caida = 0; for (let i = 0; i < n; i++) { vel.x = vx * 4; vel.z = vz * 4; vel.y -= 21 / 60; const y = pos.y; pos.x += vel.x / 60; pos.y += vel.y / 60; pos.z += vel.z / 60; r.resolver(pos, vel, { radio: 0.38, alto: 1.75, pasoAlto: 0.5 }); caida = Math.max(caida, y - pos.y); assert.ok(r.celda(pos.x, pos.y + 0.3, pos.z), 'fuera'); } return caida; };
  const b = { ...m }; assert.ok(andar(b, dx, dz, 600) < 0.2, 'baja a saltos'); assert.ok(Math.abs(b.y - pie) < 0.1, `se queda a ${b.y - pie} m`);
  assert.ok(andar(b, -dx, -dz, 600) < 0.1); assert.ok(b.y - pie > ALTO_PISO - 0.1, 'no vuelve a subir');
  const l = { ...m }; andar(l, -dz * 0.6 + dx * 0.8, dx * 0.6 + dz * 0.8, 500); assert.ok(Number.isFinite(l.y)); const s = { ...m }; andar(s, -dz, dx, 300); assert.ok(s.y - pie > ALTO_PISO - 0.1, 'se cae por un lado de la tribuna');
});

test('estilos y materiales: los del editor existen, tienen su foto, y lo desconocido no rompe nada', async () => {
  const { ESTILOS, MATERIALES, FUEGOS, SUPERFICIES, estiloDe } = await mod('estilos.js'), { TAMANOS, TECHOS } = await mod('plano.js'), fs = require('node:fs'), M = E.MAZMORRA, ids = l => l.map(o => o[0]).sort();
  assert.deepEqual(ids(M.estilos), Object.keys(ESTILOS).sort()); assert.deepEqual(ids(M.materiales), Object.keys(MATERIALES).sort()); assert.deepEqual(ids(M.fuegos), Object.keys(FUEGOS).sort());
  assert.deepEqual(ids(M.superficies), SUPERFICIES.slice().sort()); assert.deepEqual(ids(M.tamanos), Object.keys(TAMANOS).sort()); assert.deepEqual(ids(M.techos), Object.keys(TECHOS).sort());
  const fotos = new Set([...Object.values(MATERIALES).map(m => m.foto[0]), ...Object.values(ESTILOS).map(e => e.piedra[0]), 'dark_wood', 'rust_coarse_01']);
  for (const f of fotos) for (const k of ['diff', 'nor']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets', 'texturas', 'pbr', f, k + '.jpg')), f);
  const e = estiloDe({ estilo: 'mina', aspecto: { paredSala: 'marmol', sueloPasillo: 'no-existe', fuego: 'azul' } });
  assert.equal(e.superficies.sala.pared[0], 'marble_01'); assert.deepEqual(e.superficies.pasillo.suelo, ESTILOS.mina.superficies.pasillo.suelo); assert.deepEqual(e.colores.fuego, FUEGOS.azul.color); assert.notEqual(ESTILOS.mina.superficies.sala.pared[0], 'marble_01');
  assert.equal(estiloDe({ estilo: 'nada' }), ESTILOS.cripta);
});

test('tesoros, huesos y vidrieras: mallas sanas, dentro de su sala y sin pasarse de triángulos', async () => {
  const { generarPlano } = await mod('plano.js'), { Rejilla } = await mod('rejilla.js'), { ponerObstaculos, amueblarMallas } = await mod('piezas.js'), { estiloDe } = await mod('estilos.js');
  const plano = generarPlano({ semilla: 7, salas: 24, pisos: 2, catedrales: 1 }), rej = new Rejilla(plano); ponerObstaculos(rej);
  const mallas = amueblarMallas(rej, estiloDe(plano)); let esqueletos = 0;
  mallas.forEach((m, i) => {
    const e = plano.espacios[i]; esqueletos += m.restos; let tri = 0;
    for (const k of ['piedra', 'pintado', 'oro', 'cristal']) {
      const T = m[k], n = T.pos.length / 3; tri += T.idx.length / 3; assert.ok(T.pos.every(Number.isFinite) && T.nor.every(Number.isFinite) && T.uv.every(Number.isFinite), `${k} con números rotos en ${e.rol}`);
      assert.equal(T.tinte.length, n * 4); assert.equal(T.mat.length, n); assert.ok(T.idx.every(v => v >= 0 && v < n));
    }
    if (e.rol !== 'catedral') assert.ok(tri < 90000, `${e.rol}: ${Math.round(tri)} triángulos`);
    if (e.tipo === 'sala') { const r = e.rects[0], T = m.pintado; for (let v = 0; v < T.mat.length; v++) if (T.mat[v] === 4) assert.ok(T.pos[v * 3] > r[0] - 0.4 && T.pos[v * 3] < r[2] + 0.4 && T.pos[v * 3 + 2] > r[1] - 0.4 && T.pos[v * 3 + 2] < r[3] + 0.4, `huesos fuera de ${e.rol}`); }
    assert.equal(m.cristal.n > 0, e.rol === 'catedral');
  });
  assert.ok(esqueletos >= 3, 'faltan esqueletos enteros'); const t = mallas[plano.espacios.findIndex(e => e.rol === 'tesoro')]; assert.ok(t.oro.n > 1000 && t.brillos.length > 5);
});
