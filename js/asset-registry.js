// Gestor unificado de assets 3D y materiales PBR CC0 (Poly Haven API en directo + modelos .glb/.gltf locales).
// - Poly Haven CC0 sin API key: listado/búsqueda, resolución 1K por defecto, miniaturas 256px y soporte real de includes glTF.
// - Modelos locales (.glb/.gltf): GLTFLoader + DRACOLoader (decoder oficial Google/Three.js) + MeshoptDecoder, rutas assets/models/ y archivos del usuario vía URL.createObjectURL.
// - Caché en memoria (sin descargas duplicadas), normalización geométrica/PBR (normalizeAsset) y extracción para InstancedMesh.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { prepararFarol, focoDeFarol, crearHalos } from './farolas.js';
import { ASSETS_COLECCION, modeloDeColeccion } from './colecciones.js';
import { anexarSencilla, sombraSencilla } from './pieza-sencilla.js';

export const POLYHAVEN_API_BASE = 'https://api.polyhaven.com';
export const POLYHAVEN_THUMB_BASE = 'https://cdn.polyhaven.com/asset_img/thumbs';
export const DRACO_DECODER_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';
export const LOCAL_MODELS_BASE = 'assets/models/';

// Modelos de Poly Haven con copia en assets/models/cc0/<id>.glb (1K): se ven sin conexión. La crea
// tools/preparar-modelos-cc0.mjs, que lee esta lista.
export const MODELOS_LOCALES = new Set([
  'rock_moss_set_01', 'rock_moss_set_02', 'boulder_01', 'namaqualand_boulder_02', 'wine_barrel_01', 'wooden_crate_01',
  'street_lamp_01', 'wooden_lantern_01', 'painted_wooden_bench', 'wooden_picnic_table'
]);
export function rutaModeloLocal(id, resolucion = '1k') {
  return resolucion === '1k' && MODELOS_LOCALES.has(id) ? `${globalThis.MUNDOS_BASE || ''}${LOCAL_MODELS_BASE}cc0/${id}.glb` : null;
}

// Habilitar caché nativa de Three.js para evitar lecturas repetidas de recursos
if (THREE.Cache) THREE.Cache.enabled = true;

export function getPolyHavenThumbnail(id, width = 256) {
  const safeId = encodeURIComponent(String(id || '').trim());
  const w = Math.max(64, Math.min(1024, Math.round(Number(width) || 256)));
  return `${POLYHAVEN_THUMB_BASE}/${safeId}.png?width=${w}`;
}

