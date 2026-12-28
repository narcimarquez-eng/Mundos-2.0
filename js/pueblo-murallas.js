/**
 * Murallas de los pueblos con trazado «villa» (cfg.muralla): lienzos, torres, puertas, escaleras, puentes del foso y su
 * agua. El contorno, las puertas y el foso los decide js/pueblo-defensas.js; aquí solo se levantan, con el Taller de
 * js/pueblo-piezas.js (todo se funde por material y parcela).
 *
 * Una muralla nueva: una entrada en MUROS, su nombre en MURALLAS (js/pueblo-defensas.js) y en OPCIONES_PUEBLO
 * (js/escenario-core.js). El castillo (js/pueblo-castillo.js) usa las mismas piezas: lienzo, torre y arco.
 *
 * Alturas en metros relativas al centro del pueblo, como this.getTerrainHeight.
 */
import { enCastillo, verticesDe, FOSO } from './pueblo-defensas.js';

/**
 * alto: del suelo al adarve; grueso; almena: recta | piramide | golondrina | punta | escalon; planta de las torres:
 * redonda | cuadrada; techo: cono | piramide | cadalso (galería de madera) | llano; arco: medio | herradura | ojival | dintel;
 * teja: true cubre con las tejas del pueblo; perfil: la foto de cada material (assets/texturas/pbr). Sin perfil, la piedra del bioma.
 */
export const MUROS = {
  sillares: { alto: 6.4, grueso: 2.8, almena: 'recta', planta: 'redonda', techo: 'cono', arco: 'medio', uv: 3.2, talud: true },
  mamposteria: { alto: 5.8, grueso: 2.6, almena: 'recta', planta: 'redonda', techo: 'cadalso', arco: 'ojival', uv: 2.6, talud: true, teja: true, perfil: { wallPbr: 'stone_wall', wallTint: '#cdc6ba', trimPbr: 'sandstone_blocks_05', trimTint: '#cfc4b0' } },
  tapial: { alto: 6, grueso: 2.6, almena: 'piramide', planta: 'cuadrada', techo: 'llano', arco: 'herradura', uv: 3.4, bandas: true, teja: true, perfil: { wallPbr: 'plastered_wall', wallTint: '#e6c39c', trimPbr: 'sandstone_blocks_05', trimTint: '#e2c79c', mossMix: 0.2, baseColor: [0.5, 0.36, 0.22] } },
  empalizada: { alto: 3.1, grueso: 1.6, madera: true, planta: 'cuadrada', techo: 'piramide', arco: 'dintel', uv: 2.6, perfil: { oakPbr: 'weathered_brown_planks', wallPbr: 'rustic_stone_wall_02', wallTint: '#d6cfc2', roofPbr: 'weathered_brown_planks', roofTint: '#e0cdb4' } },
  marmol: { alto: 7, grueso: 2.6, almena: 'punta', planta: 'redonda', techo: 'aguja', arco: 'ojival', uv: 3.6, esbelta: true, perfil: { wallPbr: 'stone_tile_wall', wallTint: '#f6f1e4', trimPbr: 'plastered_wall', trimTint: '#fff8e6', roofPbr: 'roof_slates_02', roofTint: '#6f97d0', roughness: 0.74, mossMix: 0.22 } },
  ciclopea: { alto: 6.2, grueso: 3.6, almena: 'escalon', planta: 'cuadrada', techo: 'llano', arco: 'dintel', uv: 5, talud: true, maciza: true, perfil: { wallPbr: 'medieval_blocks_05', wallTint: '#8b9099', trimPbr: 'stone_wall', trimTint: '#7c7a78', roofTint: '#4a4d52' } },
  ladrillo: { alto: 6.4, grueso: 2.6, almena: 'golondrina', planta: 'cuadrada', techo: 'piramide', arco: 'medio', uv: 2.2, talud: true, teja: true, perfil: { wallPbr: 'castle_brick_02_red', wallTint: '#f6dccb', trimPbr: 'sandstone_blocks_05', trimTint: '#e0d0b4' } }
};
/** La piedra del castillo en cada estilo, si el pueblo no tiene una de estas murallas */
export const MURO_CASTILLO = { andaluz: 'tapial', european: 'mamposteria', l2_fantasy: 'marmol', frontier: 'mamposteria', fortified: 'sillares', trade: 'ladrillo', dwarven: 'ciclopea', elven: 'marmol' };

/** Materiales para el Taller: mMuro, mTrim, mTeja, mMadera, mHierro, mOscuro. mTono es cómo se ensucia el pie de los muros. */
export function materialesMuro(fabrica, id, bioma, tejas) {
  const e = MUROS[id] || MUROS.sillares, m = fabrica.obtenerMateriales(bioma, Object.assign({ id, oakPbr: 'wood_planks', oakTint: '#ffffff' }, e.perfil));
  return { mMuro: m.matStoneWall, mTrim: m.matStoneTrim, mTeja: e.teja && tejas || m.matSlateRoof, mMadera: m.matOakWood, mHierro: m.matForgedIron, mOscuro: m.matSlitDark, mTono: { tono: m.profile.baseColor, mezcla: m.profile.mossMix } };
}

const PI = Math.PI, TAU = PI * 2;
const ruido = (x, z) => { const q = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return q - Math.floor(q); };
const LEÑO = ['#fff0da', '#e8d3b4', '#fff8ea', '#d9c09c'];

/** Altura del suelo más baja y más alta alrededor de un punto */
export function suelos(t, x, z, r) {
  let a = t.altura(x, z), b = a;
  for (let k = 0; k < 8; k++) { const y = t.altura(x + Math.cos(k * PI / 4) * r, z + Math.sin(k * PI / 4) * r); if (y < a) a = y; if (y > b) b = y; }
  return { min: a, max: b };
}

