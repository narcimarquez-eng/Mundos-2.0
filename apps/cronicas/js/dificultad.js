// Dificultad del juego: cuánto daño recibe el jugador, cuánta vida tienen los enemigos y cuánto valen sus ecos.
// Es una preferencia del jugador (como la calidad): se guarda en el navegador y se puede cambiar en cualquier momento.
// Sin Three.js ni DOM: probada en test/dificultad.test.js.
export const CLAVE_DIFICULTAD = 'cronicas-umbral-roto.dificultad';

export const DIFICULTADES = {
  historia: { nombre: 'Historia', dano: 0.55, vida: 0.75, ecos: 1, desc: 'Para seguir la aventura sin apuros: los golpes duelen la mitad y los enemigos aguantan menos.' },
  aventura: { nombre: 'Aventura', dano: 1, vida: 1, ecos: 1, desc: 'La medida del juego: esquiva, busca el hueco y mejora en la forja.' },
  leyenda: { nombre: 'Leyenda', dano: 1.4, vida: 1.3, ecos: 1.25, desc: 'Enemigos más duros que pegan más fuerte. Sus ecos valen un 25 % más.' }
};

export function leerDificultad(almacen) {
  try { const v = (almacen || globalThis.localStorage).getItem(CLAVE_DIFICULTAD); return DIFICULTADES[v] ? v : 'aventura'; } catch (e) { return 'aventura'; }
}
export function guardarDificultad(v, almacen) {
  try { (almacen || globalThis.localStorage).setItem(CLAVE_DIFICULTAD, DIFICULTADES[v] ? v : 'aventura'); } catch (e) { /* sin almacenamiento */ }
}
