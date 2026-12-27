// Pruebas de la lógica pura del Modo Aventura (apps/cronicas/js/estado.js): combate, Sobrecarga, viales, puzles y guardado.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const cargar = () => import(pathToFileURL(path.join(__dirname, '..', 'js', 'estado.js')).href);

test('aventura: daño, i-frames de la esquiva y muerte', async () => {
  const S = await cargar();
  const j = S.crearEstadoJugador();
  assert.strictEqual(j.vida, 100);
  j.iframes = S.AJUSTES.iframesEsquiva;
  assert.strictEqual(S.recibirDano(j, 40), 0, 'la esquiva anula el daño');
  S.actualizarJugador(j, 1, {});
  assert.strictEqual(S.recibirDano(j, 40), 40);
  assert.strictEqual(S.recibirDano(j, 500), 60);
  assert.ok(j.muerto);
  S.descansar(j);
  assert.ok(!j.muerto && j.vida === j.vidaMax && j.viales === 3);
});

test('aventura: Sobrecarga Rúnica multiplica el daño y consume la esencia', async () => {
  const S = await cargar();
  const j = S.crearEstadoJugador();
  const base = S.danoGolpe(j, 2);
  assert.ok(!S.activarSobrecarga(j), 'sin esencia no se activa');
  S.ganarEsencia(j, 500);
  assert.ok(S.puedeSobrecarga(j));
  assert.ok(S.activarSobrecarga(j));
  assert.strictEqual(j.esencia, 0);
  assert.ok(S.danoGolpe(j, 2) > base * 1.7);
  S.actualizarJugador(j, S.AJUSTES.duracionSobrecarga + 0.1, {});
  assert.strictEqual(S.danoGolpe(j, 2), base);
});

test('aventura: viales de éter (3 cargas) y reliquias', async () => {
  const S = await cargar();
  const j = S.crearEstadoJugador({ reliquias: ['corazon', 'filo'] });
  assert.strictEqual(j.vidaMax, 125);
  assert.ok(S.danoLanza(j) > S.AJUSTES.danoLanza);
  assert.ok(!S.beberVial(j), 'con vida completa no se bebe');
  j.vida = 10;
  for (let k = 0; k < 3; k++) assert.ok(S.beberVial(j));
  assert.ok(!S.beberVial(j));
  assert.strictEqual(j.viales, 0);
});

test('aventura: puzle de tótems resoluble girando y no resuelto al inicio', async () => {
  const S = await cargar();
  const p = S.crearPuzleTotems();
  assert.ok(!S.cadenaTotems(p).resuelto);
  // 0 → 2 → 1 → altar
  while (p.apunta[0] !== 2) S.girarTotem(p, 0);
  while (p.apunta[2] !== 1) S.girarTotem(p, 2);
  while (p.apunta[1] !== 3 && !p.resuelto) S.girarTotem(p, 1);
  assert.ok(p.resuelto);
  assert.deepStrictEqual(S.cadenaTotems(p).recorrido, [0, 2, 1, 3]);
});

test('aventura: resonancia en secuencia, fallo y decaimiento', async () => {
  const S = await cargar();
  const p = S.crearPuzleResonancia(3);
  assert.strictEqual(S.golpearCristal(p, 0), 'inactivo');
  S.iniciarResonancia(p);
  const malo = [0, 1, 2].find(i => i !== p.secuencia[0]);
  assert.strictEqual(S.golpearCristal(p, malo), 'fallo');
  S.iniciarResonancia(p);
  assert.ok(S.actualizarResonancia(p, p.limite + 1), 'decae al agotarse el tiempo');
  S.iniciarResonancia(p);
  assert.strictEqual(S.golpearCristal(p, p.secuencia[0]), 'acierto');
  assert.strictEqual(S.golpearCristal(p, p.secuencia[1]), 'acierto');
  assert.strictEqual(S.golpearCristal(p, p.secuencia[2]), 'resuelto');
  assert.ok(p.resuelto);
});

