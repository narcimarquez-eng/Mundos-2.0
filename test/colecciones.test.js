// Colecciones de modelos por juego (js/colecciones.js): la lista, los archivos y lo que se ofrece a la IA coinciden
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const RAIZ = path.join(__dirname, '..');

test('cada modelo de una colección existe, mide lo que dice y tiene miniatura', async () => {
  const { COLECCIONES, MODELOS_COLECCION } = await import('../js/colecciones.js');
  assert.strictEqual(new Set(MODELOS_COLECCION.map(m => m.id)).size, MODELOS_COLECCION.length);
  for (const m of MODELOS_COLECCION) {
    const b = fs.readFileSync(path.join(RAIZ, m.ruta)), j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
    const cotas = j.meshes.flatMap(k => k.primitives.map(p => j.accessors[p.attributes.POSITION]));
    const alto = Math.max(...cotas.map(c => c.max[1])) - Math.min(...cotas.map(c => c.min[1]));
    assert.ok(Math.abs(alto - m.alto) < 0.02, `${m.id}: alto ${m.alto}, mide ${alto.toFixed(2)}`);
    assert.ok(fs.statSync(path.join(RAIZ, m.mini)).size > 500, m.mini);
  }
  for (const c of COLECCIONES) {
    const enLista = c.modelos.map(m => path.basename(m.ruta)).sort(), enCarpeta = fs.readdirSync(path.join(RAIZ, c.carpeta)).filter(f => f.endsWith('.glb')).sort();
    assert.deepStrictEqual(enCarpeta, enLista, `${c.carpeta} y la lista no coinciden`);
  }
});
test('los modelos de las colecciones están en el registro con su altura real', async () => {
  const { ASSETS_COLECCION } = await import('../js/colecciones.js'), { AssetRegistry } = await import('../js/asset-registry.js');
  const reg = new AssetRegistry();
  for (const m of ASSETS_COLECCION) { const a = reg.getAsset(m.id); assert.deepStrictEqual([a.source, a.url, a.targetHeight], ['local', m.ruta, m.alto]); }
  assert.strictEqual(reg.getAsset('cruce_nenufar'), null);
});
