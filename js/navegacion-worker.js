// Worker de js/navegacion.js: calcula las losetas de la malla de navegación sin parar el juego
import { construirLoseta } from './navegacion-malla.js';

let datos = null;
onmessage = ev => {
  const m = ev.data;
  if (m.datos) datos = Object.assign(datos || {}, m.datos);
  for (const [x, z] of m.losetas || []) {
    let loseta = null, error = null;
    try { loseta = construirLoseta(datos, x, z); } catch (e) { error = String(e && e.message || e); }
    postMessage({ x, z, loseta, error, tanda: m.tanda });
  }
};
