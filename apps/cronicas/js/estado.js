// Crónicas del Umbral Roto — lógica pura del juego (sin Three.js ni DOM): estadísticas del jugador, combate,
// Sobrecarga Rúnica, viales, puzles de los 3 Sellos y guardado. Se prueba en Node (apps/cronicas/test/estado.test.js).

import { armadurasNuevas, sanearArmaduras, estiloVestido, armaDe, bonos } from './armaduras.js';
import { oficioNuevo, sanearOficio } from './oficio.js';
import { arsenalNuevo, sanearArsenal, aplicarArma } from './arsenal.js';
import { recargar } from './habilidades.js';
import { gremiosNuevos, sanearGremios } from './gremios.js';
import { nieveNueva, sanearNieve } from './nieve.js';
import { volcanNuevo, sanearVolcan } from './volcan.js';
import { corroNuevo, sanearCorro } from './corro.js';
import { desiertoNuevo, sanearDesierto } from './desierto.js';
import { sanearEntreno } from './nivel.js';
import { sanearLugar } from './regiones.js';
import { crearEncargos, sanearEncargos } from './encargos.js';
import { favoresNuevos, sanearFavores } from './favores.js';
import { criptaNueva, sanearCripta } from './cripta.js';
import { origenNuevo, sanearOrigen, situarPrologo, ORIGENES, multMaestria, multRecarga } from './origenes.js';
import { natalNuevo, sanearNatal } from './natal.js';
import { comercioNuevo, sanearComercio, comidaDe } from './comercio.js';

export const CLAVE_GUARDADO = 'cronicas-umbral-roto.v1';

export const SELLOS = ['bosque', 'cascada', 'bastion'];

export const AJUSTES = {
  vidaBase: 100,
  estaminaBase: 100,
  esenciaBase: 100,
  regenEstamina: 32,        // por segundo
  esperaRegen: 0.55,        // s sin gastar antes de regenerar
  costeCorrer: 11,          // por segundo
  costeEsquiva: 22,
  costeGolpe: [7, 8, 12],
  costeLanza: 18,
  danoGolpe: [14, 18, 28],
  danoLanza: 22,
  multSobrecarga: 1.85,
  duracionSobrecarga: 9,
  danoOnda: 34,
  radioOnda: 6.5,
  curaVial: 48,
  viales: 3,
  iframesEsquiva: 0.36,
  tiempoResonancia: 22,     // s para disparar a los 3 cristales tras la melodía
  tiempoAgujas: 30,         // s para encender las 4 Antorchas del Viento desde la primera
  esencia: { muerte: 26, golpe: 4, cofre: 45, cristal: 12, sello: 50, esquiva: 12 },
  multContra: 1.6,          // el primer tajo tras una esquiva perfecta
  tiempoContra: 2.6,        // s para aprovecharlo
  tiempoLento: 0.8,         // s que los enemigos van a cámara lenta tras una esquiva perfecta
  ecos: { centinela: 12, acolito: 14, bestia: 16, arquero: 14, lobo: 7, presa: 8, jabali: 18, oso: 60, ciervo: 45, dragon: 220, campeon: 90, cofre: 40, sello: 60, raigon: 150, ondina: 180, gromak: 210, velador: 260 },
  ecosNoche: 1.5            // de noche hay más criaturas y sus ecos valen más
};

// Estilo de cada héroe (claves de personajes.js): solo lo que cambia respecto a la base. «texto» se ve en el menú.
// ritmo: velocidad de los golpes; alcance: metros de más; remate: parte del daño que quema tras el tercer golpe; espalda:
// multiplica el daño por detrás; flechas: el ataque normal dispara; rebotes: enemigos a los que salta la Lanza
export const ESTILOS = {
  draconico: { vida: 10, texto: 'Espada: golpes equilibrados y algo más de vida (+10)' },
  arquera: { vida: -15, espada: 0.7, flechas: true, texto: 'Tiradora: el ataque normal son flechas (−30 % de daño); menos vida (−15)' },
  sombra: { vida: -10, espada: 0.72, costeGolpe: 0.7, ritmo: 1.4, alcance: -0.3, espalda: 1.8, texto: 'Dos dagas: golpea un 40 % más rápido y hace ×1,8 por la espalda; cada tajo, −28 %' },
  vitral: { vida: -10, espada: 0.85, lanza: 1.1, rebotes: 2, texto: 'Prisma: la Lanza Arcana salta a otros 2 enemigos; menos vida (−10) y golpes flojos (−15 %)' }
};

