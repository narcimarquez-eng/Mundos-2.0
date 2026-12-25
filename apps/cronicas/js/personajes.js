// Personajes jugables de Crónicas: los héroes del estudio de Armaduras-glb, los que se ponen las armaduras de los gremios. Se eligen
// en el menú «Personaje» (título y pausa) y se recuerdan en localStorage. Cada uno tiene su cara, sus armas (ARMAS_DE en
// armaduras.js), las habilidades de esas armas (habilidades.js) y su estilo de combate (ESTILOS en estado.js).
// Cada clave es también la de su modelo en MODELOS (modelos.js).
export const PERSONAJES = {
  draconico: { nombre: 'Darian, Caballero Dragón', desc: 'Placas negras con vetas de brasa y un mandoble que quema lo que remata. Con las armaduras del Yunque también maneja la espada.' },
  arquera: { nombre: 'Aelis, Arquera del Alba', desc: 'Elfa de armadura blanca y dorada. Su arco alado dispara de lejos con el ataque normal.' },
  sombra: { nombre: 'Zuri, Sombra Carmesí', desc: 'Encapuchada, con dos dagas. La más rápida: rodea al enemigo y golpea por la espalda.' },
  vitral: { nombre: 'Lyra, Tejedora de Vitral', desc: 'Maga de túnica con vidrieras. Su Lanza Arcana se parte en colores y salta de un enemigo a otro.' }
};

export const PERSONAJE_DEFECTO = 'draconico';
// Los héroes de antes ya no se eligen: quien jugaba con uno sigue con el del mismo gremio, con su grado y sus mejoras
export const RELEVO = { caballero: 'draconico', soldado: 'draconico', leon: 'draconico', elfo: 'vitral' };
const CLAVE_PERSONAJE = 'cronicas-umbral-roto.personaje';

export function leerPersonaje(almacen) {
  try {
    const v = (almacen || globalThis.localStorage).getItem(CLAVE_PERSONAJE);
    return PERSONAJES[v] ? v : RELEVO[v] || PERSONAJE_DEFECTO;
  } catch (e) { return PERSONAJE_DEFECTO; }
}

export function guardarPersonaje(clave, almacen) {
  try { (almacen || globalThis.localStorage).setItem(CLAVE_PERSONAJE, PERSONAJES[clave] ? clave : PERSONAJE_DEFECTO); } catch (e) { /* sin almacenamiento */ }
}
