// Crónicas del Umbral Roto — lógica pura del juego (sin Three.js ni DOM): estadísticas del jugador, combate,
// Sobrecarga Rúnica, viales, puzles de los 3 Sellos y guardado. Se prueba en Node (apps/cronicas/test/estado.test.js).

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
  esencia: { muerte: 26, golpe: 4, cofre: 45, cristal: 12, sello: 50 }
};

export function crearEstadoJugador(guardado) {
  const g = guardado || {};
  const rel = g.reliquias || [];
  const vidaMax = AJUSTES.vidaBase + 25 * rel.filter(r => r === 'corazon').length;
  const estaminaMax = AJUSTES.estaminaBase + 25 * rel.filter(r => r === 'aliento').length;
  const esenciaMax = AJUSTES.esenciaBase;
  const vialesMax = AJUSTES.viales + rel.filter(r => r === 'pluma').length;
  return {
    vida: vidaMax, vidaMax,
    estamina: estaminaMax, estaminaMax,
    esencia: Math.min(esenciaMax, g.esencia || 0), esenciaMax,
    danoExtra: rel.filter(r => r === 'filo').length * 0.2,
    viales: g.viales == null ? vialesMax : Math.min(vialesMax, g.viales),
    vialesMax,
    tSinGastar: 0,
    sobrecarga: 0,     // s restantes de Sobrecarga Rúnica
    iframes: 0,
    muerto: false
  };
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
}

export function danoGolpe(j, paso) {
  const base = AJUSTES.danoGolpe[Math.max(0, Math.min(2, paso))];
  return Math.round(base * (1 + j.danoExtra) * (j.sobrecarga > 0 ? AJUSTES.multSobrecarga : 1));
}

export function danoLanza(j) {
  return Math.round(AJUSTES.danoLanza * (1 + j.danoExtra) * (j.sobrecarga > 0 ? AJUSTES.multSobrecarga : 1));
}

// Aplica daño al jugador respetando los i-frames de la esquiva. Devuelve el daño efectivo.
export function recibirDano(j, cantidad) {
  if (j.muerto || j.iframes > 0 || cantidad <= 0) return 0;
  const d = Math.min(j.vida, cantidad);
  j.vida -= d;
  if (j.vida <= 0) { j.vida = 0; j.muerto = true; }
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
  j.sobrecarga = AJUSTES.duracionSobrecarga;
  return true;
}

export function beberVial(j) {
  if (j.viales <= 0 || j.vida >= j.vidaMax || j.muerto) return false;
  j.viales--;
  j.vida = Math.min(j.vidaMax, j.vida + AJUSTES.curaVial);
  return true;
}

export function descansar(j) {
  j.vida = j.vidaMax;
  j.estamina = j.estaminaMax;
  j.viales = j.vialesMax;
  j.muerto = false;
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
export function crearPartida() {
  return {
    version: 1,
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
    jefeDerrotado: false,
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
    // las antorchas no se guardan a medias: o está resuelta o empieza de cero
    const ag = crearPuzleAgujas();
    if (o.agujas && o.agujas.resuelto) { ag.resuelto = true; ag.encendidas = ag.encendidas.map(() => true); }
    p.agujas = ag;
    return p;
  } catch (e) {
    return null;
  }
}

// Objetivo activo para el HUD según el progreso
export function objetivoActual(partida, fase) {
  if (partida.jefeDerrotado) return 'El Umbral está sellado. Explora el reino en paz.';
  const n = sellosActivos(partida);
  if (fase === 'jefe2') return 'Destruye los Cristales de Enlace para romper el escudo';
  if (fase === 'jefe') return 'Derrota al Guardián Colosal del Umbral';
  if (n >= 3) return 'Asciende por el Arco de los Titanes hasta el Portal Ancestral';
  return `Reactiva los Sellos Antiguos (${n}/3)`;
}
