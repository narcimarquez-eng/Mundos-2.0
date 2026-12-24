// Rejilla de una mazmorra: qué celda está abierta, a qué altura queda el suelo y el techo, y todo lo que se pregunta
// sobre eso (choques, rayos, rutas, salas a la vista). Sin Three.js: vale en un worker y en los tests.
// Coordenadas locales del plano (ver js/mazmorras/plano.js); y = 0 es el suelo del piso 0.
import { ALTO_PISO } from './plano.js';
import { techoCatedral, tramoCatedral } from './catedral.js';

const lim = (v, a, b) => (v < a ? a : v > b ? b : v);
const arco = u => Math.sqrt(Math.max(0, 1 - u * u));

export class Rejilla {
  constructor(plano) {
    this.plano = plano;
    const W = this.W = plano.ancho, L = this.L = plano.largo, n = W * L;
    this.pisos = Array.from({ length: plano.pisos }, () => ({ esp: new Int16Array(n).fill(-1), suelo: new Float32Array(n), puerta: new Int16Array(n).fill(-1), obs: new Map(), rampa: new Map() }));
    // pisos de más que hay que mirar hacia abajo: una catedral ocupa la altura de varios
    this.saltos = Math.ceil(plano.espacios.reduce((m, e) => Math.max(m, e.alto), 0) / ALTO_PISO);
    for (const e of plano.espacios) {
      const P = this.pisos[e.piso], y0 = -e.piso * ALTO_PISO;
      for (const r of e.rects) for (let z = r[1]; z < r[3]; z++) for (let x = r[0]; x < r[2]; x++) { const k = z * W + x; P.esp[k] = e.id; P.suelo[k] = y0; }
      for (const d of e.desniveles || []) for (let z = d.rect[1]; z < d.rect[3]; z++) for (let x = d.rect[0]; x < d.rect[2]; x++) { const k = z * W + x; if (P.esp[k] !== e.id) continue; if (d.rampa) { P.rampa.set(k, d.rampa); P.suelo[k] = this._rampa(d.rampa, x + 0.5, z + 0.5); } else P.suelo[k] = y0 + d.suelo; }
      if (e.bajada) for (const r of e.rects) for (let z = r[1]; z < r[3]; z++) for (let x = r[0]; x < r[2]; x++) { P.suelo[z * W + x] = this._bajada(e, x + 0.5, z + 0.5); P.rampa.set(z * W + x, e.bajada); }
    }
    // vano de cada puerta: 3 celdas en la línea del muro
    this.puertas = plano.puertas.map((p, i) => {
      const cx = Math.floor(p.x), cz = Math.floor(p.z), celdas = [];
      for (let k = -1; k <= 1; k++) celdas.push((cz + (p.eje === 'x' ? k : 0)) * W + cx + (p.eje === 'x' ? 0 : k));
      for (const c of celdas) this.pisos[p.piso].puerta[c] = i;
      return { ...p, i, celdas, abierta: p.tipo === 'arco', cx, cz };
    });
    for (const p of this.puertas) { // espacios a los dos lados del vano
      const P = this.pisos[p.piso], d = p.eje === 'x' ? 1 : W, c = p.celdas[1];
      p.lados = [...new Set([c - d, c, c + d].map(k => P.esp[k]).filter(i => i >= 0))];
    }
    this.obstaculos = [];
    this._cacheTecho = new Map();
  }
  _bajada(e, x, z) { return this._rampa(e.bajada, x, z); }
  _rampa(b, x, z) { const t = (b.eje === 'x' ? x : z); return b.y0 + (b.y1 - b.y0) * lim((t - b.desde) / (b.hasta - b.desde), 0, 1); }