test('aventura: braseros, objetivos y guardado ida y vuelta', async () => {
  const S = await cargar();
  const partida = S.crearPartida();
  for (let i = 0; i < 3; i++) assert.ok(S.encenderBrasero(partida.braseros, i));
  assert.ok(!S.encenderBrasero(partida.braseros, 1));
  assert.ok(partida.braseros.resuelto);
  partida.sellos.bastion = true; partida.sellos.bosque = true; partida.sellos.cascada = true;
  assert.strictEqual(S.sellosActivos(partida), 3);
  const { objetivo } = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'historia.js')).href);
  assert.match(objetivo(partida).texto, /puerta de piedra/); partida.entreno = { B: 'salta' }; assert.match(objetivo(partida).texto, /Ermitaño/); Object.assign(partida.cripta, { visitada: true, jefe: true, contada: true }); assert.match(objetivo(partida).texto, /puerta de piedra/); partida.armaduras.mago = 1; partida.gremios.mago.hechos = 3; assert.match(objetivo(partida).texto, /lección del fuego/); Object.assign(partida.volcan, { jefe: true, contada: true }); assert.match(objetivo(partida).texto, /arma de grado C|arma de grado A/); partida.arsenal.tiene.push('dragon'); assert.match(objetivo(partida).texto, /grado A/); partida.armaduras.mago = 4; assert.match(objetivo(partida).texto, /dirige tu gremio/); partida.corro.pedida = true; assert.match(objetivo(partida).texto, /puerta violeta/); partida.corro.jefe = partida.corro.contada = true; assert.match(objetivo(partida).texto, /grado SR/); partida.armaduras.mago = 5;
  assert.match(objetivo(partida).texto, /Arco de los Titanes/);
  assert.match(objetivo(partida, 'jefe2').texto, /Cristales de Enlace/);
  const j = S.crearEstadoJugador(); j.viales = 1; j.esencia = 42.4;
  const txt = S.serializarPartida(partida, j, { x: 12.345, z: -6.78 });
  const back = S.deserializarPartida(txt);
  assert.ok(back.sellos.bastion && back.braseros.resuelto);
  assert.strictEqual(back.viales, 1);
  assert.strictEqual(back.esencia, 42);
  assert.deepStrictEqual(back.pos, { x: 12.3, z: -6.8 });
  assert.strictEqual(S.deserializarPartida('{basura'), null);
  assert.strictEqual(S.deserializarPartida('{"version":9}'), null);
});

test('Antorchas del Viento: el plazo empieza con la primera, se apagan al agotarse y se resuelven con las 4', async () => {
  const S = await cargar();
  const p = S.crearPuzleAgujas();
  assert.strictEqual(S.encenderAntorcha(p, 0, 10), 'primera');
  assert.strictEqual(S.encenderAntorcha(p, 0, 10), 'ya');
  assert.strictEqual(S.encenderAntorcha(p, 2, 10), 'encendida');
  assert.ok(!S.actualizarAgujas(p, 4));
  assert.ok(S.actualizarAgujas(p, 7), 'el viento las apaga');
  assert.deepStrictEqual(p.encendidas, [false, false, false, false]);
  for (const i of [3, 1, 0]) S.encenderAntorcha(p, i, 10);
  assert.strictEqual(S.encenderAntorcha(p, 2, 10), 'resuelto');
  assert.ok(p.resuelto && !S.actualizarAgujas(p, 99));
});

test('Pluma del Halcón: +1 vial; guardado antiguo sin antorchas y con 14 s en la resonancia se actualiza', async () => {
  const S = await cargar();
  const j = S.crearEstadoJugador({ reliquias: ['pluma'] });
  assert.strictEqual(j.vialesMax, S.AJUSTES.viales + 1);
  assert.strictEqual(j.viales, j.vialesMax);
  const viejo = S.crearPartida(); delete viejo.agujas; viejo.resonancia.limite = 14;
  const p = S.deserializarPartida(JSON.stringify(viejo));
  assert.ok(p.agujas && !p.agujas.resuelto && p.agujas.encendidas.length === 4);
  assert.strictEqual(p.resonancia.limite, S.AJUSTES.tiempoResonancia);
  const r = S.crearPartida(); r.agujas.resuelto = true;
  assert.ok(S.deserializarPartida(JSON.stringify(r)).agujas.encendidas.every(Boolean));
});

test('héroes: cada estilo cambia el combate y todos existen en el menú', async () => {
  const S = await cargar();
  const P = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'personajes.js')).href);
  assert.deepStrictEqual(Object.keys(S.ESTILOS).sort(), Object.keys(P.PERSONAJES).sort());
  const j = h => S.crearEstadoJugador(null, h), base = j();
  assert.ok(j('draconico').vidaMax === 110 && S.danoGolpe(j('draconico'), 0) === S.danoGolpe(base, 0));
  assert.ok(j('arquera').flechas && j('arquera').vidaMax === 85); assert.ok(S.costeGolpe(j('sombra'), 0) < S.costeGolpe(base, 0) && j('sombra').espalda > 1);
  assert.ok(S.danoLanza(j('vitral')) > S.danoLanza(base) && j('vitral').vidaMax === 90);
});

