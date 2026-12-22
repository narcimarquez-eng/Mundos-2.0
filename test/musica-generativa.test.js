const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { pathToFileURL } = require('node:url');
const cargar = f => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);

test('música: cada compás sale ordenado, dentro de tono y con la misma semilla suena igual', async () => {
  const { CLIMAS, componerCompas, azarDe } = await cargar('musica-generativa.js');
  for (const clima of Object.keys(CLIMAS)) {
    const a = azarDe(5), b = azarDe(5); let total = 0;
    for (let n = 0; n < 16; n++) {
      const x = componerCompas(clima, n, a); assert.deepStrictEqual(x, componerCompas(clima, n, b)); total += x.length;
      x.forEach((q, k) => { assert.ok(q.t >= 0 && q.t < 4 && q.d > 0 && q.v > 0 && q.v <= 1 && q.n >= 0 && q.n < 100, JSON.stringify(q)); if (k) assert.ok(q.t >= x[k - 1].t); });
    }
    assert.ok(total > 16 * 4, clima);
  }
});

test('ciclo del día: avanza, distingue la noche y no mueve el sol en cada fotograma', async () => {
  const { CicloDia } = await cargar('ciclo-dia.js'), l = [], esc = { esc: { ambiente: {} }, setHora: (h, o) => l.push([h, o.suave]) };
  const c = new CicloDia(esc, { hora: 18.5, minutosDia: 13, minutosNoche: 11 });
  for (let i = 0; i < 30 * 40; i++) c.actualizar(1 / 30); // 40 s a 1 h por minuto
  assert.ok(Math.abs(c.hora - 19.17) < 0.02 && c.esNoche && l.length <= 20 && l.length >= 18 && l[0][1] === true, c.hora + ' ' + l.length);
  c.ponerHora(25); assert.ok(c.hora === 1 && c.esNoche); c.activo = false; c.actualizar(10); assert.strictEqual(c.hora, 1);
});
