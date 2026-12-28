// Enlaces directos: apps/cronicas/?cripta (a la Cripta de los Doce), ?gremios (al Valle de los Gremios), ?nieve (a Sierra Callada), ?desierto (a las Arenas de Nahir), ?volcan (a la Fragua Honda), ?corro (al Corro de los Doce), ?cantalba (al pueblo de Aelis, desde el principio de su historia), ?altaguarda (al de Darian) ?calallave (al de Zuri) y ?claraluz (al de Lyra).
// El juego es el mismo, pero empieza allí con una partida ya avanzada. Se guarda aparte: la partida de verdad del jugador ni se
// lee ni se toca.
import { CLAVE_GUARDADO, SELLOS, MEJORAS, crearPartida } from './estado.js';
import { JEFES } from './jefes.js';
import { CLASES, alistar, mejorar } from './armaduras.js';
import { conseguir } from './arsenal.js';

export const DIRECTOS = { cantalba: { boton: 'Despertar en Cantalba', heroe: 'arquera', partida: () => crearPartida('arquera') }, altaguarda: { boton: 'Despertar en Altaguarda', heroe: 'draconico', partida: () => crearPartida('draconico') }, calallave: { boton: 'Despertar en Calallave', heroe: 'sombra', partida: () => crearPartida('sombra') }, claraluz: { boton: 'Despertar en Claraluz', heroe: 'vitral', partida: () => crearPartida('vitral') }, cripta: { boton: 'Bajar a la Cripta', partida: partidaCripta }, gremios: { boton: 'Entrar en el Valle', partida: partidaGremios }, nieve: { boton: 'Subir a Sierra Callada', partida: partidaNieve }, desierto: { boton: 'Cruzar a las Arenas de Nahir', partida: partidaDesierto }, volcan: { boton: 'Bajar a la Fragua Honda', partida: partidaVolcan }, corro: { boton: 'Subir al Corro', partida: partidaCorro } };
export const directoDe = consulta => { const q = new URLSearchParams(consulta); return Object.keys(DIRECTOS).find(k => q.has(k)) || null; };
export const claveGuardado = directo => (directo ? CLAVE_GUARDADO + '.' + directo : CLAVE_GUARDADO);

// Recién llegado al valle, con lo que se lleva tras el primer Sello
export function partidaGremios() {
  const p = crearPartida();
  p.lugar = 'gremios'; p.libre = true; // los cuatro héroes, con todo aprendido
  for (const k of Object.keys(MEJORAS)) p.mejoras[k] = 1;
  return p;
}

// Con el primer contrato de los tres gremios cumplido, a falta de la lección del frío
export function partidaNieve() {
  const p = partidaGremios(); p.lugar = 'nieve'; p.nieve.pedida = true;
  for (const c of Object.keys(CLASES)) { alistar(p, c); p.gremios[c].hechos = 1; }
  conseguir(p, 'recluta'); conseguir(p, 'norte');
  return p;
}

// Con el grado C y dos contratos de cada gremio, a falta de la lección de la arena
export function partidaDesierto() {
  const p = partidaNieve(); p.lugar = 'desierto'; p.nieve.jefe = p.nieve.contada = p.desierto.pedida = true;
  for (const c of Object.keys(CLASES)) { p.gremios[c].hechos = 2; p.armaduras[c] = 2; for (const h of CLASES[c].heroes) mejorar(p, h, 'C'); }
  for (const k of Object.keys(MEJORAS)) p.mejoras[k] = 2;
  conseguir(p, 'lobo');
  return p;
}

// Con el grado B y los tres contratos de cada gremio, a falta de la lección del fuego
export function partidaVolcan() {
  const p = partidaDesierto(); p.lugar = 'volcan'; p.desierto.jefe = p.desierto.contada = p.volcan.pedida = true;
  for (const c of Object.keys(CLASES)) { p.gremios[c].hechos = 3; p.armaduras[c] = 3; for (const h of CLASES[c].heroes) mejorar(p, h, 'B'); }
  conseguir(p, 'glaciar');
  return p;
}

// Con el grado A, a falta de los doce votos
export function partidaCorro() {
  const p = partidaVolcan(); p.lugar = 'corro'; p.volcan.jefe = p.volcan.contada = p.corro.pedida = true;
  for (const c of Object.keys(CLASES)) { p.armaduras[c] = 4; for (const h of CLASES[c].heroes) mejorar(p, h, 'A'); }
  for (const k of Object.keys(MEJORAS)) p.mejoras[k] = 3;
  conseguir(p, 'tormenta');
  return p;
}

export function partidaCripta() {
  const p = crearPartida();
  for (const s of SELLOS) p.sellos[s] = true;
  p.totems.apunta = [1, 2, 3]; p.totems.resuelto = p.resonancia.resuelto = p.braseros.resuelto = true; p.braseros.encendidos = [true, true, true];
  for (const e of Object.values(p.encargos)) e.estado = 'cobrado';
  p.perro = 'contigo';
  p.reliquias = SELLOS.map(s => JEFES[s].reliquia);
  for (const k of Object.keys(MEJORAS)) p.mejoras[k] = 2;
  p.cripta.pedida = p.libre = true;
  return p;
}
