// Plano de una mazmorra: solo datos (sin Three.js ni navegador). Se genera con una semilla o se escribe a mano.
//
// Medidas en metros y celdas de 1 m: x al este, z al sur, desde la esquina del plano. El piso 0 es el de la entrada y
// cada piso siguiente está ALTO_PISO metros más abajo.
//
// plano = {
//   version, semilla, estilo, ancho, largo, pisos,
//   espacios: [{ id, tipo: 'sala' | 'pasillo' | 'escalera', rol, piso, rects: [[x0, z0, x1, z1]], puertas: [[x0, z0, x1, z1]],
//                alto, arranque, boveda: { tipo: 'arista' | 'canon' | 'plana', nx, nz }, desniveles: [{ rect, suelo }],
//                bajada: { eje, desde, hasta, y0, y1 } }],
//   puertas:  [{ id, piso, y, x, z, eje, tipo: 'arco' | 'hoja' | 'reja', llave }],   // eje: hacia dónde se cruza
//   objetos:  [{ t, x, z, y, r, e, … }],                                            // r en grados; y sobre el suelo del piso
//   puntos:   { inicio, jefe, tesoro, llave, mirador, enemigos: [], cofres: [] },    // mirador: tribuna de la catedral
//   aspecto:  { paredSala, sueloSala, …, fuego }                                    // ver js/mazmorras/estilos.js
// }
// Un desnivel puede llevar `rampa: { eje, desde, hasta, y0, y1 }` (peldaños entre dos alturas).
import { medidasCatedral, formaCatedral, amueblarCatedral, marco } from './catedral.js';
import { SUPERFICIES } from './estilos.js';

export const ALTO_PISO = 12;
// 2: el orden al azar ya no depende del navegador. Los planos de la versión 1 salían distintos según dónde se hicieran
export const VERSION_PLANO = 2;
// Math.hypot puede cambiar en la última cifra de un navegador a otro, y con ella un desempate
const dist2 = (x, z) => Math.sqrt(x * x + z * z);

export function azar(semilla) {
  let a = (Math.imul(semilla | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.entre = (x, y) => x + (y - x) * f();
  f.ent = (x, y) => Math.floor(x + (y - x + 1) * f());
  f.uno = l => l[Math.floor(f() * l.length)];
  f.si = p => f() < p;
  // Lista barajada. Nunca con sort(() => f() - 0.5): cada navegador (y cada vez) compara a su manera y sale otro orden
  f.mezcla = l => { const m = l.slice(); for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)), t = m[i]; m[i] = m[j]; m[j] = t; } return m; };
  return f;
}

// Clases de sala: medidas (siempre impares, para que las puertas queden centradas), altura, y cuánto salen
const SALAS = {
  inicio: { w: [11, 11], d: [11, 13], alto: 6.4 },
  vestibulo: { w: [11, 13], d: [11, 13], alto: 6 },
  cripta: { w: [11, 17], d: [9, 13], alto: 5.4, peso: 5 },
  columnas: { w: [17, 25], d: [15, 21], alto: 8, peso: 3 },
  capilla: { w: [13, 15], d: [19, 25], alto: 8.6, peso: 2 },
  osario: { w: [7, 9], d: [7, 11], alto: 4.7, peso: 3 },
  almacen: { w: [7, 11], d: [7, 9], alto: 4, peso: 3 },
  estatuas: { w: [9, 11], d: [17, 21], alto: 6.6, peso: 2 },
  pozo: { w: [19, 21], d: [19, 21], alto: 8 },
  tesoro: { w: [9, 9], d: [9, 9], alto: 5 },
  jefe: { w: [27, 29], d: [23, 25], alto: 9.4 }
};
// Tamaño de las salas: cuánto se estira cada medida. También vale un número entre 0.7 y 2.2
export const TAMANOS = { pequenas: 0.78, normales: 1, grandes: 1.35, enormes: 1.8 };
export const TECHOS = { bajos: 0.82, normales: 1, altos: 1.35 };
const TECHO_MAX = ALTO_PISO - 1.2; // una sala corriente tiene otro piso encima; para subir más está la catedral
const factor = (v, tabla, a, b) => { const n = typeof v === 'number' ? v : tabla[v] ?? parseFloat(v); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : 1; };
const NOMBRES = {
  catedral: 'Catedral hundida',
  inicio: 'Entrada', vestibulo: 'Vestíbulo', cripta: 'Cripta', columnas: 'Sala de las columnas', capilla: 'Capilla hundida', osario: 'Osario',
  almacen: 'Almacén', estatuas: 'Galería de los guardianes', pozo: 'Puente del abismo', tesoro: 'Cámara del tesoro', jefe: 'Salón del guardián'
};
// La sala de entrada reserva una pared para el portal de salida
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const impar = n => (n % 2 ? n : n + 1);
const chocan = (a, b, m) => a[0] < b[2] + m && a[2] + m > b[0] && a[1] < b[3] + m && a[3] + m > b[1];

// Lo que se puede pedir (y lo que guarda un elemento «mazmorra» en sus props)
export const OPCIONES = ['semilla', 'salas', 'pisos', 'estilo', 'tamano', 'techos', 'catedrales', 'medidas', ...SUPERFICIES, 'fuego'];
// opciones: { semilla, salas, pisos, estilo, tamano, techos, catedrales, medidas, aspecto… }
//   tamano: 'pequenas' | 'normales' | 'grandes' | 'enormes' o un número; techos: 'bajos' | 'normales' | 'altos'
//   catedrales: 0–3 salas de varios pisos de alto; la del último piso hace de salón final
//   medidas: { jefe: { w: [35, 41], d: [31, 35], alto: 10 }, almacen: { peso: 0 } } cambia una clase de sala
export function generarPlano(opciones) {
  const o = Object.assign({ semilla: 1, salas: 30, pisos: 2, estilo: 'cripta' }, opciones || {});
  o.f = factor(o.tamano, TAMANOS, 0.7, 2.2); o.ft = factor(o.techos, TECHOS, 0.7, 1.5); o.clases = clasesDeSala(o);
  const pisos = Math.max(1, Math.min(6, Math.round(o.pisos))), nSalas = Math.max(pisos * 4, Math.min(240, Math.round(o.salas)));
  // Con una semilla desafortunada puede no caber una escalera: se prueba con otra derivada de la misma
  for (let intento = 0; intento < 12; intento++) {
    const plano = intentar(o, pisos, nSalas, azar(o.semilla * 31 + intento * 7919), 1 + intento * 0.06);
    if (plano) return plano;
  }
  throw new Error('No se pudo generar la mazmorra con esas medidas');
}