// Catálogo curado inicial con 14 IDs reales y verificados de Poly Haven (CC0)
export const CURATED_CC0_CATALOG = [
  // --- Modelos 3D CC0 (1K glTF) ---
  {
    id: 'rock_moss_set_01',
    name: 'Roca con musgo (Set 01)',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'rock_moss_set_01',
    category: 'nature',
    resolution: '1k',
    targetHeight: 1.6,
    tags: ['rock', 'moss', 'nature', 'stone', 'boulder'],
    license: 'CC0'
  },
  {
    id: 'rock_moss_set_02',
    name: 'Rocas con musgo (Set 02)',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'rock_moss_set_02',
    category: 'nature',
    resolution: '1k',
    targetHeight: 1.4,
    tags: ['rock', 'moss', 'nature', 'stone'],
    license: 'CC0'
  },
  {
    id: 'boulder_01',
    name: 'Roca de granito (Boulder 01)',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'boulder_01',
    category: 'nature',
    resolution: '1k',
    targetHeight: 2.2,
    tags: ['rock', 'granite', 'boulder', 'cliff'],
    license: 'CC0'
  },
  {
    id: 'namaqualand_boulder_02',
    name: 'Peñasco de granito',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'namaqualand_boulder_02',
    category: 'nature',
    resolution: '1k',
    targetHeight: 2.6,
    tags: ['rock', 'granite', 'boulder', 'desert', 'mountain'],
    license: 'CC0'
  },
  {
    id: 'wine_barrel_01',
    name: 'Barril de madera',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'wine_barrel_01',
    category: 'props',
    resolution: '1k',
    targetHeight: 1.05,
    tags: ['barrel', 'wood', 'medieval', 'village', 'tavern'],
    license: 'CC0'
  },
  {
    id: 'wooden_crate_01',
    name: 'Caja de madera',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'wooden_crate_01',
    category: 'props',
    resolution: '1k',
    targetHeight: 0.9,
    tags: ['crate', 'box', 'wood', 'cargo', 'village'],
    license: 'CC0'
  },
  {
    id: 'street_lamp_01',
    name: 'Farola clásica',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'street_lamp_01',
    category: 'lighting',
    resolution: '1k',
    targetHeight: 3.6,
    tags: ['lamp', 'lantern', 'street', 'light', 'village'],
    license: 'CC0'
  },
  {
    id: 'wooden_lantern_01',
    name: 'Farol de madera',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'wooden_lantern_01',
    category: 'lighting',
    resolution: '1k',
    targetHeight: 0.58,
    tags: ['lantern', 'lamp', 'wood', 'camp', 'medieval'],
    license: 'CC0'
  },
  {
    id: 'painted_wooden_bench',
    name: 'Banco de madera',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'painted_wooden_bench',
    category: 'furniture',
    resolution: '1k',
    targetHeight: 0.92,
    tags: ['bench', 'seat', 'wood', 'park', 'village'],
    license: 'CC0'
  },
  {
    id: 'wooden_picnic_table',
    name: 'Mesa de campamento',
    source: 'polyhaven',
    type: 'model',
    polyHavenId: 'wooden_picnic_table',
    category: 'furniture',
    resolution: '1k',
    targetHeight: 0.84,
    tags: ['table', 'picnic', 'camp', 'wood', 'outdoor'],
    license: 'CC0'
  },

  // --- Texturas PBR CC0 (1K/2K Diffuse + nor_gl + Rough) ---
  {
    id: 'stone_wall',
    name: 'Textura muro de piedra',
    source: 'polyhaven',
    type: 'texture',
    polyHavenId: 'stone_wall',
    category: 'material',
    resolution: '1k',
    tags: ['stone', 'wall', 'masonry', 'pbr'],
    license: 'CC0'
  },
  {
    id: 'cobblestone_05',
    name: 'Textura adoquín medieval',
    source: 'polyhaven',
    type: 'texture',
    polyHavenId: 'cobblestone_05',
    category: 'material',
    resolution: '1k',
    tags: ['cobblestone', 'stone', 'road', 'paving', 'pbr'],
    license: 'CC0'
  },
  {
    id: 'wood_planks',
    name: 'Textura tablones de madera',
    source: 'polyhaven',
    type: 'texture',
    polyHavenId: 'wood_planks',
    category: 'material',
    resolution: '1k',
    tags: ['wood', 'planks', 'timber', 'pbr'],
    license: 'CC0'
  },
  {
    id: 'mossy_rock',
    name: 'Textura roca con musgo',
    source: 'polyhaven',
    type: 'texture',
    polyHavenId: 'mossy_rock',
    category: 'material',
    resolution: '1k',
    tags: ['rock', 'moss', 'cliff', 'pbr'],
    license: 'CC0'
  }
].map(item => Object.assign({}, item, {
  thumbnail: getPolyHavenThumbnail(item.polyHavenId, 256)
}));

function fetchJsonWithTimeout(url, timeoutMs = 14000) {
  if (typeof fetch !== 'function') {
    return Promise.reject(new Error('fetch no está disponible en este entorno'));
  }
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  return fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
      return res.json();
    })
    .finally(() => {
      if (timer) clearTimeout(timer);
    });
}

function normalizeResolution(res, fallback = '1k') {
  const s = String(res || fallback).trim().toLowerCase();
  return /^(1k|2k|4k|8k)$/.test(s) ? s : fallback;
}

function pickTextureFormatUrl(resBlock) {
  if (!resBlock || typeof resBlock !== 'object') return null;
  for (const fmt of ['jpg', 'png', 'webp']) {
    if (resBlock[fmt] && typeof resBlock[fmt].url === 'string') return resBlock[fmt].url;
  }
  for (const val of Object.values(resBlock)) {
    if (val && typeof val.url === 'string') return val.url;
  }
  return null;
}

function pickPolyHavenMapUrl(mapBlock, preferredRes = '1k') {
  if (!mapBlock || typeof mapBlock !== 'object') return null;
  const order = preferredRes === '2k'
    ? ['2k', '1k', '4k']
    : (preferredRes === '4k' ? ['4k', '2k', '1k'] : ['1k', '2k', '4k']);
  for (const r of order) {
    if (mapBlock[r]) {
      const url = pickTextureFormatUrl(mapBlock[r]);
      if (url) return { url, resolution: r };
    }
  }
  for (const [r, blk] of Object.entries(mapBlock)) {
    const url = pickTextureFormatUrl(blk);
    if (url) return { url, resolution: r };
  }
  return null;
}

/**
 * Normaliza cualquier Object3D descargado o importado para integrarlo en el motor:
 * - Centra X y Z en 0 y apoya la base exactamente en y = 0 (snapping limpio al terreno).
 * - Escala uniformemente a `options.targetHeight` (en metros) si es > 0.
 * - Activa sombras (castShadow/receiveShadow), niebla (fog: true) y ajusta envMapIntensity para IBL.
 */
