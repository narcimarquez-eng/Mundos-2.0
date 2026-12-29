// Pruebas de window.WorldAPI sin navegador: loadBlueprint, patch, caminos, lagos, cuevas/cascadas, bosques,
// cota de nieve y Blueprint recargable. `three` se sustituye por un stub mínimo (solo lo usa el registro de assets).
const test = require('node:test');
const assert = require('node:assert');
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

const E = require('../js/escenario-core.js');

async function nuevaAPI() {
  const { crearWorldAPI } = await import('../js/world-api.js');
  const ctx = { E, esc: null };
  ctx.abrir = esc => { ctx.esc = esc; };
  return { api: crearWorldAPI(ctx), ctx };
}

const BASE = {
  name: 'Prueba', size: 256, res: 129, biome: 'temperate',
  terrain: {
    preset: 'plains', seed: 5,
    zones: [
      { mode: 'plateau', pos: { x: 0, z: -80 }, radius: 50, height: 20, talud: 0.4 },
      { mode: 'cliff', pos: { x: 95, z: -60 }, radius: 40, height: 26, talud: 0.15 }
    ]
  },
  pois: [
    { id: 'inicio', type: 'spawn', pos: { x: 0, z: 100 } },
    { id: 'fuente', type: 'fountain', pos: { x: 0, z: 40 } },
    { id: 'hoguera', type: 'campfire', pos: { x: 20, z: 50 } },
    { id: 'lago', type: 'lake', pos: { x: -60, z: 30 }, radius: 16 },
    { id: 'bosque', type: 'forest', pos: { x: -70, z: -40 }, radius: 24, density: 0.5 },
    { id: 'cascada', type: 'waterfall', pos: { x: 75, z: -40 } }
  ],
  paths: [
    { from: 'inicio', to: 'fuente', style: 'cobble' },
    { from: 'fuente', to: 'hoguera', style: 'dirt' }
  ]
};

test('loadBlueprint genera el mundo y getCurrentBlueprint() es recargable sin perder caminos ni props', async () => {
  const { api, ctx } = await nuevaAPI();
  const r = api.loadBlueprint(BASE);
  assert.strictEqual(r.ok, true, JSON.stringify(r.error || ''));
  assert.strictEqual(ctx.esc.caminos.length, 2);
  const bp = api.getCurrentBlueprint();
  for (const p of bp.paths) assert.ok((p.from && p.to) || (p.points && p.points.length >= 2), 'cada camino conserva sus extremos');
  const bosque = bp.pois.find(p => p.id === 'bosque');
  assert.strictEqual(bosque.density, 0.5, 'las props semánticas viajan en el snapshot');
  const r2 = api.loadBlueprint(bp);
  assert.strictEqual(r2.ok, true);
  assert.strictEqual(ctx.esc.caminos.length, 2, 'al recargar el snapshot se rehacen los mismos caminos');
});

test('patch(): borrar un POI elimina sus caminos y addPaths no duplica el mismo tramo', async () => {
  const { api, ctx } = await nuevaAPI();
  api.loadBlueprint(BASE);
  api.patch({ addPaths: [{ from: 'fuente', to: 'hoguera', style: 'dirt' }] });
  assert.strictEqual(ctx.esc.caminos.length, 2, 'el tramo fuente-hoguera se sustituye, no se duplica');
  api.patch({ pois: [{ id: 'hoguera', remove: true }] });
  assert.ok(!ctx.esc.elementos.some(e => e.props && e.props._bpId === 'hoguera'));
  assert.strictEqual(ctx.esc.caminos.length, 1, 'el camino que llegaba a la hoguera borrada desaparece');
  api.patch({ paths: [{ from: 'inicio', to: 'fuente', style: 'stone' }] });
  assert.strictEqual(ctx.esc.caminos.length, 1, 'paths reemplaza');
});

test('bosques: density 0–1 se traduce a árboles/1000 m² del motor', async () => {
  const { api, ctx } = await nuevaAPI();
  api.loadBlueprint(BASE);
  const b = ctx.esc.elementos.find(e => e.tipo === 'bosque');
  assert.ok(b.props.densidad >= 6 && b.props.densidad <= 10, 'densidad ' + b.props.densidad);
});

test('templado sin nieve en las mesetas; snowLine explícito la fija', async () => {
  const { api, ctx } = await nuevaAPI();
  api.loadBlueprint(BASE);
  assert.strictEqual(ctx.esc.terreno.cotaNieve, 100000);
  api.loadBlueprint(Object.assign({}, BASE, { terrain: Object.assign({}, BASE.terrain, { snowLine: 30 }) }));
  assert.strictEqual(ctx.esc.terreno.cotaNieve, 30);
});

test('lago asentado: la orilla queda a nivel y el agua no la desborda', async () => {
  const { api, ctx } = await nuevaAPI();
  api.loadBlueprint(BASE);
  const lago = ctx.esc.elementos.find(e => e.tipo === 'lago');
  const nivel = E.alturaEn(ctx.esc, lago.x, lago.z) + lago.props.nivel;
  const R = lago.props.radio;
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2;
    const h = E.alturaEn(ctx.esc, lago.x + Math.cos(a) * R * 1.4, lago.z + Math.sin(a) * R * 1.4);
    assert.ok(h >= nivel - 0.05, 'orilla por encima del agua en el ángulo ' + k);
  }
});

test('la cascada se coloca al pie de la pared y mirando hacia fuera', async () => {
  const { api, ctx } = await nuevaAPI();
  api.loadBlueprint(BASE);
  const c = ctx.esc.elementos.find(e => e.tipo === 'cascada');
  const g = E.pendienteEn ? E.pendienteEn(ctx.esc, c.x, c.z) : 0;
  assert.ok(g < 0.6, 'el pie es casi llano (pendiente ' + g + ')');
  const rot = (c.rotY || 0) * Math.PI / 180;
  const detras = E.alturaEn(ctx.esc, c.x - Math.sin(rot) * 12, c.z - Math.cos(rot) * 12);
  assert.ok(detras - E.alturaEn(ctx.esc, c.x, c.z) > 6, 'hay pared de roca detrás (−Z local)');
});

test('meseta con talud: borde transitable comparado con la pared clásica', () => {
  const crearMeseta = talud => {
    const esc = E.crearVacio({ tam: 200, res: 101, semilla: 1, bioma: 'templado', plantilla: 'blueprint' });
    E.esculpir(esc, Object.assign({ modo: 'meseta', x: 0, z: 0, radio: 60, objetivo: 0, alto: 20, fuerza: 1 }, talud != null ? { talud } : {}));
    let maxP = 0;
    for (let x = 20; x < 62; x += 1) maxP = Math.max(maxP, Math.abs(E.alturaEn(esc, x + 0.5, 0) - E.alturaEn(esc, x - 0.5, 0)));
    return maxP;
  };
  const clasica = crearMeseta(null), suave = crearMeseta(0.45);
  assert.ok(suave < clasica * 0.5, `talud ${suave.toFixed(2)} vs pared ${clasica.toFixed(2)}`);
});