  // Obstáculo quieto: { x, z, r } o { x, z, hx, hz }, entre y0 e y1. Con `rayo: false` no tapa la luz
  obstaculo(o) {
    this.obstaculos.push(o);
    const mx = o.r || o.hx, mz = o.r || o.hz, P = this.pisos[o.piso].obs;
    for (let z = Math.floor(o.z - mz - 0.6); z <= Math.floor(o.z + mz + 0.6); z++) for (let x = Math.floor(o.x - mx - 0.6); x <= Math.floor(o.x + mx + 0.6); x++) { const k = z * this.W + x; if (!P.has(k)) P.set(k, []); P.get(k).push(o); }
    return o;
  }

  sueloDe(p, k, x, z) { const P = this.pisos[p], b = P.rampa.get(k); return b ? this._rampa(b, x, z) : P.suelo[k]; }
  // Celda abierta que contiene el punto (y = altura de los pies o del cuerpo). La escalera es del piso de arriba y llega
  // hasta el suelo del de abajo, así que se mira en todos los pisos cercanos.
  celda(x, y, z, margen = 1) {
    const ix = Math.floor(x), iz = Math.floor(z);
    if (ix < 0 || iz < 0 || ix >= this.W || iz >= this.L) return null;
    const k = iz * this.W + ix, p0 = lim(Math.round(-(y - 3) / ALTO_PISO), 0, this.pisos.length - 1);
    for (let j = 0; j < 3 + this.saltos; j++) {
      const p = j === 1 ? p0 - 1 : j ? p0 + j - 1 : p0, P = this.pisos[p]; if (!P || P.esp[k] < 0) continue;
      const s = this.sueloDe(p, k, x, z), e = this.plano.espacios[P.esp[k]];
      // el techo se mide desde el suelo de la sala, no desde el fondo de un foso ni por encima: si no, un pasillo que pase
      // sobre ella tendría muros que no frenan
      if (y >= s - margen && y <= (e.tipo === 'escalera' ? s : Math.max(s, -e.piso * ALTO_PISO)) + e.alto + 0.6) return { p, k, ix, iz, e, suelo: s };
    }
    return null;
  }
  // Celda vecina por la que se puede pasar (aunque haya un desnivel grande dentro de la misma sala)
  vecina(p, ix, iz, dx, dz, y) {
    const nx = ix + dx, nz = iz + dz; if (nx < 0 || nz < 0 || nx >= this.W || nz >= this.L) return null;
    const k = nz * this.W + nx, P = this.pisos[p], id = P.esp[k];
    if (id >= 0 && id === P.esp[iz * this.W + ix]) return { p, k, ix: nx, iz: nz, e: this.plano.espacios[id], suelo: P.suelo[k] };
    return this.celda(nx + 0.5, y + 0.3, nz + 0.5, 1.2);
  }

