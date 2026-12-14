// Integración optimizada de SamG-Coder/ProcThreeTree (TreeGen Studio, licencia MIT)
// en el motor de vegetación instanciada con 3 niveles LOD (cerca, medio e impostor de 8 ángulos).
// - Carga perezosa bajo demanda (js/vendor/procthreetree.mjs): 0 ms de coste inicial si no se usa.
// - Caché compartida de mapas PBR (albedo, normal, ORM) por especie y calidad.
// - Reducción adaptativa mediante createMeshLOD para garantizar rendimiento óptimo (60 FPS) en bosques densos.
import * as THREE from 'three';

export const VARIANTES_PROC = 2;

// 18 especies icónicas seleccionadas de SamG-Coder/ProcThreeTree (complementan a GLB y EZ-Tree)
export const PRESETS_PROC_TREE = {
  ptt_jacaranda: {
    id: 'ptt_jacaranda',
    nombre: 'Jacaranda en flor',
    species: 'Jacaranda',
    categoria: 'flor',
    alto: 11.2,
    seed: 334,
    sencillo: 'cerezo_sencillo',
    tinteRango: ['#ece4ff', '#ffffff', '#dfd2ff']
  },
  ptt_baobab: {
    id: 'ptt_baobab',
    nombre: 'Baobab africano',
    species: 'African Baobab',
    categoria: 'exotico',
    alto: 13.5,
    seed: 412,
    sencillo: 'roble',
    tinteRango: ['#f2ead8', '#ffffff', '#e6ecd6']
  },
  ptt_secuoya: {
    id: 'ptt_secuoya',
    nombre: 'Secuoya gigante',
    species: 'Coast Redwood',
    categoria: 'conifera',
    alto: 28.0,
    seed: 518,
    sencillo: 'abeto',
    tinteRango: ['#dce8d8', '#ffffff', '#e5ecd8']
  },
  ptt_arce_japones: {
    id: 'ptt_arce_japones',
    nombre: 'Arce japonés escarlata',
    species: 'Japanese Maple',
    categoria: 'otono',
    alto: 6.4,
    seed: 229,
    sencillo: 'arce_sencillo',
    tinteRango: ['#ffd8cc', '#ffffff', '#ffe6d4']
  },
  ptt_acacia: {
    id: 'ptt_acacia',
    nombre: 'Acacia de sabana',
    species: 'Flat-top Acacia',
    categoria: 'sabana',
    alto: 9.8,
    seed: 641,
    sencillo: 'olivo_sencillo',
    tinteRango: ['#eaf0d2', '#ffffff', '#e0e8c6']
  },
  ptt_cocotero: {
    id: 'ptt_cocotero',
    nombre: 'Cocotero tropical',
    species: 'Coconut Palm',
    categoria: 'palmera',
    alto: 13.4,
    seed: 715,
    sencillo: 'palmera',
    tinteRango: ['#e8f4d4', '#ffffff', '#dcedc8']
  },
  ptt_cedro_atlas: {
    id: 'ptt_cedro_atlas',
    nombre: 'Cedro del Atlas',
    species: 'Atlas Cedar',
    categoria: 'conifera',
    alto: 16.8,
    seed: 804,
    sencillo: 'abeto',
    tinteRango: ['#d8ebe8', '#ffffff', '#e2efea']
  },
  ptt_ginkgo: {
    id: 'ptt_ginkgo',
    nombre: 'Ginkgo dorado',
    species: 'Ginkgo',
    categoria: 'otono',
    alto: 14.5,
    seed: 909,
    sencillo: 'abedul',
    tinteRango: ['#fff2be', '#ffffff', '#ffe8a8']
  },
  ptt_baniano: {
    id: 'ptt_baniano',
    nombre: 'Baniano tropical',
    species: 'Indian Banyan',
    categoria: 'tropical',
    alto: 12.2,
    seed: 1024,
    sencillo: 'roble',
    tinteRango: ['#dcecd4', '#ffffff', '#e6f0dc']
  },
  ptt_flamboyan: {
    id: 'ptt_flamboyan',
    nombre: 'Flamboyán en flor',
    species: 'Royal Poinciana',
    categoria: 'flor',
    alto: 10.2,
    seed: 1138,
    sencillo: 'arce_sencillo',
    tinteRango: ['#ffe0cc', '#ffffff', '#ffd4be']
  },
  ptt_picea_azul: {
    id: 'ptt_picea_azul',
    nombre: 'Pícea azul alpina',
    species: 'Blue Spruce',
    categoria: 'conifera',
    alto: 15.0,
    seed: 1247,
    sencillo: 'abeto',
    tinteRango: ['#d8e9f2', '#ffffff', '#e4eff5']
  },
  ptt_araucaria: {
    id: 'ptt_araucaria',
    nombre: 'Araucaria escultural',
    species: 'Monkey Puzzle',
    categoria: 'conifera',
    alto: 14.4,
    seed: 1351,
    sencillo: 'pino',
    tinteRango: ['#dcead6', '#ffffff', '#e4eedb']
  },
  ptt_josue: {
    id: 'ptt_josue',
    nombre: 'Árbol de Josué',
    species: 'Joshua Tree',
    categoria: 'desierto',
    alto: 7.4,
    seed: 1463,
    sencillo: 'cactus',
    tinteRango: ['#edf0d8', '#ffffff', '#e2e6cc']
  },
  ptt_manglar: {
    id: 'ptt_manglar',
    nombre: 'Manglar rojo',
    species: 'Red Mangrove',
    categoria: 'tropical',
    alto: 7.6,
    seed: 1579,
    sencillo: 'sauce_sencillo',
    tinteRango: ['#d8ebd0', '#ffffff', '#e4f0da']
  },
  ptt_helecho_arboreo: {
    id: 'ptt_helecho_arboreo',
    nombre: 'Helecho arbóreo gigante',
    species: 'Tasmanian Tree Fern',
    categoria: 'tropical',
    alto: 5.8,
    seed: 1682,
    sencillo: 'palmera',
    tinteRango: ['#daf0ca', '#ffffff', '#e6f5d6']
  },
  ptt_cipres_monterey: {
    id: 'ptt_cipres_monterey',
    nombre: 'Ciprés de Monterrey',
    species: 'Monterey Cypress',
    categoria: 'conifera',
    alto: 13.0,
    seed: 1793,
    sencillo: 'pino',
    tinteRango: ['#dde8d4', '#ffffff', '#e8efe0']
  },
  ptt_eucalipto_arcoiris: {
    id: 'ptt_eucalipto_arcoiris',
    nombre: 'Eucalipto arcoíris',
    species: 'Rainbow Eucalyptus',
    categoria: 'tropical',
    alto: 22.0,
    seed: 1844,
    sencillo: 'abedul',
    tinteRango: ['#dff0d6', '#ffffff', '#eaf4e0']
  },
  ptt_haya: {
    id: 'ptt_haya',
    nombre: 'Haya europea',
    species: 'European Beech',
    categoria: 'frondosa',
    alto: 18.2,
    seed: 1955,
    sencillo: 'roble',
    tinteRango: ['#e2efd0', '#ffffff', '#eef4dc']
  }
};

