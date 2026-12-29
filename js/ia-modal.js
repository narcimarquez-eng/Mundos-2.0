// Modal "✨ Generar con IA": copia el prompt para cualquier chat de IA, y carga aquí el JSON que devuelva.
// Solo habla con window.WorldAPI: no llama a ningún servicio ni necesita claves.

const EJEMPLOS_RAPIDOS = [
  'Valle Pandora al atardecer con un arco natural de roca cubierto de musgo, una fuente antigua en el centro, cascada cayendo del acantilado norte y sendero de tierra rodeado de vegetación.',
  'Aldea medieval acogedora con molino de viento en una colina al este, cascada en el acantilado norte, fuente en la plaza central, portal antiguo en el bosque oeste y caminos empedrados conectando todo.',
  'Santuario nocturno místico con portal arcano central, círculo de tótems y ruinas antiguas alrededor, cielo estrellado brumoso y caminos de piedra iluminando el acceso.'
];

const VIEW_LABELS = {
  hero: 'Hero (plano bajo)',
  aerial: 'Aérea (45°)',
  walk_start: 'A pie (1.7 m)'
};

function extractBalancedJson(txt) {
  const start = txt.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < txt.length; i++) {
    const ch = txt[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return txt.slice(start, i + 1);
    }
  }
  const last = txt.lastIndexOf('}');
  return last > start ? txt.slice(start, last + 1) : null;
}

export function cleanPastedJson(raw) {
  let txt = String(raw || '').replace(/^\uFEFF/, '').trim();
  if (!txt) throw new Error('Pega primero un JSON de Blueprint o Patch.');
  // Elimina comillas tipográficas si vienen de un chat o documento
  txt = txt.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
  // Extrae el contenido si viene envuelto en ```json ... ``` o ``` ... ```
  const fence = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) txt = fence[1].trim();
  const tryParse = (s) => {
    try { return JSON.parse(s); } catch (_) { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')); }
  };
  try {
    return tryParse(txt);
  } catch (e) {
    const extracted = extractBalancedJson(txt);
    if (extracted) {
      try { return tryParse(extracted); } catch (e2) {
        throw new Error(`JSON no válido: ${e2.message} · Inicio: ${txt.slice(0, 200)}`);
      }
    }
    throw new Error(`JSON no válido: ${e.message} · Inicio: ${txt.slice(0, 200)}`);
  }
}

