// Catedral subterránea: una sala que ocupa la altura de todos los pisos que tiene encima. Tres naves con bóvedas de
// ojiva; se entra por una tribuna a la altura del piso de arriba y se baja por una escalinata, con toda la nave delante.
// En el piso de más arriba (mazmorra de un solo piso) no hay tribuna y se entra a ras de suelo por los lados.
//
// Todo se escribe en medidas de la nave: s, de lado a lado (0 … ancho); t, desde la entrada (0) hasta el altar (largo).
import { ALTO_PISO } from './plano.js';

const impar = n => { n = Math.round(n); return n % 2 ? n : n + 1; };
const TRIBUNA = 6, BAJADA = 22;

// Medidas según el tamaño (1 = normal): central y laterales, largo y alturas
export function medidasCatedral(f = 1) {
  const g = Math.pow(f, 0.8), c = Math.max(13, impar(17 * f)), a = Math.max(6, Math.round(8 * f)), largo = Math.max(59, impar(79 * f));
  return { ancho: c + 2 * a, largo, c, a, n: impar(largo / (8.8 * Math.sqrt(f)) - 0.5), alto: 34 * g, arranque: 21 * g, altoLateral: 16.5 * g, arranqueLateral: 10.5 * g };
}
export function marco(r, { eje, sg }) {
  const enZ = eje === 'z', ancho = enZ ? r[2] - r[0] : r[3] - r[1], largo = enZ ? r[3] - r[1] : r[2] - r[0];
  const en = (s, t) => (enZ ? [r[0] + s, sg > 0 ? r[1] + t : r[3] - t] : [sg > 0 ? r[0] + t : r[2] - t, r[1] + s]);
  return { ancho, largo, en, medio: ancho / 2,
    rect: (s0, t0, s1, t1) => { const [x0, z0] = en(s0, t0), [x1, z1] = en(s1, t1); return [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]; },
    // giro (grados) de una pieza que mira hacia (ds, dt)
    giro: (ds, dt) => { const [dx, dz] = enZ ? [ds, dt * sg] : [dt * sg, ds]; return ((Math.atan2(dx, dz) * 180 / Math.PI) + 360) % 360; } };
}
// Lo que necesita el plano: bóveda, tribuna, escalinata y gradas del altar
export function formaCatedral(r, piso, { eje, sg }, m) {
  const M = marco(r, { eje, sg }), y0 = -piso * ALTO_PISO, h = M.medio, desniveles = [];
  if (piso > 0) {
    const we = m.c - 8 >= 7 ? m.c - 8 : 5, [xa, za] = M.en(h, TRIBUNA), [xb, zb] = M.en(h, TRIBUNA + BAJADA);
    desniveles.push({ rect: M.rect(m.a, 0, m.a + m.c, TRIBUNA), suelo: ALTO_PISO },
      { rect: M.rect(h - we / 2, TRIBUNA, h + we / 2, TRIBUNA + BAJADA), suelo: 0, rampa: { eje, desde: eje === 'x' ? xa : za, hasta: eje === 'x' ? xb : zb, y0: y0 + ALTO_PISO, y1: y0 } });
  }
  for (let k = 0; k < 3; k++) desniveles.push({ rect: M.rect(m.a + 1 + k, m.largo - 11 + k * 1, m.a + m.c - 1 - k, m.largo), suelo: 0.3 * (k + 1) });
  return { alto: m.alto, arranque: m.arranque, boveda: { tipo: 'catedral', eje, sg, a: m.a, c: m.c, n: m.n, altoLateral: m.altoLateral, arranqueLateral: m.arranqueLateral }, desniveles };
}

