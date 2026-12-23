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
