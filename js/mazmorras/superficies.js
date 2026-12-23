// Muros, suelos y techos de cada espacio de la mazmorra, con las coordenadas de su sitio en la textura de luz. Sin Three.js.
import { ALTO_PISO } from './plano.js';

export const TEXELES = 4; // de la textura de luz, por metro (`espacio.texeles` pone otros)

export class Malla {
  constructor(extra) { this.pos = []; this.nor = []; this.uv = []; this.luz = []; this.idx = []; if (extra) this.tinte = []; }
  get n() { return this.pos.length / 3; }
  // Cuadrilátero a-b-c-d (cualquier sentido) que mira hacia n; cada vértice: [x, y, z, u, v, lu, lv]
  quad(vs, n, normales) {
    const b = this.n, [A, B, C] = vs;
    vs.forEach((p, i) => { const m = normales ? normales[i] : n; this.pos.push(p[0], p[1], p[2]); this.nor.push(m[0], m[1], m[2]); this.uv.push(p[3], p[4]); this.luz.push(p[5] || 0, p[6] || 0); });
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
    const s = (uy * wz - uz * wy) * n[0] + (uz * wx - ux * wz) * n[1] + (ux * wy - uy * wx) * n[2];
    if (s >= 0) this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); else this.idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
}

// Longitud de un cuarto de arco de semiancho a y altura f, medida desde el arranque (u = 1) hasta u
function longitudArco(u, a, f) {
  const N = 12; let s = 0, px = 1, py = 0;
  for (let i = 1; i <= N; i++) { const q = 1 - (1 - u) * i / N, y = Math.sqrt(Math.max(0, 1 - q * q)); s += Math.hypot((px - q) * a, (y - py) * f); px = q; py = y; }
  return s;
}

