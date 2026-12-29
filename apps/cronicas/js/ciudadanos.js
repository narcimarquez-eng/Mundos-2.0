// La gente de la Ciudadela: quién vive en ella, dónde anda y qué cuenta. La anima el motor (js/habitantes.js).
// Vuelven con la historia: al principio queda poca gente; con cada Sello salen más (`desde`), y al final se llena la plaza.
// La lógica es pura (sin Three.js ni DOM), probada en test/ciudadanos.test.js.

import { YAGO } from './cotos.js';

// Por dónde entra cada uno a su casa: junto a la pared, en el lado de la calle
const CASA = { norte: { x: -3.7, z: 125.6 }, fuente: { x: 7.8, z: 127.6 }, este: { x: 27, z: 134 }, oeste: { x: -30.2, z: 131 }, muralla: { x: -45.4, z: 130 }, mercado: { x: 30.2, z: 75.8 } };
const F = [0, 150], M = [0, 78]; // hacia dónde miran: la fuente y la torre del mercado
const PLAZA = [{ x: 6.4, z: 148, mira: F }, { x: -5.6, z: 146.4, mira: F }, { x: 0.6, z: 143.6, mira: F }, { x: 5, z: 154.6, mira: F }, { x: -6.4, z: 151, mira: [-10, 151.6] }];
const MERCADO = [{ x: 3.4, z: 88, mira: [7, 86] }, { x: -4, z: 92, mira: M }, { x: 11, z: 78, mira: M }, { x: -11, z: 80, mira: [-8, 86] }, { x: 4, z: 66, mira: [8, 69] }];
const CALLE = [{ x: 7, z: 113, mira: [0, 112] }, { x: 3, z: 138, mira: F }, { x: 28, z: 145, mira: [20, 151] }, { x: -24, z: 138, mira: [-31, 126] }, { x: -3, z: 156, mira: [-3, 170] }];

const YUNQUE = { x: -17.4, z: 150.4, mira: [-10, 148.4], oficio: 'yunque' }; // detrás del puesto de Samir

