// El Corro de los Doce: el examen que pasaba quien iba a subir a la cumbre, y la lección que hay que traerse para el grado SR. Tres rondas con
// los otros tres héroes al lado (no pararse, no ceder el sitio, elegir cuándo: lo que enseñaron la nieve, la arena y el fuego) y un duelo a
// solas con el propio reflejo (reflejo.js). Cada ronda da tres votos; el duelo, los tres últimos. Quien lo pasa sube a la cumbre acompañado.
// Reglas y textos (sin Three.js ni DOM), probado en test/corro.test.js. La escena está en js/corro-escena.js y el mapa, en regiones.js.
// En la partida: corro = { pedida, visitada, hablada, rondas: [id], jefe, contada }. jefe: el reflejo ya ha caído.
import { CLASES, ganarMaterial, nivelGrado } from './armaduras.js';

export const CORRO = { x: 0, z: -20, r: 27, votos: 33 }; // el enlosado y a qué distancia están las doce piedras
// oleadas: quién sale (bestiario.js), al caer los anteriores
export const RONDAS = [
  { id: 'frio', nombre: 'La ronda del frío', lema: 'No te pares: donde te quedes, cae hielo', color: '#8fdcff', oleadas: [['sabrak', 'sabrak', 'hollow'], ['hollow', 'umgorr'], ['umgorr', 'sabrak', 'sabrak', 'hollow']] },
  { id: 'arena', nombre: 'La ronda de la arena', lema: 'No cedas el sitio: aguanta en el círculo del centro', color: '#ffcf6a', oleadas: [['ankrath', 'zahrakan', 'ankrath'], ['anhur', 'zahrakan'], ['anhur', 'ankrath', 'zahrakan', 'zahrakan']] },
  { id: 'fuego', nombre: 'La ronda del fuego', lema: 'Elige cuándo: con cada campanada se apagan', color: '#ff8a4a', oleadas: [['demonio_salamandra', 'demonio_lagarto'], ['demonio_toro', 'demonio_salamandra'], ['durgrim', 'demonio_lagarto']] }
];
// Los nombres de las piedras, por orden: las tres primeras votan en la primera ronda, y así
export const VOTOS = ['Aldara', 'Teón', 'Mirra', 'Ibon', 'Nadir', 'Orvan', 'Sira', 'Ulán', 'el Primer Guardián', 'el Ermitaño', 'Breda', 'Vharek'];
export const VIDA = 1.35; // aguantan más que los de sus tierras: aquí sois cuatro
export const HIELO = { cada: 2.3, radio: 2.7, avisa: 1.05, dano: 15 };                  // cae donde esté el jugador
export const SITIO = { radio: 8, dura: 42, oleadas: [0, 14, 28], solo: 3, pierde: 1.6 }; // como los relojes de Nahir, pero sin perder del todo
export const CAMPANA = { cada: 8.5, avisa: 1.6, dura: 4.2 };                             // cada cuánto suena y lo que tardan en volver a arder
const PAUSA = 1.6; // s entre que cae el último y salen los siguientes

export const corroNuevo = () => ({ pedida: false, visitada: false, hablada: false, rondas: [], jefe: false, contada: false });
export function sanearCorro(o) {
  const n = corroNuevo(); if (!o || typeof o !== 'object') return n;
  for (const k of ['pedida', 'visitada', 'hablada', 'jefe', 'contada']) n[k] = !!o[k];
  n.rondas = RONDAS.map(r => r.id).filter(id => Array.isArray(o.rondas) && o.rondas.includes(id));
  if (n.jefe) n.rondas = RONDAS.map(r => r.id);
  return n;
}

// Con el grado A y los tres contratos de un gremio. 'cerrado' | 'pedir' | 'ir' | 'volver' | 'hecho', como en nieve.js
const listo = p => Object.keys(CLASES).some(c => nivelGrado(p, c) >= 4 && p.gremios[c].hechos >= 3);
export function estadoCorro(p) {
  const n = p.corro; if (n.contada) return 'hecho'; if (n.jefe) return 'volver'; if (n.pedida || n.visitada) return 'ir';
  return listo(p) ? 'pedir' : 'cerrado';
}
export const puertaCorro = p => p.lugar === 'corro' || !['cerrado', 'pedir'].includes(estadoCorro(p));
export const PAGA_CORRO = { ecos: 620, piezas: 14 };
export function contarCorro(p, clase) { if (estadoCorro(p) !== 'volver') return null; p.corro.contada = true; p.ecos += PAGA_CORRO.ecos; ganarMaterial(p, CLASES[clase].material, PAGA_CORRO.piezas); return PAGA_CORRO; }

export const votos = n => n.rondas.length * 3 + (n.jefe ? 3 : 0);
export const espejoAbierto = n => n.jefe || n.rondas.length >= RONDAS.length;
export const rondaQueToca = n => RONDAS.find(r => !n.rondas.includes(r.id)) || null;
export function ganarRonda(n, id) { const r = rondaQueToca(n); if (!r || r.id !== id) return null; n.rondas.push(id); return { quedan: RONDAS.length - n.rondas.length, votan: VOTOS.slice(votos(n) - 3, votos(n)) }; }
// ¿Suben los otros tres a la cumbre? Solo si los Doce han dicho que sí
export const acompanan = p => !!p.corro.jefe;

