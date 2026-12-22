// Animales del motor: catálogo (js/escenario-core.js), modelos (assets/models/animales), WorldAPI `wildlife` (js/world-fauna.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { register } = require('node:module');
const STUB = 'data:text/javascript,' + encodeURIComponent('export const Cache = { enabled: false }; export class Group {} export class Box3 {} export class Vector3 {} export class GLTFLoader {} export class DRACOLoader {} export const MeshoptDecoder = {}; export function clone() { return null; } export const MathUtils = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)) }; export default {};');
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { if (s === 'three' || s.startsWith('three/')) return { url: ${JSON.stringify(STUB)}, shortCircuit: true }; return n(s, c); }`));
const E = require('../js/escenario-core.js');
async function nuevaAPI() { const { crearWorldAPI } = await import('../js/world-api.js'), ctx = { E, esc: null }; ctx.abrir = e => { ctx.esc = e; }; return { api: crearWorldAPI(ctx), ctx }; }
const BASE = { name: 'Fauna', size: 320, res: 129, biome: 'temperate', terrain: { preset: 'plains', seed: 7, zones: [{ mode: 'plateau', pos: { x: 0, z: -110 }, radius: 40, height: 22, talud: 0.5 }] },
  pois: [{ id: 'inicio', type: 'spawn', pos: { x: 0, z: 120 } }, { id: 'casa', type: 'house', pos: { x: 40, z: 40 } }, { id: 'bosque', type: 'forest', pos: { x: -90, z: 0 }, radius: 36 }, { id: 'lago', type: 'lake', pos: { x: 90, z: -40 }, radius: 22 }],
  paths: [{ from: 'inicio', to: 'casa' }] };
const manadas = ctx => ctx.esc.elementos.filter(e => e.tipo === 'animales');

test('cada especie tiene su modelo, ligero y con los cinco movimientos (el perro, además, ladra)', () => {
  const dir = path.join(__dirname, '../assets/models/animales'); let total = 0;
  for (const id of Object.keys(E.ANIMALES)) {
    const b = fs.readFileSync(path.join(dir, id + '.glb')); total += b.length;
    const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
    assert.deepStrictEqual(j.animations.map(a => a.name).sort(), id === 'perro' ? ['Bark', 'Graze', 'Idle', 'Rest', 'Run', 'Walk'] : ['Graze', 'Idle', 'Rest', 'Run', 'Walk'], id);
    for (const p of E.ANIMALES[id].caza || []) assert.ok(E.ANIMALES[p] && !E.ANIMALES[p].manso && E.ANIMALES[p].v[1] > 0, id + ' caza ' + p);
    assert.ok(j.accessors[j.meshes[0].primitives[0].indices].count / 3 < 4800, id); assert.ok(b.length < 260e3, id);
    const C = E.ANIMALES[id]; assert.ok(C.n && C.en.length && C.v[1] > C.v[0] && C.susto > 0 && C.largo > 0 && ['pradera', 'bosque', 'montana', 'orilla'].includes(C.sitio), id);
    for (const b2 of C.biomas) assert.ok(E.BIOMAS[b2], id + ' ' + b2);
  }
  assert.ok(total < 6e6); assert.match(fs.readFileSync(path.join(dir, 'LICENCIA-animaJS.txt'), 'utf8'), /MIT/);
  assert.strictEqual(fs.readdirSync(dir).filter(f => f.endsWith('.glb')).length, Object.keys(E.ANIMALES).length);
  const en = Object.keys(E.ANIMALES).flatMap(id => E.ANIMALES[id].en); assert.strictEqual(new Set(en).size, en.length, 'nombres repetidos');
});

test('los nombres en inglés, español, plural o con espacios dan con la especie', () => {
  for (const [q, id] of [['deer', 'cierva'], ['Red Fox', 'zorro'], ['wolves', 'lobo'], ['foxes', 'zorro'], ['ovejas', 'oveja'], ['Jabalí', 'jabali'], ['rabbits', 'conejo'], ['Íbice', 'ibice'], ['horse', 'caballo'], ['lion', null], ['', null], ['resolver', null]]) assert.strictEqual(E.ANIMALES.resolver(q), id, q);
});

test('wildlife con species pone una manada; sin ella, los pájaros de siempre; y lo desconocido avisa', async () => {
  const { api, ctx } = await nuevaAPI();
  const r = api.loadBlueprint(Object.assign({}, BASE, { pois: BASE.pois.concat([
    { id: 'ciervos', type: 'wildlife', species: 'deer', count: 6, radius: 20, pos: { x: -20, z: 60 } }, { id: 'aves', type: 'wildlife' }, { id: 'peces', type: 'wildlife', species: 'fish', pos: { x: 90, z: -40 } },
    { id: 'lobos', type: 'wolf', pos: { x: -60, z: -60 } }, { id: 'leon', type: 'wildlife', species: 'lion' }, { id: 'ovejas', type: 'animals', props: { species: 'sheep' }, near: 'casa', temper: 'shy' }]) }));
  assert.ok(r.ok, r.error);
  const de = id => ctx.esc.elementos.find(e => e.props._bpId === id);
  assert.strictEqual(de('ciervos').tipo, 'animales'); assert.deepStrictEqual([de('ciervos').props.especie, de('ciervos').props.cantidad, de('ciervos').props.radio], ['cierva', 6, 20]);
  assert.deepStrictEqual([de('aves').tipo, de('aves').props.especie, de('aves').props.cantidad], ['fauna', 'pajaros', 14]); assert.strictEqual(de('peces').props.especie, 'peces');
  assert.strictEqual(de('lobos').props.especie, 'lobo'); assert.deepStrictEqual([de('ovejas').props.especie, de('ovejas').props.cantidad, de('ovejas').props.caracter], ['oveja', 7, 'huidizo']);
  assert.ok(!de('leon')); assert.ok(r.report.warnings.some(w => /lion/.test(w.message) && /deer/.test(w.message)));
  // Se guarda y se recarga igual, también como .escenario.json
  const bp = api.getCurrentBlueprint(), q = bp.pois.find(p => p.id === 'ciervos'); assert.deepStrictEqual([q.type, q.species, q.count, q.radius, q.props], ['wildlife', 'deer', 6, 20, undefined]);
  const antes = JSON.stringify(manadas(ctx).map(e => [e.x, e.z, e.props.especie, e.props.cantidad, e.props.radio, e.props.caracter, e.props.semilla])); assert.ok(api.loadBlueprint(bp).ok);
  assert.strictEqual(JSON.stringify(manadas(ctx).map(e => [e.x, e.z, e.props.especie, e.props.cantidad, e.props.radio, e.props.caracter, e.props.semilla])), antes);
  const otra = E.deserializar(JSON.stringify(E.serializar(ctx.esc))).escenario; assert.strictEqual(otra.elementos.filter(e => e.tipo === 'animales').length, manadas(ctx).length);
});

test('patch cambia especie, número y radio de unos animales, y quita los que se le diga', async () => {
  const { api, ctx } = await nuevaAPI(); assert.ok(api.loadBlueprint(BASE).ok);
  assert.ok(api.patch({ pois: [{ id: 'm', type: 'wildlife', species: 'rabbit', pos: { x: 0, z: 0 } }] }).ok);
  const m = () => ctx.esc.elementos.find(e => e.props._bpId === 'm'); assert.strictEqual(m().props.especie, 'conejo');
  api.patch({ pois: [{ id: 'm', species: 'bear', count: 2, radius: 30 }] }); assert.deepStrictEqual([m().tipo, m().props.especie, m().props.cantidad, m().props.radio], ['animales', 'oso', 2, 30]);
  assert.strictEqual(api.getCurrentBlueprint().pois.find(p => p.id === 'm').species, 'bear');
  api.patch({ pois: [{ id: 'm', species: 'birds' }] }); assert.deepStrictEqual([m().tipo, m().props.especie], ['fauna', 'pajaros']);
  api.patch({ pois: [{ id: 'm', species: 'cow' }] }); assert.deepStrictEqual([m().tipo, m().props.especie], ['animales', 'vaca']);
  api.patch({ removePois: ['m'] }); assert.ok(!m());
});

test('wildlife: true reparte especies del bioma, cada una en su sitio, y es repetible', async () => {
  const { api, ctx } = await nuevaAPI();
  for (const [biome, nativo] of [['temperate', 'templado'], ['snowy', 'nevado'], ['desert', 'desierto'], ['tropical', 'tropical']]) {
    const r = api.loadBlueprint(Object.assign({}, BASE, { biome, wildlife: 0.8 })); assert.ok(r.ok, r.error); assert.strictEqual(ctx.esc.terreno.bioma, nativo);
    const M = manadas(ctx); assert.ok(M.length >= 4 && M.length <= 10, biome + ' ' + M.length); assert.ok(new Set(M.map(e => e.props.especie)).size >= 3, biome);
    for (const e of M) {
      assert.ok(E.ANIMALES[e.props.especie].biomas.includes(nativo), e.props.especie); assert.ok(!E.ANIMALES[e.props.especie].manso);
      assert.ok(!(E.aguaEn(ctx.esc, e.x, e.z) > E.alturaEn(ctx.esc, e.x, e.z)), 'en el agua');
      for (const q of ctx.esc.elementos) if (q.tipo === 'casa_pueblo' || q.tipo === 'inicio') assert.ok(Math.hypot(q.x - e.x, q.z - e.z) > 18, q.tipo);
    }
  }
  api.loadBlueprint(Object.assign({}, BASE, { wildlife: true })); const a = JSON.stringify(manadas(ctx).map(e => [e.props.especie, e.x, e.z, e.props.cantidad]));
  api.loadBlueprint(Object.assign({}, BASE, { wildlife: true })); assert.strictEqual(JSON.stringify(manadas(ctx).map(e => [e.props.especie, e.x, e.z, e.props.cantidad])), a);
  // El Blueprint guardado lleva los POIs sueltos, no el campo: al recargarlo no se duplican
  const bp = api.getCurrentBlueprint(); assert.strictEqual(bp.wildlife, undefined); const n = manadas(ctx).length; api.loadBlueprint(bp); assert.strictEqual(manadas(ctx).length, n);
  // patch sustituye el reparto y respeta los puestos a mano
  api.patch({ pois: [{ id: 'mia', type: 'wildlife', species: 'cow', pos: { x: 30, z: 70 } }] });
  api.patch({ wildlife: { density: 0.6, species: ['wolf', 'reindeer'] } }); assert.deepStrictEqual([...new Set(manadas(ctx).map(e => e.props.especie))].sort(), ['lobo', 'reno', 'vaca']);
  assert.strictEqual(new Set(ctx.esc.elementos.map(e => e.props._bpId || e.id)).size, ctx.esc.elementos.length);
  api.patch({ wildlife: 0 }); assert.deepStrictEqual(manadas(ctx).map(e => e.props.especie), ['vaca']);
});

test('los animales no estorban: ni chocan, ni tapan caminos, ni salen en los avisos', async () => {
  const { api, ctx } = await nuevaAPI(); api.loadBlueprint(BASE); const antes = api.getSceneReport().warnings.length;
  api.patch({ pois: [{ id: 'm', type: 'wildlife', species: 'sheep', pos: { x: 20, z: 80 }, exact: true }] });
  assert.strictEqual(api.getSceneReport().warnings.length, antes);
  const { MundoSDK } = await import('../js/mundo-sdk.js'), sdk = new MundoSDK(ctx.esc, { core: E }); assert.ok(!sdk.colisionadores.some(c => c.tipo === 'animales'));
});

test('el esquema y los dos prompts enseñan los animales a las IA', async () => {
  const { api } = await nuevaAPI(), f = api.getBlueprintSchema().properties;
  assert.ok(f.wildlife && f.pois.itemShape.type.includes('wildlife')); for (const id of Object.keys(E.ANIMALES)) assert.ok(f.pois.itemShape.wildlifeSpecies.includes(E.ANIMALES[id].en[0]), id);
  for (const a of ['js/ia-modal.js', 'server.js']) assert.match(fs.readFileSync(path.join(__dirname, '..', a), 'utf8'), /wildlife \(true o 0\.\.1\)/);
});

test('la huida se aleja del peligro y, muy lejos de casa, tira hacia ella; todos pisan la hierba', async () => {
  const { rumboHuida, medidas } = await import('../js/animales.js');
  assert.ok(Math.abs(rumboHuida({ x: 0, z: 0, cx: 0, cz: 0 }, { x: 0, z: -10 })) < 1e-9); // peligro al norte: huye al sur (+z)
  const lejos = rumboHuida({ x: 0, z: 100, cx: 100, cz: 100 }, { x: 0, z: 90 }); assert.ok(Math.sin(lejos) > 0.3 && Math.cos(lejos) > 0);
  for (const id of Object.keys(E.ANIMALES)) { const m = medidas(E.ANIMALES[id].largo); assert.ok(m.pisa.radio >= 0.3 && m.pisa.radio < 1 && m.ver.movil > 30 && m.ver.cinematografico <= 165, id); }
});

test('hunt: false deja quietos a los depredadores, y se guarda', async () => {
  const { api, ctx } = await nuevaAPI(); api.loadBlueprint(BASE);
  api.patch({ pois: [{ id: 'z', type: 'wildlife', species: 'fox', pos: { x: 0, z: 0 } }, { id: 'l', type: 'wildlife', species: 'wolf', pos: { x: 60, z: 90 }, hunt: false }] });
  const m = id => ctx.esc.elementos.find(e => e.props._bpId === id), g = id => api.getCurrentBlueprint().pois.find(p => p.id === id);
  assert.strictEqual(m('z').props.caza, undefined); assert.strictEqual(m('l').props.caza, false); assert.strictEqual(g('l').hunt, false); assert.strictEqual(g('z').hunt, undefined);
  assert.ok(api.loadBlueprint(api.getCurrentBlueprint()).ok); assert.strictEqual(m('l').props.caza, false); assert.ok(!('hunt' in m('l').props));
  api.patch({ pois: [{ id: 'l', hunt: true }] }); assert.strictEqual(m('l').props.caza, undefined);
});