  // Altura del techo en un punto de un espacio (bóveda de arista, de cañón, plana o de pasillo)
  techo(e, x, z, p, k) {
    const b = e.boveda, puerta = this.pisos[p].puerta[k];
    const base = -e.piso * ALTO_PISO, f = e.alto - e.arranque;
    if (puerta >= 0) { const q = this.puertas[puerta], u = lim(q.eje === 'x' ? z - q.z : x - q.x, -1.5, 1.5) / 1.5; return q.y + 2.05 + 0.95 * arco(u); }
    if (e.tipo === 'escalera') { const r = e.rects[0], u = e.bajada.eje === 'x' ? (z - (r[1] + r[3]) / 2) / 1.5 : (x - (r[0] + r[2]) / 2) / 1.5; return this._bajada(e, x, z) + e.arranque + f * arco(lim(u, -1, 1)); }
    if (b.tipo === 'pasillo') return base + e.arranque + f * arco(1 - this.distMuro(p, x, z) / 1.5);
    if (b.tipo === 'plana') return base + e.alto;
    if (b.tipo === 'catedral') return base + techoCatedral(e, x, z, k % this.W, (k / this.W) | 0);
    const r = e.rects[0], w = r[2] - r[0], d = r[3] - r[1];
    if (b.tipo === 'canon') { const u = w <= d ? (x - (r[0] + r[2]) / 2) / (w / 2) : (z - (r[1] + r[3]) / 2) / (d / 2); return base + e.arranque + f * arco(lim(u, -1, 1)); }
    const { u, v } = this.vano(e, x, z);
    return base + e.arranque + f * Math.max(arco(u), arco(v));
  }
  // Posición dentro de su tramo de bóveda: u, v de -1 a 1
  vano(e, x, z, ix, iz) {
    if (e.boveda.tipo === 'catedral') return tramoCatedral(e, x, z, ix, iz);
    const r = e.rects[0], { nx = 1, nz = 1 } = e.boveda, lw = (r[2] - r[0]) / nx, ld = (r[3] - r[1]) / nz;
    const i = lim(Math.floor((x - r[0]) / lw), 0, nx - 1), j = lim(Math.floor((z - r[1]) / ld), 0, nz - 1);
    return { u: lim((x - r[0] - i * lw) / lw * 2 - 1, -1, 1), v: lim((z - r[1] - j * ld) / ld * 2 - 1, -1, 1), lw, ld };
  }
  // Distancia al muro más cercano, hasta 1,5 m
  distMuro(p, x, z) {
    const c = (Math.round(x * 4) * 4096 + Math.round(z * 4)) * 8 + p, g = this._cacheTecho.get(c); if (g !== undefined) return g;
    const P = this.pisos[p]; let m = 1.5;
    for (let iz = Math.floor(z - 1.5); iz <= Math.floor(z + 1.5); iz++) for (let ix = Math.floor(x - 1.5); ix <= Math.floor(x + 1.5); ix++) {
      const k = iz * this.W + ix;
      if (P.esp[k] >= 0) continue;
      const dx = Math.max(ix - x, 0, x - ix - 1), dz = Math.max(iz - z, 0, z - iz - 1), q = Math.hypot(dx, dz);
      if (q < m) m = q;
    }
    this._cacheTecho.set(c, m); return m;
  }

