// Lo que se le cuenta a la IA (esquema, prompts y catálogo) incluye la vegetación, los caminos y las uniones del agua
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { register } = require('node:module');

const STUB = 'data:text/javascript,' + encodeURIComponent(`
  export const Cache = { enabled: false };
  export class Group {} export class Box3 {} export class Vector3 {}
  export class GLTFLoader {} export class DRACOLoader {} export const MeshoptDecoder = {};
  export function clone() { return null; }
  export class TextureLoader { setCrossOrigin() { return this; } }
  export default {};
`);
register('data:text/javascript,' + encodeURIComponent(`
  export async function resolve(spec, ctx, next) {
    if (spec === 'three' || spec.startsWith('three/')) return { url: ${JSON.stringify(STUB)}, shortCircuit: true };
    return next(spec, ctx);
  }
`));
const { pathToFileURL } = require('node:url');
const E = require('../js/escenario-core.js');
const cargar = f => { global.window = global.window || {}; window.Escenario = E; return import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href); };

test('el esquema y los prompts de la IA hablan de arbustos, plantas, caminos y ríos', async () => {
  const w = await cargar('world-api.js'), m = await cargar('ia-modal.js');
  const esquema = w.getBlueprintSchema(E);
  const p = m.buildBridgePrompt(esquema, 'un valle'), regla = p.slice(p.indexOf('Reglas importantes'));
  for (const c of ['shrubs', 'wildPlants', 'grassHeight', 'grassDensity', 'groundDetail']) { assert.ok(JSON.stringify(esquema).includes(`"${c}"`), c); assert.ok(regla.includes(c), c); assert.ok(m.buildReviewBridgePrompt({}, {}).includes(c), c); }
  for (const c of ['gramíneas', 'rodadas', 'desemboque', 'afluente']) assert.ok(p.includes(c), c);
});
test('la IA y MundoAPI conocen las lomas suaves y los caminos que se funden', async () => {
  const w = await cargar('world-api.js'), m = await cargar('ia-modal.js'), { obtenerCapacidades } = await cargar('api.js'), q = w.getBlueprintSchema(E), p = m.buildBridgePrompt(q, 'un valle');
  for (const c of ['undulation', 'blend']) { assert.ok(JSON.stringify(q).includes(`"${c}"`), c); assert.ok(p.slice(p.indexOf('Reglas importantes')).includes(c), c); assert.ok(m.buildReviewBridgePrompt({}, {}).includes(c), c); }
  assert.ok(obtenerCapacidades(E).terrenoNatural.fusion);
});
test('MundoAPI.capacidades conoce la vegetación automática', async () => {
  const { obtenerCapacidades } = await cargar('api.js');
  assert.deepStrictEqual(Object.keys(obtenerCapacidades(E).vegetacionAuto), ['hierbaAuto', 'hierbaAlto', 'plantasSilvestres', 'arbustos', 'detalleSuelo']);
});

async function nueva() { const { crearWorldAPI } = await cargar('world-api.js'), ctx = { E, esc: null }; ctx.abrir = e => { ctx.esc = e; }; return { api: crearWorldAPI(ctx), ctx }; }
const BASE = { name: 'IA', size: 192, res: 65, terrain: { preset: 'plains', seed: 3 } };
const el = (ctx, id) => ctx.esc.elementos.find(e => e.props._bpId === id);

test('el esquema lista todos los árboles y las opciones de cada POI con sus valores', async () => {
  const { getBlueprintSchema } = await cargar('world-api.js'), f = getBlueprintSchema(E).properties.pois.itemShape;
  for (const k of ['roble_real', 'cerezo', 'cactus', 'mixto', 'pinsapo', 'ptt_haya']) assert.ok(f.treeSpecies.includes(k), k);
  assert.match(f.poiProps.forest, /radius .*density .*undergrowth natural/); assert.match(f.poiProps.gate, /style durin\|enana/); assert.match(f.poiProps.campfire, /style campamento/);
});