test('esquiva perfecta: prepara un único contraataque que caduca', async () => {
  const S = await cargar();
  const j = S.crearEstadoJugador();
  assert.ok(!S.usarContraataque(j));
  S.esquivaPerfecta(j);
  assert.strictEqual(j.esencia, S.AJUSTES.esencia.esquiva);
  assert.ok(S.usarContraataque(j) && !S.usarContraataque(j), 'solo uno');
  assert.strictEqual(S.danoGolpe(j, 2, true), Math.round(28 * S.AJUSTES.multContra));
  S.esquivaPerfecta(j);
  S.actualizarJugador(j, S.AJUSTES.tiempoContra + 0.1, {});
  assert.ok(!S.usarContraataque(j));
});

test('forja: las mejoras cuestan ecos, tienen tope y se aplican sin curar de más', async () => {
  const S = await cargar();
  const p = S.crearPartida();
  assert.ok(!S.comprarMejora(p, 'vigor') && !S.hayMejoraDisponible(p));
  S.ganarEcos(p, 'campeon');
  const antes = p.ecos;
  const j = S.crearEstadoJugador(p);
  j.vida = 30;
  assert.ok(S.comprarMejora(p, 'vigor'));
  assert.strictEqual(p.ecos, antes - S.costeMejora(0));
  S.recalcularJugador(j, p);
  assert.strictEqual(j.vidaMax, 112);
  assert.strictEqual(j.vida, 42);
  S.recalcularJugador(j, p, 'arquera'); // baja el máximo: recorta, no mata
  assert.ok(j.vida === 42 && j.vidaMax === 97);
  p.ecos = 99999;
  while (S.comprarMejora(p, 'filo')) { /* hasta el tope */ }
  assert.strictEqual(p.mejoras.filo, S.NIVEL_MEJORA_MAX);
  assert.ok(!S.comprarMejora(p, 'inventada'));
});

test('guardado: ecos, mejoras y campeones se conservan; las partidas antiguas siguen valiendo', async () => {
  const S = await cargar();
  const p = S.crearPartida();
  p.ecos = 77; p.mejoras.arcano = 2; p.campeones.push('grom');
  const q = S.deserializarPartida(S.serializarPartida(p, S.crearEstadoJugador(p), { x: 1, z: 2 }));
  assert.ok(q.ecos === 77 && q.mejoras.arcano === 2 && q.campeones[0] === 'grom');
  const vieja = JSON.parse(JSON.stringify(p)); delete vieja.ecos; delete vieja.mejoras; delete vieja.campeones;
  const v = S.deserializarPartida(vieja);
  assert.ok(v.ecos === 0 && v.mejoras.vigor === 0 && v.campeones.length === 0);
  assert.strictEqual(S.deserializarPartida(Object.assign({}, vieja, { mejoras: { filo: 99 } })).mejoras.filo, S.NIVEL_MEJORA_MAX);
});

test('estilos: Zuri es más rápida y el mandoble, lento pero con más alcance; cambiar de héroe lo recalcula', async () => {
  const S = await cargar();
  const p = S.crearPartida(), so = S.crearEstadoJugador(p, 'sombra'), dr = S.crearEstadoJugador({ ...p, armaduras: { pesada: 5 }, viste: { draconico: 'dragon' } }, 'draconico'), el = S.crearEstadoJugador(p, 'vitral');
  assert.ok(so.ritmo > 1 && dr.ritmo < 1 && dr.alcance > 0 && dr.remate > 0);
  assert.ok(el.ritmo === 1 && el.alcance === 0 && el.espalda === 1 && !el.flechas && !so.rebotes);
  // daño por segundo parecido: nadie deja atrás a los demás
  const dps = k => { const j = S.crearEstadoJugador(p, k); return S.danoGolpe(j, 0) * j.ritmo; }, base = dps();
  for (const k of Object.keys(S.ESTILOS)) assert.ok(dps(k) > base * 0.65 && dps(k) < base * 1.35, k + ' ' + dps(k));
  S.recalcularJugador(so, p, 'arquera');
  assert.ok(so.flechas && so.ritmo === 1 && so.espalda === 1);
  S.recalcularJugador(so, p, 'vitral');
  assert.ok(!so.flechas && so.rebotes === 2);
});

test('por la espalda: solo si el enemigo mira hacia el mismo lado que el golpe', async () => {
  const S = await cargar();
  assert.ok(S.porLaEspalda(0, 0, 2));            // mira a +Z y el golpe le llega desde -Z
  assert.ok(!S.porLaEspalda(Math.PI, 0, 2));     // de cara
  assert.ok(!S.porLaEspalda(Math.PI / 2, 0, 2)); // de lado
});
