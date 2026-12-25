// La Cripta de los Doce: una mazmorra bajo el Bastión, opcional, que se abre al vencer a Gromak. Aquí, datos y reglas (sin
// Three.js ni DOM), probado en test/cripta.test.js. Lo que se ve y se toca está en cripta-escena.js; sus enemigos, en
// cripta-enemigos.js; su jefe, en jefes-velador.js. La mazmorra la levanta el motor (js/mazmorras/) con el
// plano de mundo/cripta.plano.json: aquí nada depende de coordenadas, solo de las salas que traiga.
//
//  · Tres lámparas votivas apagadas. Cada una se enciende cuando no queda nadie en pie en su sala; cura, y al caer se
//    despierta junto a la última. Las tres abren la puerta alta de la catedral.
//  · El fuego votivo prende el arma unos segundos: los muertos le temen, y al jefe solo le hiere ese fuego.
//  · Una llave en un cofre abre la cámara del tesoro.
//  · En la catedral vela Orvan. Al vencerlo se abren las demás puertas y un paso directo a la superficie.
import { ALTO_PISO } from '../../../js/mazmorras/plano.js';

export const ID_ENTRADA = 'cripta_doce';
export const NOMBRE = 'Cripta de los Doce';
export const FUEGO = { dura: 11, lampara: 40, apagado: 13, muertos: 1.4 }; // s que arde el arma (con un pebetero y con una lámpara), los que tarda en volver un pebetero, y cuánto más hiere a los muertos

export const LAMPARAS = [
  { nombre: 'Lámpara de Aldara', epitafio: '«Que nadie pase frío, tampoco aquí»' },
  { nombre: 'Lámpara de Teón', epitafio: '«Decid nuestros nombres de vez en cuando»' },
  { nombre: 'Lámpara de Nadir', epitafio: '«La última guardia la hago yo»' }
];

export const criptaNueva = () => ({ visitada: false, lamparas: [], ultima: null, cofres: [], llave: false, reja: false, urzog: false, visto: false, jefe: false, pedida: false, contada: false, vistas: [] });
export function sanearCripta(o) {
  const n = criptaNueva(); if (!o || typeof o !== 'object') return n;
  const lista = (v, ok) => (Array.isArray(v) ? [...new Set(v.filter(ok))] : []);
  for (const k of ['visitada', 'llave', 'reja', 'urzog', 'visto', 'jefe', 'pedida', 'contada']) n[k] = o[k] === true;
  n.lamparas = lista(o.lamparas, i => Number.isInteger(i) && i >= 0 && i < LAMPARAS.length);
  n.ultima = n.lamparas.includes(o.ultima) ? o.ultima : null;
  n.cofres = lista(o.cofres, c => typeof c === 'string' && c.length < 12);
  n.vistas = lista(o.vistas, i => Number.isInteger(i) && i >= 0 && i < 999);
  return n;
}

export const criptaAbierta = p => !!p.sellos.bastion;
export const puertaAlta = c => c.jefe || c.lamparas.length >= LAMPARAS.length;
export function encenderLampara(c, i) {
  if (!LAMPARAS[i] || c.lamparas.includes(i)) return null;
  c.lamparas.push(i); c.ultima = i;
  return { quedan: LAMPARAS.length - c.lamparas.length };
}

// Lo que da un cofre: ecos, la llave o el Cáliz (el grande de la cámara del tesoro)
export function abrirCofreCripta(c, cofre) {
  if (c.cofres.includes(cofre.id)) return null;
  c.cofres.push(cofre.id);
  if (cofre.llave) { c.llave = true; return { llave: true, ecos: 20 }; }
  return cofre.rico ? { reliquia: 'caliz', ecos: 120 } : { ecos: 45 };
}

