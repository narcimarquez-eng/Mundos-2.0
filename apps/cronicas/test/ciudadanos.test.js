// La gente de la Ciudadela (js/ciudadanos.js) y la animación de js/habitantes.js
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, f)).href);
const partida = (n, fin) => ({ jefeDerrotado: !!fin, sellos: { bosque: n > 0, cascada: n > 1, bastion: n > 2 } });

test('la ciudad se llena con la historia y todos tienen algo que decir', async () => {
  const { presentes, frase, CIUDADANOS, PUBLICO } = await cargar('../js/ciudadanos.js');
  const cuantos = [0, 1, 2, 3].map(n => presentes(partida(n)).length).concat(presentes(partida(3, true)).length);
  for (let i = 1; i < cuantos.length; i++) assert.ok(cuantos[i] >= cuantos[i - 1]);
  assert.ok(cuantos[0] >= 3 && cuantos[4] === CIUDADANOS.length); assert.strictEqual(presentes(partida(3), 4).length, 4);
  for (const p of [partida(0), partida(1), partida(2), partida(3), partida(3, true)]) for (const c of presentes(p)) for (const n of [0, 1, 2]) { const t = frase(c.id, p, n); assert.ok(t && t.length < 130, c.id + ': ' + t); }
  for (const c of CIUDADANOS) { assert.strictEqual(c.frases.length, 5); assert.ok(c.x != null || c.sitios.length > 1, c.id); if (c.papel !== 'guardia') assert.ok(c.casa && PUBLICO[c.id], c.id); }
});

test('al andar los pies no patinan ni se hunden', async () => {
  const { pasoAndando, zancada } = await cargar('../../../js/habitantes.js');
  for (const falda of [false, true]) {
    const N = 200, L = 0.86, z = zancada(falda); let avance = 0;
    for (let i = 0; i < N; i++) { // pierna de apoyo (la que retrocede): lo que retrocede el pie es lo que avanza el cuerpo
      const a = pasoAndando(i / N * 2 * Math.PI, 1, falda), b = pasoAndando((i + 1) / N * 2 * Math.PI, 1, falda), apoyo = b.musloD > a.musloD ? 'musloD' : 'musloI';
      avance += L * (Math.sin(b[apoyo]) - Math.sin(a[apoyo])); assert.ok(Math.abs(L * Math.cos(a.musloD) - L + a.baja) < 1e-9);
    }
    assert.ok(Math.abs(avance - z) < 0.02, `${avance} y ${z}`);
  }
});

test('todos los que hablan tienen voz, y el gentío crece con la historia y calla de noche', async () => {
  const { CIUDADANOS, VOCES, gentio } = await cargar('../js/ciudadanos.js'), { VECINOS } = await cargar('../js/encargos.js');
  for (const id of [...CIUDADANOS.map(c => c.id), ...Object.keys(VECINOS)]) assert.ok(VOCES[id] && VOCES[id].tono > 80 && VOCES[id].tono < 280, id);
  const n = [0, 1, 2, 3].map(k => gentio(partida(k), false, false)).concat(gentio(partida(3, true), false, false));
  for (let i = 1; i < n.length; i++) assert.ok(n[i] > n[i - 1]);
  assert.strictEqual(gentio(partida(3), true, false), 0); assert.strictEqual(gentio(partida(3), false, true), 0);
});