// ---- Una ronda ----
export const rondaNueva = id => ({ id, t: 0, oleada: 0, pausa: 0, sitio: 0, hielo: HIELO.cada, campana: CAMPANA.cada });
// Avanza dt segundos. vivos: enemigos de la ronda en pie; dentro: si el jugador está en el círculo del centro. Devuelve lo que pasa, en orden:
// 'oleada' (que salga oleadas[q.oleada - 1]), 'hielo' (cae uno donde esté), 'aviso' y 'campana' (se apagan los de fuego), 'hecho'
export function avanzarRonda(q, dt, vivos, dentro) {
  const R = RONDAS.find(r => r.id === q.id), l = [], n = R.oleadas.length; q.t += dt;
  const sale = () => { q.oleada++; q.pausa = 0; l.push('oleada'); };
  if (q.id === 'arena') {
    q.sitio = Math.max(0, Math.min(SITIO.dura, q.sitio + dt * (dentro ? (vivos || !q.oleada ? 1 : SITIO.solo) : -SITIO.pierde)));
    if (q.oleada < n && q.sitio >= SITIO.oleadas[q.oleada]) sale(); else if (q.sitio >= SITIO.dura) l.push('hecho');
    return l;
  }
  if (!vivos) { q.pausa += dt; if (!q.oleada || q.pausa >= PAUSA) { if (q.oleada < n) sale(); else { l.push('hecho'); return l; } } }
  if (q.id === 'frio' && (q.hielo -= dt) <= 0) { q.hielo = HIELO.cada; l.push('hielo'); }
  if (q.id === 'fuego') { const a = q.campana; q.campana -= dt; if (a > CAMPANA.avisa && q.campana <= CAMPANA.avisa) l.push('aviso'); if (q.campana <= 0) { q.campana = CAMPANA.cada; l.push('campana'); } }
  return l;
}

// Los pasos de la lección, en orden: los usan la guía del Corro y el capítulo IX de historia.js
export const PASOS = [
  { va: 'ermitano', texto: () => 'El Ermitaño ha subido antes que tú: habla con él junto a la hoguera', hecho: n => n.hablada || n.rondas.length > 0 || n.jefe },
  { va: 'corro', texto: n => `Gana las tres rondas del Corro, con los demás a tu lado (${votos(n)}/12 votos)`, hecho: espejoAbierto },
  { va: 'espejo', texto: () => 'Faltan tres votos: mírate en el espejo del centro. Esto te toca a solas', hecho: n => n.jefe },
  { va: 'puerta', texto: () => 'Vuelve al Valle de los Gremios y cuéntaselo a quien dirige tu gremio', hecho: n => n.contada }
];
export const pasoCorro = p => PASOS.find(x => !x.hecho(p.corro)) || null;

// ---- El Ermitaño (0 al llegar, 1 con las rondas a medias, 2 ante el espejo, 3 al acabar) ----
export const momento = n => (n.jefe ? 3 : espejoAbierto(n) ? 2 : n.hablada || n.rondas.length ? 1 : 0);
export const ERMITANO = [
  'Has tardado. Yo tardé más, la primera vez. Aquí nos sentábamos los doce antes de mandar a nadie a la cumbre, y no subía quien no tuviera los doce votos. Vharek no quiso pasar por aquí: dijo que no le hacía falta. Ya sabes cómo acabó. Tres rondas: la del frío, la de la arena y la del fuego. Las lecciones ya te las sabes. Lo nuevo es que los otros tres están ahí, contigo. Fíjate en lo que hace cada cual.',
  'Las piedras se encienden cuando su dueño dice que sí. La mía también está ahí, pero no te voy a decir cuál. Toca el espejo del centro cuando quieras empezar la siguiente.',
  'Nueve. Hacía siglos que no veía nueve. Los tres que faltan no se ganan peleando con otros. Mírate en el espejo: sabe lo mismo que tú y pega con lo tuyo. Si repites un golpe, lo aprende y lo para. Cambia, y dale justo después de que él se vacíe. Y no dejes que los demás entren: esto es solo tuyo.',
  'Doce. ¿Has visto cuál se encendió la última? La de Vharek. Ese voto nos lo debía desde hacía mucho. Ve a que te hagan lo que llevábamos nosotros. Y cuando subas, no subas a solas: para eso era todo esto.'
];
export const GENTE_CORRO = [
  { id: 'ermitano', nombre: 'Ermitaño, el último de los Doce', cuerpo: 'ermitano', x: 9.6, z: 74.2, mira: [2, 84], voz: { tono: 94, ritmo: 0.85, temblor: 0.7 } }
];
// Lo que suelta alguien del grupo al empezar cada ronda (habla quien toque de los tres que no llevas)
export const GRITOS = {
  frio: { arquera: 'Mira arriba, no solo al frente.', sombra: 'Quieto no se queda nadie. ¿Verdad?', vitral: 'El hielo avisa. Hazle caso.', draconico: 'Moveos. Yo cubro lo que pueda.' },
  arena: { draconico: 'De aquí no nos sacan.', vitral: 'El centro es nuestro. Un rato más.', arquera: 'Yo limpio lo de lejos. Tú no salgas.', sombra: '¿Aguantar el sitio? Qué aburrido. Venga.' },
  fuego: { vitral: 'Espera a la campana. Espera…', arquera: 'No gastes. Cuando se apaguen, todo.', draconico: 'Cuando suene, a por ellos.', sombra: 'Diles que toquen ya esa campana.' }
};
export const gritoDe = (id, grupo, n) => { const l = grupo.filter(k => GRITOS[id][k]); return l.length ? { quien: l[n % l.length], texto: GRITOS[id][l[n % l.length]] } : null; };
