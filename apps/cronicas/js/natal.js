// Los pueblos donde nacieron los héroes: su gente, su mazmorra y lo que pasa allí. Datos y reglas (sin Three.js ni DOM), probado en
// test/natal.test.js. Los pasos de la historia de cada uno están en origenes.js; el mapa, en regiones.js; lo que se ve, en
// natal-escena.js (el pueblo); lo común a sus mazmorras, en mazmorra-natal.js, y lo de cada una, en raices-escena.js, guardia-escena.js, caja-escena.js y catedral-escena.js.
//
// Un héroe con pueblo empieza en él (ORIGENES[heroe].lugar) y su prólogo se juega allí. Con el prólogo acabado, o con otro héroe, el
// pueblo está en paz y se puede visitar por su puerta del reino.
// En la partida, por pueblo: natal = { cantalba: { visitada, vistas, cofres, llave, reja (de la mazmorra), visto (la escena del jefe), llegado (la del pueblo) } }.
import { ORIGENES, pasoPrologo, unidos } from './origenes.js';

// tipos: los de la mazmorra y los del prólogo, además de los que rondan el mapa. paz: el paso que deja el pueblo tranquilo. arca: la
// reliquia de su cofre rico. aviso: qué dice la guía de la mazmorra cuando ya no hay historia
export const NATALES = {
  cantalba: {
    heroe: 'arquera', de: 'Cantalba', paz: 'rescate', arca: 'reclamo', tipos: ['silvan', 'strigor', 'sthenos', 'dionae', 'sporul'],
    mazmorra: { id: 'raices_hondas', nombre: 'Las Raíces Hondas', lema: 'El bosque también crece hacia abajo', icono: '🌳', aviso: 'bajo el Árbol Madre' }
  },
  altaguarda: {
    heroe: 'draconico', de: 'Altaguarda', paz: 'relevo', arca: 'cuerno_guardia', tipos: ['sir_malrec', 'leonid', 'demonio_labrador', 'mordek'],
    mazmorra: { id: 'guardia_baja', nombre: 'La Guardia Baja', lema: 'Nadie ha venido a relevarlos', icono: '🏰', aviso: 'bajo la fortaleza' }
  },
  // hora: la del pueblo cuando queda en paz (si no, a la mañana siguiente). Aquí, al anochecer: que se vea el faro
  calallave: {
    heroe: 'sombra', de: 'Calallave', paz: 'prendas', arca: 'ganzua', hora: 18.1, tipos: ['varn', 'brack', 'skrit', 'demonio_nutria'],
    mazmorra: { id: 'caja_honda', nombre: 'La Caja Honda', lema: 'Aquí se guarda lo que nadie puede pagar', icono: '🗝️', aviso: 'en la Cala del Fiador' }
  },
  claraluz: {
    heroe: 'vitral', de: 'Claraluz', paz: 'vidriera', arca: 'prisma', hora: 9.2, tipos: ['nerthul', 'selenyx', 'demonio_lince', 'demonio_almizclera'],
    mazmorra: { id: 'catedral_hundida', nombre: 'La Catedral Hundida', lema: 'La luz también se puede ahogar', icono: '💠', aviso: 'en la isla del lago' }
  }
};

// ---- Cómo va su historia ----
const indice = (k, f) => ORIGENES[k].pasos.findIndex(f);
// El paso en curso, solo si es el héroe de este pueblo y su prólogo sigue aquí; si no, null
export const pasoNatal = (p, mapa) => (p.prologo && NATALES[mapa] && p.heroe === NATALES[mapa].heroe ? pasoPrologo(p) : null);
// ¿Ha pasado ya el paso de ese tipo? (con el prólogo acabado, o con otro héroe, todos)
export function pasado(p, mapa, tipo) { const k = NATALES[mapa].heroe; return !pasoNatal(p, mapa) || p.prologo.paso > indice(k, x => x.tipo === tipo); }
// Mientras dura lo que le pasa al pueblo: los pájaros no han vuelto, la guardia no ha sido relevada
export const callado = (p, mapa) => !pasado(p, mapa, NATALES[mapa].paz);
// La puerta del reino, para quien puede tener algo que hacer allí: quien nació en él, o si ya va con el grupo
export const puertaNatal = mapa => p => p.lugar === mapa || p.heroe === NATALES[mapa].heroe || unidos(p).includes(NATALES[mapa].heroe);
// La de vuelta: a medias del prólogo nadie se va del pueblo
export const puertaSalida = mapa => p => { const x = pasoNatal(p, mapa); return !x || x.tipo === 'puerta' || x.tipo === 'llegar'; };
// La boca de la mazmorra: cerrada hasta que la historia lleva hasta ella
export const bocaAbierta = (p, mapa) => { const x = pasoNatal(p, mapa); return !x || p.prologo.paso >= indice(NATALES[mapa].heroe, q => q.tipo === 'bajar'); };

