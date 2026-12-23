// Los favores que piden los habitantes de la Ciudadela: qué quieren, cuándo y qué dan. Lógica pura (sin Three.js ni DOM),
// probada en test/favores.test.js. Lo que se ve y se toca está en favores-escena.js.
// Son opcionales: salen en el diario, en el mapa y en la brújula, pero la guía de la historia no pasa por ellos.
// Cada uno va de disponible → activo → cobrado; está «listo» cuando, activo, llega a su total. `desde`: Sellos que tienen que
// brillar para que lo pidan.
import { tramo } from './ciudadanos.js';

export const FAVORES = {
  jimena: {
    quien: 'jimena', gancho: 'Conozco tres tintes que ya nadie encuentra. ¿Tienes un momento?', titulo: 'Los colores de la bandera', icono: '🎨', desde: 1, total: 3, ecos: 100,
    hacer: 'Encuentra los tres tintes', boton: 'Los encontraré',
    pedir: 'Quiero tejer la bandera de los tres Sellos, pero los tintes buenos ya no llegan. Mi maestra los sacaba de aquí mismo y solo me dejó tres adivinanzas. Si me los traes, la primera que ondee será la nuestra.',
    falta: 'Sigue las adivinanzas. Mi maestra nunca apuntó un sitio: decía que lo que se busca se aprecia más.',
    hecho: '¡Los tres! Verde, azul y rojo. Hacía años que no veía estos colores juntos. Solo me quedaba una costura. Mira la puerta sur, y luego dime qué te parece.', despues: 'Ya ondea en la puerta sur. Cuando la mires, acuérdate de que es tuya.'
  },
  anselmo: {
    quien: 'anselmo', gancho: 'Esta noche va a haber jaleo en la puerta. Acércate, que te cuento.', titulo: 'La guardia de noche', icono: '🛡️', desde: 1, total: 1, ecos: 150,
    hacer: 'Defiende la puerta sur de noche, con Anselmo y Benito', boton: 'Cuenta conmigo',
    pedir: 'He visto antorchas al sur. Son saqueadores, y no vienen a por ti: vienen a por la puerta. De noche, cuando no se ve quién la tira. Somos dos para una puerta de cuatro.',
    falta: 'Atacan de noche. Unos irán derechos a la puerta: páralos antes de que lleguen, que a nosotros se nos cuelan.',
    hecho: 'La puerta sigue en pie, y nosotros también. Tres guardias han hecho hoy el trabajo de cuarenta. Toma: es la paga de los que faltan.', despues: 'Desde aquella noche no ha vuelto a verse una antorcha al sur.'
  },
  casilda: {
    quien: 'casilda', gancho: '¿Tienes el poni cerca? Necesito a alguien rápido.', titulo: 'Pan caliente', icono: '🥖', desde: 2, total: 1, ecos: 110, comida: 'hogaza',
    hacer: 'Lleva el pan a tres hogueras antes de que se enfríe', boton: 'Yo lo llevo',
    pedir: 'Antes dejábamos una hogaza en cada hoguera, para quien volviera de noche. Quiero que vuelva a haber. Bosque, cascada y la del Ermitaño. Pero tiene que llegar caliente: con el poni te da tiempo.',
    falta: 'El horno está encendido. Dime cuándo sales y cuento yo el tiempo.',
    hecho: '¡Las tres, y aún humeaban! Esta noche alguien cenará sin saber a quién dar las gracias. Ten, esta es la tuya.', despues: 'Cada tarde sale una hornada para los caminos. Ya la lleva Lope, que se lo sabe de memoria.'
  },
  elvira: {
    quien: 'elvira', gancho: '¡Eh, tú! ¿Has visto pasar un cerdo? ¿Y cinco?', titulo: 'Cerdos a la fuga', icono: '🐖', desde: 2, total: 5, ecos: 100, comida: 'estofado',
    hacer: 'Atrapa los cerdos sueltos por la Ciudadela', boton: 'Voy a por ellos',
    pedir: '¡Se han escapado! Cinco cerdos, y todos saben dónde están mis coles. Corren más de lo que parece y no se dejan engañar. Acorrálalos contra una pared.',
    falta: 'Andan por el mercado y las calles 🐖. Si te ven venir, tuercen: córtales el paso.',
    hecho: 'Cinco, y las coles enteras. No sé si has cazado una dragona, pero esto tiene más mérito. Siéntate, que hay estofado. No preguntes de qué.', despues: 'He puesto una puerta nueva al corral. La vieja la abrían ellos.'
  },
  benito: {
    quien: 'benito', gancho: '¿Has visto a Nico? Dime que has visto a Nico.', titulo: '¿Dónde está Nico?', icono: '👣', desde: 2, total: 1, ecos: 140,
    hacer: 'Encuentra a Nico y tráelo a la puerta sur', boton: 'Lo traeré',
    pedir: 'Nico ha salido por mi puerta y no lo he visto. Quería ver a la dragona «desde lejos». Llevaba una hogaza bajo el brazo, y ese crío lo deja todo perdido de migas. Tráelo antes de que se entere su madre.',
    falta: 'Se fue hacia el este, por la pradera. Sigue las migas. Y cuando lo encuentres, no corras más que él.',
    hecho: '¡Nico! …No le voy a gritar. Ya le grito luego. Gracias. Esto era para mi retiro, pero hoy he envejecido diez años, así que ya lo tengo.', despues: 'Ahora le pregunto a Nico adónde va cada vez que pasa. Diecisiete veces, hoy.'
  },
  lope: {
    quien: 'lope', gancho: 'Tengo una carreta parada en el lago y me falta alguien con espada.', titulo: 'La primera carreta', icono: '🛒', desde: 3, total: 1, ecos: 200,
    hacer: 'Escolta la carreta de Lope desde el lago hasta la plaza', boton: 'Te acompaño',
    pedir: 'Tengo una carreta cargada junto a la hoguera del lago. Harina, herramientas, sal. Si llega una, vendrán más: así funcionan los caminos. Pero los saqueadores también lo saben. ¿Me cubres?',
    falta: 'Te espero en la hoguera de la cascada. La burra no corre: si te alejas, nos paramos.',
    hecho: '¡Hemos llegado! ¿Has visto cómo salían a mirar? Hacía un año que no entraba una rueda en esta plaza. La mitad del beneficio es tuya. Bueno, un tercio.', despues: 'La burra se llama Paciencia. Se lo puse yo, y se rió ella.'
  }
};
export const IDS = Object.keys(FAVORES);