export function buildBridgePrompt(schema, descripcion = '') {
  return [
    'Actúa como un director de arte y diseñador de niveles 3D para mi motor de mundos abiertos (window.WorldAPI).',
    'Responde ÚNICAMENTE con un objeto JSON válido (sin texto antes ni después) que siga estrictamente este esquema:',
    '',
    '```json',
    JSON.stringify(schema, null, 2),
    '```',
    '',
    'Reglas importantes:',
    '- Usa solo valores válidos de biome, skyboxPreset, rockStyle, terrain.preset y pois[].type del esquema.',
    '- Coloca entre 4 y 8 POIs con ids únicos y zonas relativas (center, north_cliff, south_meadow, east_hill, west_grove, near:<id>).',
    '- Conecta los POIs principales con paths (dirt o cobblestone). Los ríos son paths de style river con points de la parte alta a la baja.',
    '- El motor tiene opciones realistas; úsalas cuando encajen con la descripción, siguiendo las condiciones del esquema: water.ocean (mar con oleaje), realistic: true en lake, en waterfall (un solo salto) y en paths de style river (pendiente suave), atmosphere.realisticWeather (lluvia, nieve o tormenta) y skyboxPreset volumetric_clouds.',
    '- Para enriquecer el paisaje usa también garden, flower_meadow, outcrop y structure (vallas, muros, puentes, jardín; elige kind del esquema).',
    '- outcrop tiene formas para cada paisaje (form, ver outcropForms): sea_stack (farallones dentro del mar, junto a la costa), columns y causeway (basalto: volcán, costas y orillas), tor (bloques de granito en cimas y páramos) y mesa (desierto). Pon de 3 a 6 por mapa, con size distinto en cada una.',
    '- Si piden una mazmorra, cripta o subterráneo grande usa type "dungeon" (rooms, floors, style, roomSize; cathedrals: 1 si piden algo grandioso, imperial o tipo catedral); cave es solo una cueva corta en un acantilado.',
    '- Las opciones de cada POI están en poiProps y los árboles en treeSpecies: elige species según el lugar (forest: radius en m, density 0..1, undergrowth) en vez de dejar todo en mixto. No inventes claves ni valores.',
    '- Ajusta la vegetación a la descripción: grassDensity y grassHeight (short = césped, tall = pradera salvaje), wildPlants (flores, helechos y gramíneas) y shrubs (arbustos en laderas, bosques y prados: bajo en sitios abiertos o cuidados, alto en monte salvaje, 0 si no pega) y groundDetail (calvas de tierra y hojas caídas: alto en bosques viejos y suelos gastados, bajo en jardines). Salen solos: no los pongas uno a uno.',
    '- Para que el terreno parezca natural pon terrain.undulation entre 0.6 y 1.2 (lomas suaves; calm para las explanadas que deban seguir llanas) y deja que los caminos se fundan con el suelo: blend 0.8 en sendas y calzadas viejas, 0.2 en calles cuidadas.',
    '- Elige el style de cada path por su aspecto (ver esquema) y une bien las aguas: un río acaba dentro del mar, de un lago o sobre otro río.',
    '- Da vida al mundo con animales: wildlife (true o 0..1) los reparte solos según el bioma; para un sitio concreto usa POIs type "wildlife" con species (deer, fox, wolf, rabbit, sheep, horse… ver esquema) y count.',
    '- Para precisión usa pos en metros (origen en el centro, x al este, z al sur) también en terrain.zones, y paint para claros, playas y flores.',
    '- En la costa: lighthouse (faro que alumbra de noche: en un cabo o una punta, height 7 a 34, stripes red | blue | black | none) y boat (style rowboat | sailboat | furled; color): en el agua flota y en la arena queda varada. fishing_cove monta la cala entera.',
    '- stained_glass es una vidriera gótica que tiñe el suelo con la luz del sol (style window | triple | rose, una fachada con rosetón y puerta; height 3 a 24; ruined: true en ruinas): para ruinas de una abadía, un templo o un pueblo de vidrieros. atmosphere.color cambia el color de todo el mundo: 0 blanco y negro, 0.5 apagado, 1 normal, 1.3 de cuento.',
    '- Dibuja el relieve con zonas de points: ridge (cresta), valley y coast (con sea y water). Coloca con relativeTo/front/left/faceTo, repite con place (faroles, casas o vallas along un path, corros around, grid) y usa type "set" (farmstead, market_square, camp, pier, fishing_cove, ruined_sanctuary, garden_retreat) para rincones completos.',
    '- Un pueblo es un solo POI village_cluster: no lo montes con casas sueltas. Traduce la descripción a sus props (style, size, form, walls, fences, gardens, paving, buildings, maxFloors, festive, magic, plaza, wallStyle, moat, castle, stream, church, avenue, richSides… ver village en el esquema), y si un path entra en un pueblo amurallado pon roadGates: true. Un castillo o fuerte sin pueblo es también un village_cluster, con form: "fortress". Para que un pueblo quede bonito, añade stream (arroyo o canal con puentes; no con moat), church: "auto", avenue y richSides: true.',
    '- Asegúrate de que el centro del mapa tenga buena luz solar (salvo que pida noche).',
    '',
    descripcion.trim() ? 'EL MUNDO QUE QUIERO:' : 'DESCRIBE AQUÍ EL MUNDO QUE QUIERES:',
    descripcion.trim()
  ].join('\n');
}

