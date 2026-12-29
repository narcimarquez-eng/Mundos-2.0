/**
 * Las iglesias de los pueblos «villa» (cfg.iglesia; tamaños y nombres en js/pueblo-plano.js). Cada una es una entrada en
 * IGLESIAS_3D que se levanta con el Taller de js/pueblo-piezas.js y devuelve sus choques ({ x, z, hx, hz, h }). La fachada
 * mira a +z. Las campanas y las vidrieras son piezas quietas; de noche, los vidrios brillan con las ventanas del pueblo.
 */
import { arco } from './pueblo-murallas.js';

const PI = Math.PI, BRONCE = '#8a6a35';
const CAL = '#f7f2e8';

/** Hueco apuntado o de medio punto de w × h con la base en (0, 0) */
function perfil(T, w, h, ojival) {
  const f = new T.Shape(), r = w / 2, k = ojival ? Math.min(h * 0.55, r * 1.7) : r; f.moveTo(-r, 0); f.lineTo(r, 0); f.lineTo(r, h - k);
  if (ojival) { f.quadraticCurveTo(r, h - k * 0.42, 0, h); f.quadraticCurveTo(-r, h - k * 0.42, -r, h - k); } else f.absarc(0, h - r, r, 0, PI, false);
  f.lineTo(-r, 0); return f;
}
/** Marco de piedra de grueso g alrededor de un hueco, que sale `sale` metros del muro; dentro, lo que se diga en `dentro` */
function hueco(t, s, o) {
  const T = t.T, { x, y, z, ry = 0, w, h, g = 0.26, sale = 0.22, ojival = false } = o, F = perfil(T, w + g * 2, h + g * (ojival ? 1.5 : 1), ojival); F.holes.push(perfil(T, w, h, ojival));
  const c = Math.cos(ry), q = Math.sin(ry), en = d => ({ x: x + q * d, z: z + c * d });
  t.solido(o.marco || 'trim', new T.ExtrudeGeometry(F, { depth: sale + 0.3, bevelEnabled: false, curveSegments: 7 }), s, Object.assign({ y, ry, uv: 1.8, col: o.colMarco }, en(-0.3)));
  if (o.dentro) t.solido(o.dentro, new T.ExtrudeGeometry(perfil(T, w, h, ojival), { depth: 0.06, bevelEnabled: false, curveSegments: 7 }), s, Object.assign({ y, ry, uv: 1.3, col: o.col }, en(0.02)));
}
const vidriera = (t, s, x, y, z, ry, w, h, ojival, extra) => {
  hueco(t, s, Object.assign({ x, y, z, ry, w, h, ojival, g: 0.2, sale: 0.13, dentro: 'brillo' }, extra)); const c = Math.cos(ry), q = Math.sin(ry);
  s.caja('hierro', 0.07, h - 0.1, 0.05, x + q * 0.11, y + h / 2 - 0.05, z + c * 0.11, { ry }); for (const k of [0.3, 0.58]) s.caja('hierro', w, 0.05, 0.05, x + q * 0.11, y + h * k, z + c * 0.11, { ry });
};
function portada(t, s, z, w, h, ojival, col, n = 3, marco) { // arquivoltas que se abren hacia fuera, puerta de madera y peldaños
  for (let k = 0; k < n; k++) hueco(t, s, { x: 0, y: 0, z: z - 0.05, w: w + k * 0.52, h: h + k * 0.32, g: 0.28, sale: 0.16 + k * 0.2, ojival, colMarco: k % 2 ? '#e9e0cf' : undefined, marco, dentro: k ? null : 'madera', col });
  s.caja('hierro', 0.06, h * 0.72, 0.05, 0, h * 0.36, z + 0.06).caja('hierro', w * 0.8, 0.07, 0.05, 0, h * 0.2, z + 0.05).caja('hierro', w * 0.8, 0.07, 0.05, 0, h * 0.58, z + 0.05);
  peldanos(s, z, w + 2.2);
}
function peldanos(s, z, w) { const bajo = Math.min(0, s.suelo(0, z + 1)); for (let k = 0; k < 3; k++) s.caja('trim', w - k * 0.5, 0.18 - bajo + 1, 1.5 - k * 0.42, 0, -0.42 + k * 0.17 + (bajo - 1) / 2 + 0.09, z + (1.5 - k * 0.42) / 2, { uv: 2 }); }
function roseton(t, s, x, y, z, ry, r, n = 8) {
  const c = Math.cos(ry), q = Math.sin(ry), X = d => x + q * d, Z = d => z + c * d;
  s.pieza('tubo:24:100', 'brillo', r, 0.08, r, X(0.02), y, Z(0.02), { ry, rx: PI / 2 }).pieza('aro:24:14', 'trim', r * 1.04, r * 1.04, 1.4, X(0.04), y, Z(0.04), { ry }).pieza('aro:16:9', 'trim', r * 0.4, r * 0.4, 1, X(0.09), y, Z(0.09), { ry });
  for (let k = 0; k < n; k++) { const a = k / n * PI * 2, u = Math.cos(a) * r * 0.7, v = Math.sin(a) * r * 0.7; s.caja('trim', r * 0.6, 0.09, 0.1, X(0.09) + c * u, y + v, Z(0.09) - q * u, { ry, rz: a }); }
}
/** Cuerpo de muro con su cimiento, y tejado a dos aguas con la cumbrera a lo largo de z */
function nave(s, mat, w, h, z0, z1, hp, o = {}) {
  const L = z1 - z0, zc = (z0 + z1) / 2, x = o.x || 0, col = o.col; s.caja(mat, w, h, L, x, h / 2, zc, { uv: o.uv || 3, col }).caja('piedra', w + 0.3, 3.1, L + 0.3, x, -1.05, zc, { uv: 2.4 });
  if (hp) { const q = s.otro(x, zc, PI / 2, { y: s.y }); q.tejado(L + 0.7, w + 1, hp, h - 0.08, 'tejado', { g: 0.2 }); const l = s.t.lote(mat, q.x, q.z, q.grande), n = l.c.length; q.hastiales(L, w, hp - 0.1, h - 0.02, mat); if (col) { const c = s.t._c.set(col); for (let i = n; i < l.c.length; i += 3) { l.c[i] = c.r; l.c[i + 1] = c.g; l.c[i + 2] = c.b; } } }
}
const cruz = (s, x, y, z, k = 1) => s.caja('hierro', 0.09 * k, 1.3 * k, 0.09 * k, x, y + 0.65 * k, z).caja('hierro', 0.72 * k, 0.09 * k, 0.09 * k, x, y + 0.9 * k, z);
const campana = (s, x, y, z, r) => { const h = r * 1.5; s.tubo('color', r, h, x, y - h / 2, z, { n: 12, r2: 0.5, col: BRONCE }).tubo('color', r * 1.12, r * 0.16, x, y - h, z, { n: 12, col: '#a37f42' }).bola('color', r * 0.2, x, y - h - r * 0.14, z, { col: '#3a3027' }).caja('madera', r * 2.6, r * 0.34, r * 0.4, x, y + r * 0.15, z); };
/** Campanario cuadrado de lado w: cuerpo, impostas, un piso de campanas con arcos y su remate ('piramide', 'aguja', 'cupula') */
function campanario(t, s, x, z, w, h, mat, remate, o = {}) {
  const hc = w * 0.95, q = s.otro(x, z, 0, { y: s.y }), col = o.col; q.caja(mat, w, h + 2.5, w, 0, h / 2 - 1.25, 0, { uv: 3, col });
  for (const y of o.impostas || [h * 0.5]) q.caja('trim', w + 0.26, 0.24, w + 0.26, 0, y, 0, { uv: 1.8 });
  if (o.esquinas !== false) for (const i of [-1, 1]) for (const j of [-1, 1]) q.caja('trim', 0.5, h + 0.4, 0.5, i * (w / 2 - 0.12), h / 2 - 0.2, j * (w / 2 - 0.12), { uv: 1.8 });
  q.caja('trim', w + 0.5, 0.3, w + 0.5, 0, h + 0.1, 0, { uv: 1.8 });
  for (let k = 0; k < 4; k++) { const c = q.otro(Math.sin(k * PI / 2) * (w / 2 - 0.2), Math.cos(k * PI / 2) * (w / 2 - 0.2), k * PI / 2, { y: s.y }); arco(t, c, { L: w, H: hc, g: 0.4, ancho: w * 0.5, alto: hc * 0.82, y: h + 0.25, tipo: o.ojival ? 'ojival' : 'medio', mat, uv: 3, col, dovelas: false }); }
  campana(q, 0, h + 0.25 + hc * 0.82, 0, w * 0.17); const top = h + 0.25 + hc; q.caja('trim', w + 0.6, 0.32, w + 0.6, 0, top + 0.12, 0, { uv: 1.8 });
  if (remate === 'cupula') { q.pieza('tubo:8:100', mat, w * 0.42, w * 0.22, w * 0.42, 0, top + 0.28 + w * 0.11, 0, { uv: 3, col }).pieza('bola:2', o.teja || 'tejado', w * 0.44, w * 0.46, w * 0.44, 0, top + 0.28 + w * 0.2, 0, { uv: 2.2, col: o.colTeja }).bola('trim', w * 0.07, 0, top + w * 0.75, 0, { det: 1 }); cruz(q, 0, top + w * 0.78, 0, 0.8); return top + w; }
  const ha = remate === 'aguja' ? w * 2.4 : w * 0.8, n = remate === 'aguja' ? 8 : 4; q.pieza('tubo:' + n + ':1', remate === 'aguja' ? 'trim' : 'tejado', (w / 2 + 0.35) * (n === 4 ? 1.414 : 1.03), ha, (w / 2 + 0.35) * (n === 4 ? 1.414 : 1.03), 0, top + 0.28 + ha / 2, 0, { ry: PI / n, uv: 2.4 });
  if (remate === 'aguja') for (const i of [-1, 1]) for (const j of [-1, 1]) pinaculo(q, i * w / 2, top + 0.2, j * w / 2, 0.9);
  cruz(q, 0, top + ha + 0.1, 0, 1); return top + ha;
}
const pinaculo = (s, x, y, z, k = 1) => s.caja('trim', 0.5 * k, 0.9 * k, 0.5 * k, x, y + 0.45 * k, z, { uv: 1.6 }).pieza('tubo:4:1', 'trim', 0.42 * k, 1.5 * k, 0.42 * k, x, y + 1.6 * k, z, { ry: PI / 4, uv: 1.6 }).bola('trim', 0.12 * k, x, y + 2.35 * k, z, { det: 1 });
function absideRedondo(t, s, mat, r, h, z, col) {
  s.pieza('tubo:18:100', mat, r, h + 2.5, r, 0, h / 2 - 1.25, z, { uv: 3, col }).pieza('tubo:18:100', 'trim', r + 0.16, 0.24, r + 0.16, 0, h - 0.05, z, { uv: 1.8 }).pieza('tubo:18:4', 'tejado', r + 0.45, r * 0.62, r + 0.45, 0, h + r * 0.31, z, { uv: 2.4 });
}

