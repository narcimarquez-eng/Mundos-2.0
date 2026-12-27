// Las habilidades del héroe: tres por arma, con el nombre, los colores y la animación que tienen en el estudio de Armaduras-glb.
// Lógica pura (sin Three.js ni DOM), probada en test/habilidades.test.js; quien las ejecuta y dibuja es habilidades-escena.js.
// Manda el arma que se lleva puesta (armaDe, en armaduras.js): al cambiar de armadura, cambian con ella.
//
// recarga: s hasta poder repetirla · aliento: lo que gasta · dano: el de cada golpe, antes de mejoras
// desde, hasta: tramo del clip (s) que dura; al acabar se recupera el control · vel: a qué velocidad va el clip
// golpes: segundos del clip en que da (medidos con herramientas/heroes/habilidades.mjs) · lejos: hasta dónde busca objetivo
// esquiva: mientras dura no te pueden dar
//
// tipo: qué hace   tajo   corta delante (alcance, arco)          asalto  avanza hacia el objetivo en cada golpe
//                  onda   media luna que atraviesa (alcance)     zigzag  salta de un enemigo a otro
//                  golpe  estalla en un sitio (radio)            sombra  aparece detrás del objetivo
//                  haz    rayo recto que dura (alcance, tics)    flechas las que se digan, en abanico
//                  nova   estalla alrededor de ti (radio)        lluvia  caen impactos en una zona (radio, impactos, durante)
export const HABILIDADES = {
  espada: [
    { id: 'relampago', nombre: 'Corte Relámpago', icono: '⚡', color: '#38bdf8', tipo: 'onda', recarga: 7, aliento: 16, dano: 34, alcance: 22, radio: 1.2, lejos: 20, desde: 0.35, hasta: 1.2, vel: 1.25, golpes: [0.8], texto: 'Un tajo de rayo que vuela y atraviesa a todos los que encuentra' },
    { id: 'asalto', nombre: 'Asalto Relámpago', icono: '💫', color: '#22d3ee', tipo: 'asalto', recarga: 10, aliento: 20, dano: 18, alcance: 3.2, arco: 2.6, avance: 4.5, lejos: 12, esquiva: true, desde: 0, hasta: 1.15, vel: 1.15, golpes: [0.15, 0.47, 0.82], texto: 'Tres golpes a la carrera; mientras dura no te pueden dar' },
    { id: 'celestial', nombre: 'Espada Celestial', icono: '🌟', color: '#fde047', tipo: 'golpe', recarga: 24, aliento: 28, dano: 86, radio: 4.6, lejos: 14, delante: 3.4, columna: true, desde: 0.1, hasta: 1.6, vel: 1.25, golpes: [1.25], texto: 'Una espada de luz cae sobre el enemigo y quienes le rodean' }
  ],
  mandoble: [
    { id: 'titanico', nombre: 'Tajo Titánico', icono: '🌋', color: '#f97316', tipo: 'tajo', recarga: 8, aliento: 22, dano: 34, alcance: 4.8, arco: 4.2, quema: 0.4, lejos: 7, desde: 0.25, hasta: 1.35, vel: 1.15, golpes: [0.55, 1.0], texto: 'Dos barridos enormes que queman a quien esté cerca' },
    { id: 'titanio', nombre: 'Onda de Titanio', icono: '🌙', color: '#f43f5e', tipo: 'onda', recarga: 11, aliento: 22, dano: 46, alcance: 18, radio: 2.1, lejos: 18, desde: 0.3, hasta: 1.25, vel: 1.1, golpes: [0.8], texto: 'Una media luna ancha que atraviesa a todos los que encuentra' },
    { id: 'colosal', nombre: 'Hendidura Colosal', icono: '☄️', color: '#ea580c', tipo: 'golpe', recarga: 25, aliento: 30, dano: 82, radio: 5.8, lejos: 0, delante: 2.6, quema: 0.5, desde: 0.55, hasta: 1.75, vel: 1.1, golpes: [1.22], texto: 'Saltas y partes el suelo: daña y quema a todos los que te rodean' }
  ],
  arco: [
    { id: 'glacial', nombre: 'Flecha Glacial', icono: '❄️', color: '#7dd3fc', tipo: 'flechas', recarga: 8, aliento: 14, dano: 40, flechas: 1, abanico: 0, radio: 3.4, frio: 0.55, dura: 4, lejos: 38, desde: 1.35, hasta: 2.65, vel: 2, golpes: [2.3], texto: 'Estalla en hielo: los que estén cerca van a cámara lenta 4 segundos' },
    { id: 'descarga', nombre: 'Descarga de Meteoros', icono: '🔥', color: '#f97316', tipo: 'flechas', recarga: 11, aliento: 20, dano: 13, flechas: 5, abanico: 0.42, radio: 1.6, quema: 0.4, lejos: 26, desde: 1.3, hasta: 2.7, vel: 2, golpes: [2.2], texto: 'Cinco flechas de fuego en abanico; de cerca le dan todas al mismo' },
    { id: 'prisma', nombre: 'Lluvia Prisma', icono: '🌈', color: '#f472b6', colores: ['#f472b6', '#38bdf8', '#fde047'], tipo: 'lluvia', recarga: 25, aliento: 28, dano: 18, impactos: 12, durante: 2.4, radio: 5.4, impacto: 2.1, lejos: 32, delante: 9, desde: 1.1, hasta: 2.8, vel: 1.9, golpes: [2.2], texto: 'Una lluvia de flechas de colores sobre toda una zona' }
  ],
  hojas: [
    { id: 'paso', nombre: 'Paso de Sombra', icono: '👤', color: '#a855f7', tipo: 'sombra', recarga: 6, aliento: 14, dano: 17, alcance: 3, arco: 3, lejos: 13, avance: 6, esquiva: true, desde: 0, hasta: 1.0, vel: 1.2, golpes: [0.44, 0.8], texto: 'Apareces detrás del enemigo y le das dos puñaladas por la espalda' },
    { id: 'zigzag', nombre: 'Zigzag Relámpago', icono: '⚡', color: '#e879f9', tipo: 'zigzag', recarga: 11, aliento: 22, dano: 24, alcance: 3.2, arco: 6.3, lejos: 11, avance: 3.5, esquiva: true, desde: 0, hasta: 1.25, vel: 1.05, golpes: [0.15, 0.47, 0.82, 1.12], texto: 'Cuatro cortes saltando de un enemigo a otro' },
    { id: 'rafaga', nombre: 'Ráfaga Sombría', icono: '🌀', color: '#4ade80', tipo: 'asalto', recarga: 23, aliento: 28, dano: 20, alcance: 3.6, arco: 6.3, avance: 1.2, lejos: 9, esquiva: true, desde: 0, hasta: 2.2, vel: 1.4, golpes: [0.12, 0.42, 0.75, 1.05, 1.3, 2.05], texto: 'Seis cortes a tu alrededor; mientras dura no te pueden dar' }
  ],
  baston: [
    { id: 'solar', nombre: 'Cañón Solar', icono: '🔆', color: '#f59e0b', tipo: 'haz', recarga: 9, aliento: 18, dano: 10, tics: 6, durante: 0.85, alcance: 16, radio: 1, lejos: 16, desde: 0.4, hasta: 2.0, vel: 1.3, golpes: [0.85], texto: 'Un rayo que atraviesa todo lo que tienes delante; gira contigo' },
    { id: 'meteoros', nombre: 'Lluvia de Meteoros', icono: '☄️', color: '#f97316', colores: ['#f97316', '#c084fc', '#fde047'], tipo: 'lluvia', recarga: 13, aliento: 22, dano: 30, impactos: 5, durante: 1.5, radio: 4, impacto: 2.7, quema: 0.3, lejos: 28, delante: 9, desde: 0.4, hasta: 1.3, vel: 1.4, golpes: [0.8], texto: 'Cinco meteoros caen sobre el enemigo y los suyos, y queman' },
    { id: 'supernova', nombre: 'Supernova Astral', icono: '✨', color: '#c084fc', tipo: 'nova', recarga: 24, aliento: 28, dano: 84, radio: 7.5, desde: 0.35, hasta: 1.65, vel: 1.3, golpes: [1.22], texto: 'Te elevas y estallas en luz: daña a todos los que te rodean' }
  ]
};
export const DURA_QUEMA = 3; // s que arde a quien le prenden
export const ICONO_ARMA = { espada: '⚔', mandoble: '⚔', arco: '🏹', hojas: '🗡', baston: '🪄' };

