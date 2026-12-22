// Calidad que aguanta este dispositivo, según la prueba de rendimiento (rendimiento.html). La prueba la guarda en el
// navegador y los juegos la usan al empezar en vez de suponer «móvil = Baja». Lo que elija el jugador en el menú manda.
//   import { calidadDispositivo } from '<ruta-del-motor>/js/calidad-dispositivo.js';
//   const nivel = eleccionDelJugador || calidadDispositivo({ tactil, mapa: 'apps/mi-juego/mundo/mapa.blueprint.json' });
// Si hay varias medidas, vale la del propio mapa y, si no, la última. Sin DOM: se puede probar con node --test.

export const CLAVE_MEDIDA = 'mundos.calidad-dispositivo';
const NIVELES = ['baja', 'media', 'alta'], TOPE = 12; // mapas que se recuerdan
const almacenar = a => a || globalThis.localStorage;
const limpiar = m => String(m || '').replace(/^\.?\//, '');

// { mapa: { nivel, cuando } }; vacío si no hay nada o está dañado
function leer(almacen) {
  try {
    const d = JSON.parse(almacenar(almacen).getItem(CLAVE_MEDIDA)), r = {};
    for (const [k, v] of Object.entries(d || {})) if (v && NIVELES.includes(v.nivel)) r[k] = { nivel: v.nivel, cuando: Number(v.cuando) || 0 };
    return r;
  } catch (e) { return {}; }
}

export function guardarMedida(mapa, nivel, almacen, cuando = Date.now()) {
  if (!NIVELES.includes(nivel)) return false;
  const d = leer(almacen);
  d[limpiar(mapa)] = { nivel, cuando };
  const ultimos = Object.entries(d).sort((a, b) => b[1].cuando - a[1].cuando).slice(0, TOPE);
  try { almacenar(almacen).setItem(CLAVE_MEDIDA, JSON.stringify(Object.fromEntries(ultimos))); return true; } catch (e) { return false; }
}

// 'baja' | 'media' | 'alta', o null si no se ha hecho la prueba
export function medidaDispositivo(mapa, almacen) {
  const d = leer(almacen), propia = mapa && d[limpiar(mapa)];
  if (propia) return propia.nivel;
  const ultima = Object.values(d).sort((a, b) => b.cuando - a.cuando)[0];
  return ultima ? ultima.nivel : null;
}

export function calidadDispositivo({ tactil = false, mapa = '', almacen } = {}) {
  return medidaDispositivo(mapa, almacen) || (tactil ? 'baja' : 'media');
}
