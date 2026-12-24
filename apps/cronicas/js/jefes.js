// Los jefes de los tres Sellos (y el de la Cripta): datos y reglas (sin Three.js ni DOM), probado en test/jefes.test.js.
// La prueba de cada Sello despierta a su jefe, y al vencerlo el Sello brilla. Se vencen con lo que la prueba enseñó:
//  · Raigón (bosque): la corteza para casi todos los golpes. Hay que atraerlo hasta el haz de luz de los tótems, que se la
//    quema; mientras le crece otra vez se le puede herir. El haz tarda en recuperarse.
//  · Ondina (cascada): es agua, y la espada la atraviesa. Canta unas notas y hay que devolvérselas disparando a los mismos
//    cristales; entonces cuaja, cae y se la puede herir. Cuanta menos vida le queda, más larga es la canción.
//  · Gromak (bastión): su armadura para casi todos los golpes. Embiste en línea recta: hay que esquivarlo delante de un
//    pebetero encendido para que se estrelle contra él y el fuego del juramento le ponga la armadura al rojo. Ese pebetero
//    tarda en volver a prender. Cuando le queda un tercio menos de vida, llama a dos de los suyos.
// Que haya un jefe pendiente NO se guarda: se deduce de la prueba hecha y el Sello apagado. Los modelos y su
// comportamiento están en jefes-ia.js; el enlace con la partida, en aventura.js.
export const JEFES = {
  bosque: {
    tipo: 'raigon', nombre: 'Raigón, el Primer Roble', lema: 'Guardián de la arboleda', color: '#a8ff7a', vida: 900, dano: 22,
    entra: 23, sale: 58, reliquia: 'savia', escena: 'raigon',
    texto: 'Vence a Raigón: atráelo hasta el haz de luz de los tótems para quemarle la corteza',
    duro: 'La corteza para la espada: atráelo hasta el haz de luz de los tótems', alto: 5,
    herido: '¡El haz le quema la corteza! Golpéalo ahora', crece: 'Le crece otra corteza. El haz tardará en volver',
    fin: 'Raigón descansa', finLema: 'Sus raíces vuelven a sujetar la arboleda'
  },
  cascada: {
    tipo: 'ondina', nombre: 'Ondina, la Voz Ahogada', lema: 'Sierpe del lago', color: '#8fdcff', vida: 820, dano: 18,
    entra: 34, sale: 74, reliquia: 'perla', escena: 'ondina',
    texto: 'Vence a Ondina: devuélvele su canción con la Lanza en los cristales para que cuaje',
    duro: 'La espada la atraviesa como al agua: devuélvele su canción con los cristales', alto: 6,
    herido: '¡Ha cuajado! Golpéala antes de que vuelva a ser agua', crece: 'Ondina vuelve a ser agua',
    fin: 'Ondina ha recordado su voz', finLema: 'El lago vuelve a estar en calma'
  },
  bastion: {
    tipo: 'gromak', nombre: 'Gromak, Caudillo del Umbral', lema: 'El hacha que rompió el Bastión', color: '#ff8a3a', vida: 1000, dano: 24,
    entra: 17, sale: 46, reliquia: 'cuerno', escena: 'gromak',
    texto: 'Vence a Gromak: esquiva su embestida delante de un pebetero encendido para que se estrelle contra el fuego',
    duro: 'Su armadura para los golpes: haz que embista contra un pebetero encendido', alto: 2.6, plano: 0.62,
    herido: '¡Tiene la armadura al rojo! Golpéalo ahora', crece: 'La armadura se enfría. Ese pebetero tardará en volver a arder', duerme: 'Gromak vuelve a montar guardia',
    fin: 'Gromak ha caído', finLema: 'El fuego del juramento vuelve a tener dueño'
  },
  // El de la Cripta de los Doce (cripta.js): no guarda ningún Sello y es opcional
  cripta: {
    tipo: 'velador', nombre: 'Orvan, el Velador', lema: 'El que juró velar a los Doce', color: '#9fdcff', vida: 1150, dano: 24,
    entra: 27, sale: 85, reliquia: 'vela', escena: 'velador',
    texto: 'Vence a Orvan: solo le hiere un arma que arda. Préndela en los pebeteros de la nave',
    duro: 'Su armadura está helada: prende tu arma en un pebetero de la nave', alto: 2.2, plano: 0.55,
    herido: '¡Le has roto la guardia! Golpéalo ahora', crece: 'Orvan vuelve a alzar la guardia', duerme: 'Orvan vuelve a su vela',
    fin: 'Orvan descansa', finLema: 'Su guardia ha terminado'
  }
};
// Lo que le llega de cada golpe según esté protegido o herido, y lo que dura herido
export const CORAZA = { dura: 0.18, herida: 1.1, quemado: 7, cuajada: 7.5, haz: 13, pebetero: 9 };

// Dónde pelea Gromak: la explanada de delante del templete. No sale de `r` ni entra en el templete
export const FRAGUA = { x: -164, z: -137, r: 14, templete: { x: -160, z: -150, r: 6.8 } };
// Los tres pebeteros a su alrededor. A menos de CHOQUE metros de la línea de su embestida, se estrella
export const PEBETEROS = [[-177, -133], [-163, -124.5], [-149, -139]], CHOQUE = 2;
// El primer pebetero encendido con el que choca al ir de a a b; -1 si no choca
export function pebeteroEn(ax, az, bx, bz, encendido) {
  let q = -1, m = Infinity;
  PEBETEROS.forEach(([x, z], i) => { const d = Math.hypot(x - ax, z - az); if (encendido(i) && d < m && distanciaATramo(x, z, [ax, az, bx, bz]) < CHOQUE) { m = d; q = i; } });
  return q;
}

export const pruebaHecha = (p, s) => (s === 'bosque' ? !!p.totems.resuelto : s === 'cascada' ? !!p.resonancia.resuelto : s === 'bastion' ? !!p.braseros.resuelto : false);
// Los jefes que esperan: prueba hecha y Sello sin encender
export const jefesPendientes = p => Object.keys(JEFES).filter(s => !p.sellos[s] && pruebaHecha(p, s));

export function distanciaATramo(x, z, [ax, az, bx, bz]) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
// De unos cuantos sitios, el que queda más lejos del haz (para que Raigón no despierte ya dentro)
export function lejosDelHaz(sitios, tramos) {
  const d = q => Math.min(...tramos.map(t => distanciaATramo(q[0], q[1], t)));
  return tramos.length ? sitios.reduce((m, q) => (d(q) > d(m) ? q : m)) : sitios[0];
}

// En qué parte del combate está: 1, 2 o 3
export const parte = k => (k > 0.66 ? 1 : k > 0.33 ? 2 : 3);

// La canción de Ondina: tantas notas como la parte del combate, sin repetir dos seguidas
export function componerCancion(n, azar = Math.random) {
  const notas = [];
  for (let i = 0; i < n; i++) { const q = [0, 1, 2].filter(k => k !== notas[i - 1]); notas.push(q[Math.floor(azar() * q.length) % q.length]); }
  return { notas, dadas: 0, tiempo: 8 + n * 2 };
}
// Responder con un cristal: 'acierto', 'completa' o 'fallo'
export function responder(c, i) {
  if (c.notas[c.dadas] !== i) return 'fallo';
  return ++c.dadas >= c.notas.length ? 'completa' : 'acierto';
}
