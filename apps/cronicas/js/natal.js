// Los pueblos donde nacieron los héroes: su gente, su mazmorra y lo que pasa allí. Datos y reglas (sin Three.js ni DOM), probado en
// test/natal.test.js. Los pasos de la historia de cada uno están en origenes.js; el mapa, en regiones.js; lo que se ve, en
// natal-escena.js (el pueblo) y raices-escena.js (la mazmorra).
//
// Un héroe con pueblo empieza en él (ORIGENES[heroe].lugar) y su prólogo se juega allí. Con el prólogo acabado, o con otro héroe, el
// pueblo está en paz y se puede visitar por su puerta del reino.
// En la partida: natal = { cantalba: { visitada, vistas, cofres, llave, reja (de la mazmorra), visto (la escena del jefe), llegado (la del pueblo) } }.
import { ORIGENES, pasoPrologo, unidos } from './origenes.js';

export const NATALES = {
  cantalba: {
    heroe: 'arquera', de: 'Cantalba',
    tipos: ['silvan', 'strigor', 'sthenos', 'dionae', 'sporul'], // los de la mazmorra y los del prólogo, además de los que rondan el mapa
    mazmorra: { id: 'raices_hondas', nombre: 'Las Raíces Hondas', lema: 'El bosque también crece hacia abajo' }
  }
};
export const NOMBRE_RAICES = NATALES.cantalba.mazmorra.nombre;

// ---- Cómo va su historia ----
const indice = (k, f) => ORIGENES[k].pasos.findIndex(f);
// El paso en curso, solo si es el héroe de este pueblo y su prólogo sigue aquí; si no, null
export const pasoNatal = (p, mapa) => (p.prologo && NATALES[mapa] && p.heroe === NATALES[mapa].heroe ? pasoPrologo(p) : null);
// ¿Ha pasado ya el paso de ese tipo? (con el prólogo acabado, o con otro héroe, todos)
export function pasado(p, mapa, tipo) { const k = NATALES[mapa].heroe; return !pasoNatal(p, mapa) || p.prologo.paso > indice(k, x => x.tipo === tipo); }
// Los pájaros vuelven con quien se los llevó
export const callado = (p, mapa) => !pasado(p, mapa, 'rescate');
// La puerta del reino, para quien puede tener algo que hacer allí: quien nació en él, o si ya va con el grupo
export const puertaNatal = mapa => p => p.lugar === mapa || p.heroe === NATALES[mapa].heroe || unidos(p).includes(NATALES[mapa].heroe);
// La de vuelta: a medias del prólogo nadie se va del pueblo
export const puertaSalida = mapa => p => { const x = pasoNatal(p, mapa); return !x || x.tipo === 'puerta' || x.tipo === 'llegar'; };
// La boca de la mazmorra: cerrada por las raíces hasta que la historia lleva hasta ella
export const bocaAbierta = (p, mapa) => { const x = pasoNatal(p, mapa); return !x || p.prologo.paso >= indice(NATALES[mapa].heroe, q => q.tipo === 'bajar'); };

// ---- La mazmorra ----
export const CAMPANA = { muda: 13, duelo: 15, aturde: 3, alto: 3.4, toca: 1.05 }; // s que tarda en volver a sonar (y con Silvan), s que aturde, m de alto y m a los que acierta un tiro
export const ECOS_COFRE = 25, ECOS_RICO = 70, ARCA = 'reclamo';
export const natalNuevo = () => Object.fromEntries(Object.keys(NATALES).map(k => [k, { visitada: false, vistas: [], cofres: [], llave: false, reja: false, visto: false, llegado: false }]));
export function sanearNatal(o) {
  const n = natalNuevo(); if (!o || typeof o !== 'object') return n;
  for (const [k, v] of Object.entries(n)) { const q = o[k]; if (!q) continue; for (const c of ['visitada', 'llave', 'reja', 'visto', 'llegado']) v[c] = !!q[c]; v.vistas = Array.isArray(q.vistas) ? q.vistas.filter(Number.isInteger) : []; v.cofres = Array.isArray(q.cofres) ? q.cofres.filter(t => typeof t === 'string') : []; }
  return n;
}
export function abrirCofreNatal(c, cofre) {
  if (c.cofres.includes(cofre.id)) return null; c.cofres.push(cofre.id);
  if (cofre.llave) { c.llave = true; return { llave: true, ecos: 10 }; }
  return cofre.rico ? { reliquia: ARCA, ecos: ECOS_RICO } : { ecos: ECOS_COFRE };
}
const salaDe = (plano, rol) => plano.espacios.find(e => e.rol === rol);
export const centroDe = e => { const r = e.rects[0]; return { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, piso: e.piso, e: e.id }; };
// Las tres salas con campana, en el orden de sus nombres; la sima (donde está la esquirla) y la del músico
export const CAMPANAS = ['La campana del alba', 'La campana del mediodía', 'La campana del relevo'];
export const salasCampana = plano => plano.espacios.filter(e => e.tipo === 'sala' && !['inicio', 'pozo', 'jefe', 'tesoro'].includes(e.rol)).slice(0, CAMPANAS.length);
export const sima = plano => salaDe(plano, 'pozo');
export const sala = plano => salaDe(plano, 'jefe');
// Quién espera en cada sala: [tipo, …]. Con su historia en marcha, donde ya ha sonado la campana no vuelve nadie
const RONDA = [['sporul', 'dionae'], ['sthenos', 'dionae', 'dionae'], ['sthenos', 'sthenos']];
export function poblacion(plano, hechas = []) {
  const l = []; salasCampana(plano).forEach((e, i) => { if (hechas.includes(i)) return; const q = plano.puntos.enemigos.filter(o => o.e === e.id), c = centroDe(e); RONDA[i].forEach((tipo, k) => { const s = q[k] || { x: c.x + (k - 1) * 2.2, z: c.z + 1.6, piso: e.piso, e: e.id }; l.push({ tipo, x: s.x, z: s.z, piso: s.piso, e: e.id }); }); });
  return l;
}
export const OLEADA = ['strigor', 'strigor', 'strigor'];