// frases: una lista por tramo de la historia (0–3 Sellos brillando, y 4 cuando cae el Guardián). La primera orienta.
export const CIUDADANOS = [
  YAGO, // en su fragua, fuera de la muralla (cotos.js)
  { id: 'anselmo', nombre: 'Anselmo, guardia', modelo: 'guardia', papel: 'guardia', x: 2.6, z: 166.6, mira: [2, 200], desde: 0, frases: [
    ['El alcalde está ahí fuera, junto al camino. Lleva la boina puesta hasta para dormir.', 'De los cuarenta que hacíamos guardia quedamos tres.', 'Por la puerta de piedra se va al valle de los gremios. Hace años que no la cruza nadie.'],
    ['Desde el torreón se ve brillar el bosque. ¡Has sido tú!', 'La molinera preguntaba por ti. Vive ahí al este.'],
    ['Hoy la cascada se oía desde la muralla.', 'Si vas a las Agujas, busca al viejo ermitaño antes que a la dragona.'],
    ['Se ha abierto el Arco, al norte. No envidio al que tenga que cruzarlo.', 'Los tres Sellos… Mi abuelo no llegó a verlos.', 'Sobre la cumbre hay una cúpula. Dicen que la tejieron los gremios, los de la puerta de piedra.'],
    ['¡Abrid paso, que viene quien cerró la grieta!', 'Hoy la guardia es de honor.']] },
  { id: 'benito', nombre: 'Benito, guardia', modelo: 'guardia', papel: 'guardia', x: -8.4, z: 166.6, mira: [-8, 200], alto: 1.04, desde: 0, frases: [
    ['No te alejes del camino de noche: salen más criaturas.', 'Yo no he visto nada. Bueno, sí. Pero no quiero hablar de ello.'],
    ['Los lobos andan cerca del molino. Van de tres en tres.', 'Con un Sello despierto duermo media hora más.', 'Del valle de los gremios ya no llega nadie. Antes de la grieta, venían cada jueves.'],
    ['Cuentan que la dragona tiene fiebre. ¡Fiebre, una dragona!', 'Vharek fue el mejor de todos nosotros. Ten cuidado con él.'],
    ['Descansa en una hoguera antes de subir a la cumbre.', 'Si vuelves, te invito a algo. Y si no… vuelve.'],
    ['Me debes una historia y yo te debo una jarra.', 'Ya no sé qué vigilar. ¡Qué maravilla!']] },
  { id: 'casilda', nombre: 'Casilda, panadera', modelo: 'panadera', falda: true, casa: CASA.fuente, desde: 0, sitios: [PLAZA[0], PLAZA[2], CALLE[1], CALLE[2]], frases: [
    ['Sin los sacos de grano no hay pan. Se los llevaron los saqueadores.', 'El horno lleva tres semanas frío. ¡Tres!'],
    ['¡Huele! Es pan de verdad. Y es gracias a ti.', 'Rosario necesita ayuda en el molino, y sin molino no hay harina.'],
    ['Le guardo una hogaza al ermitaño. Dile que baje alguna vez.', 'Con agua limpia hasta la masa sube mejor.', 'Mi hermano Baltasar hornea en Torrevela, tras la puerta de piedra. No sé nada de él.'],
    ['Llévate algo de comer para la cumbre. Allí arriba no hay panaderías.', 'No me gusta ese Arco. Hace que se corte la leche.'],
    ['¡Pan para todos! Hoy no cobro. Mañana, ya veremos.', 'Le he puesto tu nombre a un bollo.']] },
  { id: 'nico', nombre: 'Nico, aprendiz', modelo: 'mozo', casa: CASA.norte, desde: 0, velocidad: 1.45, sitios: [PLAZA[1], PLAZA[3], CALLE[0], CALLE[4], MERCADO[0], MERCADO[2]], frases: [
    ['¿Esa espada es de verdad? ¿Pesa mucho? ¿Me la dejas?', 'He visto saqueadores al oeste, cargando sacos.'],
    ['¡He visto el rayo de luz del bosque! ¡Salía de los tótems!', 'De mayor quiero ser como tú. O panadero.'],
    ['Dicen que hay una dragona al este. ¡Quiero verla! Desde lejos.', 'Conté los cristales de la cascada: cantan de uno en uno.'],
    ['Nadie me deja acercarme al Arco. ¿Qué hay al otro lado?', 'Anselmo dice que tiembla el suelo por las noches.'],
    ['¡Cuéntamelo otra vez! ¡Lo del Guardián! ¡Desde el principio!', 'Ya he empezado a entrenar. Con una escoba.']] },
  { id: 'gonzalo', nombre: 'Gonzalo, guardia', modelo: 'guardia', papel: 'guardia', x: 0.8, z: 141.8, mira: F, alto: 0.98, desde: 1, sitios: [{ x: 0.8, z: 141.8, mira: F }, { x: 8, z: 108, mira: [0, 78] }, { x: 3, z: 92, mira: M }, { x: 8, z: 108, mira: [2, 130] }], frases: [
    ['Hago la ronda yo solo. Es una ronda larga.'],
    ['Ahora que hay pan, la gente vuelve a salir a la calle.', 'Todo en orden. Por una vez.'],
    ['De noche se recogen todos. Todos menos yo.', 'La torre del mercado es más vieja que la muralla.'],
    ['Si cae el Guardián, cuelgo la lanza y pongo una huerta.', 'La gente está asustada con el Arco. No se lo digas, pero yo también.'],
    ['He plantado tomates. La lanza hace de tutor.']] },
  { id: 'samir', nombre: 'Samir, mercader', modelo: 'mercader', papel: 'quieto', x: -10, z: 151.6, mira: F, casa: CASA.oeste, comercio: 'puesto', trasnocha: true, desde: 1, frases: [
    [],
    ['La primera caravana en un año. ¡Y casi no la cuento!', 'Aquí se paga con ecos. Tú los tienes y yo tengo hambre: nos vamos a entender.'],
    ['Compro cuentos de dragones. Pago poco, pero escucho bien.', 'En las antorchas del desfiladero hay algo que vale más que mi carro.'],
    ['He visto ciudades enormes caer por grietas más pequeñas que esa.', 'Me quedo hasta que vuelvas. Es mala época para vender, pero buena para esperar.'],
    ['¡Doce caravanas en el camino! Voy a necesitar otra mesa.', 'He contado tu historia en tres mercados. En el tercero ya medías tres metros.']] },
  { id: 'jimena', nombre: 'Jimena, tejedora', modelo: 'tejedora', falda: true, casa: CASA.este, desde: 1, sitios: [CALLE[2], PLAZA[4], PLAZA[0], MERCADO[1]], frases: [
    [],
    ['Rosario me encargó tela para una cometa. Será que hay esperanza.', 'Los lobos no dejan pasar la lana. Habla con la molinera.'],
    ['Tejo la bandera de los tres Sellos. Me falta un color.', 'El ermitaño lleva la misma túnica desde que yo era niña.'],
    ['Una bandera dice a los de fuera que aquí dentro hay alguien.', 'Vuelve de una pieza, que coser personas no se me da bien.'],
    ['Todo el mundo quiere cintas para la fiesta. ¡No doy abasto!', 'Voy a bordar la cumbre, contigo dentro.']] },
  { id: 'elvira', nombre: 'Elvira, hortelana', modelo: 'hortelana', falda: true, casa: CASA.mercado, desde: 2, sitios: [MERCADO[0], MERCADO[3], MERCADO[4], CALLE[0]], frases: [
    [], [],
    ['Con el agua de la cascada han vuelto a brotar las coles.', 'Los ciervos del lago vuelven a beber. Buena señal.'],
    ['Cuando se abrió el Arco se callaron los pájaros.', 'Hay un viejo en las Agujas que sabe más de lo que cuenta.', 'Mi prima Marcela vive con los del Halcón. Ojalá ella tenga huerta todavía.'],
    ['Este año habrá cosecha. ¡Este año habrá de todo!']] },
  { id: 'bruno', nombre: 'Bruno, herrero', modelo: 'herrero', casa: CASA.muralla, comercio: 'herreria', trasnocha: true, desde: 2, sitios: [YUNQUE, MERCADO[2], CALLE[3], CALLE[0]], frases: [
    [], [],
    ['Tráeme el trofeo de un campeón y te grabo una runa en la hoja.', 'He vuelto a encender la fragua. Ya la echaba de menos.', 'Lo que sé me lo enseñó Brunilda, en Peñahierro. Las runas no: eso no lo aprueba.'],
    ['Esa cúpula no la abre mi martillo. Ve a los gremios, y dale recuerdos a Brunilda.', 'Al Guardián no se le vence a golpes: espera a que falle y pega entonces.', 'Mi maestra me enseñó una lanza de los Doce. Tenía el mango gastado.'],
    ['Ahora solo hago rejas y herraduras. Y tan contento.']] },
  { id: 'lope', nombre: 'Lope, carretero', modelo: 'carretero', casa: CASA.oeste, desde: 3, sitios: [CALLE[3], PLAZA[4], PLAZA[3], CALLE[4]], frases: [
    [], [], [],
    ['Los caminos vuelven a llevar a alguna parte. Ya era hora.', 'Al norte no llevo a nadie. Ni por el doble.'],
    ['¡Suban, suban! Próxima parada: donde quieran. ¡Ya se puede!']] }
];