// Tintes de Jimena: la adivinanza dice dónde
export const TINTES = [
  { x: -196, z: 12, color: '#5fbf4a', nombre: 'verde de savia', pista: 'Verde: «Donde tres tótems se miran, crece a la sombra del que calla»' },
  { x: 118, z: -34, color: '#3f7de0', nombre: 'azul de lago', pista: 'Azul: «Donde el agua cae y luego descansa, en la orilla del poniente»' },
  { x: -112, z: -88, color: '#c8402e', nombre: 'rojo de ocre', pista: 'Rojo: «Al pie de la rampa del juramento, donde aún mancha la piedra»' }
];
export const CERDOS = [[8, 92], [-14, 84], [13, 69], [-20, 106], [20, 112]];
export const MIGAS = [
  { x: 22, z: 206, t: 'Migas de pan. Todavía crujen' }, { x: 46, z: 214, t: 'Más migas, y unas pisadas pequeñas' }, { x: 64, z: 200, t: 'Aquí se paró a hacer pis. Y siguió' },
  { x: 88, z: 206, t: 'Un trozo entero: algo lo asustó' }, { x: 108, z: 216, t: 'Pisadas de carrera, cuesta arriba' }
];
export const ESCONDITE = { x: 128, z: 214 };
export const PAN = { t: 80, hogueras: ['hoguera_bosque', 'hoguera_cascada', 'hoguera_ermitano'], cerca: 6 };
// meta: true, va a por la puerta o la carreta en vez de a por ti. [tipo, modelo, meta]
const O = ['centinela', 'orco', true], o = ['centinela', 'orco', false], B = ['bestia', null, true], A = ['arquero', 'orcoArquero', false];
export const PUERTA = { x: 0, z: 186, aguante: 100, golpe: 3, lejos: 70, oleadas: [[O, O, o], [O, O, O, A], [B, O, O, O, A]] };
// `ruta`: del lago a la plaza, con 1,5 m libres a cada lado (los caminos del mapa pasan entre casas y puestos). Los asaltos,
// en tanto por uno de la ruta, son antes de entrar en la Ciudadela. Si cambian el pueblo o sus alrededores, hay que revisarla
export const CARRETA = {
  ruta: [[101, 2], [88, 20], [66, 36], [61, 58], [60, 74], [40, 95], [20, 103], [4, 116], [1, 132], [5, 142], [11, 157]],
  vel: 3.1, aguante: 100, golpe: 5, lejos: 22, asaltos: [[0.13, [O, O]], [0.29, [O, O, A]], [0.44, [B, O, O]]]
};