test('clima realista y cielo volumétrico (AllWeatherJS): esquema, carga y snapshot recargable', async () => {
  const { api, ctx } = await nuevaAPI();
  const esquema = api.getBlueprintSchema();
  assert.ok(JSON.stringify(esquema).includes('volumetric_clouds'), 'el esquema ofrece el cielo volumétrico');
  assert.ok(JSON.stringify(esquema).includes('realisticWeather'), 'el esquema ofrece el clima realista');
  const r = api.loadBlueprint(Object.assign({}, BASE, {
    skyboxPreset: 'volumetric', atmosphere: { weather: 'storm', weatherIntensity: 0.9, realisticWeather: true }
  }));
  assert.strictEqual(r.ok, true, JSON.stringify(r.error || ''));
  assert.strictEqual(ctx.esc.ambiente.cielo, 'volumetrico');
  assert.strictEqual(ctx.esc.ambiente.climaRealista, true);
  assert.strictEqual(ctx.esc.ambiente.clima, 'tormenta');
  const bp = api.getCurrentBlueprint();
  assert.strictEqual(bp.skyboxPreset, 'volumetric_clouds');
  assert.strictEqual(bp.atmosphere.realisticWeather, true);
  api.patch({ atmosphere: { realisticWeather: false } });
  assert.strictEqual(ctx.esc.ambiente.climaRealista, false);
  assert.strictEqual(api.getCurrentBlueprint().atmosphere.realisticWeather, undefined, 'sin clima realista no se escribe el campo');
  // Los escenarios de siempre no ganan campos nuevos
  api.loadBlueprint(BASE);
  assert.strictEqual(ctx.esc.ambiente.climaRealista, undefined);
});

test('outcrop (afloramiento GeoloJS): estilo y forma en inglés se traducen y viajan en el snapshot', async () => {
  const { api, ctx } = await nuevaAPI();
  const r = api.loadBlueprint(Object.assign({}, BASE, {
    pois: [{ id: 'risco', type: 'outcrop', style: 'gohrisch', form: 'alcove', pos: { x: 40, z: 40 }, props: { size: 1.5, rubble: 0.2, seed: 4 } }]
  }));
  assert.strictEqual(r.ok, true, JSON.stringify(r.error || ''));
  const el = ctx.esc.elementos.find(e => e.tipo === 'afloramiento');
  assert.ok(el, 'se crea el afloramiento');
  assert.strictEqual(el.props.roca, 'gohrisch');
  assert.strictEqual(el.props.forma, 'abrigo');
  assert.strictEqual(el.props.tam, 1.5);
  assert.strictEqual(el.props.derrubio, 0.2);
  const poi = api.getCurrentBlueprint().pois.find(p => p.id === 'risco');
  assert.strictEqual(poi.type, 'outcrop');
  assert.strictEqual(poi.props.forma, 'abrigo');
});

test('mar oceánico (Ultra Water): water.ocean se traduce, viaja en el snapshot y se quita con false', async () => {
  const { api, ctx } = await nuevaAPI();
  assert.ok(JSON.stringify(api.getBlueprintSchema()).includes('"ocean"'), 'el esquema ofrece water.ocean');
  const r = api.loadBlueprint(Object.assign({}, BASE, {
    terrain: { preset: 'island', seed: 3 },
    water: { ocean: { windSpeed: 14, windDirection: 400, choppiness: 3 } }
  }));
  assert.strictEqual(r.ok, true, JSON.stringify(r.error || ''));
  const a = ctx.esc.terreno.agua;
  assert.strictEqual(a.activa, true);
  assert.deepStrictEqual(a.oceano, { viento: 14, direccion: 40, picado: 1.5 });
  const bp = api.getCurrentBlueprint();
  assert.deepStrictEqual(bp.water.ocean, { windSpeed: 14, windDirection: 40, choppiness: 1.5 });
  // recargable
  api.loadBlueprint(bp);
  assert.deepStrictEqual(ctx.esc.terreno.agua.oceano, { viento: 14, direccion: 40, picado: 1.5 });
  api.patch({ water: { ocean: true } });
  assert.strictEqual(ctx.esc.terreno.agua.oceano, true);
  assert.strictEqual(api.getCurrentBlueprint().water.ocean, true);
  api.patch({ water: { ocean: false } });
  assert.strictEqual(ctx.esc.terreno.agua.oceano, undefined);
  assert.strictEqual(api.getCurrentBlueprint().water.ocean, undefined, 'sin oleaje queda solo el agua general');
  // .escenario.json: el campo viaja con el resto del agua
  api.patch({ water: { ocean: { windSpeed: 6 } } });
  const json = JSON.parse(JSON.stringify(ctx.esc));
  assert.deepStrictEqual(json.terreno.agua.oceano, { viento: 6 });
});

test('structure (construcción KonstruktJS): kind en inglés o del catálogo, medidas y snapshot recargable', async () => {
  const { api, ctx } = await nuevaAPI();
  assert.ok(JSON.stringify(api.getBlueprintSchema()).includes('structure'), 'el esquema ofrece structure');
  const r = api.loadBlueprint(Object.assign({}, BASE, {
    pois: [
      { id: 'puente', type: 'structure', kind: 'archBridge', pos: { x: 30, z: 30 }, rotation: 90, props: { length: 14, finish: 'procedural' } },
      { id: 'valla', type: 'structure', kind: 'valla_estacas', pos: { x: -30, z: 40 }, length: 20, curve: 3 }
    ]
  }));
  assert.strictEqual(r.ok, true, JSON.stringify(r.error || ''));
  const els = ctx.esc.elementos.filter(e => e.tipo === 'construccion');
  assert.strictEqual(els.length, 2);
  const puente = els.find(e => e.props._bpId === 'puente'), valla = els.find(e => e.props._bpId === 'valla');
  assert.strictEqual(puente.props.estructura, 'puente_piedra');
  assert.strictEqual(puente.props.largo, 14);
  assert.strictEqual(puente.props.acabado, 'procedural');
  assert.strictEqual(valla.props.estructura, 'valla_estacas');
  assert.strictEqual(valla.props.curva, 3);
  assert.strictEqual(E.CONSTRUCCIONES.resolver({ estructura: 'cenador', largo: 50 }).largo, 9, 'el largo se limita al rango de la estructura');
  assert.ok(E.radioElemento(puente) >= 7);
  const bp = api.getCurrentBlueprint();
  const poi = bp.pois.find(p => p.id === 'puente');
  assert.strictEqual(poi.type, 'structure');
  assert.strictEqual(poi.props.estructura, 'puente_piedra');
  api.loadBlueprint(bp);
  assert.strictEqual(ctx.esc.elementos.find(e => e.props._bpId === 'puente').props.estructura, 'puente_piedra');
  api.patch({ pois: [{ id: 'valla', kind: 'muro_piedra_seca' }] });
  assert.strictEqual(ctx.esc.elementos.find(e => e.props._bpId === 'valla').props.estructura, 'muro_piedra_seca');
});

test('lake realistic (agua realista WateryJS): se traduce a props.realista, sobrevive al snapshot y al patch', async () => {
  const { api, ctx } = await nuevaAPI();
  assert.ok(JSON.stringify(api.getBlueprintSchema()).includes('lakeRealistic'), 'el esquema documenta realistic');
  const r = api.loadBlueprint(Object.assign({}, BASE, {
    pois: [
      { id: 'lago', type: 'lake', pos: { x: 20, z: 20 }, radius: 18, realistic: true },
      { id: 'charca', type: 'lake', pos: { x: -40, z: -40 }, radius: 10 }
    ]
  }));
  assert.strictEqual(r.ok, true, JSON.stringify(r.error || ''));
  const lago = () => ctx.esc.elementos.find(e => e.props._bpId === 'lago');
  assert.strictEqual(lago().props.realista, true);
  assert.ok(!ctx.esc.elementos.find(e => e.props._bpId === 'charca').props.realista);
  const bp = api.getCurrentBlueprint();
  assert.strictEqual(bp.pois.find(p => p.id === 'lago').realistic, true);
  assert.strictEqual(bp.pois.find(p => p.id === 'charca').realistic, undefined);
  api.loadBlueprint(bp);
  assert.strictEqual(lago().props.realista, true);
  api.patch({ pois: [{ id: 'lago', realistic: false }] });
  assert.ok(!lago().props.realista);
});

