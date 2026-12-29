// Modal visual de Librería CC0: modelos 3D + materiales PBR de Poly Haven + modelos .glb locales
// + decorador automático de aldeas y campamentos (InstancedMesh vía Escena3D + AssetRegistry).
import { modeloDeColeccion } from './colecciones.js';
import { assetRegistry, CURATED_CC0_CATALOG, getPolyHavenThumbnail } from './asset-registry.js';

const CURATED_EXTRA_TEXTURES = [
  { id: 'castle_wall_slates', name: 'Muro de castillo (pizarra)', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['stone', 'wall', 'medieval', 'castle'], tags: ['stone', 'wall', 'castle', 'medieval', 'muralla'] },
  { id: 'mossy_cobblestone', name: 'Adoquín musgoso', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['cobblestone', 'stone', 'ground'], tags: ['cobblestone', 'adoquin', 'moss', 'street', 'stone'] },
  { id: 'cobblestone_floor_04', name: 'Suelo adoquinado medieval', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['cobblestone', 'ground', 'stone'], tags: ['cobblestone', 'paving', 'adoquin', 'medieval'] },
  { id: 'rock_wall_04', name: 'Pared de roca escarpada', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['stone', 'rock', 'wall'], tags: ['rock', 'cliff', 'stone', 'acantilado'] },
  { id: 'rock_face_03', name: 'Roca volcánica / basalto', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['volcanic', 'rock', 'stone'], tags: ['volcanic', 'basalt', 'rock', 'cliff', 'dark'] },
  { id: 'aerial_rocks_02', name: 'Terreno rocoso oscuro', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['volcanic', 'rock', 'ground'], tags: ['volcanic', 'rock', 'ground', 'lava', 'basalt'] },
  { id: 'brown_mud_leaves_01', name: 'Tierra húmeda y hojas', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['ground', 'dirt', 'nature'], tags: ['ground', 'mud', 'dirt', 'soil', 'forest', 'tierra'] },
  { id: 'forest_leaves_02', name: 'Suelo de bosque', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['ground', 'nature'], tags: ['ground', 'forest', 'leaves', 'dirt', 'tierra'] },
  { id: 'coast_sand_rocks_02', name: 'Arena y rocas costeras', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['ground', 'rock'], tags: ['ground', 'sand', 'rocks', 'coast'] },
  { id: 'wood_planks', name: 'Tablones de madera rústica', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['wood', 'planks'], tags: ['wood', 'planks', 'madera', 'wall', 'floor'] },
  { id: 'rough_wood', name: 'Madera envejecida', type: 'texture', source: 'polyhaven', resolution: '1k', categories: ['wood'], tags: ['wood', 'rough', 'madera', 'bark', 'timber'] }
].map(item => Object.assign({}, item, { thumbnail: getPolyHavenThumbnail(item.id, 256) }));

const MODEL_FILTER_TERMS = {
  '': [],
  rock: ['rock', 'stone', 'boulder', 'cliff', 'moss'],
  nature: ['nature', 'rock', 'plant', 'tree', 'stump', 'bush', 'fern', 'log', 'moss', 'flower'],
  medieval: ['medieval', 'barrel', 'crate', 'lantern', 'bench', 'castle', 'cart', 'bucket', 'sword', 'shield', 'torch', 'lamp'],
  props: ['prop', 'props', 'barrel', 'crate', 'bench', 'chair', 'table', 'bucket', 'box', 'furniture', 'pot', 'chest'],
  lighting: ['lighting', 'lamp', 'lantern', 'torch', 'candle', 'light', 'street']
};

const MATERIAL_FILTER_TERMS = {
  '': [],
  stone: ['stone', 'wall', 'castle', 'brick', 'masonry', 'plaster', 'slate', 'granite', 'rock_wall'],
  ground: ['ground', 'dirt', 'mud', 'soil', 'forest', 'grass', 'sand', 'leaves', 'gravel', 'terrain'],
  cobblestone: ['cobblestone', 'cobble', 'paving', 'pavement', 'flagstone', 'tile', 'brick_paver'],
  wood: ['wood', 'plank', 'bark', 'timber', 'log', 'lumber', 'board'],
  volcanic: ['volcanic', 'basalt', 'lava', 'obsidian', 'ash', 'rock_face', 'aerial_rocks', 'cliff', 'dark_rock', 'slate']
};

