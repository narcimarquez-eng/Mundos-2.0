// Calidad gráfica de Crónicas: tres niveles más «Automática» (Baja en pantallas táctiles, Media en el resto).
// Cada nivel combina:
//  · base: la calidad con la que el motor crea el mundo (crearMundo({ calidad })): sombras, texturas del suelo y
//    adornos de detalle. Cambiarla exige recargar la página (la partida se guarda antes).
//  · el resto se aplica al momento con escena.setFotorrealismo(): perfil de rendimiento (cascadas de sombra,
//    tamaño del mapa de sombras), resolución de render, bloom, SSAO y la hierba de pradera.
// Sin Three.js ni DOM: se puede probar con node --test.

export const CLAVE_CALIDAD = 'cronicas-umbral-roto.calidad';

export const NIVELES = {
  baja: {
    nombre: 'Baja', desc: 'Móviles y equipos modestos: sin sombras ni hierba, resolución reducida y sin bloom.',
    base: 'baja', perfil: 'movil', pixelRatio: 0.85, bloom: false, ssao: false, hierba: false
  },
  media: {
    nombre: 'Media', desc: 'Equilibrada: sombras en cascada, hierba y bloom a resolución estándar.',
    base: 'media', perfil: 'equilibrado', pixelRatio: 1.25, bloom: true, ssao: false, hierba: true
  },
  alta: {
    nombre: 'Alta', desc: 'Máxima: resolución nativa (hasta 2×), oclusión ambiental (SSAO) y todos los efectos.',
    base: 'media', perfil: 'cinematografico', pixelRatio: 2, bloom: true, ssao: true, hierba: true
  }
};

export const OPCIONES = ['auto', 'baja', 'media', 'alta'];

// pref: 'auto' | 'baja' | 'media' | 'alta'. Devuelve el nivel concreto.
export function resolverCalidad(pref, tactil) {
  if (NIVELES[pref]) return pref;
  return tactil ? 'baja' : 'media';
}

export function leerPreferencia(almacen) {
  try {
    const v = (almacen || globalThis.localStorage).getItem(CLAVE_CALIDAD);
    return OPCIONES.includes(v) ? v : 'auto';
  } catch (e) { return 'auto'; }
}

export function guardarPreferencia(pref, almacen) {
  try { (almacen || globalThis.localStorage).setItem(CLAVE_CALIDAD, OPCIONES.includes(pref) ? pref : 'auto'); } catch (e) { /* sin almacenamiento */ }
}

// ¿Pasar de un nivel a otro exige recrear el mundo?
export function requiereRecarga(desde, hasta) {
  return NIVELES[desde].base !== NIVELES[hasta].base;
}

// Aplica la parte instantánea de un nivel a la escena del motor (Escena3D).
export function aplicarCalidad(escena, nivel) {
  const n = NIVELES[nivel] || NIVELES.media;
  if (!escena) return n;
  escena.o.pradera = n.hierba; // el motor respeta esta preferencia al reconstruir la pradera
  if (escena.setFotorrealismo) {
    escena.setFotorrealismo({ perfil: n.perfil, pixelRatio: n.pixelRatio, bloom: n.bloom, ssao: n.ssao, autoFps: false }, { sinReconstruir: true });
  }
  if (escena.pradera && escena.pradera.setVisible) escena.pradera.setVisible(n.hierba);
  return n;
}