test('entiende nombres en inglés y opciones fuera de props, y avisa de lo que no existe', async () => {
  const { api, ctx } = await nueva();
  const r = api.loadBlueprint({ ...BASE, vegetation: 1, pois: [
    { id: 'b', type: 'forest', pos: [40, 40], radius: 20, species: 'oak', undergrowth: 'flowers', density: 0.5 },
    { id: 'p', type: 'gate', pos: [-40, 40], style: 'dwarven' }, { id: 'q', type: 'ruin', pos: [-40, -40], style: 'inventado' },
    { id: 'v', type: 'village_cluster', pos: [40, -40], size: 2, layout: 'organic', walls: true } ] });
  assert.ok(r.ok, r.error); const b = el(ctx, 'b').props;
  assert.deepStrictEqual([b.especie, b.sotobosque, b.radio, b.densidad], ['roble_real', 'flores', 20, 8]);
  assert.strictEqual(el(ctx, 'p').props.estilo, 'enana'); assert.strictEqual(el(ctx, 'q').props.estilo, 'arco_roto'); assert.strictEqual(el(ctx, 'v').props.cfg.hasWalls, true);
  const m = r.report.warnings.map(w => w.message).join('\n'); assert.match(m, /"vegetation" no existe/); assert.match(m, /style "inventado" no existe.*torre_vigia/);
  const t = api.patch({ updatePois: [{ id: 'b', radius: 26, species: 'cherry' }], foo: 1 }); assert.ok(t.ok);
  assert.deepStrictEqual([b.radio, b.especie, b.densidad], [26, 'cerezo', 8]); assert.match(t.report.warnings.map(w => w.message).join('\n'), /"foo" no existe/);
});