/** Una almena sobre la altura y: s es un sitio con x a lo largo del muro */
function almena(s, tipo, x, y, z, w, g, mat = 'mMuro') {
  const h = 0.86;
  if (tipo === 'punta') return s.pieza('estaca', mat, w, h * 1.35, g, x, y + h * 0.67, z, { uv: 3 });
  s.caja(mat, w, h, g, x, y + h / 2, z, { uv: 3 });
  if (tipo === 'piramide') s.pieza('tubo:4:0', mat, w * 0.74, 0.5, g * 0.78, x, y + h + 0.24, z, { ry: PI / 4, uv: 3 });
  else if (tipo === 'golondrina') { for (const k of [-1, 1]) s.caja(mat, w * 0.36, 0.52, g, x + k * w * 0.3, y + h + 0.16, z, { rz: -k * 0.42, uv: 3 }); }
  else if (tipo === 'escalon') s.caja('mTrim', w * 0.55, 0.38, g * 0.8, x, y + h + 0.18, z, { uv: 3 });
  else s.caja('mTrim', w + 0.1, 0.12, g + 0.12, x, y + h + 0.05, z, { uv: 3 });
  return s;
}

/** Curva de un arco de radio r y `alto` de clave, de izquierda a derecha: { pts: [[x, y]…], imp } (imp: dónde arranca) */
function curvaArco(tipo, r, alto) {
  const pts = [], N = 14;
  if (tipo === 'dintel') return { pts: [[-r, alto], [r, alto]], imp: alto };
  if (tipo === 'herradura') { const R = r * 1.1, c = Math.max(R, alto - R); for (let k = 0; k <= N; k++) { const a = PI + 0.44 - (PI + 0.88) * k / N; pts.push([Math.cos(a) * R, c + Math.sin(a) * R]); } return { pts, imp: pts[0][1] }; }
  const h = Math.min(alto - 0.5, tipo === 'ojival' ? r * 1.35 : r), imp = alto - h;
  for (let k = 0; k <= N; k++) {
    if (tipo === 'ojival') { const u = Math.abs(k / N * 2 - 1), v = 1 - u; pts.push([(k < N / 2 ? -1 : 1) * r * (1 - v * v), imp + 2 * v * (1 - v) * h * 0.72 + v * v * h]); } // dos ramas que se juntan en punta
    else { const a = PI - PI * k / N; pts.push([Math.cos(a) * r, imp + Math.sin(a) * h]); }
  }
  return { pts, imp };
}

/** Muro de L × H (la base a la altura 0) y fondo g con un hueco en arco de `ancho` × `alto`; dovelas alrededor. */
export function arco(t, s, o) {
  const T = t.T, { L, H, g, ancho, alto, tipo } = o, r = ancho / 2, f = new T.Shape(), { pts, imp } = curvaArco(tipo, r, alto);
  [[-L / 2, 0], [-r, 0], [-r, imp], ...pts, [r, imp], [r, 0], [L / 2, 0], [L / 2, H], [-L / 2, H]].forEach((p, k, l) => { if (!k) f.moveTo(p[0], p[1]); else if (Math.hypot(p[0] - l[k - 1][0], p[1] - l[k - 1][1]) > 1e-4) f.lineTo(p[0], p[1]); });
  f.closePath();
  const G = new T.ExtrudeGeometry(f, { depth: g, bevelEnabled: false }); G.translate(0, 0, -g / 2);
  t.solido(o.mat || 'mMuro', G, s, { y: o.y || 0, x: o.x || 0, z: o.z || 0, uv: o.uv || 3, col: o.col });
  if (o.dovelas === false || tipo === 'dintel') return imp;
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, ay] = pts[k], [bx, by] = pts[k + 1], l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l, clara = !(o.rayas && k % 2);
    for (const cara of [1, -1]) s.caja('mTrim', l * 1.12, 0.44, 0.16, (o.x || 0) + (ax + bx) / 2 + nx * 0.18, (o.y || 0) + (ay + by) / 2 + ny * 0.18, (o.z || 0) + cara * (g / 2 + 0.03), { rz: Math.atan2(by - ay, bx - ax), uv: 2.4, col: clara ? (k % 2 ? '#fff4e0' : '#efe6d4') : '#b5533a' });
  }
  return imp;
}

/**
 * Lienzo de muralla entre a y b ({ x, z, y }: y es la altura del adarve), con la cara de fuera hacia n. El adarve va por
 * tramos llanos para poder andar por él. o: { grueso, choque(c) }.
 */