test('waterfall realistic y river realistic (WateryJS): sobreviven al snapshot y al patch', async () => {
  const { api, ctx } = await nuevaAPI();
  const puntos = [{ x: -40, z: 0 }, { x: 0, z: 5 }, { x: 40, z: 0 }];
  const r = api.loadBlueprint(Object.assign({}, BASE, {
    pois: [{ id: 'salto', type: 'waterfall', pos: { x: 20, z: 20 }, realistic: true }],
    paths: [
      { style: 'river', width: 6, points: puntos, realistic: true },
      { style: 'dirt', width: 4, points: puntos.map(p => ({ x: p.x, z: p.z + 40 })), realistic: true }
    ]
  }));
  assert.strictEqual(r.ok, true, JSON.stringify(r.error || ''));
  const comprobar = () => {
    assert.strictEqual(ctx.esc.elementos.find(e => e.props._bpId === 'salto').props.realista, true);
    assert.strictEqual(ctx.esc.caminos.find(c => c.tipo === 'riachuelo').realista, true);
    assert.ok(!ctx.esc.caminos.find(c => c.tipo !== 'riachuelo').realista, 'solo los ríos');
  };
  comprobar();
  const bp = api.getCurrentBlueprint();
  assert.strictEqual(bp.pois.find(p => p.id === 'salto').realistic, true);
  assert.deepStrictEqual(bp.paths.map(p => p.realistic), [true, undefined]);
  api.loadBlueprint(bp);
  comprobar();
  api.patch({ pois: [{ id: 'salto', realistic: false }] });
  assert.ok(!ctx.esc.elementos.find(e => e.props._bpId === 'salto').props.realista);
});

test('el esquema y el prompt para IA documentan todas las opciones del motor', async () => {
  const { api } = await nuevaAPI();
  const { buildBridgePrompt } = await import('../js/ia-modal.js');
  const esquema = api.getBlueprintSchema();
  const f = esquema.properties;
  assert.ok(f.paths.itemShape.points && f.paths.itemShape.realistic && f.paths.itemShape.closed);
  assert.ok(f.atmosphere.fields.wind && f.atmosphere.fields.realisticWeather && f.atmosphere.fields.weatherIntensity);
  assert.ok(f.water.properties.ocean);
  assert.ok(f.terrain.fields.preset.nativeValues.includes('tepuis'));
  const prompt = buildBridgePrompt(esquema, 'Un valle con lago');
  assert.ok(prompt.trim().endsWith('Un valle con lago') && prompt.includes('village_cluster'));
  for (const k of ['waterfallRealistic', 'lakeRealistic', 'volumetric_clouds', 'outcrop', 'garden', 'flower_meadow', 'structureKind', 'water.ocean', 'realisticWeather']) {
    assert.ok(prompt.includes(k), k);
  }
});

test('medir: probe, surveyTerrain y findSites dan coordenadas que cumplen lo pedido', async () => {
  const { api, ctx } = await nuevaAPI();
  assert.throws(() => api.surveyTerrain(), /escenario activo/);
  const r = api.loadBlueprint({
    name: 'Medida', size: 256, res: 257, biome: 'temperate', water: { active: true, level: 0 },
    terrain: { preset: 'plains', seed: 5, zones: [
      { mode: 'flatten', pos: { x: 0, z: 0 }, radius: 120, targetHeight: 10 },
      { mode: 'cliff', pos: { x: 0, z: -90 }, radius: 34, height: 30, talud: 0.05, irregular: 0 },
      { mode: 'lower', pos: { x: 70, z: 70 }, radius: 30, height: 20 }
    ] }
  });
  assert.strictEqual(r.ok, true, r.error);
  const p = api.probe({ x: 0, z: 0 });
  assert.ok(Math.abs(p.height - 10) < 0.2 && p.slopeDeg < 1, JSON.stringify(p));
  assert.ok(api.probe([70, 70]).waterDepth > 5);
  assert.strictEqual(api.probe({ x: 999, z: 0 }).outOfBounds, true);
  const perfil = api.probe({ from: [0, 0], to: [0, -90], step: 3 });
  assert.ok(perfil.climb > 25 && perfil.maxSlopeDeg > 45 && !perfil.crossesWater);
  const mapa = api.surveyTerrain({ cells: 16 });
  assert.strictEqual(mapa.rows.length, 16);
  assert.ok(mapa.rows.every(f => f.cells.split(' ').length === 16));
  assert.ok(mapa.rows.some(f => f.cells.includes('~')));
  const muro = api.findSites({ kind: 'cliff', near: { x: 0, z: -90 }, within: 60, minHeight: 15 })[0];
  assert.ok(muro.wallHeight >= 15, JSON.stringify(muro));
  // la rotación mira hacia fuera de la pared: alejándose por ella el terreno no sube
  const a = muro.rotation * Math.PI / 180;
  assert.ok(ctx.E.alturaEn(ctx.esc, muro.x - Math.sin(a) * 14, muro.z - Math.cos(a) * 14) > ctx.E.alturaEn(ctx.esc, muro.x, muro.z) + 8);
  for (const s of api.findSites({ kind: 'flat', radius: 12 })) assert.ok(s.unevenness < 4 && api.probe(s).slopeDeg < 9);
  const orilla = api.findSites({ kind: 'shore' })[0];
  assert.ok(orilla && api.probe(orilla).waterDepth === undefined);
  assert.throws(() => api.findSites({ kind: 'otra' }), /kind debe ser/);
});

test('paint: círculo, franja y polígono exactos; se acumula en patch y se recarga igual', async () => {
  const { api, ctx } = await nuevaAPI();
  const r = api.loadBlueprint({
    name: 'Pintura', size: 256, res: 257, terrain: { preset: 'plains', seed: 5 },
    paint: [
      { material: 'sand', pos: { x: 40, z: 40 }, radius: 10, soft: 0 },
      { material: 'gravel', points: [[-60, 0], [-20, 0]], width: 6, soft: 0 },
      { vegetation: 'flowers', density: 0.9, area: [[0, -60], [30, -60], [30, -30], [0, -30]], soft: 0 },
      { material: 'chocolate', pos: { x: 0, z: 0 }, radius: 5 }
    ]
  });
  assert.strictEqual(r.ok, true, r.error);
  assert.ok(r.report.warnings.some(w => /chocolate/.test(w.message)));
  const mat = (x, z) => { const t = ctx.esc.terreno; return t.materiales[Math.round(z + 128) * t.res + Math.round(x + 128)]; };
  const veg = (x, z) => { const t = ctx.esc.terreno; return ctx.E.decodVegetacion(t.vegetacion[Math.round(z + 128) * t.res + Math.round(x + 128)]).tipo; };
  assert.deepStrictEqual([mat(40, 40), mat(49, 40), mat(52, 40)], [5, 5, 0]);
  assert.deepStrictEqual([mat(-40, 2), mat(-40, 5)], [9, 0]);
  assert.strictEqual(veg(15, -45), 'flores');
  assert.strictEqual(api.probe({ x: 40, z: 40 }).material, 'sand');
  assert.strictEqual(api.probe({ x: -40, z: 40 }).material, 'grass');
  assert.strictEqual(api.probe({ x: 15, z: -45 }).vegetation, 'flowers');
  const p2 = api.patch({ paint: [{ material: 'mud', vegetation: 'none', pos: { x: 0, z: 60 }, radius: 6, soft: 0 }] });
  assert.strictEqual(p2.ok, true, p2.error);
  const antes = Array.from(ctx.esc.terreno.materiales);
  const bp = api.getCurrentBlueprint();
  assert.strictEqual(bp.paint.length, 5);
  api.loadBlueprint(bp);
  assert.deepStrictEqual(Array.from(ctx.esc.terreno.materiales), antes);
});