// Presupuestos adaptativos por nivel de calidad del motor (equilibrio calidad visual / 60 FPS)
// Nota: ProcThreeTree admite resolution en [128,256,512,1024...] y barkResolution en [0,256,512,1024...].
const PERFILES_CALIDAD = {
  baja:  { texRes: 256, barkRes: 256, trisCerca: 6800,  trisMedio: 1900 },
  media: { texRes: 256, barkRes: 256, trisCerca: 10800, trisMedio: 2900 },
  alta:  { texRes: 512, barkRes: 512, trisCerca: 15200, trisMedio: 4200 }
};

let _pttPromise = null;
const _mapsCache = new Map(); // `${species}|${texRes}|${barkRes}` -> { bark, leaf }
let _colaGen = Promise.resolve();

export function cargarProcThreeTree() {
  if (!_pttPromise) {
    _pttPromise = import('./vendor/procthreetree.mjs');
  }
  return _pttPromise;
}

export async function listarCatalogoProcThreeTree() {
  const PTT = await cargarProcThreeTree();
  return (PTT.speciesCatalog || []).map(item => ({
    name: item.name,
    botanical: item.botanical || '',
    category: item.category || item.kind || 'Tree',
    idDinamico: 'pt:' + item.name
  }));
}

export function resolverPresetProcTree(idOrName) {
  if (!idOrName) return null;
  const raw = String(idOrName).trim();
  if (PRESETS_PROC_TREE[raw]) return PRESETS_PROC_TREE[raw];
  if (raw.startsWith('pt:')) {
    const spName = raw.slice(3).trim();
    if (!spName) return null;
    return {
      id: raw,
      nombre: spName,
      species: spName,
      alto: 0,
      seed: 334,
      sencillo: 'roble',
      tinteRango: ['#e4f0d8', '#ffffff', '#edf4e4']
    };
  }
  // Búsqueda flexible por nombre exacto del preset en ProcThreeTree
  for (const preset of Object.values(PRESETS_PROC_TREE)) {
    if (preset.species.toLowerCase() === raw.toLowerCase()) return preset;
  }
  return null;
}