  // ¿Tapa esta celda un cuerpo que va de y a y + alto? (celda maciza, escalón alto o puerta cerrada)
  _tapa(ix, iz, y, alto, paso) {
    const x = ix + 0.5, z = iz + 0.5;
    const c = this.celda(x, y + 0.2, z, paso + 0.2);
    if (!c) { const h = this.celda(x, y - 1, z, 20); return !(h && h.suelo < y); } // un pozo no frena: se cae en él
    const q = this.pisos[c.p].puerta[c.k];
    if (q >= 0 && !this.puertas[q].abierta) return true;
    return c.suelo > y + paso;
  }
  // Mantiene un cuerpo (cilindro) fuera de los muros y sobre el suelo. Misma forma que MundoSDK.resolverCapsula
  resolver(pos, vel, o = {}) {
    const radio = Math.min(o.radio || 0.45, 0.95), alto = o.alto || 1.75, paso = o.pasoAlto ?? 0.65;
    let choco = false;
    const empujar = (nx, nz, pen) => { pos.x += nx * pen; pos.z += nz * pen; choco = true; if (vel) { const v = vel.x * nx + vel.z * nz; if (v < 0) { vel.x -= nx * v; vel.z -= nz * v; } } };
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      let mp = 1e-5, mx = 0, mz = 0;
      const probar = (dx, dz, r, caja) => { // vector del punto más cercano al centro
        const d = Math.hypot(dx, dz); let pen, nx, nz;
        if (d > 1e-5) { pen = r - d; nx = dx / d; nz = dz / d; } else if (caja) { const ox = caja.hx - Math.abs(caja.lx), oz = caja.hz - Math.abs(caja.lz); if (ox < oz) { nx = caja.lx < 0 ? -1 : 1; nz = 0; pen = ox + r; } else { nz = caja.lz < 0 ? -1 : 1; nx = 0; pen = oz + r; } } else return;
        if (pen > mp) { mp = pen; mx = nx; mz = nz; }
      };
      const x0 = Math.floor(pos.x - radio), x1 = Math.floor(pos.x + radio), z0 = Math.floor(pos.z - radio), z1 = Math.floor(pos.z + radio);
      for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
        if (!this._tapa(ix, iz, pos.y, alto, paso)) continue;
        const cx = lim(pos.x, ix, ix + 1), cz = lim(pos.z, iz, iz + 1);
        probar(pos.x - cx, pos.z - cz, radio, { hx: 0.5, hz: 0.5, lx: pos.x - ix - 0.5, lz: pos.z - iz - 0.5 });
      }
      for (const b of this.cerca(pos.x, pos.y, pos.z)) {
        if (b.desactivado || pos.y >= b.y1 - Math.min(paso, 0.3) || pos.y + alto <= b.y0) continue;
        if (b.r) probar(pos.x - b.x, pos.z - b.z, b.r + radio, Math.hypot(pos.x - b.x, pos.z - b.z) < 1e-5 ? { hx: b.r, hz: b.r, lx: 0.01, lz: 0 } : null);
        else { const lx = pos.x - b.x, lz = pos.z - b.z; probar(lx - lim(lx, -b.hx, b.hx), lz - lim(lz, -b.hz, b.hz), radio, { hx: b.hx, hz: b.hz, lx, lz }); }
      }
      if (mp <= 1e-5 || (mx === 0 && mz === 0)) break;
      empujar(mx, mz, mp);
    }
    const s = this.suelo(pos.x, pos.y, pos.z, paso);
    let enSuelo = false;
    if (s) {
      if (pos.y + alto > s.techo) { pos.y = Math.max(s.altura, s.techo - alto); if (vel && vel.y > 0) vel.y = 0; }
      // en una bajada se queda pegado a los peldaños
      if (pos.y <= s.altura + (s.rampa && (!vel || vel.y <= 0.1) ? 0.35 : 0.04) && (!vel || vel.y <= 0.1)) { pos.y = s.altura; if (vel && vel.y < 0) vel.y = 0; enSuelo = true; }
    }
    return { enSuelo, choco, suelo: s };
  }
  cerca(x, y, z) {
    const c = this.celda(x, y + 0.2, z), p = c ? c.p : lim(Math.round(-(y - 3) / ALTO_PISO), 0, this.pisos.length - 1), k = Math.floor(z) * this.W + Math.floor(x);
    return this.pisos[p].obs.get(k) || [];
  }
  suelo(x, y, z, paso = 0.65) {
    let c = this.celda(x, y, z, paso + 0.05) || this.celda(x, y, z, 14);
    if (!c) return null;
    let altura = c.suelo, objeto = null;
    for (const b of this.cerca(x, y, z)) if (!b.desactivado && b.y1 <= y + 0.35 && b.y1 > altura && (b.r ? Math.hypot(x - b.x, z - b.z) < b.r : Math.abs(x - b.x) < b.hx && Math.abs(z - b.z) < b.hz)) { altura = b.y1; objeto = b; }
    return { altura, techo: this.techo(c.e, x, z, c.p, c.k), espacio: c.e, celda: c, objeto, rampa: this.pisos[c.p].rampa.get(c.k) };
  }

  // Primer choque de un rayo con muros, suelo, techo, puertas cerradas y obstáculos: { t, nx, ny, nz } o null.
  // `tapaCol`: escala de los obstáculos (la luz los mira un poco más finos para no sombrear su propia superficie).
  rayo(ox, oy, oz, dx, dy, dz, max, o = {}) {
    let t = 0, ix = Math.floor(ox), iz = Math.floor(oz), nx = 0, nz = 0;
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix1 = dx ? Math.abs(1 / dx) : Infinity, iz1 = dz ? Math.abs(1 / dz) : Infinity;
    let tx = dx ? (dx > 0 ? ix + 1 - ox : ox - ix) * ix1 : Infinity, tz = dz ? (dz > 0 ? iz + 1 - oz : oz - iz) * iz1 : Infinity;
    const esc = o.tapaCol || 1; let ult = null, golpe = null;
    for (let paso = 0; paso < 400 && t <= max; paso++) {
      const y = oy + dy * t, sal = Math.min(tx, tz, max), ym = oy + dy * (t + sal) / 2;
      const c = this.celda(ix + 0.5, ym, iz + 0.5, 0.4);
      if (!c) return golpe && golpe.t < t ? golpe : { t, nx, ny: 0, nz };
      // el muro que hay encima de los arcos de una catedral, y sus bóvedas
      if (c.e.boveda && c.e.boveda.tipo === 'catedral') { const tm = (t + sal) / 2, h = this.techo(c.e, lim(ox + dx * tm, ix + 0.01, ix + 0.99), lim(oz + dz * tm, iz + 0.01, iz + 0.99), c.p, c.k); if (ym > h + 0.05) return golpe && golpe.t < t ? golpe : { t, nx, ny: 0, nz }; }
      const q = this.pisos[c.p].puerta[c.k];
      if (q >= 0) { const u = this.puertas[q]; if (!u.abierta && !o.puertas) return { t: t + 0.4 * (t > 0), nx, ny: 0, nz, puerta: u }; if (t > 0 && y > u.y + 3) return { t, nx, ny: 0, nz }; }
      const obs = this.pisos[c.p].obs.get(c.k);
      if (obs) for (const b of obs) {
        if (b === ult || b.desactivado || (o.luz && b.rayo === false)) continue;
        let tb;
        if (b.r) { const ex = ox - b.x, ez = oz - b.z, R = b.r * esc, A = dx * dx + dz * dz, B = ex * dx + ez * dz, C = ex * ex + ez * ez - R * R, D = B * B - A * C; if (A < 1e-9 || D < 0) continue; tb = (-B - Math.sqrt(D)) / A; if (tb < 1e-3 && C < 0) continue; }
        else { let a = -Infinity, z = Infinity; for (const [p0, d0, h, ce] of [[ox, dx, b.hx * esc, b.x], [oz, dz, b.hz * esc, b.z]]) { if (Math.abs(d0) < 1e-9) { if (Math.abs(p0 - ce) > h) { z = -1; } continue; } let t0 = (ce - h - p0) / d0, t1 = (ce + h - p0) / d0; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); z = Math.min(z, t1); } if (z < a) continue; tb = a; }
        if (tb < 1e-3 || tb > max) continue;
        const yb = oy + dy * tb; if (yb > b.y1 || yb < b.y0) continue;
        if (!golpe || tb < golpe.t) { const px = ox + dx * tb - b.x, pz = oz + dz * tb - b.z, l = Math.hypot(px, pz) || 1; golpe = { t: tb, nx: px / l, ny: 0, nz: pz / l, obstaculo: b }; }
      }
      if (golpe && golpe.t <= sal) return golpe;
      const ys = oy + dy * sal;
      if (dy < 0 && ys < c.suelo) { const ts = (c.suelo - oy) / dy; return { t: Math.max(t, ts), nx: 0, ny: 1, nz: 0 }; }
      if (dy > 0 && !o.luz) { const h = this.techo(c.e, lim(ox + dx * sal, ix + 0.01, ix + 0.99), lim(oz + dz * sal, iz + 0.01, iz + 0.99), c.p, c.k); if (ys > h) return { t: Math.max(t, (h - oy) / dy), nx: 0, ny: -1, nz: 0 }; }
      if (sal >= max) return null;
      if (tx < tz) { t = tx; tx += ix1; ix += sx; nx = -sx; nz = 0; } else { t = tz; tz += iz1; iz += sz; nx = 0; nz = -sz; }
    }
    return null;
  }
  // ¿Llega la luz (o la vista) de un punto a otro?
  libre(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); if (d < 0.05) return true;
    const h = this.rayo(ax, ay, az, dx / d, dy / d, dz / d, d - 0.04, { luz: true, puertas: true, tapaCol: 0.93 });
    return !h || h.t >= d - 0.05;
  }

  // --- Rutas -------------------------------------------------------------
  // Camino andando de un punto a otro ({x, y, z}), con las puertas cerradas como muro salvo `abrePuertas`. Lista de puntos o null.
  ruta(a, b, o = {}) {
    const A = this.celda(a.x, a.y + 0.3, a.z), B = this.celda(b.x, b.y + 0.3, b.z); if (!A || !B) return null;
    const N = this.W * this.L, meta = B.p * N + B.k, ini = A.p * N + A.k, g = new Map([[ini, 0]]), de = new Map(), F = [], S = [];
    const h = s => { const k = s % N; return Math.hypot(k % this.W - B.ix, ((k / this.W) | 0) - B.iz); };
    const meter = (f, s) => { let i = F.length; F.push(f); S.push(s); while (i) { const q = (i - 1) >> 1; if (F[q] <= f) break; F[i] = F[q]; S[i] = S[q]; i = q; } F[i] = f; S[i] = s; };
    const sacar = () => { const r = S[0], f = F.pop(), s = S.pop(), m = F.length; if (m) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && F[c + 1] < F[c]) c++; if (F[c] >= f) break; F[i] = F[c]; S[i] = S[c]; i = c; } F[i] = f; S[i] = s; } return r; };
    meter(h(ini), ini); const visto = new Set();
    while (F.length) {
      const s = sacar(); if (visto.has(s)) continue; visto.add(s);
      if (s === meta) { const c = []; for (let q = s; q !== undefined; q = de.get(q)) { const k = q % N, p = (q / N) | 0; c.push({ x: k % this.W + 0.5, y: this.pisos[p].suelo[k], z: ((k / this.W) | 0) + 0.5, p, k }); } c.reverse(); c[c.length - 1] = { ...b }; return this._recortar(a, c); }
      const p = (s / N) | 0, k = s % N, ix = k % this.W, iz = (k / this.W) | 0, y = this.pisos[p].suelo[k], g0 = g.get(s);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = this.vecina(p, ix, iz, dx, dz, y); if (!v || Math.abs(v.suelo - y) > 0.8) continue;
        const q = this.pisos[v.p].puerta[v.k]; if (q >= 0 && !this.puertas[q].abierta && !(o.abrePuertas && (o.abrePuertas === true || o.abrePuertas(this.puertas[q])))) continue;
        const t = v.p * N + v.k, c = this._estorbo(v) * 6 + 1, n = g0 + c;
        if (c < 7 && n < (g.get(t) ?? 1e9)) { g.set(t, n); de.set(t, s); meter(n + h(t), t); }
      }
    }
    return null;
  }
  _estorbo(v) { // 0 libre, 1 ocupada; pegado a un muro cuesta un poco más
    const obs = this.pisos[v.p].obs.get(v.k);
    if (obs) for (const b of obs) if (!b.desactivado && b.y1 > v.suelo + 0.4 && b.y0 < v.suelo + 1.6) { const dx = Math.max(0, Math.abs(v.ix + 0.5 - b.x) - (b.r || b.hx)), dz = Math.max(0, Math.abs(v.iz + 0.5 - b.z) - (b.r || b.hz)); if (Math.hypot(dx, dz) < 0.45) return 1; }
    const P = this.pisos[v.p], W = this.W; let m = 0; for (const d of [1, -1, W, -W]) if (P.esp[v.k + d] < 0) m = 0.12; return m;
  }
  _recortar(a, c) { // quita los puntos que sobran: los que se ven en línea recta con sitio para el cuerpo
    const out = []; let i = 0, act = a;
    const recta = (p, q) => { const d = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(d / 0.4); for (let k = 1; k <= n; k++) { const x = p.x + (q.x - p.x) * k / n, z = p.z + (q.z - p.z) * k / n, y = p.y + (q.y - p.y) * k / n, s = { x, y, z }; if (this.resolver(s, null, { radio: 0.4 }).choco || Math.abs(s.y - y) > 0.8) return false; } return true; };
    while (i < c.length) { let j = i; for (let k = Math.min(c.length - 1, i + 24); k > i; k--) if (Math.abs(c[k].y - act.y) < 0.6 && recta(act, c[k])) { j = k; break; } out.push({ x: c[j].x, y: c[j].y, z: c[j].z }); act = c[j]; i = j + 1; }
    return out;
  }

  // --- Qué se ve ---------------------------------------------------------
  // Huecos entre espacios vecinos: rectángulos por los que se ve (y se dibuja) el de al lado
  huecos() {
    if (this._huecos) return this._huecos;
    const m = new Map();
    this.pisos.forEach((P, p) => { for (let iz = 0; iz < this.L; iz++) for (let ix = 0; ix < this.W; ix++) { const k = iz * this.W + ix, a = P.esp[k]; if (a < 0) continue; for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const v = this.vecina(p, ix, iz, dx, dz, P.suelo[k]); if (!v || v.e.id === a) continue;
      const A = Math.min(a, v.e.id), B = Math.max(a, v.e.id), fijo = dx ? ix + (dx > 0) : iz + (dz > 0), cl = `${A}|${B}|${dx ? 'x' : 'z'}|${fijo}`;
      const e = this.plano.espacios[a], y0 = Math.min(P.suelo[k], v.suelo) - 0.1, y1 = Math.min(P.suelo[k] + e.alto, v.suelo + v.e.alto) + 0.1, t = dx ? iz : ix;
      let h = m.get(cl); if (!h) m.set(cl, h = { a: A, b: B, eje: dx ? 'x' : 'z', fijo, t0: t, t1: t + 1, y0, y1, puerta: -1 });
      h.t0 = Math.min(h.t0, t); h.t1 = Math.max(h.t1, t + 1); h.y0 = Math.min(h.y0, y0); h.y1 = Math.max(h.y1, y1);
    } } });
    this._huecos = [...m.values()];
    for (const h of this._huecos) for (const d of this.puertas) if ((d.eje === 'x') === (h.eje === 'x') && Math.abs((h.eje === 'x' ? d.x : d.z) - h.fijo) < 0.6 && (h.eje === 'x' ? d.z : d.x) > h.t0 && (h.eje === 'x' ? d.z : d.x) < h.t1 && Math.abs(d.y - h.y0) < 1.5) h.puerta = d.i;
    this.vecinos = this.plano.espacios.map(() => []);
    for (const h of this._huecos) { this.vecinos[h.a].push([h.b, h]); this.vecinos[h.b].push([h.a, h]); }
    return this._huecos;
  }
  // Espacios a la vista desde `desde`: se pasa de hueco en hueco recortando la pantalla. `proyectar(x, y, z)` → [x, y, w]
  // en coordenadas de recorte de la cámara (js/mazmorras/mazmorra.js).
  visibles(desde, proyectar, tope = 24) {
    this.huecos();
    const out = new Set([desde]), pila = [];
    const ir = (id, r, prof) => {
      pila.push(id);
      for (const [v, h] of this.vecinos[id]) {
        if (pila.includes(v)) continue;
        const q = h.puerta >= 0 ? this.puertas[h.puerta] : null, cerrada = !!q && q.tipo === 'hoja' && !q.abierta && !(q.giro > 0);
        if (cerrada && this.pisos[q.piso].esp[q.celdas[1]] !== v) continue; // cerrada: solo se ve el vano, si es del otro lado
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9, det = 0;
        for (const t of [h.t0, h.t1]) for (const y of [h.y0, h.y1]) { const c = h.eje === 'x' ? proyectar(h.fijo, y, t) : proyectar(t, y, h.fijo); if (c[2] < 0.12) { det++; continue; } const X = c[0] / c[2], Y = c[1] / c[2]; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
        if (det === 4) continue;
        const n = det ? r : [Math.max(r[0], x0), Math.max(r[1], y0), Math.min(r[2], x1), Math.min(r[3], y1)];
        if (n[0] >= n[2] || n[1] >= n[3]) continue;
        out.add(v); if (!cerrada && prof < tope && out.size < 200) ir(v, n, prof + 1);
      }
      pila.pop();
    };
    ir(desde, [-1, -1, 1, 1], 0);
    return out;
  }
}