export function lienzo(t, a, b, n, e, o = {}) {
  let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz); if (L < 0.6) return;
  if (dx * n.z - dz * n.x < 0) { [a, b] = [b, a]; dx = -dx; dz = -dz; }
  const rot = Math.atan2(n.x, n.z), g = o.grueso || e.grueso, tramos = Math.max(1, Math.ceil(L / 4.4), Math.ceil(Math.abs(b.y - a.y) / 0.32)), l = L / tramos, ux = dx / L, uz = dz / L;
  for (let k = 0; k < tramos; k++) {
    const u = (k + 0.5) / tramos, x = a.x + dx * u, z = a.z + dz * u, y = a.y + (b.y - a.y) * u;
    const s = t.sitio(x, z, rot, { y: 0, grande: 1 }), w = l + 0.02; let piso = Infinity;
    for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, 0.5]) piso = Math.min(piso, t.altura(x + ux * l * i + n.x * g * j, z + uz * l * i + n.z * g * j));
    const base = piso - 1, h = y - base;
    if (e.madera) { empalizada(s, w, y, base, k + Math.round(a.x)); }
    else {
      s.caja('mMuro', w, h, g, 0, base + h / 2, 0, { uv: e.uv });
      if (e.talud) s.pieza('talud:40', 'mMuro', w, 1.9 + 1, 0.9, 0, base + 1.45, g / 2 + 0.44, { uv: e.uv });
      if (e.bandas) for (const q of [0.34, 0.67]) s.caja('mTrim', w, 0.26, g + 0.12, 0, piso + (y - piso) * q, 0, { uv: 2.4 });
      s.caja('mTrim', w, 0.24, 0.34, 0, y - 0.16, g / 2 + 0.06, { uv: 2.4 });
      s.caja('mMuro', w, 0.95, 0.46, 0, y + 0.47, g / 2 - 0.16, { uv: e.uv });
      const m = Math.max(1, Math.round(l / (e.maciza ? 2.2 : 1.55))), p = l / m;
      for (let q = 0; q < m; q++) almena(s, e.almena, -l / 2 + p * (q + 0.5), y + 0.94, g / 2 - 0.16, p * 0.58, 0.46);
      if (k % 2 && y - piso > 4) s.caja('mOscuro', 0.13, 1.15, 0.08, 0, y - 2.3, g / 2 + (0.01), {}).caja('mTrim', 0.42, 0.14, 0.12, 0, y - 1.66, g / 2 + 0.03, { uv: 2 });
      if (e.esbelta && k % 2 === 0) s.caja('mTrim', 0.7, y - piso + 0.8, 0.44, 0, (y + piso) / 2 - 0.4, g / 2 + 0.2, { uv: 2.6 });
    }
    if (o.choque) {
      const c = (desp, hv, y0, y1, mas) => o.choque(Object.assign({ type: 'obb', cx: x + n.x * desp, cz: z + n.z * desp, ux: Math.cos(rot), uz: -Math.sin(rot), hu: l / 2 + 0.05, hv, yMinLocal: y0, yMaxLocal: y1, wall: true }, mas));
      c(0, g / 2, base, y, { transitable: true, superficie: e.madera ? 'madera' : 'piedra' });
      c(g / 2 - 0.1, e.madera ? 0.3 : 0.32, y - 0.5, y + 1.75);
    }
  }
}

// Troncos clavados y acabados en punta, con un adarve de tablas por dentro
function empalizada(s, w, y, base, q) {
  const n = Math.max(1, Math.round(w / 0.46)), p = w / n;
  for (let k = 0; k < n; k++) {
    const x = -w / 2 + p * (k + 0.5), r = ruido(s.x + x, s.z + k), top = y + 1.25 + r * 0.45, col = LEÑO[(k + q & 3)];
    s.tubo('mMadera', p * 0.56, top - base, x, (top + base) / 2, 0.55, { n: 6, col, uv: 1.8 }).tubo('mMadera', p * 0.56, 0.5, x, top + 0.24, 0.55, { n: 6, r2: 0.05, col: '#c9a878' });
  }
  for (const h of [0.6, 0]) s.caja('mMadera', w, 0.2, 0.18, 0, y + h - 0.2, 0.24, { col: '#a88560' });
  s.caja('mMadera', w, 0.1, 1.15, 0, y - 0.05, -0.25, { col: '#ecc79a', uv: 1.6 });
  s.caja('mMadera', 0.2, y - base, 0.2, -w / 2 + 0.2, (y + base) / 2, -0.7, { col: '#a88560' }).barra('mMadera', [-w / 2 + 0.2, y - 1.5, -0.7], [-w / 2 + 0.2, y - 0.1, 0.3], 0.14, { col: '#a88560' });
}

/**
 * Torre maciza de radio r desde el suelo hasta y (el piso de su corona). o: { planta, techo, rot, choque, min }.
 */
