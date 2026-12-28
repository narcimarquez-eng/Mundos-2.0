// Bestiario: los enemigos del kit del motor (js/enemigos-kit.js) que salen en Crónicas y cómo pelean. Solo datos.
// Uno nuevo: se trae con tools/enemigos/traer.mjs, se le da una entrada aquí y un sitio en su región (regiones.js).
//   nombre: el de aquí (sin él, el del kit). mide: metros en el juego (sin él, los del kit). ia: 'cuerpo' (persigue y golpea) o 'lejos' (guarda distancia y lanza orbes)
//   carga: s que avisa antes de golpear. radio y arco: lo que barre su golpe. salto: s entre salto y salto sobre el jugador
//   especial: su habilidad. cada: cada cuántos ataques. forma: 'circulo' (a su alrededor), 'cono' o 'linea' (delante) o
//   'alli' (donde esté el jugador). alcance: radio o largo en metros. manada: cuántos salen juntos
//   suelta: [material de armaduras.js, cuántos]; 'propio': el del gremio del héroe. ecos: lo que da al caer
//   jefe: { truco } → 'lluvia' (rocas), 'carga' (embestida; si choca queda aturdido) o 'invoca' (llama a los suyos: `siervo`; llama: con qué partes
//   de su vida). coraza: la parte del daño que pasa mientras no está aturdido
//   coloso: enorme, con su propia manera de pelear (colosos.js, colosos-ia.js); lomo: dónde lleva clavada el arma (y, z y largo, en partes de su
//   altura; x: inclinación). rojo: { frio, vat }: está al rojo y quema a quien le pega de cerca; se enfría `frio` s al soltar su habilidad (rojo.js)
//   o 'flauta' (toca: se cura y las raíces brotan bajo el jugador; lo calla una campana, raices-escena.js)
//   o 'ventisca' (hiela a quien no esté junto a una pira encendida: nieve-escena.js) o 'arena' (se hunde y sale bajo el jugador: desierto-escena.js)
import { KIT, urlEnemigo } from '../../../js/enemigos-kit.js';

