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

test('el esquema y los prompts para IA documentan todas las opciones del motor', async () => {
  const { api } = await nuevaAPI();
  const { buildGeminiBridgePrompt } = await import('../js/ia-modal.js');
  const esquema = api.getBlueprintSchema();
  const f = esquema.properties;
  assert.ok(f.paths.itemShape.points && f.paths.itemShape.realistic && f.paths.itemShape.closed);
  assert.ok(f.atmosphere.fields.wind && f.atmosphere.fields.realisticWeather && f.atmosphere.fields.weatherIntensity);
  assert.ok(f.water.properties.ocean);
  assert.ok(f.terrain.fields.preset.nativeValues.includes('tepuis'));
  const prompt = buildGeminiBridgePrompt(esquema);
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