export function torre(t, x, z, r, y, e, o = {}) {
  const planta = o.planta || e.planta, techo = o.techo || e.techo, q = suelos(t, x, z, r), base = Math.min(q.min, o.min == null ? q.min : o.min) - 1.2, s = t.sitio(x, z, o.rot || 0, { y: 0, grande: 1 }), H = y - base, uv = { uv: e.uv };
  if (e.madera) torreMadera(s, r, y, base);
  else if (planta === 'redonda') {
    s.tubo('mMuro', r, H, 0, base + H / 2, 0, { n: 16, r2: e.esbelta ? 0.9 : 0.96, uv: e.uv });
    if (e.talud) s.tubo('mMuro', r + 0.7, 2.8, 0, base + 1.4, 0, { n: 16, r2: r / (r + 0.7), uv: e.uv });
    const R = r + 0.34;
    s.tubo('mTrim', r * 0.95, 0.7, 0, y - 0.35, 0, { n: 16, r2: R / (r * 0.95), uv: 2.6 }).tubo('mTrim', r + 0.12, 0.22, 0, y - H * 0.0 - 3.1, 0, { n: 16, uv: 2.4 });
    if (techo === 'cadalso') cadalso(s, R, y, true);
    else {
      s.tubo('mMuro', R, 1, 0, y + 0.5, 0, { n: 16, uv: e.uv });
      const m = Math.max(6, Math.round(R * TAU / 1.75));
      if (techo === 'llano') for (let k = 0; k < m; k++) { const a = k / m * TAU, c = s.otro(Math.sin(a) * (R - 0.2), Math.cos(a) * (R - 0.2), a, { y: 0 }); almena(c, e.almena, 0, y + 0.98, 0, 0.92, 0.42); }
      else {
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; s.caja('mMuro', 0.8, 1.3, 0.5, Math.sin(a) * (R - 0.28), y + 1.6, Math.cos(a) * (R - 0.28), { ry: a, uv: 3 }); }
        s.tubo('mOscuro', R * 0.72, 1.2, 0, y + 1.55, 0, { n: 12 });
        cubierta(s, R + 0.42, y + 2.2, techo === 'aguja' ? r * 3.1 : r * 1.75, 16);
      }
    }
    if (e.esbelta) for (const h of [0.45, 0.72]) s.aro('mTrim', r * 0.97, 0, base + H * h, 0, { rx: PI / 2, n: 18, g: 5 });
    ranuras(s, r * (e.esbelta ? 0.94 : 0.985), y, q.max, true);
  } else {
    const w = r * 2, W = w + 0.6;
    s.caja('mMuro', w, H, w, 0, base + H / 2, 0, uv);
    if (e.talud) for (let k = 0; k < 4; k++) { const c = s.otro(0, 0, k * PI / 2, { y: 0 }); c.pieza('talud:30', 'mMuro', w + 1.2, 2.9, 0.8, 0, base + 1.45, r + 0.4, uv); }
    if (e.bandas) for (const k of [0.36, 0.68]) s.caja('mTrim', w + 0.12, 0.3, w + 0.12, 0, q.max + (y - q.max) * k, 0, { uv: 2.4 });
    if (e.maciza) for (const i of [-1, 1]) for (const j of [-1, 1]) s.caja('mTrim', 0.9, H - 0.5, 0.9, i * (r - 0.25), base + H / 2, j * (r - 0.25), { uv: 3 });
    if (techo === 'cadalso') cadalso(s, r + 0.3, y, false);
    else {
      for (let k = 0; k < 4; k++) { const c = s.otro(0, 0, k * PI / 2, { y: 0 }), m = Math.round(w / 1.05); for (let j = 0; j <= m; j++) c.caja('mTrim', 0.3, 0.5, 0.42, -w / 2 + 0.15 + (w - 0.3) * j / m, y - 0.25, r + 0.12, { uv: 2 }); }
      s.caja('mMuro', W, 1, W, 0, y + 0.5, 0, uv);
      const m = Math.max(2, Math.round(W / 1.75)), p = W / m, alto = techo === 'piramide';
      for (let k = 0; k < 4; k++) { const c = s.otro(0, 0, k * PI / 2, { y: 0 }); for (let j = 0; j < m; j++) if (alto) c.caja('mMuro', p * 0.5, 1.25, 0.46, -W / 2 + p * (j + (j === 0 ? 0.25 : j === m - 1 ? 0.75 : 0.5)), y + 1.6, W / 2 - 0.23, { uv: 3 }); else almena(c, e.almena, -W / 2 + p * (j + 0.5), y + 0.98, W / 2 - 0.23, p * 0.6, 0.46); }
      if (alto) { s.caja('mOscuro', W * 0.72, 1.2, W * 0.72, 0, y + 1.55, 0); cubierta(s, W / 2 + 0.45, y + 2.2, r * 1.25, 4); }
    }
    ranuras(s, r, y, q.max, false);
  }
  if (o.choque) o.choque(planta === 'redonda' ? { type: 'circle', x, z, r, h: y + 1.8 - t.altura(x, z), wall: true } : { type: 'obb', cx: x, cz: z, ux: Math.cos(o.rot || 0), uz: -Math.sin(o.rot || 0), hu: r, hv: r, yMinLocal: base, yMaxLocal: y + 1.8, wall: true });
  if (o.bandera) bandera(s, 0, y + (techo === 'llano' ? 1 : 2.2 + (techo === 'aguja' ? r * 3.1 : techo === 'cadalso' ? r * 1.2 + 0.4 : planta === 'redonda' ? r * 1.75 : r * 1.25)), 0, o.bandera);
  return s;
}
function ranuras(s, r, y, suelo, redonda) {
  const n = redonda ? 6 : 4;
  for (let k = 0; k < n; k++) { const a = k / n * TAU; for (let h = y - 2, j = 0; h > suelo + 2 && j < 3; h -= 3.4, j++) s.caja('mOscuro', 0.15, 1.1, 0.12, Math.sin(a) * r, h, Math.cos(a) * r, { ry: a }); }
}
/** Tejado de cono (n lados) o de pirámide (n = 4), con su remate */
export function cubierta(s, r, y, h, n) {
  const k = n === 4 ? Math.SQRT2 : 1;
  s.pieza('tubo:' + n + ':0', 'mTeja', r * k, h, r * k, 0, y + h / 2, 0, { ry: n === 4 ? PI / 4 : 0, uv: 2.4 });
  s.tubo('mMadera', r * 0.98 * k, 0.14, 0, y + 0.01, 0, { n, ry: n === 4 ? PI / 4 : 0, col: '#a88560' });
  s.tubo('mHierro', 0.07, 0.9, 0, y + h + 0.3, 0, { n: 5, r2: 0.2 }).bola('mHierro', 0.15, 0, y + h + 0.1, 0, { det: 1 });
}
// Galería de madera que vuela sobre la corona de una torre, con su tejado
function cadalso(s, r, y, redonda) {
  const n = redonda ? 12 : 4, R = r + 0.75, k = redonda ? 1 : Math.SQRT2, g = redonda ? {} : { ry: PI / 4 };
  s.tubo('mMadera', R * k, 0.16, 0, y, 0, Object.assign({ n, col: '#bd976c' }, g)).tubo('mMadera', R * 0.97 * k, 1.15, 0, y + 0.62, 0, Object.assign({ n, col: '#dcb284', uv: 1.4 }, g));
  s.tubo('mOscuro', R * 0.86 * k, 0.8, 0, y + 1.55, 0, Object.assign({ n }, g));
  const m = redonda ? 12 : 16;
  for (let i = 0; i < m; i++) {
    const a = (i + 0.5) / m * TAU, d = redonda ? R * 0.94 : R * 0.95 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), x = Math.sin(a) * d, z = Math.cos(a) * d;
    s.caja('mMadera', 0.16, 0.95, 0.16, x, y + 1.62, z, { ry: a, col: '#a88560' }).barra('mMadera', [x * 0.76, y - 1, z * 0.76], [x, y, z], 0.13, { col: '#a88560' });
  }
  cubierta(s, R + 0.45, y + 2.05, r * 1.2, redonda ? 12 : 4);
}
function torreMadera(s, r, y, base) {
  const h = y + 2.4;
  for (const i of [-1, 1]) for (const j of [-1, 1]) s.barra('mMadera', [i * r, base, j * r], [i * r * 0.86, h + 1.9, j * r * 0.86], 0.3, { col: '#a88560', redonda: true });
  for (let k = 0; k < 4; k++) {
    const c = s.otro(0, 0, k * PI / 2, { y: 0 });
    for (let q = base + 1.2; q < h - 1; q += 2.4) c.barra('mMadera', [-r, q, r * 0.95], [r, q + 2.1, r * 0.95], 0.13, { col: '#c39c70' }).barra('mMadera', [r, q, r * 0.95], [-r, q + 2.1, r * 0.95], 0.13, { col: '#c39c70' });
    c.caja('mMadera', r * 2, 1, 0.1, 0, h + 0.5, r * 0.95, { col: '#dcb284', uv: 1.4 });
  }
  s.caja('mMadera', r * 2.1, 0.14, r * 2.1, 0, h, 0, { col: '#ecc79a', uv: 1.6 }); cubierta(s, r + 0.55, h + 1.95, r * 0.95, 4);
}
export function bandera(s, x, y, z, col) {
  s.tubo('mHierro', 0.05, 2.6, x, y + 1.3, z, { n: 5 });
  const q = s.otro(x, z, 0.6 - s.rot, { y: 0 }); // todas ondean hacia el mismo lado
  for (let k = 0; k < 3; k++) q.caja('color', 0.5, 0.9 - k * 0.12, 0.03, 0.28 + k * 0.46, y + 2.05 - k * 0.03, Math.sin(k * 1.9) * 0.1, { ry: 0.32 * (k % 2 ? 1 : -1), col });
}
/** Un farol colgado del muro; se enciende con las ventanas del pueblo */
export function farol(s, x, y, z) { s.caja('mHierro', 0.07, 0.07, 0.5, x, y + 0.34, z - 0.22).caja('brillo', 0.2, 0.3, 0.2, x, y, z).caja('mHierro', 0.27, 0.07, 0.27, x, y + 0.19, z).caja('mHierro', 0.27, 0.05, 0.27, x, y - 0.17, z); }