function intentar(o, pisos, nSalas, rnd, holgura) {
  const porPiso = Array.from({ length: pisos }, (_, p) => Math.floor(nSalas / pisos) + (p < nSalas % pisos ? 1 : 0));
  const { f, clases: SALAS } = o, cat = medidasCatedral(f), nCat = Math.max(0, Math.min(3, pisos, Math.round(Number(o.catedrales === true ? 1 : o.catedrales) || 0)));
  const enPiso = porPiso[0] * 520 * f * f + nCat * (cat.ancho + 16) * (cat.largo + 16), L = Math.max(nCat ? cat.largo + 40 : 0, Math.ceil(Math.sqrt(enPiso) * holgura) + 34);
  const espacios = [], puertas = [], objetos = [], reservas = Array.from({ length: pisos }, () => []);
  const plano = { version: VERSION_PLANO, semilla: o.semilla, estilo: o.estilo, ancho: L, largo: L, pisos, espacios, puertas, objetos,
    puntos: { inicio: null, jefe: null, tesoro: null, llave: null, enemigos: [], cofres: [] } };
  const nuevoEspacio = e => { e.id = espacios.length; espacios.push(e); return e; };
  const salasDe = p => espacios.filter(e => e.tipo === 'sala' && e.piso === p);
  const altas = []; // catedrales: ocupan también todos los pisos de encima
  const sobre = p => altas.filter(s => s.piso > p);
  const cabe = (r, p, m) => !sobre(p).some(s => chocan(r, s.rects[0], m)) && r[0] >= 4 && r[1] >= 4 && r[2] <= L - 4 && r[3] <= L - 4 && !salasDe(p).some(s => chocan(r, s.rects[0], m)) && !reservas[p].some(q => chocan(r, q, 1));

  const medidas = rol => { const s = SALAS[rol]; let w = impar(rnd.ent(s.w[0], s.w[1] - 1)), d = impar(rnd.ent(s.d[0], s.d[1] - 1)); if (rnd.si(0.5) && !['jefe', 'inicio'].includes(rol)) [w, d] = [d, w]; return [w, d]; };
  const nuevaSala = (rol, r, p) => nuevoEspacio({ tipo: 'sala', rol, nombre: NOMBRES[rol], piso: p, rects: [r], ...forma(rol, r, o) });
  // Pega la sala al grupo: de muchas posiciones al azar se queda con la más cercana al centro de lo ya puesto
  const colocar = (rol, p, lejosDe) => {
    const [w, d] = medidas(rol), otras = salasDe(p);
    let cx = L / 2, cz = L / 2;
    if (otras.length) { cx = cz = 0; for (const s of otras) { cx += (s.rects[0][0] + s.rects[0][2]) / 2; cz += (s.rects[0][1] + s.rects[0][3]) / 2; } cx /= otras.length; cz /= otras.length; }
    let mejor = null, mp = 1e9;
    for (let k = 0; k < 420; k++) {
      const x = rnd.ent(4, L - 4 - w), z = rnd.ent(4, L - 4 - d), r = [x, z, x + w, z + d];
      if (!cabe(r, p, 6)) continue;
      let pun = dist2(x + w / 2 - cx, z + d / 2 - cz);
      if (lejosDe) pun = -dist2(x + w / 2 - lejosDe[0], z + d / 2 - lejosDe[1]);
      if (pun < mp) { mp = pun; mejor = r; }
    }
    return mejor && nuevaSala(rol, mejor, p);
  };
  const centro = s => { const r = s.rects[0]; return [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; };

  const bolsa = []; for (const k in SALAS) for (let i = 0; i < (SALAS[k].peso || 0); i++) bolsa.push(k);
  const conexiones = []; // [a, b] entre espacios, para saber qué está lejos de qué
  // Las catedrales van primero, repartidas de abajo arriba: el resto se coloca alrededor
  for (let k = 0; k < nCat; k++) {
    const p = pisos - 1 - k; let puesta = false;
    for (let j = 0; j < 80 && !puesta; j++) {
      const b = { eje: rnd.si(0.5) ? 'z' : 'x', sg: rnd.si(0.5) ? 1 : -1 }, w = b.eje === 'z' ? cat.ancho : cat.largo, d = b.eje === 'z' ? cat.largo : cat.ancho;
      const m = Math.max(6, Math.min(16, (L - cat.largo) / 2 - 4)), x = rnd.ent(m, L - m - w), z = rnd.ent(m, L - m - d), r = [x, z, x + w, z + d]; // a los pies hace falta sitio para llegar a la tribuna
      if (x < m || z < m || altas.some(s => chocan(r, s.rects[0], 14))) continue;
      const s = nuevoEspacio({ tipo: 'sala', rol: 'catedral', nombre: NOMBRES.catedral, piso: p, rects: [r], ...formaCatedral(r, p, b, cat), ...(k ? {} : { jefe: true }) });
      const M = marco(r, b), pie = M.giro(0, -1), lado = g => LADOS.find(l => Math.abs(l[0] - Math.round(Math.sin(g * Math.PI / 180))) + Math.abs(l[1] - Math.round(Math.cos(g * Math.PI / 180))) === 0);
      s.pies = lado(pie); s.usados = [s.pies, lado(M.giro(0, 1))]; altas.push(s); puesta = true;
    }
    if (!puesta) return null;
  }
  for (let p = 0; p < pisos; p++) {
    const ultimo = p === pisos - 1;
    if (p === 0) { const s = colocar('inicio', 0, altas.length && altas[0].piso === 0 ? centro(altas[0]) : null); if (!s) return null; s.usados = [rnd.uno(LADOS)]; }
    const pedidas = ultimo ? (nCat ? ['pozo', 'tesoro'] : ['pozo', 'jefe', 'tesoro']) : [];
    let ultimoRol = '';
    while (salasDe(p).length < porPiso[p]) {
      const faltan = porPiso[p] - salasDe(p).length;
      let rol = faltan <= pedidas.length ? pedidas.shift() : rnd.uno(bolsa);
      if (rol === ultimoRol) rol = rnd.uno(bolsa);
      ultimoRol = rol;
      const lejos = rol === 'jefe' ? centro(salasDe(p).find(s => s.rol !== 'catedral') || salasDe(p)[0]) : null;
      if (!colocar(rol, p, lejos)) { if (SALAS[rol].peso) { ultimoRol = ''; if (!colocar('osario', p)) return null; } else return null; }
    }
    // Escaleras al piso de abajo: salen del centro de una pared y llegan a un vestíbulo nuevo
    if (!ultimo) {
      let hechas = 0;
      const cand = rnd.mezcla(salasDe(p).filter(s => s.rol !== 'inicio' && s.rol !== 'catedral'));
      for (const s of cand) {
        if (hechas >= (nSalas / pisos >= 10 ? 2 : 1)) break;
        const bajo = rnd.mezcla(LADOS).map(l => escalera(s, l)).find(Boolean);
        if (bajo) hechas++;
      }
      if (!hechas && !altas.some(s => s.piso === p + 1)) return null;
    }
    if (!pasillos(p)) return null;
  }

  function escalera(s, [dx, dz]) {
    const r = s.rects[0], p = s.piso, c = centro(s).map(Math.floor), LARGO = 28; // muro + 2 llanos + 22 de bajada + 2 llanos + muro
    const tira = (a, b, anc) => dx ? [dx > 0 ? r[2] + a : r[0] - b, c[1] - anc, dx > 0 ? r[2] + b : r[0] - a, c[1] + anc + 1]
      : [c[0] - anc, dz > 0 ? r[3] + a : r[1] - b, c[0] + anc + 1, dz > 0 ? r[3] + b : r[1] - a];
    const todo = tira(0, LARGO, 1);
    if (todo[0] < 4 || todo[1] < 4 || todo[2] > L - 4 || todo[3] > L - 4) return false;
    const [w, d] = medidas('vestibulo');
    const bx = dx ? (dx > 0 ? todo[2] : todo[0] - w) : c[0] - (w >> 1), bz = dz ? (dz > 0 ? todo[3] : todo[1] - d) : c[1] - (d >> 1);
    const sala = [bx, bz, bx + w, bz + d];
    if (!cabe(sala, p + 1, 6) || sobre(p).some(q => chocan(todo, q.rects[0], 5))) return false;
    if (salasDe(p).some(q => q !== s && chocan(todo, q.rects[0], 5)) || reservas[p].some(q => chocan(todo, q, 4)) || salasDe(p + 1).some(q => chocan(todo, q.rects[0], 5)) || (reservas[p + 1] || []).some(q => chocan(todo, q, 4))) return false;
    const y0 = -p * ALTO_PISO, y1 = y0 - ALTO_PISO;
    const eje = dx ? 'x' : 'z', sg = dx || dz, borde = dx ? (dx > 0 ? r[2] : r[0]) : (dz > 0 ? r[3] : r[1]);
    const e = nuevoEspacio({ tipo: 'escalera', rol: 'escalera', nombre: 'Escalera', piso: p, rects: [todo], alto: 3.9, arranque: 2.7, boveda: { tipo: 'canon' },
      bajada: { eje, desde: borde + sg * 3, hasta: borde + sg * (LARGO - 3), y0, y1 }, puertas: [tira(0, 1, 1), tira(LARGO - 1, LARGO, 1)] });
    reservas[p].push(todo); reservas[p + 1].push(todo);
    const b = nuevaSala('vestibulo', sala, p + 1);
    s.usados = (s.usados || []).concat([[dx, dz]]); b.usados = [[-dx, -dz]];
    ponerPuerta(p, y0, borde + (dx ? sg * 0.5 : 0), borde + (dz ? sg * 0.5 : 0), c, eje, 'arco');
    ponerPuerta(p, y1, borde + sg * (LARGO - 0.5), borde + sg * (LARGO - 0.5), c, eje, 'arco');
    conexiones.push([s.id, e.id], [e.id, b.id]);
    // luces a los lados de la bajada
    for (let k = 4; k < LARGO - 4; k += 7) {
      const lado = (k / 7 | 0) % 2 ? 1 : -1, t = borde + sg * (k + 0.5), l = 1.5 * lado;
      const f = Math.max(0, Math.min(1, (k - 2.5) / (LARGO - 6)));
      objetos.push({ t: 'antorcha', x: dx ? t : c[0] + 0.5 + l, z: dx ? c[1] + 0.5 + l : t, y: -f * ALTO_PISO + 2.1, r: dx ? (lado > 0 ? 180 : 0) : (lado > 0 ? 270 : 90), e: e.id });
    }
    return true;
  }
  function ponerPuerta(p, y, bx, bz, c, eje, tipo, extra) {
    puertas.push({ id: 'p' + puertas.length, piso: p, y, x: eje === 'x' ? bx : c[0] + 0.5, z: eje === 'x' ? c[1] + 0.5 : bz, eje, tipo, ...extra });
  }

  // Pasillos de un piso: árbol más corto entre salas, más algunos atajos, trazados con A* sobre las celdas libres
  function pasillos(p) {
    // la catedral del piso de abajo se abre a este por los pies, en la tribuna
    const salas = salasDe(p).concat(altas.filter(s => s.piso === p + 1).map(s => ({ id: s.id, rol: 'tribuna', rects: s.rects, usados: LADOS.filter(l => l !== s.pies), pies: s.pies }))), n = salas.length;
    const solido = new Uint8Array(L * L), pas = new Int16Array(L * L).fill(-1), eje = new Uint8Array(L * L);
    const llenar = (r, m) => { for (let z = Math.max(0, r[1] - m); z < Math.min(L, r[3] + m); z++) for (let x = Math.max(0, r[0] - m); x < Math.min(L, r[2] + m); x++) solido[z * L + x] = 1; };
    for (const s of salas) llenar(s.rects[0], 2);
    for (const r of reservas[p]) llenar(r, 3);
    for (const s of sobre(p)) llenar(s.rects[0], 2);
    const foco = s => { const c = centro(s), r = s.rects[0]; return s.pies ? [c[0] + s.pies[0] * (r[2] - r[0]) / 2, c[1] + s.pies[1] * (r[3] - r[1]) / 2] : c; };
    const aristas = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const A = foco(salas[a]), B = foco(salas[b]); aristas.push([dist2(A[0] - B[0], A[1] - B[1]), a, b]); }
    aristas.sort((x, y) => x[0] - y[0]);
    const padre = salas.map((_, i) => i), raiz = i => (padre[i] === i ? i : (padre[i] = raiz(padre[i])));
    const grado = new Array(n).fill(0), unidas = [], sobran = [];
    // La cámara del tesoro solo tiene una entrada
    const unico = i => salas[i].rol === 'tesoro' || salas[i].rol === 'tribuna';
    for (const [d, a, b] of aristas) {
      if ((unico(a) && grado[a]) || (unico(b) && grado[b])) continue;
      if (raiz(a) !== raiz(b)) { padre[raiz(a)] = raiz(b); grado[a]++; grado[b]++; unidas.push([a, b]); } else if (!unico(a) && !unico(b)) sobran.push([d, a, b]);
    }
    if (salas.some((_, i) => raiz(i) !== raiz(0))) return false;
    let extra = Math.round(n * 0.3);
    for (const [d, a, b] of sobran) { if (!extra) break; if (d < 42 * f && rnd.si(0.4)) { unidas.push([a, b]); extra--; } }
    const y = -p * ALTO_PISO;

    const salidas = s => {
      const r = s.rects[0], cx = (r[0] + r[2]) >> 1, cz = (r[1] + r[3]) >> 1, us = s.usados || [];
      return LADOS.filter(l => !us.some(u => u[0] === l[0] && u[1] === l[1])).map(([dx, dz]) => ({ dx, dz,
        x: dx > 0 ? r[2] + 2 : dx < 0 ? r[0] - 3 : cx, z: dz > 0 ? r[3] + 2 : dz < 0 ? r[1] - 3 : cz,
        px: dx > 0 ? r[2] : dx < 0 ? r[0] - 1 : cx, pz: dz > 0 ? r[3] : dz < 0 ? r[1] - 1 : cz }));
    };
    const pasable = new Uint8Array(L * L);
    for (let z = 4; z < L - 4; z++) for (let x = 4; x < L - 4; x++) {
      let ok = 1;
      for (let j = -2; ok && j <= 2; j++) for (let i = -2; i <= 2; i++) if (solido[(z + j) * L + x + i] === 1 && dentroSala(x + i, z + j)) { ok = 0; break; }
      pasable[z * L + x] = ok;
    }
    function dentroSala(x, z) { return salas.some(s => { const r = s.rects[0]; return x >= r[0] && x < r[2] && z >= r[1] && z < r[3]; }) || sobre(p).some(s => { const r = s.rects[0]; return x >= r[0] && x < r[2] && z >= r[1] && z < r[3]; }) || reservas[p].some(r => x >= r[0] - 1 && x < r[2] + 1 && z >= r[1] - 1 && z < r[3] + 1); }

    for (const [a, b] of unidas) {
      const A = salas[a], B = salas[b], sa = salidas(A), sb = salidas(B);
      const camino = buscar(sa, sb);
      if (!camino) { if (grado[a] && grado[b] && unidas.indexOf(unidas.find(u => u[0] === a && u[1] === b)) >= n - 1) continue; return false; }
      const celdas = [], e = { tipo: 'pasillo', rol: 'pasillo', nombre: 'Pasillo', piso: p, rects: [], puertas: [], alto: 3.8, arranque: 2.5, boveda: { tipo: 'pasillo' } };
      for (const [x, z] of camino) { eje[z * L + x] = 1; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (z + j) * L + x + i; if (pas[k] < 0) { pas[k] = espacios.length; celdas.push(k); } } }
      const abrir = (s, sala) => {
        const k = s.pz * L + s.px; if (pas[k] >= 0) return;
        const r = s.dx ? [s.px, s.pz - 1, s.px + 1, s.pz + 2] : [s.px - 1, s.pz, s.px + 2, s.pz + 1];
        for (let z = r[1]; z < r[3]; z++) for (let x = r[0]; x < r[2]; x++) pas[z * L + x] = espacios.length;
        e.rects.push(r); e.puertas.push(r);
        puertas.push({ id: 'p' + puertas.length, piso: p, y, x: s.px + 0.5, z: s.pz + 0.5, eje: s.dx ? 'x' : 'z', tipo: 'arco', sala: sala.id, ...(sala.rol === 'tribuna' ? { tribuna: true } : {}) });
      };
      const pri = camino[0], fin = camino[camino.length - 1];
      abrir(sa.find(s => s.x === pri[0] && s.z === pri[1]), A); abrir(sb.find(s => s.x === fin[0] && s.z === fin[1]), B);
      conexiones.push([A.id, B.id]);
      if (!celdas.length && !e.rects.length) continue;
      e.rects.push(...enRects(celdas));
      nuevoEspacio(e);
      antorchasPasillo(e, celdas, camino);
    }
    return true;

    function buscar(sa, sb) {
      const N = L * L, coste = new Float32Array(N * 4).fill(1e9), de = new Int32Array(N * 4).fill(-1), fin = new Set(sb.filter(s => pasable[s.z * L + s.x]).map(s => s.z * L + s.x));
      if (!fin.size) return null;
      const cola = [[], []]; // montículo: [prioridad], [estado]
      const meter = (f, s) => { const [F, S] = cola; let i = F.length; F.push(f); S.push(s); while (i) { const q = (i - 1) >> 1; if (F[q] <= f) break; F[i] = F[q]; S[i] = S[q]; i = q; } F[i] = f; S[i] = s; };
      const sacar = () => { const [F, S] = cola, r = S[0], f = F.pop(), s = S.pop(), m = F.length; if (m) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && F[c + 1] < F[c]) c++; if (F[c] >= f) break; F[i] = F[c]; S[i] = S[c]; i = c; } F[i] = f; S[i] = s; } return r; };
      const h = k => { let m = 1e9; const x = k % L, z = (k / L) | 0; for (const q of fin) m = Math.min(m, Math.abs(x - q % L) + Math.abs(z - ((q / L) | 0))); return m * 0.5; };
      for (const s of sa) { const k = s.z * L + s.x; if (!pasable[k]) continue; const d = LADOS.findIndex(l => l[0] === s.dx && l[1] === s.dz); coste[k * 4 + d] = 0; meter(h(k), k * 4 + d); }
      while (cola[0].length) {
        const st = sacar(), k = st >> 2, d = st & 3, g = coste[st];
        if (fin.has(k)) { const c = []; for (let q = st; q >= 0; q = de[q]) c.push([(q >> 2) % L, ((q >> 2) / L) | 0]); return c.reverse(); }
        for (let nd = 0; nd < 4; nd++) {
          const nk = k + LADOS[nd][0] + LADOS[nd][1] * L;
          if (!pasable[nk]) continue;
          let c = 1 + (nd !== d ? 2.5 : 0);
          if (eje[nk]) c = 0.5; else { let toca = 0; for (let j = -2; j <= 2 && !toca; j++) for (let i = -2; i <= 2; i++) if (pas[nk + j * L + i] >= 0) { toca = 1; break; } if (toca) c += 2; }
          const ng = g + c, s2 = nk * 4 + nd;
          if (ng < coste[s2] - 1e-6) { coste[s2] = ng; de[s2] = st; meter(ng + h(nk), s2); }
        }
      }
      return null;
    }
    function enRects(celdas) {
      const falta = new Set(celdas), out = [];
      for (const k of celdas.slice().sort((x, y2) => x - y2)) {
        if (!falta.has(k)) continue;
        let w = 1, d = 1; const x = k % L, z = (k / L) | 0;
        while (falta.has(k + w) && x + w < L) w++;
        for (;;) { let ok = true; for (let i = 0; i < w; i++) if (!falta.has(k + d * L + i)) { ok = false; break; } if (!ok) break; d++; }
        for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) falta.delete(k + j * L + i);
        out.push([x, z, x + w, z + d]);
      }
      return out;
    }
    function antorchasPasillo(e, celdas, camino) {
      e.camino = camino.filter(([x, z]) => pas[z * L + x] === e.id);
      let falta = 4, lado = rnd.si(0.5) ? 1 : -1;
      for (let i = 1; i < camino.length - 1; i++) {
        const [x, z] = camino[i], [ax, az] = camino[i - 1], dx = x - ax, dz = z - az;
        if (pas[z * L + x] !== e.id || --falta > 0) continue;
        for (const l of [lado, -lado]) {
          const mx = x + (dz ? l * 2 : 0), mz = z + (dx ? l * 2 : 0);
          if (pas[mz * L + mx] >= 0) continue;
          (e.sitios = e.sitios || []).push({ x: x + 0.5 + (dz ? l * 1.5 : 0), z: z + 0.5 + (dx ? l * 1.5 : 0), mx, mz, r: dz ? (l > 0 ? 270 : 90) : (l > 0 ? 180 : 0) });
          falta = rnd.ent(8, 12); lado = -lado; break;
        }
      }
    }
  }

  // Un pasillo posterior puede abrir la pared donde iba una antorcha: se decide con todos hechos
  const abiertas = Array.from({ length: pisos }, () => new Set());
  for (const e of espacios) for (const r of e.rects) for (let z = r[1]; z < r[3]; z++) for (let x = r[0]; x < r[2]; x++) abiertas[e.piso].add(z * L + x);
  for (const e of espacios) { for (const s of e.sitios || []) if (!abiertas[e.piso].has(s.mz * L + s.mx)) objetos.push({ t: 'antorcha', x: s.x, z: s.z, y: 2.1, r: s.r, e: e.id }); delete e.sitios; }

  const grafo = espacios.map(() => []);
  for (const [a, b] of conexiones) { grafo[a].push(b); grafo[b].push(a); }
  const lejania = desde => { const d = new Array(espacios.length).fill(-1), c = [desde]; d[desde] = 0; for (let i = 0; i < c.length; i++) for (const q of grafo[c[i]]) if (d[q] < 0) { d[q] = d[c[i]] + 1; c.push(q); } return d; };
  const ini = espacios.find(e => e.rol === 'inicio'), dist = lejania(ini.id);
  for (const s of espacios) if (s.tipo === 'sala') { delete s.usados; delete s.pies; s.lejos = dist[s.id]; }
  amueblar(plano, rnd, dist, f);
  // téxeles de luz por metro: menos cuanto más superficie haya, para que quepa en la textura de un móvil
  let m2 = 0; for (const e of espacios) for (const r of e.rects) m2 += 2 * (r[2] - r[0]) * (r[3] - r[1]) + 2 * (r[2] - r[0] + r[3] - r[1]) * Math.min(12, e.alto);
  const tx = m2 > 700000 ? 1 : m2 > 300000 ? 2 : m2 > 160000 ? 3 : 4;
  for (const e of espacios) { const q = e.rol === 'catedral' ? Math.min(2, tx) : tx; if (q !== 4) e.texeles = q; }
  if (f > 1) plano.escala = f;
  const aspecto = {}; for (const k of [...SUPERFICIES, 'fuego']) if (o[k]) aspecto[k] = o[k]; if (Object.keys(aspecto).length) plano.aspecto = aspecto;
  return plano;
}