test('el ejemplo del esquema y los mundos guardados se cargan sin claves ni valores desconocidos', async () => {
  const fs = require('node:fs'), { api } = await nueva(), dir = path.join(__dirname, '..', 'mundos');
  const l = [api.getBlueprintSchema().exampleBlueprint, ...fs.readdirSync(dir).filter(f => f.endsWith('.blueprint.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))];
  for (const b of l) { const r = api.loadBlueprint(b); assert.ok(r.ok, r.error); assert.deepStrictEqual(r.report.warnings.map(w => w.message).filter(m => /no existe/.test(m)), [], b.name); }
});

test('toda opción documentada en la raíz del esquema es una clave conocida, y los mapas de las apps también', async () => {
  const fs = require('node:fs'), cp = require('node:child_process'), { api } = await nueva();
  const todo = Object.fromEntries(Object.keys(api.getBlueprintSchema().properties).map(k => [k, null]));
  const m = api.loadBlueprint({ ...todo, ...BASE }); assert.ok(m.ok, m.error); assert.deepStrictEqual(m.report.warnings.map(w => w.message).filter(q => /no existe en el Blueprint/.test(q)), []);
  for (const f of cp.execSync('git ls-files "apps/*.blueprint.json"', { cwd: path.join(__dirname, '..') }).toString().trim().split('\n')) {
    const q = api.loadBlueprint(JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'))); assert.ok(q.ok, f + q.error);
    assert.deepStrictEqual(q.report.warnings.map(w => w.message).filter(t => /no existe/.test(t)), [], f);
  }
});

test('outcrop: una forma sola toma su roca, el farallón se queda en el mar y se recarga igual', async () => {
  const { api, ctx } = await nueva(), agua = { water: { active: true, level: 30 } };
  const r = api.loadBlueprint({ ...BASE, ...agua, pois: [
    { id: 'f', type: 'outcrop', form: 'sea_stack', pos: [30, 30] }, { id: 'z', type: 'outcrop', form: 'sea_stack', zone: 'south' }, { id: 'c', type: 'outcrop', style: 'basalt', pos: [-40, 40] } ] });
  assert.ok(r.ok, r.error); const f = el(ctx, 'f');
  assert.deepStrictEqual([f.x, f.z, f.props.roca, f.props.forma, el(ctx, 'c').props.forma], [30, 30, 'basalto', 'farallon', 'columnas']);
  assert.ok(!r.report.warnings.some(w => w.code === 'UNDERWATER_POI' && w.poiId !== 'c'));
  assert.ok(api.patch({ updatePois: [{ id: 'c', form: 'tor' }] }).ok); assert.deepStrictEqual([el(ctx, 'c').props.roca, el(ctx, 'c').props.forma], ['granito', 'torre']);
  assert.ok(api.loadBlueprint(api.getCurrentBlueprint()).ok); assert.deepStrictEqual([el(ctx, 'f').props.roca, el(ctx, 'f').props.forma], ['basalto', 'farallon']);
});

test('faros y barcas: la IA los conoce, se entienden en inglés y la cala se monta entera', async () => {
  const { getBlueprintSchema } = await cargar('world-api.js'), m = await cargar('ia-modal.js'), q = getBlueprintSchema(E), f = q.properties.pois.itemShape, p = m.buildBridgePrompt(q, 'un puerto');
  for (const c of ['lighthouse', 'boat', 'fishing_cove']) { assert.ok(JSON.stringify(q).includes(c), c); assert.ok(p.includes(c), c); } assert.match(f.poiProps.lighthouse, /height 7..34.*stripes/); assert.match(f.poiProps.boat, /style .*vela/);
  const { api, ctx } = await nueva(), r = api.loadBlueprint({ ...BASE, water: { enabled: true, level: 2 }, terrain: { preset: 'plains', seed: 3, zones: [{ type: 'coast', points: [[-96, 20], [96, 20]], side: 'south', width: 40, height: -5 }] }, pois: [
    { id: 'f', type: 'lighthouse', pos: [-60, -30], height: 22, stripes: 'blue', lit: false }, { id: 'b', type: 'boat', pos: [20, 60], exact: true, style: 'sailboat', color: 'red' }, { id: 'c', type: 'set', kind: 'fishing_cove', pos: [40, 16] }] });
  assert.ok(r.ok, r.error); const a = el(ctx, 'f').props, b = el(ctx, 'b').props; assert.strictEqual(el(ctx, 'f').tipo, 'faro'); assert.deepStrictEqual([a.alto, a.franja, a.encendido], [22, 'azul', false]); assert.deepStrictEqual([b.estilo, b.color], ['vela', 'roja']);
  assert.strictEqual(ctx.esc.elementos.filter(e => e.tipo === 'barca').length, 5); assert.doesNotMatch(r.report.warnings.map(w => w.message).join('\n'), /no existe/);
});

test('vidrieras y color del mundo: la IA los conoce y se guardan con el mapa', async () => {
  const { getBlueprintSchema } = await cargar('world-api.js'), m = await cargar('ia-modal.js'), q = getBlueprintSchema(E), p = m.buildBridgePrompt(q, 'una abadía en ruinas');
  assert.ok(JSON.stringify(q).includes('stained_glass')); assert.ok(p.includes('stained_glass')); assert.ok(p.includes('atmosphere.color')); assert.match(q.properties.pois.itemShape.poiProps.stained_glass, /roseton/);
  const { api, ctx } = await nueva(), r = api.loadBlueprint({ ...BASE, atmosphere: { ...BASE.atmosphere, color: 0.4 }, pois: [{ id: 'v', type: 'stained_glass', pos: [0, 0], rotation: 30, exact: true, style: 'rose', height: 14, ruined: true, stone: 'granite' }] });
  assert.ok(r.ok, r.error); const v = el(ctx, 'v'); assert.strictEqual(v.tipo, 'vidriera'); assert.deepStrictEqual([v.props.estilo, v.props.alto, v.props.rota, v.props.piedra, v.rotY], ['roseton', 14, true, 'granito', 30]); assert.strictEqual(ctx.esc.ambiente.color, 0.4);
  const b = api.getCurrentBlueprint(); assert.strictEqual(b.atmosphere.color, 0.4); assert.ok(api.loadBlueprint(b).ok); assert.strictEqual(el(ctx, 'v').props.estilo, 'roseton'); assert.ok(api.patch({ atmosphere: { color: 1.2 } }).ok); assert.strictEqual(ctx.esc.ambiente.color, 1.2);
  assert.ok(E.medidasVidriera({ estilo: 'triple', alto: 8 }).ventanas.length === 3 && E.radioElemento(v) > 4);
});