export const IGLESIAS_3D = {
  // Piedra, muros gruesos, ábside redondo, torre a un lado y galería de arcos al otro
  romanica(t, s) {
    const M = 'piedra', H = 6.2; nave(s, M, 8.2, H, -4.6, 8.2, 3); absideRedondo(t, s, M, 3.3, 5, -5); absideRedondo(t, s, M, 1.7, 3.6, -4.6);
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -4 + i * 1.44; s.caja('trim', 0.34, 0.3, 0.3, k * 4.28, H - 0.35, z, { uv: 1.4 }); } // canecillos
    for (const z of [-4.4, -0.6, 3.6, 7.95]) s.caja(M, 0.4, H - 0.6, 0.6, 4.25, H / 2 - 0.3, z, { uv: 2.4 });
    for (const z of [1.6, 5.8]) { vidriera(t, s, 4.12, 2.9, z, PI / 2, 0.6, 1.7, false); vidriera(t, s, -4.12, 3.9, z, -PI / 2, 0.6, 1.4, false); }
    vidriera(t, s, 0, 2.2, -8.3, PI, 0.55, 1.6, false);
    portada(t, s, 8.2, 1.7, 2.9, false, '#8a6a48', 4); roseton(t, s, 0, 6.1, 8.2, 0, 0.95, 6); s.caja('trim', 8.4, 0.22, 0.3, 0, 4.55, 8.3, { uv: 1.8 }); for (let i = 0; i < 8; i++) s.caja('trim', 0.26, 0.26, 0.3, -3.5 + i, 4.32, 8.3, { uv: 1.4 }); cruz(s, 0, H + 2.95, 8, 0.8);
    campanario(t, s, 4.6, -2.7, 4, 11.5, M, 'piramide', { impostas: [4.4, 8] }); for (const y of [5.6, 9]) for (const [x, z, ry] of [[6.6, -2.7, PI / 2], [4.6, -4.7, PI]]) vidriera(t, s, x, y, z, ry, 0.5, 1.3, false);
    // la galería
    const x = -6.3, n = 5, L = 1.9, z0 = -2.6; s.caja('piedra', 2.6, 2.6, n * L, -5.35, -1.15, z0 + n * L / 2, { uv: 2.4 }).caja('piedra', 0.5, 0.75, n * L, x, 0.5, z0 + n * L / 2, { uv: 2.2 });
    for (let i = 0; i < n; i++) { const q = s.otro(x, z0 + (i + 0.5) * L, -PI / 2, { y: s.y }); arco(t, q, { L, H: 1.35, g: 0.42, ancho: L - 0.42, alto: 1.05, y: 2, tipo: 'medio', mat: 'trim', uv: 1.8, dovelas: false }); }
    for (let i = 0; i <= n; i++) for (const k of [-0.11, 0.11]) s.tubo('trim', 0.1, 1.25, x + k, 1.45, z0 + i * L, { n: 7 }); for (let i = 0; i <= n; i++) s.caja('trim', 0.5, 0.2, 0.36, x, 2.08, z0 + i * L, { uv: 1.4 });
    s.caja('tejado', 2.95, 0.18, n * L + 0.5, -5.35, 3.98, z0 + n * L / 2, { rz: 0.42, uv: 2.4 });
    return [{ x: 0, z: 1.8, hx: 4.2, hz: 6.5, h: 9 }, { x: 0, z: -6.4, hx: 2.7, hz: 1.9, h: 7 }, { x: 4.6, z: -2.7, hx: 2.05, hz: 2.05, h: 16 }, { x: -6.3, z: z0 + n * L / 2, hx: 0.3, hz: n * L / 2, h: 3.4 }];
  },
  // Alta y estrecha: naves laterales, arbotantes con pináculos, rosetón y una aguja sobre la entrada
  gotica(t, s) {
    const M = 'piedra', H = 9.4; nave(s, M, 6, H, -6, 6.4, 5);
    for (const k of [-1, 1]) {
      s.caja(M, 2.6, 4.7, 12, k * 4.2, 2.35, 0.2, { uv: 3 }).caja('piedra', 2.8, 3, 12.3, k * 4.2, -1.1, 0.2, { uv: 2.4 }).caja('tejado', 3.1, 0.18, 12.5, k * 4.25, 5.25, 0.2, { rz: -k * 0.44, uv: 2.4 }).caja('trim', 0.3, 0.22, 12.1, k * 5.55, 4.6, 0.2, { uv: 1.6 });
      for (const z of [-5.4, -2.6, 0.2, 3, 5.8]) { // contrafuerte, pináculo y arbotante
        s.caja(M, 1, 7.6, 0.7, k * 6.05, 2.3, z, { uv: 2.6 }).caja('trim', 1.12, 0.2, 0.82, k * 6.05, 4.1, z, { uv: 1.6 }); pinaculo(s, k * 6.1, 6.05, z, 0.85); s.barra(M, [k * 5.9, 5.9, z], [k * 3, 8.3, z], 0.42, { uv: 2 });
      }
      for (const z of [-4, -1.2, 1.6, 4.4]) { vidriera(t, s, k * 5.52, 1.3, z, k * PI / 2, 0.95, 2.6, true); vidriera(t, s, k * 3.02, 6.4, z, k * PI / 2, 0.95, 2.2, true); }
      s.caja('trim', 0.34, 0.26, 12.4, k * 3.1, H - 0.1, 0.2, { uv: 1.6 });
    }
    // cabecera de ocho lados
    s.pieza('tubo:8:100', M, 3.15, H - 0.8 + 2.5, 3.15, 0, (H - 0.8) / 2 - 1.25, -6.2, { ry: PI / 8, uv: 3 }).pieza('tubo:8:2', 'tejado', 3.6, 4.4, 3.6, 0, H + 1.4, -6.2, { ry: PI / 8, uv: 2.4 }); for (const a of [-PI / 4, 0, PI / 4]) vidriera(t, s, -Math.sin(a) * 2.93, 3.2, -6.2 - Math.cos(a) * 2.93, PI + a, 0.95, 3.9, true);
    // torre de la entrada
    campanario(t, s, 0, 7.4, 4.3, 13, M, 'aguja', { ojival: true, impostas: [5, 9.4] }); portada(t, s, 9.55, 1.8, 3.4, true, '#6f4c30', 3); roseton(t, s, 0, 7.2, 9.55, 0, 1.35, 10); vidriera(t, s, 0, 10, 9.55, 0, 0.8, 2.3, true);
    for (const k of [-1, 1]) { pinaculo(s, k * 5.2, 4.7, 6.1, 1); vidriera(t, s, k * 3.9, 1.6, 6.2, 0, 0.8, 2.2, true); }
    return [{ x: 0, z: 0.2, hx: 6.4, hz: 6.1, h: 9 }, { x: 0, z: -7.4, hx: 2.6, hz: 1.9, h: 11 }, { x: 0, z: 7.4, hx: 2.4, hz: 2.2, h: 22 }];
  },
  // Cruz con una gran cúpula en el centro y dos torres en la fachada
  cupula(t, s, ctx) {
    const blanca = ctx.cfg && ctx.cfg.style === 'andaluz', M = 'cMuro', col = blanca ? CAL : '#ecdcc0', H = 7; nave(s, M, 7.6, H, -8.6, 7.6, 2.4, { col }); { const q = s.otro(0, -2.2, PI / 2, { y: s.y }); nave(q, M, 6.4, H, -7, 7, 2.1, { col }); }
    // tambor, cúpula y linterna
    const zc = -2.2, y0 = H + 1.2; s.pieza('tubo:8:100', M, 3.9, 3.4, 3.9, 0, y0 + 0.5, zc, { ry: PI / 8, uv: 3, col }).pieza('tubo:8:100', 'trim', 4.15, 0.3, 4.15, 0, y0 + 2.2, zc, { ry: PI / 8, uv: 1.8 });
    for (let k = 0; k < 8; k++) { const a = k * PI / 4; vidriera(t, s, Math.sin(a) * 3.62, y0 + 0.3, zc + Math.cos(a) * 3.62, a, 0.75, 1.5, false); const b = a + PI / 8; s.caja('trim', 0.42, 3, 0.42, Math.sin(b) * 3.82, y0 + 0.7, zc + Math.cos(b) * 3.82, { ry: b, uv: 1.6 }).barra('trim', [Math.sin(b) * 3.72, y0 + 2.5, zc + Math.cos(b) * 3.72], [Math.sin(b) * 2.62, y0 + 4.95, zc + Math.cos(b) * 2.62], 0.2, { uv: 1.5 }).barra('trim', [Math.sin(b) * 2.64, y0 + 4.9, zc + Math.cos(b) * 2.64], [Math.sin(b) * 0.7, y0 + 6, zc + Math.cos(b) * 0.7], 0.2, { uv: 1.5 }); }
    s.pieza('bola:3', 'tejado', 3.72, 3.75, 3.72, 0, y0 + 2.3, zc, { uv: 2.4 }).pieza('tubo:8:100', M, 0.85, 1.7, 0.85, 0, y0 + 6.7, zc, { ry: PI / 8, uv: 2, col }).pieza('bola:2', 'tejado', 0.95, 0.85, 0.95, 0, y0 + 7.5, zc, { uv: 2 }); for (let k = 0; k < 4; k++) s.caja('brillo', 0.36, 0.9, 0.06, Math.sin(k * PI / 2) * 0.79, y0 + 6.75, zc + Math.cos(k * PI / 2) * 0.79, { ry: k * PI / 2 }); cruz(s, 0, y0 + 8.3, zc, 1);
    absideRedondo(t, s, M, 2.7, 5.4, -8.2, col);
    // fachada con frontón y dos torres
    s.caja(M, 7.7, 1.9, 0.7, 0, H + 0.9, 7.55, { uv: 3, col }).pieza('tubo:24:100', M, 2.2, 0.7, 2.2, 0, H + 1.8, 7.55, { rx: PI / 2, uv: 3, col }).caja('trim', 7.9, 0.28, 0.95, 0, H - 0.1, 7.6, { uv: 1.8 }).pieza('aro:24:8', 'trim', 2.2, 2.2, 1.6, 0, H + 1.8, 7.8); for (const k of [-1, 1]) s.pieza('aro:16:22', 'trim', 0.55, 0.55, 1.2, k * 2.7, H + 1.3, 7.8); roseton(t, s, 0, H + 2, 7.9, 0, 0.85, 8); cruz(s, 0, H + 4, 7.55, 0.8);
    portada(t, s, 7.6, 1.8, 3, false, '#7a5333', 2); for (const k of [-1, 1]) { s.tubo('trim', 0.24, 4.2, k * 1.9, 2.1, 7.95, { n: 10 }).caja('trim', 0.66, 0.5, 0.66, k * 1.9, 0.1, 7.95).caja('trim', 0.62, 0.24, 0.62, k * 1.9, 4.3, 7.95); campanario(t, s, k * 5.2, 6.9, 2.9, 8.8, M, 'cupula', { col, impostas: [4.4], esquinas: true }); vidriera(t, s, k * 5.2, 5.6, 8.35, 0, 0.6, 1.5, false); }
    s.caja('trim', 4.8, 0.34, 0.9, 0, 4.6, 7.9, { uv: 1.6 }); hueco(t, s, { x: 0, y: 5, z: 7.6, w: 0.8, h: 1.3, g: 0.2, sale: 0.2, dentro: 'color', col: '#4a4338' });
    for (const k of [-1, 1]) { vidriera(t, s, k * 7.02, 2.8, -2.2, k * PI / 2, 1, 2.8, false); for (const z of [2.6, 4.4]) vidriera(t, s, k * 3.82, 3.2, z, k * PI / 2, 0.8, 2.2, false); }
    return [{ x: 0, z: -0.5, hx: 3.9, hz: 8.2, h: 10 }, { x: 0, z: -2.2, hx: 7.1, hz: 3.3, h: 9 }, { x: 0, z: -9.2, hx: 2, hz: 1.5, h: 6 }, { x: 5.2, z: 6.9, hx: 1.5, hz: 1.5, h: 13 }, { x: -5.2, z: 6.9, hx: 1.5, hz: 1.5, h: 13 }];
  },
  // Encalada y pequeña, con las campanas en la propia fachada y un porche al lado
  espadana(t, s) {
    const M = 'cMuro', H = 5; nave(s, M, 6.8, H, -4.8, 6, 1.7, { col: CAL }); const banda = '#c99a4a';
    // camarín detrás, con su cupulín
    s.caja(M, 4.4, 6.2, 3.2, 0, 3.1, -6.2, { uv: 3, col: CAL }).caja('piedra', 4.6, 3, 3.4, 0, -1.1, -6.2, { uv: 2.4 }).caja('trim', 4.7, 0.2, 3.5, 0, 6.2, -6.2, { uv: 1.6 }).pieza('tubo:8:100', M, 1.6, 0.8, 1.6, 0, 6.6, -6.2, { ry: PI / 8, uv: 3, col: CAL }).pieza('bola:2', 'tejado', 1.62, 1.35, 1.62, 0, 6.95, -6.2, { uv: 2.2 }).bola('trim', 0.16, 0, 8.4, -6.2, { det: 1 }); vidriera(t, s, 0, 3.4, -7.82, PI, 0.7, 1.3, false);
    // fachada: hastial recto y la espadaña de dos cuerpos
    s.caja(M, 7.6, 6.2, 0.8, 0, 3.1, 6, { uv: 3, col: CAL }).caja('trim', 7.9, 0.22, 1.1, 0, 6.25, 6, { uv: 1.6 }); for (const k of [-1, 1]) { s.caja('cMuro', 0.42, 6.1, 0.12, k * 3.6, 3.05, 6.42, { col: banda }); s.pieza('tubo:4:1', 'trim', 0.34, 1, 0.34, k * 3.5, 6.85, 6, { ry: PI / 4 }); }
    for (const x of [-1.1, 1.1]) { const q = s.otro(x, 6, 0, { y: s.y }); arco(t, q, { L: 2.2, H: 2.7, g: 0.8, ancho: 1.15, alto: 2.15, y: 6.35, tipo: 'medio', mat: M, uv: 3, col: CAL, dovelas: false }); campana(s, x, 8.25, 6, 0.36); s.pieza('aro:16:10', 'trim', 0.66, 0.66, 1, x, 7.94, 6.4); }
    s.caja('trim', 4.8, 0.2, 1.05, 0, 9.12, 6, { uv: 1.6 }); { const q = s.otro(0, 6, 0, { y: s.y }); arco(t, q, { L: 2, H: 1.9, g: 0.75, ancho: 0.95, alto: 1.5, y: 9.2, tipo: 'medio', mat: M, uv: 3, col: CAL, dovelas: false }); } campana(s, 0, 10.55, 6, 0.28);
    for (const k of [-1, 1]) { s.barra(M, [k * 2.3, 9.1, 6], [k * 1.1, 10.7, 6], 0.62, { col: CAL }); s.pieza('tubo:4:1', 'trim', 0.28, 0.8, 0.28, k * 2.1, 9.6, 6, { ry: PI / 4 }); } s.caja('tejado', 1.35, 0.14, 1.2, -0.55, 11.35, 6, { rz: 0.5, uv: 2 }).caja('tejado', 1.35, 0.14, 1.2, 0.55, 11.35, 6, { rz: -0.5, uv: 2 }); cruz(s, 0, 11.65, 6, 0.85);
    portada(t, s, 6.4, 1.6, 2.7, false, '#6b4a2e', 2); hueco(t, s, { x: 0, y: 3.9, z: 6.4, w: 0.85, h: 1.3, g: 0.2, sale: 0.12, dentro: 'brillo' }); s.caja('cMuro', 2.4, 0.8, 0.05, -2.45, 0.4, 6.42, { col: banda }).caja('cMuro', 2.4, 0.8, 0.05, 2.45, 0.4, 6.42, { col: banda });
    // contrafuertes y ventanas a un lado; porche de columnas al otro
    for (const z of [-4, -0.6, 2.8]) s.caja(M, 0.9, 3.8, 0.7, 3.75, 1.9, z, { uv: 3, col: CAL }).caja('tejado', 1.15, 0.12, 0.9, 3.8, 3.9, z, { rz: -0.5, uv: 1.8 }); for (const z of [-2.3, 1.1, 4.4]) vidriera(t, s, 3.42, 2.5, z, PI / 2, 0.6, 1.3, false);
    const n = 4, L = 1.9, z0 = -3.4; s.caja('trim', 1.9, 2.6, n * L, -4.35, -1.16, z0 + n * L / 2, { uv: 2.2 }); for (let i = 0; i < n; i++) { const q = s.otro(-5, z0 + (i + 0.5) * L, -PI / 2, { y: s.y }); arco(t, q, { L, H: 1.35, g: 0.34, ancho: L - 0.3, alto: 1.1, y: 1.9, tipo: 'medio', mat: M, uv: 3, col: CAL, dovelas: false }); } for (let i = 0; i <= n; i++) s.tubo('trim', 0.14, 1.75, -5, 1.02, z0 + i * L, { n: 9 }).caja('trim', 0.42, 0.14, 0.42, -5, 1.92, z0 + i * L); s.caja('tejado', 2.2, 0.16, n * L + 0.4, -4.35, 3.55, z0 + n * L / 2, { rz: 0.36, uv: 2.4 });
    return [{ x: 0, z: 0.8, hx: 3.6, hz: 5.6, h: 8 }, { x: 0, z: -6.2, hx: 2.3, hz: 1.7, h: 7 }, ...Array.from({ length: n + 1 }, (_, i) => ({ x: -5, z: z0 + i * L, hx: 0.17, hz: 0.17, h: 3 }))];
  },
  // Madera oscura con tejados en escalera, galería alrededor y remates tallados
  madera(t, s) {
    const M = 'cMadera', col = '#8a6545', viga = '#5a3f2a', cuerpo = (w, y0, y1, z0, z1, hp) => { const q = s.otro(0, (z0 + z1) / 2, PI / 2, { y: s.y }), L = z1 - z0; s.caja(M, w, y1 - y0, L, 0, (y0 + y1) / 2, (z0 + z1) / 2, { col, uv: 1.8 }); q.tejado(L + 0.9, w + 1.1, hp, y1 - 0.05, 'tejado', { g: 0.16 }); q.hastiales(L, w, hp - 0.08, y1, 'madera'); for (const k of [-1, 1]) { const z = k > 0 ? z1 + 0.45 : z0 - 0.45; s.barra(M, [0, y1 + hp - 0.1, z], [0, y1 + hp + 0.75, z + k * 0.7], 0.16, { col: viga }).barra(M, [0, y1 + hp + 0.7, z + k * 0.62], [0, y1 + hp + 0.62, z + k * 1.05], 0.13, { col: viga }); for (const i of [-1, 1]) s.barra(M, [i * (w / 2 + 0.55), y1 - 0.35, z], [0, y1 + hp, z], 0.16, { col: viga }); } };
    s.caja('piedra', 9.4, 3, 12.2, 0, -1.18, -0.2, { uv: 2.4 });
    cuerpo(6, 0.3, 4.6, -4.4, 4, 3.4); cuerpo(3.6, 6, 8.2, -3, 2.6, 2.9); s.caja(M, 1.9, 2.4, 1.9, 0, 11, -0.2, { col, uv: 1.8 }).pieza('tubo:4:1', 'tejado', 1.75, 4.2, 1.75, 0, 14.1, -0.2, { ry: PI / 4, uv: 2.2 }); cruz(s, 0, 16.1, -0.2, 1); for (let k = 0; k < 4; k++) s.caja('color', 0.8, 1.1, 0.06, Math.sin(k * PI / 2) * 0.96, 11.3, -0.2 + Math.cos(k * PI / 2) * 0.96, { ry: k * PI / 2, col: '#1f1712' });
    s.pieza('tubo:12:100', M, 2, 3.6, 2, 0, 2, -4.6, { col, uv: 1.8 }).pieza('tubo:12:3', 'tejado', 2.5, 2.4, 2.5, 0, 5, -4.6, { uv: 2.2 });
    // galería baja alrededor
    for (const k of [-1, 1]) { s.caja('tejado', 2, 0.14, 9.6, k * 3.95, 2.95, -0.2, { rz: -k * 0.62, uv: 2.2 }).caja(M, 0.12, 0.95, 8.6, k * 4.5, 0.78, -0.2, { col, uv: 1.6 }); for (let i = 0; i < 7; i++) { const z = -4.4 + i * 1.4; s.caja(M, 0.17, 2.2, 0.17, k * 4.5, 1.35, z, { col: viga }); if (i < 6) for (const q of [-1, 1]) s.barra(M, [k * 4.5, 1.85, z + 0.7 + q * 0.62], [k * 4.5, 2.35, z + 0.7 + q * 0.12], 0.1, { col: viga }); } s.caja(M, 0.2, 0.2, 9, k * 4.5, 2.4, -0.2, { col: viga }); for (const z of [-2.6, 0, 2.4]) s.pieza('tubo:14:100', 'brillo', 0.34, 0.06, 0.34, k * 3.02, 3.85, z, { rz: PI / 2 }).pieza('aro:14:16', M, 0.36, 0.36, 1, k * 3.04, 3.85, z, { ry: PI / 2, col: viga }); }
    { const z = 4.9; const q = s.otro(0, z, PI / 2, { y: s.y }); q.tejado(2.2, 3.6, 2.2, 2.75, 'tejado', { g: 0.14 }); q.hastiales(1.8, 3, 2, 2.8, 'madera'); for (const k of [-1, 1]) s.caja(M, 0.24, 2.7, 0.24, k * 1.5, 1.45, 5.8, { col: viga }).caja(M, 0.1, 0.9, 1.6, k * 1.5, 0.75, 5, { col }); s.caja(M, 3.3, 0.24, 0.24, 0, 2.75, 5.8, { col: viga }); }
    hueco(t, s, { x: 0, y: 0.35, z: 4, w: 1.35, h: 2.3, g: 0.24, sale: 0.2, marco: M, colMarco: viga, dentro: 'madera', col: '#b98a55' }); peldanos(s, 5.9, 3.4); roseton(t, s, 0, 6.2, 4.05, 0, 0.6, 6); for (const k of [-1, 1]) for (const z of [-4.35, 3.95]) s.tubo(M, 0.24, 4.7, k * 2.98, 2.3, z, { col: viga, n: 9 });
    return [{ x: 0, z: -0.2, hx: 3.1, hz: 4.3, h: 9 }, { x: 0, z: -5.4, hx: 1.6, hz: 1.2, h: 4 }, { x: 4.5, z: -0.2, hx: 0.14, hz: 4.4, h: 2.4 }, { x: -4.5, z: -0.2, hx: 0.14, hz: 4.4, h: 2.4 }, { x: 1.5, z: 5, hx: 0.14, hz: 0.9, h: 2.6 }, { x: -1.5, z: 5, hx: 0.14, hz: 0.9, h: 2.6 }];
  }
};

/** Levanta la iglesia de un pueblo (edificio `e` del plano, con `e.modelo`) */
export function levantarIglesia(t, e, ctx, caja) {
  const s = t.sitio(e.x, e.z, e.rot, { grande: 1 }); let y = -Infinity; for (const a of [-0.8, 0, 0.8]) for (const b of [-0.8, 0, 0.9]) y = Math.max(y, s.suelo(a * e.hx, b * e.hz) + s.y - (b > 0.5 ? 0 : 0.5)); s.y = Math.max(y, s.y - 0.3) + 0.06 + (e.alza || 0);
  IGLESIAS_3D[e.modelo](t, s, ctx).forEach(c => caja(s, c.x, c.z, c.hx, c.hz, c.h));
}
