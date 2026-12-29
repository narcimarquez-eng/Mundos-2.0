// Calidad gráfica de Crónicas: tres niveles más «Automática»: la que midió la prueba de rendimiento del motor en este
// dispositivo (js/calidad-dispositivo.js) y, si no se ha hecho, Baja en pantallas táctiles y Media en el resto.
// Cada nivel combina:
//  · base: la calidad con la que el motor crea el mundo (crearMundo({ calidad })): sombras, texturas del suelo y
//    adornos de detalle. Cambiarla exige recargar la página (la partida se guarda antes).
//  · maxLuces: luces puntuales a la vez, las más cercanas a la cámara (cada una cuesta en todos los píxeles).
//  · resolucion: si no se llega a los FPS objetivo, el motor baja la resolución hasta `minima` (js/resolucion-dinamica.js).
//  · el resto se aplica al momento con escena.setFotorrealismo(): perfil de rendimiento (cascadas de sombra,
//    tamaño del mapa de sombras), resolución de render, bloom, SSAO, la hierba de pradera y el agua realista de los
//    lagos (WateryJS; el lago clásico en Baja).
// Sin Three.js ni DOM: se puede probar con node --test.

import { trasPerder } from '../../../js/memoria-grafica.js';
import { calidadDispositivo, medidaDispositivo } from '../../../js/calidad-dispositivo.js';

export const MAPA = 'apps/cronicas/mundo/cronicas-umbral-roto.blueprint.json';
export const CLAVE_CALIDAD = 'cronicas-umbral-roto.calidad';

export const NIVELES = {
  baja: {
    nombre: 'Baja', desc: 'Móviles y equipos modestos: sin sombras ni hierba, resolución reducida y sin bloom.',
    base: 'baja', perfil: 'movil', pixelRatio: 0.85, bloom: false, ssao: false, hierba: false, aguaRealista: false, maxLuces: 3,
    resolucion: { objetivo: 60, minima: 0.65 }
  },
  media: {
    nombre: 'Media', desc: 'Equilibrada: sombras en cascada, hierba y bloom a resolución estándar, que baja sola si hace falta.',
    base: 'media', perfil: 'equilibrado', pixelRatio: 1.25, bloom: true, ssao: false, hierba: true, aguaRealista: true, maxLuces: 4,
    resolucion: { objetivo: 60, minima: 0.8 }
  },
  alta: {
    nombre: 'Alta', desc: 'Máxima: resolución nativa (hasta 2×), oclusión ambiental (SSAO) y todos los efectos. Si no llega a 60 FPS, baja sola la resolución.',
    base: 'media', perfil: 'cinematografico', pixelRatio: 2, bloom: true, ssao: true, hierba: true, aguaRealista: true, maxLuces: 4,
    resolucion: { objetivo: 60, minima: 0.9 }
  }
};

export const OPCIONES = ['auto', 'baja', 'media', 'alta'];

// pref: 'auto' | 'baja' | 'media' | 'alta'. Devuelve el nivel concreto.
export function resolverCalidad(pref, tactil, almacen) {
  if (NIVELES[pref]) return pref;
  return calidadDispositivo({ tactil, mapa: MAPA, almacen });
}
export const calidadMedida = almacen => !!medidaDispositivo(MAPA, almacen);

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
  escena.o.maxLuces = n.maxLuces;
  escena.o.resolucionDinamica = n.resolucion;
  escena.o.pradera = n.hierba; // el motor respeta esta preferencia al reconstruir la pradera
  if (escena.setFotorrealismo) {
    escena.setFotorrealismo({ perfil: n.perfil, pixelRatio: n.pixelRatio, bloom: n.bloom, ssao: n.ssao, autoFps: false }, { sinReconstruir: true });
  }
  if (escena.pradera && escena.pradera.setVisible) escena.pradera.setVisible(n.hierba);
  aplicarAguaRealista(escena, n.aguaRealista);
  return n;
}

// Lagos con «agua realista» en el Blueprint (lake.realistic → props.realista): los deja así o los pasa al agua
// clásica. El valor del Blueprint se recuerda aparte, así que se puede volver a activar.
const realistaBlueprint = new WeakMap();
export function aplicarAguaRealista(escena, activa) {
  const els = escena && escena.esc && escena.esc.elementos;
  if (!els) return 0;
  let cambios = 0, encendidos = 0;
  for (const el of els) {
    if (el.tipo !== 'lago' || !el.props) continue;
    if (!realistaBlueprint.has(el)) realistaBlueprint.set(el, !!el.props.realista);
    const v = !!activa && realistaBlueprint.get(el);
    if (v) encendidos++;
    if (!!el.props.realista !== v) { el.props.realista = v; cambios++; }
    if (!v) {
      // vuelve a mostrar la lámina clásica (WateryJS la oculta mientras dibuja el lago)
      const g = escena.objetos && escena.objetos.get(el.id);
      if (g) g.traverse(o => { if (o.userData && o.userData.aguaLago) o.visible = true; });
    }
  }
  const lw = escena.lagosWatery;
  if (cambios && lw) { lw._firma = '#'; if (!encendidos) lw.activos = []; }
  return encendidos;
}

