// Qué hace cada compañero cuando pelea a tu lado, además de pegar: una ayuda propia cada tanto (reglas y frases; quien las lleva a la escena es
// aliados.js). Pelean en las rondas del Corro (corro.js) y, si se ganaron los doce votos, en la cumbre. Lógica pura, con tests en test/corro.test.js.
export const AMPARO = 0.55, MARCA = 1.3;               // lo que llega del daño con Darian delante; lo que duele de más quien lleva la marca de Zuri
export const PEGA = { dano: 9, cada: 1.7 }, CIMA = { dano: 5, cada: 2.4 }; // en el Corro y contra el Guardián Colosal: ayudan, no ganan por ti
export const AGUANTE = 3;                              // golpes que encajan antes de hincar la rodilla
export const RODILLA = 5;                              // s con la rodilla en tierra. Nunca caen del todo
// s: { vida: la del héroe, de 0 a 1, cerca: enemigos a menos de 9 m, alguien: si hay a quién pegar }
export const AUXILIOS = {
  draconico: { nombre: 'Escudo del juramento', recarga: 30, dura: 6, color: '#ffb04a', clip: 'h2', toca: s => s.cerca > 0 && s.vida < 0.75, frases: ['¡Detrás de mí!', 'A este golpe llego yo.', 'Respira. Yo aguanto.'] },
  arquera: { nombre: 'Flecha de escarcha', recarga: 24, dura: 4.5, k: 0.6, cuantos: 2, color: '#8fdcff', clip: 'h1', toca: s => s.cerca > 1 || (s.cerca > 0 && s.vida < 0.5), frases: ['Que no se mueva nadie.', 'Tienes dos segundos. Bueno, cuatro.', 'Quietos ahí.'] },
  sombra: { nombre: 'Marca de sombra', recarga: 22, dura: 7, color: '#c07aff', clip: 'h1', toca: s => s.alguien, frases: ['Ese. Dale a ese.', 'Le he abierto la guardia.', 'Ahí. ¿Lo ves? Ahí.'] },
  vitral: { nombre: 'Luz prestada', recarga: 28, cura: 32, color: '#ffe08a', clip: 'h3', toca: s => s.vida < 0.55, frases: ['Todavía no te toca caer.', 'Toma, que a mí me sobra.', 'Levanta la cabeza.'] }
};
// Quién ayuda ahora: de los que tienen la suya lista (listos: [id]) y a quien le toca, por urgencia; o null
const ORDEN = ['vitral', 'draconico', 'arquera', 'sombra'];
export const quienAyuda = (listos, s) => ORDEN.find(k => listos.includes(k) && AUXILIOS[k].toca(s)) || null;
