// Sierra Callada: la montaña donde los Doce pasaron su primer invierno, y la lección que hay que traerse para forjar el grado C.
// Reglas y textos (sin Three.js ni DOM), probado en test/nieve.test.js. La escena está en js/nieve-escena.js y el mapa, en regiones.js.
// En la partida: nieve = { pedida, visitada, hablada, almenaras: [id], jefe, contada }.
import { CLASES, ganarMaterial, nivelGrado } from './armaduras.js';

export const ALMENARAS = [
  { id: 'mudo', nombre: 'Almenara del Bosque Mudo', x: -200, z: 66, dicho: 'Aquí los árboles no hacen ruido. Lo que caza entre ellos, tampoco' },
  { id: 'dientes', nombre: 'Almenara de los Dientes', x: 205, z: 8, dicho: 'El aire corta. Arriba, algo afila los colmillos' },
  { id: 'puerto', nombre: 'Almenara del Puerto', x: -165, z: -158, dicho: 'Desde aquí se ve el glaciar, y él te ve a ti' }
];
export const GUARDIA = 26; // metros a los que cuentan los guardianes de una almenara
// El Glaciar: el centro del hielo, el muro de ventisca que lo cierra y las tres piras
export const GLACIAR = { x: 60, z: -236, r: 40 }, PIRAS = [[38, -224], [82, -224], [60, -258]];
export const PIRA = { abrigo: 6.5, reposo: 34 }; // metros que calienta y segundos que tarda en volver a prender

export const nieveNueva = () => ({ pedida: false, visitada: false, hablada: false, almenaras: [], jefe: false, contada: false });
export function sanearNieve(o) {
  const n = nieveNueva(); if (!o || typeof o !== 'object') return n;
  for (const k of ['pedida', 'visitada', 'hablada', 'jefe', 'contada']) n[k] = !!o[k];
  n.almenaras = Array.isArray(o.almenaras) ? ALMENARAS.map(a => a.id).filter(id => o.almenaras.includes(id)) : [];
  if (n.jefe) n.almenaras = ALMENARAS.map(a => a.id);
  return n;
}

const enGremio = p => Object.keys(CLASES).some(c => nivelGrado(p, c) > 0);
// 'cerrado' (aún no toca) | 'pedir' (quien dirige el gremio tiene que mandarte) | 'ir' | 'volver' (Cryon ya ha caído) | 'hecho'
export function estadoNieve(p) {
  const n = p.nieve; if (n.contada) return 'hecho'; if (n.jefe) return 'volver'; if (n.pedida || n.visitada) return 'ir';
  return enGremio(p) && (p.sellos.cascada || p.jefeDerrotado || p.libre) ? 'pedir' : 'cerrado';
}
export const puertaNieve = p => p.lugar === 'nieve' || !['cerrado', 'pedir'].includes(estadoNieve(p));
export const PAGA_NIEVE = { ecos: 220, piezas: 6 };
export function contarNieve(p, clase) { if (estadoNieve(p) !== 'volver') return null; p.nieve.contada = true; p.ecos += PAGA_NIEVE.ecos; ganarMaterial(p, CLASES[clase].material, PAGA_NIEVE.piezas); return PAGA_NIEVE; }

export const glaciarAbierto = n => n.jefe || n.almenaras.length >= ALMENARAS.length;
export function encenderAlmenara(n, id) { if (n.almenaras.includes(id) || !ALMENARAS.some(a => a.id === id)) return null; n.almenaras.push(id); return { quedan: ALMENARAS.length - n.almenaras.length }; }

// Los pasos de la lección, en orden: los usan la guía de la sierra y el capítulo IV de historia.js
export const PASOS = [
  { va: 'sabina', texto: () => 'Busca a Sabina junto a la hoguera del Refugio', hecho: n => n.hablada || n.almenaras.length > 0 || n.jefe },
  { va: 'almenara', texto: n => `Enciende las almenaras de Sierra Callada (${n.almenaras.length}/${ALMENARAS.length}). Entre fuego y fuego, no te pares`, hecho: glaciarAbierto },
  { va: 'glaciar', texto: () => 'El Glaciar se ha abierto: vence a Cryon, el último examen de los Doce', hecho: n => n.jefe },
  { va: 'puerta', texto: () => 'Vuelve al Valle de los Gremios y cuéntaselo a quien dirige tu gremio', hecho: n => n.contada }
];
export const pasoNieve = p => PASOS.find(x => !x.hecho(p.nieve)) || null;

