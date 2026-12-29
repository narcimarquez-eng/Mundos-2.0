// Agrandar un mapa sin mover lo hecho (terrain.baseSize), lomas suaves (terrain.undulation) y caminos que se funden (paths[].blend)
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), { register } = require('node:module'), { pathToFileURL } = require('node:url');
const STUB = 'data:text/javascript,' + encodeURIComponent('export const Cache = {}; export class Group {} export class Box3 {} export class Vector3 {} export class GLTFLoader {} export class DRACOLoader {} export const MeshoptDecoder = {}; export function clone() { return null; } export class TextureLoader { setCrossOrigin() { return this; } } export default {};');
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' || s.startsWith('three/') ? { url: ${JSON.stringify(STUB)}, shortCircuit: true } : n(s, c); }`));
const E = require('../js/escenario-core.js');
async function mundo(bp) {
  const { crearWorldAPI } = await import(pathToFileURL(path.join(__dirname, '../js/world-api.js')).href), ctx = { E, esc: null }; ctx.abrir = e => { ctx.esc = e; };
  const api = crearWorldAPI(ctx), r = api.loadBlueprint(bp); assert.ok(r.ok, r.error); return { api, ctx, h: (x, z) => E.alturaEn(ctx.esc, x, z) };
}
const BASE = { name: 'Natural', size: 256, res: 65, terrain: { preset: 'plains', seed: 9, zones: [{ mode: 'plateau', pos: { x: 40, z: -40 }, radius: 40, height: 14, talud: 0.5 }] } };
const PTS = []; for (let x = -100; x <= 100; x += 20) for (let z = -100; z <= 100; z += 20) PTS.push([x, z]);

test('baseSize: el mapa crece y lo que ya había queda a la misma altura', async () => {
  const a = await mundo(BASE), b = await mundo({ ...BASE, size: 384, res: 97, terrain: { ...BASE.terrain, baseSize: 256 } }); assert.strictEqual(b.ctx.esc.terreno.tam, 384);
  for (const [x, z] of PTS) assert.ok(Math.abs(a.h(x, z) - b.h(x, z)) < 0.05, `${x},${z}: ${a.h(x, z)} ${b.h(x, z)}`);
  assert.strictEqual(b.api.getCurrentBlueprint().terrain.baseSize, 256);
});

test('undulation: sin ella nada cambia; con ella hay lomas, y los sitios en calma siguen igual', async () => {
  const a = await mundo(BASE), o = await mundo({ ...BASE, terrain: { ...BASE.terrain, undulation: 0 } });
  const q = { amount: 1, calm: [{ pos: { x: -60, z: 60 }, radius: 20 }] }, b = await mundo({ ...BASE, terrain: { ...BASE.terrain, undulation: q } });
  let max = 0; for (const [x, z] of PTS) { assert.strictEqual(o.h(x, z), a.h(x, z)); max = Math.max(max, Math.abs(b.h(x, z) - a.h(x, z))); }
  assert.ok(max > 0.8 && max < 5, String(max)); assert.ok(Math.abs(b.h(-60, 60) - a.h(-60, 60)) < 1e-6);
  assert.deepStrictEqual(b.api.getCurrentBlueprint().terrain.undulation, q);
  const c = await mundo(b.api.getCurrentBlueprint()); for (const [x, z] of PTS) assert.ok(Math.abs(c.h(x, z) - b.h(x, z)) < 0.05);
});

test('blend: se guarda, se cambia con un parche y no toca los caminos con bordillo', async () => {
  const w = await mundo({ ...BASE, paths: [{ name: 'Senda', style: 'dirt', width: 3, points: [[-90, 90], [90, 90]] }, { name: 'Calzada', style: 'stone', width: 3, blend: 0.2, points: [[-90, 60], [90, 60]] }] }), c = w.ctx.esc.caminos;
  assert.deepStrictEqual(c.map(k => E.fusionCamino(k)), [0.8, 0.2]); assert.strictEqual(w.api.getCurrentBlueprint().paths[1].blend, 0.2);
  assert.ok(w.api.patch({ updatePaths: [{ name: 'Senda', blend: 0 }] }).ok); assert.strictEqual(E.fusionCamino(w.ctx.esc.caminos.find(k => k.nombre === 'Senda')), 0);
  assert.strictEqual(E.fusionCamino({ tipo: 'piedra', bordes: true }), 0); assert.strictEqual(E.fusionCamino({ tipo: 'asfalto' }), 0);
  const v = E.deserializar(E.serializar(w.ctx.esc)); assert.deepStrictEqual(v.escenario.caminos.map(k => k.fusion).sort(), [0, 0.2]);
});