export const BESTIAS = {
  // Peñahierro: lo que salió de la mina
  gruben: { ia: 'cuerpo', vida: 110, dano: 17, vel: 1.4, velPersigue: 4.2, aggro: 18, rango: 3, radio: 3.6, carga: 0.95, mide: 2.15, ecos: 20, suelta: ['hierro', 1],
    especial: { cada: 4, forma: 'linea', alcance: 7, ancho: 2.6, dano: 24 } },
  cerbax: { ia: 'cuerpo', vida: 62, dano: 12, vel: 2.2, velPersigue: 7, aggro: 22, rango: 2.8, radio: 3, carga: 0.62, mide: 1.45, cuadrupedo: true, salto: 5, ecos: 14, suelta: ['hierro', 1], manada: 2,
    especial: { cada: 5, forma: 'cono', alcance: 6.5, dano: 16 } },
  aldric: { ia: 'cuerpo', vida: 170, dano: 21, vel: 1.4, velPersigue: 4, aggro: 20, rango: 3.3, radio: 3.9, carga: 1, mide: 2.3, ecos: 32, suelta: ['hierro', 3], pesado: true,
    especial: { cada: 3, forma: 'circulo', alcance: 5.4, dano: 26 } },
  magmor: { ia: 'cuerpo', vida: 900, dano: 24, vel: 1.4, velPersigue: 3.5, aggro: 26, rango: 5, radio: 5.8, carga: 1.1, mide: 4.2, ecos: 160, suelta: ['hierro', 8], pesado: true,
    especial: { cada: 3, forma: 'circulo', alcance: 8.4, dano: 30 }, jefe: { truco: 'lluvia', color: '#ff7a2a', region: 'La montaña no quiere que la caven' } },
  // Hondarama: lo que ronda el bosque
  velkara: { ia: 'cuerpo', vida: 70, dano: 13, vel: 2, velPersigue: 5.6, aggro: 17, rango: 2.8, radio: 3.2, carga: 0.7, mide: 1.35, cuadrupedo: true, salto: 4.5, ecos: 15, suelta: ['cuero', 1], manada: 2,
    especial: { cada: 4, forma: 'circulo', alcance: 4, dano: 17 } },
  sporul: { ia: 'lejos', vida: 90, dano: 13, vel: 1.2, velPersigue: 2.8, aggro: 22, rango: 14, radio: 3.4, carga: 0.9, mide: 2.3, ecos: 20, suelta: ['cuero', 1],
    especial: { cada: 3, forma: 'alli', alcance: 3.4, dano: 19 } },
  hrodulf: { ia: 'cuerpo', vida: 180, dano: 19, vel: 2, velPersigue: 6.6, aggro: 24, rango: 3.2, radio: 3.7, carga: 0.7, mide: 2.4, salto: 5.5, ecos: 34, suelta: ['cuero', 3],
    especial: { cada: 4, forma: 'cono', alcance: 7, dano: 22 } },
  asteron: { ia: 'cuerpo', vida: 950, dano: 25, vel: 1.6, velPersigue: 4.4, aggro: 26, rango: 4.8, radio: 5.6, carga: 1, mide: 4, ecos: 160, suelta: ['cuero', 8], pesado: true,
    especial: { cada: 4, forma: 'linea', alcance: 11, ancho: 4, dano: 30 }, jefe: { truco: 'carga', color: '#ffb04a', region: 'Todos los caminos del bosque acaban en él' } },
  // Cantalba (natal.js): lo que sube de Las Raíces Hondas. Se les vence sin armadura ni mejoras
  dionae: { ia: 'cuerpo', vida: 44, dano: 9, vel: 0.9, velPersigue: 2.9, aggro: 15, rango: 2.7, radio: 3.2, carga: 0.95, mide: 1.75, ecos: 8, suelta: ['cuero', 1],
    especial: { cada: 3, forma: 'cono', alcance: 6, dano: 12 } },
  sthenos: { ia: 'cuerpo', vida: 58, dano: 10, vel: 1.6, velPersigue: 4.6, aggro: 16, rango: 2.8, radio: 3.1, carga: 0.85, mide: 1.2, cuadrupedo: true, ecos: 10, suelta: ['cuero', 1],
    especial: { cada: 4, forma: 'linea', alcance: 7, ancho: 2.4, dano: 13 } },
  strigor: { ia: 'cuerpo', vida: 50, dano: 10, vel: 2, velPersigue: 5.2, aggro: 22, rango: 2.7, radio: 3, carga: 0.75, mide: 1.6, salto: 6, ecos: 12, suelta: ['cuero', 1],
    especial: { cada: 4, forma: 'cono', alcance: 6, dano: 12 } },
  silvan: { ia: 'cuerpo', vida: 430, dano: 13, vel: 1.6, velPersigue: 4, aggro: 30, rango: 3.6, radio: 4.2, carga: 0.95, mide: 2.9, ecos: 90, suelta: ['cuero', 4], pesado: true,
    especial: { cada: 4, forma: 'circulo', alcance: 5.6, dano: 17 }, jefe: { truco: 'flauta', color: '#8ee05a', region: 'Toca, y todo lo que respira baja a escuchar' } },
  // Altaguarda (natal.js): la guarnición de Vharek, que sigue en su puesto, y las estatuas que ha despertado la grieta
  mordek: { nombre: 'Gárgola de la Guarda', ia: 'cuerpo', vida: 56, dano: 10, vel: 1.4, velPersigue: 4.2, aggro: 17, rango: 2.8, radio: 3.2, carga: 0.95, mide: 2.1, ecos: 11, suelta: ['hierro', 1],
    especial: { cada: 4, forma: 'circulo', alcance: 3.8, dano: 13 } },
  leonid: { nombre: 'Guardia firme', ia: 'cuerpo', vida: 50, dano: 10, vel: 1.5, velPersigue: 4, aggro: 18, rango: 3, radio: 3.3, carga: 0.9, mide: 2, ecos: 11, suelta: ['hierro', 1],
    especial: { cada: 4, forma: 'linea', alcance: 6, ancho: 2.4, dano: 13 } },
  demonio_labrador: { nombre: 'Can de la Guardia', ia: 'cuerpo', vida: 46, dano: 9, vel: 2, velPersigue: 5.6, aggro: 18, rango: 2.7, radio: 3, carga: 0.72, mide: 1.8, salto: 6, ecos: 11, suelta: ['hierro', 1],
    especial: { cada: 5, forma: 'cono', alcance: 5.4, dano: 12 } },
  sir_malrec: { nombre: 'Malrec, capitán de la Guardia', ia: 'cuerpo', vida: 400, dano: 14, vel: 1.4, velPersigue: 3.5, aggro: 30, rango: 3.6, radio: 4.2, carga: 1.05, mide: 2.7, ecos: 90, suelta: ['hierro', 4], pesado: true, coraza: 0.4, siervo: 'leonid',
    especial: { cada: 3, forma: 'linea', alcance: 9, ancho: 3, dano: 18 }, jefe: { truco: 'invoca', llama: [0.5], color: '#ffb45a', region: 'Juró no moverse hasta que vinieran a relevarlo' } },
  // Calallave (natal.js): el Fiador y su gente. flanco: por la espalda le entra todo, aunque lleve coraza (bestias-ia.js)
  skrit: { nombre: 'Rata de la Caja', ia: 'cuerpo', vida: 46, dano: 9, vel: 1.6, velPersigue: 4.8, aggro: 16, rango: 2.6, radio: 3, carga: 0.78, mide: 1.65, ecos: 10, suelta: ['cuero', 1],
    especial: { cada: 4, forma: 'cono', alcance: 5.4, dano: 12 } },
  brack: { nombre: 'Deudor ahogado', ia: 'cuerpo', vida: 60, dano: 11, vel: 1.1, velPersigue: 3.2, aggro: 16, rango: 3, radio: 3.3, carga: 1.05, mide: 2.1, ecos: 12, suelta: ['hierro', 1],
    especial: { cada: 4, forma: 'circulo', alcance: 4.4, dano: 13 } },
  demonio_nutria: { nombre: 'Cobradora de la marea', ia: 'cuerpo', vida: 44, dano: 9, vel: 1.8, velPersigue: 5.4, aggro: 18, rango: 2.7, radio: 3, carga: 0.74, mide: 1.45, cuadrupedo: true, ecos: 10, suelta: ['cuero', 1],
    especial: { cada: 4, forma: 'circulo', alcance: 3.4, dano: 12 } },
  varn: { nombre: 'Varn, el Fiador', ia: 'cuerpo', vida: 420, dano: 13, vel: 1.4, velPersigue: 3.9, aggro: 30, rango: 3.6, radio: 4.1, carga: 1, mide: 2.75, ecos: 90, suelta: ['hierro', 4], pesado: true, coraza: 0.32, flanco: true, siervo: 'brack',
    especial: { cada: 3, forma: 'circulo', alcance: 5.4, dano: 17 }, jefe: { truco: 'avaro', llama: [0.5], color: '#5ac8e8', region: 'Todo tiene un precio, y él lo sabe' } },
  // Claraluz (natal.js): lo que ha subido del lago a por el color. farol: solo le entra el daño desde el charco de luz de su color (catedral-escena.js)
  demonio_almizclera: { nombre: 'Rata del farol', ia: 'cuerpo', vida: 44, dano: 9, vel: 1.7, velPersigue: 5, aggro: 17, rango: 2.6, radio: 3, carga: 0.78, mide: 1.4, cuadrupedo: true, ecos: 10, suelta: ['eter', 1],
    especial: { cada: 4, forma: 'circulo', alcance: 3.3, dano: 12 } },
  demonio_lince: { nombre: 'Lince sin sombra', ia: 'cuerpo', vida: 56, dano: 11, vel: 2, velPersigue: 5.8, aggro: 18, rango: 2.8, radio: 3.1, carga: 0.72, mide: 1.4, cuadrupedo: true, salto: 5.5, ecos: 12, suelta: ['cuero', 1],
    especial: { cada: 5, forma: 'circulo', alcance: 3.6, dano: 14 } },
  selenyx: { nombre: 'Polilla del vidrio', ia: 'lejos', vida: 48, dano: 10, vel: 1.4, velPersigue: 3.2, aggro: 18, rango: 12, radio: 3.2, carga: 0.95, mide: 1.9, ecos: 13, suelta: ['eter', 1],
    especial: { cada: 3, forma: 'alli', alcance: 3, dano: 13 } },
  nerthul: { nombre: 'Nerthul, el Pescador de Colores', ia: 'cuerpo', vida: 430, dano: 13, vel: 1.3, velPersigue: 3.7, aggro: 34, rango: 3.8, radio: 4.2, carga: 1.05, mide: 3.1, ecos: 90, suelta: ['eter', 4], pesado: true, coraza: 0.22, farol: true, siervo: 'demonio_almizclera',
    especial: { cada: 3, forma: 'circulo', alcance: 5.6, dano: 17 }, jefe: { truco: 'farol', llama: [0.55], color: '#7ad8e8', region: 'Pesca lo que otros miran' } },
  // Torrevela: lo que despertó en el lago
  sorrel: { ia: 'cuerpo', vida: 80, dano: 15, vel: 1.6, velPersigue: 5.2, aggro: 18, rango: 2.8, radio: 3.3, carga: 0.8, mide: 2, ecos: 16, suelta: ['eter', 1], manada: 2,
    especial: { cada: 5, forma: 'alli', alcance: 3, dano: 17 } },
  nivareth: { ia: 'lejos', vida: 85, dano: 14, vel: 1.8, velPersigue: 3.6, aggro: 25, rango: 16, radio: 3.4, carga: 0.85, mide: 2.25, ecos: 22, suelta: ['eter', 1],
    especial: { cada: 3, forma: 'alli', alcance: 3.6, dano: 20 } },
  morgath: { ia: 'lejos', vida: 160, dano: 16, vel: 1.5, velPersigue: 3.4, aggro: 25, rango: 16, radio: 3.4, carga: 0.8, mide: 2, orbes: 2, ecos: 34, suelta: ['eter', 3],
    especial: { cada: 3, forma: 'alli', alcance: 4, dano: 23 } },
  osric: { ia: 'lejos', vida: 850, dano: 18, vel: 1.4, velPersigue: 3.2, aggro: 28, rango: 18, radio: 5, carga: 0.9, mide: 3.6, orbes: 3, ecos: 160, suelta: ['eter', 8], pesado: true,
    especial: { cada: 3, forma: 'alli', alcance: 5.2, dano: 28 }, jefe: { truco: 'invoca', color: '#c79aff', region: 'Reina sobre los que no pueden desobedecer' } },
  // Sierra Callada: lo que aguanta el frío
  sabrak: { ia: 'cuerpo', vida: 74, dano: 13, vel: 2, velPersigue: 6.4, aggro: 20, rango: 2.9, radio: 3.2, carga: 0.66, mide: 1.5, cuadrupedo: true, salto: 5, ecos: 17, suelta: ['propio', 1], manada: 2,
    especial: { cada: 5, forma: 'cono', alcance: 6, dano: 17 } },
  bjornheim: { ia: 'cuerpo', vida: 150, dano: 19, vel: 1.4, velPersigue: 5, aggro: 18, rango: 3.2, radio: 3.8, carga: 0.95, mide: 2, cuadrupedo: true, ecos: 28, suelta: ['propio', 1],
    especial: { cada: 3, forma: 'circulo', alcance: 5, dano: 22 } },
  umgorr: { ia: 'cuerpo', vida: 175, dano: 20, vel: 1.5, velPersigue: 4.6, aggro: 20, rango: 3.4, radio: 4, carga: 1, mide: 2.7, ecos: 32, suelta: ['propio', 2], pesado: true,
    especial: { cada: 3, forma: 'linea', alcance: 8, ancho: 3, dano: 25 } },
  hollow: { ia: 'cuerpo', vida: 125, dano: 18, vel: 1.8, velPersigue: 6, aggro: 22, rango: 3.3, radio: 3.7, carga: 0.8, mide: 2.9, ecos: 28, suelta: ['propio', 1],
    especial: { cada: 4, forma: 'alli', alcance: 3.8, dano: 21 } },
  cryon: { ia: 'cuerpo', vida: 680, dano: 20, vel: 1.3, velPersigue: 3.6, aggro: 26, rango: 4.6, radio: 5.2, carga: 1.1, mide: 3.7, ecos: 140, suelta: ['propio', 6], pesado: true,
    especial: { cada: 3, forma: 'circulo', alcance: 7.6, dano: 25 }, jefe: { truco: 'ventisca', color: '#8fe0ff', region: 'El último examen de los Doce' } },
  // Arenas de Nahir: lo que el faraón dejó de guardia
  ankrath: { ia: 'cuerpo', vida: 120, dano: 18, vel: 1.6, velPersigue: 5.4, aggro: 20, rango: 3.2, radio: 3.6, carga: 0.8, mide: 1.7, cuadrupedo: true, salto: 7, ecos: 24, suelta: ['propio', 1], manada: 2,
    especial: { cada: 4, forma: 'alli', alcance: 3.2, dano: 23 } },
  zahrakan: { ia: 'cuerpo', vida: 130, dano: 19, vel: 1.8, velPersigue: 6.2, aggro: 21, rango: 3.2, radio: 3.6, carga: 0.7, mide: 2.4, ecos: 28, suelta: ['propio', 1],
    especial: { cada: 3, forma: 'cono', alcance: 6, dano: 23 } },
  horakh: { ia: 'lejos', vida: 120, dano: 17, vel: 1.6, velPersigue: 3.8, aggro: 25, rango: 15, radio: 3.6, carga: 0.85, mide: 2.6, orbes: 2, ecos: 32, suelta: ['propio', 2],
    especial: { cada: 3, forma: 'alli', alcance: 3.8, dano: 23 } },
  anhur: { ia: 'cuerpo', vida: 210, dano: 23, vel: 1.4, velPersigue: 4.5, aggro: 20, rango: 3.5, radio: 4.1, carga: 1, mide: 2.9, ecos: 40, suelta: ['propio', 2], pesado: true,
    especial: { cada: 3, forma: 'linea', alcance: 8.5, ancho: 3, dano: 28 } },
  nekhemet: { ia: 'cuerpo', vida: 780, dano: 22, vel: 1.4, velPersigue: 4, aggro: 25, rango: 4.6, radio: 5.2, carga: 1, mide: 3.6, ecos: 160, suelta: ['propio', 8], pesado: true,
    especial: { cada: 3, forma: 'circulo', alcance: 7.4, dano: 27 }, jefe: { truco: 'arena', color: '#ffc24a', region: 'El que venció a los cuarenta' } },
  // La Fragua Honda: lo que sigue trabajando sin que nadie se lo mande
  demonio_lagarto: { ia: 'cuerpo', vida: 150, dano: 21, vel: 1.8, velPersigue: 6.2, aggro: 20, rango: 3.2, radio: 3.6, carga: 0.75, mide: 1.5, cuadrupedo: true, ecos: 34, suelta: ['propio', 1], manada: 2, rojo: { frio: 4.5 },
    especial: { cada: 3, forma: 'cono', alcance: 6.5, dano: 26 } },
  demonio_salamandra: { ia: 'cuerpo', vida: 130, dano: 20, vel: 1.8, velPersigue: 6.6, aggro: 21, rango: 3, radio: 3.4, carga: 0.7, mide: 1.05, cuadrupedo: true, ecos: 30, suelta: ['propio', 1], manada: 2, rojo: { frio: 5 },
    especial: { cada: 3, forma: 'circulo', alcance: 4.6, dano: 25 } },
  demonio_toro: { ia: 'cuerpo', vida: 330, dano: 27, vel: 1.4, velPersigue: 5.4, aggro: 21, rango: 4, radio: 4.6, carga: 1, mide: 2.7, cuadrupedo: true, ecos: 54, suelta: ['propio', 2], pesado: true, rojo: { frio: 4.5 },
    especial: { cada: 3, forma: 'linea', alcance: 10, ancho: 3.4, dano: 34 } },
  durgrim: { ia: 'cuerpo', vida: 420, dano: 26, vel: 1.4, velPersigue: 4.4, aggro: 18, rango: 3.8, radio: 4.4, carga: 0.95, mide: 2.7, ecos: 80, suelta: ['propio', 3], pesado: true, rojo: { frio: 3 },
    especial: { cada: 3, forma: 'circulo', alcance: 6, dano: 32 } },
  brontes: { ia: 'cuerpo', vida: 1050, dano: 28, vel: 1.4, velPersigue: 4.2, aggro: 28, rango: 5.2, radio: 6, carga: 1.05, mide: 4.6, ecos: 260, suelta: ['propio', 10], pesado: true, rojo: { frio: 2.6 },
    especial: { cada: 3, forma: 'circulo', alcance: 8.4, dano: 36 }, jefe: { truco: 'lluvia', color: '#ff8a2a', region: 'Le da igual quién lleve la coraza' } },
  // Los cuatro Ensayos (colosos.js), cada uno en su mapa
  oldrun: { coloso: true, arma: 'cruzado', polvo: '#8a7a5a', vida: 2300, dano: 26, vel: 1, velPersigue: 3.4, aggro: 15, rango: 7, radio: 8, carga: 1.3, mide: 11, ecos: 260, suelta: ['propio', 6], pesado: true, lomo: { y: 0.72, z: -0.08, x: -0.6, largo: 0.42 },
    especial: { cada: 99, forma: 'circulo', alcance: 9, dano: 30 }, jefe: { truco: 'coloso', color: '#b8e05a' } },
  mammorak: { coloso: true, arma: 'glaciar', polvo: '#e8f2fa', vida: 2900, dano: 30, vel: 1, velPersigue: 4, aggro: 15, rango: 7, radio: 8, carga: 1.3, mide: 8.6, cuadrupedo: true, ecos: 340, suelta: ['propio', 8], pesado: true, lomo: { y: 0.98, z: -0.2, x: -0.35, largo: 0.5 },
    especial: { cada: 99, forma: 'circulo', alcance: 9, dano: 34 }, jefe: { truco: 'coloso', color: '#8fe0ff' } },
  karkinos: { coloso: true, arma: 'tormenta', polvo: '#d8b98a', vida: 3500, dano: 34, vel: 1, velPersigue: 4.2, aggro: 15, rango: 7, radio: 8, carga: 1.3, mide: 7, cuadrupedo: true, ecos: 420, suelta: ['propio', 10], pesado: true, lomo: { y: 0.98, z: -0.16, x: -0.35, largo: 0.62 },
    especial: { cada: 99, forma: 'circulo', alcance: 9, dano: 38 }, jefe: { truco: 'coloso', color: '#ff9ac0' } },
  ferrum: { coloso: true, arma: 'soberano', polvo: '#5a4a44', vida: 4200, dano: 38, vel: 1, velPersigue: 3.6, aggro: 15, rango: 7, radio: 8, carga: 1.3, mide: 12, ecos: 560, suelta: ['propio', 14], pesado: true, lomo: { y: 0.74, z: -0.1, x: -0.6, largo: 0.42 },
    especial: { cada: 99, forma: 'circulo', alcance: 9, dano: 42 }, jefe: { truco: 'coloso', color: '#ff7a2a' } }
};