export const ANCHO_ESCALERA = 1.9;
/**
 * Escalera de piedra (o de madera) pegada a la cara de dentro de un muro: sube del suelo a la altura y, empezando en el
 * punto p y avanzando en la dirección (dx, dz), con el muro del lado n. Devuelve los metros que ocupa.
 */
export function escalera(t, p, dx, dz, n, y, choque, madera) {
  const y0 = t.altura(p.x, p.z), N = Math.max(1, Math.ceil((y - y0) / 0.3)), hue = 0.44, rot = Math.atan2(dx, dz), an = ANCHO_ESCALERA, mat = madera ? 'mMadera' : 'mTrim';
  for (let k = 0; k < N; k++) {
    const d = (k + 0.5) * hue, x = p.x + dx * d, z = p.z + dz * d, s = t.sitio(x, z, rot, { y: 0, grande: 1 }), top = y0 + (y - y0) * (k + 1) / N, base = madera ? top - 0.12 : t.altura(x, z) - 0.6;
    s.caja(mat, an, top - base, hue + 0.02, 0, (top + base) / 2, 0, { uv: 2.2, col: madera ? '#ecc79a' : '#ffffff' });
    if (madera && k % 5 === 4) for (const i of [-0.85, 0.85]) s.caja('mMadera', 0.14, top - t.altura(x, z) + 0.3, 0.14, i, (top + t.altura(x, z)) / 2 - 0.2, 0, { col: '#a88560' });
  }
  if (choque) {
    // se pisa una rampa lisa (así la suben también los que se guían solos); debajo, cuatro bloques que no dejan atravesarla de lado
    const L = N * hue, caja = (d, l, ancho, mas) => choque(Object.assign({ type: 'obb', cx: p.x + dx * d, cz: p.z + dz * d, ux: Math.cos(rot), uz: -Math.sin(rot), hu: ancho / 2, hv: l / 2, wall: true, superficie: madera ? 'madera' : 'piedra' }, mas));
    caja(L / 2, L, an, { yMinLocal: y0, yMaxLocal: y, rampa: true, transitable: true });
    for (let k = 1; k < 5; k++) { const top = y0 + (y - y0) * k / 5 - 0.05; if (top - y0 > 0.65) caja(L * (k + 0.5) / 5, L / 5, an - 0.1, { yMinLocal: y0 - 0.6, yMaxLocal: top }); }
  }
  return N * hue;
}

/**
 * Puerta en un muro: hueco con arco entre dos torres, rastrillo, hojas de madera, faroles y pendones. (x, z) es el centro del
 * hueco, n la cara de fuera, y la altura del adarve. Devuelve { mitad }: lo que ocupa a cada lado.
 */