// Mejoras que se compran con Ecos en las hogueras. «porNivel» se suma en cada nivel.
export const NIVEL_MEJORA_MAX = 5;
export const MEJORAS = {
  vigor: { nombre: 'Vigor', icono: '❤', porNivel: 12, texto: '+12 de vida' },
  aliento: { nombre: 'Aliento', icono: '🍃', porNivel: 10, texto: '+10 de aliento' },
  filo: { nombre: 'Filo rúnico', icono: '⚔', porNivel: 0.08, texto: '+8 % de daño del arma y sus habilidades' },
  arcano: { nombre: 'Saber arcano', icono: '✦', porNivel: 0.1, texto: '+10 % de Lanza Arcana y de la magia del bastón' }
};
const sinMejoras = () => Object.fromEntries(Object.keys(MEJORAS).map(k => [k, 0]));
const nivelDe = (g, k) => Math.max(0, Math.min(NIVEL_MEJORA_MAX, Math.floor(Number(g.mejoras && g.mejoras[k]) || 0)));

export function costeMejora(nivel) { return 40 + 35 * nivel; }

// Compra un nivel. Devuelve false si faltan ecos o ya está al máximo.
export function comprarMejora(partida, clave) {
  if (!MEJORAS[clave]) return false;
  const n = nivelDe(partida, clave), coste = costeMejora(n);
  if (n >= NIVEL_MEJORA_MAX || partida.ecos < coste) return false;
  partida.ecos -= coste;
  partida.mejoras[clave] = n + 1;
  return true;
}

// true si los ecos alcanzan para alguna mejora
export function hayMejoraDisponible(partida) {
  return Object.keys(MEJORAS).some(k => { const n = nivelDe(partida, k); return n < NIVEL_MEJORA_MAX && partida.ecos >= costeMejora(n); });
}

export function ganarEcos(partida, motivo) {
  const v = typeof motivo === 'number' ? motivo : (AJUSTES.ecos[motivo] || 0);
  partida.ecos += v;
  return v;
}