// ---- El frío ----
// De 0 a 100. Sube al raso, baja junto a un fuego; con 100 se pierde vida hasta encontrar uno. Quien ya ha superado la lección lo
// aguanta (`curtido`), menos en la ventisca de Cryon
export const FRIO = { tope: 100, sube: 1.15, noche: 1.45, corre: 0.7, montado: 0.8, ventisca: 30, fuego: 26, curtido: 9, quita: 5, avisa: 65, matar: 9, vial: 55 };
export function enfriar(v, dt, { fuego, ventisca, curtido, noche, corre, montado } = {}) {
  const d = fuego ? -FRIO.fuego : ventisca ? FRIO.ventisca : curtido ? -FRIO.curtido : FRIO.sube * (noche ? FRIO.noche : 1) * (corre ? FRIO.corre : 1) * (montado ? FRIO.montado : 1);
  return Math.max(0, Math.min(FRIO.tope, v + d * dt));
}
export const curtido = p => p.nieve.jefe;

// ---- La gente del Refugio (en qué momento va la lección: 0 al llegar, 1 con las almenaras a medias, 2 con el Glaciar abierto, 3 al acabar) ----
export const momento = n => (n.jefe ? 3 : glaciarAbierto(n) ? 2 : n.hablada || n.almenaras.length ? 1 : 0);
export const SABINA = [
  'Pasa al fuego, que aquí se conversa sentado. Te mandan los gremios, ¿verdad? Hacía mucho. Los Doce pasaron su primer invierno en esta sierra: subieron con una armadura como la tuya y bajaron sabiendo llevarla. Lo que enseña el frío es corto: no te pares, y ten siempre pensado el siguiente fuego. Hay tres almenaras apagadas desde la noche de la grieta. Quien ronda cada una no te dejará encenderla: apártalo tú. Con las tres ardiendo se abre el Glaciar, y allí está el examen.',
  'Cada almenara que enciendes es un sitio donde volver a entrar en calor. Ve de fuego en fuego. Y si se te hielan los dedos, un vial ayuda.',
  'Las tres arden. Hacía siglos que no se veían desde aquí. Cryon ya sabe que subes: lo tallaron los Doce en el hielo para medirse con él, y la grieta le ha quitado la medida. Cuando levante la ventisca, corre a una pira. Cada pira aguanta una sola, así que no te quedes en la misma.',
  'Los Doce tardaron un invierno. Tú, un día. No se lo digas a nadie, que me quedo sin oficio. Baja al valle: esa armadura te viene pequeña.'
];
export const FRASES = {
  fruela: [['El sable de esos gatos corta el hielo. Si reculan, van a saltar.', 'Las huellas grandes no son de oso. Los osos, aquí, no dejan huella.'], ['Umgorr lanza el golpe de lado. Pégate a la espalda.', 'El caribú sin carne anda por los Dientes. No le mires los cuernos: mírale las manos.'], ['Yo al Glaciar no subo. Ya subí una vez.'], ['He vuelto a oír pájaros. Me había olvidado de cómo sonaban.']],
  nuria: [['Aquí no se apaga la lumbre ni para dormir. Somos tres y hacemos turnos.', '¿Has visto el corro de piedras? Hay doce, y en cada una, una marca de mano.'], ['Desde la ventana he visto arder una almenara. Se me ha caído el cazo.'], ['Si vas a subir, come algo. Nadie se ha arrepentido de subir comido.'], ['Esta noche dormimos los tres a la vez. ¡A la vez!']]
};
export const fraseNieve = (id, n, i = 0) => { const l = FRASES[id] && FRASES[id][momento(n)]; return l ? l[i % l.length] : ''; };

export const GENTE_NIEVE = [
  { id: 'sabina', nombre: 'Sabina, guarda del Refugio', modelo: 'tejedora', falda: true, papel: 'quieto', trasnocha: true, x: 7.2, z: 170, mira: [6, 184], frases: true, voz: { tono: 168, garganta: 1.08, ritmo: 0.88 } },
  { id: 'fruela', nombre: 'Fruela, trampero', modelo: 'carretero', trasnocha: true, casa: { x: 18, z: 190 }, sitios: [{ x: -5.6, z: 172.4, mira: [0, 176] }, { x: 10.5, z: 151, mira: [40, 90] }], frases: true, voz: { tono: 112, garganta: 0.98 } },
  { id: 'nuria', nombre: 'Nuria, cocinera del Refugio', modelo: 'panadera', falda: true, trasnocha: true, casa: { x: -18, z: 167 }, sitios: [{ x: -3.4, z: 180, mira: [0, 176] }, { x: -13, z: 172, mira: [0, 176] }], frases: true, voz: { tono: 206, garganta: 1.14 } }
];
