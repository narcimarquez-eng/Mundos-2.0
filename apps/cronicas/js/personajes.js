// Personajes jugables de Crónicas: el modelo del héroe se elige en el menú «Personaje» (título y pausa) y se recuerda
// en localStorage. Cada uno tiene su aspecto y su estilo de combate (ESTILOS en estado.js).
// Cada clave es también la de su modelo en MODELOS (modelos.js).
export const PERSONAJES = {
  caballero: { nombre: 'Caballero Rúnico', desc: 'Armadura de placas con runas que arden en la Sobrecarga y capa al viento.' },
  soldado: { nombre: 'Soldado de la Guardia', desc: 'Coraza labrada, faldón carmesí y espada larga. Su armadura brilla como brasas en la Sobrecarga.' },
  elfo: { nombre: 'Mago Elfo', desc: 'Túnica blanca y azul con bordados de oro y bastón de cristal. En la Sobrecarga le envuelve un resplandor arcano.' },
  leon: { nombre: 'Guerrero León', desc: 'Armadura negra y dorada con gemas turquesa, corona y la espada larga del Soldado. En la Sobrecarga arde con un fulgor de oro.' },
  // Del estudio de Armaduras-glb (herramientas/heroes/)
  draconico: { nombre: 'Caballero Dragón', desc: 'Placas negras con vetas de brasa, corona de cuernos y un mandoble que quema lo que remata.' },
  arquera: { nombre: 'Arquera del Alba', desc: 'Elfa de armadura blanca y dorada. Su arco alado dispara de lejos con el ataque normal.' },
  sombra: { nombre: 'Sombra Carmesí', desc: 'Encapuchada, con dos dagas. La más rápida: rodea al enemigo y golpea por la espalda.' },
  vitral: { nombre: 'Tejedora de Vitral', desc: 'Maga de túnica con vidrieras. Su Lanza Arcana se parte en colores y salta de un enemigo a otro.' }
};

export const PERSONAJE_DEFECTO = 'caballero';
const CLAVE_PERSONAJE = 'cronicas-umbral-roto.personaje';

export function leerPersonaje(almacen) {
  try {
    const v = (almacen || globalThis.localStorage).getItem(CLAVE_PERSONAJE);
    return PERSONAJES[v] ? v : PERSONAJE_DEFECTO;
  } catch (e) { return PERSONAJE_DEFECTO; }
}

export function guardarPersonaje(clave, almacen) {
  try { (almacen || globalThis.localStorage).setItem(CLAVE_PERSONAJE, PERSONAJES[clave] ? clave : PERSONAJE_DEFECTO); } catch (e) { /* sin almacenamiento */ }
}
