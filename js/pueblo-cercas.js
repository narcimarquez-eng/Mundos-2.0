/**
 * Cercas y setos de los pueblos con trazado «villa»: estacas, mimbre, troncos, piedra seca, tapia encalada y verja; setos
 * recortados, altos y silvestres, lavandas y rosales, con sus cancelas y sus arcos de entrada.
 *
 * elegirCerca / elegirSeto deciden (solo datos) según el estilo del pueblo y lo que tenga la casa; levantarCerca,
 * levantarSeto, cancela y arcoFlorido escriben en el Taller de js/pueblo-piezas.js. Todo sigue la cuesta: la altura del
 * suelo se mira en cada poste.
 *
 * Las hojas son tarjetas con recorte (material `cHoja`, un dibujo para todo el pueblo) sobre un cuerpo oscuro: dos
 * triángulos por mata de hojas. `hojas` las reparte por cualquier superficie (también hace las enredaderas).
 */
const PI = Math.PI;
const CERCAS = { // [humildes, corrientes, ricas]
  european: [['mimbre', 'troncos'], ['estacas', 'mimbre', 'piedra', 'estacas'], ['piedra', 'verja', 'estacas']],
  andaluz: [['mimbre', 'piedra'], ['encalada', 'encalada', 'piedra'], ['encalada', 'verja']],
  l2_fantasy: [['estacas', 'troncos'], ['estacas', 'piedra'], ['verja', 'piedra']],
  frontier: [['troncos', 'mimbre'], ['troncos', 'estacas'], ['estacas', 'troncos']],
  elven: [['mimbre', 'estacas'], ['mimbre', 'estacas', 'piedra'], ['verja', 'piedra']],
  dwarven: [['piedra', 'troncos'], ['piedra'], ['verja', 'piedra']],
  fortified: [['troncos', 'piedra'], ['piedra', 'estacas'], ['verja', 'piedra']],
  trade: [['mimbre', 'estacas'], ['estacas', 'encalada', 'piedra'], ['encalada', 'verja']]
};
const PINTURA = ['#e8e2d3', '#7f9a86', '#6f8aa0', '#a8624a', '#b9a06a'], MADERA = ['#8d7355', '#a58a66', '#77614a', '#9a8f80'];
const VERDES = { recortado: ['#4f7a34', '#5b863c', '#41692f'], alto: ['#3c6030', '#4a7038'], silvestre: ['#5f8a3e', '#6f9444', '#4f7a38'], lavanda: ['#7f927a', '#8a9c82'], rosal: ['#46702f', '#527c38'] };
const FLORES = ['#d6405f', '#f0a0b8', '#f4eee2', '#e8b840', '#c9356a', '#e0703a'];

export function elegirCerca(estilo, rico, r) {
  const l = (CERCAS[estilo] || CERCAS.european)[rico < 0.3 ? 0 : rico < 0.68 ? 1 : 2], tipo = l[Math.floor(r() * l.length)];
  const pintada = tipo === 'estacas' && rico > 0.35 && r() < 0.6;
  return { tipo, col: pintada ? PINTURA[Math.floor(r() * PINTURA.length)] : MADERA[Math.floor(r() * MADERA.length)], alto: tipo === 'encalada' ? 1.15 + r() * 0.35 : 0.95 + r() * 0.2, pico: r() < 0.6 };
}
export function elegirSeto(estilo, rico, r) {
  const q = r(), calido = estilo === 'andaluz';
  const tipo = rico > 0.55 ? (q < 0.45 ? 'recortado' : q < 0.65 ? 'alto' : q < 0.85 ? 'rosal' : 'lavanda') : q < 0.4 ? 'silvestre' : q < 0.62 ? 'rosal' : q < 0.8 ? 'lavanda' : 'recortado';
  const t = calido && tipo === 'recortado' && q < 0.3 ? 'lavanda' : tipo, v = VERDES[t];
  return { tipo: t, col: v[Math.floor(r() * v.length)], flor: t === 'lavanda' ? '#8f74c4' : FLORES[Math.floor(r() * FLORES.length)], florece: t === 'rosal' || t === 'lavanda' || (t === 'silvestre' && r() < 0.65), bolas: t === 'recortado' && r() < 0.5 };
}

