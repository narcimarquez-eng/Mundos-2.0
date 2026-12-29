// El oficio: fabricar armas a piezas con Yago, el forjador del camino. Lógica pura (sin Three.js ni DOM), probada en test/oficio.test.js.
// Se caza en los cotos (cotos.js), donde los monstruos vuelven, y se gana: monedas 🪙 (las suelta todo lo que cae, en cualquier mapa),
// piezas (una clase por grado) y recetas (una por familia de arsenal.js). Con las tres cosas Yago forja; con monedas y piezas, templa.
// Es otra manera de llegar a las mismas armas: quien arma a los gremios sigue forjándolas con trofeos y ecos.
// En la partida: oficio = { monedas, piezas: { D… }, recetas: [familias], temple: { familia: 1–3 }, caza: { coto: caídos hasta el próximo
// cabecilla }, tarea: { tipo, coto, pide, n } o null, hechas }
import { GRADOS, CLASES, nivelGrado } from './armaduras.js';
import { FAMILIAS, TEMPLA, tieneArma, conseguir } from './arsenal.js';

export const PIEZAS = {
  D: { nombre: 'Piezas toscas', una: 'pieza tosca', icono: '🔩' }, C: { nombre: 'Piezas de acero', una: 'pieza de acero', icono: '⚙️' }, B: { nombre: 'Piezas rúnicas', una: 'pieza rúnica', icono: '🔷' },
  A: { nombre: 'Piezas de dragón', una: 'pieza de dragón', icono: '🔶' }, SR: { nombre: 'Piezas celestes', una: 'pieza celeste', icono: '🌟' }
};
export const FORJA = { D: { piezas: 6, monedas: 80 }, C: { piezas: 10, monedas: 200 }, B: { piezas: 14, monedas: 400 }, A: { piezas: 18, monedas: 700 }, SR: { piezas: 24, monedas: 1200 } };
export const MONEDAS = [5, 9, 14, 20, 28];      // lo que suelta un enemigo, según el grado del sitio
export const TEMPLE = { max: 3, dano: TEMPLA, piezas: [4, 7, 11], monedas: [0.5, 0.9, 1.4] }; // monedas: partes de lo que cuesta forjarla
export const FUNDIR = 4;                        // piezas de un grado que dan una del siguiente
export const CABECILLA = 12;                    // caídos en un coto hasta que sale quien manda
export const RACHA = { t: 20, pasos: [[20, 2], [10, 1.5], [5, 1.25]] }; // s sin que caiga nadie, y [seguidos, por cuánto se multiplican las monedas]
const SUERTE = { pieza: 0.5, receta: 0.02 };

const ent = (v, max = 99999) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
const ORDEN = Object.keys(FAMILIAS), idx = g => GRADOS.indexOf(g);
export const forjablesDe = g => ORDEN.filter(t => FAMILIAS[t].pide && FAMILIAS[t].grado === g);
export const TODAS = ORDEN.filter(t => FAMILIAS[t].pide);
const alto = p => Math.max(0, ...Object.keys(CLASES).map(c => nivelGrado(p, c)));
export const tieneReceta = (p, t) => p.oficio.recetas.includes(t);
export const temple = (p, t) => (p && p.oficio && p.oficio.temple[t]) || 0;
// Recetas de un grado que faltan por aprender (y cuya arma aún no se tiene)
export const recetasQueFaltan = (p, g) => forjablesDe(g).filter(t => !tieneReceta(p, t) && !tieneArma(p, t));

// ---- Lo que sueltan ----
export const multRacha = n => (RACHA.pasos.find(([k]) => n >= k) || [0, 1])[1];
// Un enemigo caído en cualquier sitio: monedas según lo que pide la zona (nivel.js; 0 y 1: grado D)
export function ganarMonedas(p, pide, { jefe = false, racha = 0 } = {}) {
  const n = Math.round(MONEDAS[Math.max(0, Math.min(4, pide))] * (jefe ? 8 : 1) * multRacha(racha)); p.oficio.monedas = ent(p.oficio.monedas + n); return n;
}
// Un enemigo caído en un coto de grado g. azar: () => 0–1. Devuelve { piezas, receta, llama: ya toca cabecilla }
export function botinCoto(p, coto, g, { cabecilla = false, azar = Math.random } = {}) {
  const o = p.oficio, faltan = recetasQueFaltan(p, g), saca = () => faltan[Math.min(faltan.length - 1, Math.floor(azar() * faltan.length))];
  let piezas = 0, receta = null;
  if (cabecilla) { o.caza[coto] = 0; receta = faltan.length ? saca() : null; piezas = receta ? 3 : 6; }
  else { o.caza[coto] = ent((o.caza[coto] || 0) + 1, CABECILLA); if (azar() < SUERTE.pieza) piezas = 1; if (faltan.length && azar() < SUERTE.receta) receta = saca(); }
  o.piezas[g] = ent(o.piezas[g] + piezas); if (receta) o.recetas.push(receta);
  return { piezas, receta, llama: !cabecilla && o.caza[coto] >= CABECILLA };
}

