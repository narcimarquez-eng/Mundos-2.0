// Los modelos que se repiten decenas de veces en un mapa tienen que ser ligeros (tools/aligerar-glb.mjs).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const RUTA = 'assets/models/cc0/street_lamp_01.glb';
const abrir = b => { const n = b.readUInt32LE(12); return { json: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n), total: b.readUInt32LE(8) }; };
const triangulos = j => j.meshes.flatMap(m => m.primitives).reduce((a, p) => a + j.accessors[p.indices].count / 3, 0);

test('la farola de los pueblos es ligera y conserva su tamaño, materiales y texturas', () => {
  const b = fs.readFileSync(RUTA), { json, total } = abrir(b);
  assert.strictEqual(total, b.length);
  assert.ok(triangulos(json) < 6000, String(triangulos(json)));
  assert.strictEqual(json.materials.length, 3); assert.ok(json.images.length >= 3);
  const alto = Math.max(...json.meshes.flatMap(m => m.primitives).map(p => json.accessors[p.attributes.POSITION].max[1]));
  assert.ok(Math.abs(alto - 3.87) < 0.02, String(alto));
});

test('aligerarGLB baja los triángulos y deja un archivo coherente', async () => {
  const { aligerarGLB } = await import('../tools/aligerar-glb.mjs');
  const { glb, piezas } = await aligerarGLB(fs.readFileSync(RUTA), 1500), { json, bin, total } = abrir(glb);
  assert.strictEqual(total, glb.length); assert.strictEqual(piezas.length, 1); assert.ok(piezas[0].ahora <= 1500 && piezas[0].error < 0.05, JSON.stringify(piezas));
  for (const p of json.meshes.flatMap(m => m.primitives)) {
    const a = json.accessors[p.indices], v = json.bufferViews[a.bufferView], n = json.accessors[p.attributes.POSITION].count;
    assert.ok(v.byteOffset + v.byteLength <= bin.length);
    for (const i of Object.values(p.attributes)) assert.strictEqual(json.accessors[i].count, n);
    for (let k = 0; k < a.count; k++) assert.ok((a.componentType === 5125 ? bin.readUInt32LE(v.byteOffset + k * 4) : bin.readUInt16LE(v.byteOffset + k * 2)) < n);
  }
  const igual = await aligerarGLB(glb, 1500);
  assert.strictEqual(igual.glb, glb);
});