// Nombre corto para carteles y encargos
export const nombreBestia = id => (BESTIAS[id] && BESTIAS[id].nombre) || (KIT[id] ? KIT[id].nombre : id);

// Entradas para MODELOS (modelos.js), con la clave del enemigo
export function modelosBestias() {
  return Object.fromEntries(Object.entries(BESTIAS).map(([id, b]) => [id, {
    url: urlEnemigo(id), altura: b.mide || KIT[id].alto, mide: KIT[id].alto, ataque: 'Attack', golpe: b.cuadrupedo ? 0.53 : 0.36,
    cuadrupedo: b.cuadrupedo, nombre: nombreBestia(id), aparte: true, kit: true
  }]));
}
// Entradas para TIPOS (enemigos.js): ahí `radio` es lo que ocupa el cuerpo y `radioTajo` lo que barre su golpe
export function tiposBestias() {
  return Object.fromEntries(Object.entries(BESTIAS).map(([id, b]) => {
    const k = (b.mide || KIT[id].alto) / KIT[id].alto;
    return [id, { ...b, bestia: true, radioTajo: b.radio, radio: Math.min(b.coloso ? 4 : 2.2, Math.max(0.6, KIT[id].ancho * k * (b.coloso ? 0.36 : 0.42))) }];
  }));
}