// --- Techo ---------------------------------------------------------------
const K = 0.45, K0 = Math.sqrt((1 + K) ** 2 - K * K);
export const ojiva = u => { const q = Math.min(1, Math.abs(u)) + K; return Math.sqrt(Math.max(0, (1 + K) ** 2 - q * q)) / K0; };
// Tramo de bóveda de un punto: u, v de −1 a 1 en x y en z, sus medidas y las alturas de su nave. `ix, iz`: su celda, que
// decide la nave cuando el punto cae justo en el borde.
export function tramoCatedral(e, x, z, ix = Math.floor(x), iz = Math.floor(z)) {
  const r = e.rects[0], b = e.boveda, enZ = b.eje === 'z', s = enZ ? x - r[0] : z - r[1], t = enZ ? z - r[1] : x - r[0], is = (enZ ? ix - r[0] : iz - r[1]) + 0.5, it = (enZ ? iz - r[1] : ix - r[0]) + 0.5;
  const ld = (enZ ? r[3] - r[1] : r[2] - r[0]) / b.n, central = is > b.a && is < b.a + b.c, s0 = central ? b.a : is < b.a ? 0 : b.a + b.c, lw = central ? b.c : b.a, j = Math.min(b.n - 1, Math.max(0, Math.floor(it / ld)));
  const u = Math.max(-1, Math.min(1, (s - s0) / lw * 2 - 1)), v = Math.max(-1, Math.min(1, (t - j * ld) / ld * 2 - 1));
  return { u: enZ ? u : v, v: enZ ? v : u, lw: enZ ? lw : ld, ld: enZ ? ld : lw, central, arranque: central ? e.arranque : b.arranqueLateral, alto: central ? e.alto : b.altoLateral };
}
export function techoCatedral(e, x, z, ix, iz) { const q = tramoCatedral(e, x, z, ix, iz); return q.arranque + (q.alto - q.arranque) * Math.max(ojiva(q.u), ojiva(q.v)); }