export function buildReviewBridgePrompt(blueprint, report) {
  return [
    'Te adjunto las 3 capturas reales (hero, aerial, walk_start) de mi mundo 3D junto con el Blueprint actual y el informe espacial.',
    'Por favor, analiza composición, luz, sombras, posibles obstáculos frente a la cámara, coherencia de niebla/skybox y cualquier warning.',
    'Devuélveme ÚNICAMENTE un JSON de retoque compatible con WorldAPI.patch(partialJson) (sin regenerar el terreno completo) y 2-3 líneas explicando qué corriges. Si incluyes paths, envía la lista completa: sustituye a la anterior.',
    'Cada warning trae at [x, z] y, si tiene arreglo automático, fix: un parche ya listo que puedes copiar en tu respuesta.',
    'El informe trae terrainSurvey: el mapa de alturas en metros (x al este, z al sur, origen en el centro). Úsalo para dar pos exactas, retocar relieve con terrainZones y pintar suelo o vegetación con paint.',
    'La vegetación también se retoca con el parche: grassDensity, grassHeight, wildPlants, groundDetail (calvas de tierra y hojas caídas) y shrubs (arbustos; bájalo si tapan la vista o algo importante). Si un camino parece una cinta pegada al suelo, súbele blend (0..1) con updatePaths. terrain.undulation (lomas suaves) solo se aplica al generar el mundo, no con un parche.',
    'Opciones realistas que puedes activar o quitar si mejoran la escena: realistic en POIs lake y waterfall (un solo salto) y en paths de style river; atmosphere.realisticWeather con lluvia, nieve o tormenta; skyboxPreset volumetric_clouds.',
    '',
    'BLUEPRINT ACTUAL:',
    '```json',
    JSON.stringify(blueprint || {}, null, 2),
    '```',
    '',
    'INFORME ESPACIAL (WorldAPI.getSceneReport):',
    '```json',
    JSON.stringify(report || {}, null, 2),
    '```'
  ].join('\n');
}

// Medidas para que la IA retoque con coordenadas reales (si fallan, la mejora sigue sin ellas)
function medidasTerreno(api) {
  try { return { terrainSurvey: api.surveyTerrain({ cells: 20 }) }; } catch (_) { return {}; }
}

async function copiarTexto(texto) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch (_) {
      // Fallback para contextos de iframe restringidos
    }
  }
  const ta = document.createElement('textarea');
  ta.value = texto;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  ta.style.pointerEvents = 'none';
  (document.querySelector('dialog[open]') || document.body).appendChild(ta); // fuera de la ventana abierta no se puede seleccionar
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
  ta.remove();
  return ok;
}