// ---- Las mazmorras ----
export const ECOS_COFRE = 25, ECOS_RICO = 70;
export const CAMPANA = { muda: 13, duelo: 15, aturde: 3, alto: 3.4, toca: 1.05 }; // s que tarda en volver a sonar (y con Silvan), s que aturde, m de alto y m a los que acierta un tiro
export const natalNuevo = () => Object.fromEntries(Object.keys(NATALES).map(k => [k, { visitada: false, vistas: [], cofres: [], llave: false, reja: false, visto: false, llegado: false }]));
export function sanearNatal(o) {
  const n = natalNuevo(); if (!o || typeof o !== 'object') return n;
  for (const [k, v] of Object.entries(n)) { const q = o[k]; if (!q) continue; for (const c of ['visitada', 'llave', 'reja', 'visto', 'llegado']) v[c] = !!q[c]; v.vistas = Array.isArray(q.vistas) ? q.vistas.filter(Number.isInteger) : []; v.cofres = Array.isArray(q.cofres) ? q.cofres.filter(t => typeof t === 'string') : []; }
  return n;
}
export function abrirCofreNatal(c, cofre, mapa) {
  if (c.cofres.includes(cofre.id)) return null; c.cofres.push(cofre.id);
  if (cofre.llave) { c.llave = true; return { llave: true, ecos: 10 }; }
  return cofre.rico ? { reliquia: NATALES[mapa].arca, ecos: ECOS_RICO } : { ecos: ECOS_COFRE };
}
const salaDe = (plano, rol) => plano.espacios.find(e => e.rol === rol);
export const centroDe = e => { const r = e.rects[0]; return { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, piso: e.piso, e: e.id }; };
// Las tres salas con campana (o con cadena), en el orden de sus nombres; la sima (donde está la esquirla) y la del jefe
export const CAMPANAS = ['La campana del alba', 'La campana del mediodía', 'La campana del relevo'];
export const CADENAS = ['La cadena de la prima', 'La cadena de la modorra', 'La cadena del alba'];
export const CERROJOS = ['La cerradura de la risa', 'La cerradura de las deudas', 'La cerradura de tu nombre'];
export const VIDRIOS = ['La vidriera de la Pescadora', 'La vidriera del Farol', 'La vidriera de las Gracias'];
export const salasToque = plano => plano.espacios.filter(e => e.tipo === 'sala' && !['inicio', 'pozo', 'jefe', 'tesoro', 'catedral'].includes(e.rol)).slice(0, 3);
export const sima = plano => salaDe(plano, 'pozo');
export const sala = plano => salaDe(plano, 'jefe') || plano.espacios.find(e => e.jefe); // una catedral hace de salón final
// Quién espera en cada sala: [tipo, …]. Con la historia en marcha, donde ya ha sonado la campana (o ha caído la cadena) no vuelve nadie.
// `luego`: quien ronda cuando ya está todo contado; sin él, los de siempre
const RONDAS = {
  cantalba: { sala: [['sporul', 'dionae'], ['sthenos', 'dionae', 'dionae'], ['sthenos', 'sthenos']], oleada: ['strigor', 'strigor', 'strigor'] },
  altaguarda: { sala: [['leonid', 'leonid'], ['leonid', 'demonio_labrador', 'leonid'], ['leonid', 'leonid', 'leonid']], luego: [['mordek'], ['mordek', 'mordek'], ['mordek', 'mordek']], oleada: ['leonid', 'leonid', 'leonid'] },
  calallave: { sala: [['skrit', 'skrit'], ['brack', 'skrit', 'brack'], ['demonio_nutria', 'skrit', 'demonio_nutria']], luego: [['skrit'], ['skrit', 'skrit'], ['skrit', 'skrit']], oleada: ['brack', 'demonio_nutria', 'brack'] },
  claraluz: { sala: [['demonio_almizclera', 'demonio_almizclera'], ['selenyx', 'demonio_almizclera'], ['demonio_lince', 'selenyx']], luego: [['demonio_almizclera'], ['demonio_almizclera', 'demonio_almizclera'], ['demonio_almizclera', 'demonio_almizclera']], oleada: ['demonio_lince', 'selenyx', 'demonio_lince'] }
};
export const oleada = mapa => RONDAS[mapa].oleada;
export function poblacion(plano, mapa, hechas = [], paz = false) {
  const R = RONDAS[mapa], l = []; salasToque(plano).forEach((e, i) => { if (hechas.includes(i)) return; const q = plano.puntos.enemigos.filter(o => o.e === e.id), c = centroDe(e); ((paz && R.luego) || R.sala)[i].forEach((tipo, k) => { const s = q[k] || { x: c.x + (k - 1) * 2.2, z: c.z + 1.6, piso: e.piso, e: e.id }; l.push({ tipo, n: i, k, x: s.x, z: s.z, piso: s.piso, e: e.id }); }); });
  return l;
}
// La guardia de Altaguarda, en formación: hombro con hombro detrás de su cadena, mirando a la puerta por la que se entra. e: su sala
export function formacion(e, puertas, cuantos) {
  const c = centroDe(e), r = e.rects[0], q = puertas.map(p => ({ x: Math.max(r[0], Math.min(r[2], p.x)), z: Math.max(r[1], Math.min(r[3], p.z)) })).sort((a, b) => Math.hypot(b.x - c.x, b.z - c.z) - Math.hypot(a.x - c.x, a.z - c.z))[0] || { x: c.x, z: r[3] };
  const yaw = Math.abs(q.x - c.x) > Math.abs(q.z - c.z) ? Math.sign(q.x - c.x) * Math.PI / 2 : q.z > c.z ? 0 : Math.PI, s = Math.sin(yaw), k = Math.cos(yaw);
  return Array.from({ length: cuantos }, (_, i) => { const a = (i - (cuantos - 1) / 2) * 2.1; return { x: c.x - s * 1.9 + k * a, z: c.z - k * 1.9 - s * a, piso: e.piso, yaw }; });
}
// Malrec: su coraza deja pasar parte del daño, salvo mientras está aturdido. Las lámparas cuelgan sobre un círculo; se sueltan desde su
// contrapeso o de un tiro, caen a los `cae` s y se vuelven a izar a los `iza` s
export const LAMPARA = { alto: 5.6, radio: 2.5, cae: 0.5, iza: 15, dano: 34, suya: 14, lejos: 3.4 };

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

