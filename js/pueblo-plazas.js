/**
 * Lo propio de cada plaza (cfg.plaza) de los pueblos con trazado «villa»: la escalinata y el atrio de la iglesia en la de
 * `escalones` y la columna de la punta en la `triangular`. El contorno sale de trazarPlaza (js/pueblo-defensas.js), el
 * empedrado y el bordillo de js/village-core.js, y los soportales son de las casas (js/pueblo-casas.js).
 */
import { ATRIO } from './pueblo-plano.js';

export function levantarPlaza(t, plano, ctx, choque) {
  const P = plano.plaza;
  if (P.tipo === 'escalones') plano.edificios.filter(e => e.alza && !(ctx.sinEdificio && ctx.sinEdificio(e.id))).forEach(e => atrio(t, e, choque));
  if (P.tipo === 'triangular') columna(t, plano, choque);
}

// La iglesia sobre su atrio: una plataforma y una escalinata ancha que se sube andando
function atrio(t, e, choque) {
  const s = t.sitio(e.x, e.z, e.rot, { grande: 1 }), alto = e.alza, W = (e.hx + ATRIO.lado) * 2, zF = e.hz + ATRIO.fondo, n = ATRIO.peldanos, h = ATRIO.huella, z1 = zF - n * h, z0 = -e.hz - 0.8;
  let bajo = 0; for (const i of [-1, 0, 1]) for (const z of [z0, 0, zF]) bajo = Math.min(bajo, s.suelo(i * W / 2, z));
  const pisa = (z, hz, top, hx) => { const m = s.mundo(0, z); choque({ type: 'obb', cx: m.x, cz: m.z, ux: s.cos, uz: -s.sin, hu: hx, hv: hz, yMinLocal: s.y + bajo - 0.5, yMaxLocal: s.y + top, transitable: true, superficie: 'piedra' }); };
  s.caja('trim', W, alto - bajo + 0.4, z1 - z0, 0, (alto + bajo - 0.4) / 2 - 0.02, (z1 + z0) / 2, { uv: 2.6 }); pisa((z1 + z0) / 2, (z1 - z0) / 2, alto, W / 2);
  s.caja('trim', W + 0.2, 0.16, z1 - z0 + 0.1, 0, alto - 0.1, (z1 + z0) / 2 + 0.05, { uv: 2.2 });
  const w = W - 1.6;
  for (let k = 0; k < n; k++) { const top = alto * (n - 1 - k) / n + 0.02; if (k === n - 1) continue; const z = z1 + h * (k + 0.5); s.caja('trim', w, top - bajo + 0.3, h, 0, (top + bajo - 0.3) / 2, z, { uv: 2.2 }).caja('trim', w + 0.02, 0.07, h + 0.06, 0, top - 0.03, z + 0.03, { uv: 1.8 }); }
  { const m = s.mundo(0, z1 + n * h / 2); choque({ type: 'obb', cx: m.x, cz: m.z, ux: -s.cos, uz: s.sin, hu: w / 2, hv: n * h / 2, yMinLocal: s.y - 0.02, yMaxLocal: s.y + alto, rampa: true, transitable: true, superficie: 'piedra' }); } // la escalinata se pisa como una rampa
  // antepechos a los lados, con una bola de piedra al pie
  for (const k of [-1, 1]) {
    const x = k * (W / 2 - 0.4), l = n * h; s.caja('trim', 0.8, alto - bajo + 0.75, l, x, (alto * 0.5 + bajo) / 2 + 0.25 - 0.3, z1 + l / 2, { uv: 2.4 });
    s.caja('trim', 0.9, 1.5 - bajo, 0.9, x, 0.75 + bajo / 2, z1 + l, { uv: 2.2 }).caja('trim', 1.08, 0.16, 1.08, x, 1.56, z1 + l, { uv: 2 }).bola('trim', 0.42, x, 2.02, z1 + l, { det: 2, uv: 2 });
    const m = s.mundo(x, z1 + l / 2 + 0.2); choque({ type: 'obb', cx: m.x, cz: m.z, ux: s.cos, uz: -s.sin, hu: 0.45, hv: l / 2 + 0.3, yMinLocal: s.y + bajo - 0.5, yMaxLocal: s.y + alto + 0.8 });
    // pretil del atrio
    const q = z1 - e.hz - 0.1; if (q > 0.6) { s.caja('trim', 0.34, 0.7, q, k * (W / 2 - 0.2), alto + 0.35, z1 - q / 2, { uv: 2 }).caja('trim', 0.5, 0.12, q, k * (W / 2 - 0.2), alto + 0.74, z1 - q / 2, { uv: 2 }); }
  }
}

// Columna sobre gradas en la punta de la plaza triangular
function columna(t, plano, choque) {
  const P = plano.plaza.pts.reduce((a, b) => (Math.hypot(b.x, b.z) > Math.hypot(a.x, a.z) ? b : a)), L = Math.hypot(P.x, P.z), d = L - 8.4, x = P.x / L * d, z = P.z / L * d;
  if (d < 9 || plano.calles.some(c => c.pts.some(q => Math.hypot(q.x - x, q.z - z) < c.width / 2 + 2.2))) return;
  const s = t.sitio(x, z, Math.atan2(-x, -z), { grande: 1 });
  [[1.7, 0.25], [1.25, 0.5], [0.82, 0.75]].forEach(([r, h]) => s.tubo('trim', r, h + 0.4, 0, h / 2 - 0.2, 0, { n: 8, uv: 2 }));
  s.caja('trim', 0.9, 0.7, 0.9, 0, 1.05, 0, { uv: 1.8 }).tubo('trim', 0.27, 4.2, 0, 3.5, 0, { n: 12, r2: 0.84, uv: 1.8 }).tubo('trim', 0.26, 0.4, 0, 5.7, 0, { n: 8, r2: 1.7, uv: 1.6 }).caja('trim', 0.95, 0.16, 0.95, 0, 5.98, 0, { uv: 1.6 });
  s.caja('hierro', 0.1, 1.2, 0.1, 0, 6.6, 0).caja('hierro', 0.7, 0.1, 0.1, 0, 6.8, 0);
  choque({ type: 'circle', x, z, r: 1.3, h: 6 });
}
