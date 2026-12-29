/**
 * Lo que se ve del arroyo o el canal de un pueblo (js/pueblo-arroyo.js decide por dónde pasa): el agua, las orillas
 * (piedras y cañas, o muros de piedra con su bordillo), el nacimiento y un puente en cada calle que lo cruza. Se levanta
 * con el Taller de js/pueblo-piezas.js.
 */
import { arco } from './pueblo-murallas.js';
import { CAUCE, hondoDe, enCauce, enPaso, CHARCA } from './pueblo-arroyo.js';

const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const VERDE = ['#6f8f3f', '#86a04c', '#5b7c36', '#9aa55a'], PIEDRA = ['#cfc9bd', '#b9b3a6', '#e2dccf', '#a9a69c'];

/** ctx.arroyo: { agua: [altura del agua en cada punto], material }. Sin él no hay terreno cavado y no se dibuja nada. */
export function levantarArroyo(t, plano, ctx, choque, api) {
  const A = plano.arroyo, y = ctx.arroyo && ctx.arroyo.agua; if (!A || !y || y.length !== A.pts.length) return;
  const P = A.pts, n = P.length, C = CAUCE[A.tipo], canal = A.tipo === 'canal', madera = ctx.cfg && ctx.cfg.style === 'frontier';
  let sem = (plano.seed ^ 0x3b1d) >>> 0; const r = () => { sem = (sem + 0x6D2B79F5) >>> 0; let q = Math.imul(sem ^ (sem >>> 15), 1 | sem); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
  const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: -(b.z - a.z) / l, z: (b.x - a.x) / l }; });
  const libre = (x, z, m = 0) => !A.pasos.some(q => enPaso(q, x, z, q.m - q.medio + m) < 0);
  agua(t, ctx, P, N, y, canal ? 0.35 : A.orilla);
  // --- Orillas ---
  if (canal) for (const k of [-1, 1]) for (let i = 0; i < n - 4; i++) muro(t, P, N, y, i, k, A, libre, choque);
  else for (let i = 0; i < n - 1; i++) for (const k of [-1, 1]) {
    for (let v = 0; v < 2; v++) {
      if (r() < 0.45) continue; const u = r(), d = P[i].m + 0.1 + r() * 0.9, x = P[i].x + (P[i + 1].x - P[i].x) * u + N[i].x * k * d, z = P[i].z + (P[i + 1].z - P[i].z) * u + N[i].z * k * d; if (!libre(x, z, 0.3)) continue;
      const g = 0.16 + r() * r() * 0.5, s = t.sitio(x, z, r() * 6, { grande: g > 0.34 ? 1 : 0 }); s.bola('piedra', g, 0, g * 0.2, 0, { det: 1, sx: 1.1 + r() * 0.5, sy: 0.62 + r() * 0.3, sz: 0.8 + r() * 0.4, col: PIEDRA[Math.floor(r() * 4)], uv: 1.6 });
    }
    if (r() < 0.3) { const d = P[i].m - 0.1 + r() * 0.5, x = P[i].x + N[i].x * k * d, z = P[i].z + N[i].z * k * d; if (libre(x, z, 0.4)) canas(t, x, z, r); }
  }
  for (let k = 0; k < 11; k++) { const e = P[n - 1], a = Math.atan2(e.z - P[n - 2].z, e.x - P[n - 2].x) + (k - 5) * 0.42 + r() * 0.2, d = CHARCA + 0.1 + r() * 0.5; canas(t, e.x + Math.cos(a) * d, e.z + Math.sin(a) * d, r); }
  nacimiento(t, P, N, y, A, choque, canal);
  A.pasos.forEach((q, i) => puente(t, plano, A, q, y, i, choque, madera && !q.muro, C, api));
}