// ---- La gente de Cantalba. frases: con el bosque callado, con los pájaros de vuelta y cuando la grieta ya se ha cerrado ----
export const GENTE_CANTALBA = [
  { id: 'oriana', nombre: 'Oriana, guarda de la pajarera', corto: 'Oriana', modelo: 'tejedora', falda: true, papel: 'quieto', trasnocha: true, x: -146, z: 99, mira: [-131, 90], pelo: [62, 112, 130], voz: { tono: 156, garganta: 1.06, ritmo: 0.86 }, frases: [
    ['Tres lunas sin oírlos, y aún pongo agua limpia cada mañana. Manías de vieja.', 'Ivo tiene el oído de su madre. Oye cosas donde los demás oímos viento.'],
    ['Escucha. Ese es el mirlo de Maruxa. Desafina desde que nació.', 'Ve tranquila. La pajarera la cuida Ivo, y a Ivo lo cuido yo.'],
    ['La cumbre ya no se ve roja desde aquí. Se ve como cuando yo era niña.', 'Tu madre bajó una vez a esas raíces. Volvió cantando. Nunca dijo por qué.']] },
  { id: 'ivo', nombre: 'Ivo, hermano de Aelis', corto: 'Ivo', modelo: 'mozo', cuando: p => !callado(p, 'cantalba'), papel: 'quieto', trasnocha: true, alto: 0.92, x: -148.2, z: 97.4, mira: [-131, 90], voz: { tono: 262, garganta: 1.3, ritmo: 1.1 }, frases: [
    [], ['He puesto nombre a los tres mirlos nuevos. Uno se llama como tú, el que más chilla.', 'La flauta la he enterrado. Bueno, la he guardado. Bueno, está debajo de mi cama.'],
    ['¿De verdad había un gigante arriba? ¿De qué tamaño? ¿Como el Árbol Madre?', 'Cuando sea mayor guardaré yo la pajarera. Y también iré de aventuras. Los martes.']] },
  { id: 'breixo', nombre: 'Breixo, guarda del camino', modelo: 'guardia', papel: 'guardia', trasnocha: true, x: -88, z: 112, mira: [-40, 104], voz: { tono: 116, garganta: 0.96 }, frases: [
    ['Ayer salió algo de entre las raíces. Tenía demasiadas patas para dejarlo pasar.', 'Los del reino dicen que allí es peor. Que el cielo está roto, dicen.'],
    ['Los bichos se han vuelto abajo. Los que han podido.', 'Si cruzas el arco, saluda a quien lo guarde. De nuestra parte.'], ['Hoy ha venido gente del reino a comprar miel. ¡Gente! ¡A comprar!']] },
  { id: 'maruxa', nombre: 'Maruxa, panadera', modelo: 'panadera', falda: true, casa: { x: -162.7, z: 138.5 }, sitios: [{ x: -153, z: 131, mira: [-150, 120] }, { x: -163, z: 118.5, mira: [-150, 120] }], voz: { tono: 214, garganta: 1.16, ritmo: 1.08 }, frases: [
    ['Sin pájaros no hay quien se despierte. Llevo tres lunas quemando el pan.', 'Mi mirlo no es que cantara bien. Pero cantaba.'], ['¡Ha vuelto! Y sigue sin afinar. Qué alegría más grande.'], ['He hecho pan para medio reino. La otra mitad, que madrugue.']] },
  { id: 'uxia', nombre: 'Uxía, hortelana', modelo: 'hortelana', falda: true, casa: { x: -163.3, z: 102.4 }, sitios: [{ x: -146.5, z: 134.8, mira: [-150, 120] }, { x: -136, z: 124, mira: [-150, 120] }], voz: { tono: 188, garganta: 1.12 }, frases: [
    ['Las raíces se mueven de noche. Por la mañana mis coles están en otra fila.', 'A mis gorriones los seguí hasta el Árbol Madre. Entraron andando. ¡Andando!'], ['Gorriones en el huerto. Hoy les dejo comer lo que quieran. Hoy.'], ['Dicen que en el reino vuelve a crecer hierba donde la grieta. Me gustaría verlo.']] }
];
export const momentoNatal = p => (callado(p, 'cantalba') ? 0 : p.jefeDerrotado ? 2 : 1);
export const fraseNatal = (h, p, i = 0) => { const l = (h.frases && h.frases[momentoNatal(p)]) || []; return l.length ? l[i % l.length] : ''; };
