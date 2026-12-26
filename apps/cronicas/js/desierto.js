// Las Arenas de Nahir: donde los gremios mandaron a cuarenta y volvieron doce. Es la lección que hay que traerse para forjar el grado B.
// La nieve enseña a no pararse; la arena, a no ceder el sitio: tres relojes de sol que se defienden sin salir de su círculo, y Nekhemet.
// Reglas y textos (sin Three.js ni DOM), probado en test/desierto.test.js. La escena está en js/desierto-escena.js y el mapa, en regiones.js.
// En la partida: desierto = { pedida, visitada, hablada, relojes: [id], jefe, contada }.
import { CLASES, ganarMaterial, nivelGrado } from './armaduras.js';

// oleadas: lo que sale de la arena mientras se aguanta, a los segundos de RELOJ.oleadas (o antes, si ya no queda nadie en pie)
export const RELOJES = [
  { id: 'dunas', nombre: 'Reloj de las Dunas', x: 0, z: 30, dicho: 'La primera hora: aquí aprendieron a no salir corriendo', oleadas: [['ankrath'], ['ankrath', 'zahrakan'], ['zahrakan', 'zahrakan']] },
  { id: 'garganta', nombre: 'Reloj de la Garganta', x: -70, z: -205, dicho: 'La segunda hora: entre dos paredes no hay adónde ir', oleadas: [['horakh'], ['zahrakan', 'ankrath'], ['horakh', 'zahrakan']] },
  { id: 'colosos', nombre: 'Reloj de los Colosos', x: 115, z: 205, dicho: 'La tercera hora: la última que contaron los cuarenta', oleadas: [['anhur'], ['ankrath', 'ankrath'], ['anhur', 'horakh']] }
];
// radio: el círculo de piedra. dura: segundos que hay que aguantar dentro. solo: cuánto corre el sol si no queda nadie en pie. pierde: lo que
// retrocede por segundo si se sale; con el reloj a cero y al menos margen segundos fuera, la prueba se acaba
export const RELOJ = { radio: 9, dura: 45, oleadas: [0, 14, 29], solo: 3, pierde: 2.2, margen: 4 };
export const TUMBA = { x: 215, z: -218, r: 40 }, LOSAS = [[202, -206], [228, -206], [202, -230], [228, -230]];
export const LOSA = { r: 3.2, reposo: 24 }; // metros y segundos que tarda en volver a estar entera

export const desiertoNuevo = () => ({ pedida: false, visitada: false, hablada: false, relojes: [], jefe: false, contada: false });
export function sanearDesierto(o) {
  const n = desiertoNuevo(); if (!o || typeof o !== 'object') return n;
  for (const k of ['pedida', 'visitada', 'hablada', 'jefe', 'contada']) n[k] = !!o[k];
  n.relojes = Array.isArray(o.relojes) ? RELOJES.map(a => a.id).filter(id => o.relojes.includes(id)) : [];
  if (n.jefe) n.relojes = RELOJES.map(a => a.id);
  return n;
}

// Con el segundo contrato de un gremio cumplido. 'cerrado' (aún no toca) | 'pedir' | 'ir' | 'volver' (Nekhemet ya ha caído) | 'hecho', como en nieve.js
const listo = p => Object.keys(CLASES).some(c => nivelGrado(p, c) > 0 && p.gremios[c].hechos >= 2);
export function estadoDesierto(p) {
  const n = p.desierto; if (n.contada) return 'hecho'; if (n.jefe) return 'volver'; if (n.pedida || n.visitada) return 'ir';
  return listo(p) ? 'pedir' : 'cerrado';
}
export const puertaDesierto = p => p.lugar === 'desierto' || !['cerrado', 'pedir'].includes(estadoDesierto(p));
export const PAGA_DESIERTO = { ecos: 320, piezas: 8 };
export function contarDesierto(p, clase) { if (estadoDesierto(p) !== 'volver') return null; p.desierto.contada = true; p.ecos += PAGA_DESIERTO.ecos; ganarMaterial(p, CLASES[clase].material, PAGA_DESIERTO.piezas); return PAGA_DESIERTO; }

export const tumbaAbierta = n => n.jefe || n.relojes.length >= RELOJES.length;
export function despertarReloj(n, id) { if (n.relojes.includes(id) || !RELOJES.some(a => a.id === id)) return null; n.relojes.push(id); return { quedan: RELOJES.length - n.relojes.length }; }

// ---- Aguantar en un reloj ----
export const pruebaNueva = id => ({ id, t: 0, oleada: 0, fuera: 0 });
// Avanza dt segundos. vivos: enemigos de la prueba que siguen en pie. Devuelve 'oleada' (que salga RELOJES[…].oleadas[p.oleada - 1]), 'hecho', 'perdida' o null
export function aguantar(p, dt, dentro, vivos) {
  const quedan = p.oleada < RELOJ.oleadas.length;
  if (!dentro) { p.t = Math.max(0, p.t - RELOJ.pierde * dt); p.fuera += dt; return p.t === 0 && p.fuera >= RELOJ.margen ? 'perdida' : null; }
  p.fuera = 0; p.t = Math.min(RELOJ.dura, p.t + dt * (vivos || !p.oleada ? 1 : RELOJ.solo));
  if (quedan && p.t >= RELOJ.oleadas[p.oleada]) { p.oleada++; return 'oleada'; }
  return p.t >= RELOJ.dura ? 'hecho' : null;
}