// heroe: clave de ESTILOS; sin ella, valores base
export function crearEstadoJugador(guardado, heroe) {
  const g = guardado || {};
  const est = estiloVestido(ESTILOS[heroe] || {}, g, heroe), plato = comidaDe(g) || {}; // lo que ha comido en el puesto de Samir
  const rel = g.reliquias || [];
  const vidaMax = AJUSTES.vidaBase + 25 * rel.filter(r => r === 'corazon').length + (rel.includes('cuerno_guardia') ? 15 : 0) + (est.vida || 0) + MEJORAS.vigor.porNivel * nivelDe(g, 'vigor') + (plato.vida || 0);
  const estaminaMax = AJUSTES.estaminaBase + 25 * rel.filter(r => r === 'aliento').length + (rel.includes('reclamo') ? 15 : 0) + (est.estamina || 0) + MEJORAS.aliento.porNivel * nivelDe(g, 'aliento') + (plato.aliento || 0);
  const esenciaMax = AJUSTES.esenciaBase + (rel.includes('ganzua') ? 15 : 0), arma = armaDe(g, heroe), suyo = bonos(g, heroe), mago = arma === 'baston';
  const vialesMax = AJUSTES.viales + rel.filter(r => r === 'pluma').length + (rel.includes('caliz') ? 1 : 0) + (g.frascos || 0);
  return aplicarArma({ // con lo que añade el arma forjada que lleve
    vida: vidaMax, vidaMax,
    estamina: estaminaMax, estaminaMax,
    esencia: Math.min(esenciaMax, g.esencia || 0), esenciaMax,
    danoExtra: rel.filter(r => r === 'filo').length * 0.2 + (rel.includes('llama') ? 0.25 : 0) + (plato.dano || 0),
    multEspada: (est.espada || 1) * (1 + MEJORAS.filo.porNivel * nivelDe(g, 'filo')),
    multLanza: (est.lanza || 1) * (1 + MEJORAS.arcano.porNivel * nivelDe(g, 'arcano')),
    arma,
    // las habilidades suben con el grado y con las mejoras, pero no cargan con lo que cada arma quita a los tajos
    multHabilidad: (rel.includes('prisma') ? 1.06 : 1) * multMaestria(g, heroe) * (mago ? (1 + (suyo.lanza || 0)) * (1 + MEJORAS.arcano.porNivel * nivelDe(g, 'arcano')) : (1 + (suyo.espada || 0)) * (1 + MEJORAS.filo.porNivel * nivelDe(g, 'filo'))),
    multRecarga: multRecarga(g), // con las cuatro esquirlas juntas, vuelven antes (origenes.js)
    recargas: [0, 0, 0],
    armadura: (est.armadura || 1) * (rel.includes('escama') ? 0.9 : 1), // multiplica el daño recibido
    costeGolpe: est.costeGolpe || 1,   // multiplican la estamina que gastan
    costeLanza: (est.costeLanza || 1) * (rel.includes('perla') ? 0.7 : 1),
    multCura: rel.includes('savia') ? 1.25 : 1, // lo que curan los viales
    vela: rel.includes('vela'), // Vela de Orvan: al caer, se levanta una vez; vuelve a arder al descansar
    velaUsada: false,
    multSobrecargaDura: rel.includes('cuerno') ? 1.4 : 1,
    multContra: est.multContra || AJUSTES.multContra,
    ritmo: est.ritmo || 1, alcance: est.alcance || 0, remate: est.remate || 0, espalda: est.espalda || 1, flechas: !!est.flechas, rebotes: est.rebotes || 0,
    botin: 0,          // vida que le devuelve cada enemigo que cae
    contra: 0,         // s que queda disponible el contraataque
    viales: g.viales == null ? vialesMax : Math.min(vialesMax, g.viales),
    vialesMax,
    tSinGastar: 0,
    sobrecarga: 0,     // s restantes de Sobrecarga Rúnica
    iframes: 0,
    muerto: false
  }, g, heroe);
}

// Recalcula los máximos y multiplicadores tras una reliquia, una mejora o un cambio de héroe, sin curar ni quitar de
// más: lo que sube el máximo se suma a lo actual y lo que baja solo recorta.
export function recalcularJugador(j, partida, heroe) {
  const n = crearEstadoJugador(partida, heroe);
  for (const [v, max] of [['vida', 'vidaMax'], ['estamina', 'estaminaMax'], ['viales', 'vialesMax']]) {
    j[v] = Math.max(v === 'vida' && !j.muerto ? 1 : 0, Math.min(n[max], j[v] + Math.max(0, n[max] - j[max])));
    j[max] = n[max];
  }
  for (const k of ['danoExtra', 'multEspada', 'multLanza', 'multHabilidad', 'multRecarga', 'arma', 'armadura', 'costeGolpe', 'costeLanza', 'multContra', 'multCura', 'multSobrecargaDura', 'ritmo', 'alcance', 'remate', 'espalda', 'flechas', 'rebotes', 'vela', 'botin']) j[k] = n[k];
  return j;
}

export function costeGolpe(j, paso) { return AJUSTES.costeGolpe[Math.max(0, Math.min(2, paso))] * j.costeGolpe; }
export function costeLanza(j) { return AJUSTES.costeLanza * j.costeLanza; }

