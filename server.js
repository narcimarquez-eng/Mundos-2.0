const express = require('express');
const fs = require('fs');
const path = require('path');

// Carga automática de .env local (sin sobreescribir secretos ya inyectados por GitHub Secrets / AI Studio / hosting)
(function loadDotEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || process.env[key]) continue;
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  } catch (err) {
    console.warn('No se pudo leer .env:', err.message);
  }
})();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Carga segura del núcleo puro (sin DOM/Three.js) para servir el manifiesto REST de capacidades
let core = null;
try {
  core = require('./js/escenario-core.js');
} catch (err) {
  console.warn('No se pudo precargar escenario-core para /api/*:', err.message);
}

app.use(express.json({ limit: '16mb' }));

// CORS opcional para servir el frontend estático desde GitHub Pages apuntando a este server.js
app.use('/api/ai', (req, res, next) => {
  const allowed = (process.env.AI_CORS_ORIGIN || '').trim();
  const origin = req.headers.origin;
  if (allowed && origin) {
    const list = allowed.split(',').map((s) => s.trim()).filter(Boolean);
    if (list.includes('*')) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (list.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

app.use((req, res, next) => {
  if (req.path === '/server.js' || req.path === '/.env' || req.path.startsWith('/node_modules')) {
    return res.status(404).end();
  }
  next();
});

// --- Integración servidor con Gemini API (@google/genai) para WorldAPI ---
const ALLOWED_AI_MODELS = new Set(['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);
const DEFAULT_AI_MODEL = 'gemini-4-hydrogen';

let _genaiPromise = null;
function loadGenAI() {
  if (!_genaiPromise) _genaiPromise = import('@google/genai');
  return _genaiPromise;
}

async function createGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  if (!apiKey) {
    const err = new Error('No hay clave GEMINI_API_KEY configurada (GitHub Secrets, archivo .env o AI Studio Settings > Secrets).');
    err.code = 'MISSING_API_KEY';
    err.upstreamStatus = 503;
    throw err;
  }
  const mod = await loadGenAI();
  const ai = new mod.GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return { ai, ThinkingLevel: mod.ThinkingLevel };
}

function extractBalancedJsonObject(txt) {
  const start = txt.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < txt.length; i++) {
    const ch = txt[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) return txt.slice(start, i + 1);
    }
  }
  const last = txt.lastIndexOf('}');
  return last > start ? txt.slice(start, last + 1) : null;
}

function stripMarkdownJson(raw) {
  const original = String(raw || '');
  let txt = original.replace(/^\uFEFF/, '').trim();
  if (!txt) {
    const err = new Error('Gemini devolvió una respuesta vacía.');
    err.code = 'INVALID_JSON';
    err.upstreamStatus = 200;
    err.rawSnippet = '';
    throw err;
  }
  txt = txt.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
  const fence = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) txt = fence[1].trim();

  const tryParse = (candidate) => {
    try {
      return JSON.parse(candidate);
    } catch (_) {
      // Limpieza segura de comas finales antes de } o ]
      const cleaned = candidate.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(cleaned);
    }
  };

  try {
    return tryParse(txt);
  } catch (firstErr) {
    const extracted = extractBalancedJsonObject(txt);
    if (extracted) {
      try {
        return tryParse(extracted);
      } catch (secondErr) {
        const err = new Error('JSON inválido devuelto por Gemini: ' + secondErr.message);
        err.code = 'INVALID_JSON';
        err.upstreamStatus = 200;
        err.rawSnippet = original.trim().slice(0, 200);
        throw err;
      }
    }
    const err = new Error('La respuesta del modelo no contiene un JSON válido (' + firstErr.message + ').');
    err.code = 'INVALID_JSON';
    err.upstreamStatus = 200;
    err.rawSnippet = original.trim().slice(0, 200);
    throw err;
  }
}

function extractResponseText(response) {
  const txt = response && typeof response.text === 'string' ? response.text : '';
  if (txt.trim()) return txt;
  const finishReason = response && response.candidates && response.candidates[0] && response.candidates[0].finishReason;
  const blockReason = response && response.promptFeedback && response.promptFeedback.blockReason;
  const motivo = blockReason || finishReason || 'sin contenido';
  const err = new Error(`Gemini no devolvió texto (motivo: ${motivo}).`);
  err.code = 'INVALID_JSON';
  err.upstreamStatus = 200;
  err.rawSnippet = JSON.stringify({ finishReason, blockReason }).slice(0, 200);
  throw err;
}

// Evita devolver 403/502/503/504 directamente para que el proxy nginx de AI Studio
// no sustituya el JSON de error por /warmup.html o /forbidden.html.
function toProxySafeStatus(status) {
  if (status === 403) return 401;
  if (status === 502 || status === 503 || status === 504) return 500;
  if (status >= 400 && status < 600) return status;
  return 500;
}

function extractReadableErrorMessage(err) {
  let msg = String((err && err.message) || err || 'Error desconocido');
  // El SDK @google/genai a veces envuelve el cuerpo JSON de Google API dentro de err.message
  const firstBrace = msg.indexOf('{');
  if (firstBrace >= 0) {
    try {
      const parsed = JSON.parse(msg.slice(firstBrace));
      if (parsed && parsed.error && parsed.error.message) {
        return parsed.error.message;
      }
    } catch (_) {
      // mantener msg original
    }
  }
  return msg;
}

function classifyGeminiError(err, model) {
  const rawMessage = extractReadableErrorMessage(err);
  const upstreamStatus = Number((err && (err.upstreamStatus || err.status || err.statusCode)) || 0);

  if (err && err.code === 'MISSING_API_KEY') {
    return {
      httpStatus: 500,
      upstreamStatus: 503,
      code: 'MISSING_API_KEY',
      model,
      error: 'No hay clave GEMINI_API_KEY configurada. Defínela en GitHub (Settings -> Secrets -> GEMINI_API_KEY), en .env o en Settings > Secrets, o usa "Puente JSON (Sin API / 0 €)".',
      details: rawMessage,
    };
  }
  if (err && err.code === 'INVALID_JSON') {
    return {
      httpStatus: 422,
      upstreamStatus: upstreamStatus || 200,
      code: 'INVALID_JSON',
      model,
      error: rawMessage,
      rawSnippet: err.rawSnippet || '',
    };
  }
  if (upstreamStatus === 429 || /RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(rawMessage)) {
    return {
      httpStatus: 429,
      upstreamStatus: 429,
      code: 'QUOTA_EXCEEDED',
      model,
      error: 'Cuota de la API de Gemini excedida (429). Espera unos segundos, revisa Settings > Secrets o usa la pestaña "Puente JSON (Sin API / 0 €)".',
      details: rawMessage,
    };
  }
  if (upstreamStatus === 401 || upstreamStatus === 403 || /PERMISSION_DENIED|API_KEY_INVALID|invalid api key/i.test(rawMessage)) {
    return {
      httpStatus: 401,
      upstreamStatus: upstreamStatus || 403,
      code: 'AUTH_ERROR',
      model,
      error: 'La clave API de Gemini fue rechazada o no tiene permisos. Revísala en Settings > Secrets o usa la pestaña "Puente JSON (Sin API / 0 €)".',
      details: rawMessage,
    };
  }
  if (upstreamStatus === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      httpStatus: 404,
      upstreamStatus: 404,
      code: 'MODEL_NOT_FOUND',
      model,
      error: `El modelo "${model}" no está disponible en este proyecto (404). Prueba con Gemini 4 Flash (gemini-4-hydrogen).`,
      details: rawMessage,
    };
  }
  const safeStatus = toProxySafeStatus(upstreamStatus || 500);
  return {
    httpStatus: safeStatus,
    upstreamStatus: upstreamStatus || safeStatus,
    code: (err && err.code) || 'API_ERROR',
    model,
    error: rawMessage,
  };
}

function resolveRequestedModel(raw) {
  const m = typeof raw === 'string' ? raw.trim() : '';
  return ALLOWED_AI_MODELS.has(m) ? m : DEFAULT_AI_MODEL;
}

app.post('/api/ai/generate-blueprint', async (req, res) => {
  const body = req.body || {};
  const model = resolveRequestedModel(body.model);
  try {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (!description) {
      return res.status(400).json({ ok: false, code: 'BAD_REQUEST', upstreamStatus: 400, model, error: 'Escribe una descripción del mundo que quieres crear.' });
    }
    const schemaText = typeof body.schema === 'string' ? body.schema : JSON.stringify(body.schema || {});
    const { ai, ThinkingLevel } = await createGeminiClient();

    const systemInstruction = [
      'Eres un director de arte y diseñador de niveles 3D experto para un motor de mundos abiertos.',
      'Devuelve EXCLUSIVAMENTE un objeto JSON válido (sin markdown, sin explicaciones, sin comentarios) que siga estrictamente el esquema de WorldAPI.getBlueprintSchema().',
      'Reglas de composición:',
      '- Elige biome, skyboxPreset, rockStyle y atmosphere coherentes con la descripción.',
      '- Usa terrain.preset válido (valley_cliff, highlands, cove, island, plains) con seed entera y reliefScale entre 0.5 y 1.6.',
      '- Coloca entre 4 y 8 POIs bien distribuidos usando zonas relativas (center, north_cliff, south_meadow, east_hill, west_grove, northwest, southeast, near:<id>) con ids cortos y únicos.',
      '- Conecta los POIs principales con 1 a 3 paths coherentes (dirt o cobblestone). Los ríos son paths de style river con points de la parte alta a la baja.',
      '- El motor tiene opciones realistas; úsalas cuando encajen con la descripción, siguiendo las condiciones del esquema: water.ocean (mar con oleaje), realistic: true en lake, en waterfall (pared casi vertical) y en paths de style river (pendiente suave), atmosphere.realisticWeather (lluvia, nieve o tormenta) y skyboxPreset volumetric_clouds.',
      '- Para enriquecer el paisaje usa también garden, flower_meadow, outcrop y structure (vallas, muros, puentes, jardín; elige kind del esquema).',
      '- Da vida al mundo con animales: wildlife (true o 0..1) los reparte solos según el bioma; para un sitio concreto usa POIs type "wildlife" con species (deer, fox, wolf, rabbit, sheep, horse… ver esquema) y count.',
      '- Para precisión usa pos en metros (origen en el centro, x al este, z al sur) también en terrain.zones, y paint para claros, playas y flores.',
      '- Dibuja el relieve con zonas de points: ridge (cresta), valley y coast (con sea y water). Coloca con relativeTo/front/left/faceTo, repite con place (faroles, casas o vallas along un path, corros around, grid) y usa type "set" (farmstead, market_square, camp, pier, ruined_sanctuary, garden_retreat) para rincones completos.',
      '- Un pueblo es un solo POI village_cluster: no lo montes con casas sueltas. Traduce la descripción a sus props (style, size, form, walls, fences, gardens, paving, buildings, maxFloors, festive, magic… ver village en el esquema), y si un path entra en un pueblo amurallado pon roadGates: true.',
      '- Evita dejar el centro sin luz solar salvo que el usuario pida explícitamente noche.'
    ].join('\n');

    const prompt = `ESQUEMA WORLDAPI:\n${schemaText}\n\nDESCRIPCIÓN DEL MUNDO:\n${description}\n\nDevuelve solo el JSON del Blueprint.`;

    const config = {
      systemInstruction,
      responseMimeType: 'application/json',
    };
    if (model === 'gemini-4-hydrogen' && ThinkingLevel && ThinkingLevel.LOW) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config,
    });

    const rawText = extractResponseText(response);
    const blueprint = stripMarkdownJson(rawText);
    if (!blueprint || typeof blueprint !== 'object' || Array.isArray(blueprint)) {
      return res.status(422).json({
        ok: false,
        code: 'INVALID_JSON',
        upstreamStatus: 200,
        model,
        error: 'Gemini no devolvió un objeto Blueprint válido.',
        rawSnippet: rawText.trim().slice(0, 200),
      });
    }
    res.json({ ok: true, model, blueprint });
  } catch (err) {
    const info = classifyGeminiError(err, model);
    res.status(info.httpStatus).json({
      ok: false,
      code: info.code,
      upstreamStatus: info.upstreamStatus,
      model: info.model,
      error: info.error,
      details: info.details,
      rawSnippet: info.rawSnippet,
    });
  }
});