// La lámina de agua: baja con el cauce y sus uv corren río abajo
function agua(t, ctx, P, N, y, fuera) {
  const n = P.length, M = 8, pos = [], uv = [], prof = [], orilla = [], rapido = [], idx = []; let s = 0;
  const filas = P.map((p, i) => ({ x: p.x, z: p.z, y: y[i], m: p.m, n: N[i], i }));
  const alarga = (a, b, d) => { const l = Math.hypot(a.x - b.x, a.z - b.z) || 1; return Object.assign({}, a, { x: a.x + (a.x - b.x) / l * d, z: a.z + (a.z - b.z) / l * d }); };
  filas.unshift(alarga(filas[0], filas[1], P[0].m)); const u = filas[n]; for (let k = 1; k <= 3; k++) { const d = (CHARCA + fuera) * k / 3; filas.push(Object.assign(alarga(u, filas[n - 1], d), { m: Math.sqrt(Math.max(0.2, 1 - (k / 3) ** 2)) * u.m })); }
  filas.forEach((f, i) => {
    const g = filas[Math.max(0, i - 1)], h = filas[Math.min(filas.length - 1, i + 1)], paso = Math.hypot(f.x - g.x, f.z - g.z), cae = (g.y - h.y) / (Math.hypot(h.x - g.x, h.z - g.z) || 1), W = f.m + fuera; s += paso;
    for (let k = 0; k <= M; k++) {
      const w = (k / M * 2 - 1) * W, x = f.x + f.n.x * w, z = f.z + f.n.z * w, p = f.y - t.altura(x, z);
      pos.push(x, f.y, z); uv.push(w / 4, s / 4); prof.push(p); rapido.push(lim((cae - 0.02) * 9, 0, 1.1)); orilla.push(fuera > 1 ? p * 2.4 : f.m + 0.3 - Math.abs(w)); // orilla: metros hasta tierra seca
      if (i && k < M) { const a = (i - 1) * (M + 1) + k, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
  });
  const cruz = (pos[idx[1] * 3 + 2] - pos[idx[0] * 3 + 2]) * (pos[idx[2] * 3] - pos[idx[0] * 3]) - (pos[idx[1] * 3] - pos[idx[0] * 3]) * (pos[idx[2] * 3 + 2] - pos[idx[0] * 3 + 2]);
  if (cruz < 0) for (let k = 0; k < idx.length; k += 3) { const q = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = q; }
  const g = new t.T.BufferGeometry(), F = (l, m) => new t.T.Float32BufferAttribute(l, m);
  g.setAttribute('position', F(pos, 3)); g.setAttribute('uv', F(uv, 2)); g.setAttribute('aProf', F(prof, 1)); g.setAttribute('aOrilla', F(orilla, 1)); g.setAttribute('aRapido', F(rapido, 1)); g.setIndex(idx); g.computeVertexNormals();
  const m = new t.T.Mesh(g, ctx.arroyo.material || t.mats.agua); m.renderOrder = 2; m.receiveShadow = true; m.name = 'arroyo-agua'; m.userData.compartido = true; ctx.sueltas.push(m);
}

// Un tramo del muro del canal: la cara de piedra en talud, el bordillo y el paseo de losas de arriba
function muro(t, P, N, y, i, k, A, libre, choque) {
  const alto = (p, m, w, u) => t.altura(p.x + m.x * k * w, p.z + m.z * k * w) + u, a = P[i], b = P[i + 1], na = N[i], nb = N[i + 1], mitad = { x: (a.x + b.x) / 2 + na.x * k * (a.m + 1), z: (a.z + b.z) / 2 + na.z * k * (a.m + 1) };
  if (!libre(mitad.x, mitad.z)) return;
  const e = Math.min(2.6, A.celda), W = q => q.m + A.orilla, ya = Math.max(alto(a, na, W(a) + e, 0.05), y[i] + 0.45), yb = Math.max(alto(b, nb, W(b) + e, 0.05), y[i + 1] + 0.45), p = [], nn = [], idx = [];
  const pt = (q, m, w, h) => [q.x + m.x * k * w, h, q.z + m.z * k * w], T = 0.75; // de la línea del agua al borde, casi a plomo
  const cara = [pt(a, na, a.m - 0.05, y[i] - 1.35), pt(b, nb, b.m - 0.05, y[i + 1] - 1.35), pt(b, nb, b.m + T, yb), pt(a, na, a.m + T, ya)], c = [-na.x * k * 0.8, 0.6, -na.z * k * 0.8];
  const l = t.lote('piedra', a.x, a.z, 1), v0 = l.p.length / 3, L = Math.hypot(b.x - a.x, b.z - a.z); cara.forEach((q, j) => { l.p.push(...q); l.n.push(...c); l.u.push((i * 2.5 + (j === 1 || j === 2 ? L : 0)) / 1.8, q[1] / 1.8); const w = j < 2 ? 0.55 : 0.95; l.c.push(w, w, w); });
  if (k < 0) l.i.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); else l.i.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2); // que se vea desde el agua
  const rot = Math.atan2(-(b.z - a.z), b.x - a.x), w0 = T, w1 = A.orilla + e * 0.9, d = (a.m + b.m) / 2 + (w0 + w1) / 2, x = (a.x + b.x) / 2 + na.x * k * d, z = (a.z + b.z) / 2 + na.z * k * d, ym = (ya + yb) / 2, rz = Math.atan2(yb - ya, L);
  const s = t.sitio(x, z, rot, { y: 0, grande: 1 }), lado = (s.sin * na.x + s.cos * na.z) * k > 0 ? -1 : 1; // hacia el agua
  s.caja('piedra', L + 0.16, 0.5, w1 - w0, 0, ym - 0.25, 0, { rz, uv: 2.2 }).caja('trim', L + 0.14, 0.26, 0.42, 0, ym + 0.07, lado * ((w1 - w0) / 2 - 0.16), { rz, uv: 1.6, var: 0.12 });
  choque({ type: 'obb', cx: x, cz: z, ux: s.cos, uz: -s.sin, hu: L / 2 + 0.05, hv: (w1 - w0) / 2, yMinLocal: ym - 0.5, yMaxLocal: ym, transitable: true, superficie: 'piedra' });
}