// Cómo murmura cada uno (js/sonidos-sintesis.js): tono en Hz; garganta 1 de hombre, 1,15 de mujer, 1,28 de niño
export const VOCES = {
  anselmo: { tono: 112 }, benito: { tono: 98, ritmo: 0.92 }, gonzalo: { tono: 124 }, casilda: { tono: 196, garganta: 1.13 }, nico: { tono: 252, garganta: 1.28, ritmo: 1.15 },
  samir: { tono: 132, ritmo: 1.08 }, jimena: { tono: 218, garganta: 1.17 }, elvira: { tono: 178, garganta: 1.14, ritmo: 0.94 }, bruno: { tono: 88, garganta: 0.95, ritmo: 0.92 }, lope: { tono: 140, ritmo: 1.1 },
  yago: { tono: 92, garganta: 0.93, ritmo: 1.02 }, curro: { tono: 126, ritmo: 1.05 }, rosario: { tono: 206, garganta: 1.15 }, ermitano: { tono: 94, ritmo: 0.85, temblor: 0.7 }
};
// Trozos de conversación entre ellos: solo se oye el murmullo
export const CHARLAS = ['¿Y tú qué le dijiste?', 'Pues que vuelva mañana, claro.', 'Con este tiempo, cualquiera sabe.', 'Eso mismo decía mi abuela.', '¡No me digas!', 'Que sí, que lo vi yo.', 'Ya veremos, ya veremos.', '¿Cuánto pide por eso?'];
// Lo que suena en la Ciudadela (js/sonido-lugares.js). El gentío depende de cuánta gente ha vuelto: gentio()
export const SONIDOS = [
  { id: 'cascada', tipo: 'cascada', x: 179.4, z: -63.2, alcance: 190, volumen: 0.4 },
  { id: 'fuente', tipo: 'agua', x: 0, z: 150, alcance: 32, volumen: 0.34 },
  { id: 'gentio_mercado', tipo: 'gentio', x: 0, z: 78, alcance: 64, volumen: 0.42 },
  { id: 'gentio_plaza', tipo: 'gentio', x: 4, z: 146, alcance: 40, volumen: 0.2 }
];
export const CAMPANARIO = { x: 0, z: 78 };
// 0–1: de noche nadie; al principio, apenas unas voces; tras el final, la plaza llena
export const gentio = (p, noche, pelea) => (noche || pelea ? 0 : [0.12, 0.4, 0.65, 0.8, 1][tramo(p)]);