test('patch de terrainZones: el Blueprint conserva las zonas anteriores y recoloca los objetos', async () => {
  const { api, ctx } = await nuevaAPI();
  const refrescados = [];
  api.loadBlueprint(Object.assign({}, BASE, { water: { active: true, level: -3 } }));
  ctx.escena = { actualizarElemento: el => refrescados.push(el.props._bpId), construirCaminos() {}, actualizarTerreno() {} };
  api.patch({ terrainZones: [{ mode: 'raise', pos: { x: 0, z: 40 }, radius: 20, height: 6 }] });
  const r = api.patch({ terrainZones: [{ mode: 'lower', pos: { x: -90, z: 90 }, radius: 12, height: 4 }] });
  assert.strictEqual(r.ok, true, r.error);
  assert.ok(refrescados.includes('fuente'));
  assert.ok(!refrescados.includes('inicio'));
  const bp = api.getCurrentBlueprint();
  assert.strictEqual(bp.terrainZones.length, 2);
  assert.strictEqual(bp.terrain.zones.length, 2);
  assert.strictEqual(bp.water.level, -3);
});

test('relieve por trazos: cresta, valle, costa y mapa de alturas pasan por las cotas pedidas', async () => {
  const { api, ctx } = await nuevaAPI();
  const res = api.loadBlueprint({ size: 256, res: 257, biome: 'temperate', water: { active: true, level: 4 }, terrain: { preset: 'plains', seed: 5, zones: [
    { mode: 'heightmap', heights: [[10, 10], [10, 10]] },
    { mode: 'ridge', points: [[-90, -80, 30], [-20, -90, 45], [60, -80, 35]], width: 50 },
    { mode: 'valley', points: [[0, -40, 9], [0, 40, 5]], width: 30, floor: 8 },
    { mode: 'coast', points: [[-100, 70], [0, 60], [100, 75]], sea: 'south', depth: 8, shelf: 20, beach: 12 },
    { mode: 'coast', points: [[0, 0], [1, 1]] }
  ] } });
  assert.ok(res.ok, res.error);
  const y = (x, z) => E.alturaEn(ctx.esc, x, z);
  assert.ok(Math.abs(y(-20, -90) - 45) < 1.5, `cresta ${y(-20, -90)}`);
  assert.ok(Math.abs(y(60, -80) - 35) < 1.5, `cresta ${y(60, -80)}`);
  assert.ok(Math.abs(y(0, -38) - 9) < 0.6, `valle ${y(0, -38)}`);
  assert.ok(Math.abs(y(-60, 0) - 10) < 0.2, `llano ${y(-60, 0)}`);
  assert.ok(y(0, 110) < -3.5, `mar ${y(0, 110)}`);
  assert.ok(y(-60, 30) > 6.5, `tierra ${y(-60, 30)}`);
  assert.ok(res.report.warnings.some(w => /falta sea/.test(w.message)));
  const suma = await nuevaAPI();
  assert.ok(suma.api.loadBlueprint({ size: 256, res: 129, water: { active: true, level: 4 }, terrain: { preset: 'plains', zones: [
    { mode: 'coast', points: [[-100, 0], [100, 0]], sea: 'south' }, { mode: 'island', points: [[-20, 70], [0, 50], [20, 70], [0, 90]], shelf: 15 }] } }).ok);
  const ys = (x, z) => E.alturaEn(suma.ctx.esc, x, z);
  assert.ok(ys(0, 70) > 6 && ys(0, -60) > 6 && ys(80, 70) < 0, `isla ${ys(0, 70)} ${ys(0, -60)} ${ys(80, 70)}`);
  const isla = await nuevaAPI();
  assert.ok(isla.api.loadBlueprint({ size: 256, res: 129, water: { active: true, level: 4 }, terrain: { preset: 'plains', zones: [{ mode: 'coast', closed: true, points: [[-50, 0], [0, -50], [50, 0], [0, 50]] }] } }).ok);
  assert.ok(E.alturaEn(isla.ctx.esc, 0, 0) > 6 && E.alturaEn(isla.ctx.esc, 100, 100) < 0);
});

const LLANO = { size: 256, res: 257, biome: 'temperate', terrain: { preset: 'plains', seed: 5, zones: [{ mode: 'heightmap', heights: [[10, 10], [10, 10]] }] } };
const porId = (esc, id) => esc.elementos.find(e => e.props._bpId === id);

test('relaciones: relativeTo, faceTo y place a lo largo de un camino, en corro y en cuadrícula', async () => {
  const { api, ctx } = await nuevaAPI();
  const res = api.loadBlueprint(Object.assign({}, LLANO, {
    terrain: { preset: 'highlands', seed: 5, height: 20 },
    pois: [
      { id: 'casa', type: 'house', pos: [0, -40], rotation: 90 },
      { id: 'cofre', type: 'chest', relativeTo: 'casa', front: 12, left: 5, faceTo: 'casa' }
    ],
    paths: [{ name: 'Paseo', style: 'dirt', width: 4, points: [[-80, 40], [80, 40]] }, { name: 'Cruce', style: 'dirt', width: 4, points: [[0, 20], [0, 80]] }],
    place: [
      { id: 'faroles', poi: { type: 'asset', assetId: 'street_lamp_01' }, along: 'Paseo', every: 16, side: 'both', offset: 1 },
      { id: 'casas', poi: { type: 'house' }, along: 'Paseo', every: 30, side: 'left', offset: 9, start: 5, end: 60, maxSlope: 60 },
      { id: 'corro', poi: { type: 'totem' }, around: [70, -60], count: 4, radius: 20, avoid: false },
      { id: 'huerta', poi: { type: 'tree' }, grid: { rows: 2, cols: 3, spacing: 9 }, center: [-80, -70], avoid: false }
    ]
  }));
  assert.ok(res.ok, res.error);
  // La casa mira al este: 12 m por delante = +x; su izquierda es el norte
  const cofre = porId(ctx.esc, 'cofre');
  assert.deepStrictEqual([cofre.x, cofre.z], [12, -45]);
  assert.ok(Math.abs(cofre.rotY - 292.62) < 0.1, `rot ${cofre.rotY}`);
  const f = ctx.esc.elementos.filter(e => e.props._bpCfg && e.props._bpCfg.group === 'faroles');
  assert.strictEqual(f.length, 20); // 11 por lado menos los 2 que caen en el cruce
  for (const e of f) { assert.ok(Math.abs(Math.abs(e.z - 40) - 3) < 0.05); assert.strictEqual(Math.round(e.rotY) % 360, e.z > 40 ? 180 : 0); }
  assert.ok(res.report.warnings.some(w => /faroles.*camino 2/.test(w.message)));
  const c1 = porId(ctx.esc, 'corro_1');
  assert.deepStrictEqual([c1.x, c1.z, c1.rotY], [70, -40, 180]);
  assert.strictEqual(ctx.esc.elementos.filter(e => /^huerta_/.test(e.props._bpId)).length, 6);
  // El Blueprint guardado repite exactamente el mundo
  const bp = api.getCurrentBlueprint(), foto = esc => esc.elementos.map(e => [e.props._bpId, e.x, e.z, e.rotY, E.alturaEn(esc, e.x, e.z).toFixed(1)].join()).sort();
  const antes = foto(ctx.esc);
  assert.ok(api.loadBlueprint(bp).ok);
  assert.deepStrictEqual(foto(ctx.esc), antes);
  assert.ok(api.patch({ removePois: ['faroles'] }).ok);
  assert.strictEqual(ctx.esc.elementos.filter(e => /^faroles/.test(e.props._bpId)).length, 0);
});