// ---- Yago: forjar, templar, fundir y vender recetas ----
// Un arma va, como mucho, un grado por delante de la armadura, igual que con los gremios (arsenal.js, faltaArma)
function faltaGrado(p, g) { return !alto(p) ? 'Alístate primero en un gremio' : idx(g) > alto(p) ? `Pide armadura de grado ${GRADOS[idx(g) - 1]}` : null; }
const faltaPago = (p, g, piezas, monedas) => (p.oficio.piezas[g] < piezas ? `Te faltan ${piezas - p.oficio.piezas[g]} ${PIEZAS[g].nombre.toLowerCase()}` : p.oficio.monedas < monedas ? `Te faltan ${monedas - p.oficio.monedas} monedas` : null);
export function faltaForjar(p, t) {
  const F = FAMILIAS[t], g = F.grado; if (tieneArma(p, t)) return 'Ya es tuya'; if (!F.pide) return 'Yago no la sabe hacer';
  return faltaGrado(p, g) || (!tieneReceta(p, t) ? 'Falta la receta' : faltaPago(p, g, FORJA[g].piezas, FORJA[g].monedas));
}
function pagar(p, g, piezas, monedas) { p.oficio.piezas[g] -= piezas; p.oficio.monedas -= monedas; }
export function forjarAPiezas(p, t) { if (faltaForjar(p, t)) return false; const g = FAMILIAS[t].grado; pagar(p, g, FORJA[g].piezas, FORJA[g].monedas); return conseguir(p, t); }

export function costeTemple(p, t) { const n = temple(p, t), F = FORJA[FAMILIAS[t].grado]; return n >= TEMPLE.max ? null : { piezas: TEMPLE.piezas[n], monedas: Math.round(F.monedas * TEMPLE.monedas[n] / 10) * 10 }; }
export function faltaTemplar(p, t) { if (!tieneArma(p, t)) return 'No la tienes'; const c = costeTemple(p, t); return c ? faltaPago(p, FAMILIAS[t].grado, c.piezas, c.monedas) : 'No admite más temple'; }
export function templar(p, t) { if (faltaTemplar(p, t)) return false; const c = costeTemple(p, t); pagar(p, FAMILIAS[t].grado, c.piezas, c.monedas); p.oficio.temple[t] = temple(p, t) + 1; return true; }

export function fundir(p, g) { const s = GRADOS[idx(g) + 1]; if (!s || p.oficio.piezas[g] < FUNDIR) return false; p.oficio.piezas[g] -= FUNDIR; p.oficio.piezas[s]++; return true; }
export const costeReceta = t => FORJA[FAMILIAS[t].grado].monedas * 1.5;
export function faltaReceta(p, t) { return tieneReceta(p, t) || tieneArma(p, t) ? 'Ya la sabe' : faltaGrado(p, FAMILIAS[t].grado) || (p.oficio.monedas < costeReceta(t) ? `Te faltan ${costeReceta(t) - p.oficio.monedas} monedas` : null); }
export function comprarReceta(p, t) { if (!FAMILIAS[t].pide || faltaReceta(p, t)) return false; p.oficio.monedas -= costeReceta(t); p.oficio.recetas.push(t); return true; }