export function levantarSuperficies(rej) {
  const { plano, W } = rej, partes = plano.espacios.map(() => ({ suelo: new Malla(), pared: new Malla(), techo: new Malla() })), rects = [];
  for (const e of plano.espacios) {
    const q = e.texeles || TEXELES, qt = Math.min(3, q), nave = e.boveda && e.boveda.tipo === 'catedral', p = e.piso, P = rej.pisos[p], out = partes[e.id], celdas = [];
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const r of e.rects) { x0 = Math.min(x0, r[0]); z0 = Math.min(z0, r[1]); x1 = Math.max(x1, r[2]); z1 = Math.max(z1, r[3]); for (let z = r[1]; z < r[3]; z++) for (let x = r[0]; x < r[2]; x++) if (P.esp[z * W + x] === e.id) celdas.push([x, z, z * W + x]); }
    const suya = (x, z) => { const ix = Math.floor(x), iz = Math.floor(z), k = iz * W + ix; return P.esp[k] === e.id ? k : -1; };
    const rincon = (x, z) => { // sombra de los rincones: distancia al muro más cercano
      let m = 1.2; const ix = Math.floor(x), iz = Math.floor(z);
      for (let j = iz - 1; j <= iz + 1; j++) for (let i = ix - 1; i <= ix + 1; i++) if (P.esp[j * W + i] < 0) m = Math.min(m, Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - z, 0, z - j - 1)));
      return 0.5 + 0.5 * Math.sqrt(m / 1.2);
    };
    const rs = { e: e.id, w: (x1 - x0) * q, h: (z1 - z0) * q, punto: (i, j, o) => { const x = x0 + (i + 0.5) / q, z = z0 + (j + 0.5) / q, k = suya(x, z); if (k < 0) return false; o[0] = x; o[1] = rej.sueloDe(p, k, x, z) + 0.05; o[2] = z; o[3] = 0; o[4] = 1; o[5] = 0; o[6] = rincon(x, z); return true; } };
    const rt = { e: e.id, w: (x1 - x0) * qt, h: (z1 - z0) * qt, punto: (i, j, o) => { const x = x0 + (i + 0.5) / qt, z = z0 + (j + 0.5) / qt, k = suya(x, z); if (k < 0) return false; const n = normalTecho(rej, e, p, k, x, z, x, z); o[0] = x + n[0] * 0.12; o[1] = rej.techo(e, x, z, p, k) - 0.12; o[2] = z + n[2] * 0.12; o[3] = n[0]; o[4] = n[1]; o[5] = n[2]; o[6] = 0.55 + 0.3 * (rincon(x, z) - 0.5); return true; } };
    rects.push(rs, rt);
    const lu = (r, d, x, z) => [r.x + (x - x0) * d, r.y + (z - z0) * d];

    for (const [x, z, k] of celdas) {
      // --- suelo
      const poner = rs, y = P.suelo[k];
      const rampa = P.rampa.get(k);
      if (rampa) {
        const b = rampa, ejeX = b.eje === 'x', sg = b.hasta > b.desde ? 1 : -1;
        for (let m = 0; m < 2; m++) { // dos peldaños por metro
          const a0 = (ejeX ? x : z) + m * 0.5, a1 = a0 + 0.5, alta = sg > 0 ? a0 : a1, t = ejeX ? [a0, z, a1, z + 1] : [x, a0, x + 1, a1];
          const yh = rej._rampa(b, ejeX ? alta : x, ejeX ? z : alta) - 0.0001, yb = rej._rampa(b, ejeX ? alta + sg * 0.5 : x, ejeX ? z : alta + sg * 0.5), y2 = (yh + yb) / 2;
          out.suelo.quad([[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]].map(c => [c[0], y2, c[1], c[0], -c[1], lu, c]).map(v => [v[0], v[1], v[2], v[3], v[4], [rs, v[0], v[2], q]]), [0, 1, 0]);
          if (yh - yb > 0.02) { // tabica, en el borde de abajo
            const f = alta + sg * 0.5, ys = y2, yi = y2 - (yh - yb), c = ejeX ? [[f, z], [f, z + 1]] : [[x, f], [x + 1, f]];
            out.suelo.quad([[...c[0], ys], [...c[1], ys], [...c[1], yi], [...c[0], yi]].map(v => [v[0], v[2], v[1], ejeX ? v[1] : v[0], v[2], [rs, v[0] + (ejeX ? sg * 0.12 : 0), v[1] + (ejeX ? 0 : sg * 0.12), q]]), ejeX ? [sg, 0, 0] : [0, 0, sg]);
          }
        }
      } else out.suelo.quad([[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]].map(c => [c[0], y, c[1], c[0], -c[1], [rs, c[0], c[1], q]]), [0, 1, 0]);

      // --- techo: 2 × 2 por celda; en los vanos de puerta, más tiras para que el arco salga redondo
      const pu = P.puerta[k] >= 0 ? rej.puertas[P.puerta[k]] : null, nx = pu ? (pu.eje === 'x' ? 1 : 8) : 2, nz = pu ? (pu.eje === 'x' ? 8 : 1) : 2, ax = 1 / nx, az = 1 / nz;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const cx = x + (i + 0.5) * ax, cz = z + (j + 0.5) * az, uvT = uvTecho(rej, e, p, k, cx, cz), vs = [], ns = [];
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const vx = x + (i + a) * ax, vz = z + (j + b) * az; vs.push([vx, rej.techo(e, vx, vz, p, k), vz, ...uvT(vx, vz), [rt, vx, vz, qt]]); ns.push(normalTecho(rej, e, p, k, vx, vz, cx, cz)); }
        out.techo.quad(vs, normalTecho(rej, e, p, k, cx, cz, cx, cz), ns);
      }
    }

    // --- muros: tramos seguidos de celdas con algo que tapar en el mismo lado
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const lineas = new Map();
      for (const c of celdas) { const f = dx ? c[0] : c[1]; if (!lineas.has(f)) lineas.set(f, []); lineas.get(f).push(c); }
      for (const [f, l] of lineas) {
        l.sort((a, b) => (dx ? a[1] - b[1] : a[0] - b[0]));
        const fijo = f + (dx > 0 || dz > 0 ? 1 : 0), n = [-dx, 0, -dz];
        let tramo = null;
        const cerrar = () => { if (tramo) levantarTramo(tramo); tramo = null; };
        for (const [x, z, k] of l) {
          const t = dx ? z : x, v = rej.vecina(p, x, z, dx, dz, P.suelo[k]);
          const puerta = P.puerta[k] >= 0 || (v && rej.pisos[v.p].puerta[v.k] >= 0), partesM = [], N = puerta ? 8 : 2;
          const perfil = g => Array.from({ length: N + 1 }, (_, i) => { const s = t + i / N, px = dx ? fijo : s, pz = dx ? s : fijo; return g(px, pz, dx ? px - dx * 0.001 : px, dx ? pz : pz - dz * 0.001); });
          const hMio = (a, b) => rej.techo(e, a, b, p, k), sMio = (a, b) => (P.rampa.has(k) ? rej.sueloDe(p, k, a, b) - 0.3 : P.suelo[k]);
          if (!v) partesM.push([perfil(sMio), perfil(hMio)]);
          else {
            const sv = P.esp[v.k] === e.id && v.p === p ? P.suelo[v.k] : v.suelo;
            if (!P.rampa.has(k) && !v.e.bajada && sv > P.suelo[k] + 0.01) { const rv = rej.pisos[v.p].rampa.get(v.k); if (!rv || (rv.eje === 'x') !== !!dx) partesM.push([perfil(sMio), perfil((x2, z2) => rej.sueloDe(v.p, v.k, x2, z2))]); }
            if (v.e !== e || nave || P.puerta[k] !== rej.pisos[v.p].puerta[v.k]) { const a = perfil((x2, z2) => rej.techo(v.e, x2, z2, v.p, v.k)), b = perfil(hMio); if (b.some((h, i) => h > a[i] + 0.03)) partesM.push([a, b.map((h, i) => Math.max(h, a[i]))]); }
          }
          if (!partesM.length) { cerrar(); continue; }
          if (tramo && tramo.fin !== t) cerrar();
          if (!tramo) tramo = { ini: t, fin: t, celdas: [], y0: 1e9, y1: -1e9 };
          tramo.fin = t + 1; tramo.celdas.push([t, N, partesM]);
          for (const [a, b] of partesM) { tramo.y0 = Math.min(tramo.y0, ...a); tramo.y1 = Math.max(tramo.y1, ...b); }
        }
        cerrar();
        function levantarTramo(T) {
          const r = { e: e.id, w: (T.fin - T.ini) * q, h: Math.max(1, Math.ceil((T.y1 - T.y0) * q)), punto(i, j, o) {
            const s = T.ini + (i + 0.5) / q, x = (dx ? fijo : s) + n[0] * 0.06, z = (dx ? s : fijo) + n[2] * 0.06, k = suya(x, z); if (k < 0) return false;
            const su = rej.sueloDe(p, k, x, z), te = rej.techo(e, x, z, p, k), y = T.y0 + (j + 0.5) / q; if (y > te + 0.4 || y < su - 0.4) return false;
            o[0] = x; o[1] = Math.min(te - 0.06, Math.max(su + 0.04, y)); o[2] = z; o[3] = n[0]; o[4] = 0; o[5] = n[2];
            const a = Math.min(1.4, o[1] - su, 1.4), b = Math.min(s - T.ini, T.fin - s, 1); o[6] = (0.5 + 0.5 * Math.sqrt(Math.max(0, a) / 1.4)) * (0.65 + 0.35 * Math.sqrt(b)); return true;
          } };
          rects.push(r);
          for (const [t, N, lista] of T.celdas) for (const [a, b] of lista) for (let i = 0; i < N; i++) {
            if (b[i] - a[i] < 0.005 && b[i + 1] - a[i + 1] < 0.005) continue;
            const s0 = t + i / N, s1 = t + (i + 1) / N, V = (s, y) => [dx ? fijo : s, y, dx ? s : fijo, dx ? s * dx : -s * dz, y, [r, s, y, 0, T.ini, T.y0]];
            out.pared.quad([V(s0, a[i]), V(s1, a[i + 1]), V(s1, b[i + 1]), V(s0, b[i])], n);
          }
        }
      }
    }
    // cierra las coordenadas de luz cuando se sepa dónde cae cada rect
    out.cerrar = medida => { for (const m of [out.suelo, out.pared, out.techo]) { const l = m.luz, nuevo = []; for (let i = 0; i < l.length; i += 2) { const d = l[i]; let u, v; if (d[3]) [u, v] = lu(d[0], d[3], d[1], d[2]); else { u = d[0].x + (d[1] - d[4]) * q; v = d[0].y + (d[2] - d[5]) * q; } nuevo.push(u / medida.ancho, v / medida.alto); } m.luz = nuevo; } };
  }
  return { partes, rects };
}

