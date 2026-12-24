import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ANCHO, BARANDAS, HUESOS, LARGO, META, MUNECOS, PIDE, RAMPAS, TRAZA, cota, enPista, leerPartida, sumar } from '../js/pista.js';
import { Bajada } from '../js/bajada.js';

const bp = JSON.parse(fs.readFileSync(new URL('../mundo/montana.blueprint.json', import.meta.url), 'utf8')), H = bp.terrain.zones[0].heights, N = H.length;
const altura = (x, z) => { const a = (x / bp.size + 0.5) * (N - 1), b = (z / bp.size + 0.5) * (N - 1), i = Math.min(N - 2, Math.floor(a)), j = Math.min(N - 2, Math.floor(b)), f = a - i, g = b - j; return (H[j][i] * (1 - f) + H[j][i + 1] * f) * (1 - g) + (H[j + 1][i] * (1 - f) + H[j + 1][i + 1] * f) * g; };
// Baja entera con un piloto: mando(b) dice qué hacer en cada fotograma
function bajar(mando, dt = 1 / 60) {
  const b = new Bajada(altura), ev = []; let t = 0;
  while (!b.llego && t < 200) { ev.push(...b.paso(dt, mando(b) || {})); t += dt; assert.ok(Math.abs(b.u) <= ANCHO && Number.isFinite(b.y)); const p = enPista(b.s, b.u); assert.ok(b.y > altura(p.x, p.z) - 0.6, 'hundido en ' + b.s); }
  return { b, ev, t };
}

test('la pista cabe en el mapa, no se cruza y sus curvas son más abiertas que ella', () => {
  for (let s = 0; s <= LARGO; s++) assert.ok(Math.abs(TRAZA[s][0]) < 300 && Math.abs(TRAZA[s][1]) < 300);
  for (let s = 5; s < LARGO - 5; s += 2) { let d = enPista(s + 2).rumbo - enPista(s - 2).rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); assert.ok(4 / Math.max(1e-6, Math.abs(d)) > ANCHO * 1.8, 'curva cerrada en ' + s); }
  for (let a = 0; a < LARGO; a += 6) for (let b = a + 60; b < LARGO; b += 6) assert.ok(Math.hypot(TRAZA[a][0] - TRAZA[b][0], TRAZA[a][1] - TRAZA[b][1]) > ANCHO * 3);
});
test('el relieve guardado es el de la pista y es llano de lado a lado', () => {
  for (let s = 4; s < LARGO - 4; s += 3) for (const u of [-5, 0, 5]) { const p = enPista(s, u); assert.ok(Math.abs(altura(p.x, p.z) - cota(s)) < 1.3, `${s} ${u}`); }
});
test('todo está dentro de la pista y antes de la meta', () => { for (const q of [...RAMPAS, ...BARANDAS, ...HUESOS, ...MUNECOS]) assert.ok(q.s + (q.largo || 0) < META && Math.abs(q.u) < ANCHO - 0.8); });
test('sin tocar nada se llega a la meta en un minuto más o menos', () => { const { b, t } = bajar(() => ({})); assert.ok(b.llego && t > 40 && t < 80, 't=' + t); });
test('va igual a 25 imágenes por segundo que a 60', () => { const a = bajar(() => ({})), c = bajar(() => ({}), 1 / 25); assert.ok(Math.abs(a.t - c.t) < 1 && Math.abs(a.b.cogidos.size - c.b.cogidos.size) <= 1); });
test('dando bandazos y saltando siempre tampoco se sale ni se atasca', () => { const { b } = bajar(q => { if (!q.aire) q.saltar(); return { x: Math.sin(q.s / 6) > 0 ? 1 : -1, y: -1 }; }); assert.ok(b.llego); });
test('las rampas dan tiempo para un truco', () => { const { ev } = bajar(b => { const r = RAMPAS.find(q => q.s + q.largo > b.s); return { x: r ? Math.max(-1, Math.min(1, r.u - b.u)) : 0 }; }), saltos = ev.filter(e => e.tipo === 'cae' && e.aire > 0.8); assert.ok(saltos.length >= RAMPAS.length, JSON.stringify(saltos)); });
test('buscando los huesos y haciendo trucos se ganan las tres estrellas', () => {
  const { b, ev } = bajar(q => { if (q.aire && q.tAire > 0.1) q.hacerTruco(); const h = HUESOS.find((o, i) => !q.cogidos.has(i) && o.s > q.s + 0.5); return { x: h ? Math.max(-1, Math.min(1, h.u - q.u)) : 0 }; });
  const r = b.resultado; assert.ok(r.huesos >= PIDE.huesos + 4 && r.trucos >= PIDE.trucos + 2, JSON.stringify(r)); assert.ok(ev.some(e => e.tipo === 'baranda'));
  assert.equal(sumar(leerPartida(''), r).fin, true);
});
test('las estrellas se guardan entre bajadas y un guardado roto no estorba', () => {
  for (const t of [null, '{', '7', '{"estrellas":3}']) assert.equal(leerPartida(t).fin, false);
  let p = sumar(leerPartida(''), { huesos: 30, trucos: 0 }); assert.deepEqual(p.estrellas, [true, true, false]);
  p = sumar(leerPartida(JSON.stringify(p)), { huesos: 0, trucos: 9 }); assert.equal(p.fin, true); assert.equal(p.bajadas, 2); assert.equal(p.huesos, 30);
});