export function normalizeAsset(object3D, options = {}) {
  if (!object3D) return null;
  const opts = Object.assign({
    targetHeight: 0,
    castShadow: true,
    receiveShadow: true,
    envMapIntensity: 1.0,
    fog: true,
    anisotropy: 4
  }, options || {});

  const root = new THREE.Group();
  root.name = object3D.name ? `asset_${object3D.name}` : 'asset_cc0_normalized';

  // Resetea posición/rotación/escala del contenedor externo si se pasa un objeto ya transformado
  object3D.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(object3D);

  if (!rawBox.isEmpty()) {
    const size = rawBox.getSize(new THREE.Vector3());
    const center = rawBox.getCenter(new THREE.Vector3());
    const th = Number(opts.targetHeight);
    const scaleFactor = (Number.isFinite(th) && th > 0 && size.y > 1e-4) ? (th / size.y) : 1;

    // Aplica escala y desplazamiento sobre un pivot interno para que el root quede limpio en (0,0,0)
    const pivot = new THREE.Group();
    pivot.name = 'asset_pivot';
    pivot.add(object3D);
    pivot.scale.setScalar(scaleFactor);
    pivot.position.set(
      -center.x * scaleFactor,
      -(rawBox.min.y + (Number(opts.hunde) || 0)) * scaleFactor, // hunde: metros del modelo que van bajo tierra
      -center.z * scaleFactor
    );
    root.add(pivot);
  } else {
    root.add(object3D);
  }

  root.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = opts.castShadow !== false;
    node.receiveShadow = opts.receiveShadow !== false;
    if (node.geometry && !node.geometry.attributes.normal) {
      node.geometry.computeVertexNormals();
    }
    const mats = Array.isArray(node.material) ? node.material : (node.material ? [node.material] : []);
    for (const mat of mats) {
      if (!mat) continue;
      if ('fog' in mat) mat.fog = opts.fog !== false;
      if (prepararFarol(mat)) node.castShadow = false; // js/farolas.js: ni el cristal ni la bombilla dan sombra
      if ('envMapIntensity' in mat && Number.isFinite(Number(opts.envMapIntensity))) {
        mat.envMapIntensity = Number(opts.envMapIntensity);
      }
      if (mat.map) {
        mat.map.colorSpace = THREE.SRGBColorSpace;
        mat.map.anisotropy = Math.max(mat.map.anisotropy || 1, opts.anisotropy);
      }
      if (mat.emissiveMap) {
        mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      }
      for (const dataMap of [mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap]) {
        if (dataMap) {
          dataMap.anisotropy = Math.max(dataMap.anisotropy || 1, opts.anisotropy);
        }
      }
      mat.needsUpdate = true;
    }
  });

  root.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(root);
  const finalSize = finalBox.isEmpty() ? new THREE.Vector3(1, 1, 1) : finalBox.getSize(new THREE.Vector3());
  root.userData.normalizedSize = { x: finalSize.x, y: finalSize.y, z: finalSize.z };
  root.userData.normalizedRadius = Math.max(0.35, Math.hypot(finalSize.x, finalSize.z) * 0.5);
  return root;
}

/**
 * Extrae las sub-mallas y matrices locales de un modelo normalizado para renderizar
 * múltiples copias con THREE.InstancedMesh (1 draw call por sub-malla/material).
 */
export function extractInstancedParts(normalizedRoot) {
  if (!normalizedRoot) return [];
  normalizedRoot.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(normalizedRoot.matrixWorld).invert();
  const parts = [];
  normalizedRoot.traverse(node => {
    if (!node.isMesh || !node.geometry || !node.material) return;
    // SkinnedMesh no se puede instanciar directamente sin skinning custom
    if (node.isSkinnedMesh) return;
    const localMatrix = new THREE.Matrix4().multiplyMatrices(invRoot, node.matrixWorld);
    if (node.geometry.userData) node.geometry.userData.compartida = true;
    parts.push({
      geometry: node.geometry,
      material: node.material,
      localMatrix,
      castShadow: node.castShadow !== false,
      receiveShadow: node.receiveShadow !== false
    });
  });
  return parts;
}

function createSharedDracoLoader() {
  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_DECODER_PATH);
  return draco;
}

/**
 * Registro centralizado de assets CC0 (Poly Haven en directo + modelos locales .glb/.gltf).
 */
