// Copias completas de cerca y ligeras de lejos (js/reparto-lejano.js)
const test = require('node:test');
const assert = require('node:assert');
const cargar = async () => ({ THREE: await import('three'), R: await import('../js/reparto-lejano.js'), P: await import('../js/pieza-sencilla.js') });
const fila = (THREE, geo, n) => {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), n);
  for (let i = 0; i < n; i++) { m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * 10, 0, 0)); m.setColorAt(i, new THREE.Color(i / 10, 0, 0)); }
  return m;
};
const xs = m => Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array[i * 16 + 12]);

test('cada copia se dibuja una sola vez, en su versión y con su color', async () => {
  const { THREE, R, P } = await cargar(), geo = P.anexarSencilla(new THREE.BoxGeometry(1, 1, 1), [0, 1, 2]), m = fila(THREE, geo, 8);
  const r = new R.RepartoLejano(THREE, m, { distancia: 25, lejos: 'sencilla' });
  r.actualizar({ x: 0, y: 0, z: 0 });
  assert.deepStrictEqual(xs(m), [0, 10, 20]); assert.deepStrictEqual(xs(r.lejana), [30, 40, 50, 60, 70]);
  assert.ok(Math.abs(r.lejana.instanceColor.array[0] - 0.3) < 1e-6);
  r.lejana.onBeforeRender(null, null, null, geo); assert.strictEqual(geo.drawRange.count, 3);
  m.onBeforeRender(null, null, null, geo); assert.strictEqual(geo.drawRange.count, 36);
  assert.strictEqual(r.actualizar({ x: 1, y: 0, z: 0 }), false); // casi no se ha movido
  r.actualizar({ x: 70, y: 0, z: 0 });
  assert.deepStrictEqual(xs(m), [50, 60, 70]); assert.strictEqual(r.lejana.count, 5);
  r.actualizar({ x: 0, y: 500, z: 0 });
  assert.strictEqual(m.visible, false); assert.strictEqual(r.lejana.count, 8);
});

test('sin versión de lejos, las lejanas no se dibujan', async () => {
  const { THREE, R } = await cargar(), m = fila(THREE, new THREE.BoxGeometry(1, 1, 1), 4), r = new R.RepartoLejano(THREE, m, { distancia: 15, lejos: null });
  r.actualizar({ x: 0, y: 0, z: 0 });
  assert.strictEqual(r.lejana, null); assert.deepStrictEqual(xs(m), [0, 10]);
});

test('aligera copas y ramas sin romper la malla', async () => {
  const { R } = await cargar(), nq = 8, q = { pos: new Float32Array(nq * 12), nrm: new Float32Array(nq * 12), uv: new Float32Array(nq * 8), idx: new Uint16Array(nq * 6) };
  for (let k = 0; k < nq; k++) { q.pos.set([k * 5, 0, 0, k * 5 + 1, 0, 0, k * 5 + 1, 1, 0, k * 5, 1, 0], k * 12); q.idx.set([0, 1, 2, 0, 2, 3].map(v => v + k * 4), k * 6); }
  const s = R.ralearHojas(q, 4);
  assert.strictEqual(s.idx.length, 12); assert.strictEqual(Math.max(...s.idx), 7);
  assert.strictEqual(s.pos[3] - s.pos[0], 2); assert.strictEqual((s.pos[12] + s.pos[15]) / 2, 20.5); // el doble de grande, en su sitio
  q.pos.set([0, 0, 0, 9, 0, 0, 9, 9, 0, 0, 9, 0], 12); // la segunda pieza es la mayor
  const g = R.ramasGruesas(q, 2);
  assert.deepStrictEqual([...g.idx], [4, 5, 6, 4, 6, 7]);
});