test('conjuntos: se colocan, se mueven, se giran y se quitan enteros', async () => {
  const { api, ctx } = await nuevaAPI();
  const { CONJUNTOS } = await import('../js/world-composicion.js');
  const kinds = Object.keys(CONJUNTOS);
  const res = api.loadBlueprint(Object.assign({}, LLANO, {
    size: 512, sets: { puesto: { radius: 8, members: [{ type: 'campfire' }, { type: 'chest', front: 4 }] } },
    pois: [...kinds.map((kind, i) => ({ id: kind, type: 'set', kind, pos: [-160 + (i % 3) * 120, -120 + Math.floor(i / 3) * 120] })), { id: 'mio', type: 'set', kind: 'puesto', pos: [150, 150] }]
  }));
  assert.ok(res.ok, res.error);
  const grupo = id => ctx.esc.elementos.filter(e => e.props._bpCfg && e.props._bpCfg.group === id);
  for (const k of kinds) assert.strictEqual(grupo(k).length, CONJUNTOS[k].members.length, k);
  assert.deepStrictEqual(res.report.warnings.filter(w => /POI_OVERLAP|BLUEPRINT_NOTE/.test(w.code)), []);
  assert.ok(api.patch({ pois: [{ id: 'mio', pos: [150, 100], rotation: 90 }] }).ok);
  const [fuego, cofre] = grupo('mio');
  assert.deepStrictEqual([fuego.x, fuego.z, cofre.x, cofre.z, cofre.rotY], [150, 100, 154, 100, 90]);
  assert.ok(api.patch({ pois: [{ id: 'nuevo', type: 'set', kind: 'puesto', relativeTo: 'mio', back: 30 }] }).ok);
  assert.strictEqual(grupo('nuevo').length, 2);
  const bp = api.getCurrentBlueprint(), n = ctx.esc.elementos.length;
  assert.ok(bp.terrainZones.length >= 3);
  assert.ok(api.loadBlueprint(bp).ok);
  assert.strictEqual(ctx.esc.elementos.length, n);
  assert.ok(api.patch({ removePois: ['farmstead'] }).ok);
  assert.strictEqual(grupo('farmstead').length, 0);
});

test('los modelos de Poly Haven del catálogo tienen copia local, así se ven sin conexión', async () => {
  const fs = require('node:fs'), path = require('node:path');
  const { CURATED_CC0_CATALOG, rutaModeloLocal } = await import('../js/asset-registry.js');
  const { CONJUNTOS } = await import('../js/world-composicion.js');
  const ids = [...CURATED_CC0_CATALOG.filter(a => a.type === 'model').map(a => a.id), ...Object.values(CONJUNTOS).flatMap(c => c.members).filter(m => m.type === 'asset').map(m => m.assetId)];
  for (const id of new Set(ids)) {
    const ruta = rutaModeloLocal(id);
    assert.ok(ruta, `${id} no está en MODELOS_LOCALES`);
    const b = fs.readFileSync(path.join(__dirname, '..', ruta));
    assert.strictEqual(b.toString('latin1', 0, 4), 'glTF', id);
    assert.strictEqual(b.readUInt32LE(8), b.length, id);
  }
  assert.strictEqual(rutaModeloLocal('boulder_01', '2k'), null);
});

test('la revisión señala cada problema en su sitio y su arreglo lo quita', async () => {
  const { api } = await nuevaAPI();
  const res = api.loadBlueprint(Object.assign({}, LLANO, {
    terrain: { preset: 'plains', seed: 5, zones: [LLANO.terrain.zones[0], { mode: 'heightmap', pos: [-80, -60], size: [50, 60], soft: 0, heights: [[24, 24], [24, 24]] }] },
    pois: [
      { id: 'salida', type: 'spawn', pos: [60, 60] }, { id: 'casa', type: 'house', pos: [60, 61], exact: true },
      { id: 'cofre', type: 'chest', pos: [40, 0], exact: true }, { id: 'salto', type: 'waterfall', pos: [90, -90], snapToCliff: false, height: 14 },
      { id: 'puente', type: 'structure', kind: 'puente_piedra', pos: [90, 20], length: 12 }
    ],
    paths: [
      { name: 'Río', style: 'river', width: 8, points: [[0, -100], [0, 100]] },
      { name: 'Vado', style: 'dirt', width: 3, points: [[-40, 0], [70, 0]] },
      { name: 'Subida', style: 'dirt', width: 3, adjustTerrain: false, points: [[-20, -60], [-52, -60], [-80, -60]] }
    ],
    cameras: { hero: { pos: [80, 2, 80], lookAt: [0, 10, 0] } }
  }));
  assert.ok(res.ok, res.error);
  const de = (code, r = api.getSceneReport()) => r.warnings.find(w => w.code === code);
  for (const code of ['PATH_IN_WATER', 'PATH_STEEP', 'POI_ON_PATH', 'SPAWN_BLOCKED', 'WATERFALL_NO_WALL', 'BRIDGE_OVER_NOTHING', 'CAMERA_BURIED']) {
    const w = de(code);
    assert.ok(w, `falta ${code}: ${api.getSceneReport().warnings.map(q => q.code)}`);
    assert.ok(w.at.every(Number.isFinite), code);
  }
  assert.ok(Math.abs(de('PATH_IN_WATER').at[0]) < 3);
  for (const code of ['PATH_IN_WATER', 'PATH_STEEP', 'POI_ON_PATH', 'SPAWN_BLOCKED', 'WATERFALL_NO_WALL', 'CAMERA_BURIED']) {
    const w = de(code);
    assert.ok(w.fix, `${code} sin arreglo: ${w.message}`);
    const p = api.patch(w.fix);
    assert.ok(p.ok, p.error);
    assert.ok(!de(code, p.report), `${code} sigue: ${(de(code, p.report) || {}).message}`);
  }
  // Guardado y recargado, los arreglos siguen ahí
  const otra = api.loadBlueprint(api.getCurrentBlueprint());
  assert.ok(otra.ok, otra.error);
  assert.deepStrictEqual(otra.report.warnings.filter(w => /PATH_IN_WATER|PATH_STEEP|SPAWN_BLOCKED|WATERFALL|CAMERA/.test(w.code)).map(w => w.message), []);
});

test('imagen de alturas: gris a metros, transparencia y detalle', async () => {
  const { zonaDeImagen } = await import('../js/world-imagen.js');
  const w = 64, h = 32, data = new Uint8ClampedArray(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; data[k] = data[k + 1] = data[k + 2] = Math.round(i / (w - 1) * 255); data[k + 3] = j < 8 && i > 56 ? 0 : 255; }
  const z = zonaDeImagen({ data, width: w, height: h }, { min: 5, max: 25, cells: 33 });
  assert.deepStrictEqual([z.heights.length, z.heights[0].length], [17, 33]);
  assert.ok(z.heights[8][0] < 5.6 && z.heights[8][32] > 24.4 && Math.abs(z.heights[8][16] - 15) < 0.6);
  assert.strictEqual(z.heights[0][32], null);
  const { api, ctx } = await nuevaAPI();
  assert.ok(api.loadBlueprint({ size: 256, res: 129, terrain: { preset: 'plains', zones: [z] } }).ok);
  assert.ok(Math.abs(E.alturaEn(ctx.esc, 0, 40) - 15) < 0.6);
  assert.ok(zonaDeImagen({ data, width: w, height: h }, { min: 5, max: 25, invert: true }).heights[16][0] > 24);
});

