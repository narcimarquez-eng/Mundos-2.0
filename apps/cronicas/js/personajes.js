// Personajes jugables de Crónicas: el modelo del héroe se elige en el menú «Personaje» (título y pausa) y se recuerda
// en localStorage. Solo cambia el aspecto y las animaciones: vida, golpes y habilidades son las mismas.
// Cada clave es también la de su modelo en MODELOS (modelos.js).
export const PERSONAJES = {
  caballero: { nombre: 'Caballero Rúnico', desc: 'Armadura de placas con runas que arden en la Sobrecarga y capa al viento.' },
  soldado: { nombre: 'Soldado de la Guardia', desc: 'Coraza labrada, faldón carmesí y espada larga. Su armadura brilla como brasas en la Sobrecarga.' },
  elfo: { nombre: 'Mago Elfo', desc: 'Túnica blanca y azul con bordados de oro y bastón de cristal. En la Sobrecarga le envuelve un resplandor arcano.' },
  leon: { nombre: 'Guerrero León', desc: 'Armadura negra y dorada con gemas turquesa, corona y la espada larga del Soldado. En la Sobrecarga arde con un fulgor de oro.' }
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