// Sitios de cada uno en la plaza para el final: detrás del héroe y los vecinos, saludando
export const PUBLICO = {
  yago: { x: 18.6, z: 147.6, mira: [10, 147] },
  casilda: { x: 5.2, z: 142.6, mira: [10, 147] }, nico: { x: 7.6, z: 142.2, mira: [10, 147] }, jimena: { x: 9.6, z: 141.6, mira: [10, 147] }, samir: { x: 12, z: 142, mira: [10, 147] },
  bruno: { x: 14.2, z: 142.6, mira: [10, 147] }, elvira: { x: 16.4, z: 143.6, mira: [10, 147] }, gonzalo: { x: 3.6, z: 144.6, mira: [10, 147] }, lope: { x: 17.6, z: 145.6, mira: [10, 147] }
};

export const tramo = p => (p.jefeDerrotado ? 4 : ['bosque', 'cascada', 'bastion'].filter(s => p.sellos[s]).length);

// Los que están en la calle ahora. En calidad baja, como mucho `tope`; quienes comercian o tienen algo que pedir (`fijos`)
// no faltan nunca. `fuera`: los que andan metidos en un favor, lejos de la ciudad
export function presentes(p, tope = 99, fijos = [], fuera = []) {
  const l = CIUDADANOS.filter(c => c.desde <= tramo(p) && !fuera.includes(c.id)), fijo = c => c.comercio || fijos.includes(c.id), hueco = tope - l.filter(fijo).length;
  let n = 0;
  return l.filter(c => fijo(c) || n++ < hueco);
}

// Lo que dice al encontrarse: primero lo que orienta; luego va rotando. n: veces que ha hablado en este tramo
export function frase(id, p, n = 0) {
  const c = CIUDADANOS.find(q => q.id === id), l = c ? c.frases[tramo(p)] : null;
  return l && l.length ? l[n % l.length] : null;
}
