// La Fragua Honda: el volcán donde los tres gremios forjaron la coraza del Guardián Colosal. Es la lección que hay que traerse para el grado A.
// La nieve enseña a no pararse; la arena, a no ceder el sitio; el fuego, a elegir cuándo: lo que está al rojo quema a quien le pega (rojo.js),
// así que se lleva hasta una cuba de temple, se vuelca, y entonces sí. Tres fraguas desatadas, y Brontes, que no se enteró de que habían acabado.
// Reglas y textos (sin Three.js ni DOM), probado en test/volcan.test.js. La escena está en js/volcan-escena.js y el mapa, en regiones.js.
// En la partida: volcan = { pedida, visitada, hablada, fraguas: [id], jefe, contada }.
import { CLASES, ganarMaterial, nivelGrado } from './armaduras.js';

// mira: hacia dónde da la boca de la fragua (grados; 0, al sur)
export const FRAGUAS = [
  { id: 'fuelle', nombre: 'Fragua del Fuelle', x: -40, z: 170, mira: -35, dicho: 'Los del Yunque pusieron el hierro. Aún hay quien le da al fuelle' },
  { id: 'ciega', nombre: 'Fragua Ciega', x: -60, z: -180, mira: 0, dicho: 'Los del Halcón cosieron las juntas a oscuras, para no ver lo que hacían' },
  { id: 'colada', nombre: 'Fragua de la Colada', x: 170, z: 130, mira: 180, dicho: 'Los del Velo echaron la voz en el molde, con el metal' }
];
export const CALDERA = { x: 200, z: -200, r: 42 };
// Las cubas de temple: dos por fragua y cuatro en la caldera. radio: hasta dónde moja al volcarla; frio: lo que tarda en volver a arder lo
// que se moja; llena: lo que tarda en estar llena otra vez (s)
export const CUBAS = [[-51, 160], [-29, 160], [-71, -170], [-49, -170], [160, 119], [181, 119], [184, -186], [216, -186], [184, -214], [216, -214]];
export const CUBA = { radio: 6.5, frio: 11, llena: 14 };

export const volcanNuevo = () => ({ pedida: false, visitada: false, hablada: false, fraguas: [], jefe: false, contada: false });
export function sanearVolcan(o) {
  const n = volcanNuevo(); if (!o || typeof o !== 'object') return n;
  for (const k of ['pedida', 'visitada', 'hablada', 'jefe', 'contada']) n[k] = !!o[k];
  n.fraguas = Array.isArray(o.fraguas) ? FRAGUAS.map(a => a.id).filter(id => o.fraguas.includes(id)) : [];
  if (n.jefe) n.fraguas = FRAGUAS.map(a => a.id);
  return n;
}

// Con el tercer contrato de un gremio cumplido. 'cerrado' (aún no toca) | 'pedir' | 'ir' | 'volver' (Brontes ya ha caído) | 'hecho', como en nieve.js
const listo = p => Object.keys(CLASES).some(c => nivelGrado(p, c) > 0 && p.gremios[c].hechos >= 3);
export function estadoVolcan(p) {
  const n = p.volcan; if (n.contada) return 'hecho'; if (n.jefe) return 'volver'; if (n.pedida || n.visitada) return 'ir';
  return listo(p) ? 'pedir' : 'cerrado';
}
export const puertaVolcan = p => p.lugar === 'volcan' || !['cerrado', 'pedir'].includes(estadoVolcan(p));
export const PAGA_VOLCAN = { ecos: 460, piezas: 10 };
export function contarVolcan(p, clase) { if (estadoVolcan(p) !== 'volver') return null; p.volcan.contada = true; p.ecos += PAGA_VOLCAN.ecos; ganarMaterial(p, CLASES[clase].material, PAGA_VOLCAN.piezas); return PAGA_VOLCAN; }

export const calderaAbierta = n => n.jefe || n.fraguas.length >= FRAGUAS.length;
export function calmarFragua(n, id) { if (n.fraguas.includes(id) || !FRAGUAS.some(a => a.id === id)) return null; n.fraguas.push(id); return { quedan: FRAGUAS.length - n.fraguas.length }; }

// ---- El eslabón: tres martillazos, y cada uno cuando el hierro está amarillo ----
// calor: 0 (negro) a 1 (blanco). Rojo aún está duro; blanco se deshace. Cada golpe bueno lo enfría y el siguiente se calienta más deprisa
export const HIERRO = { golpes: 3, bien: [0.64, 0.88], tarda: [3.4, 2.7, 2.1], pasa: 1.12 };
export const hierroNuevo = id => ({ id, golpes: 0, calor: 0 });
// Avanza dt segundos. Devuelve 'pasado' si se ha quedado en el fuego de más (y vuelve a empezar ese golpe), o null
export function calentar(q, dt) { q.calor += dt / HIERRO.tarda[Math.min(q.golpes, HIERRO.tarda.length - 1)]; if (q.calor < HIERRO.pasa) return null; q.calor = 0; return 'pasado'; }
// Un martillazo: 'bien' | 'hecho' (el último) | 'frio' | 'blando'
export function martillar(q) {
  const c = q.calor; q.calor = 0; if (c < HIERRO.bien[0]) return 'frio'; if (c > HIERRO.bien[1]) return 'blando';
  return ++q.golpes >= HIERRO.golpes ? 'hecho' : 'bien';
}