function canas(t, x, z, r) {
  const y = t.altura(x, z) - 0.05, p = [], nn = [], idx = [], col = VERDE[Math.floor(r() * 4)], n = 7 + Math.floor(r() * 5);
  for (let k = 0; k < n; k++) {
    const a = r() * 6.28, d = r() * 0.32, h = 0.7 + r() * 0.75, g = 0.025 + r() * 0.02, i = r() * 6.28, o = 0.1 + r() * 0.35, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, c = Math.cos(i), s = Math.sin(i), b = p.length / 3;
    p.push(bx - s * g, y, bz + c * g, bx + s * g, y, bz - c * g, bx + c * o * 0.4 + s * g * 0.8, y + h * 0.62, bz + s * o * 0.4 - c * g * 0.8, bx + c * o * 0.4 - s * g * 0.8, y + h * 0.62, bz + s * o * 0.4 + c * g * 0.8, bx + c * o, y + h, bz + s * o); for (let q = 0; q < 5; q++) nn.push(c * 0.3, 0.9, s * 0.3);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 3, b + 2, b + 4);
  }
  t.malla('mies', x, z, p, idx, col, nn);
}

// De dónde sale el agua: un arca de piedra con su arco, medio metida en la tierra
function nacimiento(t, P, N, y, A, choque, canal) {
  const a = P[0], b = P[1], rot = Math.atan2(b.x - a.x, b.z - a.z), s = t.sitio(a.x, a.z, rot, { y: 0, grande: 1 }), W = (a.m + A.orilla) * 2 + 0.6, F = a.m + A.orilla + Math.min(2.6, A.celda) * 0.5, base = y[0] - 1.5;
  const m = s.mundo(0, -F - 0.6), top = Math.max(t.altura(m.x, m.z), t.altura(s.mundo(W / 2 + 1.5, 0).x, s.mundo(W / 2 + 1.5, 0).z), y[0] + 1.2) + 0.7, H = top - base;
  arco(t, s, { L: W, H, g: 0.7, ancho: Math.min(2.6, W - 1.8), alto: Math.min(H - 0.7, y[0] + 1.25 - base), y: base, z: 0.35, tipo: 'medio', mat: 'piedra', uv: 2.4, dovelas: false });
  s.caja('piedra', W, H, F, 0, top - H / 2, -F / 2 - 0.1, { uv: 2.4 }).caja('color', W - 1.4, 2.6, 0.1, 0, y[0] + 0.1, -0.03, { col: '#14110e' });
  s.tejado(F + 1.2, W + 0.7, 1.1, top, 'tejado', { g: 0.14 }); // el largo del tejado va con el fondo
  s.caja('trim', W + 0.24, 0.2, 0.95, 0, top - 0.02, 0.36, { uv: 1.8 }).caja('trim', 0.7, 0.55, 0.16, 0, y[0] + 1.65, 0.74, { uv: 1.6 });
  const c = s.mundo(0, -F / 2 + 0.3); choque({ type: 'obb', cx: c.x, cz: c.z, ux: s.cos, uz: -s.sin, hu: W / 2, hv: F / 2 + 0.4, yMinLocal: base, yMaxLocal: top + 0.6, wall: true });
}

