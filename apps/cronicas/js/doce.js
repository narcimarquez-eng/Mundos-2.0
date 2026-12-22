// Las doce hogueras (después del final): seis siguen encendidas y seis se apagaron. Cada una tiene su prueba.
// Lógica pura (sin Three.js ni DOM), probada en test/doce.test.js. Lo que se ve y se toca está en apagadas.js.
// Una hoguera está encendida cuando su id está en partida.hogueras, como las demás. partida.doce dice si el Ermitaño ya lo
// ha pedido ('activo') y si ha terminado ('hecho').

// reto: lena | memoria | fatuos | relevo | vigilia | duelo. hacer: qué pide; piedra: lo que pone en la losa
export const APAGADAS = [
  { id: 'hoguera_linde', nombre: 'Hoguera de la Linde', x: -150, z: 190, icono: '🪵', reto: 'lena', ecos: 80,
    hacer: 'Linde del suroeste: reúne tres haces de leña seca', piedra: 'Aldara, que nunca dejó pasar frío a nadie' },
  { id: 'hoguera_piedras', nombre: 'Hoguera de las Piedras', x: -228, z: -88, icono: '🪨', reto: 'memoria', ecos: 100,
    hacer: 'Al oeste, tras el bosque: repite el canto de las cuatro piedras', piedra: 'Teón, que recordaba todos los nombres' },
  { id: 'hoguera_levante', nombre: 'Hoguera de Levante', x: 226, z: 24, icono: '✨', reto: 'fatuos', ecos: 100,
    hacer: 'Al este del lago: atrapa cinco fuegos fatuos con la Lanza', piedra: 'Mirra, que no falló un tiro ni una promesa' },
  { id: 'hoguera_canada', nombre: 'Hoguera de la Cañada', x: 106, z: -178, icono: '🔥', reto: 'relevo', ecos: 120,
    hacer: 'Cañada del norte: lleva la llama de la Hoguera del Arco antes de que se apague', piedra: 'Ibon, que llegó siempre a tiempo menos una vez' },
  { id: 'hoguera_brecha', nombre: 'Hoguera de la Brecha', x: -100, z: -226, icono: '🌙', reto: 'vigilia', ecos: 150,
    hacer: 'Brecha del norte: solo prende de noche. Defiéndela hasta el final', piedra: 'Nadir, que hizo todas las guardias de los demás' },
  { id: 'hoguera_primera', nombre: 'Hoguera del Primer Guardián', x: -40, z: -208, icono: '⚔', reto: 'duelo', ecos: 200,
    hacer: 'En la cumbre: gánate el fuego del Primer Guardián', piedra: 'Aquí ardió la primera. Quien la quiera, que la gane' }
];
export const TOTAL_HOGUERAS = 12;
export const ORIGEN_RELEVO = 'hoguera_cumbre';

export const encendida = (p, id) => p.hogueras.includes(id);
export const apagadas = p => APAGADAS.filter(h => !encendida(p, h.id));

// cerrado (la historia no ha acabado) → pedir → buscar → volver → hecho
export function estadoDoce(p) {
  if (p.doce === 'hecho') return 'hecho';
  if (!p.jefeDerrotado) return 'cerrado';
  if (p.doce !== 'activo') return 'pedir';
  return apagadas(p).length ? 'buscar' : 'volver';
}
export function aceptarDoce(p) { if (estadoDoce(p) !== 'pedir') return false; p.doce = 'activo'; return true; }
export function encenderApagada(p, id) {
  if (estadoDoce(p) !== 'buscar' || encendida(p, id) || !APAGADAS.some(h => h.id === id)) return false;
  p.hogueras.push(id); p.ultimaHoguera = id; return true;
}
export function acabarDoce(p) {
  if (estadoDoce(p) !== 'volver') return false;
  p.doce = 'hecho'; if (!p.reliquias.includes('llama')) p.reliquias.push('llama');
  return true;
}

// Lo que dice el Ermitaño
export const DICHOS = {
  pedir: 'Doce hogueras, doce Guardianes. Seis se apagaron con los suyos: la de Aldara, la de Teón, la de Mirra, la de Ibon, la de Nadir… y la del Primero. Yo ya no llego tan lejos. Cada una te pedirá algo, como pedían ellos. ¿Las enciendes por mí?',
  buscar: 'Te las he marcado en el mapa. Lee las losas: no eran héroes, eran mis amigos. La del Primer Guardián déjala para el final, que nunca regaló nada.',
  volver: 'Las he visto desde aquí. Una, y otra, y otra… Creí que me fallaban los ojos. Ven, siéntate. Quiero verlas todas contigo cuando caiga la noche.',
  hecho: 'Doce. Y esta noche, otra vez doce. Duerme donde quieras, Guardián: en todas te conocen.'
};

export function objetivoDoce(p) {
  const e = estadoDoce(p), capitulo = 'Epílogo · Las doce hogueras';
  if (e === 'pedir') return { capitulo, texto: 'Habla con el Ermitaño: aún queda algo por encender' };
  if (e === 'buscar') return { capitulo, texto: `Enciende las hogueras apagadas (${APAGADAS.length - apagadas(p).length}/${APAGADAS.length})` };
  if (e === 'volver') return { capitulo, texto: 'Vuelve con el Ermitaño: arden las doce' };
  return e === 'hecho' ? { capitulo: 'Guardián del Umbral', texto: 'Las doce hogueras arden. El reino es tuyo para explorarlo en paz' } : null;
}
// Para el diario: [{ texto, hecho }]
export const diarioDoce = p => (p.doce ? APAGADAS.map(h => ({ hecho: encendida(p, h.id), texto: encendida(p, h.id) ? `${h.nombre}: «${h.piedra}»` : `${h.icono} ${h.hacer}` })) : []);

// Reto de memoria: tres rondas, cada una con una nota más. Nunca dos veces seguidas la misma.
export const RONDAS = [3, 4, 5];
export function crearMemoria(azar = Math.random) {
  const sec = []; while (sec.length < RONDAS[RONDAS.length - 1]) { const i = Math.min(3, Math.floor(azar() * 4)); sec.push(i === sec[sec.length - 1] ? (i + 1) % 4 : i); }
  return { ronda: 0, k: 0, sec };
}
export const notasRonda = m => m.sec.slice(0, RONDAS[m.ronda]);
// 'bien' | 'ronda' (toca escuchar la siguiente) | 'resuelto' | 'fallo' (la misma ronda, desde el principio)
export function tocarPiedra(m, i) {
  if (m.sec[m.k] !== i) { m.k = 0; return 'fallo'; }
  if (++m.k < RONDAS[m.ronda]) return 'bien';
  m.k = 0; return ++m.ronda >= RONDAS.length ? 'resuelto' : 'ronda';
}

export const RETO = {
  haces: [[-172, 168], [-122, 206], [-160, 222]], // leña, alrededor de la Linde
  fatuos: 5, tFatuos: 40,                        // s para atraparlos
  tRelevo: 28, golpeRelevo: 4,                   // s que aguanta la llama y los que quita cada golpe
  emboscada: [['lobo', 58, -96], ['lobo', 84, -138], ['arquero', 104, -158]], // en el camino de la Cañada
  oleadas: [['lobo', 'lobo', 'lobo', 'lobo'], ['centinela', 'centinela', 'centinela', 'arquero', 'arquero'], ['bestia', 'bestia', 'centinela', 'centinela', 'acolito', 'acolito']],
  lejos: 48                                      // m: más allá, la prueba en curso se abandona
};