function descargarDataUrl(dataUrl, nombreArchivo) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function initModalIA({ aviso } = {}) {
  const btnAbrir = document.getElementById('btn-ia');
  const dlg = document.getElementById('dlg-ia');
  if (!btnAbrir || !dlg) return null;

  const $ = id => document.getElementById(id);
  const notificar = (txt) => { if (typeof aviso === 'function') aviso(txt); };

  // Referencias DOM
  const inpDesc = $('ia-desc');
  const detJson = $('ia-det-json');
  const preJson = $('ia-json-pre');
  const btnCopiarPrompt = $('ia-copiar-prompt');
  const inpJsonPegar = $('ia-json-pegar');
  const btnCargarBp = $('ia-cargar-bp');
  const btnAplicarPatch = $('ia-aplicar-patch');
  const boxEstadoPuente = $('ia-estado-puente');
  const btnCapturar3 = $('ia-capturar-3');
  const btnCopiarInforme = $('ia-copiar-informe');
  const galPuente = $('ia-galeria-puente');
  const boxWarningsPuente = $('ia-warnings-puente');

  const btnCerrarTop = $('ia-cerrar-x');
  const btnCerrarIr = $('ia-cerrar-ir');

  // Estado local del modal
  let busy = false;
  let lastReport = null;

  function getAPI() {
    if (!window.WorldAPI) {
      throw new Error('window.WorldAPI no está inicializado todavía.');
    }
    return window.WorldAPI;
  }

  function setEstadoPuente(msg, tipo) {
    if (!msg) {
      boxEstadoPuente.hidden = true;
      boxEstadoPuente.textContent = '';
      boxEstadoPuente.className = 'ia-estado';
      return;
    }
    boxEstadoPuente.hidden = false;
    boxEstadoPuente.textContent = msg;
    boxEstadoPuente.className = 'ia-estado' + (tipo ? ' ' + tipo : '');
  }

  function setBusy(on) {
    busy = !!on;
    btnCargarBp.disabled = busy;
    btnAplicarPatch.disabled = busy;
    btnCapturar3.disabled = busy;
    btnCopiarPrompt.disabled = busy;
    btnCopiarInforme.disabled = busy;
  }

  function renderWarnings(container, report) {
    container.innerHTML = '';
    if (!report) {
      container.hidden = true;
      return;
    }
    container.hidden = false;
    const warnings = Array.isArray(report.warnings) ? report.warnings : [];
    const stats = report.stats || {};
    const head = document.createElement('div');
    head.className = 'ia-rep-resumen';
    const fpsTxt = stats.avgFps != null ? ` · ~${stats.avgFps} FPS` : '';
    const trisTxt = stats.triangles ? ` · ${stats.triangles.toLocaleString('es-ES')} tris` : '';
    head.textContent = `POIs: ${stats.poisCount ?? (report.pois ? report.pois.length : 0)} · Caminos: ${stats.pathsCount ?? 0}${trisTxt}${fpsTxt}`;
    container.appendChild(head);

    if (!warnings.length) {
      const ok = document.createElement('div');
      ok.className = 'ia-warn-ok';
      ok.textContent = '✓ Sin advertencias espaciales detectadas';
      container.appendChild(ok);
      return;
    }
    const ul = document.createElement('ul');
    ul.className = 'ia-warn-lista';
    for (const w of warnings) {
      const li = document.createElement('li');
      li.className = w.severity === 'error' ? 'err' : 'warn';
      li.textContent = `[${w.code || 'AVISO'}] ${w.message || ''}`;
      if (w.fix) { // arreglo propuesto por la revisión (js/world-revision.js)
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'ia-warn-fix'; b.textContent = 'Arreglar';
        b.addEventListener('click', () => { const r = window.WorldAPI.patch(w.fix); if (r.ok) renderWarnings(container, r.report); else b.textContent = r.error; });
        li.append(' ', b);
      }
      ul.appendChild(li);
    }
    container.appendChild(ul);
  }

  function renderGaleria(container, views, conDescarga) {
    container.innerHTML = '';
    if (!views || !views.length) {
      container.hidden = true;
      return;
    }
    container.hidden = false;
    for (const v of views) {
      const card = document.createElement('div');
      card.className = 'ia-vista-card';

      const img = document.createElement('img');
      img.src = v.dataUrl;
      img.alt = VIEW_LABELS[v.preset] || v.preset;
      img.title = 'Clic para enfocar esta cámara en el editor';
      img.addEventListener('click', () => {
        try { getAPI().setCamera(v.preset); } catch (_) { /* noop */ }
      });

      const pie = document.createElement('div');
      pie.className = 'ia-vista-pie';
      const lbl = document.createElement('span');
      lbl.textContent = VIEW_LABELS[v.preset] || v.preset;
      pie.appendChild(lbl);

      if (conDescarga) {
        const btnDl = document.createElement('button');
        btnDl.type = 'button';
        btnDl.className = 'ia-btn-mini';
        btnDl.textContent = '⬇ JPG';
        btnDl.title = `Descargar vista ${v.preset} en JPG`;
        btnDl.addEventListener('click', () => {
          const slug = (lastReport && lastReport.scenario && lastReport.scenario.name
            ? lastReport.scenario.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
            : 'mundo') || 'mundo';
          descargarDataUrl(v.dataUrl, `${slug}-${v.preset}.jpg`);
        });
        pie.appendChild(btnDl);
      }

      card.append(img, pie);
      container.appendChild(card);
    }
  }

  function actualizarJsonPre(bp) {
    if (!bp) {
      detJson.hidden = true;
      preJson.textContent = '';
      return;
    }
    detJson.hidden = false;
    preJson.textContent = JSON.stringify(bp, null, 2);
  }

  // --- Ejemplos ---
  dlg.querySelectorAll('[data-ia-chip]').forEach(chip => {
    chip.addEventListener('click', () => {
      const idx = Number(chip.dataset.iaChip);
      inpDesc.value = EJEMPLOS_RAPIDOS[idx] || chip.textContent.trim();
      inpDesc.focus();
    });
  });

  btnCopiarPrompt.addEventListener('click', async () => {
    try {
      const api = getAPI();
      const prompt = buildBridgePrompt(api.getBlueprintSchema(), inpDesc.value);
      const ok = await copiarTexto(prompt);
      setEstadoPuente(ok ? (inpDesc.value.trim() ? '✓ Prompt copiado con tu descripción. Pégalo en tu chat de IA y trae aquí el JSON que te devuelva.' : '✓ Prompt copiado. Pégalo en tu chat de IA y añade tu descripción al final.') : 'No se pudo copiar automáticamente; revisa permisos del portapapeles.', ok ? 'ok' : 'err');
      if (ok) notificar('📋 Prompt + esquema copiado');
    } catch (err) {
      setEstadoPuente(err.message, 'err');
    }
  });

  btnCargarBp.addEventListener('click', () => {
    if (busy) return;
    try {
      const json = cleanPastedJson(inpJsonPegar.value);
      const api = getAPI();
      const res = api.loadBlueprint(json);
      if (!res.ok) {
        setEstadoPuente('Error al cargar Blueprint: ' + (res.error || 'formato inválido'), 'err');
        return;
      }
      lastReport = res.report || api.getSceneReport();
      actualizarJsonPre(api.getCurrentBlueprint());
      renderWarnings(boxWarningsPuente, lastReport);
      setEstadoPuente(`✓ Blueprint cargado: "${lastReport.scenario ? lastReport.scenario.name : 'Mundo'}" (${lastReport.pois ? lastReport.pois.length : 0} POIs).`, 'ok');
      notificar('🌍 Blueprint cargado en el editor');
    } catch (err) {
      setEstadoPuente(err && err.message ? err.message : String(err), 'err');
    }
  });

  btnAplicarPatch.addEventListener('click', () => {
    if (busy) return;
    try {
      const parsed = cleanPastedJson(inpJsonPegar.value);
      const patchObj = parsed && typeof parsed.patch === 'object' && !Array.isArray(parsed.patch) ? parsed.patch : parsed;
      const api = getAPI();
      const res = api.patch(patchObj);
      if (!res.ok) {
        setEstadoPuente('Error al aplicar Patch: ' + (res.error || 'formato inválido'), 'err');
        return;
      }
      lastReport = res.report || api.getSceneReport();
      actualizarJsonPre(api.getCurrentBlueprint());
      renderWarnings(boxWarningsPuente, lastReport);
      const notes = parsed && typeof parsed.notes === 'string' ? ` · ${parsed.notes}` : '';
      setEstadoPuente(`✓ Patch aplicado sin regenerar el terreno${notes}`, 'ok');
      notificar('🎨 Patch aplicado al mundo');
    } catch (err) {
      setEstadoPuente(err && err.message ? err.message : String(err), 'err');
    }
  });

  btnCapturar3.addEventListener('click', async () => {
    if (busy) return;
    setBusy(true);
    setEstadoPuente('Capturando 3 vistas (hero, aérea y a pie)…', 'cargando');
    try {
      const api = getAPI();
      lastReport = api.getSceneReport();
      renderWarnings(boxWarningsPuente, lastReport);
      const views = await api.captureViews(['hero', 'aerial', 'walk_start'], { width: 1024, height: 576, quality: 0.85 });
      renderGaleria(galPuente, views, true);
      setEstadoPuente('✓ 3 vistas capturadas. Descárgalas en JPG o copia el informe para pedir retoques en el chat.', 'ok');
    } catch (err) {
      setEstadoPuente('Error al capturar vistas: ' + (err && err.message ? err.message : String(err)), 'err');
    } finally {
      setBusy(false);
    }
  });

  btnCopiarInforme.addEventListener('click', async () => {
    try {
      const api = getAPI();
      const bp = api.getCurrentBlueprint();
      const rep = api.getSceneReport();
      const txt = buildReviewBridgePrompt(bp, Object.assign({}, rep, medidasTerreno(api)));
      const ok = await copiarTexto(txt);
      setEstadoPuente(ok ? '✓ Informe espacial + JSON actual copiado. Súbelo junto con los JPG a tu chat de IA para pedir un Patch.' : 'No se pudo copiar al portapapeles.', ok ? 'ok' : 'err');
      if (ok) notificar('📋 Informe + JSON copiado');
    } catch (err) {
      setEstadoPuente(err.message, 'err');
    }
  });

  // --- Abrir / cerrar modal ---
  btnAbrir.addEventListener('click', () => {
    try {
      const api = getAPI();
      const rep = api.getSceneReport();
      if (rep && !rep.error) lastReport = rep;
      const curBp = api.getCurrentBlueprint();
      if (curBp) actualizarJsonPre(curBp);
    } catch (_) { /* noop */ }
    dlg.showModal();
  });

  const cerrarModal = () => {
    if (dlg.open) dlg.close();
  };
  btnCerrarTop.addEventListener('click', cerrarModal);
  btnCerrarIr.addEventListener('click', cerrarModal);

  return {
    abrir: () => btnAbrir.click(),
    cerrar: cerrarModal
  };
}