// Un puente: el paso es tierra firme (aquí van sus dos caras con el arco, los pretiles y las losas de los lados)
function puente(t, plano, A, q, ys, orden, choque, madera, C, api) {
  const cx = (q.a.x + q.b.x) / 2, cz = (q.a.z + q.b.z) / 2, L = Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z) + 0.5, e = enCauce(A, cx, cz), agua = ys[e.i] + (ys[e.i + 1] - ys[e.i]) * e.t, fondo = agua - hondoDe(A) - 0.6;
  const suelo = (u, w) => t.altura(cx + q.dx * u - q.dz * w, cz + q.dz * u + q.dx * w);
  for (const k of [-1, 1]) {
    const borde = Math.max(0, q.medio + 0.35 - Math.min(2.6, A.celda)), // el firme del puente empieza donde el terreno ya podría hundirse
      X = u => ({ x: cx + q.dx * u - q.dz * k * q.m, z: cz + q.dz * u + q.dx * k * q.m }), c = X(0), rot = Math.atan2(-q.dz * k, q.dx * k), s = t.sitio(c.x, c.z, rot, { y: 0, grande: 1 }), sg = (s.cos * q.dx - s.sin * q.dz) > 0 ? 1 : -1;
    const T = 4, Y = []; for (let i = 0; i <= T; i++) Y.push(suelo((i / T - 0.5) * L, 0)); const top = Math.max(...Y), H = top - fondo + 0.04, w = Math.min(L - 1.7, 2 * e.m + 0.9);
    // la cara, con su arco y el hueco oscuro detrás
    if (madera) {
      s.caja('madera', L, 0.34, 0.3, 0, top - 0.12, 0, { uv: 1.6 }); for (const u of [-w / 2 - 0.15, w / 2 + 0.15]) s.caja('madera', 0.32, H, 0.32, u, top - H / 2, 0, { uv: 1.6 }); for (const u of [-1, 1]) { const l = (L - w) / 2; s.caja('madera', l, H - 0.2, 0.14, u * (w + l) / 2, top - H / 2 - 0.1, -0.05, { uv: 1.6 }); }
    } else {
      arco(t, s, { L, H, g: 0.55, ancho: w, alto: Math.max(0.9, H - 0.34), y: fondo, tipo: 'medio', mat: 'piedra', uv: 2.4, dovelas: false });
      const r = w / 2, h = Math.min(Math.max(0.9, H - 0.34) - 0.5, r), y0 = fondo + Math.max(0.9, H - 0.34) - h, D = 13; // dovelas
      for (let i = 0; i < D; i++) { const a = Math.PI * (i + 0.5) / D, x = Math.cos(a) * r, y = y0 + Math.sin(a) * h, nx = Math.cos(a) / r, ny = Math.sin(a) / h, g = Math.atan2(ny, nx); s.caja('trim', 0.42, Math.PI * (r + h) / 2 / D + 0.05, 0.14, x + Math.cos(g) * 0.17, y + Math.sin(g) * 0.17, 0.27, { rz: g, uv: 1.4, var: 0.22 }); }
    }
    s.caja('color', w + 0.3, H - 0.2, 0.06, 0, top - H / 2 - 0.12, -0.42, { col: '#14110e' });
    if (q.muro) for (let i = 1; i < 7; i++) s.caja('hierro', 0.07, H - 0.3, 0.07, -w / 2 + w * i / 7, top - H / 2 - 0.1, -0.1);
    // losas entre la calle y la cara
    const an = q.m - borde + 0.25;
    for (let i = 0; i < T; i++) {
      const u = ((i + 0.5) / T - 0.5) * L, y = (Y[i] + Y[i + 1]) / 2 + 0.05, g = Math.atan2(Y[i + 1] - Y[i], L / T) * sg, x = u * sg;
      s.caja(madera ? 'madera' : 'piedra', L / T + 0.03, 0.6, an, x, y - 0.3, -an / 2 + 0.25, { rz: g, uv: 2 });
      const m = s.mundo(x, -an / 2 + 0.25); choque({ type: 'obb', cx: m.x, cz: m.z, ux: s.cos, uz: -s.sin, hu: L / T / 2, hv: an / 2, yMinLocal: y - 0.6, yMaxLocal: y, transitable: true, superficie: madera ? 'madera' : 'piedra' });
    }
    if (q.muro) continue;
    // pretil algo más alto en el centro, y sus pilares
    const yEn = x => { const u = lim(x * sg / L + 0.5, 0, 1) * T, i = Math.min(T - 1, Math.floor(u)); return Y[i] + (Y[i + 1] - Y[i]) * (u - i); }, pilar = (x, h) => { const y = yEn(x); if (madera) s.caja('madera', 0.24, h + 0.4, 0.24, x, y + h / 2 - 0.1, 0, { uv: 1.4 }).caja('madera', 0.34, 0.08, 0.34, x, y + h + 0.12, 0); else { s.caja('piedra', 0.62, h + 0.4, 0.66, x, y + h / 2 - 0.2, 0, { uv: 1.8 }).caja('trim', 0.76, 0.14, 0.8, x, y + h + 0.06, 0, { uv: 1.4 }); if (orden % 2 === 0) s.bola('trim', 0.27, x, y + h + 0.36, 0, { det: 2, uv: 1.4 }); } };
    // donde otra calle sale del puente (un cruce sobre el agua), el pretil se abre
    const pisa = x => { const m = s.mundo(x, 0); return [-0.5, 0, 0.5].some(d => plano.rejilla.en(m.x + q.dx * d, m.z + q.dz * d) === 1) || A.pasos.some(o => o !== q && enPaso(o, m.x, m.z, 0.45) < 0); };
    for (const u of [-1, 1]) if (!pisa(u * (L / 2 - 0.3))) pilar(u * (L / 2 - 0.3), 1.05);
    const n = Math.max(6, Math.round(L / 1.6)), l = (L - 1) / n; for (let i = 0; i < n; i++) {
      const x = -L / 2 + 0.5 + l * (i + 0.5), h = 0.78 + 0.26 * Math.sin(Math.PI * (i + 0.5) / n), y = yEn(x); if (pisa(x) || pisa(x - l / 2) || pisa(x + l / 2)) continue;
      { const m = s.mundo(x, 0); choque({ type: 'obb', cx: m.x, cz: m.z, ux: s.cos, uz: -s.sin, hu: l / 2 + (i % (n - 1) ? 0 : 0.25), hv: 0.28, yMinLocal: fondo, yMaxLocal: top + 0.95, wall: true }); }
      if (madera) { s.caja('madera', l + 0.02, 0.12, 0.14, x, y + h + 0.06, 0).caja('madera', l + 0.02, 0.09, 0.09, x, y + h * 0.5, 0); if (i) s.caja('madera', 0.13, h + 0.2, 0.13, x - l / 2, y + h / 2, 0); }
      else s.caja('piedra', l + 0.02, h + 0.3, 0.42, x, y + h / 2 - 0.15, 0, { uv: 2 }).caja('trim', l + 0.03, 0.13, 0.56, x, y + h + 0.05, 0, { uv: 1.6 });
    }
  }
}