function limpiarAtributosExtra(geo) {
  if (!geo || !geo.attributes) return geo;
  for (const attr of ['joint', 'youngSkin', 'wind']) {
    if (geo.attributes[attr]) geo.deleteAttribute(attr);
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function obtenerMapasCacheados(PTT, recipe, species, texRes, barkRes) {
  const key = `${species}|${texRes}|${barkRes}`;
  if (_mapsCache.has(key)) return _mapsCache.get(key);
  const bark = PTT.generateMaps(recipe, 'bark');
  const leaf = PTT.generateMaps(recipe, 'leaf');
  for (const group of [bark, leaf]) {
    for (const tex of Object.values(group)) {
      if (!tex) continue;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
    }
  }
  const entry = { bark, leaf };
  _mapsCache.set(key, entry);
  return entry;
}

function crearMaterialesProc(maps, recipe) {
  const matTronco = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: maps.bark.albedo || null,
    normalMap: maps.bark.normal || null,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: maps.bark.orm || null,
    roughness: Math.max(0.84, Math.min(0.98, recipe.roughness || 0.88)),
    metalness: 0.02,
    vertexColors: true
  });

  const matCopa = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: maps.leaf.albedo || null,
    normalMap: maps.leaf.normal || null,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: maps.leaf.orm || null,
    roughness: 0.84,
    metalness: 0.0,
    vertexColors: true,
    alphaTest: 0.43,
    transparent: false,
    side: THREE.DoubleSide
  });

  return { matTronco, matCopa };
}