// Esquiva perfecta: un ataque enemigo cae durante la invulnerabilidad de la esquiva
export function esquivaPerfecta(j) {
  j.contra = AJUSTES.tiempoContra;
  ganarEsencia(j, 'esquiva');
}
// Gasta el contraataque preparado (lo hace el siguiente tajo); true si lo había
export function usarContraataque(j) {
  if (!(j.contra > 0)) return false;
  j.contra = 0;
  return true;
}

// Gasta estamina; devuelve false si no hay suficiente (las acciones se permiten con un mínimo para no frustrar)
export function gastarEstamina(j, coste) {
  if (j.estamina < Math.min(coste, 6)) return false;
  j.estamina = Math.max(0, j.estamina - coste);
  j.tSinGastar = 0;
  return true;
}

export function actualizarJugador(j, dt, opts) {
  const o = opts || {};
  j.tSinGastar += dt;
  if (o.corriendo) {
    j.estamina = Math.max(0, j.estamina - AJUSTES.costeCorrer * dt);
    j.tSinGastar = 0;
  } else if (j.tSinGastar > AJUSTES.esperaRegen) {
    j.estamina = Math.min(j.estaminaMax, j.estamina + AJUSTES.regenEstamina * dt);
  }
  if (j.iframes > 0) j.iframes = Math.max(0, j.iframes - dt);
  if (j.sobrecarga > 0) j.sobrecarga = Math.max(0, j.sobrecarga - dt);
  if (j.contra > 0) j.contra = Math.max(0, j.contra - dt);
  recargar(j, dt);
}

export function danoGolpe(j, paso, contra) {
  const base = AJUSTES.danoGolpe[Math.max(0, Math.min(2, paso))];
  return Math.round(base * j.multEspada * (contra ? j.multContra : 1) * (1 + j.danoExtra) * (j.sobrecarga > 0 ? AJUSTES.multSobrecarga : 1));
}

