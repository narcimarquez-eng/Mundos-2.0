const test = require('node:test'), assert = require('node:assert');

test('las fotos que se repiten se limitan a la medida pedida y las demás, al doble', async () => {
  const { medidaFoto, limitarTexturas, limiteTexturas } = await import('../js/memoria-grafica.js');
  const repetida = { wrapS: 1000, wrapT: 1000 }, lamina = { wrapS: 1001, wrapT: 1001 };
  assert.deepEqual(medidaFoto(repetida, 1024, 1024, 512), { ancho: 512, alto: 512 });
  assert.deepEqual(medidaFoto(lamina, 2048, 1024, 512), { ancho: 1024, alto: 512 });
  assert.equal(medidaFoto(lamina, 1024, 1024, 512), null, 'cabe');
  assert.equal(medidaFoto(repetida, 4096, 4096, 0), null, 'sin límite');
  const r = { capabilities: { maxTextureSize: 16384 } }, libre = { capabilities: { maxTextureSize: 16384 } };
  limitarTexturas(r, 512); limitarTexturas(libre, 0);
  assert.equal(r.capabilities.maxTextureSize, 1024); assert.equal(limiteTexturas(r), 512);
  assert.equal(libre.capabilities.maxTextureSize, 16384); assert.equal(limiteTexturas(libre), 0);
});

test('Three.js sigue leyendo el límite al subir cada textura', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../node_modules/three/build/three.module.js'), 'utf8');
  assert.match(src, /resizeImage\( texture\.image, false, capabilities\.maxTextureSize \)/);
});

test('soltar la gráfica: una sola vez, y esa pérdida no se toma por un fallo', async () => {
  const { soltarGraficos, graficosSoltados } = await import('../js/memoria-grafica.js');
  let n = 0; const r = { forceContextLoss() { n++; assert.ok(graficosSoltados(r), 'apuntado antes de que llegue el aviso'); } };
  assert.ok(!graficosSoltados(r)); soltarGraficos(r); soltarGraficos(r); assert.equal(n, 1);
});

test('al quedarse sin gráfica: aligerar, bajar a Baja y parar; en segundo plano solo se repite', async () => {
  const { trasPerder, PLAZO } = await import('../js/memoria-grafica.js');
  let e = null; const ques = [];
  for (let i = 0; i < 4; i++) { e = trasPerder(e, 1000 + i * 1000, false); ques.push(e.que); }
  assert.deepEqual(ques, ['ligero', 'baja', 'parar', 'parar']);
  assert.equal(trasPerder(e, e.cuando + PLAZO + 1, false).que, 'ligero', 'mucho después se empieza de nuevo');
  assert.deepEqual(trasPerder({ n: 1, cuando: 0 }, 5000, true), { n: 1, cuando: 5000, que: 'repetir' });
});