app.post('/api/ai/improve-blueprint', async (req, res) => {
  const body = req.body || {};
  const model = resolveRequestedModel(body.model);
  try {
    const views = Array.isArray(body.views) ? body.views.slice(0, 4) : [];
    if (!views.length) {
      return res.status(400).json({ ok: false, code: 'BAD_REQUEST', upstreamStatus: 400, model, error: 'Se necesitan las capturas visuales para analizar el mundo.' });
    }
    const { ai, ThinkingLevel } = await createGeminiClient();

    const parts = [];
    for (const v of views) {
      if (!v || typeof v.dataUrl !== 'string') continue;
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(v.dataUrl);
      if (!match) continue;
      parts.push({ text: `Captura de cámara "${v.preset || 'vista'}":` });
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      });
    }
    if (!parts.length) {
      return res.status(400).json({ ok: false, code: 'BAD_REQUEST', upstreamStatus: 400, model, error: 'Las capturas enviadas no tienen formato base64 válido.' });
    }

    const systemInstruction = [
      'Eres un director de fotografía y diseñador de mundos 3D revisando capturas reales de un escenario recién generado.',
      'Analiza las imágenes y el informe espacial buscando: composición, iluminación y sombras, obstáculos (árboles/rocas) tapando la vista, coherencia de niebla/skybox y cualquier warning del informe.',
      'Devuelve EXCLUSIVAMENTE un objeto JSON válido con exactamente dos claves:',
      '{ "patch": { ...parche conciso válido para WorldAPI.patch()... }, "notes": "2-3 líneas en español resumiendo qué se ha corregido" }',
      'Reglas para "patch": modifica solo lo necesario (atmosphere, skyboxPreset, rockStyle, mover/ajustar/eliminar POIs por id o ajustar paths). No devuelvas terreno completo ni campos vacíos. Si incluyes paths, envía la lista completa: sustituye a la anterior.',
      'La captura "map" es un plano cenital con cuadrícula en metros y el informe trae terrainSurvey, el mapa de alturas (x al este, z al sur, origen en el centro): y cada warning puede traer fix, un parche listo que puedes copiar; úsalos para dar pos exactas, retocar relieve con terrainZones ({ mode, pos, radius, height }) y pintar con paint ({ material, vegetation, pos, radius | points, width | area }).',
      'Opciones realistas que puedes activar o quitar si mejoran la escena: realistic en POIs lake y waterfall (pared casi vertical) y en paths de style river; atmosphere.realisticWeather con lluvia, nieve o tormenta; skyboxPreset volumetric_clouds.'
    ].join('\n');

    parts.push({
      text: [
        'BLUEPRINT ACTUAL:',
        JSON.stringify(body.blueprint || {}, null, 2),
        '',
        'INFORME ESPACIAL (WorldAPI.getSceneReport):',
        JSON.stringify(body.report || {}, null, 2),
        '',
        'Devuelve solo el JSON con { "patch": {...}, "notes": "..." }.'
      ].join('\n'),
    });

    const config = {
      systemInstruction,
      responseMimeType: 'application/json',
    };
    if (model === 'gemini-4-hydrogen' && ThinkingLevel && ThinkingLevel.LOW) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }

    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config,
    });

    const rawText = extractResponseText(response);
    const parsed = stripMarkdownJson(rawText);
    const patch = parsed && typeof parsed.patch === 'object' && parsed.patch ? parsed.patch : parsed;
    const notes = typeof (parsed && parsed.notes) === 'string' && parsed.notes.trim()
      ? parsed.notes.trim()
      : 'Ajustes de composición, iluminación y atmósfera aplicados.';

    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      return res.status(422).json({
        ok: false,
        code: 'INVALID_JSON',
        upstreamStatus: 200,
        model,
        error: 'Gemini Visión no devolvió un parche JSON válido.',
        rawSnippet: rawText.trim().slice(0, 200),
      });
    }
    res.json({ ok: true, model, patch, notes });
  } catch (err) {
    const info = classifyGeminiError(err, model);
    res.status(info.httpStatus).json({
      ok: false,
      code: info.code,
      upstreamStatus: info.upstreamStatus,
      model: info.model,
      error: info.error,
      details: info.details,
      rawSnippet: info.rawSnippet,
    });
  }
});