export class AssetRegistry {
  constructor(options = {}) {
    this.options = Object.assign({
      defaultResolution: '1k',
      localBasePath: LOCAL_MODELS_BASE,
      timeoutMs: 14000
    }, options || {});

    this.entries = new Map();       // id -> asset config
    this._phCatalogCache = new Map(); // type -> Promise<Array>
    this._phFilesCache = new Map();   // id -> Promise<Object>
    this._modelCache = new Map();     // cacheKey -> Promise<LoadedModelRecord>
    this._materialCache = new Map();  // cacheKey -> Promise<LoadedMaterialRecord>
    this._blobUrls = new Map();       // id -> objectUrl
    this._draco = null;
    this._baseLoader = null;
    this._texLoader = null;

    for (const item of CURATED_CC0_CATALOG) {
      this.entries.set(item.id, Object.assign({}, item));
    }
    for (const m of ASSETS_COLECCION) { // js/colecciones.js
      this.registerAsset(m.id, { name: m.nombre, source: 'local', url: m.ruta, targetHeight: m.alto, tags: m.tags, thumbnail: (globalThis.MUNDOS_BASE || '') + m.mini, license: m.coleccion });
    }
  }

  _getDraco() {
    if (!this._draco) this._draco = createSharedDracoLoader();
    return this._draco;
  }