export function puerta(t, x, z, n, e, o) {
  const rot = Math.atan2(n.x, n.z), s = t.sitio(x, z, rot, { y: 0, grande: 1 }), w = o.ancho, g = (o.grueso || e.grueso) + 0.5, q = suelos(t, x, z, w / 2 + 0.3), pie = q.max, L = w + 1.2, rT = o.rTorre || 2.5;
  const alto = Math.min(e.madera ? 3.9 : 4.6, o.y - pie - 0.75), base = q.min - 0.8, H = o.y - base;
  if (e.madera) {
    for (const k of [-1, 1]) s.tubo('mMadera', 0.34, o.y + 1.6 - base, k * (w / 2 + 0.3), (o.y + 1.6 + base) / 2, 0.2, { n: 8, col: '#c39c70' });
    for (const h of [0, 0.42]) s.tubo('mMadera', 0.25, L + 1.2, 0, pie + alto + 0.3 + h, 0.2 + h * 0.4, { n: 7, rz: PI / 2, col: '#d6ab7b' });
    s.caja('mMadera', L, 0.12, 2, 0, o.y - 0.06, 0, { col: '#ecc79a', uv: 1.6 }).caja('mMadera', L, 1.1, 0.12, 0, o.y + 0.55, 0.9, { col: '#dcb284', uv: 1.4 });
  } else {
    arco(t, s, { L, H, g, ancho: w, alto: pie - base + alto, y: base, tipo: e.arco, uv: e.uv, rayas: e.bandas });
    if (e.arco === 'dintel') { s.caja('mTrim', w + 1.1, 0.75, g + 0.24, 0, pie + alto + 0.36, 0, { uv: 3 }); for (const k of [-1, 1]) s.caja('mTrim', 0.7, alto, g + 0.24, k * (w / 2 + 0.2), pie + alto / 2, 0, { uv: 3 }); }
    if (e.bandas) s.caja('mTrim', w + 1.1, 0.24, 0.12, 0, Math.min(o.y - 0.5, pie + alto + 0.55), g / 2 + 0.06, { uv: 2.2 }); // alfiz
    // matacán sobre el hueco
    const m = Math.max(3, Math.round(L / 1.1)); for (let k = 0; k <= m; k++) s.caja('mTrim', 0.3, 0.6, 0.62, -L / 2 + L * k / m, o.y - 0.26, g / 2 + 0.24, { uv: 2 });
    s.caja('mMuro', L, 1.2, 0.46, 0, o.y + 0.62, g / 2 + 0.34, { uv: e.uv }).caja('mTrim', L, 0.16, g + 0.5, 0, o.y - 0.06, 0.24, { uv: 2.4 });
    const a = Math.max(2, Math.round(L / 1.6)), p = L / a; for (let k = 0; k < a; k++) almena(s, e.almena, -L / 2 + p * (k + 0.5), o.y + 1.2, g / 2 + 0.34, p * 0.58, 0.46);
    // rastrillo a medio subir
    const top = pie + alto - 0.1, y0 = pie + alto * 0.7; for (let k = 0; k <= Math.round(w / 0.5); k++) { const u = -w / 2 + 0.12 + (w - 0.24) * k / Math.round(w / 0.5); s.caja('mHierro', 0.07, top - y0 + 0.2, 0.07, u, (top + y0) / 2, g / 2 - 0.5); }
    for (const h of [y0 + 0.2, (y0 + top) / 2]) s.caja('mHierro', w - 0.1, 0.07, 0.06, 0, h, g / 2 - 0.5);
  }
  for (const k of [-1, 1]) { // hojas abiertas hacia dentro
    const hw = w / 2 - 0.12, h = Math.min(alto * 0.72, 3.3), c = s.otro(k * (w / 2 - 0.08), -g / 2 + 0.1, k * 1.45, { y: 0 });
    c.caja('mMadera', hw, h, 0.14, -k * hw / 2, pie + h / 2 + 0.05, 0, { col: '#e6b988', uv: 1.5 });
    for (const q2 of [0.22, 0.78]) c.caja('mHierro', hw * 0.96, 0.12, 0.18, -k * hw / 2, pie + h * q2, 0);
    farol(s, k * (w / 2 + 0.42), pie + 2.7, g / 2 + 0.62);
    if (!e.madera && o.color) { const ph = Math.min(3, o.y - pie - 2.6); if (ph > 1) s.caja('color', 0.9, ph, 0.05, k * (w / 2 + rT + 0.6), o.y - 0.9 - ph / 2, g / 2 - 0.7 + rT + 0.12, { col: o.color }).caja('mHierro', 1.1, 0.07, 0.07, k * (w / 2 + rT + 0.6), o.y - 0.88, g / 2 - 0.7 + rT + 0.14); }
    const dT = w / 2 + 0.6 + rT - 0.1, px = k * dT, pz = (o.grueso || e.grueso) / 2 - 0.6 + (o.sale == null ? rT * 0.35 : o.sale), P = s.mundo(px, pz);
    torre(t, P.x, P.z, rT, o.y + (e.madera ? -0.6 : 2.1), e, { rot, choque: o.choque, bandera: o.color });
  }
  if (o.choque) {
    const cs = Math.cos(rot), sn = Math.sin(rot), c = (u, hu, y0, y1, mas) => o.choque(Object.assign({ type: 'obb', cx: x + u * cs, cz: z - u * sn, ux: cs, uz: -sn, hu, hv: g / 2, yMinLocal: y0, yMaxLocal: y1, wall: true }, mas));
    for (const k of [-1, 1]) c(k * (w / 2 + 0.32), 0.32, base, o.y - 0.1);
    c(0, L / 2, pie + alto + 0.05, o.y, { transitable: true, superficie: e.madera ? 'madera' : 'piedra' });
    o.choque({ type: 'obb', cx: x + n.x * (g / 2 + 0.3), cz: z + n.z * (g / 2 + 0.3), ux: cs, uz: -sn, hu: L / 2, hv: 0.3, yMinLocal: o.y - 0.4, yMaxLocal: o.y + 2, wall: true });
  }
  return { mitad: w / 2 + 0.6 + rT * 2 - 0.3 };
}