// ---- La gente de Altaguarda. frases: con la guardia en su puesto, con el relevo hecho y cuando la grieta ya se ha cerrado ----
export const GENTE_ALTAGUARDA = [
  { id: 'rodrigo', nombre: 'Rodrigo, padre de Darian', corto: 'Rodrigo', modelo: 'carretero', papel: 'quieto', trasnocha: true, x: -12.2, z: 94.6, mira: [-8.5, 88], pelo: [150, 148, 142], voz: { tono: 98, garganta: 0.92, ritmo: 0.84 }, frases: [
    ['Vivimos aquí fuera por no dar conversación. Cinco generaciones sin dar conversación.', 'De noche se ven luces en la Guarda. Todo el pueblo lo sabe y nadie lo dice.'],
    ['Esta mañana Justa me ha dado los buenos días. No supe qué contestar.', 'La espada pesa menos de lo que yo decía. Lo que pesaba era lo otro.'],
    ['He subido al portón y he mirado a la cumbre. Es bonita. No lo sabía.', 'Ahora me preguntan por ti en la taberna. Y yo exagero, claro.']] },
  { id: 'justa', nombre: 'Justa, panadera', modelo: 'panadera', falda: true, casa: { x: -134.3, z: 182.8 }, sitios: [{ x: -116, z: 158, mira: [-124, 150] }, { x: -134, z: 156, mira: [-124, 150] }], voz: { tono: 204, garganta: 1.12, ritmo: 1.06 }, frases: [
    ['Tu familia compra el pan al cerrar, cuando ya no hay nadie. No es que yo quiera saberlo.', 'No es por ti, Darian. Es por el apellido. Bueno, es por ti también.'],
    ['Le he llevado una hogaza a tu padre. Caliente. Ya iba siendo hora.', 'Anoche dormí con la ventana abierta. No hay luces arriba. Ni una.'], ['Este pan se llama ahora relevo. Se lo ha puesto el pueblo, no yo.']] },
  { id: 'sancho', nombre: 'Sancho, guarda del puente', modelo: 'guardia', papel: 'guardia', trasnocha: true, x: 3.5, z: 55, mira: [-30, 90], voz: { tono: 122, garganta: 0.95 }, frases: [
    ['Yo guardo el puente de este lado. Del otro… del otro ya hay quien guarda.', 'Si oyes pasos arriba, no corras. No corren. Solo dan la vuelta y siguen.'],
    ['Dicen que apagaste las luces firmando un libro. Yo firmé uno para entrar aquí.', 'Ahora la guardia de arriba también es cosa mía. A ver quién me releva a mí.'], ['Ha subido gente a ver la Guarda. Con cesta y todo. ¡A merendar!']] },
  { id: 'blas', nombre: 'Blas, aprendiz', modelo: 'mozo', alto: 0.94, sitios: [{ x: -112, z: 144, mira: [-124, 150] }, { x: -128, z: 137.5, mira: [-124, 150] }], casa: { x: -149.9, z: 163.3 }, voz: { tono: 248, garganta: 1.26, ritmo: 1.14 }, frases: [
    ['Mi abuela dice que no hable contigo. Hola.', 'Una vez llegué hasta el portón. Había uno de pie. Le dije hola y no me miró.'], ['¿Es verdad que saludaron? ¿Con la mano o con la espada?'], ['De mayor quiero ser guardia. Pero con vacaciones.']] },
  { id: 'brianda', nombre: 'Brianda, tejedora', modelo: 'tejedora', falda: true, casa: { x: -107.4, z: 128.4 }, sitios: [{ x: -110, z: 155, mira: [-124, 150] }, { x: -138, z: 146, mira: [-124, 150] }], pelo: [96, 84, 74], voz: { tono: 172, garganta: 1.08, ritmo: 0.92 }, frases: [
    ['Un tatarabuelo mío subió con los de Vharek. No bajó. Por eso no os miro.', 'Desde la grieta se mueven hasta las estatuas del patio. Lo que faltaba.'],
    ['En el libro estaba su nombre, ¿verdad? Mateo. Dime que estaba.', 'He tejido un paño para cada nombre del libro. Me quedan ocho.'], ['Hemos puesto los nombres en la plaza. Todos. El vuestro también.']] }
];

