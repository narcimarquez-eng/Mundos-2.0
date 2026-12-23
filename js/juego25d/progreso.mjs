// Progreso del jugador por nivel (estrellas, récord, gemas) y el rastro de la mejor carrera, en localStorage.
// Sin DOM: el almacén se puede pasar para probarlo (test/juego25d-progreso.test.js).
const CLAVE = 'juego25d.progreso', RASTRO = 'juego25d.rastro.';
export const PASO_RASTRO = 0.2;       // s entre puntos del rastro
export const META_MONEDAS = 0.8;      // parte de las monedas del nivel que pide la tercera estrella
const almacen = a => a || globalThis.localStorage;

export function leerProgreso(a) {
  try { const d = JSON.parse(almacen(a).getItem(CLAVE)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch (e) { return {}; }
}
// Las tres estrellas: llegar a la meta, las gemas y las monedas (cuentan las recogidas, aunque luego se pierdan de un golpe)
export function estrellasDe(r) {
  return { meta: true, gemas: r.totalGemas > 0 && r.gemas >= r.totalGemas, monedas: r.totalMonedas > 0 && r.monedas >= Math.ceil(r.totalMonedas * META_MONEDAS) };
}
// Guarda lo mejor de cada cosa. Devuelve { estrellas, nuevas: [claves ganadas ahora], record: bool, anterior: s | null }
export function guardarResultado(nivel, r, a) {
  const d = leerProgreso(a), antes = d[nivel] || { estrellas: {} }, e = estrellasDe(r), nuevas = [], junta = {};
  for (const k of Object.keys(e)) { junta[k] = !!(e[k] || (antes.estrellas && antes.estrellas[k])); if (e[k] && !(antes.estrellas && antes.estrellas[k])) nuevas.push(k); }
  const anterior = antes.tiempo > 0 ? antes.tiempo : null, record = anterior == null || r.tiempo < anterior;
  d[nivel] = { estrellas: junta, tiempo: record ? r.tiempo : anterior, monedas: Math.max(antes.monedas || 0, r.monedas), gemas: Math.max(antes.gemas || 0, r.gemas) };
  try { almacen(a).setItem(CLAVE, JSON.stringify(d)); } catch (err) { /* sin sitio o en privado */ }
  return { estrellas: e, junta, nuevas, record, anterior };
}
export const contarEstrellas = n => n && n.estrellas ? Object.values(n.estrellas).filter(Boolean).length : 0;

// Rastro: [x, y, x, y…] cada PASO_RASTRO segundos, en decímetros y como diferencias (una carrera de 3 min ocupa ~6 kB)
export function codificarRastro(p) {
  let px = 0, py = 0; const l = [];
  for (let i = 0; i + 1 < p.length; i += 2) { const x = Math.round(p[i] * 10), y = Math.round(p[i + 1] * 10); l.push(x - px, y - py); px = x; py = y; }
  return l.join(',');
}
export function descodificarRastro(s) {
  const l = String(s || '').split(',').map(Number); let x = 0, y = 0; const p = [];
  if (l.length < 4 || l.some(v => !Number.isFinite(v))) return null;
  for (let i = 0; i + 1 < l.length; i += 2) { x += l[i]; y += l[i + 1]; p.push(x / 10, y / 10); }
  return p;
}
export function guardarRastro(nivel, p, a) { try { almacen(a).setItem(RASTRO + nivel, codificarRastro(p)); return true; } catch (e) { return false; } }
export function leerRastro(nivel, a) { try { return descodificarRastro(almacen(a).getItem(RASTRO + nivel)); } catch (e) { return null; } }
// Dónde iba el récord en el segundo t: { x, y, fin }
export function puntoRastro(p, t) {
  const n = p.length / 2, k = Math.max(0, t / PASO_RASTRO), i = Math.min(n - 1, Math.floor(k)), j = Math.min(n - 1, i + 1), u = Math.min(1, k - i);
  return { x: p[i * 2] + (p[j * 2] - p[i * 2]) * u, y: p[i * 2 + 1] + (p[j * 2 + 1] - p[i * 2 + 1]) * u, fin: k >= n - 1 };
}