/** Levanta la muralla del plano: torres en los quiebros, lienzos, puertas con escalera y, si hay foso, puentes y agua. */
export function levantarMuralla(t, plano, ctx, choque) {
  const M = plano.muralla, id = ctx.muro || 'sillares', e = MUROS[id] || MUROS.sillares, C = plano.castillo, n = M.tramos.length, color = ctx.color || '#b8352c', T = M.tramos;
  const muestras = T.map(q => Array.from({ length: 9 }, (_, k) => { const x = q.a.x + (q.b.x - q.a.x) * k / 8, z = q.a.z + (q.b.z - q.a.z) * k / 8; return Math.max(t.altura(x, z), t.altura(x - q.nx * 1.5, z - q.nz * 1.5)); }));
  // El adarve sube y baja con el terreno, de torre a torre: Y[i] es su altura en el quiebro entre el tramo i y el siguiente
  const Y = T.map(q => t.altura(q.b.x, q.b.z) + e.alto);
  for (let v = 0; v < 3; v++) for (let i = 0; i < n; i++) { const a = (i + n - 1) % n; let falta = 0; muestras[i].forEach((y, k) => { falta = Math.max(falta, y + e.alto - 0.9 - (Y[a] + (Y[i] - Y[a]) * k / 8)); }); Y[a] += falta; Y[i] += falta; }
  // partes del lienzo que quedan fuera del castillo: muere contra sus muros
  const fuera = (A, B) => { if (!C) return [[0, 1]]; const out = []; let a = null; for (let k = 0; k <= 200; k++) { const u = k / 200, d = enCastillo(C, A.x + (B.x - A.x) * u, A.z + (B.z - A.z) * u, -2.4); if (!d && a == null) a = u; if ((d || k === 200) && a != null) { if (u - a > 0.01) out.push([a, u]); a = null; } } return out; };
  const min = plano.muralla.foso ? -FOSO.hondo - FOSO.bajo : 0, rT = e.esbelta ? 2.7 : e.maciza ? 3.4 : e.madera ? 1.7 : 3;
  const torres = [], ponTorre = (x, z, nx, nz, y, techo) => { // por fuera del muro, para que el adarve pase por detrás
    const d = e.madera ? 0 : rT - 0.3, px = x + nx * d, pz = z + nz * d; if (enCastillo(C, px, pz, rT + 0.5)) return;
    if (e.madera) { torre(t, x + nx * 0.4, z + nz * 0.4, rT, y, e, { rot: Math.atan2(nx, nz) }); choque({ type: 'circle', x: x + nx * 1.9, z: z + nz * 1.9, r: 0.5, h: 8, wall: true }); } else torre(t, px, pz, rT, y + (e.esbelta ? 3.4 : 2.2), e, { rot: Math.atan2(nx, nz), choque, techo, min: t.altura(x, z) + min, bandera: techo !== 'llano' && torres.length % 3 === 0 ? color : null });
    torres.push({ x: px, z: pz });
  };
  T.forEach((q, i) => {
    const j = (i + 1) % n, nx = q.nx + T[j].nx, nz = q.nz + T[j].nz, l = Math.hypot(nx, nz) || 1, llano = e.techo === 'llano' || (!e.esbelta && !e.madera && e.techo !== 'cadalso' && i % 2 === 1);
    ponTorre(q.b.x, q.b.z, nx / l, nz / l, Y[i], llano ? 'llano' : e.techo);
  });
  T.forEach((q, i) => {
    const a = (i + n - 1) % n, y = s => Y[a] + (Y[i] - Y[a]) * s / q.L, P = s => ({ x: q.a.x + q.ux * s, z: q.a.z + q.uz * s, y: y(s) }), nn = { x: q.nx, z: q.nz }, cortes = [], o = { choque };
    M.puertas.filter(p => p.lado === i).sort((p, r) => p.s - r.s).forEach(p => {
      const w = Math.max(5.2, p.width + 1), pie = suelos(t, p.x, p.z, w / 2).max, yy = Math.max(y(p.s), pie + (e.madera ? 4.4 : 5.6)), c = puerta(t, p.x, p.z, nn, e, { ancho: w, y: yy, choque, color, rTorre: e.madera ? 1.3 : 2.5 });
      cortes.push({ s: p.s, m: w / 2 + 0.6, y: yy });
      // una escalera junto a cada puerta, por dentro
      const lados = [1, -1].map(k => { const s0 = p.s + k * (c.mitad + 0.6), hasta = k > 0 ? q.L - s0 : s0, N = Math.ceil((y(s0) - t.altura(p.x, p.z)) / 0.3) * 0.44; return { k, s0, N, vale: hasta > N + 2.5 && !enCastillo(C, P(s0 + k * N).x, P(s0 + k * N).z, 3) }; }).filter(k => k.vale);
      if (lados.length) { const { k, s0, N } = lados[0], d = (e.grueso + ANCHO_ESCALERA) / 2 + 0.01, b = P(s0); escalera(t, { x: b.x - q.nx * d, z: b.z - q.nz * d }, q.ux * k, q.uz * k, nn, y(s0 + k * N) - 0.02, choque, e.madera); }
    });
    // el adarve a la altura de la puerta puede quedar más alto que el del lienzo: se sube con él poco a poco
    let s = 0, ya = Y[a]; const fin = cortes.concat({ s: q.L, m: 0, y: Y[i], fin: true });
    fin.forEach(c => {
      const b = c.s - c.m, A = P(s), B = P(b); A.y = ya; B.y = c.y;
      const L = b - s, largo = Math.max(1, Math.round(L / 34)); // en un lienzo largo, torres intermedias
      fuera(A, B).forEach(([u, v]) => { const E = k => ({ x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, y: A.y + (B.y - A.y) * k }); lienzo(t, E(u), E(v), nn, e, o); });
      for (let k = 1; k < largo && !e.madera; k++) { const u = k / largo, x = A.x + (B.x - A.x) * u, z = A.z + (B.z - A.z) * u; ponTorre(x, z, q.nx, q.nz, A.y + (B.y - A.y) * u, 'llano'); }
      s = c.s + c.m; ya = c.y;
    });
  });
  if (M.foso) levantarFoso(t, plano, ctx, choque, e);
}