// Tabla de salas de una mazmorra: la de siempre, estirada y con los cambios de `medidas`
function clasesDeSala({ f, ft, medidas }) {
  if (f === 1 && ft === 1 && !medidas) return SALAS;
  const out = {}, par = (v, k) => [Math.max(7, impar(Math.round(v[0] * k))), Math.max(7, impar(Math.round(v[1] * k)))];
  for (const k in SALAS) {
    const s = SALAS[k], m = (medidas && medidas[k]) || {}, lista = v => (Array.isArray(v) ? v : [v, v]);
    out[k] = { w: m.w ? par(lista(m.w), 1) : par(s.w, f), d: m.d ? par(lista(m.d), 1) : par(s.d, f), alto: Math.max(3.8, Math.min(TECHO_MAX, m.alto || s.alto * ft * Math.pow(f, 0.45))) };
    const peso = m.peso ?? s.peso; if (peso) out[k].peso = Math.round(peso);
  }
  if (!Object.values(out).some(s => s.peso)) out.osario.peso = 1;
  return out;
}

function forma(rol, r, o) {
  const alto = o.clases[rol].alto, k5 = 5 * Math.max(1, Math.sqrt(o.f)), w = r[2] - r[0], d = r[3] - r[1];
  const vanos = m => { let n = Math.round(m / k5); if (n % 2 === 0) n += m / n > k5 ? 1 : -1; return Math.max(1, n); };
  const grande = w >= 13 && d >= 13 && rol !== 'pozo';
  if (rol === 'almacen') return { alto, arranque: alto, boveda: { tipo: 'plana' } };
  if (rol === 'osario' || (rol === 'cripta' && !grande)) return { alto, arranque: 3.1, boveda: { tipo: 'canon' } }; // por encima de los arcos de las puertas
  const nx = grande ? vanos(w) : 1, nz = grande ? vanos(d) : 1;
  return { alto, arranque: alto * (grande ? 0.56 : 0.6), boveda: { tipo: 'arista', nx, nz } };
}

