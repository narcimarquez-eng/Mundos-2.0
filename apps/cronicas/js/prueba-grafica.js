// «Buscar qué falla» (?prueba-grafica): por qué se para la gráfica de un móvil. Recarga el juego varias veces, sola:
//   1. Una carga vigilada paso a paso, que dice en cuál se cae (js/diagnostico-grafico.js), y luego el mapa por partes.
//   2. Si se cae, cargas normales quitando una cosa cada vez, hasta la primera que aguante: lo que falta es la causa.
// Lo que va saliendo se guarda en el navegador, porque cada caída obliga a recargar. Sin DOM: se prueba con node --test.
export const CLAVE_PRUEBA = 'cronicas-umbral-roto.prueba-grafica';

// nivel: cambios sobre la calidad elegida; motor: opciones de Escena3D; texturas: tamaño máximo de las fotos
export const RONDAS = [
  { id: 'pasos', nombre: 'paso a paso', vigilada: true },
  { id: 'normal', nombre: 'carga normal' },
  { id: 'efectos', nombre: 'sin efectos de imagen', nivel: { bloom: false, ssao: false }, motor: { efectos: false } },
  { id: 'agua', nombre: 'sin agua realista', nivel: { aguaRealista: false } },
  { id: 'sombras', nombre: 'sin sombras', nivel: { base: 'baja' } },
  { id: 'hierba', nombre: 'sin hierba', nivel: { hierba: false } },
  { id: 'calentar', nombre: 'sin preparar los materiales', motor: { calentar: false } },
  { id: 'fotos', nombre: 'con texturas mínimas', texturas: 128 },
  { id: 'baja', nombre: 'en Baja', nivelDe: 'baja' }
];

// resultados: [{ id, ok, texto }]. Devuelve la ronda que toca, o null si ya se sabe bastante
export function siguienteRonda(resultados) {
  if (!resultados.length) return RONDAS[0];
  const de = id => resultados.find(r => r.id === id);
  if (!de('normal')) return RONDAS[1];
  if (de('normal').ok || resultados[resultados.length - 1].ok && resultados.length > 2) return null;
  return RONDAS[resultados.length] || null;
}

export function resumen(resultados) {
  const [pasos, normal, ...resto] = resultados, bien = resto.find(r => r.ok), l = [];
  if (normal && normal.ok) l.push(pasos.ok ? 'No se ha caído ninguna vez.' : 'Solo se cae al vigilarla.');
  else if (pasos && pasos.ok) l.push('Cargando despacio aguanta; a la velocidad normal se cae.');
  if (bien) l.push(`Aguanta ${bien.nombre}.`); else if (resto.length === RONDAS.length - 2) l.push('Se cae siempre, también en Baja.');
  return { titulo: l.join(' ') || 'Se cae.', lineas: resultados.map(r => `${r.ok ? '✔' : '✘'} ${r.nombre}: ${r.texto}`) };
}

export function leerPrueba(almacen = globalThis.localStorage) {
  try { const p = JSON.parse(almacen.getItem(CLAVE_PRUEBA)); return p && Array.isArray(p.resultados) && Date.now() - p.cuando < 1800000 ? p : null; } catch (e) { return null; }
}
export function guardarPrueba(p, almacen = globalThis.localStorage) {
  try { if (p) almacen.setItem(CLAVE_PRUEBA, JSON.stringify(Object.assign(p, { cuando: Date.now() }))); else almacen.removeItem(CLAVE_PRUEBA); return true; } catch (e) { return false; }
}