// Puentes de piedra sobre el foso (el paso es tierra firme: aquí van sus pretiles y sus arcos) y el agua de cada lado
function levantarFoso(t, plano, ctx, choque, e) {
  const M = plano.muralla, f = M.foso, agua = ctx.foso && ctx.foso.agua, mat = e.madera ? 'mMadera' : 'mTrim';
  M.puertas.forEach((p, i) => {
    const q = f.pasos[i], l = M.lados[p.lado], d0 = f.dentro[p.lado].h - l.h - 0.4, d1 = f.fuera[p.lado].h - l.h + 0.6, L = d1 - d0, rot = Math.atan2(l.nx, l.nz), tx = Math.cos(rot), tz = -Math.sin(rot);
    for (const k of [-1, 1]) {
      const m = q.m + 0.05, x = p.x + l.nx * (d0 + d1) / 2 + tx * k * m, z = p.z + l.nz * (d0 + d1) / 2 + tz * k * m, y0 = Math.max(t.altura(p.x + l.nx * d0, p.z + l.nz * d0), t.altura(p.x + l.nx * d1, p.z + l.nz * d1), t.altura(p.x + l.nx * (d0 + d1) / 2, p.z + l.nz * (d0 + d1) / 2));
      const s = t.sitio(x, z, rot + k * PI / 2, { y: 0, grande: 1 }), hondo = FOSO.hondo + FOSO.bajo + 1.4;
      if (e.madera) { s.caja('mMadera', L, hondo, 0.3, 0, y0 - hondo / 2, 0, { col: '#c39c70', uv: 1.6 }).caja('mMadera', L, 0.14, 0.16, 0, y0 + 0.95, 0, { col: '#d6ab7b' }); for (let j = 0; j <= 5; j++) s.caja('mMadera', 0.16, 1.1, 0.16, -L / 2 + L * j / 5, y0 + 0.5, 0, { col: '#a88560' }); }
      else {
        const n = 2, w = L / n; for (let j = 0; j < n; j++) { const u = -L / 2 + w * (j + 0.5); arco(t, s, { L: w + 0.02, H: hondo + 0.9, g: 0.5, ancho: w * 0.66, alto: hondo - 0.55, y: y0 - hondo, x: u, tipo: 'medio', mat, uv: 2.6, dovelas: false }); s.caja('mOscuro', w * 0.7, hondo - 0.4, 0.05, u, y0 - hondo / 2 - 0.2, -0.2); }
        s.caja('mTrim', L + 0.1, 0.16, 0.66, 0, y0 + 0.96, 0, { uv: 2.2 }).caja('mTrim', 0.7, 1.5, 0.8, -L / 2, y0 + 0.4, 0, { uv: 2.2 }).caja('mTrim', 0.7, 1.5, 0.8, L / 2, y0 + 0.4, 0, { uv: 2.2 });
      }
      choque({ type: 'obb', cx: x, cz: z, ux: Math.cos(s.rot), uz: -Math.sin(s.rot), hu: L / 2, hv: 0.25, yMinLocal: y0 - hondo, yMaxLocal: y0 + 1, wall: true });
    }
  });
  if (!agua) return;
  const n = f.dentro.length, vi = verticesDe(f.dentro), ve = verticesDe(f.fuera), pos = [], uv = [], prof = [], orilla = [], idx = [], A = 10;
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, y = agua[i], N = Math.max(2, Math.ceil(Math.hypot(ve[i].x - ve[a].x, ve[i].z - ve[a].z) / 3)), b = pos.length / 3;
    for (let u = 0; u <= N; u++) for (let v = 0; v <= A; v++) {
      const p = u / N, q = v / A, ix = vi[a].x + (vi[i].x - vi[a].x) * p, iz = vi[a].z + (vi[i].z - vi[a].z) * p, ex = ve[a].x + (ve[i].x - ve[a].x) * p, ez = ve[a].z + (ve[i].z - ve[a].z) * p, x = ix + (ex - ix) * q, z = iz + (ez - iz) * q, h = y - t.altura(x, z);
      pos.push(x, y, z); uv.push(x / 6, z / 6); prof.push(h); orilla.push(Math.max(0, h) * 1.3);
      if (u < N && v < A) { const k = b + u * (A + 1) + v; idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); }
    }
    const j = (i + 1) % n; if (Math.abs(agua[i] - agua[j]) < 0.05) continue; // dos aguas a distinta altura: una presa entre ellas
    const p = vi[i], q = ve[i], L = Math.hypot(q.x - p.x, q.z - p.z), top = Math.max(agua[i], agua[j]) + 0.25, s = t.sitio((p.x + q.x) / 2, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z), { y: 0, grande: 1 }), h = Math.abs(agua[i] - agua[j]) + FOSO.hondo + 1;
    s.caja(mat, 0.9, h, L, 0, top - h / 2, 0, { uv: 2.6 });
  }
  if (!ctx.foso.material) return;
  // que mire hacia arriba
  const cruz = (pos[idx[1] * 3 + 2] - pos[idx[0] * 3 + 2]) * (pos[idx[2] * 3] - pos[idx[0] * 3]) - (pos[idx[1] * 3] - pos[idx[0] * 3]) * (pos[idx[2] * 3 + 2] - pos[idx[0] * 3 + 2]);
  if (cruz < 0) for (let k = 0; k < idx.length; k += 3) { const q = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = q; }
  const g = new t.T.BufferGeometry(), F = (l, m) => new t.T.Float32BufferAttribute(l, m), cero = l => new Float32Array(l.length);
  g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(pos.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', F(uv, 2)); g.setAttribute('aProf', F(prof, 1)); g.setAttribute('aOrilla', F(orilla, 1)); g.setAttribute('aRapido', F(cero(prof), 1)); g.setIndex(idx);
  const m = new t.T.Mesh(g, ctx.foso.material); m.renderOrder = 2; m.receiveShadow = true; m.name = 'foso-agua'; m.userData.compartido = true; ctx.sueltas.push(m);
}