function normalTecho(rej, e, p, k, x, z, cx, cz) { // la pendiente se toma un poco hacia el centro del cuadro, para respetar las aristas
  const vx = x + (cx - x) * 0.15, vz = z + (cz - z) * 0.15, d = 0.06, s = (a, b) => rej.techo(e, a, b, p, k);
  const gx = (s(vx + d, vz) - s(vx - d, vz)) / (2 * d), gz = (s(vx, vz + d) - s(vx, vz - d)) / (2 * d), l = Math.hypot(gx, 1, gz);
  return [gx / l, -1 / l, gz / l];
}
// La foto del techo sigue la curva de la bóveda para no estirarse en los arranques
function uvTecho(rej, e, p, k, cx, cz) {
  const b = e.boveda, f = e.alto - e.arranque;
  if (rej.pisos[p].puerta[k] >= 0 || b.tipo === 'plana') return (x, z) => [x, z];
  if (b.tipo === 'pasillo') { const g = 0.05, gx = rej.distMuro(p, cx + 0.2, cz) - rej.distMuro(p, cx - 0.2, cz), gz = rej.distMuro(p, cx, cz + 0.2) - rej.distMuro(p, cx, cz - 0.2); return Math.abs(gx) > Math.abs(gz) + g ? (x, z) => [z, longitudArco(1 - rej.distMuro(p, x, z) / 1.5, 1.5, f)] : Math.abs(gz) > g ? (x, z) => [x, longitudArco(1 - rej.distMuro(p, x, z) / 1.5, 1.5, f)] : (x, z) => [x, z]; }
  const r = e.rects[0], arcoEn = (t, c, a) => { const u = Math.max(-1, Math.min(1, (t - c) / a)); return u < 0 ? longitudArco(-u, a, f) : -longitudArco(u, a, f); };
  if (b.tipo === 'canon') { const enX = e.bajada ? e.bajada.eje === 'z' : r[2] - r[0] <= r[3] - r[1], c = enX ? (r[0] + r[2]) / 2 : (r[1] + r[3]) / 2, a = (enX ? r[2] - r[0] : r[3] - r[1]) / 2; return enX ? (x, z) => [z, arcoEn(x, c, a)] : (x, z) => [x, arcoEn(z, c, a)]; }
  const v = rej.vano(e, cx, cz), ox = cx - v.u * v.lw / 2, oz = cz - v.v * v.ld / 2;
  if (v.alto) { const g = v.alto - v.arranque, en = (t, c, a) => { const u = Math.max(-1, Math.min(1, (t - c) / a)); return Math.sign(-u || 1) * longitudArco(Math.abs(u), a, g); }; return Math.abs(v.u) < Math.abs(v.v) ? (x, z) => [z, en(x, ox, v.lw / 2)] : (x, z) => [x, en(z, oz, v.ld / 2)]; }
  return Math.abs(v.u) < Math.abs(v.v) ? (x, z) => [z, arcoEn(x, ox, v.lw / 2)] : (x, z) => [x, arcoEn(z, oz, v.ld / 2)];
}