// Memoria: tamaño máximo de las texturas (crearMundo({ texturas })). En un móvil los mapas grandes no caben con las fotos
// enteras y en su pantalla no se nota; 0, sin límite.
export const CLAVE_LIGERO = 'cronicas-umbral-roto.ligero', CLAVE_PERDIDA = 'cronicas-umbral-roto.perdida';
export function texturasDe(nivel, { tactil = false, movil = false, ligero = false } = {}) {
  if (ligero || movil || nivel === 'baja') return 512; // en un teléfono, Alta con fotos de 1024 pasaba de 850 MB
  return tactil && nivel === 'media' ? 1024 : 0;
}
// Un teléfono y no una tableta, por el lado corto de su pantalla
export const esMovil = (tactil, pantalla = globalThis.screen) => !!(tactil && pantalla && Math.min(pantalla.width, pantalla.height) <= 600);
// Aviso cuando el navegador finge ser de ordenador y encoge la página (escala: js/escala-pagina.js)
export const avisoSitioOrdenador = (tactil, escala) => tactil && escala < 0.7 ? 'El navegador está en modo «Sitio de ordenador» y todo sale pequeño. Quítalo en su menú (⋮) para ver bien los botones.' : null;
export function leerLigero(almacen = globalThis.localStorage) { try { return almacen.getItem(CLAVE_LIGERO) === '1'; } catch (e) { return false; } }
// Lo que elija el jugador empieza de cero
export function olvidarPerdidas(almacen = globalThis.localStorage) { try { almacen.removeItem(CLAVE_LIGERO); almacen.removeItem(CLAVE_PERDIDA); } catch (e) { /* sin almacenamiento */ } }
// La gráfica se ha caído: apunta los ajustes con los que volver. Devuelve qué hacer ('repetir', 'ligero', 'baja', 'parar')
export function apuntarPerdida(oculta, almacen = globalThis.localStorage, ahora = Date.now()) {
  try {
    let antes = null; try { antes = JSON.parse(almacen.getItem(CLAVE_PERDIDA)); } catch (e) { /* dañado */ }
    const r = trasPerder(antes, ahora, oculta);
    almacen.setItem(CLAVE_PERDIDA, JSON.stringify({ n: r.n, cuando: r.cuando }));
    if (r.que === 'ligero' || r.que === 'baja') almacen.setItem(CLAVE_LIGERO, '1');
    if (r.que === 'baja') guardarPreferencia('baja', almacen);
    return r.que;
  } catch (e) { return 'parar'; } // sin dónde apuntarlo no se sabría cuándo parar
}
export const TEXTO_PERDIDA = {
  repetir: 'El móvil cerró los gráficos mientras no mirabas. Tu partida está guardada.',
  ligero: 'La gráfica del dispositivo se paró. Tu partida está guardada y ahora le pido menos.',
  baja: 'La gráfica volvió a pararse. Tu partida está guardada y he puesto la calidad Baja.',
  parar: 'La gráfica de este dispositivo se para con este mapa. Tu partida está guardada. Puedes buscar qué pieza lo causa.'
};

// Contador de FPS en pantalla: apagado por defecto en móviles (tapa), encendido en ordenador. Se cambia en «Calidad gráfica».
export const CLAVE_FPS = 'cronicas-umbral-roto.fps';
export function leerVerFps(tactil, almacen = globalThis.localStorage) {
  try { const v = almacen.getItem(CLAVE_FPS); return v === null ? !tactil : v === '1'; } catch (e) { return !tactil; }
}
export function guardarVerFps(ver, almacen = globalThis.localStorage) {
  try { almacen.setItem(CLAVE_FPS, ver ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
}

// Texto con lo que ha tardado la carga. t: milisegundos desde que se abrió la página en cada etapa
// { codigo (programa descargado), mundo (mundo construido), titulo (todo listo: primeros fotogramas, con sus shaders y texturas, y modelos) }
export function textoCarga(t) {
  if (!t || !(t.titulo > 0)) return '';
  const s = ms => (Math.max(0, ms) / 1000).toFixed(1).replace('.', ',');
  return `Carga: ${s(t.titulo)} s (programa ${s(t.codigo)} · mundo ${s(t.mundo - t.codigo)} · gráficos y personajes ${s(t.titulo - t.mundo)})`;
}