// ¿Le da por la espalda? yaw: hacia dónde mira el enemigo; (dx, dz): del jugador al enemigo
export function porLaEspalda(yaw, dx, dz) { const l = Math.hypot(dx, dz); return l > 0.01 && (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / l > 0.45; }

export function danoLanza(j) {
  return Math.round(AJUSTES.danoLanza * j.multLanza * (1 + j.danoExtra) * (j.sobrecarga > 0 ? AJUSTES.multSobrecarga : 1));
}

// base: daño del golpe de la habilidad (habilidades.js)
export function danoHabilidad(j, base) { return base * j.multHabilidad * (1 + j.danoExtra) * (j.sobrecarga > 0 ? AJUSTES.multSobrecarga : 1); }

// Aplica daño al jugador respetando los i-frames de la esquiva. Devuelve el daño efectivo.
export function recibirDano(j, cantidad) {
  if (j.muerto || j.iframes > 0 || cantidad <= 0) return 0;
  const d = Math.min(j.vida, Math.max(1, Math.round(cantidad * j.armadura)));
  j.vida -= d;
  if (j.vida <= 0) {
    j.vida = 0;
    if (j.vela && !j.velaUsada) { j.velaUsada = true; j.vida = Math.round(j.vidaMax / 2); j.iframes = 1.6; } // Vela de Orvan
    else j.muerto = true;
  }
  return d;
}

export function ganarEsencia(j, motivo) {
  const v = typeof motivo === 'number' ? motivo : (AJUSTES.esencia[motivo] || 0);
  j.esencia = Math.min(j.esenciaMax, j.esencia + v);
  return j.esencia;
}

export function puedeSobrecarga(j) { return j.esencia >= j.esenciaMax && j.sobrecarga <= 0; }

export function activarSobrecarga(j) {
  if (!puedeSobrecarga(j)) return false;
  j.esencia = 0;
  j.sobrecarga = AJUSTES.duracionSobrecarga * (j.multSobrecargaDura || 1);
  return true;
}

export function beberVial(j) {
  if (j.viales <= 0 || j.vida >= j.vidaMax || j.muerto) return false;
  j.viales--;
  j.vida = Math.min(j.vidaMax, j.vida + Math.round(AJUSTES.curaVial * (j.multCura || 1)));
  return true;
}

export function descansar(j) {
  j.vida = j.vidaMax;
  j.estamina = j.estaminaMax;
  j.viales = j.vialesMax;
  j.muerto = false; j.velaUsada = false;
}

// ---------------------------------------------------------------------------
// Puzle 1 — Alineación de tótems. Cada tótem apunta a uno de los otros nodos (tótems o altar). El haz nace en
// el tótem fuente y salta de nodo en nodo; se resuelve si llega al altar tras recorrer los 3 tótems.
// ---------------------------------------------------------------------------
export function crearPuzleTotems() {
  // nodos 0,1,2 = tótems; 3 = altar. Objetivos posibles de cada tótem (cíclicos al pulsar E o golpear)
  return { fuente: 0, apunta: [3, 0, 1], resuelto: false };
}

export function opcionesTotem(i) { return [0, 1, 2, 3].filter(n => n !== i); }

export function girarTotem(p, i) {
  if (p.resuelto) return p;
  const ops = opcionesTotem(i);
  const k = ops.indexOf(p.apunta[i]);
  p.apunta[i] = ops[(k + 1) % ops.length];
  p.resuelto = cadenaTotems(p).resuelto;
  return p;
}

export function cadenaTotems(p) {
  const recorrido = [p.fuente];
  let actual = p.fuente;
  for (let n = 0; n < 4; n++) {
    const sig = p.apunta[actual];
    if (sig === 3) { recorrido.push(3); break; }
    if (recorrido.includes(sig)) break;
    recorrido.push(sig);
    actual = sig;
  }
  const llega = recorrido[recorrido.length - 1] === 3;
  const todos = [0, 1, 2].every(t => recorrido.includes(t));
  return { recorrido, resuelto: llega && todos };
}

// ---------------------------------------------------------------------------
// Puzle 2 — Cristales de resonancia: memorizar una secuencia de 3 y dispararles en orden antes de que decaiga.
// ---------------------------------------------------------------------------
export function crearPuzleResonancia(semilla) {
  const ordenes = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]];
  return { secuencia: ordenes[Math.abs(semilla | 0) % ordenes.length].slice(), progreso: 0, activo: false, tiempo: 0, resuelto: false, limite: AJUSTES.tiempoResonancia };
}

export function iniciarResonancia(p) {
  if (p.resuelto) return p;
  p.activo = true; p.progreso = 0; p.tiempo = p.limite;
  return p;
}

// Devuelve 'acierto' | 'fallo' | 'resuelto' | 'inactivo'
export function golpearCristal(p, i) {
  if (p.resuelto) return 'resuelto';
  if (!p.activo) return 'inactivo';
  if (p.secuencia[p.progreso] === i) {
    p.progreso++;
    if (p.progreso >= p.secuencia.length) { p.resuelto = true; p.activo = false; return 'resuelto'; }
    return 'acierto';
  }
  p.activo = false; p.progreso = 0;
  return 'fallo';
}

export function actualizarResonancia(p, dt) {
  if (!p.activo) return false;
  p.tiempo -= dt;
  if (p.tiempo <= 0) { p.activo = false; p.progreso = 0; return true; } // decayó
  return false;
}

// ---------------------------------------------------------------------------
// Puzle 3 — Braseros del Juramento
// ---------------------------------------------------------------------------
export function crearPuzleBraseros() { return { encendidos: [false, false, false], resuelto: false }; }

export function encenderBrasero(p, i) {
  if (p.encendidos[i]) return false;
  p.encendidos[i] = true;
  p.resuelto = p.encendidos.every(Boolean);
  return true;
}

