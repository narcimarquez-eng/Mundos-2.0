// Farolas (js/farolas.js): se encienden con la noche y el cristal de Poly Haven deja de ser negro y opaco.
const test = require('node:test');
const assert = require('node:assert');

test('apagadas de día, encendidas de noche y sin saltos entre medias', async () => {
  const { encendidoPorDia: f } = await import('../js/farolas.js');
  assert.strictEqual(f(1), 0); assert.strictEqual(f(0), 1);
  for (let d = 0; d < 1; d += 0.05) { assert.ok(f(d) >= f(d + 0.05)); assert.ok(f(d) - f(d + 0.05) < 0.2); }
});

test('el cristal pasa a ser transparente y brilla con el encendido; otros materiales no se tocan', async () => {
  const THREE = await import('three'), F = await import('../js/farolas.js');
  const cristal = new THREE.MeshStandardMaterial({ name: 'street_lamp_01_glass', transparent: true, map: new THREE.Texture() });
  const bombilla = new THREE.MeshStandardMaterial({ name: 'street_lamp_01_bulb' }), hierro = new THREE.MeshStandardMaterial({ name: 'street_lamp_01' });
  F.setLuzFaroles(0);
  assert.deepStrictEqual([cristal, bombilla, hierro].map(F.prepararFarol), ['cristal', 'bombilla', null]);
  assert.strictEqual(cristal.map, null); assert.ok(cristal.opacity < 0.3); assert.strictEqual(cristal.emissiveIntensity, 0);
  F.setLuzFaroles(1);
  assert.ok(cristal.emissiveIntensity > 1 && bombilla.emissiveIntensity > 3); assert.strictEqual(hierro.emissive.getHex(), 0);
  const geo = new THREE.BoxGeometry(0.4, 0.4, 0.4); geo.translate(0, 3.3, 0);
  const foco = F.focoDeFarol([{ geometry: geo, material: cristal, localMatrix: new THREE.Matrix4() }]);
  assert.ok(Math.abs(foco.y - 3.3) < 1e-6); assert.strictEqual(F.focoDeFarol([{ geometry: geo, material: hierro }]), null);
});

test('un halo por farola, en una sola pieza', async () => {
  const F = await import('../js/farolas.js');
  const h = F.crearHalos([{ x: 0, y: 3, z: 0 }, { x: 10, y: 3, z: 0, escala: 2 }], 2);
  assert.strictEqual(h.geometry.attributes.position.count, 2);
  assert.deepStrictEqual([...h.geometry.attributes.aTam.array], [2, 4]);
  assert.ok(h.geometry.boundingSphere.containsPoint(h.position.clone().set(11, 3, 0)));
});
