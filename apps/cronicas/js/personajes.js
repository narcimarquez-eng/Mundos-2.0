// Personajes jugables de Crónicas: los héroes del estudio de Armaduras-glb, los que se ponen las armaduras de los gremios. Se eligen
// en el menú «Personaje» (título y pausa) y se recuerdan en localStorage. Cada uno tiene su cara, sus armas (ARMAS_DE en
// armaduras.js), las habilidades de esas armas (habilidades.js) y su estilo de combate (ESTILOS en estado.js).
// Cada clave es también la de su modelo en MODELOS (modelos.js).
export const PERSONAJES = {
  draconico: { nombre: 'Darian, de Altaguarda', desc: 'Una camisa remendada y la espada de su padre. Pelea de cerca. Las mejores armaduras del Yunque le darán un mandoble.' },
  arquera: { nombre: 'Aelis, del Bosque', desc: 'Elfa cazadora, con ropa de cuero y un arco de madera. Dispara de lejos con el ataque normal.' },
  sombra: { nombre: 'Zuri, de Calallave', desc: 'Un chaleco viejo y dos cuchillos. La más rápida: rodea al enemigo y golpea por la espalda.' },
  vitral: { nombre: 'Lyra, de Claraluz', desc: 'Tejedora, con su vestido de telar y un bastón de camino. Su Lanza Arcana se parte en colores y salta de un enemigo a otro.' }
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
