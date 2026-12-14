// URL base opcional del backend Express (server.js) cuando el editor se sirve estáticamente
// (por ejemplo desde GitHub Pages). En despliegues con server.js en el mismo origen se deja vacío.
// En GitHub Pages se rellena automáticamente con la variable de repositorio vars.AI_API_BASE_URL.
// IMPORTANTE: Nunca pongas GEMINI_API_KEY en este archivo; la clave siempre vive en el servidor.
window.WORLD_AI_API_BASE = window.WORLD_AI_API_BASE || '';