// Los pasos de la lección, en orden: los usan la guía de las arenas y el capítulo VI de historia.js
export const PASOS = [
  { va: 'zulema', texto: () => 'Busca a Zulema junto a la hoguera del Pozo', hecho: n => n.hablada || n.relojes.length > 0 || n.jefe },
  { va: 'reloj', texto: n => `Despierta los relojes de sol de Nahir (${n.relojes.length}/${RELOJES.length}). Aguanta dentro del círculo`, hecho: tumbaAbierta },
  { va: 'tumba', texto: () => 'La tumba se ha abierto: vence a Nekhemet, el que venció a los cuarenta', hecho: n => n.jefe },
  { va: 'puerta', texto: () => 'Vuelve al Valle de los Gremios y cuéntaselo a quien dirige tu gremio', hecho: n => n.contada }
];
export const pasoDesierto = p => PASOS.find(x => !x.hecho(p.desierto)) || null;

// ---- La gente del Pozo (0 al llegar, 1 con los relojes a medias, 2 con la tumba abierta, 3 al acabar) ----
export const momento = n => (n.jefe ? 3 : tumbaAbierta(n) ? 2 : n.hablada || n.relojes.length ? 1 : 0);
export const ZULEMA = [
  'Bebe primero. Luego hablamos. ¿Sabes por qué los llaman los Doce? Porque de aquí volvieron doce. Los gremios habían mandado a cuarenta. Nekhemet, el faraón de Nahir, no quería morirse, y se hizo de arena. Aguantaron tres días de pie sobre la piedra, hasta encerrarlo. Quien echó a correr no volvió. Los relojes de sol marcaban sus guardias, y se han parado. Tócalos y no salgas del círculo hasta que el sol dé la vuelta. Vendrán a por ti. Que vengan.',
  'Si sales del círculo, el sol retrocede. Y si los tumbas a todos, corre más deprisa. No hay más ciencia. Bueno, sí: bebe.',
  'Los tres marcan la hora. Y la tumba se ha abierto, que es lo que menos me gustaba del plan. Nekhemet se hunde en la arena y sale justo debajo de ti. Pero la arena no atraviesa la piedra: cuando se hunda, sube a una losa y no te muevas. Hace falta valor para quedarse quieto. Las losas se parten, así que ten otra pensada.',
  'Cuarenta nombres hay grabados en el Pozo, por dentro, donde solo los ve quien baja a por agua. Esta tarde he tallado uno más, pero por fuera: el tuyo. Vuelve con los tuyos. Te has ganado algo mejor que esa armadura.'
];
export const FRASES = {
  farid: [['Los burros no pasan del reloj de las dunas. Los burros no son tontos.', 'De noche se oye a alguien contar. Llega a doce y vuelve a empezar.'], ['El escorpión avisa: mira el círculo del suelo. El halcón, también, pero desde más lejos.', 'Al chacal grande no lo vas a parar. Apártate, y luego pégale.'], ['¿La tumba, abierta? Pues ya tengo los burros cargados.'], ['Hoy ha venido una caravana. ¡Una caravana! No sabía ni qué cobrarles.']],
  nadia: [['El Pozo no se ha secado nunca. Ni en los tres días de los cuarenta.', 'Mi abuela decía que los colosos son los que no volvieron. Tienen la misma cara de sueño.'], ['Otro reloj en marcha. Desde aquí se ve la luz.'], ['Lleva agua. Allí abajo no hay más que polvo y mal genio.'], ['¿Oyes? Nada. Ni una duna se mueve.']]
};
export const fraseDesierto = (id, n, i = 0) => { const l = FRASES[id] && FRASES[id][momento(n)]; return l ? l[i % l.length] : ''; };

export const GENTE_DESIERTO = [
  { id: 'zulema', nombre: 'Zulema, guarda del Pozo', modelo: 'hortelana', falda: true, papel: 'quieto', trasnocha: true, x: -143.4, z: 45.6, mira: [-160, 36], frases: true, voz: { tono: 172, garganta: 1.1, ritmo: 0.9 } },
  { id: 'farid', nombre: 'Farid, arriero', modelo: 'mercader', trasnocha: true, casa: { x: -178, z: 56 }, sitios: [{ x: -156.4, z: 45, mira: [-150, 40] }, { x: -186, z: 38, mira: [-196, 40] }], frases: true, voz: { tono: 116, garganta: 0.97 } },
  { id: 'nadia', nombre: 'Nadia, aguadora', modelo: 'panadera', falda: true, trasnocha: true, casa: { x: -132, z: 18 }, sitios: [{ x: -149, z: 32.6, mira: [-150, 40] }, { x: -146, z: 66, mira: [-150, 90] }], frases: true, voz: { tono: 212, garganta: 1.15 } }
];