// --- Muebles y luces -----------------------------------------------------
export function ventana(e) { const b = e.boveda, g = b.altoLateral / 16.5; return { a: 1.5 * g, y: b.altoLateral + 2.4 * g, h: 6 * g, f: 3 * g }; }
export function amueblarCatedral(plano, e, rnd) {
  const { objetos, puntos } = plano, r = e.rects[0], b = e.boveda, M = marco(r, b), { ancho: W, largo: L, medio: h } = M, ld = L / b.n, g = b.altoLateral / 16.5, tribuna = e.piso > 0, ini = tribuna ? TRIBUNA + BAJADA : 2;
  const poner = (t, s, tt, dir, mas) => { const [x, z] = M.en(s, tt), o = { t, x, z, y: 0, r: dir ? M.giro(...dir) : 0, e: e.id, ...mas }; objetos.push(o); return o; };
  const sitio = (s, t, mas) => { const [x, z] = M.en(s, t); return { x, z, piso: e.piso, e: e.id, ...mas }; };
  const puertas = plano.puertas.filter(p => Math.abs(p.y + e.piso * ALTO_PISO) < 1 && p.x > r[0] - 1.1 && p.x < r[2] + 1.1 && p.z > r[1] - 1.1 && p.z < r[3] + 1.1).map(p => (b.eje === 'z' ? p.x < r[0] : p.z < r[1]) ? 0 : 1);
  const V = ventana(e), med = (b.n - 1) / 2;
  for (const l of [0, 1]) {
    const sc = l ? b.a + b.c : b.a, haciaNave = l ? -1 : 1, muro = l ? W : 0;
    for (let i = 1; i < b.n; i++) {
      poner('pilar', sc, i * ld, [haciaNave, 0], { alto: b.arranqueLateral, sube: e.arranque, radio: 0.95 * g });
      poner('pilastra', muro, i * ld, [haciaNave, 0], { alto: b.arranqueLateral });
    }
    for (let i = 0; i < b.n; i++) {
      const t = (i + 0.5) * ld;
      poner('vidriera', sc, t, [haciaNave, 0], { ...V, v: (rnd.ent(0, 999), i + l * 2), sinLuz: i % 2 !== 0 });
      if (i === med && puertas.includes(l)) continue;
      if (i % 2) poner('estatua', muro + haciaNave * 1.5, t, [haciaNave, 0], { escala: 1.7 });
      else { poner('antorcha', muro, t, [haciaNave, 0], { y: 2.8 }); if (t > ini) poner('brasero', sc + haciaNave * 0.2, t, null, { grande: true }); }
    }
    for (const [t, d] of [[0, 1], [L, -1]]) poner('pilastra', sc, t, [0, d], { alto: b.arranqueLateral / 1.4, escala: 1.4 }); // donde apoya el último arco
    // muros de los pies y de la cabecera, en las naves laterales
    const sl = l ? W - b.a / 2 : b.a / 2; poner('antorcha', sl, 0, [0, 1], { y: 2.8 }); poner('antorcha', sl, L, [0, -1], { y: 2.8 });
    puntos.cofres.push(sitio(sl, 1.4, { y: 0, r: M.giro(0, 1) }));
  }
  for (let i = 0; i < b.n; i++) { const t = (i + 0.5) * ld; if (i % 2 === 0 && t > ini - 8 && t < L - 9) poner('lampara', h, t, null, { y: 11.5 * g + (t < ini ? 5 : 0), cadena: e.alto - 11.5 * g - (t < ini ? 5 : 0), radio: 1.9 * g }); }
  poner('roseton', h, L, [0, -1], { y: e.arranque * 0.98, radio: 4.6 * g, v: 1 });
  poner('roseton', h, 0, [0, 1], { y: e.arranque * 1.08, radio: 3.6 * g, v: 2, floja: true });
  if (tribuna) {
    const we = e.desniveles[1].rect, a = (b.eje === 'z' ? we[2] - we[0] : we[3] - we[1]) / 2, y = ALTO_PISO, frente = b.c / 2 - a;
    const sube = l => { const g = M.giro(l, 0) * Math.PI / 180, [x0, z0] = M.en(0, 0), [x1, z1] = M.en(0, 1); return Math.sign(Math.cos(g) * (x0 - x1) - Math.sin(g) * (z0 - z1)) * y * 2 / BAJADA; }; // hacia qué lado de la pieza sube la escalinata
    for (const l of [-1, 1]) {
      poner('baranda', h + l * (a + frente / 2), TRIBUNA - 0.3, [0, 1], { y, largo: frente });
      for (const t of [1.5, 4.35]) poner('baranda', h + l * (b.c / 2 - 0.3), t, [l, 0], { y, largo: t < 2 ? 3 : 2.7 });
      for (let k = 0; k < BAJADA / 2; k++) { const [s, t] = [h + l * a, TRIBUNA + 1 + k * 2]; poner('baranda', s, t, [l, 0], { y: y * (1 - (k + 0.5) * 2 / BAJADA), largo: 2, sube: sube(l) }); }
      poner('estatua', h + l * (a + 2.2), ini - 2.5, [0, 1], { escala: 1.9 }); poner('brasero', h + l * (a + 1), ini + 1.2, null, { grande: true });
      poner('antorcha', h + l * 3.2, 0, [0, 1], { y: y + 2.4 }); poner('brasero', h + l * (b.c / 2 - 1.3), 1.4, null, { y });
    }
    puntos.mirador = sitio(h, 2.2, { y, r: M.giro(0, 1) });
  } else puntos.mirador = sitio(h, 3, { y: 0, r: M.giro(0, 1) });
  if (tribuna) poner('alfombra', h, TRIBUNA + BAJADA / 2, [0, 1], { largo: BAJADA, ancho: 3.4, cae: ALTO_PISO, peldanos: BAJADA * 2 });
  poner('alfombra', h, (ini + L - 11) / 2 + 0.2, [0, 1], { largo: L - 11 - ini, ancho: 3.4 });
  for (const l of [-1, 1]) { poner('estatua', h + l * (b.c / 2 - 2.6), L - 3.4, [0, -1], { y: 0.9, escala: 3 * g }); poner('brasero', h + l * 3.4, L - 7, null, { y: 0.9, grande: true, color: 'magia' }); }
  poner(e.jefe ? 'trono' : 'altar', h, L - 3.4, [0, -1], { y: 0.9, escala: e.jefe ? 1.7 : 1.3 });
  if (e.jefe) puntos.jefe = sitio(h, L - 15);
  else { puntos.cofres.push(sitio(h, L - 5.6, { y: 0.9, r: M.giro(0, -1) })); for (let t = L - 16; t > L - 27; t -= 2.6) for (const l of [-1, 1]) poner('banco', h + l * 3.6, t, [0, 1]); }
  for (let k = 0, n = Math.round(6 * g); k < n; k++) puntos.enemigos.push(sitio(h + (rnd() - 0.5) * (b.c - 5), ini + 3 + rnd() * Math.max(4, L - 34 - ini), { jefe: false }));
  for (let k = 0; k < 7; k++) { const l = rnd.si(0.5); poner('escombros', l ? W - rnd.entre(2.5, b.a - 2) : rnd.entre(2.5, b.a - 2), rnd.entre(6, L - 4), null, { v: rnd.ent(0, 999) }); }
  e.ladosPuerta = [];
}