const DECOR_VILLAGE_PROPS = [
  { assetId: 'wine_barrel_01', name: 'Barril CC0', targetHeight: 0.95, scaleMin: 0.92, scaleMax: 1.12, camp: true, village: true },
  { assetId: 'wooden_crate_01', name: 'Caja de madera CC0', targetHeight: 0.9, scaleMin: 0.9, scaleMax: 1.15, camp: true, village: true },
  { assetId: 'rock_moss_set_01', name: 'Roca musgosa CC0', targetHeight: 1.35, scaleMin: 0.85, scaleMax: 1.35, camp: true, village: true },
  { assetId: 'street_lamp_01', name: 'Farola medieval CC0', targetHeight: 3.6, scaleMin: 0.95, scaleMax: 1.08, camp: false, village: true },
  { assetId: 'wooden_lantern_01', name: 'Farol de madera CC0', targetHeight: 0.65, scaleMin: 0.95, scaleMax: 1.15, camp: true, village: true },
  { assetId: 'painted_wooden_bench', name: 'Banco de madera CC0', targetHeight: 0.95, scaleMin: 0.95, scaleMax: 1.08, camp: true, village: true }
];

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normText(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function matchesFilter(item, query, filterKey, filterMap) {
  const hay = normText([
    item.id,
    item.name,
    ...(item.categories || []),
    ...(item.tags || [])
  ].join(' '));
  const q = normText(query).trim();
  if (q) {
    const words = q.split(/\s+/).filter(Boolean);
    for (const w of words) {
      if (!hay.includes(w)) return false;
    }
  }
  const terms = filterMap[filterKey] || [];
  if (terms.length) {
    return terms.some(t => hay.includes(t));
  }
  return true;
}

function mergeUniqueAssets(primary, secondary, limit = 80) {
  const out = [];
  const seen = new Set();
  for (const list of [primary, secondary]) {
    for (const item of list || []) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

function formatBytes(n) {
  const v = Number(n) || 0;
  if (v < 1024) return `${v} B`;
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
  return `${(v / (1024 * 1024)).toFixed(2)} MB`;
}

// Distribuye props CC0 (InstancedMesh) alrededor de pueblos, casas y hogueras con límite de instancias para proteger FPS
export function decorateVillagesAndCamps(E, esc, escena, opts = {}) {
  if (!E || !esc) return { added: 0, anchors: 0, reason: 'Sin escenario activo.' };
  const elems = esc.elementos || [];
  const maxTotal = Math.max(6, Math.min(60, Number(opts.maxTotal) || 36));
  const existingDecor = elems.filter(e => e && e.tipo === 'asset_cc0' && e.props && e.props._decorCC0);
  const remainingBudget = Math.max(0, maxTotal - existingDecor.length);
  if (remainingBudget <= 0) {
    return { added: 0, anchors: 0, capped: true, reason: `Ya hay ${existingDecor.length} props decorativos CC0 en el escenario (límite ${maxTotal} para proteger FPS).` };
  }

  const anchors = [];
  for (const el of elems) {
    if (!el) continue;
    if (el.tipo === 'pueblo') {
      const sz = (el.props && el.props.cfg && el.props.cfg.size) || 2;
      const rad = typeof E.radioPueblo === 'function' ? E.radioPueblo(sz) : (42 + sz * 14 + 24);
      anchors.push({ el, kind: 'village', minR: Math.max(12, rad * 0.42), maxR: Math.max(24, rad * 0.92), quota: Math.min(10, 4 + sz * 2) });
    } else if (el.tipo === 'hoguera') {
      anchors.push({ el, kind: 'camp', minR: 3.4, maxR: 7.4, quota: 3 });
    } else if (['casa', 'casa_pueblo', 'molino', 'ruina', 'puerta_monumental'].includes(el.tipo)) {
      const rEl = typeof E.radioElemento === 'function' ? Math.max(5, E.radioElemento(el)) : 7;
      anchors.push({ el, kind: 'building', minR: rEl + 2.2, maxR: rEl + 8.5, quota: 3 });
    }
  }

  if (!anchors.length) {
    return { added: 0, anchors: 0, reason: 'No hay aldeas, casas ni campamentos (hogueras) en el escenario para decorar.' };
  }

  const rng = typeof E.crearAzar === 'function'
    ? E.crearAzar(((esc.semilla || 1) * 7919 + elems.length * 131 + 37) >>> 0)
    : (() => {
      let s = (elems.length + 17) * 2654435761 >>> 0;
      const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
      return { r: next, range: (a, b) => a + (b - a) * next(), pick: arr => arr[Math.floor(next() * arr.length)] };
    })();

  const half = (esc.terreno && esc.terreno.tam ? esc.terreno.tam * 0.5 : 256) - 8;
  const waterActive = !!(esc.terreno && esc.terreno.agua && esc.terreno.agua.activa);
  const waterLvl = waterActive ? Number(esc.terreno.agua.nivel || 0) : -Infinity;

  const occupied = elems
    .filter(e => e && e.tipo !== 'bosque' && e.tipo !== 'zona')
    .map(e => ({ x: Number(e.x) || 0, z: Number(e.z) || 0, r: e.tipo === 'pueblo' ? 5 : Math.min(8, Math.max(2.2, typeof E.radioElemento === 'function' ? E.radioElemento(e) * 0.55 : 2.5)) }));

  const roadSamples = (esc.caminos || []).map(c => ({
    camino: c,
    muestras: typeof E.muestrearCamino === 'function' ? E.muestrearCamino(c, 3) : null,
    minDist: (Number(c && c.ancho) || 6) * 0.65 + 1.5
  }));

  const isPositionValid = (px, pz) => {
    if (!Number.isFinite(px) || !Number.isFinite(pz)) return false;
    if (Math.abs(px) > half || Math.abs(pz) > half) return false;
    const gy = E.alturaEn(esc, px, pz);
    if (!Number.isFinite(gy)) return false;
    if (waterActive && gy < waterLvl + 0.45) return false;
    if (typeof E.pendienteEn === 'function') {
      const slope = E.pendienteEn(esc, px, pz);
      if (Number.isFinite(slope) && slope > 0.55) return false; // < ~29°
    }
    if (typeof E.distanciaACamino === 'function' && roadSamples.length) {
      for (const r of roadSamples) {
        const dRoad = E.distanciaACamino(r.camino, px, pz, r.muestras);
        if (Number.isFinite(dRoad) && dRoad < r.minDist) return false;
      }
    }
    for (const o of occupied) {
      if (Math.hypot(px - o.x, pz - o.z) < o.r) return false;
    }
    return true;
  };

  const created = [];
  for (const anchor of anchors) {
    if (created.length >= remainingBudget) break;
    const pool = anchor.kind === 'camp'
      ? DECOR_VILLAGE_PROPS.filter(p => p.camp)
      : DECOR_VILLAGE_PROPS.filter(p => p.village);
    let placedHere = 0;
    const targetHere = Math.min(anchor.quota, remainingBudget - created.length);

    for (let attempt = 0; attempt < targetHere * 9 && placedHere < targetHere; attempt++) {
      const ang = rng.range(0, Math.PI * 2);
      const dist = rng.range(anchor.minR, anchor.maxR);
      const px = Math.round(((Number(anchor.el.x) || 0) + Math.cos(ang) * dist) * 10) / 10;
      const pz = Math.round(((Number(anchor.el.z) || 0) + Math.sin(ang) * dist) * 10) / 10;
      if (!isPositionValid(px, pz)) continue;

      const spec = rng.pick(pool);
      const scale = Math.round(rng.range(spec.scaleMin, spec.scaleMax) * 100) / 100;
      const el = E.crearElemento(esc, 'asset_cc0', px, pz, {
        source: 'polyhaven',
        assetId: spec.assetId,
        polyHavenId: spec.assetId,
        resolution: '1k',
        targetHeight: spec.targetHeight,
        sombras: true,
        _decorCC0: true
      });
      el.nombre = spec.name;
      el.y = 0;
      el.rotY = Math.round(rng.range(-180, 180));
      el.escala = scale;
      if (escena && typeof escena.actualizarElemento === 'function') {
        escena.actualizarElemento(el);
      }
      occupied.push({ x: px, z: pz, r: 2.6 });
      created.push(el);
      placedHere++;
    }
  }

  if (created.length && escena && typeof escena.reconstruirSDK === 'function') {
    escena.reconstruirSDK();
  }
  return {
    added: created.length,
    anchors: anchors.length,
    elements: created,
    totalDecor: existingDecor.length + created.length
  };
}

export function initModalCC0(ctx = {}) {
  const $ = id => document.getElementById(id);
  const dlg = $('dlg-cc0');
  const btnOpen = $('btn-cc0');
  if (!dlg || !btnOpen) return null;

  const E = ctx.E || window.Escenario;
  const getEsc = ctx.getEsc || (() => null);
  const getEscena = ctx.getEscena || (() => null);
  const aviso = ctx.aviso || (() => {});
  const puntoDeshacer = ctx.puntoDeshacer || (() => {});
  const programarGuardado = ctx.programarGuardado || (() => {});
  const renderPanel = ctx.renderPanel || (() => {});
  const seleccionar = ctx.seleccionar || (() => {});

  const tabButtons = Array.from(dlg.querySelectorAll('[data-cc0-tab]'));
  const pagModelos = $('cc0-pag-modelos');
  const pagMateriales = $('cc0-pag-materiales');
  const pagLocal = $('cc0-pag-local');

  // Pestaña 1: Modelos 3D
  const inpModBuscar = $('cc0-mod-buscar');
  const chipsMod = $('cc0-mod-chips');
  const modEstado = $('cc0-mod-estado');
  const modGrid = $('cc0-mod-grid');
  const modSelBar = $('cc0-mod-sel');
  const modSelImg = $('cc0-mod-sel-img');
  const modSelNom = $('cc0-mod-sel-nom');
  const modSelId = $('cc0-mod-sel-id');
  const inpModAltura = $('cc0-mod-altura');
  const inpModEscala = $('cc0-mod-escala');
  const btnModColocarYa = $('cc0-mod-colocar-ya');
  const btnModColocarClic = $('cc0-mod-colocar-clic');

  // Pestaña 2: Materiales PBR
  const inpMatBuscar = $('cc0-mat-buscar');
  const selMatRes = $('cc0-mat-res');
  const chipsMat = $('cc0-mat-chips');
  const matActivos = $('cc0-mat-activos');
  const matEstado = $('cc0-mat-estado');
  const matGrid = $('cc0-mat-grid');
  const matSelBar = $('cc0-mat-sel');
  const matSelImg = $('cc0-mat-sel-img');
  const matSelNom = $('cc0-mat-sel-nom');
  const matSelId = $('cc0-mat-sel-id');

  // Pestaña 3: Local (.glb)
  const localDrop = $('cc0-local-drop');
  const btnLocalImport = $('cc0-local-importar');
  const inpLocalFile = $('fichero-cc0-glb');
  const inpLocalAltura = $('cc0-local-altura');
  const inpLocalEscala = $('cc0-local-escala');
  const localEstado = $('cc0-local-estado');
  const localLista = $('cc0-local-lista');

  // Pie
  const btnDecorar = $('cc0-btn-decorar');
  const footEstado = $('cc0-foot-estado');

  const state = {
    tab: 'modelos',
    modCat: '',
    matCat: '',
    modItems: [],
    matItems: [],
    selectedModel: null,
    selectedMaterial: null,
    modelsLoadedOnce: false,
    materialsLoadedOnce: false,
    modReqId: 0,
    matReqId: 0
  };

  function setStatus(el, text, cls = '') {
    if (!el) return;
    el.hidden = !text;
    el.className = 'cc0-estado' + (cls ? ' ' + cls : '');
    el.textContent = text || '';
  }

  function setTab(tab) {
    state.tab = tab;
    for (const b of tabButtons) {
      b.classList.toggle('activa', b.dataset.cc0Tab === tab);
    }
    pagModelos.hidden = tab !== 'modelos';
    pagMateriales.hidden = tab !== 'materiales';
    pagLocal.hidden = tab !== 'local';
    if (tab === 'modelos' && !state.modelsLoadedOnce) {
      loadModels();
    } else if (tab === 'materiales') {
      renderActiveMaterials();
      if (!state.materialsLoadedOnce) loadMaterials();
    } else if (tab === 'local') {
      renderLocalList();
    }
  }

  // Calcula un punto frente a la cámara (o alrededor del punto de órbita) sobre el terreno
  function computePlacementPoint(esc) {
    const half = (esc && esc.terreno && esc.terreno.tam ? esc.terreno.tam * 0.5 : 256) - 4;
    const clampCoord = v => Math.max(-half, Math.min(half, v));
    const cam = ctx.camara;
    const orb = ctx.orbita;
    let px = 0;
    let pz = 0;
    if (cam && orb && orb.target) {
      const dx = orb.target.x - cam.position.x;
      const dz = orb.target.z - cam.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.5 && dist <= 45) {
        px = orb.target.x;
        pz = orb.target.z;
      } else if (dist > 0.5) {
        const step = Math.min(18, Math.max(8, dist * 0.35));
        px = cam.position.x + (dx / dist) * step;
        pz = cam.position.z + (dz / dist) * step;
      } else {
        px = cam.position.x;
        pz = cam.position.z - 12;
      }
    }
    px = clampCoord(Math.round(px * 10) / 10);
    pz = clampCoord(Math.round(pz * 10) / 10);
    return { x: px, z: pz };
  }

  function placeAssetNow(spec) {
    const esc = getEsc();
    const escena = getEscena();
    if (!esc || !escena || !E) return;
    const pt = computePlacementPoint(esc);
    const targetHeight = Math.max(0, Number(spec.targetHeight) || 0);
    const escala = Math.max(0.1, Number(spec.escala) || 1);
    puntoDeshacer();
    const props = {
      source: spec.source === 'local' ? 'local' : 'polyhaven',
      assetId: String(spec.assetId || '').trim(),
      polyHavenId: spec.source === 'local' ? '' : String(spec.assetId || '').trim(),
      url: spec.url || '',
      resolution: spec.resolution || '1k',
      targetHeight,
      sombras: true
    };
    const el = E.crearElemento(esc, 'asset_cc0', pt.x, pt.z, props);
    el.nombre = spec.name || spec.assetId || 'Asset CC0';
    el.y = 0; // snapping automático al suelo (groundY)
    el.escala = escala;
    escena.actualizarElemento(el);
    if (typeof escena.reconstruirSDK === 'function') escena.reconstruirSDK();
    seleccionar(el.id);
    programarGuardado();
    renderPanel();
    dlg.close();
    aviso(`Colocado «${el.nombre}» en (${pt.x}, ${pt.z}) sobre el terreno. Muévelo, gíralo o bórralo como cualquier objeto.`);
  }

  function armClickPlacement(spec) {
    if (typeof ctx.activarColocarAssetCC0 !== 'function') {
      placeAssetNow(spec);
      return;
    }
    const targetHeight = Math.max(0, Number(spec.targetHeight) || 0);
    const escala = Math.max(0.1, Number(spec.escala) || 1);
    ctx.activarColocarAssetCC0({
      source: spec.source === 'local' ? 'local' : 'polyhaven',
      assetId: String(spec.assetId || '').trim(),
      polyHavenId: spec.source === 'local' ? '' : String(spec.assetId || '').trim(),
      url: spec.url || '',
      resolution: spec.resolution || '1k',
      targetHeight,
      sombras: true,
      _nombre: spec.name || spec.assetId || 'Asset CC0',
      _escala: escala
    });
    dlg.close();
    aviso(`Haz clic en el terreno para colocar «${spec.name || spec.assetId}» (snapping automático a groundY).`);
  }

  // --- Pestaña 1: Poly Haven 3D (Modelos) ---
  function selectModel(item) {
    state.selectedModel = item || null;
    for (const card of modGrid.querySelectorAll('.cc0-card')) {
      card.classList.toggle('sel', !!(item && card.dataset.id === item.id));
    }
    if (!item) {
      modSelBar.hidden = true;
      return;
    }
    modSelImg.src = item.thumbnail || getPolyHavenThumbnail(item.id, 256);
    modSelNom.textContent = item.name || item.id;
    modSelId.textContent = `${item.id} · 1K CC0`;
    inpModAltura.value = String(item.targetHeight || 1.2);
    inpModEscala.value = '1';
    modSelBar.hidden = false;
  }

  function renderModelGrid(items) {
    state.modItems = items;
    modGrid.innerHTML = '';
    if (!items.length) {
      modGrid.innerHTML = '<div class="ayuda" style="grid-column:1/-1;padding:10px 2px">No se encontraron modelos con ese filtro. Prueba otra palabra clave en inglés (ej. rock, barrel, lamp, tree).</div>';
      return;
    }
    const frag = document.createDocumentFragment();
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc0-card' + (state.selectedModel && state.selectedModel.id === item.id ? ' sel' : '');
      btn.dataset.id = item.id;
      const thumb = item.thumbnail || getPolyHavenThumbnail(item.id, 256);
      btn.innerHTML = `
        <div class="cc0-thumb-wrap">
          <img loading="lazy" src="${escapeHtml(thumb)}" alt="${escapeHtml(item.name || item.id)}">
          <span class="cc0-badge">1K CC0</span>
        </div>
        <div class="cc0-card-meta">
          <span class="cc0-card-nom" title="${escapeHtml(item.name || item.id)}">${escapeHtml(item.name || item.id)}</span>
          <span class="cc0-card-id">${escapeHtml(item.id)}</span>
        </div>
      `;
      btn.addEventListener('click', () => selectModel(item));
      frag.appendChild(btn);
    }
    modGrid.appendChild(frag);
  }

  async function loadModels() {
    const reqId = ++state.modReqId;
    const query = (inpModBuscar.value || '').trim();
    const cat = state.modCat;
    const curatedModels = CURATED_CC0_CATALOG.filter(it => it.type === 'model' && matchesFilter(it, query, cat, MODEL_FILTER_TERMS));
    renderModelGrid(curatedModels);
    setStatus(modEstado, 'Consultando catálogo en directo de Poly Haven (modelos 3D 1K CC0)…');

    try {
      const apiCat = ['rock', 'nature', 'lighting', 'props'].includes(cat) ? (cat === 'rock' ? 'nature' : cat) : '';
      const live = await assetRegistry.searchPolyHaven('models', { query, category: apiCat, limit: 120 });
      if (reqId !== state.modReqId) return;
      state.modelsLoadedOnce = true;
      const filteredLive = (live || []).filter(it => matchesFilter(it, query, cat, MODEL_FILTER_TERMS));
      const merged = mergeUniqueAssets(curatedModels, filteredLive, 72);
      renderModelGrid(merged);
      setStatus(modEstado, `${merged.length} modelo${merged.length === 1 ? '' : 's'} 3D CC0 disponibles (1K glTF · instanciado automático al repetir).`, 'ok');
    } catch {
      if (reqId !== state.modReqId) return;
      renderModelGrid(curatedModels);
      setStatus(modEstado, `Sin conexión con Poly Haven: mostrando ${curatedModels.length} modelos CC0 curados.`);
    }
  }

  // --- Pestaña 2: Poly Haven PBR (Materiales) ---
  function renderActiveMaterials() {
    const esc = getEsc();
    const mats = (esc && esc.ambiente && esc.ambiente.materialesCC0) || {};
    const labels = [
      ['terreno', 'Terreno'],
      ['acantilados', 'Acantilados'],
      ['edificios', 'Edificios / Murallas']
    ];
    matActivos.innerHTML = '';
    let any = false;
    for (const [key, label] of labels) {
      const entry = mats[key];
      if (!entry || !entry.polyHavenId) continue;
      any = true;
      const pill = document.createElement('div');
      pill.className = 'cc0-activo-item';
      pill.innerHTML = `<strong>${label}:</strong> <span>${escapeHtml(entry.polyHavenId)} (${escapeHtml((entry.resolution || '1k').toUpperCase())})</span>`;
      const btnReset = document.createElement('button');
      btnReset.type = 'button';
      btnReset.textContent = 'Restaurar';
      btnReset.addEventListener('click', () => applyPbrMaterial(key, null));
      pill.appendChild(btnReset);
      matActivos.appendChild(pill);
    }
    matActivos.hidden = !any;
  }

  function selectMaterial(item) {
    state.selectedMaterial = item || null;
    for (const card of matGrid.querySelectorAll('.cc0-card')) {
      card.classList.toggle('sel', !!(item && card.dataset.id === item.id));
    }
    if (!item) {
      matSelBar.hidden = true;
      return;
    }
    const resLabel = (selMatRes.value || '1k').toUpperCase();
    matSelImg.src = item.thumbnail || getPolyHavenThumbnail(item.id, 256);
    matSelNom.textContent = item.name || item.id;
    matSelId.textContent = `${item.id} · PBR Diffuse + Normal + Rough (${resLabel} CC0)`;
    matSelBar.hidden = false;
  }

  function renderMaterialGrid(items) {
    state.matItems = items;
    const resLabel = (selMatRes.value || '1k').toUpperCase();
    matGrid.innerHTML = '';
    if (!items.length) {
      matGrid.innerHTML = '<div class="ayuda" style="grid-column:1/-1;padding:10px 2px">No se encontraron materiales PBR con ese filtro.</div>';
      return;
    }
    const frag = document.createDocumentFragment();
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cc0-card' + (state.selectedMaterial && state.selectedMaterial.id === item.id ? ' sel' : '');
      btn.dataset.id = item.id;
      const thumb = item.thumbnail || getPolyHavenThumbnail(item.id, 256);
      btn.innerHTML = `
        <div class="cc0-thumb-wrap">
          <img loading="lazy" src="${escapeHtml(thumb)}" alt="${escapeHtml(item.name || item.id)}">
          <span class="cc0-badge">${escapeHtml(resLabel)} CC0</span>
        </div>
        <div class="cc0-card-meta">
          <span class="cc0-card-nom" title="${escapeHtml(item.name || item.id)}">${escapeHtml(item.name || item.id)}</span>
          <span class="cc0-card-id">${escapeHtml(item.id)}</span>
        </div>
      `;
      btn.addEventListener('click', () => selectMaterial(item));
      frag.appendChild(btn);
    }
    matGrid.appendChild(frag);
  }

  async function loadMaterials() {
    const reqId = ++state.matReqId;
    const query = (inpMatBuscar.value || '').trim();
    const cat = state.matCat;
    const curatedTex = mergeUniqueAssets(
      CURATED_CC0_CATALOG.filter(it => it.type === 'texture'),
      CURATED_EXTRA_TEXTURES,
      40
    ).filter(it => matchesFilter(it, query, cat, MATERIAL_FILTER_TERMS));
    renderMaterialGrid(curatedTex);
    setStatus(matEstado, 'Consultando texturas PBR en directo de Poly Haven…');

    try {
      const apiCat = ['stone', 'ground', 'wood'].includes(cat) ? cat : (cat === 'cobblestone' ? 'floor' : '');
      const live = await assetRegistry.searchPolyHaven('textures', { query, category: apiCat, limit: 120 });
      if (reqId !== state.matReqId) return;
      state.materialsLoadedOnce = true;
      const filteredLive = (live || []).filter(it => matchesFilter(it, query, cat, MATERIAL_FILTER_TERMS));
      const merged = mergeUniqueAssets(curatedTex, filteredLive, 72);
      renderMaterialGrid(merged);
      setStatus(matEstado, `${merged.length} material${merged.length === 1 ? '' : 'es'} PBR CC0 disponibles. Selecciona uno para aplicarlo al escenario.`, 'ok');
    } catch {
      if (reqId !== state.matReqId) return;
      renderMaterialGrid(curatedTex);
      setStatus(matEstado, `Sin conexión con Poly Haven: mostrando ${curatedTex.length} materiales PBR curados.`);
    }
  }

  async function applyPbrMaterial(destino, polyHavenId) {
    const escena = getEscena();
    if (!escena || typeof escena.aplicarMaterialCC0 !== 'function') return;
    const resolution = selMatRes.value === '2k' ? '2k' : '1k';
    const destLabel = { terreno: 'terreno', acantilados: 'acantilados', edificios: 'edificios y murallas' }[destino] || destino;

    puntoDeshacer();
    if (polyHavenId) {
      setStatus(matEstado, `Descargando mapas PBR (${resolution.toUpperCase()}) de «${polyHavenId}» y aplicando a ${destLabel}…`);
    } else {
      setStatus(matEstado, `Restaurando material original de ${destLabel}…`);
    }

    const res = await escena.aplicarMaterialCC0(destino, polyHavenId, { resolution });
    if (res && res.ok) {
      programarGuardado();
      renderActiveMaterials();
      renderPanel();
      const msg = polyHavenId
        ? `Material PBR «${polyHavenId}» (${resolution.toUpperCase()}) aplicado a ${destLabel} y guardado en el escenario.`
        : `Material original de ${destLabel} restaurado.`;
      setStatus(matEstado, msg, 'ok');
      aviso(msg);
    } else if (!res || !res.stale) {
      const errMsg = (res && res.error) || `No se pudo aplicar el material PBR a ${destLabel}.`;
      setStatus(matEstado, errMsg, 'err');
    }
  }

  // --- Pestaña 3: Local (.glb) ---
  function renderLocalList() {
    const locals = assetRegistry.getCatalog({ type: 'model', source: 'local' }).filter(m => !modeloDeColeccion(m.id)); // las colecciones salen en «Elegir modelo»
    localLista.innerHTML = '';
    if (!locals.length) {
      localLista.innerHTML = '<div class="ayuda" style="padding:8px 2px">Todavía no has importado ningún archivo <code>.glb</code> en esta sesión. Arrastra archivos arriba o pulsa «Importar .glb desde mi equipo».</div>';
      return;
    }
    const frag = document.createDocumentFragment();
    for (const item of locals) {
      const row = document.createElement('div');
      row.className = 'cc0-local-item';
      const meta = item.sizeBytes ? `${formatBytes(item.sizeBytes)} · normalizeAsset() automático` : 'Modelo local (.glb) · normalizeAsset() automático';
      row.innerHTML = `
        <div class="cc0-local-item-info">
          <span class="cc0-local-item-nom">🧊 ${escapeHtml(item.name || item.id)}</span>
          <span class="cc0-local-item-meta">${escapeHtml(meta)}</span>
        </div>
        <div class="cc0-local-item-btns"></div>
      `;
      const btns = row.querySelector('.cc0-local-item-btns');
      const getHeight = () => Math.max(0, Number(inpLocalAltura.value) || 0);
      const getScale = () => Math.max(0.1, Number(inpLocalEscala.value) || 1);

      const bPlace = document.createElement('button');
      bPlace.type = 'button';
      bPlace.className = 'primario';
      bPlace.textContent = '📍 Colocar en escena';
      bPlace.addEventListener('click', () => placeAssetNow({
        source: 'local',
        assetId: item.id,
        url: item.url,
        name: item.name,
        targetHeight: getHeight(),
        escala: getScale()
      }));

      const bClick = document.createElement('button');
      bClick.type = 'button';
      bClick.textContent = '🖱 Colocar con clic';
      bClick.addEventListener('click', () => armClickPlacement({
        source: 'local',
        assetId: item.id,
        url: item.url,
        name: item.name,
        targetHeight: getHeight(),
        escala: getScale()
      }));

      btns.appendChild(bPlace);
      btns.appendChild(bClick);
      frag.appendChild(row);
    }
    localLista.appendChild(frag);
  }

  function importLocalFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => /\.(glb|gltf)$/i.test(f.name || ''));
    if (!files.length) {
      setStatus(localEstado, 'Selecciona uno o más archivos .glb o .gltf válidos.', 'err');
      return;
    }
    let added = 0;
    for (const f of files) {
      const entry = assetRegistry.registerLocalFile(f);
      if (entry) {
        entry.sizeBytes = f.size || 0;
        added++;
      }
    }
    renderLocalList();
    setStatus(localEstado, `${added} modelo${added === 1 ? '' : 's'} .glb registrado${added === 1 ? '' : 's'} en la sesión. Pulsa «Colocar en escena» o «Colocar con clic».`, 'ok');
  }

  // --- Eventos ---
  btnOpen.addEventListener('click', () => {
    renderActiveMaterials();
    renderLocalList();
    if (!dlg.open) dlg.showModal();
    if (state.tab === 'modelos' && !state.modelsLoadedOnce) loadModels();
    if (state.tab === 'materiales' && !state.materialsLoadedOnce) loadMaterials();
  });

  $('cc0-cerrar-x').addEventListener('click', () => dlg.close());
  $('cc0-cerrar-ir').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });

  for (const b of tabButtons) {
    b.addEventListener('click', () => setTab(b.dataset.cc0Tab));
  }

  let modDebounce = null;
  inpModBuscar.addEventListener('input', () => {
    clearTimeout(modDebounce);
    modDebounce = setTimeout(loadModels, 240);
  });
  chipsMod.addEventListener('click', ev => {
    const btn = ev.target.closest('[data-cat]');
    if (!btn) return;
    state.modCat = btn.dataset.cat || '';
    for (const c of chipsMod.querySelectorAll('.cc0-chip')) c.classList.toggle('activa', c === btn);
    loadModels();
  });

  btnModColocarYa.addEventListener('click', () => {
    if (!state.selectedModel) return;
    placeAssetNow({
      source: 'polyhaven',
      assetId: state.selectedModel.id,
      name: state.selectedModel.name,
      resolution: '1k',
      targetHeight: Number(inpModAltura.value) || 0,
      escala: Number(inpModEscala.value) || 1
    });
  });

  btnModColocarClic.addEventListener('click', () => {
    if (!state.selectedModel) return;
    armClickPlacement({
      source: 'polyhaven',
      assetId: state.selectedModel.id,
      name: state.selectedModel.name,
      resolution: '1k',
      targetHeight: Number(inpModAltura.value) || 0,
      escala: Number(inpModEscala.value) || 1
    });
  });

  let matDebounce = null;
  inpMatBuscar.addEventListener('input', () => {
    clearTimeout(matDebounce);
    matDebounce = setTimeout(loadMaterials, 240);
  });
  selMatRes.addEventListener('change', () => {
    renderMaterialGrid(state.matItems);
    if (state.selectedMaterial) selectMaterial(state.selectedMaterial);
  });
  chipsMat.addEventListener('click', ev => {
    const btn = ev.target.closest('[data-cat]');
    if (!btn) return;
    state.matCat = btn.dataset.cat || '';
    for (const c of chipsMat.querySelectorAll('.cc0-chip')) c.classList.toggle('activa', c === btn);
    loadMaterials();
  });

  for (const btn of dlg.querySelectorAll('[data-cc0-dest]')) {
    btn.addEventListener('click', () => {
      if (!state.selectedMaterial) return;
      applyPbrMaterial(btn.dataset.cc0Dest, state.selectedMaterial.id);
    });
  }

  btnLocalImport.addEventListener('click', () => {
    inpLocalFile.value = '';
    inpLocalFile.click();
  });
  inpLocalFile.addEventListener('change', () => {
    if (inpLocalFile.files && inpLocalFile.files.length) importLocalFiles(inpLocalFile.files);
  });
  localDrop.addEventListener('dragover', ev => {
    ev.preventDefault();
    localDrop.classList.add('arrastrando');
  });
  localDrop.addEventListener('dragleave', () => localDrop.classList.remove('arrastrando'));
  localDrop.addEventListener('drop', ev => {
    ev.preventDefault();
    localDrop.classList.remove('arrastrando');
    if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) {
      importLocalFiles(ev.dataTransfer.files);
    }
  });

  btnDecorar.addEventListener('click', () => {
    const esc = getEsc();
    const escena = getEscena();
    if (!esc || !escena) return;
    puntoDeshacer();
    const res = decorateVillagesAndCamps(E, esc, escena, { maxTotal: 36 });
    if (res.added > 0) {
      programarGuardado();
      renderPanel();
      const msg = `Decoración CC0 completada: +${res.added} props instanciados alrededor de ${res.anchors} aldea(s)/campamento(s) (total ${res.totalDecor}).`;
      if (footEstado) footEstado.textContent = msg;
      aviso(msg);
    } else {
      const msg = res.reason || 'No se añadieron props decorativos.';
      if (footEstado) footEstado.textContent = msg;
      aviso(msg);
    }
  });

  return {
    open: (tab) => {
      if (tab) setTab(tab);
      renderActiveMaterials();
      renderLocalList();
      if (!dlg.open) dlg.showModal();
    },
    refresh: () => {
      renderActiveMaterials();
      renderLocalList();
    }
  };
}