export const habilidadesDe = arma => HABILIDADES[arma] || HABILIDADES.espada;
export const duracion = h => (h.hasta - h.desde) / h.vel;           // s que se está haciendo
export const momento = (h, k) => (h.golpes[k] - h.desde) / h.vel;   // s desde que empieza hasta el golpe k

// j: estado del jugador (estado.js), con su arma y sus tres recargas. Qué falta para usar la i-ésima: null si se puede
export function faltaHabilidad(j, i) {
  const h = habilidadesDe(j.arma)[i];
  if (!h || j.muerto) return 'no';
  if (j.recargas[i] > 0) return 'recarga';
  return j.estamina < h.aliento * 0.5 ? 'aliento' : null; // con la mitad ya sale: que no se quede a medias por poco
}
// La gasta y la devuelve; null si no se puede
export function usarHabilidad(j, i) {
  if (faltaHabilidad(j, i)) return null;
  const h = habilidadesDe(j.arma)[i];
  j.estamina = Math.max(0, j.estamina - h.aliento); j.tSinGastar = 0; j.recargas[i] = h.recarga * (j.multRecarga || 1);
  return h;
}
export function recargar(j, dt) { for (let i = 0; i < 3; i++) if (j.recargas[i] > 0) j.recargas[i] = Math.max(0, j.recargas[i] - dt); }

// Lo que hace en total a un enemigo que se lo lleve todo (para equilibrarlas y para el menú)
export function danoTotal(h) { return h.dano * ({ haz: h.tics, lluvia: h.impactos / 2, flechas: h.flechas }[h.tipo] || h.golpes.length) * (1 + (h.quema || 0)); }