test('caminos: route gentle rodea la pared, updatePaths cambia uno solo y las bases siguen llanas', async () => {
  const { ctx, api } = await nuevaAPI();
  // Meseta de 20 m con una sola rampa por el sur: en línea recta hay que trepar la pared
  const bp = {
    size: 256, res: 129, terrain: { preset: 'plains', seed: 5, reliefScale: 0.2, zones: [{ mode: 'flatten', pos: { x: 0, z: 0 }, radius: 160, targetHeight: 20 },
      { mode: 'cliff', pos: { x: 60, z: 0 }, radius: 44, height: 24, talud: 0.15 }, { mode: 'ramp', pos: { x: 60, z: 122 }, to: { x: 60, z: 22 }, width: 24, fromHeight: 20, toHeight: 44 }] },
    pois: [{ id: 'casa', type: 'house', pos: [-60, 0] }, { id: 'torre', type: 'watchtower', pos: [60, 0] }],
    paths: [{ name: 'Recto', style: 'dirt', width: 3, points: [[-60, -60], [0, -70], [40, -90]] }, { name: 'Subida', style: 'dirt', width: 3.5, from: 'casa', to: 'torre', route: 'gentle' }]
  };
  const r = api.loadBlueprint(bp); assert.ok(r.ok, r.error);
  const camino = n => ctx.esc.caminos.find(c => c.nombre === n);
  const subida = E.muestrearCamino(camino('Subida'), 3), largo = subida[subida.length - 1].d;
  assert.ok(largo > 160, 'da un rodeo: ' + Math.round(largo) + ' m');
  assert.ok(!r.report.warnings.some(w => w.code === 'PATH_STEEP'), JSON.stringify(r.report.warnings));
  const desnivel = id => { const el = ctx.esc.elementos.find(q => q.props._bpId === id), h = [0, 1, 2, 3, 4, 5, 6, 7].map(k => E.alturaEn(ctx.esc, el.x + Math.cos(k * Math.PI / 4) * 4, el.z + Math.sin(k * Math.PI / 4) * 4)); return Math.max(...h) - Math.min(...h); };
  assert.ok(desnivel('torre') < 0.3 && desnivel('casa') < 0.3, 'el camino no tuerce las bases');
  // Guardado y recargado, la ruta es la misma y sigue unida a sus POIs
  const antes = JSON.stringify(camino('Subida').puntos), foto = api.getCurrentBlueprint();
  assert.strictEqual(foto.paths[1].from, 'casa');
  assert.ok(api.loadBlueprint(foto).ok);
  assert.strictEqual(JSON.stringify(camino('Subida').puntos), antes);
  // Trazado recto: el aviso trae un arreglo que se aplica solo a ese camino
  assert.ok(api.loadBlueprint(Object.assign({}, bp, { paths: [bp.paths[0], Object.assign({}, bp.paths[1], { route: undefined })] })).ok);
  const w = api.getSceneReport().warnings.find(q => q.code === 'PATH_STEEP'); assert.ok(w, 'falta PATH_STEEP');
  const recto = JSON.stringify(camino('Recto').puntos), id = camino('Subida').id;
  const pr = api.patch({ updatePaths: [{ id, route: 'gentle' }] }); assert.ok(pr.ok, pr.error);
  assert.strictEqual(ctx.esc.caminos.length, 2);
  assert.strictEqual(JSON.stringify(camino('Recto').puntos), recto);
  assert.strictEqual(camino('Subida').id, id);
  assert.ok(!api.getSceneReport().warnings.some(q => q.code === 'PATH_STEEP'));
  // Consulta sin tocar nada, usando un puente para pasar el agua
  assert.ok(api.findRoute({ from: 'casa', to: 'torre' }).ok);
  const isla = api.loadBlueprint({ size: 256, res: 129, water: { active: true, level: 6 }, terrain: { preset: 'plains', seed: 5, zones: [{ mode: 'flatten', pos: { x: 0, z: 0 }, radius: 160, targetHeight: 9 }, { mode: 'valley', points: [[0, -128], [0, 128]], width: 26, depth: 9 }] }, pois: [], paths: [] });
  assert.ok(isla.ok, isla.error);
  assert.strictEqual(api.findRoute({ from: [-60, 0], to: [60, 0] }), null);
  assert.ok(api.patch({ addPois: [{ id: 'puente', type: 'structure', kind: 'puente_piedra', pos: [0, 40], rotation: 0, length: 36, exact: true }] }).ok);
  const cruza = api.findRoute({ from: [-60, 0], to: [60, 0] });
  assert.ok(cruza && cruza.bridges === 1, JSON.stringify(cruza));
});

test('altura de la hierba: en todo el mapa, por zonas, guardada y remuestreada', async () => {
  const { api, ctx } = await nuevaAPI();
  const bp = { size: 128, res: 65, terrain: { preset: 'plains', seed: 2 }, grassHeight: 'tall', paint: [{ height: 'short', pos: [0, 0], radius: 12, soft: 0 }] };
  assert.ok(api.loadBlueprint(bp).ok);
  const alto = (x, z) => E.altoHierbaEn(ctx.esc, x, z);
  assert.strictEqual(alto(40, 40), 1.8);
  assert.ok(Math.abs(alto(0, 0) - 0.35) < 0.01);
  // Blueprint y .escenario.json de ida y vuelta
  const foto = api.getCurrentBlueprint(); assert.strictEqual(foto.grassHeight, 1.8);
  const vuelta = E.deserializar(JSON.parse(JSON.stringify(E.serializar(ctx.esc)))), esc2 = vuelta.escenario || vuelta;
  assert.deepStrictEqual([...esc2.terreno.alturaHierba], [...ctx.esc.terreno.alturaHierba]);
  E.remuestrear(esc2, 129); assert.ok(Math.abs(E.altoHierbaEn(esc2, 0, 0) - 0.35) < 0.01);
  assert.ok(api.loadBlueprint(foto).ok); assert.ok(Math.abs(alto(0, 0) - 0.35) < 0.01);
  // Volver a lo normal
  assert.ok(api.patch({ grassHeight: 1, paint: [{ height: 'default', pos: [0, 0], radius: 14, soft: 0 }] }).ok);
  assert.strictEqual(alto(0, 0), 1); assert.strictEqual(alto(40, 40), 1);
  // Cómo termina el mapa: montañas si no se dice nada; se cambia, se guarda y se recarga
  assert.strictEqual(ctx.esc.terreno.bordes, 'montanas');
  assert.ok(api.patch({ mapEdge: 'hills' }).ok); assert.strictEqual(ctx.esc.terreno.bordes, 'colinas');
  assert.strictEqual(api.getCurrentBlueprint().mapEdge, 'hills');
  assert.strictEqual(E.deserializar(E.serializar(ctx.esc)).escenario.terreno.bordes, 'colinas');
  assert.ok(api.patch({ edgeTrees: 0.3 }).ok); assert.strictEqual(ctx.esc.terreno.arbolesBorde, 0.3);
  assert.strictEqual(api.getCurrentBlueprint().edgeTrees, 0.3);
  // Plantas silvestres: se ajustan, se guardan y se quitan
  assert.ok(api.patch({ wildPlants: 0.3 }).ok); assert.strictEqual(ctx.esc.terreno.plantasSilvestres, 0.3);
  assert.strictEqual(api.getCurrentBlueprint().wildPlants, 0.3);
  assert.strictEqual(E.deserializar(E.serializar(ctx.esc)).escenario.terreno.plantasSilvestres, 0.3);
  assert.ok(api.patch({ wildPlants: false }).ok); assert.strictEqual(ctx.esc.terreno.plantasSilvestres, 0);
  assert.ok(api.patch({ shrubs: 0.8 }).ok); assert.strictEqual(E.deserializar(E.serializar(ctx.esc)).escenario.terreno.arbustos, 0.8);
  assert.strictEqual(api.getCurrentBlueprint().shrubs, 0.8);
  assert.ok(api.patch({ shrubs: false }).ok); assert.strictEqual(ctx.esc.terreno.arbustos, 0);
  // Un mapa que no la usa no guarda nada nuevo
  assert.ok(api.loadBlueprint({ size: 128, res: 65, terrain: { preset: 'plains' } }).ok);
  assert.ok(!('plantasSilvestres' in ctx.esc.terreno) && !('hierbaAlto' in ctx.esc.terreno) && E.serializar(ctx.esc).terreno.alturaHierba === undefined);
});

