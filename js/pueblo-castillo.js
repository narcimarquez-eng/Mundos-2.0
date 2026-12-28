/**
 * Castillo o torre señorial de los pueblos con trazado «villa» (cfg.castillo). El sitio y la huella los decide
 * js/pueblo-defensas.js (HUELLA_CASTILLO) y el solar lo llana js/pueblo-terreno.js; aquí se levanta con las piezas de
 * js/pueblo-murallas.js, en la piedra de la muralla del pueblo o en la de su estilo.
 *
 * Coordenadas del castillo: x a la derecha y z hacia la plaza, donde está la puerta.
 */
import { MUROS, lienzo, torre, puerta, escalera, ANCHO_ESCALERA, cubierta, farol, bandera, suelos } from './pueblo-murallas.js';

const PI = Math.PI;

// Ventana con parteluz y luz dentro: se enciende con las del pueblo
function ventanal(s, x, y, z, w = 0.9, h = 1.7) {
  s.caja('mTrim', w + 0.36, h + 0.36, 0.16, x, y, z, { uv: 2.2 }).caja('brillo', w, h, 0.06, x, y, z + 0.09).caja('mTrim', 0.12, h, 0.12, x, y, z + 0.1, { uv: 2 }).caja('mTrim', w, 0.1, 0.12, x, y + h * 0.16, z + 0.1, { uv: 2 });
  s.caja('mTrim', w + 0.6, 0.16, 0.34, x, y - h / 2 - 0.2, z + 0.06, { uv: 2.2 });
}
// Puerta de madera con marco de piedra
function porton(s, x, y, z, w, h) {
  s.caja('mTrim', w + 0.7, h + 0.4, 0.3, x, y + h / 2 + 0.2, z, { uv: 2.4 }).caja('mMadera', w, h, 0.12, x, y + h / 2, z + 0.13, { col: '#e0b07c', uv: 1.4 });
  for (const q of [0.25, 0.75]) s.caja('mHierro', w * 0.94, 0.1, 0.05, x, y + h * q, z + 0.21);
}

/** Torre del homenaje: la más alta, con garitas en las esquinas, ventanales y su puerta. */
function homenaje(t, s, x, z, r, y0, alto, e, ctx, choque) {
  const m = s.mundo(x, z), redonda = e.planta === 'redonda' && e.esbelta, y = y0 + alto;
  torre(t, m.x, m.z, r, y, e, { rot: s.rot, choque, planta: redonda ? 'redonda' : 'cuadrada', techo: e.esbelta ? 'aguja' : e.techo === 'cadalso' ? 'cadalso' : e.techo === 'cono' ? 'piramide' : e.techo, bandera: ctx.color });
  const c = s.otro(x, z, 0, { y: 0 });
  if (!redonda && e.techo !== 'cadalso') for (const i of [-1, 1]) for (const j of [-1, 1]) { // garitas
    const g = c.otro(i * (r + 0.1), j * (r + 0.1), 0, { y: 0 }), q = 1.05;
    g.tubo('mTrim', 0.24, 1.5, 0, y - 2.75, 0, { n: 10, r2: q / 0.24, uv: 2.4 }); // ménsula
    g.tubo('mMuro', q, 4, 0, y - 0.1, 0, { n: 10, uv: e.uv }).tubo('mTrim', q + 0.1, 0.2, 0, y + 1.95, 0, { n: 10, uv: 2.2 });
    for (const a of [0, PI / 2, PI, -PI / 2]) g.caja('mOscuro', 0.14, 0.9, 0.1, Math.sin(a) * q, y + 0.7, Math.cos(a) * q, { ry: a });
    if (e.techo === 'llano') g.tubo('mMuro', q, 0.9, 0, y + 2.4, 0, { n: 10, r2: 0.1, uv: e.uv }); else cubierta(g, q + 0.24, y + 2.05, 2.3, 10);
  }
  for (let h = 6; h < alto - 3.5; h += 4.4) for (let k = 0; k < 4; k++) ventanal(c.otro(0, 0, k * PI / 2, { y: 0 }), 0, y0 + h, r * (redonda ? 0.95 : 1) + 0.02);
  const p = c.otro(0, r, 0, { y: 0 }); porton(p, 0, y0 + 0.5, 0.1, 1.7, 2.9); p.caja('mTrim', 3.2, 0.36, 1.7, 0, y0 + 0.14, 0.95, { uv: 2.4 }).caja('mTrim', 2.6, 0.34, 1, 0, y0 + 0.36, 0.6, { uv: 2.4 });
  for (const k of [-1, 1]) farol(p, k * 1.5, y0 + 2.9, 0.62);
  if (ctx.color) p.caja('color', 1.5, 3.6, 0.05, 0, y0 + alto - 3.6 - (alto > 14 ? 1 : 0), 0.14, { col: ctx.color }).caja('mHierro', 1.8, 0.08, 0.08, 0, y0 + alto - 1.78 - (alto > 14 ? 1 : 0), 0.15);
}