export const favoresNuevos = () => Object.fromEntries(IDS.map(k => [k, { estado: 'disponible', hechos: [] }]));
export function sanearFavores(g) {
  const r = favoresNuevos();
  for (const k of IDS) {
    const e = g && g[k]; if (!e || !['disponible', 'activo', 'cobrado'].includes(e.estado)) continue;
    r[k].estado = e.estado; r[k].hechos = Array.isArray(e.hechos) ? [...new Set(e.hechos.filter(i => Number.isInteger(i) && i >= 0 && i < FAVORES[k].total))] : [];
  }
  return r;
}
export const favorAbierto = (p, k) => tramo(p) >= FAVORES[k].desde;
export const favorListo = (p, k) => p.favores[k].estado === 'activo' && p.favores[k].hechos.length >= FAVORES[k].total;
// El que tiene que ver ahora con esa persona, o null
export const favorDe = (p, quien) => IDS.find(k => FAVORES[k].quien === quien && favorAbierto(p, k) && p.favores[k].estado !== 'cobrado') || null;
export function aceptarFavor(p, k) { const e = p.favores[k]; if (!e || e.estado !== 'disponible' || !favorAbierto(p, k)) return false; e.estado = 'activo'; return true; }
// Anota la parte i. null si no toca; si no, { n, total, listo }
export function avanzarFavor(p, k, i = 0) {
  const e = p.favores[k], d = FAVORES[k]; if (e.estado !== 'activo' || e.hechos.includes(i) || i >= d.total) return null;
  e.hechos.push(i); return { titulo: d.titulo, n: e.hechos.length, total: d.total, listo: e.hechos.length >= d.total };
}
export function cobrarFavor(p, k) { if (!favorListo(p, k)) return 0; p.favores[k].estado = 'cobrado'; return FAVORES[k].ecos; }
export const favoresHechos = p => IDS.filter(k => p.favores[k].estado === 'cobrado').length;

// Para el diario: los que ya se pueden hacer y, con el encargo de Jimena en marcha, sus adivinanzas
export function diarioFavores(p) {
  const l = [];
  for (const k of IDS) {
    if (!favorAbierto(p, k)) continue;
    const d = FAVORES[k], e = p.favores[k], quien = d.quien[0].toUpperCase() + d.quien.slice(1);
    const falta = e.estado === 'disponible' ? `habla con ${quien}, en la Ciudadela` : favorListo(p, k) ? `vuelve con ${quien}` : d.hacer + (d.total > 1 ? ` (${e.hechos.length}/${d.total})` : '');
    l.push({ icono: d.icono, texto: `${d.titulo}${e.estado === 'cobrado' ? '' : ': ' + falta}`, hecho: e.estado === 'cobrado' });
    if (k === 'jimena' && e.estado === 'activo') TINTES.forEach((q, i) => { if (!e.hechos.includes(i)) l.push({ icono: '·', texto: q.pista, hecho: false }); });
  }
  return l;
}
// Quién no está paseando por la ciudad: anda metido en su favor
export function ausentes(p) {
  const l = [], en = k => p.favores[k].estado === 'activo' && !favorListo(p, k);
  if (en('benito')) l.push('nico'); if (en('lope')) l.push('lope');
  return l;
}