// ---------------------------------------------------------------------------
// Prueba opcional — Antorchas del Viento (Desfiladero de las Agujas): encender las 4 a mano antes de que el viento
// las apague; el plazo empieza con la primera. Al lograrlo se abre el cofre de la Pluma del Halcón.
// ---------------------------------------------------------------------------
export const N_ANTORCHAS = 4;
export function crearPuzleAgujas() { return { encendidas: Array(N_ANTORCHAS).fill(false), activo: false, tiempo: 0, resuelto: false }; }

// Devuelve 'primera' | 'encendida' | 'resuelto' | 'ya'
export function encenderAntorcha(p, i, limite = AJUSTES.tiempoAgujas) {
  if (p.resuelto || p.encendidas[i]) return 'ya';
  p.encendidas[i] = true;
  if (p.encendidas.every(Boolean)) { p.resuelto = true; p.activo = false; p.tiempo = 0; return 'resuelto'; }
  if (!p.activo) { p.activo = true; p.tiempo = limite; return 'primera'; }
  return 'encendida';
}

// true si el viento acaba de apagarlas (plazo agotado)
export function actualizarAgujas(p, dt) {
  if (!p.activo || p.resuelto) return false;
  p.tiempo -= dt;
  if (p.tiempo > 0) return false;
  p.activo = false; p.tiempo = 0; p.encendidas = p.encendidas.map(() => false);
  return true;
}

// ---------------------------------------------------------------------------
// Partida completa y guardado
// ---------------------------------------------------------------------------
// heroe: el elegido, con su prólogo por delante (origenes.js); sin él, una partida sin prólogo
export function crearPartida(heroe) {
  return {
    version: 1,
    ...origenNuevo(heroe),
    sellos: { bosque: false, cascada: false, bastion: false },
    totems: crearPuzleTotems(),
    resonancia: crearPuzleResonancia(Math.floor(Math.random() * 6)),
    braseros: crearPuzleBraseros(),
    agujas: crearPuzleAgujas(),
    cofres: [],
    reliquias: [],
    hogueras: [],
    ultimaHoguera: null,
    viales: AJUSTES.viales,
    esencia: 0,
    ecos: 0,
    mejoras: sinMejoras(),
    ...comercioNuevo(),  // compras a Samir y runas de Bruno (comercio.js)
    campeones: [],       // campeones derrotados: no vuelven
    regiones: [],        // regiones pisadas (mapa)
    encargos: crearEncargos(),
    favores: favoresNuevos(), // lo que piden los habitantes de la Ciudadela (favores.js)
    perro: null,         // Trufa: null (aún con Rosario), 'contigo' o 'molino'
    hora: ORIGENES[heroe] ? ORIGENES[heroe].hora : 14, // hora del reino (0–24)
    marca: null,         // { x, z }: destino puesto en el mapa
    jefeDerrotado: false,
    doce: null,          // las doce hogueras (doce.js): null, 'activo' o 'hecho'
    ...armadurasNuevas(), // grado de cada gremio, materiales y lo que viste cada héroe (armaduras.js)
    oficio: oficioNuevo(), // monedas, piezas, recetas, temple y tareas de Yago (oficio.js)
    arsenal: arsenalNuevo(), // armas forjadas, trofeos y colosos vencidos (arsenal.js)
    gremios: gremiosNuevos(), // contratos del Valle de los Gremios (gremios.js)
    puertaPedida: false, // Curro ya ha contado adónde lleva la puerta de piedra
    llegada: false,      // ya se ha visto dónde está el Valle de los Gremios
    volcan: volcanNuevo(), // la de la Fragua Honda (volcan.js)
    corro: corroNuevo(), // el examen de los Doce (corro.js)
    desierto: desiertoNuevo(), // la de las Arenas de Nahir (desierto.js)
    nieve: nieveNueva(), // la lección de Sierra Callada (nieve.js)
    entreno: {},         // qué se ha contestado al volver a entrenar: { C: 'va' | 'salta', B, A } (historia.js)
    verCap: null,        // capítulo que empezó en otro mapa: su escena se ve al volver al reino
    lugar: (ORIGENES[heroe] && ORIGENES[heroe].lugar) || 'reino', sitios: {}, // mapa en el que está y lo suyo de los demás (regiones.js)
    cripta: criptaNueva(), // la Cripta de los Doce (cripta.js)
    natal: natalNuevo(), // las mazmorras de los pueblos natales (natal.js)
    notas: [],
    tiempoJuego: 0
  };
}