test('lago: keepCliffs conserva la pared, waterDepth fija el fondo y el Blueprint guardado vuelve a excavarlo', async () => {
  const mundo = extra => Object.assign({}, BASE, { pois: [{ id: 'inicio', type: 'spawn', pos: { x: 0, z: 100 } }, Object.assign({ id: 'lago', type: 'lake', pos: { x: 45, z: -30 }, radius: 20 }, extra)], paths: [] });
  const pared = { x: 72, z: -45 };
  const sin = await nuevaAPI(); sin.api.loadBlueprint(mundo({ carveBasin: false }));
  const h0 = E.alturaEn(sin.ctx.esc, pared.x, pared.z);
  const { api, ctx } = await nuevaAPI();
  api.loadBlueprint(mundo({ keepCliffs: true, waterDepth: 1.1 }));
  const medir = () => {
    const l = ctx.esc.elementos.find(e => e.tipo === 'lago'), W = E.alturaEn(ctx.esc, l.x, l.z) + l.props.nivel;
    let n = 0, m = 0;
    for (let x = -14; x <= 14; x += 2) for (let z = -14; z <= 14; z += 2) if (Math.hypot(x, z) < 14) { n++; if (E.alturaEn(ctx.esc, l.x + x, l.z + z) < W) m++; }
    return { hondo: l.props.nivel, mojado: m / n };
  };
  assert.ok(Math.abs(medir().hondo - 1.1) < 0.1, 'fondo ' + medir().hondo);
  assert.ok(medir().mojado > 0.95, 'el vaso está lleno');
  assert.ok(Math.abs(E.alturaEn(ctx.esc, pared.x, pared.z) - h0) < 0.6, 'la pared sigue en pie');
  const guardado = JSON.parse(JSON.stringify(api.getCurrentBlueprint()));
  assert.notStrictEqual(guardado.pois.find(p => p.id === 'lago').carveBasin, false);
  api.loadBlueprint(guardado);
  assert.ok(medir().mojado > 0.95 && Math.abs(medir().hondo - 1.1) < 0.1, 'igual al recargar');
});

test('village_cluster: estilo, tamaño y forma desde el Blueprint; los caminos se enganchan a sus calles y se guarda igual', async () => {
  const { api, ctx } = await nuevaAPI();
  assert.ok(api.loadBlueprint(Object.assign({}, BASE, {
    size: 640, pois: [{ id: 'inicio', type: 'spawn', pos: { x: 260, z: 0 } }, { id: 'villa', type: 'village_cluster', pos: { x: 0, z: 0 }, props: { style: 'andalusian', size: 2, form: 'main_street', seed: 77, walls: false, people: false } }],
    paths: [{ from: 'inicio', to: 'villa', style: 'tierra' }]
  })).ok);
  const pu = () => ctx.esc.elementos.find(e => e.tipo === 'pueblo'), c = pu().props.cfg;
  assert.deepStrictEqual([c.style, c.size, c.trazado, c.forma, c.seed, c.hasWalls, c.vida, c.casas], ['andaluz', 2, 'villa', 'calle_mayor', 77, false, false, 'andaluza']);
  assert.strictEqual(c.exits.length, 1); assert.strictEqual(c.exits[0].roadId, ctx.esc.caminos[0].id);
  // otro camino en un patch: la primera salida sigue ahí
  assert.ok(api.patch({ addPaths: [{ points: [{ x: 0, z: 0 }, { x: 0, z: 280 }], style: 'tierra' }] }).ok);
  assert.strictEqual(pu().props.cfg.exits.length, 2);
  const g = JSON.parse(JSON.stringify(api.getCurrentBlueprint()));
  assert.ok(api.loadBlueprint(g).ok);
  const d = pu().props.cfg; assert.deepStrictEqual([d.style, d.size, d.forma, d.seed, d.vida], ['andaluz', 2, 'calle_mayor', 77, false]);
  // los caminos siguen enganchados a sus calles, por los mismos sitios, aunque se guarde y se abra varias veces
  const angulos = () => pu().props.cfg.exits.map(e => Math.round(e.angle)).sort((x, y) => x - y), antes = angulos(), n = ctx.esc.caminos[1].puntos.length; assert.strictEqual(antes.length, 2);
  for (let k = 0; k < 2; k++) assert.ok(api.loadBlueprint(JSON.parse(JSON.stringify(api.getCurrentBlueprint()))).ok);
  assert.deepStrictEqual(angulos(), antes); assert.strictEqual(ctx.esc.caminos[1].puntos.length, n, 'y sin puntos de más');
});

test('village_cluster: form fortress levanta una fortaleza sola, se guarda igual y vuelve a pueblo con un patch', async () => {
  const { api, ctx } = await nuevaAPI();
  assert.ok(api.loadBlueprint(Object.assign({}, BASE, { size: 512, pois: [{ id: 'f', type: 'village_cluster', pos: { x: 0, z: 0 }, props: { style: 'fortified', size: 3, form: 'fortress', wallStyle: 'rubble', castle: 'castle' } }], paths: [{ style: 'dirt', points: [{ x: 0, z: 0 }, { x: 0, z: 200 }] }] })).ok);
  const E = ctx.E || require('../js/escenario-core.js'), pu = () => ctx.esc.elementos.find(e => e.tipo === 'pueblo'), c = () => pu().props.cfg;
  assert.deepStrictEqual([c().trazado, c().forma, c().muralla, c().exits.length], ['villa', 'fortaleza', 'mamposteria', 1]); assert.strictEqual(pu().props.radio, E.radioPueblo(3, c()));
  assert.ok(api.loadBlueprint(JSON.parse(JSON.stringify(api.getCurrentBlueprint()))).ok); assert.strictEqual(c().forma, 'fortaleza'); assert.strictEqual(pu().props.radio, E.radioPueblo(3, c()));
  assert.ok(api.patch({ updatePois: [{ id: 'f', props: { form: 'hamlet' } }] }).ok); assert.strictEqual(c().forma, 'aldea'); assert.strictEqual(pu().props.radio, E.radioPueblo(3, c()));
});

test('una fortaleza no aparta lo que el mapa ponga en su patio, vaya antes o después', async () => {
  const { api, ctx } = await nuevaAPI();
  const f = { id: 'f', type: 'village_cluster', pos: { x: 0, z: 0 }, props: { style: 'dwarven', size: 3, form: 'fortress' } }, d = { id: 'd', type: 'dungeon', pos: { x: 4, z: -24 } }, h = { id: 'h', type: 'campfire', pos: { x: 14, z: 10 } };
  for (const pois of [[f, d, h], [d, h, f]]) {
    assert.ok(api.loadBlueprint(Object.assign({}, BASE, { size: 512, terrain: { preset: 'hills', amplitude: 14 }, water: { active: false }, pois, paths: [] })).ok);
    const de = id => ctx.esc.elementos.find(e => e.props._bpId === id); assert.deepStrictEqual([de('f'), de('d'), de('h')].map(e => [e.x, e.z]), [[0, 0], [4, -24], [14, 10]]);
    assert.ok(!api.getSceneReport().warnings.some(w => /OVERLAP|SLOPE/.test(w.code)), JSON.stringify(api.getSceneReport().warnings.map(w => w.message)));
  }
});

