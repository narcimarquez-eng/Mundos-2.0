// Enlace directo a la Cripta de los Doce: apps/cronicas/?cripta
// El juego es el mismo, pero empieza en la puerta con una partida ya avanzada (los tres Sellos y las mejoras que se llevan a esa
// altura). Se guarda aparte: la partida de verdad del jugador ni se lee ni se toca.
import { CLAVE_GUARDADO, SELLOS, MEJORAS, crearPartida } from './estado.js';
import { JEFES } from './jefes.js';

export const esDirecto = consulta => new URLSearchParams(consulta).has('cripta');
export const claveGuardado = directo => (directo ? CLAVE_GUARDADO + '.cripta' : CLAVE_GUARDADO);

export function partidaCripta() {
  const p = crearPartida();
  for (const s of SELLOS) p.sellos[s] = true;
  p.totems.apunta = [1, 2, 3]; p.totems.resuelto = p.resonancia.resuelto = p.braseros.resuelto = true; p.braseros.encendidos = [true, true, true];
  for (const e of Object.values(p.encargos)) e.estado = 'cobrado';
  p.perro = 'contigo';
  p.reliquias = SELLOS.map(s => JEFES[s].reliquia);
  for (const k of Object.keys(MEJORAS)) p.mejoras[k] = 2;
  p.cripta.pedida = true;
  return p;
}