  _createGltfLoader(manager) {
    const loader = manager ? new GLTFLoader(manager) : new GLTFLoader();
    loader.setDRACOLoader(this._getDraco());
    if (MeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
    loader.setCrossOrigin('anonymous');
    return loader;
  }

  _getBaseLoader() {
    if (!this._baseLoader) this._baseLoader = this._createGltfLoader();
    return this._baseLoader;
  }

  _getTextureLoader() {
    if (!this._texLoader) {
      this._texLoader = new THREE.TextureLoader();
      this._texLoader.setCrossOrigin('anonymous');
    }
    return this._texLoader;
  }

  /**
   * Registra un asset local (`assets/models/...` o URL) o de Poly Haven en el catálogo en memoria.
   */
  registerAsset(id, config = {}) {
    const cleanId = String(id || config.id || '').trim();
    if (!cleanId) throw new Error('AssetRegistry.registerAsset: se requiere un id válido.');
    const src = Object.assign({}, config);
    const source = (src.source === 'local' || src.url || src.path || src.file) && !src.polyHavenId
      ? 'local'
      : (src.source || 'polyhaven');

    let url = src.url || src.path || '';
    if (source === 'local' && url && !/^(https?:|blob:|data:|\/|assets\/|glb\/)/i.test(url)) {
      url = this.options.localBasePath + url.replace(/^\.?\//, '');
    }
    if (source === 'local' && !url && src.file && typeof src.file === 'string') {
      url = this.options.localBasePath + src.file.replace(/^\.?\//, '');
    }

    const polyHavenId = source === 'polyhaven' ? String(src.polyHavenId || cleanId).trim() : null;
    const type = src.type || (source === 'local' ? 'model' : 'model');

    const entry = {
      id: cleanId,
      name: src.name || cleanId,
      source,
      type,
      polyHavenId,
      url: url || null,
      category: src.category || (type === 'texture' ? 'material' : 'props'),
      resolution: normalizeResolution(src.resolution, this.options.defaultResolution),
      targetHeight: Number.isFinite(Number(src.targetHeight)) ? Number(src.targetHeight) : 0,
      tags: Array.isArray(src.tags) ? src.tags.slice() : [],
      license: src.license || (source === 'polyhaven' ? 'CC0' : 'Local'),
      thumbnail: src.thumbnail || (polyHavenId ? getPolyHavenThumbnail(polyHavenId, 256) : null),
      isBlob: !!src.isBlob
    };

    this.entries.set(cleanId, entry);
    return Object.assign({}, entry);
  }

  /**
   * Registra un archivo .glb / .gltf local arrastrado o elegido desde el disco del usuario (URL.createObjectURL).
   */
  registerLocalFile(file, options = {}) {
    if (!file || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      throw new Error('AssetRegistry.registerLocalFile: archivo no válido o URL.createObjectURL no disponible.');
    }
    const baseName = String(file.name || 'modelo.glb').replace(/\.(glb|gltf)$/i, '');
    const slug = baseName.toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'local_model';
    const id = options.id || `local_${slug}`;
    if (this._blobUrls.has(id)) {
      try { URL.revokeObjectURL(this._blobUrls.get(id)); } catch (_) { /* noop */ }
    }
    const blobUrl = URL.createObjectURL(file);
    this._blobUrls.set(id, blobUrl);
    return this.registerAsset(id, Object.assign({}, options, {
      name: options.name || baseName,
      source: 'local',
      type: 'model',
      url: blobUrl,
      isBlob: true,
      tags: ['local', 'glb'].concat(options.tags || [])
    }));
  }

  getAsset(id) {
    if (!id) return null;
    const key = String(id).trim();
    if (this.entries.has(key)) return Object.assign({}, this.entries.get(key));
    return null;
  }

  getCatalog(filter = {}) {
    const type = filter && filter.type ? String(filter.type).toLowerCase() : null;
    const source = filter && filter.source ? String(filter.source).toLowerCase() : null;
    const query = filter && filter.query ? String(filter.query).trim().toLowerCase() : '';
    const list = [];
    for (const item of this.entries.values()) {
      if (type && item.type !== type) continue;
      if (source && item.source !== source) continue;
      if (query) {
        const hay = `${item.id} ${item.name} ${item.category} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      list.push(Object.assign({}, item));
    }
    return list;
  }

  /**
   * Consulta en directo el catálogo CC0 público de Poly Haven (`models`, `textures`, `hdris`).
   * Si falla la red/CORS, hace fallback silencioso al catálogo curado local sin congelar la escena.
   */
  async searchPolyHaven(type = 'models', { query = '', category = '', limit = 60 } = {}) {
    const t = /^(models|textures|hdris)$/.test(String(type)) ? String(type) : 'models';
    let listPromise = this._phCatalogCache.get(t);
    if (!listPromise) {
      listPromise = fetchJsonWithTimeout(`${POLYHAVEN_API_BASE}/assets?t=${t}`, this.options.timeoutMs)
        .then(data => Object.entries(data || {}).map(([id, meta]) => ({
          id,
          name: (meta && meta.name) || id,
          source: 'polyhaven',
          type: t === 'models' ? 'model' : (t === 'textures' ? 'texture' : 'hdri'),
          polyHavenId: id,
          categories: (meta && Array.isArray(meta.categories)) ? meta.categories : [],
          tags: (meta && Array.isArray(meta.tags)) ? meta.tags : [],
          thumbnail: getPolyHavenThumbnail(id, 256),
          license: 'CC0'
        })))
        .catch(err => {
          console.warn(`[AssetRegistry] Fallback silencioso Poly Haven (${t}):`, err && err.message ? err.message : err);
          this._phCatalogCache.delete(t);
          const wantedType = t === 'models' ? 'model' : (t === 'textures' ? 'texture' : 'hdri');
          return this.getCatalog({ source: 'polyhaven', type: wantedType });
        });
      this._phCatalogCache.set(t, listPromise);
    }

    const all = await listPromise;
    const q = String(query || '').trim().toLowerCase();
    const cat = String(category || '').trim().toLowerCase();
    const out = [];
    for (const item of all) {
      if (cat) {
        const cats = (item.categories || [item.category]).map(c => String(c || '').toLowerCase());
        if (!cats.some(c => c.includes(cat))) continue;
      }
      if (q) {
        const hay = `${item.id} ${item.name} ${(item.categories || []).join(' ')} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      out.push(item);
      if (limit > 0 && out.length >= limit) break;
    }
    return out;
  }

  /**
   * Resuelve los archivos de un asset de Poly Haven mediante https://api.polyhaven.com/files/{id}.
   */
  async resolvePolyHavenFiles(polyHavenId, kind = 'model', resolution = '1k') {
    const id = String(polyHavenId || '').trim();
    if (!id) return null;
    const res = normalizeResolution(resolution, this.options.defaultResolution);

    let manifestPromise = this._phFilesCache.get(id);
    if (!manifestPromise) {
      manifestPromise = fetchJsonWithTimeout(`${POLYHAVEN_API_BASE}/files/${encodeURIComponent(id)}`, this.options.timeoutMs)
        .catch(err => {
          console.warn(`[AssetRegistry] No se pudo consultar Poly Haven /files/${id}:`, err && err.message ? err.message : err);
          this._phFilesCache.delete(id);
          return null;
        });
      this._phFilesCache.set(id, manifestPromise);
    }

    const manifest = await manifestPromise;
    if (!manifest || typeof manifest !== 'object') return null;

    if (kind === 'model') {
      const gltfBlock = manifest.gltf || manifest.glb;
      if (!gltfBlock) return null;
      const order = res === '2k' ? ['2k', '1k', '4k'] : ['1k', '2k', '4k'];
      let chosenRes = null;
      let entry = null;
      for (const r of order) {
        if (gltfBlock[r] && (gltfBlock[r].gltf || gltfBlock[r].glb)) {
          chosenRes = r;
          entry = gltfBlock[r].gltf || gltfBlock[r].glb;
          break;
        }
      }
      if (!entry) {
        for (const [r, blk] of Object.entries(gltfBlock)) {
          if (blk && (blk.gltf || blk.glb)) {
            chosenRes = r;
            entry = blk.gltf || blk.glb;
            break;
          }
        }
      }
      if (!entry || !entry.url) return null;
      return {
        id,
        kind: 'model',
        resolution: chosenRes || res,
        url: entry.url,
        include: entry.include || {},
        thumbnail: getPolyHavenThumbnail(id, 256)
      };
    }

    if (kind === 'texture') {
      const diff = pickPolyHavenMapUrl(manifest.Diffuse || manifest.diff, res);
      const nor = pickPolyHavenMapUrl(manifest.nor_gl || manifest.Normal, res);
      const rough = pickPolyHavenMapUrl(manifest.Rough || manifest.rough, res);
      const ao = pickPolyHavenMapUrl(manifest.AO || manifest.ao, res);
      if (!diff && !nor && !rough) return null;
      return {
        id,
        kind: 'texture',
        resolution: (diff && diff.resolution) || res,
        maps: {
          Diffuse: diff ? diff.url : null,
          nor_gl: nor ? nor.url : null,
          Rough: rough ? rough.url : null,
          AO: ao ? ao.url : null
        },
        thumbnail: getPolyHavenThumbnail(id, 256)
      };
    }

    if (kind === 'hdri') {
      const hdriBlock = manifest.hdri;
      if (!hdriBlock) return null;
      const order = res === '2k' ? ['2k', '1k', '4k'] : ['1k', '2k', '4k'];
      for (const r of order) {
        if (hdriBlock[r]) {
          const url = (hdriBlock[r].hdr && hdriBlock[r].hdr.url) || (hdriBlock[r].exr && hdriBlock[r].exr.url);
          if (url) {
            return { id, kind: 'hdri', resolution: r, url, thumbnail: getPolyHavenThumbnail(id, 256) };
          }
        }
      }
    }

    return null;
  }

  /**
   * Carga (y cachea en memoria) un modelo 3D CC0 de Poly Haven o local (.glb/.gltf),
   * devolviendo una plantilla normalizada y sus partes listas para InstancedMesh.
   */
  async loadModel(ref, options = {}) {
    const descriptor = this._resolveDescriptor(ref, options);
    if (!descriptor) return null;

    const targetHeight = Number.isFinite(Number(options.targetHeight)) && Number(options.targetHeight) > 0
      ? Number(options.targetHeight)
      : (descriptor.targetHeight || 0);
    const resolution = normalizeResolution(options.resolution || descriptor.resolution, this.options.defaultResolution);
    const envMapIntensity = Number.isFinite(Number(options.envMapIntensity)) ? Number(options.envMapIntensity) : 1.0;

    const cacheKey = `${descriptor.source}:${descriptor.id}|u:${descriptor.url || ''}|r:${resolution}|h:${targetHeight.toFixed(3)}`;
    if (this._modelCache.has(cacheKey)) {
      return this._modelCache.get(cacheKey);
    }

    const promise = (async () => {
      try {
        let gltf = null;
        const phId = descriptor.polyHavenId || descriptor.id;
        const local = descriptor.source === 'polyhaven' ? rutaModeloLocal(phId, resolution) : null;
        if (local) {
          gltf = await this._getBaseLoader().loadAsync(local).catch(err => {
            console.warn(`[AssetRegistry] Sin copia local de "${phId}", se pide a Poly Haven:`, err && err.message ? err.message : err);
            return null;
          });
        }
        if (gltf) { /* copia local */ } else if (descriptor.source === 'polyhaven') {
          const files = await this.resolvePolyHavenFiles(phId, 'model', resolution);
          if (!files || !files.url) return null;

          // Mapear includes relativos del glTF (bin + textures/*.jpg) a sus URLs reales en dl.polyhaven.org
          const includeMap = new Map();
          const baseDir = files.url.slice(0, files.url.lastIndexOf('/') + 1);
          for (const [relPath, info] of Object.entries(files.include || {})) {
            if (!info || !info.url) continue;
            const norm = relPath.replace(/^\.?\//, '');
            includeMap.set(norm, info.url);
            includeMap.set(baseDir + norm, info.url);
            const slash = norm.lastIndexOf('/');
            if (slash >= 0) includeMap.set(norm.slice(slash + 1), info.url);
          }

          const manager = new THREE.LoadingManager();
          manager.setURLModifier(reqUrl => {
            if (!reqUrl) return reqUrl;
            if (includeMap.has(reqUrl)) return includeMap.get(reqUrl);
            const stripped = reqUrl.startsWith(baseDir) ? reqUrl.slice(baseDir.length) : reqUrl;
            const clean = stripped.replace(/^\.?\//, '');
            if (includeMap.has(clean)) return includeMap.get(clean);
            const base = clean.slice(clean.lastIndexOf('/') + 1);
            if (includeMap.has(base)) return includeMap.get(base);
            return reqUrl;
          });

          const loader = this._createGltfLoader(manager);
          gltf = await loader.loadAsync(files.url);
        } else {
          const url = descriptor.url;
          if (!url) return null;
          gltf = await this._getBaseLoader().loadAsync(/^glb\//.test(url) ? (globalThis.MUNDOS_BASE || '') + url : url);
        }

        if (!gltf || !gltf.scene) return null;

        // Sombra sencilla que traiga el modelo (js/pieza-sencilla.js)
        const conSombra = [];
        gltf.scene.traverse(n => { if (n.isMesh && Number.isInteger(n.geometry.userData.sombra) && !n.geometry.userData.nCompleta) conSombra.push(n.geometry); });
        for (const g of new Set(conSombra)) anexarSencilla(g, (await gltf.parser.getDependency('accessor', g.userData.sombra)).array);

        const col = modeloDeColeccion(descriptor.url);
        const normalized = normalizeAsset(gltf.scene, {
          targetHeight, hunde: col && col.hunde,
          castShadow: options.castShadow !== false,
          receiveShadow: options.receiveShadow !== false,
          envMapIntensity,
          fog: true
        });
        const parts = extractInstancedParts(normalized);
        const size = normalized.userData.normalizedSize || { x: 1, y: 1, z: 1 };
        const radius = (col && col.radio * (targetHeight > 0 ? targetHeight / col.alto : 1)) || normalized.userData.normalizedRadius || 0.75;

        return {
          cacheKey,
          descriptor,
          template: normalized,
          parts,
          size,
          radius,
          animations: gltf.animations || [],
          canInstance: parts.length > 0 && !(gltf.animations && gltf.animations.length)
        };
      } catch (err) {
        console.warn(`[AssetRegistry] Fallback silencioso cargando modelo "${descriptor.id}":`, err && err.message ? err.message : err);
        this._modelCache.delete(cacheKey);
        return null;
      }
    })();

    this._modelCache.set(cacheKey, promise);
    return promise;
  }

  /**
   * Devuelve un clon listo para insertar en la escena compartiendo geometrías y materiales cacheados.
   */
  async instantiateClone(ref, options = {}) {
    const rec = await this.loadModel(ref, options);
    if (!rec || !rec.template) return null;
    const clone = (rec.animations && rec.animations.length)
      ? SkeletonUtils.clone(rec.template)
      : rec.template.clone(true);
    clone.traverse(o => {
      if (o.isMesh && o.geometry && o.geometry.userData) {
        o.geometry.userData.compartida = true;
      }
    });
    clone.userData.assetRecord = rec;
    return { object: clone, record: rec };
  }

  /**
   * Carga y cachea un MeshStandardMaterial PBR desde Poly Haven (Diffuse + nor_gl + Rough en 1K o 2K).
   */
  async loadPBRMaterial(polyHavenId, options = {}) {
    const id = String(polyHavenId || '').trim();
    if (!id) return null;
    const resolution = normalizeResolution(options.resolution, '1k');
    const repeat = Number.isFinite(Number(options.repeat)) ? Number(options.repeat) : 1;
    const cacheKey = `mat:${id}@${resolution}|rep:${repeat}`;
    if (this._materialCache.has(cacheKey)) return this._materialCache.get(cacheKey);

    const promise = (async () => {
      try {
        const files = await this.resolvePolyHavenFiles(id, 'texture', resolution);
        if (!files || !files.maps) return null;
        const loader = this._getTextureLoader();

        const loadTex = (url, isColor) => {
          if (!url) return Promise.resolve(null);
          return new Promise(resolve => {
            loader.load(
              url,
              tex => {
                tex.wrapS = THREE.RepeatWrapping;
                tex.wrapT = THREE.RepeatWrapping;
                tex.repeat.set(repeat, repeat);
                tex.anisotropy = 4;
                tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
                tex.needsUpdate = true;
                resolve(tex);
              },
              undefined,
              () => resolve(null)
            );
          });
        };

        const [map, normalMap, roughnessMap, aoMap] = await Promise.all([
          loadTex(files.maps.Diffuse, true),
          loadTex(files.maps.nor_gl, false),
          loadTex(files.maps.Rough, false),
          loadTex(files.maps.AO, false)
        ]);

        const material = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: map || null,
          normalMap: normalMap || null,
          roughnessMap: roughnessMap || null,
          aoMap: aoMap || null,
          roughness: options.roughness != null ? Number(options.roughness) : 0.9,
          metalness: options.metalness != null ? Number(options.metalness) : 0.02,
          envMapIntensity: options.envMapIntensity != null ? Number(options.envMapIntensity) : 1.0,
          fog: true
        });
        material.userData.polyHavenId = id;
        material.userData.resolution = files.resolution;
        return { material, textures: { map, normalMap, roughnessMap, aoMap }, files };
      } catch (err) {
        console.warn(`[AssetRegistry] Fallback silencioso textura PBR "${id}":`, err && err.message ? err.message : err);
        this._materialCache.delete(cacheKey);
        return null;
      }
    })();

    this._materialCache.set(cacheKey, promise);
    return promise;
  }

  _resolveDescriptor(ref, options = {}) {
    if (!ref) return null;
    if (typeof ref === 'string') {
      const clean = ref.trim();
      if (!clean) return null;
      const existing = this.entries.get(clean);
      if (existing) return Object.assign({}, existing, options.url ? { url: options.url } : null);
      if (/\.(glb|gltf)(\?.*)?$/i.test(clean) || /^(https?:|blob:|data:|\/|assets\/|glb\/)/i.test(clean)) {
        const url = /^(https?:|blob:|data:|\/|assets\/|glb\/)/i.test(clean)
          ? clean
          : (this.options.localBasePath + clean.replace(/^\.?\//, ''));
        return {
          id: clean,
          name: clean,
          source: 'local',
          type: 'model',
          url,
          resolution: this.options.defaultResolution,
          targetHeight: 0
        };
      }
      // Tratar cualquier otro ID como ID directo de Poly Haven
      return {
        id: clean,
        name: clean,
        source: 'polyhaven',
        type: 'model',
        polyHavenId: clean,
        resolution: normalizeResolution(options.resolution, this.options.defaultResolution),
        targetHeight: 0,
        thumbnail: getPolyHavenThumbnail(clean, 256)
      };
    }

    if (typeof ref === 'object') {
      const id = String(ref.assetId || ref.polyHavenId || ref.id || ref.url || '').trim();
      const existing = id ? this.entries.get(id) : null;
      const source = ref.source || (ref.polyHavenId ? 'polyhaven' : (ref.url ? 'local' : (existing && existing.source) || 'polyhaven'));
      let url = ref.url || (existing && existing.url) || null;
      if (source === 'local' && url && !/^(https?:|blob:|data:|\/|assets\/|glb\/)/i.test(url)) {
        url = this.options.localBasePath + url.replace(/^\.?\//, '');
      }
      const polyHavenId = source === 'polyhaven' ? String(ref.polyHavenId || (existing && existing.polyHavenId) || id).trim() : null;
      return {
        id: id || polyHavenId || 'asset',
        name: ref.name || (existing && existing.name) || id || 'Asset CC0',
        source,
        type: ref.type || (existing && existing.type) || 'model',
        polyHavenId,
        url,
        resolution: normalizeResolution(ref.resolution || (existing && existing.resolution), this.options.defaultResolution),
        targetHeight: Number.isFinite(Number(ref.targetHeight)) && Number(ref.targetHeight) > 0
          ? Number(ref.targetHeight)
          : ((existing && existing.targetHeight) || 0),
        thumbnail: (existing && existing.thumbnail) || (polyHavenId ? getPolyHavenThumbnail(polyHavenId, 256) : null)
      };
    }
    return null;
  }

  getCacheStats() {
    return {
      registeredAssets: this.entries.size,
      cachedModels: this._modelCache.size,
      cachedMaterials: this._materialCache.size,
      cachedPolyHavenManifests: this._phFilesCache.size,
      localBlobUrls: this._blobUrls.size
    };
  }

  dispose() {
    for (const url of this._blobUrls.values()) {
      try { URL.revokeObjectURL(url); } catch (_) { /* noop */ }
    }
    this._blobUrls.clear();
    if (this._draco) {
      try { this._draco.dispose(); } catch (_) { /* noop */ }
      this._draco = null;
    }
    this._modelCache.clear();
    this._materialCache.clear();
    this._phFilesCache.clear();
  }
}

export const assetRegistry = new AssetRegistry();

Object.assign(assetRegistry, { focoDeFarol, crearHalos, sombraSencilla }); // para js/village-core.js, que solo ve este global

if (typeof window !== 'undefined') {
  window.AssetRegistry = assetRegistry;
  window.normalizeAsset = normalizeAsset;
}