// Reparte columnas, luces y muebles según la clase de sala, dejando libres los pasos entre puertas
function amueblar(plano, rnd, dist, f) {
  const { espacios, puertas, objetos, puntos } = plano, ancho = Math.max(1, Math.sqrt(f));
  const centro = r => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  let numCofre = 0;
  for (const s of espacios) {
    if (s.tipo !== 'sala') continue;
    if (s.rol === 'catedral') { amueblarCatedral(plano, s, rnd); continue; }
    const r = s.rects[0], [cx, cz] = centro(r), w = r[2] - r[0], d = r[3] - r[1], ocupado = [], y0 = -s.piso * ALTO_PISO;
    s.desniveles = [];
    const pts = puertas.filter(p => Math.abs(p.y - y0) < 1 && p.x > r[0] - 1.1 && p.x < r[2] + 1.1 && p.z > r[1] - 1.1 && p.z < r[3] + 1.1);
    const ladoPuerta = { n: pts.some(p => p.z < r[1]), s: pts.some(p => p.z > r[3]), o: pts.some(p => p.x < r[0]), e: pts.some(p => p.x > r[2]) };
    const poner = (t, x, z, rot, mas) => { const o = { t, x, z, y: 0, r: rot || 0, e: s.id, ...mas }; objetos.push(o); return o; };
    // ¿cabe un mueble de radio m? Ni en los pasos de las puertas al centro ni encima de otro
    const libre = (x, z, m) => {
      if (x - m < r[0] || x + m > r[2] || z - m < r[1] || z + m > r[3]) return false;
      if (ladoPuerta.n && Math.abs(x - cx) < m + 1.2 && z < cz) return false;
      if (ladoPuerta.s && Math.abs(x - cx) < m + 1.2 && z > cz) return false;
      if (ladoPuerta.o && Math.abs(z - cz) < m + 1.2 && x < cx) return false;
      if (ladoPuerta.e && Math.abs(z - cz) < m + 1.2 && x > cx) return false;
      return !ocupado.some(q => dist2(q[0] - x, q[1] - z) < q[2] + m);
    };
    const mueble = (t, x, z, m, rot, mas) => { if (!libre(x, z, m)) return null; ocupado.push([x, z, m]); return poner(t, x, z, rot, mas); };
    const alAzar = (t, m, veces, mas) => { for (let k = 0; k < veces * 9 && veces > 0; k++) { const pared = rnd.si(0.7); let x = rnd.entre(r[0] + m, r[2] - m), z = rnd.entre(r[1] + m, r[3] - m); if (pared) { if (rnd.si(0.5)) x = rnd.si(0.5) ? r[0] + m + 0.1 : r[2] - m - 0.1; else z = rnd.si(0.5) ? r[1] + m + 0.1 : r[3] - m - 0.1; } if (mueble(t, x, z, m, rnd.ent(0, 359), { v: rnd.ent(0, 999), ...mas })) veces--; } };

    // columnas en los cruces de la bóveda
    const { nx = 1, nz = 1 } = s.boveda, conCol = s.boveda.tipo === 'arista' && (nx > 1 || nz > 1);
    if (conCol && s.rol !== 'pozo') for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const x = r[0] + w * i / nx, z = r[1] + d * j / nz, bi = i === 0 || i === nx, bj = j === 0 || j === nz;
      if (bi && bj) continue;
      if (bi || bj) { poner('pilastra', x, z, bi ? (i ? 270 : 90) : (j ? 180 : 0), { alto: s.arranque }); continue; }
      poner('columna', x, z, 0, { alto: s.arranque, radio: (s.rol === 'jefe' ? 0.75 : 0.55) * ancho }); ocupado.push([x, z, 0.9 * ancho]);
    }
    // antorchas en el centro de cada tramo de pared (donde no hay puerta)
    const paredes = [['x', r[1], 0, 'n'], ['x', r[3], 180, 's'], ['z', r[0], 90, 'o'], ['z', r[2], 270, 'e']];
    const oscura = s.rol === 'osario' || s.rol === 'almacen';
    for (const [eje, fijo, rot, lado] of paredes) {
      const largo = eje === 'x' ? w : d, ini = eje === 'x' ? r[0] : r[1], canonLado = s.boveda.tipo === 'canon' && (w <= d) === (eje === 'z'), n = conCol ? (eje === 'x' ? nx : nz) : canonLado ? Math.max(2, Math.round(largo / 3.2)) : Math.max(1, Math.round(largo / 6));
      for (let k = 0; k < n; k++) {
        const t = ini + largo * (k + 0.5) / n, medio = eje === 'x' ? cx : cz;
        if (ladoPuerta[lado] && Math.abs(t - medio) < 2.4) continue;
        if (oscura ? !rnd.si(0.45) : (conCol && k % 2 === 1 && s.rol !== 'jefe') || (canonLado && k % 2 === 1)) continue;
        poner('antorcha', eje === 'x' ? t : fijo, eje === 'x' ? fijo : t, rot, { y: s.rol === 'jefe' ? 2.8 : 2.2 });
      }
    }
    // en una sala grande las antorchas de la pared no llegan al centro: braseros en tramos alternos
    if (f > 1 && conCol && s.rol !== 'pozo') for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2 === 0 && (i !== (nx - 1) / 2 || j !== (nz - 1) / 2)) mueble('brasero', r[0] + w * (i + 0.5) / nx, r[1] + d * (j + 0.5) / nz, 0.8, 0, { grande: true });
    // sin ninguna luz no se ve la sala: al menos un brasero
    const largoZ = d >= w;
    if (s.rol === 'inicio') { for (const sx of [-1, 1]) for (const sz of [-1, 1]) mueble('brasero', cx + sx * (w / 2 - 1.8), cz + sz * (d / 2 - 1.8), 0.6); const l = [['n', 0, -1, 0], ['s', 0, 1, 180], ['o', -1, 0, 90], ['e', 1, 0, 270]].find(q => !ladoPuerta[q[0]]) || ['', 0, 0, 0];
      for (let k = objetos.length - 1; k >= 0; k--) { const q = objetos[k]; if (l[0] && q.e === s.id && q.t === 'antorcha' && (l[1] ? (q.x - cx) * l[1] > w / 2 - 0.6 : (q.z - cz) * l[2] > d / 2 - 0.6)) objetos.splice(k, 1); }
      const px = cx + l[1] * (w / 2 - 0.7), pz = cz + l[2] * (d / 2 - 0.7); ocupado.push([px, pz, 1.8]); poner('portal', px, pz, l[3]);
      puntos.inicio = { x: px - l[1] * 2.4, z: pz - l[2] * 2.4, piso: s.piso, r: l[3], e: s.id }; }
    if (s.rol === 'vestibulo') { for (const [sx, sz] of [[-1, -1], [1, 1]]) mueble('brasero', cx + sx * (w / 2 - 1.8), cz + sz * (d / 2 - 1.8), 0.6); alAzar('escombros', 0.8, 1); }
    if (s.rol === 'cripta') {
      const n = Math.floor(((largoZ ? d : w) - 3) / 3.4);
      for (const l of [-1, 1]) for (let k = 0; k < n; k++) {
        const t = (k - (n - 1) / 2) * 3.4, q = l * ((largoZ ? w : d) / 2 - 1.35);
        mueble('sarcofago', cx + (largoZ ? q : t), cz + (largoZ ? t : q), 1.1, largoZ ? 90 : 0, { v: rnd.ent(0, 999), abierto: rnd.si(0.22) });
      }
      alAzar('velas', 0.35, 3); alAzar('huesos', 0.6, 2);
    }
    if (s.rol === 'columnas') { alAzar('escombros', 0.9, 3); alAzar('brasero', 0.6, 2); alAzar('huesos', 0.6, 2); }
    if (s.rol === 'osario') { alAzar('huesos', 0.7, 6); alAzar('velas', 0.35, 3); alAzar('urna', 0.4, 4); }
    if (s.rol === 'almacen') { alAzar('barril', 0.45, 5); alAzar('caja', 0.6, 4); alAzar('urna', 0.4, 3); }
    if (s.rol === 'estatuas') {
      const n = Math.floor((largoZ ? d : w) / 5);
      for (const l of [-1, 1]) for (let k = 0; k < n; k++) { const t = (k - (n - 1) / 2) * 5, q = l * ((largoZ ? w : d) / 2 - 1.2); mueble('estatua', cx + (largoZ ? q : t), cz + (largoZ ? t : q), 0.9, largoZ ? (l > 0 ? 270 : 90) : (l > 0 ? 180 : 0)); }
    }
    if (s.rol === 'capilla' || s.rol === 'jefe') {
      // tarima al fondo, en el lado sin puerta
      const lados = [['n', 0, -1], ['s', 0, 1], ['o', -1, 0], ['e', 1, 0]].filter(l => !ladoPuerta[l[0]]).sort((a, b) => Math.abs(b[2]) * d + Math.abs(b[1]) * w - Math.abs(a[2]) * d - Math.abs(a[1]) * w);
      if (lados.length) {
        const [, dx, dz] = lados[0], F = s.rol === 'jefe' ? 6 : 4, A = s.rol === 'jefe' ? 6 : 4;
        const tar = (m, f) => dx ? [dx > 0 ? r[2] - f : r[0], Math.round(cz - A - 0.5) - m, dx > 0 ? r[2] : r[0] + f, Math.round(cz + A + 0.5) + m] : [Math.round(cx - A - 0.5) - m, dz > 0 ? r[3] - f : r[1], Math.round(cx + A + 0.5) + m, dz > 0 ? r[3] : r[1] + f];
        s.desniveles.push({ rect: tar(1, F + 1), suelo: 0.22 }, { rect: tar(0, F), suelo: 0.44 });
        const ax = cx + dx * (w / 2 - 2), az = cz + dz * (d / 2 - 2), rot = dx ? (dx > 0 ? 270 : 90) : (dz > 0 ? 180 : 0);
        for (let k = objetos.length - 1; k >= 0; k--) { const q = objetos[k]; if (q.e === s.id && q.t === 'columna' && dist2(q.x - ax, q.z - az) < 2) objetos.splice(k, 1); }
        ocupado.push([ax, az, 3.2]);
        poner(s.rol === 'jefe' ? 'trono' : 'altar', ax, az, rot, { y: 0.44 });
        for (const l of [-1, 1]) { const q = l * 2.9; poner('brasero', ax + (dz ? q : 0), az + (dx ? q : 0), 0, { y: 0.44 }); }
        s.fondo = [dx, dz];
        if (s.rol === 'capilla') { puntos.cofres.push({ x: ax - dx * 1.7, z: az - dz * 1.7, y: 0.44, piso: s.piso, r: rot, e: s.id }); const nB = 3; for (let k = 0; k < nB; k++) for (const l of [-1, 1]) { const t = -1 + k * 2.4, q = l * 2.9; mueble('banco', cx + (dx ? -dx * t : q), cz + (dz ? -dz * t : q), 1.1, dx ? 90 : 0); } }
      }
      if (s.rol === 'jefe') {
        puntos.jefe = { x: cx, z: cz, piso: s.piso, e: s.id };
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) mueble('brasero', cx + sx * w * 0.2, cz + sz * d * 0.2, 0.6, 0, { grande: true });
        for (const o of objetos) if (o.e === s.id && o.t === 'antorcha') o.color = 'magia';
      }
      alAzar('huesos', 0.6, 3);
    }
    if (s.rol === 'pozo') {
      const b = [r[0] + 3, r[1] + 3, r[2] - 3, r[3] - 3], ix = Math.floor(cx), iz = Math.floor(cz);
      s.desniveles.push({ rect: b, suelo: -9, pozo: true }, { rect: [ix - 1, b[1], ix + 2, b[3]], suelo: 0, puente: true }, { rect: [b[0], iz - 1, b[2], iz + 2], suelo: 0, puente: true }, { rect: [ix - 2, iz - 2, ix + 3, iz + 3], suelo: 0, puente: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { objetos.push({ t: 'resplandor', x: cx + sx * w * 0.18, z: cz + sz * d * 0.18, y: -8, r: 0, e: s.id }); mueble('brasero', cx + sx * (w / 2 - 1.5), cz + sz * (d / 2 - 1.5), 0.6); }
      puntos.cofres.push({ x: cx, z: cz, piso: s.piso, y: 0, r: 0, e: s.id });
    }
    if (s.rol === 'tesoro') {
      const p = pts[0];
      if (p) { p.tipo = 'reja'; p.llave = 'llave'; }
      for (const [k, sx] of [[0, -1], [1, 0], [2, 1]]) { const px = p ? Math.sign(p.x - cx) * (p.eje === 'x') : 0, pz = p ? Math.sign(p.z - cz) * (p.eje === 'z') : 1; puntos.cofres.push({ x: cx - px * 2.6 + (pz ? sx * 2.4 : 0), z: cz - pz * 2.6 + (px ? sx * 2.4 : 0), y: 0, piso: s.piso, r: px ? (px > 0 ? 90 : 270) : (pz > 0 ? 0 : 180), e: s.id, rico: k === 1 }); }
      puntos.tesoro = { x: cx, z: cz, piso: s.piso, e: s.id };
      alAzar('monedas', 0.6, 4); alAzar('urna', 0.4, 3); alAzar('velas', 0.35, 2);
    }
    if (s.boveda.tipo === 'arista' && s.alto > 5.5 && s.rol !== 'pozo') for (const [eje, fijo, rot, lado] of paredes) if (!ladoPuerta[lado] && rnd.si(0.6)) for (const l of [-1, 1]) {
      const n = eje === 'x' ? nx : nz, largo = eje === 'x' ? w : d, t = (eje === 'x' ? cx : cz) + l * (n > 1 ? largo / n : largo * 0.28);
      if (!objetos.some(q => q.t === 'antorcha' && q.e === s.id && Math.abs((eje === 'x' ? q.x : q.z) - t) < 1.2 && Math.abs((eje === 'x' ? q.z : q.x) - fijo) < 0.6)) poner('estandarte', eje === 'x' ? t : fijo, eje === 'x' ? fijo : t, rot, { y: Math.min(s.arranque + 0.2, 4.4) });
    }
    if (!objetos.some(q => q.e === s.id && ['antorcha', 'brasero', 'velas'].includes(q.t))) alAzar('brasero', 0.6, 1);
    if (['cripta', 'almacen', 'osario'].includes(s.rol) && rnd.si(0.35)) for (let k = 0; k < 20; k++) { const x = rnd.entre(r[0] + 1, r[2] - 1), z = rnd.entre(r[1] + 1, r[3] - 1); if (libre(x, z, 0.8)) { ocupado.push([x, z, 0.8]); puntos.cofres.push({ x, z, y: 0, piso: s.piso, r: rnd.uno([0, 90, 180, 270]), e: s.id }); break; } }
    if (!['inicio', 'tesoro', 'vestibulo'].includes(s.rol)) for (let k = 0, n = Math.max(1, Math.round(w * d / 90)); k < 40 && n; k++) { const x = rnd.entre(r[0] + 1.5, r[2] - 1.5), z = rnd.entre(r[1] + 1.5, r[3] - 1.5); if (s.rol === 'pozo' && Math.abs(x - cx) < w / 2 - 3 && Math.abs(z - cz) < d / 2 - 3) continue; if (libre(x, z, 0.7)) { n--; puntos.enemigos.push({ x, z, piso: s.piso, e: s.id, jefe: false }); } }
    s.ladosPuerta = Object.keys(ladoPuerta).filter(k => ladoPuerta[k]);
  }
  // hojas de madera en parte de los arcos; el salón del guardián siempre la lleva
  for (const p of puertas) if (p.tipo === 'arco' && p.sala != null && (p.tribuna || espacios[p.sala].rol === 'jefe' || rnd.si(0.32))) p.tipo = 'hoja';
  // la llave, en un cofre lejos de la cámara
  const cands = puntos.cofres.filter(c => !['tesoro', 'pozo', 'catedral'].includes(espacios[c.e].rol)).sort((a, b) => dist[b.e] - dist[a.e]);
  let c = cands[Math.floor(cands.length * 0.3)] || cands[0];
  if (!c) { const s = espacios.find(e => e.tipo === 'sala' && e.rol === 'vestibulo') || espacios[0], r = s.rects[0]; c = { x: r[0] + 1.2, z: r[1] + 1.2, y: 0, piso: s.piso, r: 0, e: s.id }; puntos.cofres.push(c); }
  c.llave = 'llave'; puntos.llave = { x: c.x, z: c.z, piso: c.piso, e: c.e };
  for (const q of puntos.cofres) q.id = 'c' + numCofre++;
}