// Las huchas de la sala de Varn: al volcar una (de cerca o de un tiro) se vuelve a contar las monedas y da la espalda (bestias-ia.js, distraer).
// Se vuelve a llenar a los `llena` s
export const HUCHA = { radio: 0.62, alto: 1.35, llena: 17, delante: 2 };

// ---- La gente de Calallave. frases: con las prendas en la Caja, con las prendas devueltas y cuando la grieta ya se ha cerrado. muda: no se oye ----
export const GENTE_CALALLAVE = [
  { id: 'marina', nombre: 'Marina, madre de Zuri', corto: 'Marina', modelo: 'tejedora', falda: true, papel: 'quieto', trasnocha: true, x: -16.6, z: 57.4, mira: [-6, 56], pelo: [30, 28, 29], voz: { tono: 176, garganta: 1.02, ritmo: 0.88 }, muda: p => callado(p, 'calallave'), frases: [
    ['(Escribe en su pizarra) «Come algo. Estás en los huesos»', '(Escribe) «La puerta está abierta. Aquí siempre lo está»'],
    ['Se me hace raro oírme. Tenía la voz más grave, creo. O eras tú más pequeña.', 'La próxima vez que robes algo, que sea para la cena.'],
    ['He hecho una llave para la grieta. No abre nada. Es para que la lleves.', 'Has venido a verme sin que te persiga nadie. Voy a apuntarlo en la pizarra.']] },
  { id: 'rocio', nombre: 'Rocío, panadera', modelo: 'panadera', falda: true, casa: { x: -67.1, z: -28.2 }, sitios: [{ x: -78, z: -28, mira: [-84, -34] }, { x: -90, z: -26, mira: [-84, -34] }], voz: { tono: 208, garganta: 1.15, ritmo: 1.06 }, frases: [
    ['Empeñé la risa un invierno, por harina. Creí que no la usaba tanto.', 'Cuéntame algo gracioso. No, déjalo. Es peor.'],
    ['¡Ay! Ja, ja… Perdona, llevo así desde anoche. ¡Se me ha caído el pan! ¡Ja!', 'Tu madre ha pedido una hogaza. En voz alta. Se ha parado la plaza entera.'],
    ['Dicen que en el reino vuelven a reírse. Será contagioso.']] },
  { id: 'telmo', nombre: 'Telmo, farero', modelo: 'carretero', papel: 'quieto', trasnocha: true, x: -112, z: 63.5, mira: [-104, 66], pelo: [176, 172, 164], voz: { tono: 104, garganta: 0.92, ritmo: 0.84 }, frases: [
    ['Le di la luz del faro por una medicina. Mi mujer vive. Las barcas, no todas.', 'Subo cada noche a limpiar el cristal. Que esté limpio cuando vuelva.'],
    ['Mírala. Da una vuelta cada quince segundos. Las he contado todas.', 'Han entrado tres barcas que dábamos por perdidas. Preguntaban qué había pasado.'],
    ['Desde arriba se ve vuestra cumbre. Ya no se confunde con una hoguera.']] },
  { id: 'celia', nombre: 'Celia, aprendiza de cerrajera', corto: 'Celia', modelo: 'hortelana', falda: true, casa: { x: -102.8, z: -43.6 }, sitios: [{ x: -76, z: -40, mira: [-84, -34] }, { x: -94, z: -36, mira: [-84, -34] }], pelo: [64, 27, 11], voz: { tono: 232, garganta: 1.2, ritmo: 1.12 }, frases: [
    ['Hacemos las llaves de todo el reino y aquí no se cierra una puerta. ¿Para qué?', 'Marina me enseña con dibujos. Los de los muelles le salen fatal.'],
    ['¡Me ha reñido! ¡En voz alta! Ha sido precioso.', 'Bajé a ver la Caja. Las cerraduras son buenas. Las hizo tu abuela.'],
    ['He abierto mi primera cerradura sin llave. Era la mía. Me había quedado fuera.']] },
  { id: 'gines', nombre: 'Ginés, pescador', modelo: 'mozo', papel: 'quieto', x: -56, z: 73, mira: [-62, 90], voz: { tono: 138, garganta: 0.98 }, frases: [
    ['Empeñé el nombre de mi barca. La llamo «eh, tú» y no se da por aludida.', 'El Fiador no roba. Presta. Es lo que dice siempre, y nos reíamos. Antes.'],
    ['¡Golondrina! ¡Se llamaba Golondrina! Esta noche salimos los dos.', 'Encontré mi pagaré en la orilla, mojado. No se leía nada. Qué lástima.'],
    ['He ido hasta el reino por mar. Llegué el primero y no había nadie. Qué mal cálculo.']] }
];
// ---- Los colores de Claraluz (js/colores-mundo.js; los pone natal-escena.js). Se apagan de verdad en la pantalla: al empezar, a medias; cada
// gota que Lyra recoge se lleva su color, y cada vidriera a la que llega la luz lo devuelve. El violeta no se va nunca: es el que une a los demás.
// null: como siempre
export const COLORES = [{ tono: 'azul', color: '#4aa8ff', nombre: 'azul' }, { tono: 'ambar', color: '#ffa63a', nombre: 'ámbar' }, { tono: 'verde', color: '#5adf7a', nombre: 'verde' }];
export function coloresDe(p) {
  const x = pasoNatal(p, 'claraluz'); if (!x || pasado(p, 'claraluz', 'vidriera')) return null;
  const van = x.tipo === 'marcas' || x.tipo === 'luces' ? p.prologo.hechas : [], q = { violeta: 1 }, fuera = pasado(p, 'claraluz', 'marcas'), dentro = pasado(p, 'claraluz', 'luces');
  COLORES.forEach((c, i) => { q[c.tono] = dentro ? 0.9 : fuera ? (van.includes(i) ? 1 : 0.06) : van.includes(i) ? 0.06 : 0.55; }); return q;
}
// Los charcos de luz de la nave, por color: con el que lleve en el farol se le hace daño de verdad a Nerthul. radio: m; rompe: la parte de su vida
// que aguanta cada color; k: cuánto daño entra desde el charco que toca; con menos de media vida, los charcos dan vueltas a `gira` rad/s
export const CHARCO = { radio: 2.7, aro: 6.7, rompe: 0.13, k: 1.3, gira: 0.16, cambia: 15 };
export const charcos = (c, t, girando) => COLORES.map((q, i) => { const a = i * Math.PI * 2 / 3 + (girando ? t * CHARCO.gira : 0); return { ...q, i, x: c.x + Math.sin(a) * CHARCO.aro, z: c.z + Math.cos(a) * CHARCO.aro }; });

