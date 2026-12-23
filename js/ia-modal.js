// Modal "✨ Generar con IA" (Pestaña 1: Automático API Gemini · Pestaña 2: Puente JSON 0 €)
// Se comunica EXCLUSIVAMENTE con window.WorldAPI y las rutas /api/ai/* del servidor.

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

function getAiEndpoint(path) {
  const base = typeof window !== 'undefined' && typeof window.WORLD_AI_API_BASE === 'string'
    ? window.WORLD_AI_API_BASE.trim().replace(/\/+$/, '')
    : '';
  return base ? `${base}/${path.replace(/^\/+/, '')}` : `./${path.replace(/^\/+/, '')}`;
}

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

export async function parseApiResponse(res) {
  const rawText = await res.text();
  try {
    const data = JSON.parse(rawText);
    return { parsed: true, data, rawText };
  } catch (parseErr) {
    const snippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 200);
    return {
      parsed: false,
      rawText,
      data: {
        ok: false,
        code: 'NON_JSON_RESPONSE',
        upstreamStatus: res.status,
        error: `La respuesta del servidor no es JSON válido (${parseErr.message}).`,
        rawSnippet: snippet || '(cuerpo vacío)'
      }
    };
  }
}

export function formatApiError(res, data) {
  const httpCode = (data && data.upstreamStatus) || (res && res.status) || 0;
  const codeTag = data && data.code ? ` · ${data.code}` : '';
  const modelTag = data && data.model ? ` · ${data.model}` : '';
  const header = httpCode ? `[HTTP ${httpCode}${codeTag}${modelTag}] ` : (codeTag ? `[${data.code}${modelTag}] ` : '');
  const mainMsg = (data && data.error) || `Error al comunicarse con Gemini (HTTP ${httpCode || '?'}).`;
  const lines = [header + mainMsg];
  if (data && data.details && data.details !== mainMsg) {
    lines.push(`Detalle real: ${String(data.details).slice(0, 300)}`);
  }
  if (data && data.rawSnippet) {
    lines.push(`Respuesta recibida (primeros 200 caracteres): ${String(data.rawSnippet).slice(0, 200)}`);
  }
  return lines.join('\n');
}

export function buildGeminiBridgePrompt(schema) {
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
    '- El motor tiene opciones realistas; úsalas cuando encajen con la descripción, siguiendo las condiciones del esquema: water.ocean (mar con oleaje), realistic: true en lake, en waterfall (pared casi vertical) y en paths de style river (pendiente suave), atmosphere.realisticWeather (lluvia, nieve o tormenta) y skyboxPreset volumetric_clouds.',
    '- Para enriquecer el paisaje usa también garden, flower_meadow, outcrop y structure (vallas, muros, puentes, jardín; elige kind del esquema).',
    '- Si piden una mazmorra, cripta o subterráneo grande usa type "dungeon" (rooms, floors, style, roomSize; cathedrals: 1 si piden algo grandioso, imperial o tipo catedral); cave es solo una cueva corta en un acantilado.',
    '- Da vida al mundo con animales: wildlife (true o 0..1) los reparte solos según el bioma; para un sitio concreto usa POIs type "wildlife" con species (deer, fox, wolf, rabbit, sheep, horse… ver esquema) y count.',
    '- Para precisión usa pos en metros (origen en el centro, x al este, z al sur) también en terrain.zones, y paint para claros, playas y flores.',
    '- Dibuja el relieve con zonas de points: ridge (cresta), valley y coast (con sea y water). Coloca con relativeTo/front/left/faceTo, repite con place (faroles, casas o vallas along un path, corros around, grid) y usa type "set" (farmstead, market_square, camp, pier, ruined_sanctuary, garden_retreat) para rincones completos.',
    '- Asegúrate de que el centro del mapa tenga buena luz solar (salvo que pida noche).',
    '',
    'DESCRIBE AQUÍ EL MUNDO QUE QUIERES:',
    ''
  ].join('\n');
}