test('village_cluster: la IA dispone de todas las opciones del creador y un patch solo cambia lo que nombra', async () => {
  const { api, ctx } = await nuevaAPI();
  const props = { style: 'european', size: 3, seed: 5, layout: 'organic', form: 'rings', houses: 'varied', walls: true, gardens: false, lamps: false, people: false, festive: true, houseDensity: 300, treeDensity: 20, maxFloors: 9, roadWidth: 6,
    fences: false, furniture: false, stalls: false, magic: false, buildings: 3, curve: 2, paving: 'flagstone', houseVariety: 'aligned', turn: 30 };
  const ayuda = JSON.stringify(api.getBlueprintSchema());
  for (const k of Object.keys(props)) assert.ok(ayuda.includes(k), 'falta en el esquema: ' + k);
  assert.ok(api.loadBlueprint(Object.assign({}, BASE, { size: 640, pois: [{ id: 'villa', type: 'village_cluster', pos: { x: 0, z: 0 }, props }], paths: [] })).ok);
  const pu = () => ctx.esc.elementos.find(e => e.tipo === 'pueblo'), c = () => pu().props.cfg;
  const quiero = { style: 'european', size: 3, seed: 5, trazado: 'villa', forma: 'anillos', casas: 'variada', hasWalls: true, hasGardens: false, hasLamps: false, vida: false, fiesta: true, houseDensity: 100, treeDensity: 20, maxFloors: 3,
    roadWidth: 6, hasFences: false, hasProps: false, puestos: false, hasMagic: false, specialCount: 3, curve: 2, streetTexture: 't09', casaVar: 'alineada', rotation: 30 };
  for (const [k, v] of Object.entries(quiero)) assert.strictEqual(c()[k], v, k);
  const antes = JSON.parse(JSON.stringify(c()));
  assert.ok(api.patch({ updatePois: [{ id: 'villa', props: { walls: false, paving: 'inventado', size: 4 } }] }).ok);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c())), Object.assign(antes, { hasWalls: false, size: 4 }));
  const g = JSON.parse(JSON.stringify(api.getCurrentBlueprint())), tras = JSON.parse(JSON.stringify(c()));
  assert.ok(api.loadBlueprint(g).ok);
  for (const k of Object.keys(quiero)) assert.strictEqual(c()[k], tras[k], 'al recargar: ' + k);
});

test('MundoAPI conoce las mismas opciones de pueblo que WorldAPI y actualizar un pueblo conserva las demás', async () => {
  const { PUEBLO_CLAVES, PUEBLO_VALE, PUEBLO_RANGO } = await import('../js/world-api.js'), { obtenerCapacidades, crearMundoAPI } = await import('../js/api.js');
  const O = obtenerCapacidades(E).opcionesPueblo;
  assert.deepStrictEqual(Object.keys(O).sort(), Object.values(PUEBLO_CLAVES).sort());
  const guia = require('node:fs').readFileSync(require('node:path').join(__dirname, '../AGENTS.md'), 'utf8');
  for (const k of Object.keys(PUEBLO_CLAVES)) assert.ok(guia.includes('`' + k + '`'), 'falta en AGENTS.md: ' + k);
  for (const [k, v] of Object.entries(PUEBLO_VALE)) assert.deepStrictEqual([...O[PUEBLO_CLAVES[k]].valores].sort(), [...v].sort(), k);
  for (const [k, v] of Object.entries(PUEBLO_RANGO)) assert.deepStrictEqual([O[PUEBLO_CLAVES[k]].min, O[PUEBLO_CLAVES[k]].max], v, k);
  const { api, ctx } = await nuevaAPI(); api.loadBlueprint(Object.assign({}, BASE, { pois: [], paths: [] }));
  const m = crearMundoAPI(ctx), el = m.elementos.crear('pueblo', 0, 0, { cfg: { style: 'andaluz', size: 2, forma: 'anillos', seed: 9 } });
  m.elementos.actualizar(el.id, { props: { cfg: { hasWalls: true, size: 4 } } });
  const c = el.props.cfg; assert.deepStrictEqual([c.style, c.forma, c.seed, c.hasWalls, c.size, el.props.radio], ['andaluz', 'anillos', 9, true, 4, E.radioPueblo(4)]);
});

test('paths: junto al camino se pinta tierra pisada, salvo en el desierto, donde sigue siendo arena', async () => {
  const tierra = async biome => { const { api, ctx } = await nuevaAPI(); assert.ok(api.loadBlueprint(Object.assign({}, BASE, { biome, pois: [], paths: [{ style: 'stone', width: 4, points: [{ x: -40, z: 0 }, { x: 40, z: 0 }] }] })).ok); return ctx.esc.terreno.materiales.filter(m => m === 3).length; };
  assert.ok(await tierra('templado') > 0); assert.strictEqual(await tierra('desierto'), 0);
});

test('village_cluster: arroyo, iglesia, paseo y costados llegan al pueblo, se guardan y se quitan con un patch', async () => {
  const { api, ctx } = await nuevaAPI(), pu = () => ctx.esc.elementos.find(e => e.tipo === 'pueblo');
  const props = { style: 'european', size: 2, seed: 5, layout: 'organic', stream: 'brook', church: 'auto', avenue: 'hedges', richSides: true };
  assert.ok(api.loadBlueprint(Object.assign({}, BASE, { size: 420, terrain: { preset: 'plains', seed: 5 }, pois: [{ id: 'villa', type: 'village_cluster', pos: { x: 0, z: 0 }, props }], paths: [] })).ok);
  const mira = () => { const c = pu().props.cfg; return [c.arroyo, c.iglesia, c.paseo, c.costados]; };
  assert.deepStrictEqual(mira(), ['arroyo', 'auto', 'setos', true]); assert.ok(pu().props.defensas.arroyo.pts.length > 20);
  assert.ok(api.loadBlueprint(JSON.parse(JSON.stringify(api.getCurrentBlueprint()))).ok); assert.deepStrictEqual(mira(), ['arroyo', 'auto', 'setos', true]); assert.ok(pu().props.defensas.arroyo);
  assert.ok(api.patch({ updatePois: [{ id: 'villa', props: { stream: 'none', church: 'gothic', avenue: 'flowers' } }] }).ok);
  assert.deepStrictEqual(mira(), ['ninguno', 'gotica', 'flores', true]); assert.ok(!(pu().props.defensas || {}).arroyo);
});

test('village_cluster: plaza, muralla ceñida, foso y castillo llegan al pueblo, se guardan y se cambian con un patch', async () => {
  const { api, ctx } = await nuevaAPI(), pu = () => ctx.esc.elementos.find(e => e.tipo === 'pueblo');
  const props = { style: 'european', size: 2, seed: 5, layout: 'organic', walls: true, plaza: 'arcaded', wallStyle: 'auto', moat: true, castle: 'tower' };
  assert.ok(api.loadBlueprint(Object.assign({}, BASE, { size: 420, terrain: { preset: 'plains', seed: 5 }, pois: [{ id: 'villa', type: 'village_cluster', pos: { x: 0, z: 0 }, props }], paths: [] })).ok);
  const mira = () => { const c = pu().props.cfg; return [c.plaza, c.muralla, c.foso, c.castillo]; };
  assert.deepStrictEqual(mira(), ['soportales', 'auto', true, 'torre']); assert.ok(pu().props.defensas.agua && pu().props.defensas.solar);
  assert.ok(api.loadBlueprint(JSON.parse(JSON.stringify(api.getCurrentBlueprint()))).ok); assert.deepStrictEqual(mira(), ['soportales', 'auto', true, 'torre']);
  assert.ok(api.patch({ updatePois: [{ id: 'villa', props: { moat: false, plaza: 'triangular' } }] }).ok);
  assert.deepStrictEqual(mira(), ['triangular', 'auto', false, 'torre']); assert.ok(!pu().props.defensas.agua);
});
