/**
 * El paseo de un pueblo (cfg.paseo): las dos franjas plantadas de la calle principal que reserva js/pueblo-plano.js
 * (`plano.paseo`), con su bordillo y, según el tipo, césped, setos recortados o flores. Los árboles los pone el escenario.
 */
import { hojas, levantarSeto } from './pueblo-cercas.js';

const FLOR = ['#d6405f', '#f0a0b8', '#f4eee2', '#e8b840', '#8a5fc0', '#e0703a'];
export function levantarPaseo(t, plano, ctx, choque, banco) {
  const P = plano.paseo, vistos = plano.arboles.filter(a => a.papel === 'paseo');
  P.tramos.forEach((q, k) => {
    const A = q.ancho / 2, en = (p, d) => ({ x: p.x + p.nx * d, z: p.z + p.nz * d }), n = q.pts.length, fl = FLOR[(k * 5 + plano.seed) % 6], fl2 = FLOR[(k * 5 + plano.seed + 2) % 6];
    for (let i = 0; i < n - 1; i++) {
      const a = q.pts[i], b = q.pts[i + 1];
      for (const d of [-A, A]) piedra(t, en(a, d), en(b, d)); if (!i) piedra(t, en(a, -A), en(a, A)); if (i === n - 2) piedra(t, en(b, -A), en(b, A));
      if (P.tipo === 'flores') { // tres hileras: la del medio, más alta
        const L = Math.hypot(b.x - a.x, b.z - a.z), N = Math.round(L * 22), m = en(a, 0); let s = (k * 131 + i * 17 + plano.seed) >>> 0; const r = () => { s = Math.imul(s ^ (s >>> 13), 1274126177) + 0x6D2B79F5 >>> 0; return ((s ^ (s >>> 16)) >>> 0) / 4294967296; };
        hojas(t, 0, m.x, m.z, N, () => { const u = r(), v = r() * 2 - 1, p = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, nx: a.nx, nz: a.nz }, w = en(p, v * (A - 0.2)); if (vistos.some(o => Math.hypot(o.x - w.x, o.z - w.z) < 0.55)) return null; const alto = 0.42 - Math.abs(v) * 0.2, flor = r() < 0.45, h = r(); return { p: [w.x, t.altura(w.x, w.z) + alto * (0.35 + 0.65 * h) + (flor ? 0.08 : 0), w.z], n: [(r() - 0.5) * 0.5, 0.94, (r() - 0.5) * 0.5], tam: flor ? 0.3 : 0.4, flor, col: flor ? (Math.abs(v) < 0.4 ? fl : fl2) : r() < 0.5 ? '#7fae52' : '#689646', luz: flor ? 1 : 0.6 + 0.4 * h }; });
      }
    }
    if (P.tipo !== 'setos' || n < 2) return;
    // un seto bajo a cada lado, y cerrado en las puntas
    const e = { tipo: 'recortado', col: '#4f7a34' }, B = A - 0.36, puntos = [...q.pts.map(p => en(p, -B)), ...q.pts.slice().reverse().map(p => en(p, B))]; puntos.push(puntos[0]);
    for (let i = 0; i < puntos.length - 1; i++) { const a = puntos[i], b = puntos[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.4) continue; bajo(t, a, b, e); choque({ type: 'obb', cx: (a.x + b.x) / 2, cz: (a.z + b.z) / 2, ux: (b.x - a.x) / L, uz: (b.z - a.z) / L, hu: L / 2, hv: 0.25, yMinLocal: t.altura(a.x, a.z) - 0.5, yMaxLocal: t.altura(a.x, a.z) + 0.75 }); }
  });
  if (ctx.conMenaje) P.bancos.forEach(b => { if (!vistos.some(a => Math.hypot(a.x - b.x, a.z - b.z) < 0.9)) { const s = t.sitio(b.x, b.z, b.rot); banco(s, 0, 0, 0); const c = s.mundo(0, 0); choque({ type: 'obb', cx: c.x, cz: c.z, ux: s.cos, uz: -s.sin, hu: 0.85, hv: 0.28, yMinLocal: s.y - 0.3, yMaxLocal: s.y + 0.8 }); } });
}
const bajo = (t, a, b, e) => levantarSeto(t, a, b, Object.assign({ medidas: [0.6, 0.5] }, e));
function piedra(t, a, b) { const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.1) return; const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, ya = t.altura(a.x, a.z), yb = t.altura(b.x, b.z), s = t.sitio(x, z, Math.atan2(-(b.z - a.z), b.x - a.x), { y: 0 }); s.caja('piedra', L + 0.06, 0.4, 0.17, 0, (ya + yb) / 2 - 0.05, 0, { rz: Math.atan2(yb - ya, L), uv: 1.4 }); }