// Middleware de error JSON para /api/* (evita respuestas HTML de Express ante cuerpos grandes o JSON malformado)
app.use('/api', (err, _req, res, _next) => {
  const status = toProxySafeStatus(Number(err && (err.status || err.statusCode)) || 400);
  res.status(status).json({
    ok: false,
    code: (err && err.type) || 'REQUEST_ERROR',
    upstreamStatus: Number(err && (err.status || err.statusCode)) || status,
    error: (err && err.message) || 'Error procesando la petición al servidor.',
  });
});

// --- API REST de descubrimiento y capacidades del Creador de Escenarios 3D ---
app.get('/api/info', (_req, res) => {
  res.json({
    nombre: 'Mundos 3D · Creador y Visor de Escenarios',
    versionAPI: '2.0.0',
    formato: core ? core.FORMATO : 'escenario-3d',
    versionFormato: core ? core.VERSION : 1,
    rutas: {
      portada: '/',
      editor: '/editor.html',
      visor: '/visor.html',
      pueblos: '/creador-de-pueblos.html',
      juego25d: '/juego-25d.html',
      cronicas: '/apps/cronicas/',
      apiInfo: '/api/info',
      apiCapacidades: '/api/capacidades',
      apiPlantillas: '/api/plantillas',
      apiElementos: '/api/elementos',
      apiArboles: '/api/arboles',
      apiAiGenerate: '/api/ai/generate-blueprint',
      apiAiImprove: '/api/ai/improve-blueprint'
    },
    apiNavegador: ['window.MundoAPI', 'window.WorldAPI']
  });
});