export function sellosActivos(partida) { return SELLOS.filter(s => partida.sellos[s]).length; }

export function serializarPartida(partida, jugador, pos) {
  const out = JSON.parse(JSON.stringify(partida));
  if (jugador) { out.viales = jugador.viales; out.esencia = Math.round(jugador.esencia); }
  if (pos) out.pos = { x: Math.round(pos.x * 10) / 10, z: Math.round(pos.z * 10) / 10 };
  out.guardadoEn = Date.now();
  return JSON.stringify(out);
}

export function deserializarPartida(texto) {
  try {
    const o = typeof texto === 'string' ? JSON.parse(texto) : texto;
    if (!o || o.version !== 1 || !o.sellos) return null;
    const base = crearPartida();
    const p = Object.assign(base, o);
    p.sellos = Object.assign(crearPartida().sellos, o.sellos);
    p.totems = Object.assign(crearPuzleTotems(), o.totems);
    p.resonancia = Object.assign(crearPuzleResonancia(0), o.resonancia, { activo: false, progreso: 0, limite: AJUSTES.tiempoResonancia });
    p.braseros = Object.assign(crearPuzleBraseros(), o.braseros);
    p.ecos = Math.max(0, Math.floor(Number(o.ecos) || 0)); // las partidas anteriores a los ecos empiezan con 0
    p.mejoras = Object.fromEntries(Object.keys(MEJORAS).map(k => [k, nivelDe(o, k)]));
    p.campeones = Array.isArray(o.campeones) ? o.campeones : [];
    p.regiones = Array.isArray(o.regiones) ? o.regiones : [];
    p.encargos = sanearEncargos(o.encargos);
    p.favores = sanearFavores(o.favores);
    Object.assign(p, sanearComercio(o));
    p.perro = ['contigo', 'molino'].includes(o.perro) ? o.perro : null;
    p.doce = ['activo', 'hecho'].includes(o.doce) ? o.doce : null;
    p.cripta = sanearCripta(o.cripta);
    Object.assign(p, sanearOrigen(o));
    Object.assign(p, sanearArmaduras(o)); p.gremios = sanearGremios(o.gremios); p.arsenal = sanearArsenal(o.arsenal, p); p.oficio = sanearOficio(o.oficio, p);
    sanearLugar(p, o); situarPrologo(p); p.natal = sanearNatal(o.natal);
    p.nieve = sanearNieve(o.nieve); p.desierto = sanearDesierto(o.desierto); p.volcan = sanearVolcan(o.volcan); p.corro = sanearCorro(o.corro); p.entreno = sanearEntreno(o.entreno); delete p.porVer; // porVer: de cuando los capítulos eran siete
    p.puertaPedida = !!o.puertaPedida; p.llegada = !!o.llegada;
    p.verCap = Number.isInteger(o.verCap) ? o.verCap : null;
    p.hora = Number.isFinite(o.hora) ? ((o.hora % 24) + 24) % 24 : 14;
    p.marca = o.marca && Number.isFinite(o.marca.x) && Number.isFinite(o.marca.z) ? { x: o.marca.x, z: o.marca.z } : null;
    // las antorchas no se guardan a medias: o está resuelta o empieza de cero
    const ag = crearPuzleAgujas();
    if (o.agujas && o.agujas.resuelto) { ag.resuelto = true; ag.encendidas = ag.encendidas.map(() => true); }
    p.agujas = ag;
    return p;
  } catch (e) {
    return null;
  }
}