function generarSincronoConPtt(PTT, presetOrId, opts) {
  opts = opts || {};
  const base = (typeof presetOrId === 'object' && presetOrId.species)
    ? presetOrId
    : (resolverPresetProcTree(presetOrId) || PRESETS_PROC_TREE.ptt_jacaranda);

  const perfil = PERFILES_CALIDAD[opts.calidad] || PERFILES_CALIDAD.media;
  const variante = Math.max(0, Math.floor(opts.variante || 0));
  const seed = Number.isFinite(Number(opts.seed))
    ? Math.floor(Number(opts.seed))
    : ((base.seed || 334) + variante * 1733);

  const input = {
    species: base.species,
    seed,
    detail: 'balanced',
    resolution: perfil.texRes,
    barkResolution: perfil.barkRes
  };
  const recipe = PTT.rules(input);
  const maps = obtenerMapasCacheados(PTT, recipe, base.species, perfil.texRes, perfil.barkRes);

  // Construir árbol base usando mapas cacheados (evita regenerar texturas entre variantes)
  const tree = new PTT.ThreeJSTreeGen(input, { bark: maps.bark, leaf: maps.leaf });
  const barkFull = tree.children[0].geometry;
  const leafFull = tree.children[1].geometry;
  const fullTris = ((barkFull.index ? barkFull.index.count : barkFull.attributes.position.count) +
                    (leafFull.index ? leafFull.index.count : leafFull.attributes.position.count)) / 3;

  // Reducción adaptativa de polígonos con createMeshLOD para 60 FPS manteniendo silueta y densidad de copa
  let gTroncoCerca, gCopaCerca, gTroncoMedio, gCopaMedio;
  const factorCerca = Math.max(0.045, Math.min(0.55, perfil.trisCerca / Math.max(1, fullTris)));
  const factorMedio = Math.max(0.012, Math.min(0.18, perfil.trisMedio / Math.max(1, fullTris)));

  if (fullTris <= perfil.trisCerca * 1.15) {
    gTroncoCerca = barkFull.clone();
    gCopaCerca = leafFull.clone();
  } else {
    const lodCerca = PTT.createMeshLOD(tree, factorCerca);
    gTroncoCerca = lodCerca.children[0].geometry;
    gCopaCerca = lodCerca.children[1].geometry;
  }

  const lodMedio = PTT.createMeshLOD(tree, Math.min(factorMedio, factorCerca * 0.48));
  gTroncoMedio = lodMedio.children[0].geometry;
  gCopaMedio = lodMedio.children[1].geometry;

  const hRaw = tree.bounds ? Math.max(0.5, tree.bounds.max.y) : (base.alto || 12);

  // Liberar geometrías/materiales temporales del árbol full sin tocar los mapas compartidos en caché
  for (const child of tree.children) {
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
    if (child.customDepthMaterial) child.customDepthMaterial.dispose();
    if (child.customDistanceMaterial) child.customDistanceMaterial.dispose();
  }

  for (const g of [gTroncoCerca, gCopaCerca, gTroncoMedio, gCopaMedio]) {
    limpiarAtributosExtra(g);
  }

  const { matTronco, matCopa } = crearMaterialesProc(maps, recipe);
  const trisNear = Math.round(((gTroncoCerca.index?.count || 0) + (gCopaCerca.index?.count || 0)) / 3);
  const trisMid = Math.round(((gTroncoMedio.index?.count || 0) + (gCopaMedio.index?.count || 0)) / 3);

  return {
    tronco: gTroncoCerca,
    copa: gCopaCerca,
    tronco_medio: gTroncoMedio,
    copa_medio: gCopaMedio,
    matTronco,
    matCopa,
    altoDefecto: base.alto > 0 ? base.alto : Math.round(hRaw * 10) / 10,
    stats: { species: base.species, fullTris: Math.round(fullTris), trisNear, trisMid, texRes: perfil.texRes }
  };
}

/**
 * Genera de forma asíncrona y escalonada (sin congelar la UI) una especie ProcThreeTree
 * con doble LOD (cerca + medio) y texturas PBR cacheadas, lista para Vegetacion.
 */
export function generarEspecieProcTreeAsync(presetOrId, opts) {
  const tarea = _colaGen.then(async () => {
    const PTT = await cargarProcThreeTree();
    // Ceder el hilo principal un instante entre generaciones para mantener fluida la cámara/UI
    await new Promise(r => setTimeout(r, 0));
    return generarSincronoConPtt(PTT, presetOrId, opts);
  });
  _colaGen = tarea.catch(() => {});
  return tarea;
}

/**
 * Crea un THREE.Group individual de árbol ProcThreeTree escalado a `alto` metros (para API directa).
 */
export async function crearArbolProcGroup(presetOrId, opts) {
  opts = opts || {};
  const esp = await generarEspecieProcTreeAsync(presetOrId, opts);
  const caja = new THREE.Box3();
  caja.union(new THREE.Box3().setFromBufferAttribute(esp.tronco.attributes.position));
  caja.union(new THREE.Box3().setFromBufferAttribute(esp.copa.attributes.position));
  const hRaw = Math.max(0.01, caja.max.y);
  const alto = opts.alto > 0 ? opts.alto : esp.altoDefecto;
  const esc = alto / hRaw;
  for (const g of [esp.tronco, esp.copa]) {
    g.scale(esc, esc, esc);
    g.computeBoundingSphere();
  }
  const grupo = new THREE.Group();
  grupo.name = 'procthree_' + (typeof presetOrId === 'string' ? presetOrId : 'custom');
  const mTronco = new THREE.Mesh(esp.tronco, esp.matTronco);
  mTronco.name = 'tronco'; mTronco.castShadow = true; mTronco.receiveShadow = true;
  const mCopa = new THREE.Mesh(esp.copa, esp.matCopa);
  mCopa.name = 'copa'; mCopa.castShadow = true; mCopa.receiveShadow = false;
  grupo.add(mTronco, mCopa);
  return grupo;
}