// ---- La gente de Claraluz. frases: sin colores, con los colores de vuelta y cuando la grieta ya se ha cerrado ----
export const GENTE_CLARALUZ = [
  { id: 'violante', nombre: 'Violante, maestra vidriera', corto: 'Violante', modelo: 'tejedora', falda: true, papel: 'quieto', trasnocha: true, x: -1.8, z: 37.6, mira: [6, 46], pelo: [148, 146, 150], voz: { tono: 162, garganta: 1.04, ritmo: 0.86 }, frases: [
    ['Sesenta años haciendo rojo. Esta mañana no me acordaba de cómo era.', 'Mi abuela decía que el lago tenía dueño. Los mayores decimos esas cosas.'],
    ['He vuelto a encender el horno. El primer vidrio me ha salido rojo. He llorado, sí.', 'Al lago le pondremos una luz cada noche. Por si a lo de abajo le da miedo.'],
    ['¿Ya está hecha la vidriera de la plaza? Mándame un trozo. Yo te digo si vale.', 'La cumbre se ve de su color. No sabría decirte cuál. El suyo.']] },
  { id: 'agueda', nombre: 'Águeda, tintorera', modelo: 'panadera', falda: true, casa: { x: -68.5, z: -24.6 }, sitios: [{ x: -84, z: -26, mira: [-92, -32] }, { x: -98, z: -24, mira: [-92, -32] }], voz: { tono: 200, garganta: 1.12, ritmo: 0.98 }, frases: [
    ['Tiño una tela y sale gris. Tiño otra y sale gris. Se venden igual. Qué raro.', '¿Mi vestido? Era… No sé. Creo que me gustaba.'],
    ['¡Granate! ¡Mi vestido era granate! ¡Llevo un mes vestida de granate!', 'He colgado todas las telas en la calle. Que se vean. Que se harten.'],
    ['Me han pedido del reino cien banderas. Todas de colores distintos.']] },
  { id: 'florian', nombre: 'Florián, jardinero', modelo: 'mozo', papel: 'quieto', x: -51, z: 90.5, mira: [-44, 97], voz: { tono: 142, garganta: 1, ritmo: 0.92 }, frases: [
    ['Las rosas siguen oliendo. Pero ya no viene nadie. Ni las abejas.', 'Planté el paseo árbol a árbol, uno de cada color. Ahora es un paseo de árboles.'],
    ['Las abejas han vuelto antes que la gente. Son más listas.', 'He puesto violetas en la puerta de tu abuela. Me pareció lo suyo.'], ['Este esqueje es para la grieta. A la hierba nueva le gusta tener compañía.']] },
  { id: 'casto', nombre: 'Casto, barquero', modelo: 'carretero', papel: 'quieto', trasnocha: true, x: 33, z: 37, mira: [60, 40], pelo: [170, 168, 160], voz: { tono: 100, garganta: 0.92, ritmo: 0.84 }, frases: [
    ['De noche hay una luz debajo de la barca. Va a donde voy. No me gusta.', 'La catedral estaba en la orilla. Se hundió en una noche, con las campanas sonando.'],
    ['Esta noche la luz ha pasado por debajo y ha seguido. Iba despacio. Iba contenta.', 'El lago es azul. Lo digo por si alguien quiere venir a verlo.'], ['Ahora traigo gente a ver la isla. Cobro poco. Les cuento lo del pez y pago yo.']] },
  { id: 'mencia', nombre: 'Mencía, aprendiza del horno', corto: 'Mencía', modelo: 'hortelana', falda: true, alto: 0.95, casa: { x: -108.6, z: -51.1 }, sitios: [{ x: -86, z: -40, mira: [-92, -32] }, { x: -95, z: -41, mira: [-92, -32] }], pelo: [64, 27, 11], voz: { tono: 238, garganta: 1.22, ritmo: 1.1 }, frases: [
    ['Me sé los colores de memoria. Rojo, azul, verde… Pero no sé cuál es cuál.', 'A los que se apagan del todo no les duele nada. Eso es lo que me da miedo.'],
    ['¡El cielo es ENORME de azul! ¿Siempre era así de azul? ¿Y nadie decía nada?', 'He soplado una botella. Está torcida. Es la botella más verde del mundo.'], ['He hecho una canica para cada sello. La tuya es la violeta.']] }
];
export const momentoNatal = (p, mapa) => (callado(p, mapa) ? 0 : p.jefeDerrotado ? 2 : 1);
export const fraseNatal = (h, p, mapa, i = 0) => { const l = (h.frases && h.frases[momentoNatal(p, mapa)]) || []; return l.length ? l[i % l.length] : ''; };
