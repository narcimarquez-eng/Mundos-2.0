// Los jefes de los Sellos del Bosque y de la Cascada: datos y reglas (sin Three.js ni DOM), probado en test/jefes.test.js.
// La prueba de cada Sello despierta a su jefe, y al vencerlo el Sello brilla. Los dos se vencen con lo que la prueba enseñó:
//  · Raigón (bosque): la corteza para casi todos los golpes. Hay que atraerlo hasta el haz de luz de los tótems, que se la
//    quema; mientras le crece otra vez se le puede herir. El haz tarda en recuperarse.
//  · Ondina (cascada): es agua, y la espada la atraviesa. Canta unas notas y hay que devolvérselas disparando a los mismos
//    cristales; entonces cuaja, cae y se la puede herir. Cuanta menos vida le queda, más larga es la canción.
// Que haya un jefe pendiente NO se guarda: se deduce de la prueba hecha y el Sello apagado. Los modelos y su
// comportamiento están en jefes-ia.js; el enlace con la partida, en aventura.js.
export const JEFES = {
  bosque: {
    tipo: 'raigon', nombre: 'Raigón, el Primer Roble', lema: 'Guardián de la arboleda', color: '#a8ff7a', vida: 900, dano: 22,
    entra: 23, sale: 58, reliquia: 'savia', escena: 'raigon',
    texto: 'Vence a Raigón: atráelo hasta el haz de luz de los tótems para quemarle la corteza',
    duro: 'La corteza para la espada: atráelo hasta el haz de luz de los tótems',
    fin: 'Raigón descansa', finLema: 'Sus raíces vuelven a sujetar la arboleda'
  },
  cascada: {
    tipo: 'ondina', nombre: 'Ondina, la Voz Ahogada', lema: 'Sierpe del lago', color: '#8fdcff', vida: 820, dano: 18,
    entra: 34, sale: 74, reliquia: 'perla', escena: 'ondina',
    texto: 'Vence a Ondina: devuélvele su canción con la Lanza en los cristales para que cuaje',
    duro: 'La espada la atraviesa como al agua: devuélvele su canción con los cristales',
    fin: 'Ondina ha recordado su voz', finLema: 'El lago vuelve a estar en calma'
  }
};
// Lo que le llega de cada golpe según esté protegido o herido, y lo que dura herido
export const CORAZA = { dura: 0.18, herida: 1.1, quemado: 7, cuajada: 7.5, haz: 13 };

export const pruebaHecha = (p, s) => (s === 'bosque' ? !!p.totems.resuelto : s === 'cascada' ? !!p.resonancia.resuelto : false);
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