const azar = (x, z) => { let s = (Math.imul(Math.round(x * 53), 73856093) ^ Math.imul(Math.round(z * 53), 19349663)) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Un tramo de cerca entre p y q ({ x, z }, coordenadas del pueblo). */
export function levantarCerca(t, p, q, e) {
  const L = Math.hypot(q.x - p.x, q.z - p.z), rot = Math.atan2(-(q.z - p.z), q.x - p.x), r = azar(p.x + q.x, p.z + q.z);
  const s = t.sitio(p.x, p.z, rot, { grande: e.tipo === 'estacas' || e.tipo === 'mimbre' ? 0 : 2 }), y = x => s.suelo(x, 0), H = e.alto, col = e.col;
  const poste = (x, h, g = 0.12) => s.caja('cMadera', g, h + 0.35, g, x, y(x) + h / 2 - 0.17, 0, { col, ry: (r() - 0.5) * 0.2, rz: (r() - 0.5) * 0.05 });
  const nP = Math.max(1, Math.round(L / 2.1));
  if (e.tipo === 'estacas') {
    for (let k = 0; k <= nP; k++) poste(L * k / nP, H + 0.02);
    for (let k = 0; k < nP; k++) { const a = L * k / nP, b = L * (k + 1) / nP; for (const h of [0.26, 0.74]) s.barra('cMadera', [a, y(a) + H * h, -0.05], [b, y(b) + H * h, -0.05], 0.07, { col }); }
    const n = Math.round(L / 0.19); for (let k = 0; k < n; k++) { const x = (k + 0.5) * L / n, h = H * (0.93 + r() * 0.1), f = 0.94 + r() * 0.12; s.pieza(e.pico ? 'estaca' : 'caja', 'cMadera', 0.115, h, 0.03, x, y(x) + h / 2 + 0.05, 0.01, { col, rz: (r() - 0.5) * 0.05, uv: 1.1 * f }); }
  } else if (e.tipo === 'mimbre') { // varas tejidas entre estacas
    const n = Math.max(2, Math.round(L / 0.5)), f = 6;
    for (let k = 0; k <= n; k++) { const x = L * k / n, h = H * (1 + r() * 0.12); s.pieza('tubo:5:80', 'cMadera', 0.04, h + 0.3, 0.04, x, y(x) + h / 2 - 0.12, 0, { col: '#7d6448', rz: (r() - 0.5) * 0.06 }); }
    for (let j = 0; j < f; j++) for (let k = 0; k < n; k++) { const a = L * k / n, b = L * (k + 1) / n, w = (j + k) % 2 ? 0.055 : -0.055, h = 0.08 + (H - 0.12) * (j + 0.5) / f; s.barra('cMadera', [a, y(a) + h, w * 0.3], [(a + b) / 2, (y(a) + y(b)) / 2 + h, w], (H - 0.1) / f * 0.92, { col: (j * 5 + k * 3) % 4 ? '#a98a60' : '#8c7050' }).barra('cMadera', [(a + b) / 2, (y(a) + y(b)) / 2 + h, w], [b, y(b) + h, w * 0.3], (H - 0.1) / f * 0.92, { col: (j * 5 + k * 3) % 4 ? '#a98a60' : '#8c7050' }); }
  } else if (e.tipo === 'troncos') {
    for (let k = 0; k <= nP; k++) { const x = L * k / nP; s.pieza('tubo:7:88', 'cMadera', 0.1, H + 0.5, 0.1, x, y(x) + H / 2 - 0.12, 0, { col, rz: (r() - 0.5) * 0.07 }); }
    for (let k = 0; k < nP; k++) { const a = L * k / nP - 0.12, b = L * (k + 1) / nP + 0.12; for (const h of [0.38, 0.82]) s.barra('cMadera', [a, y(a) + H * h + (r() - 0.5) * 0.09, 0.09], [b, y(b) + H * h + (r() - 0.5) * 0.09, 0.09], 0.06, { redonda: true, col }); }
  } else if (e.tipo === 'encalada') { // tapia de cal con su albardilla de teja, a escalones en la cuesta
    const n = Math.max(1, Math.round(L / 2.4));
    for (let k = 0; k < n; k++) { const x = L * (k + 0.5) / n, w = L / n + 0.01, a = y(L * k / n), b = y(L * (k + 1) / n), top = Math.max(a, b) + H, base = Math.min(a, b) - 0.3; s.caja('cMuro', w, top - base, 0.28, x, (top + base) / 2, 0, { col: '#f8f4ea', uv: 3.4 }); for (const q2 of [-1, 1]) s.caja('cTeja0', w + 0.02, 0.06, 0.3, x, top + 0.05, q2 * 0.12, { rx: q2 * 0.5, uv: 2.4, col: '#f0dccd' }); }
  } else if (e.tipo === 'verja') { // murete con barrotes
    const n = Math.max(1, Math.round(L / 2.2));
    for (let k = 0; k < n; k++) { const a = L * k / n, b = L * (k + 1) / n, ya = y(a), yb = y(b), m = Math.max(ya, yb) + 0.42, x = (a + b) / 2; s.caja('cPiedra', b - a + 0.01, m - Math.min(ya, yb) + 0.3, 0.3, x, (m + Math.min(ya, yb) - 0.3) / 2, 0, { uv: 2 }).caja('cPiedra', b - a + 0.02, 0.07, 0.38, x, m + 0.03, 0, { col: '#efe8da', uv: 2 });
      const B = Math.round((b - a) / 0.17); for (let j = 1; j < B; j++) s.pieza('caja', 'color', 0.022, 0.72, 0.022, a + (b - a) * j / B, m + 0.42, 0, { col: '#24272a' }); for (const h of [0.14, 0.68]) s.caja('color', b - a, 0.035, 0.035, x, m + h, 0, { col: '#24272a' }); }
    for (let k = 0; k <= n; k++) { const x = L * k / n; if (k % 2 && k < n) continue; s.caja('cPiedra', 0.4, 1.65, 0.4, x, y(x) + 0.55, 0, { uv: 2 }).caja('cPiedra', 0.5, 0.1, 0.5, x, y(x) + 1.42, 0, { col: '#efe8da' }); }
  } else { // piedra seca
    const n = Math.max(1, Math.round(L / 0.85)), h = H * 0.92;
    for (let k = 0; k < n; k++) { const x = L * (k + 0.5) / n, w = L / n + 0.05, a = y(x), v = r(); s.caja('cPiedra', w, h + 0.55, 0.42 + v * 0.05, x, a + (h - 0.55) / 2 + v * 0.05, 0, { rz: Math.atan2(y(L * (k + 1) / n) - y(L * k / n), L / n), uv: 1.9 }); }
    const m = Math.round(L / 0.42); for (let k = 0; k < m; k++) { const x = L * (k + 0.5) / m, v = r(); s.pieza('bola:0', 'cPiedra', 0.25, 0.13 + v * 0.06, 0.24, x, y(x) + h + 0.04, (v - 0.5) * 0.06, { ry: v * 6, uv: 1.4, col: v > 0.5 ? '#ffffff' : '#dcd6ca' }); }
  }
}

/** Reparte n matas de hojas: en(k) → { p: [x,y,z], n: [nx,ny,nz], tam, col, flor } en coordenadas del pueblo. */
export function hojas(t, grande, x, z, n, en) {
  const l = t.lote('cHoja', x, z, grande), c = t._c;
  for (let k = 0; k < n; k++) {
    const h = en(k); if (!h) continue;
    const [nx, ny, nz] = h.n, g = (k * 2.399 + x) % 6.283, T = h.tam / 2;
    // dos ejes perpendiculares a la normal, girados al azar
    let ax = -nz, ay = 0, az = nx, q = Math.hypot(ax, az); if (q < 0.05) { ax = 1; az = 0; q = 1; } ax /= q; az /= q;
    const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, co = Math.cos(g) * T, si = Math.sin(g) * T, b = l.p.length / 3, u0 = h.flor ? 0.5 : 0;
    c.set(h.col); const m = h.luz == null ? 1 : h.luz;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const e = i * co - j * si, f = i * si + j * co;
      l.p.push(h.p[0] + ax * e + bx * f, h.p[1] + ay * e + by * f, h.p[2] + az * e + bz * f); l.n.push(nx, ny, nz); l.u.push(u0 + 0.25 + i * 0.245, 0.5 + j * 0.49); l.c.push(c.r * m, c.g * m, c.b * m);
    }
    l.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
}

const PERFIL = { recortado: [0.95, 0.62], alto: [1.65, 0.7], silvestre: [1.15, 0.95], lavanda: [0.55, 0.62], rosal: [1.0, 0.75] }; // alto y grueso
/** Un tramo de seto entre p y q. */
export function levantarSeto(t, p, q, e) {
  const L = Math.hypot(q.x - p.x, q.z - p.z), rot = Math.atan2(-(q.z - p.z), q.x - p.x), r = azar(p.x + q.x, p.z + q.z), [H, G] = e.medidas || PERFIL[e.tipo];
  const s = t.sitio(p.x, p.z, rot, { grande: 2 }), liso = e.tipo === 'recortado' || e.tipo === 'alto', n = Math.max(1, Math.round(L / 0.7));
  const alto = x => liso ? H : H * (0.82 + 0.2 * Math.sin((x + p.x) * 2.3) + 0.1 * Math.sin((x + p.z) * 5.1)), grueso = x => liso ? G : G * (0.88 + 0.16 * Math.sin((x + p.z) * 3.1));
  const oscuro = '#' + t._c.clone().set(e.col).multiplyScalar(0.85).getHexString();
  // el cuerpo, oscuro, un poco por dentro de las hojas
  for (let k = 0; k < n; k++) {
    const x = L * (k + 0.5) / n, h = alto(x), g = grueso(x), y = s.suelo(x, 0), w = L / n + 0.03;
    if (liso) s.caja('follaje', w, h + 0.2, g - 0.08, x, y + h / 2 - 0.14, 0, { col: oscuro });
    else s.pieza('bola:1', 'follaje', w * 0.72, h * 0.55, g * 0.46, x, y + h * 0.42, 0, { col: oscuro });
  }
  // las hojas: por los dos lados, por arriba y en las puntas
  const c = Math.cos(rot), d = Math.sin(rot), m = s.mundo(L / 2, 0), area = L * (2 * H + G) + 2 * H * G, N = Math.round(area * (liso ? 16 : 12));
  const col = t._c.clone().set(e.col), claro = '#' + col.clone().multiplyScalar(2.5).getHexString(), medio = '#' + col.clone().multiplyScalar(1.8).getHexString();
  hojas(t, 0, m.x, m.z, N, k => {
    const v = r(), x = r() * L, h = alto(x), g = grueso(x) / 2, y0 = s.y + s.suelo(x, 0); let lx = x, ly, lz, nn;
    const u = v * (2 * H + G) ;
    if (u < 2 * H) { const sg = u < H ? 1 : -1, yy = (u % H) / H; ly = yy * h * 0.97 + 0.03; lz = sg * g * (liso ? 1 : Math.sqrt(Math.max(0.12, 1 - Math.pow(yy * 1.05 - 0.35, 2) * 1.6))); nn = [0, 0.3 + yy * 0.3, sg]; }
    else { ly = h; lz = (r() * 2 - 1) * g * (liso ? 1 : 0.6); nn = [0, 1, lz / g * 0.6]; }
    if (r() < 2 * H * G / area) { lx = r() < 0.5 ? 0 : L; nn = [lx ? 1 : -1, 0.3, 0]; lz = (r() * 2 - 1) * g; }
    nn[0] += (r() - 0.5) * 0.7; const q2 = Math.hypot(...nn), flor = e.florece && ly > h * 0.35 && r() < (e.tipo === 'lavanda' ? 0.5 : 0.2);
    return { p: [p.x + lx * c + lz * d, y0 + ly, p.z - lx * d + lz * c], n: [(nn[0] * c + nn[2] * d) / q2, nn[1] / q2, (-nn[0] * d + nn[2] * c) / q2], tam: (flor ? 0.36 : liso ? 0.46 : 0.52) * (0.8 + r() * 0.45), flor, col: flor ? e.flor : r() < 0.5 ? claro : medio, luz: flor ? 1 : 0.62 + 0.42 * Math.min(1, ly / h) };
  });
}

/** Bola de boj a los lados de una entrada */
export function bolaBoj(t, x, z, e) {
  const s = t.sitio(x, z, 0, { grande: 2 }), R = 0.5, y = s.y + 0.62, r = azar(x, z), claro = '#' + t._c.clone().set(e.col).multiplyScalar(2.2).getHexString();
  s.bola('follaje', R * 0.9, 0, 0.6, 0, { det: 1, col: e.col });
  hojas(t, 0, x, z, 34, () => { const a = r() * 2 * PI, u = r() * 1.7 - 0.7, q = Math.sqrt(1 - Math.min(1, u * u)), n = [Math.cos(a) * q, u, Math.sin(a) * q]; return { p: [x + n[0] * R, y + n[1] * R, z + n[2] * R], n, tam: 0.34, col: claro, luz: 0.8 + u * 0.25 }; });
}

/** La entrada de una cerca, con las hojas abiertas hacia dentro. s: { x, z, rot }: la cerca corre por x y la calle está en +z. */
export function cancela(t, s0, ancho, e) {
  const s = t.sitio(s0.x, s0.z, s0.rot), W = ancho / 2, H = e.alto, piedra = e.tipo === 'encalada' || e.tipo === 'verja' || e.tipo === 'piedra', dos = ancho > 2.3;
  for (const k of [-1, 1]) { const y = s.suelo(k * W, 0); if (piedra) s.caja(e.tipo === 'encalada' ? 'cMuro' : 'cPiedra', 0.42, H + 0.75, 0.42, k * W, y + (H + 0.15) / 2, 0, { col: e.tipo === 'encalada' ? '#f8f4ea' : '#ffffff', uv: 2 }).caja('cPiedra', 0.52, 0.1, 0.52, k * W, y + H + 0.5, 0, { col: '#efe8da' }); else s.caja('cMadera', 0.17, H + 0.65, 0.17, k * W, y + (H + 0.05) / 2, 0, { col: e.col }); }
  for (const k of dos ? [-1, 1] : [-1]) {
    const w = (dos ? ancho / 2 : ancho) - 0.28, y = s.suelo(k * W, -0.4), h = s.otro(k * (W - 0.12), -0.02, k * 1.25 + (k > 0 ? PI : 0), { y: s.y + y }), hierro = e.tipo === 'verja', col = hierro ? '#24272a' : piedra ? '#7d5c3f' : e.col;
    if (hierro) { const n = Math.round(w / 0.14); for (let j = 0; j <= n; j++) h.caja('color', 0.025, H, 0.025, w * j / n, H / 2 + 0.1, 0, { col }); for (const q of [0.16, H]) h.caja('color', w, 0.04, 0.04, w / 2, q, 0, { col }); }
    else { const n = Math.round(w / 0.16); for (let j = 0; j < n; j++) h.pieza('estaca', 'cMadera', 0.13, H * 0.92, 0.03, w * (j + 0.5) / n, H * 0.46 + 0.1, 0, { col, uv: 1.1 }); for (const q of [0.25, 0.75]) h.caja('cMadera', w, 0.09, 0.04, w / 2, H * q + 0.08, -0.03, { col }); h.barra('cMadera', [0.05, H * 0.27, -0.035], [w - 0.05, H * 0.8, -0.035], 0.07, { col }); }
  }
}

/** Arco de madera con rosas sobre una entrada */
export function arcoFlorido(t, s0, ancho, e) {
  const s = t.sitio(s0.x, s0.z, s0.rot), W = ancho / 2, r = azar(s0.x, s0.z), y0 = Math.max(s.suelo(-W, 0), s.suelo(W, 0)), R = W, yA = 1.75, prof = 0.3, col = '#8d7355';
  for (const z of [-prof, prof]) { for (const k of [-1, 1]) { const y = s.suelo(k * W, z); s.caja('cMadera', 0.08, yA + y0 - y + 0.3, 0.08, k * W, (yA + y0 + y - 0.3) / 2, z, { col }); } for (let k = 0; k < 6; k++) { const a = PI * k / 6, b = PI * (k + 1) / 6; s.barra('cMadera', [Math.cos(a) * R, y0 + yA + Math.sin(a) * R * 0.75, z], [Math.cos(b) * R, y0 + yA + Math.sin(b) * R * 0.75, z], 0.07, { col }); } }
  for (let k = 0; k <= 10; k++) { const a = PI * k / 10; s.caja('cMadera', 0.05, 0.05, prof * 2, Math.cos(a) * R, y0 + yA + Math.sin(a) * R * 0.75, 0, { col }); }
  const claro = '#' + t._c.clone().set(e.col).multiplyScalar(2.1).getHexString();
  hojas(t, 0, s0.x, s0.z, 120, k => {
    const u = r(), z = (r() * 2 - 1) * (prof + 0.08), lado = r() < 0.5 ? -1 : 1; let x, y, n;
    if (u < 0.45) { x = lado * (R + (r() - 0.3) * 0.12); y = r() * yA; n = [lado, 0.3, z]; } else { const a = r() * PI, k2 = 1 + r() * 0.12; x = Math.cos(a) * R * k2; y = yA + Math.sin(a) * R * 0.75 * k2; n = [Math.cos(a), Math.sin(a) + 0.2, z]; }
    const q = Math.hypot(...n), flor = r() < 0.3, m = s.mundo(x, z);
    return { p: [m.x, s.y + y0 + y, m.z], n: [(n[0] * s.cos + n[2] * s.sin) / q, n[1] / q, (-n[0] * s.sin + n[2] * s.cos) / q], tam: flor ? 0.3 : 0.36, flor, col: flor ? e.flor : claro, luz: flor ? 1 : 0.7 + r() * 0.3 };
  });
}

/** Dibujo de las hojas (izquierda) y de las flores (derecha), en blanco: el tono lo pone cada mata. */
export function materialHojas(THREE) {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ vertexColors: true });
  const N = 128, c = document.createElement('canvas'); c.width = N * 2; c.height = N;
  const x = c.getContext('2d'), r = azar(3.7, 9.1);
  // fondo del mismo tono, transparente: así los bordes no salen negros al reducir la imagen
  const hoja = (cx, cy, l, a, v) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(-l * 0.1, -l * 0.62, l, 0); x.quadraticCurveTo(-l * 0.1, l * 0.62, -l, 0); x.fill(); x.strokeStyle = `rgba(${v * 0.7 | 0},${v * 0.75 | 0},${v * 0.6 | 0},.8)`; x.lineWidth = 1; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l * 0.8, 0); x.stroke(); x.restore(); };
  for (let k = 0; k < 95; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 50, v = 120 + k * 1.35 | 0; hoja(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 8 + r() * 5, a + (r() - 0.5) * 2, v); }
  for (let k = 0; k < 15; k++) { const a = k * 2.4, d = 8 + Math.sqrt(k / 15) * 42, cx = 192 + Math.cos(a) * d, cy = 64 + Math.sin(a) * d, R = 7 + r() * 4; for (let p = 0; p < 5; p++) { const b = p * 1.2566 + k; x.fillStyle = `rgb(${225 + p * 6},${225 + p * 6},${225 + p * 6})`; x.beginPath(); x.arc(cx + Math.cos(b) * R * 0.55, cy + Math.sin(b) * R * 0.55, R * 0.55, 0, 7); x.fill(); } x.fillStyle = '#b9a65a'; x.beginPath(); x.arc(cx, cy, R * 0.24, 0, 7); x.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85 });
}