// --- Dónde va cada cosa, según el plano --------------------------------
const area = e => { const r = e.rects[0]; return (r[2] - r[0]) * (r[3] - r[1]); };
export const salas = (plano, piso) => plano.espacios.filter(e => e.tipo === 'sala' && !e.jefe && (piso == null || e.piso === piso));
const centro = e => { const r = e.rects[0]; return { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, piso: e.piso, e: e.id }; };
// Las tres salas con lámpara: donde haya enemigos que vencer, dos arriba (lejos una de otra) y una abajo
export function salasLampara(plano) {
  const hay = new Set(plano.puntos.enemigos.map(q => q.e)), llave = plano.puntos.llave && plano.puntos.llave.e;
  const cand = piso => salas(plano, piso).filter(e => hay.has(e.id) && !['pozo', 'catedral', 'tesoro', 'inicio', 'vestibulo'].includes(e.rol) && e.id !== llave).sort((a, b) => area(b) - area(a) || a.id - b.id);
  const d = (a, b) => { const p = centro(a), q = centro(b); return Math.hypot(p.x - q.x, p.z - q.z); }, out = [];
  for (const piso of [0, 0, 1]) {
    const l = cand(piso).filter(e => !out.includes(e)); if (!l.length) continue;
    out.push(out.length && piso === 0 ? l.filter(e => area(e) > 60).sort((a, b) => d(b, out[0]) - d(a, out[0]))[0] || l[0] : l[0]);
  }
  return out;
}

// Quién hay en cada sala: [{ tipo, modelo, nombre, x, z, piso, e }]. Arriba mandan los orcos que saquean; abajo, los muertos.
const TURNOS = [
  [['centinela', 'orco'], ['centinela', 'orco'], ['centinela'], ['arquero', 'orcoArquero'], ['acolito']],
  [['centinela'], ['arquero'], ['centinela'], ['acolito'], ['centinela']]
];
const TOPE = 4; // por sala
export function poblacion(plano, cripta) {
  const lamp = salasLampara(plano), ultima = lamp[lamp.length - 1], out = [], n = {};
  for (const q of plano.puntos.enemigos) {
    const s = plano.espacios[q.e]; if (s.jefe) continue;
    const k = n[q.e] = (n[q.e] || 0) + 1; if (k > TOPE) continue;
    const [tipo, modelo] = TURNOS[Math.min(1, q.piso)][(k - 1 + q.e) % 5], base = { x: q.x, z: q.z, y: q.y || 0, piso: q.piso, e: q.e };
    if (ultima && q.e === ultima.id && k === 1 && !(cripta && cripta.urzog)) out.push({ tipo: 'centinela', modelo: 'orco', nombre: 'urzog', ...base });
    else out.push({ tipo, modelo: modelo || null, ...base });
  }
  return out;
}

// Puertas de la catedral: la alta (la de la tribuna) y las demás, que solo se abren al vencer a Orvan
export function puertasCatedral(plano) {
  const j = plano.puntos.jefe, l = plano.puertas.filter(p => p.sala === j.e || (p.lados && p.lados.includes(j.e))), alta = l.find(p => p.tribuna) || l[0];
  return { alta, bajas: l.filter(p => p !== alta) };
}
// Los cuatro pebeteros votivos de la nave y dónde duerme Orvan (todo en el plano de la mazmorra)
export function naveCatedral(plano) {
  const e = plano.espacios[plano.puntos.jefe.e], r = e.rects[0], enX = (r[2] - r[0]) > (r[3] - r[1]), J = plano.puntos.jefe, m = plano.puntos.mirador;
  const lejos = enX ? Math.sign(m.x - J.x) : Math.sign(m.z - J.z), cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2, ancho = e.boveda.c / 2 - 2.4, piso = J.piso;
  const en = (t, s) => (enX ? { x: J.x + lejos * t, z: cz + s, piso } : { x: cx + s, z: J.z + lejos * t, piso });
  const largo = Math.min(36, Math.abs(enX ? m.x - J.x : m.z - J.z) - 26);
  return { jefe: { x: J.x, z: J.z, piso }, eje: enX ? 'x' : 'z', lejos, largo, ancho: e.boveda.c / 2, pebeteros: [en(12, -ancho), en(12, ancho), en(largo - 9, -ancho), en(largo - 9, ancho)], centro: en(largo * 0.45, 0), entrada: en(largo + 1, 0) };
}
export const alturaPiso = q => -(q.piso || 0) * ALTO_PISO + (q.y || 0);