// Los pasos de la lección, en orden: los usan la guía del volcán y el capítulo VIII de historia.js
export const PASOS = [
  { va: 'candela', texto: () => 'Busca a Candela junto a la hoguera del Yunque Frío', hecho: n => n.hablada || n.fraguas.length > 0 || n.jefe },
  { va: 'fragua', texto: n => `Calma las tres fraguas (${n.fraguas.length}/${FRAGUAS.length}): vence al capataz y forja su eslabón`, hecho: calderaAbierta },
  { va: 'caldera', texto: () => 'La caldera se ha quedado sin aire: vence a Brontes, el forjador', hecho: n => n.jefe },
  { va: 'puerta', texto: () => 'Vuelve al Valle de los Gremios y cuéntaselo a quien dirige tu gremio', hecho: n => n.contada }
];
export const pasoVolcan = p => PASOS.find(x => !x.hecho(p.volcan)) || null;

// ---- La gente del Yunque Frío (0 al llegar, 1 con las fraguas a medias, 2 con la caldera abierta, 3 al acabar) ----
export const momento = n => (n.jefe ? 3 : calderaAbierta(n) ? 2 : n.hablada || n.fraguas.length ? 1 : 0);
export const CANDELA = [
  'No te arrimes a esa piedra, que quema. ¿Te mandan los gremios? Ya era hora. Aquí hicieron la coraza del Guardián Colosal: el Yunque puso el hierro, el Halcón las juntas y el Velo la voz. Luego apagaron y se fueron. Pero nadie avisó a Brontes, y sigue forjando corazas para quien venga. Las tres fraguas le dan aire. En cada una hay un capataz: al rojo no le hagas nada, que te quemas tú. Llévalo junto a una cuba, vuélcala, y en frío se parte. Después forja el eslabón. Con los tres se cierra el fuelle grande.',
  'El hierro habla con el color. Negro, no te oye. Rojo, te devuelve el golpe. Blanco, se te deshace. Amarillo: ahí. No es cuestión de fuerza, es de cuándo.',
  'Tres eslabones, y el fuelle grande está cerrado. Escucha: no se oye. La caldera se está enfriando y ya se puede entrar. Dentro hay cuatro cubas. Brontes también se apaga un momento cuando descarga el martillo. Y no le odies: le mandaron trabajar y nadie le mandó parar.',
  'Se ha sentado. Lleva ahí desde esta mañana, con el martillo en las rodillas, mirando cómo se enfría. Ha dicho una cosa: que la coraza del Guardián la templó con prisa. Ya sabes lo que eso significa. Ve a que te forjen lo tuyo, y que no tengan prisa.'
];
export const FRASES = {
  roque: [['Yo venía a por chatarra. Llevo once años aquí.', 'Si algo brilla en el suelo, no lo cojas. Me falta medio guante por eso.'], ['Los lagartos se apagan solos cuando escupen. Es entonces.', 'El toro rojo no frena. Pero la cuba tampoco se aparta.'], ['¿Has cerrado el fuelle? Anda, si oigo a los pájaros. No, no hay pájaros. Oigo que no los hay.'], ['Hoy he tocado una piedra y estaba fría. He llorado un poco. No lo cuentes.']],
  amaya: [['Traigo el agua de las cubas desde el deshielo. Cada gota, a cuestas.', 'En la explanada del norte hay algo tumbado que respira hierro. No es de Brontes. Es más viejo.'], ['Las cubas se llenan solas, si les das un rato. Hay un caño por debajo.'], ['Llévate agua. Ya sé que es una caldera. Por eso.'], ['Ahora que no hace falta el agua, a ver qué hago yo con los hombros que he echado.']]
};
export const fraseVolcan = (id, n, i = 0) => { const l = FRASES[id] && FRASES[id][momento(n)]; return l ? l[i % l.length] : ''; };

export const GENTE_VOLCAN = [
  { id: 'candela', nombre: 'Candela, la última fundidora', modelo: 'tejedora', falda: true, papel: 'quieto', trasnocha: true, x: -153.6, z: 45.4, mira: [-170, 36], frases: true, voz: { tono: 164, garganta: 1.02, ritmo: 0.94 } },
  { id: 'roque', nombre: 'Roque, chatarrero', modelo: 'mercader', trasnocha: true, casa: { x: -186, z: 60 }, sitios: [{ x: -166.4, z: 45, mira: [-160, 40] }, { x: -194, z: 34, mira: [-204, 36] }], frases: true, voz: { tono: 108, garganta: 0.95 } },
  { id: 'amaya', nombre: 'Amaya, aguadora de las cubas', modelo: 'panadera', falda: true, trasnocha: true, casa: { x: -140, z: 14 }, sitios: [{ x: -159, z: 32.6, mira: [-160, 40] }, { x: -128, z: 40, mira: [-110, 40] }], frases: true, voz: { tono: 204, garganta: 1.12 } }
];
