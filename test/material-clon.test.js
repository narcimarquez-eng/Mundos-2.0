// Copiar un material PBR no debe convertir sus texturas a texto (Material.clone pasa userData por JSON)
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// En Node no hay lienzos: uno de mentira basta, porque aquí no se mira la imagen
function lienzoFalso() {
  const datos = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createImageData' ? datos : k === 'getImageData' ? (x, y, w, h) => datos(w, h)
    : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  return { width: 1, height: 1, style: {}, getContext: () => ctx };
}

test('clonar un material vinculado al PBR no serializa texturas y conserva sus mapas', async t => {
  const THREE = await import('three');
  const F = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'fotorrealismo.js')).href);
  const antes = globalThis.document;
  const imagen = () => ({ style: {}, addEventListener() {}, removeEventListener() {} });
  globalThis.document = { createElement: lienzoFalso, createElementNS: (ns, n) => (n === 'canvas' ? lienzoFalso() : imagen()) };
  t.after(() => { globalThis.document = antes; });
  let veces = 0;
  class Espia extends THREE.Texture { toJSON() { veces++; return {}; } }
  const mapa = new Espia();
  const mat = new THREE.MeshStandardMaterial({ map: mapa });
  F.vincularMaterialPBR(mat, 'piedra', {});
  assert.ok(mat.userData.pbrInfo && mat.userData.pbrInfo.mapOriginal === mapa);
  assert.ok(mat.userData.pbrSet);
  const copia = mat.clone();
  assert.strictEqual(veces, 0);
  assert.strictEqual(copia.map, mat.map);
  assert.strictEqual(copia.normalMap, mat.normalMap);
  mat.userData.aplicarPBR(false);
  assert.strictEqual(mat.map, mapa);
});