app.get('/api/plantillas', (_req, res) => {
  if (!core) return res.status(503).json({ error: 'Núcleo no disponible' });
  const lista = Object.values(core.PLANTILLAS || {}).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    icono: p.icono || '',
    desc: p.desc || '',
    tam: p.tam || (p.fijo && p.fijo.tam) || 512,
    bioma: p.bioma || 'templado'
  }));
  res.json({ total: lista.length, plantillas: lista });
});

app.get('/api/elementos', (_req, res) => {
  if (!core) return res.status(503).json({ error: 'Núcleo no disponible' });
  const lista = Object.values(core.TIPOS || {}).map((t) => ({
    id: t.id,
    nombre: t.nombre,
    icono: t.icono || '',
    grupo: t.grupo || 'otros',
    forma: t.forma || 'punto',
    props: t.props || {},
    campos: (t.campos || []).map((c) => ({ clave: c.k, nombre: c.n, tipo: c.t }))
  }));
  res.json({ total: lista.length, grupos: core.GRUPOS || [], elementos: lista });
});

app.get('/api/arboles', (_req, res) => {
  if (!core) return res.status(503).json({ error: 'Núcleo no disponible' });
  const especies = (core.ESPECIES || []).map(([id, nombre]) => {
    const glb = (core.ARBOLES_GLB && core.ARBOLES_GLB[id]) || (core.ARBOLES_EZ && core.ARBOLES_EZ[id]);
    return {
      id,
      nombre,
      motor: glb ? (glb.ezTree ? 'ez-tree' : 'glb') : (id === 'mixto' ? 'bioma' : 'procedural-sencillo'),
      altoDefecto: glb ? glb.alto : 10
    };
  });
  res.json({ total: especies.length, especies, mezclaBioma: core.MEZCLA_BIOMA || {} });
});

app.get('/api/capacidades', (_req, res) => {
  if (!core) return res.status(503).json({ error: 'Núcleo no disponible' });
  res.json({
    versionAPI: '2.0.0',
    formato: core.FORMATO,
    versionFormato: core.VERSION,
    opcionesPueblo: core.OPCIONES_PUEBLO || {},
    plantillas: Object.keys(core.PLANTILLAS || {}),
    elementos: Object.keys(core.TIPOS || {}),
    especiesArboles: (core.ESPECIES || []).map(([id, nombre]) => ({ id, nombre })),
    biomas: Object.keys(core.BIOMAS || {}),
    materialesTerreno: core.MATERIALES || [],
    rocasPared: core.ROCAS_PARED || [],
    tiposTerreno: core.TIPOS_TERRENO || [],
    tiposCamino: core.TIPOS_CAMINO || [],
    climas: core.CLIMAS || [],
    praderaAuto: ['hierba', 'flores', 'hierbaAlta', 'juncos', 'trigo', 'bambu'],
    interacciones: ['puerta_monumental', 'portal_magico', 'cofre_tesoro', 'monolito']
  });
});

app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.glb')) {
        res.setHeader('Content-Type', 'model/gltf-binary');
      }
    },
  })
);

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});