export function buildReviewBridgePrompt(blueprint, report) {
  return [
    'Te adjunto las 3 capturas reales (hero, aerial, walk_start) de mi mundo 3D junto con el Blueprint actual y el informe espacial.',
    'Por favor, analiza composición, luz, sombras, posibles obstáculos frente a la cámara, coherencia de niebla/skybox y cualquier warning.',
    'Devuélveme ÚNICAMENTE un JSON de retoque compatible con WorldAPI.patch(partialJson) (sin regenerar el terreno completo) y 2-3 líneas explicando qué corriges. Si incluyes paths, envía la lista completa: sustituye a la anterior.',
    'Cada warning trae at [x, z] y, si tiene arreglo automático, fix: un parche ya listo que puedes copiar en tu respuesta.',
    'El informe trae terrainSurvey: el mapa de alturas en metros (x al este, z al sur, origen en el centro). Úsalo para dar pos exactas, retocar relieve con terrainZones y pintar suelo o vegetación con paint.',
    'Opciones realistas que puedes activar o quitar si mejoran la escena: realistic en POIs lake y waterfall (pared casi vertical) y en paths de style river; atmosphere.realisticWeather con lluvia, nieve o tormenta; skyboxPreset volumetric_clouds.',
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
function planoCenital(api) {
  try { return [api.captureMap({ width: 1024, format: 'image/jpeg' })]; } catch (_) { return []; }
}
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
  document.body.appendChild(ta);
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
  const tabBtns = Array.from(dlg.querySelectorAll('[data-ia-tab]'));
  const pagAuto = $('ia-pag-auto');
  const pagPuente = $('ia-pag-puente');

  // Pestaña 1: Automático
  const inpDesc = $('ia-desc');
  const selModelo = $('ia-modelo');
  const btnGenerar = $('ia-btn-generar');
  const btnMejorar = $('ia-btn-mejorar');
  const btnDeshacer = $('ia-btn-deshacer');
  const boxEstado = $('ia-estado');
  const boxError = $('ia-error');
  const txtError = $('ia-error-txt');
  const btnIrPuente = $('ia-ir-puente');
  const boxNotas = $('ia-notas');
  const galAuto = $('ia-galeria-auto');
  const boxWarnings = $('ia-warnings');
  const detJson = $('ia-det-json');
  const preJson = $('ia-json-pre');

  // Pestaña 2: Puente JSON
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
  let lastGeneratedBlueprint = null; // Blueprint completo antes de auto-mejorar (para Deshacer)
  let previousBlueprintBeforeImprove = null;
  let lastAutoViews = [];
  let lastBridgeViews = [];
  let lastReport = null;

  function getAPI() {
    if (!window.WorldAPI) {
      throw new Error('window.WorldAPI no está inicializado todavía.');
    }
    return window.WorldAPI;
  }

  function activarTab(tabId) {
    for (const b of tabBtns) {
      b.classList.toggle('activa', b.dataset.iaTab === tabId);
    }
    pagAuto.hidden = tabId !== 'auto';
    pagPuente.hidden = tabId !== 'puente';
  }

  function setEstadoAuto(msg, loading) {
    if (!msg) {
      boxEstado.hidden = true;
      boxEstado.textContent = '';
      boxEstado.classList.remove('cargando');
      return;
    }
    boxEstado.hidden = false;
    boxEstado.textContent = msg;
    boxEstado.classList.toggle('cargando', !!loading);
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

  function mostrarErrorAuto(msg, sugerirPuente) {
    if (!msg) {
      boxError.hidden = true;
      txtError.textContent = '';
      return;
    }
    boxError.hidden = false;
    txtError.textContent = msg;
    btnIrPuente.hidden = !sugerirPuente;
  }

  function setBusy(on) {
    busy = !!on;
    btnGenerar.disabled = busy;
    btnMejorar.disabled = busy || !lastAutoViews.length;
    btnDeshacer.disabled = busy || !previousBlueprintBeforeImprove;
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

  // --- Eventos de pestañas y chips ---
  for (const b of tabBtns) {
    b.addEventListener('click', () => activarTab(b.dataset.iaTab));
  }

  dlg.querySelectorAll('[data-ia-chip]').forEach(chip => {
    chip.addEventListener('click', () => {
      const idx = Number(chip.dataset.iaChip);
      inpDesc.value = EJEMPLOS_RAPIDOS[idx] || chip.textContent.trim();
      inpDesc.focus();
    });
  });

  btnIrPuente.addEventListener('click', () => activarTab('puente'));

  // --- Pestaña 1: Generar mundo con API Gemini ---
  btnGenerar.addEventListener('click', async () => {
    if (busy) return;
    const desc = inpDesc.value.trim();
    if (!desc) {
      mostrarErrorAuto('Describe primero cómo quieres que sea el mundo (o pulsa uno de los chips de ejemplo).', false);
      inpDesc.focus();
      return;
    }

    mostrarErrorAuto('', false);
    boxNotas.hidden = true;
    boxNotas.textContent = '';
    previousBlueprintBeforeImprove = null;
    btnDeshacer.hidden = true;
    setBusy(true);
    setEstadoAuto('1/3 · Pidiendo Blueprint JSON a Gemini…', true);

    try {
      const api = getAPI();
      const schema = api.getBlueprintSchema();
      const res = await fetch(getAiEndpoint('api/ai/generate-blueprint'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: desc,
          schema: JSON.stringify(schema),
          model: selModelo.value
        })
      });
      const { data } = await parseApiResponse(res);
      if (!res.ok || !data || !data.ok) {
        mostrarErrorAuto(formatApiError(res, data), true);
        setEstadoAuto('', false);
        return;
      }

      const blueprintObj = typeof data.blueprint === 'string'
        ? cleanPastedJson(data.blueprint)
        : data.blueprint;

      setEstadoAuto('2/3 · Construyendo el escenario 3D con WorldAPI…', true);
      const loadRes = api.loadBlueprint(blueprintObj);
      if (!loadRes.ok) {
        mostrarErrorAuto('No se pudo cargar el Blueprint generado: ' + (loadRes.error || 'formato inválido'), true);
        setEstadoAuto('', false);
        return;
      }

      lastGeneratedBlueprint = JSON.parse(JSON.stringify(blueprintObj));
      lastReport = loadRes.report || api.getSceneReport();
      actualizarJsonPre(api.getCurrentBlueprint() || blueprintObj);
      renderWarnings(boxWarnings, lastReport);

      setEstadoAuto('3/3 · Capturando 3 vistas (hero, aérea y a pie)…', true);
      const views = await api.captureViews(['hero', 'aerial', 'walk_start'], { width: 1024, height: 576, quality: 0.85 });
      lastAutoViews = views;
      renderGaleria(galAuto, views, true);

      setEstadoAuto(`✓ Mundo "${lastReport.scenario ? lastReport.scenario.name : 'Blueprint'}" generado y fotografiado.`, false);
      notificar('✨ Mundo generado con IA listo en el editor');
    } catch (err) {
      mostrarErrorAuto(err && err.message ? err.message : String(err), true);
      setEstadoAuto('', false);
    } finally {
      setBusy(false);
    }
  });

  // --- Pestaña 1: Auto-mejorar visualmente (1 pasada con Gemini Visión) ---
  btnMejorar.addEventListener('click', async () => {
    if (busy || !lastAutoViews.length) return;
    mostrarErrorAuto('', false);
    setBusy(true);
    setEstadoAuto('1/3 · Enviando las 3 capturas y el informe a Gemini Visión…', true);

    try {
      const api = getAPI();
      const currentBp = api.getCurrentBlueprint() || lastGeneratedBlueprint;
      const snapshotBefore = JSON.parse(JSON.stringify(lastGeneratedBlueprint || currentBp || {}));
      const reportNow = api.getSceneReport();

      const res = await fetch(getAiEndpoint('api/ai/improve-blueprint'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          views: [...lastAutoViews.slice(0, 3), ...planoCenital(api)].map(v => ({ preset: v.preset, dataUrl: v.dataUrl })),
          blueprint: currentBp,
          report: Object.assign({}, reportNow, medidasTerreno(api)),
          model: selModelo.value
        })
      });
      const { data } = await parseApiResponse(res);
      if (!res.ok || !data || !data.ok) {
        mostrarErrorAuto(formatApiError(res, data), true);
        setEstadoAuto('', false);
        return;
      }

      const patchObj = typeof data.patch === 'string'
        ? cleanPastedJson(data.patch)
        : data.patch;

      setEstadoAuto('2/3 · Aplicando mejoras incrementales con WorldAPI.patch()…', true);
      const patchRes = api.patch(patchObj);
      if (!patchRes.ok) {
        mostrarErrorAuto('No se pudo aplicar el parche de mejora: ' + (patchRes.error || 'error'), true);
        setEstadoAuto('', false);
        return;
      }

      previousBlueprintBeforeImprove = snapshotBefore;
      btnDeshacer.hidden = false;
      lastReport = patchRes.report || api.getSceneReport();
      actualizarJsonPre(api.getCurrentBlueprint());
      renderWarnings(boxWarnings, lastReport);

      setEstadoAuto('3/3 · Recapturando las 3 vistas mejoradas…', true);
      const views = await api.captureViews(['hero', 'aerial', 'walk_start'], { width: 1024, height: 576, quality: 0.85 });
      lastAutoViews = views;
      renderGaleria(galAuto, views, true);

      boxNotas.hidden = false;
      boxNotas.innerHTML = '';
      const bTitle = document.createElement('strong');
      bTitle.textContent = '🪄 Mejoras aplicadas por Gemini Visión: ';
      const spanTxt = document.createElement('span');
      spanTxt.textContent = data.notes || 'Ajustes de composición, iluminación y atmósfera aplicados.';
      boxNotas.append(bTitle, spanTxt);

      setEstadoAuto('✓ Auto-mejora visual completada.', false);
      notificar('🪄 Auto-mejora visual aplicada');
    } catch (err) {
      mostrarErrorAuto(err && err.message ? err.message : String(err), true);
      setEstadoAuto('', false);
    } finally {
      setBusy(false);
    }
  });

  // --- Pestaña 1: Deshacer mejora ---
  btnDeshacer.addEventListener('click', async () => {
    if (busy || !previousBlueprintBeforeImprove) return;
    mostrarErrorAuto('', false);
    setBusy(true);
    setEstadoAuto('Restaurando Blueprint anterior…', true);

    try {
      const api = getAPI();
      const loadRes = api.loadBlueprint(previousBlueprintBeforeImprove);
      if (!loadRes.ok) {
        mostrarErrorAuto('No se pudo restaurar el Blueprint anterior: ' + loadRes.error, false);
        setEstadoAuto('', false);
        return;
      }
      lastGeneratedBlueprint = JSON.parse(JSON.stringify(previousBlueprintBeforeImprove));
      previousBlueprintBeforeImprove = null;
      btnDeshacer.hidden = true;
      boxNotas.hidden = true;
      lastReport = loadRes.report || api.getSceneReport();
      actualizarJsonPre(api.getCurrentBlueprint());
      renderWarnings(boxWarnings, lastReport);

      const views = await api.captureViews(['hero', 'aerial', 'walk_start'], { width: 1024, height: 576, quality: 0.85 });
      lastAutoViews = views;
      renderGaleria(galAuto, views, true);
      setEstadoAuto('↶ Mejora deshecha: Blueprint anterior restaurado.', false);
      notificar('↶ Mejora deshecha');
    } catch (err) {
      mostrarErrorAuto(err && err.message ? err.message : String(err), false);
      setEstadoAuto('', false);
    } finally {
      setBusy(false);
    }
  });

  // --- Pestaña 2: Puente JSON (Sin API / 0 €) ---
  btnCopiarPrompt.addEventListener('click', async () => {
    try {
      const api = getAPI();
      const prompt = buildGeminiBridgePrompt(api.getBlueprintSchema());
      const ok = await copiarTexto(prompt);
      setEstadoPuente(ok ? '✓ Prompt + esquema copiado al portapapeles. Pégalo en Gemini o Antigravity y añade tu descripción al final.' : 'No se pudo copiar automáticamente; revisa permisos del portapapeles.', ok ? 'ok' : 'err');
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
      lastGeneratedBlueprint = JSON.parse(JSON.stringify(json));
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
      lastBridgeViews = views;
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
      setEstadoPuente(ok ? '✓ Informe espacial + JSON actual copiado. Súbelo junto con los JPG a Gemini para pedir un Patch.' : 'No se pudo copiar al portapapeles.', ok ? 'ok' : 'err');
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
    cerrar: cerrarModal,
    activarTab
  };
}