// --- Lo que se cuenta ----------------------------------------------------
export function objetivoCripta(c, dentro) {
  const cap = NOMBRE;
  if (c.jefe) return { capitulo: cap, texto: dentro ? 'Orvan descansa. Queda explorar, o salir por el altar' : 'La Cripta está en paz' };
  if (!dentro) return { capitulo: cap, texto: 'Baja a la cripta del Bastión' };
  const n = c.lamparas.length;
  if (n < LAMPARAS.length) return { capitulo: cap, texto: `Enciende las lámparas votivas (${n}/${LAMPARAS.length})` };
  return { capitulo: cap, texto: 'La puerta alta de la catedral está abierta: ve al encuentro de Orvan' };
}
export function pistaCripta(c) {
  if (c.reja || c.jefe) return '';
  return c.llave ? 'Tienes la llave de la cámara del tesoro' : '';
}
// Para el diario (historia.js): { icono, texto, hecho } o null si aún no se sabe de ella
export function diarioCripta(p) {
  if (!criptaAbierta(p)) return null; const c = p.cripta;
  return { icono: '⚰️', texto: c.jefe ? `${NOMBRE}: Orvan descansa${p.reliquias.includes('caliz') ? '' : '. Su cámara del tesoro sigue cerrada'}` : `${NOMBRE}, abierta en el Bastión tras caer Gromak: lámparas encendidas ${c.lamparas.length}/${LAMPARAS.length}`, hecho: c.jefe && p.reliquias.includes('caliz') };
}

// --- El Ermitaño y la Cripta (capítulo IV de historia.js) -------------------
// 'cerrado' | 'pedir' (te manda bajar) | 'buscar' | 'volver' (Orvan ya descansa) | 'hecho'
export function estadoCripta(p) {
  const c = p.cripta;
  if (!criptaAbierta(p)) return 'cerrado';
  if (c.contada) return 'hecho';
  if (c.jefe) return 'volver';
  if (c.pedida || c.visitada) return 'buscar';
  return p.jefeDerrotado ? 'cerrado' : 'pedir';
}
export function aceptarCripta(p) { if (estadoCripta(p) !== 'pedir') return false; p.cripta.pedida = true; return true; }
export const PAGA = 200;
export function contarCripta(p) { if (estadoCripta(p) !== 'volver') return 0; p.cripta.contada = true; return PAGA; }
export const DICHOS_CRIPTA = {
  pedir: 'Con Gromak ha caído el velo de la cripta. Ahí abajo están los Doce… y Orvan. Juró velarlos hasta que llegara el relevo, y el relevo éramos nosotros. No fuimos. Sigue en pie, muerto y de guardia. Enciende las lámparas de Aldara, Teón y Nadir, y dile que ya puede descansar. A la cumbre no se sube sin la luz que él guarda.',
  buscar: 'La puerta está en el Bastión, junto a las ruinas. La armadura de Orvan es hielo: ninguna espada le hace nada si no arde. Préndela en los fuegos de la nave, y cuando alce la suya, apártate.',
  volver: 'No hace falta que me lo cuentes: anoche, por primera vez, no oí sus pasos. Yo tendría que haber bajado hace un siglo. La tumba sin nombre era la suya, y lo grabaré con mis propias manos.',
  gremios: 'Ya solo queda uno de guardia, y está en la cumbre, debajo de una cúpula que no es nuestra. La tejieron los gremios del otro valle: ellos armaron a los Doce, y a él. Con una armadura corriente no le harás ni un rasguño. Cruza la puerta que hay fuera de la Ciudadela y vuelve con la marca de un gremio.',
  hecho: 'Ya solo queda uno de guardia, y está en la cumbre. Lleva la vela de Orvan: si caes, te levantará una vez.'
};
