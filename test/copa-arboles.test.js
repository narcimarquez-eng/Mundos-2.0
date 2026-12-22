// Sombreado de las copas (js/vegetacion.js): se inserta en trozos del shader de three. Si una versión nueva los cambia de
// nombre, el arreglo dejaría de aplicarse sin avisar (copas azules y peladas): este test lo detecta.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test('las copas aplican la corrección de opacidad y de luz del cielo en el shader de three', async () => {
  const THREE = await import('three');
  const { conViento, COPA } = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'vegetacion.js')).href);
  const base = THREE.ShaderLib.physical, mat = new THREE.MeshStandardMaterial();
  const sh = { uniforms: {}, vertexShader: base.vertexShader, fragmentShader: base.fragmentShader };
  conViento(mat, { value: 0 }, true); mat.onBeforeCompile(sh);
  assert.match(sh.fragmentShader, /textureSize\(map, 0\)/);
  assert.match(sh.fragmentShader, /iblIrradiance = luzCielo/);
  assert.strictEqual(sh.uniforms.uCopa, COPA);
  assert.match(THREE.ShaderChunk.lights_fragment_maps, /iblIrradiance \+=/);
  assert.match(THREE.ShaderChunk.lights_fragment_maps, /radiance \+=/);
  assert.match(THREE.ShaderChunk.alphatest_fragment, /alphaTest/);
  // El tronco no lleva la corrección
  const tr = { uniforms: {}, vertexShader: base.vertexShader, fragmentShader: base.fragmentShader };
  conViento(mat, { value: 0 }, false); mat.onBeforeCompile(tr);
  assert.strictEqual(tr.fragmentShader, base.fragmentShader);
});