// --- Piedra que va fija --------------------------------------------------
// Nervio que sigue una curva: puntos del plano, ancho y canto hacia abajo
function costilla(P, pts, ancho, canto) {
  const A = pts[0], B = pts[pts.length - 1]; let sx = B[2] - A[2], sz = A[0] - B[0]; const l = Math.hypot(sx, sz) || 1; sx *= ancho / 2 / l; sz *= ancho / 2 / l;
  const ns = [sx, 0, sz].map(v => v / (ancho / 2)), v = (p, k, d) => [p[0] + sx * k, p[1] - d, p[2] + sz * k];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], m = [t[1] * ns[2] - t[2] * ns[1], t[2] * ns[0] - t[0] * ns[2], t[0] * ns[1] - t[1] * ns[0]], lm = Math.hypot(...m) || 1, sg = m[1] > 0 ? -1 : 1;
    P.cara([v(p, -0.72, canto), v(q, -0.72, canto), v(q, 0.72, canto), v(p, 0.72, canto)], m.map(c => c * sg / lm));
    for (const s of [1, -1]) P.cara([v(p, s, -0.1), v(q, s, -0.1), v(q, s * 0.72, canto), v(p, s * 0.72, canto)], ns.map(c => c * s));
  }
}
export function piedraCatedral(P, rej, e) {
  const r = e.rects[0], b = e.boveda, M = marco(r, b), { ancho: W, largo: L } = M, y0 = -e.piso * ALTO_PISO, ld = L / b.n, g = b.altoLateral / 16.5; P.en(0, 0, 0, 0); P.de([1, 1, 1, 0.2]);
  const curva = (s0, t0, s1, t1, cen, n = 14) => { // de un arranque a otro, por debajo de la bóveda de la nave que contiene `cen`
    const [cx, cz] = M.en(...cen), out = [];
    for (let i = 0; i <= n; i++) { const k = i / n, [x, z] = M.en(s0 + (s1 - s0) * k, t0 + (t1 - t0) * k), ix = Math.floor(x + (cx - x) * 0.02), iz = Math.floor(z + (cz - z) * 0.02); out.push([x, y0 + techoCatedral(e, x, z, ix, iz), z]); }
    return out;
  };
  const naves = [[0, b.a, 0.4], [b.a, b.a + b.c, 0.62], [b.a + b.c, W, 0.4]];
  for (const [s0, s1, an] of naves) for (let i = 0; i < b.n; i++) {
    const t0 = i * ld, t1 = t0 + ld, c = [(s0 + s1) / 2, t0 + ld / 2], N = s1 - s0 > b.a ? 18 : 10;
    costilla(P, curva(s0, t0, s1, t1, c, N), an * 0.75, an * 0.55); costilla(P, curva(s0, t1, s1, t0, c, N), an * 0.75, an * 0.55); // ojivas en diagonal
    if (i) costilla(P, curva(s0, t0 + 1e-4, s1, t0 + 1e-4, c, N), an * 1.35, an * 0.7); // fajones entre tramos
    const [x, z] = M.en(...c); P.en(x, rej.techo(e, x, z, e.piso, Math.floor(z) * rej.W + Math.floor(x)) - an * 0.8, z); P.torno([[0.001, -0.1], [an * 1.1, 0], [an * 1.2, an * 0.5]], 8); P.en(0, 0, 0, 0); // clave
  }
  // canto de cada peldaño de la escalinata: sin él, de frente no se distinguen
  const baja = e.desniveles.find(d => d.rampa); if (baja) { const q = baja.rect, we = b.eje === 'z' ? q[2] - q[0] : q[3] - q[1], n = BAJADA * 2; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const [x, z] = M.en(W / 2 + s * we / 4, TRIBUNA + (k + 1) / 2 - 0.06); P.en(x, y0 + ALTO_PISO * (1 - (k + 0.5) / n), z, M.giro(0, 1)); P.caja(0, -0.075, 0, we / 2, 0.09, 0.16); } }
  P.en(0, 0, 0, 0);
  for (const l of [0, 1]) {
    const s = l ? b.a + b.c : b.a, ds = l ? 1e-3 : -1e-3, dir = M.giro(l ? -1 : 1, 0);
    for (let i = 0; i < b.n; i++) {
      costilla(P, curva(s + ds, i * ld, s + ds, (i + 1) * ld, [s + (l ? 1 : -1) * b.a / 2, (i + 0.5) * ld], 16), 1.5 * g, 0.34 * g); // arcos entre naves
      for (const k of [0, 1, 2]) { const [x, z] = M.en(s, (i + (k + 0.5) / 3) * ld); P.en(x, y0, z, dir); P.caja(0, b.altoLateral + 0.7 * g, 0.12, ld / 3 + 0.01, 0.4 * g, 0.62, 0.1); P.caja(0, b.altoLateral + 1.1 * g, 0.05, ld / 3 + 0.01, 0.14, 0.4); }
      P.en(0, 0, 0, 0);
    }
  }
}