/** Palacio: sala larga con tejado a dos aguas, contrafuertes y ventanales hacia el patio (su frente es +z). */
function palacio(s, w, d, h, y0, e, choque) {
  s.caja('mMuro', w, h + 1.4, d, 0, y0 + h / 2 - 0.7, 0, { uv: e.uv }).caja('mTrim', w + 0.3, 0.3, d + 0.3, 0, y0 + h, 0, { uv: 2.4 }).caja('mTrim', w + 0.24, 0.7, d + 0.24, 0, y0 + 0.2, 0, { uv: 2.6 });
  s.tejado(w + 0.8, d + 1, d * 0.62, y0 + h, 'mTeja'); s.hastiales(w, d, d * 0.62, y0 + h, 'mMuro');
  const n = Math.round(w / 2.6), p = w / n;
  for (let k = 0; k <= n; k++) for (const j of [-1, 1]) s.caja('mTrim', 0.5, h - 0.5, 0.5, -w / 2 + p * k * 0.985 + 0.1, y0 + h / 2 - 0.25, j * (d / 2 + 0.2), { uv: 2.4 });
  for (let k = 0; k < n; k++) { const x = -w / 2 + p * (k + 0.5); if (k === Math.floor(n / 2)) porton(s, x, y0, d / 2 + 0.05, 1.4, 2.4); else ventanal(s, x, y0 + h * 0.56, d / 2 + 0.03, 0.8, 2); }
  choque({ type: 'obb', cx: s.x, cz: s.z, ux: s.cos, uz: -s.sin, hu: w / 2, hv: d / 2 + 0.2, yMinLocal: y0 - 1, yMaxLocal: y0 + h + 2, wall: true });
}

export function levantarCastillo(t, plano, ctx, choque) {
  const C = plano.castillo, e0 = MUROS[ctx.muroCastillo] || MUROS.sillares, grande = C.tipo === 'castillo', s = t.sitio(C.x, C.z, C.rot, { y: 0, grande: 1 });
  let y0 = suelos(t, C.puerta.x, C.puerta.z, 1.5).max; for (const i of [-0.6, 0, 0.6]) for (const j of [-0.6, 0, 0.6]) { const m = s.mundo(i * C.hx, j * C.hz); y0 = Math.max(y0, t.altura(m.x, m.z)); }
  const e = grande ? e0 : Object.assign({}, e0, { grueso: 1.7, talud: false }), W = grande ? 11.6 : 6.9, D = grande ? 9.8 : 6.9, H = y0 + (grande ? 7.2 : 4.9), rT = grande ? 2.8 : 1.5;
  const P = (x, z) => Object.assign(s.mundo(x, z), { y: H }), N = (x, z) => ({ x: x * s.cos + z * s.sin, z: -x * s.sin + z * s.cos }), o = { choque };
  // muros y torres de las esquinas
  lienzo(t, P(-W, -D), P(W, -D), N(0, -1), e, o); lienzo(t, P(-W, -D), P(-W, D), N(-1, 0), e, o); lienzo(t, P(W, -D), P(W, D), N(1, 0), e, o);
  const p = P(0, D), c = puerta(t, p.x, p.z, N(0, 1), e, { ancho: grande ? 4.4 : 3.2, y: H + (grande ? 0.4 : 0), choque, color: ctx.color, rTorre: grande ? 2.1 : 1.1 });
  lienzo(t, P(-W, D), P(-(grande ? 2.8 : 2.2), D), N(0, 1), e, o); lienzo(t, P(W, D), P(grande ? 2.8 : 2.2, D), N(0, 1), e, o);
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const m = s.mundo(i * (W + rT * 0.36), j * (D + rT * 0.36)); torre(t, m.x, m.z, rT, H + (grande ? (j < 0 ? 3.6 : 2.2) : 1), e, { rot: s.rot, choque, techo: !grande ? 'llano' : e.techo === 'cadalso' && j > 0 ? 'cono' : e.techo, min: t.altura(m.x, m.z) - (plano.muralla && plano.muralla.foso ? 1.5 : 0) }); }
  // patio empedrado
  s.caja('piedra', W * 2 - 1.5, 0.5, D * 2 - 1.5, 0, y0 - 0.19, 0, { uv: 3 });
  choque({ type: 'obb', cx: C.x, cz: C.z, ux: s.cos, uz: -s.sin, hu: W - 0.75, hv: D - 0.75, yMinLocal: y0 - 0.6, yMaxLocal: y0 + 0.06, transitable: true, superficie: 'piedra', wall: true });
  if (grande) {
    homenaje(t, s, -3, -3.6, e.esbelta ? 3.8 : 4.1, y0, e.esbelta ? 21 : 16.5, e, ctx, choque);
    palacio(s.otro(W - e.grueso / 2 - 2.9, -1.6, -PI / 2, { y: 0 }), 12, 5.2, 5, y0, e, choque);
    const b = P(-(W - (e.grueso + ANCHO_ESCALERA) / 2 - 0.03), D - e.grueso / 2 - 1.6), dir = N(0, -1); escalera(t, b, dir.x, dir.z, N(-1, 0), H - 0.02, choque);
    s.tubo('mTrim', 1, 0.9, -5.6, y0 + 0.45, 5.4, { n: 12, uv: 2 }).tubo('mOscuro', 0.76, 0.06, -5.6, y0 + 0.9, 5.4, { n: 12 }); // pozo
    for (const k of [-1, 1]) s.barra('mMadera', [-5.6 + k * 0.95, y0 + 0.6, 5.4], [-5.6 + k * 0.95, y0 + 2.6, 5.4], 0.14); s.barra('mMadera', [-6.8, y0 + 2.6, 5.4], [-4.4, y0 + 2.6, 5.4], 0.16);
    const m = s.mundo(-5.6, 5.4); choque({ type: 'circle', x: m.x, z: m.z, r: 1.05, h: 2, wall: true });
  } else homenaje(t, s, 0, -1.6, e.esbelta ? 3.3 : 3.7, y0, e.esbelta ? 19 : 15, e, ctx, choque);
  if (ctx.color && c) for (const k of [-1, 1]) bandera(s, k * W, H + (grande ? 0.2 : 0), 0, ctx.color);
}
