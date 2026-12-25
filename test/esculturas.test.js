// Datos esculpidos con Blender (tools/blender/): completos, válidos y ligeros
const test = require('node:test'), assert = require('node:assert');

test('las esculturas son mallas válidas y ligeras', async () => {
  const { ROCAS } = await import('../js/esculturas/rocas-datos.js'), { MONUMENTOS } = await import('../js/esculturas/monumentos-datos.js'), { RUINAS } = await import('../js/esculturas/ruinas-datos.js'), { CARPINTERIA } = await import('../js/esculturas/carpinteria-datos.js');
  for (const f of ['canto', 'losa', 'bloque', 'aguja', 'partida', 'risco']) for (const v of [0, 1, 2]) assert.ok(ROCAS[f + v], f + v);
  for (const f of ['caliza_estratificada', 'granito_anguloso', 'basalto_columnar', 'volcanica_obsidiana', 'saliente']) assert.ok(ROCAS[f], f);
  for (const f of ['cofre_madera', 'cofre_hierro', 'tapa_madera', 'tapa_hierro', 'tabla0', 'tabla1', 'bisagra', 'aldaba', 'clavo']) assert.ok(CARPINTERIA[f], f);
  for (const [k, [n, m, paso, datos]] of Object.entries({ ...ROCAS, ...MONUMENTOS, ...RUINAS, ...CARPINTERIA })) {
    const b = Buffer.from(datos, 'base64');
    assert.strictEqual(b.length, n * 10 + m * 2, k);
    assert.ok(paso > 0 && m % 3 === 0, k);
    for (let i = 0; i < m; i++) assert.ok(b.readUInt16LE(n * 6 + i * 2) < n, k);
    if (k in ROCAS) assert.ok(m / 3 <= 720, `${k}: se repite cientos de veces por mapa`);
    if (/^sillar/.test(k)) assert.ok(m / 3 <= 130, `${k}: una torre lleva cientos`);
  }
});