// ---- Tareas ----
// Tres a elegir, de los cotos del grado que toca (el siguiente al de la armadura) y del anterior. Cambian con cada una que se cobra
const TIPOS = { caza: { n: 10, icono: '⚔️' }, cabecilla: { n: 1, icono: '👑' }, racha: { n: 8, icono: '🔥' } };
export const gradoDeTarea = p => GRADOS[Math.min(4, alto(p))];
export function ofertas(p, cotos) {
  const g = gradoDeTarea(p), de = q => Object.keys(cotos).find(c => cotos[c].grado === q), aqui = de(g), antes = de(GRADOS[Math.max(0, idx(g) - 1)]), h = p.oficio.hechas;
  return [{ tipo: 'caza', coto: aqui, pide: TIPOS.caza.n + (h % 3) * 2, n: 0 }, { tipo: h % 2 ? 'racha' : 'cabecilla', coto: aqui, pide: TIPOS[h % 2 ? 'racha' : 'cabecilla'].n, n: 0 }, { tipo: 'caza', coto: antes, pide: 14, n: 0 }]
    .filter((q, i, l) => l.findIndex(r => r.tipo === q.tipo && r.coto === q.coto) === i);
}
export function premioTarea(q, cotos) { const g = cotos[q.coto].grado, F = FORJA[g]; return { g, monedas: Math.round(F.monedas * (q.tipo === 'cabecilla' ? 0.4 : 0.3) / 10) * 10, piezas: q.tipo === 'caza' ? 2 : 3 }; }
export function textoTarea(q, cotos) { const c = cotos[q.coto].nombre; return q.tipo === 'caza' ? `Vence a ${q.pide} enemigos en ${c}` : q.tipo === 'racha' ? `Encadena ${q.pide} enemigos seguidos en ${c}` : `Vence al cabecilla de ${c}`; }
export const iconoTarea = q => TIPOS[q.tipo].icono;
export const tareaLista = p => !!p.oficio.tarea && p.oficio.tarea.n >= p.oficio.tarea.pide;
export function aceptarTarea(p, q) { if (p.oficio.tarea) return false; p.oficio.tarea = { ...q, n: 0 }; return true; }
// Ha caído alguien en un coto. Devuelve la tarea si ha avanzado, o null
export function avanzarTarea(p, coto, { cabecilla = false, racha = 0 } = {}) {
  const q = p.oficio.tarea; if (!q || q.coto !== coto || q.n >= q.pide) return null; const antes = q.n;
  if (q.tipo === 'caza') q.n++; else if (q.tipo === 'cabecilla') q.n += cabecilla ? 1 : 0; else q.n = Math.max(q.n, Math.min(q.pide, racha));
  return q.n > antes ? q : null;
}
export function cobrarTarea(p, cotos) { if (!tareaLista(p)) return null; const r = premioTarea(p.oficio.tarea, cotos); p.oficio.monedas = ent(p.oficio.monedas + r.monedas); p.oficio.piezas[r.g] = ent(p.oficio.piezas[r.g] + r.piezas); p.oficio.tarea = null; p.oficio.hechas++; return r; }

// ---- Textos ----
export const textoPiezas = p => GRADOS.filter(g => p.oficio.piezas[g]).map(g => `${PIEZAS[g].icono} ${p.oficio.piezas[g]}`).join(' · ');
export const textoCoste = (p, g, piezas, monedas) => `${PIEZAS[g].icono} ${Math.min(piezas, p.oficio.piezas[g])}/${piezas} · 🪙 ${monedas}`;

// ---- Guardado ----
// visto: ya se ha contado para qué son las piezas
export const oficioNuevo = () => ({ monedas: 0, piezas: Object.fromEntries(GRADOS.map(g => [g, 0])), recetas: [], temple: {}, caza: {}, tarea: null, hechas: 0, visto: false });
// p: la partida ya saneada, con armaduras y arsenal. Quien viene de antes de los cotos empieza con la bolsa y las recetas que ya le tocaban por su grado
export function sanearOficio(o, p) {
  const r = oficioNuevo();
  if (!o || typeof o !== 'object') { const n = alto(p); for (let i = 0; i < Math.min(n, 5); i++) { r.monedas += FORJA[GRADOS[i]].monedas / 2; r.recetas.push(...recetasQueFaltan({ ...p, oficio: r }, GRADOS[i])); } r.monedas = ent(r.monedas); return r; }
  r.monedas = ent(o.monedas); r.visto = !!o.visto; r.hechas = ent(o.hechas);
  for (const g of GRADOS) r.piezas[g] = ent(o.piezas && o.piezas[g]);
  if (Array.isArray(o.recetas)) r.recetas = [...new Set(o.recetas.filter(t => TODAS.includes(t)))];
  for (const t of ORDEN) { const n = ent(o.temple && o.temple[t], TEMPLE.max); if (n && tieneArma(p, t)) r.temple[t] = n; }
  if (o.caza && typeof o.caza === 'object') for (const [k, v] of Object.entries(o.caza)) if (/^[a-z]+$/.test(k)) r.caza[k] = ent(v, CABECILLA);
  const q = o.tarea; if (q && TIPOS[q.tipo] && typeof q.coto === 'string' && ent(q.pide)) r.tarea = { tipo: q.tipo, coto: q.coto, pide: ent(q.pide, 99), n: Math.min(ent(q.n), ent(q.pide, 99)) };
  return r;
}
