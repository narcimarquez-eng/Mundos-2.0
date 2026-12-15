// troncos.mjs — Trozos de un tronco largo (un .glb) cortados por donde se quiera.
//
// El tronco del modelo va de pie, a lo largo de Y. cortarTronco() se queda con lo que hay entre dos alturas (desde,
// hasta): parte los triángulos que cruzan cada corte y tapa los extremos con la silueta exacta del tronco (un abanico
// desde su centro, que vale para la sección de un tronco). Las tapas llevan UV en disco (0..1 alrededor del centro) para
// la textura de los anillos. No usa Three.js: trabaja con arrays y se prueba en Node (test/troncos.test.js).
//
//   cortarTronco({ pos, nor, uv, idx }, desde, hasta) →
//     { pos, nor, uv, idx, grupos: [{ inicio, cuenta, material: 0 corteza | 1 corte }], largo, radio, centro }
//   El trozo queda centrado: y de -largo/2 a +largo/2 y el eje del tronco (el centro de los cortes) en x = z = 0.
//   elegirTramo(largoModelo, largo, semilla, margen) → [desde, hasta] de un trozo al azar (siempre el mismo por semilla)

const EPS = 1e-6;

// Recorta un polígono (lista de vértices { p:[x,y,z], n, t }) con el semiespacio y >= y0 (signo 1) o y <= y0 (signo -1).
// Devuelve el polígono recortado y, si el corte lo atraviesa, el segmento que queda sobre el plano.
function recortar(poli, y0, signo) {
  const fuera = v => signo * (v.p[1] - y0) < -EPS;
  const sale = [], enPlano = [];
  for (let i = 0; i < poli.length; i++) {
    const a = poli[i], b = poli[(i + 1) % poli.length];
    const aF = fuera(a), bF = fuera(b);
    if (!aF) sale.push(a);
    if (aF !== bF) {
      // siempre del vértice más bajo al más alto, para que dos triángulos vecinos den el mismo punto exacto
      const [u, w] = a.p[1] <= b.p[1] ? [a, b] : [b, a];
      const t = (y0 - u.p[1]) / ((w.p[1] - u.p[1]) || 1);
      const v = {
        p: [u.p[0] + (w.p[0] - u.p[0]) * t, y0, u.p[2] + (w.p[2] - u.p[2]) * t],
        n: [u.n[0] + (w.n[0] - u.n[0]) * t, u.n[1] + (w.n[1] - u.n[1]) * t, u.n[2] + (w.n[2] - u.n[2]) * t],
        t: [u.t[0] + (w.t[0] - u.t[0]) * t, u.t[1] + (w.t[1] - u.t[1]) * t]
      };
      sale.push(v); enPlano.push(v);
    }
  }
  return { poli: sale, segmento: enPlano.length === 2 ? enPlano : null };
}

// Une los segmentos sueltos de un corte en contornos cerrados
function unirContornos(segs) {
  const clave = p => Math.round(p[0] * 1e4) + ',' + Math.round(p[2] * 1e4);
  const vecinos = new Map();
  const add = (k, s) => { if (!vecinos.has(k)) vecinos.set(k, []); vecinos.get(k).push(s); };
  segs.forEach((s, i) => { s.i = i; add(clave(s[0].p), s); add(clave(s[1].p), s); });
  const usado = new Set(), contornos = [];
  for (const s0 of segs) {
    if (usado.has(s0.i)) continue;
    usado.add(s0.i);
    const ini = clave(s0[0].p), lista = [s0[0].p];
    let k = clave(s0[1].p), cerrado = false;
    for (let guard = 0; guard < segs.length + 2; guard++) {
      if (k === ini) { cerrado = true; break; }
      const sig = (vecinos.get(k) || []).find(s => !usado.has(s.i));
      if (!sig) break;
      usado.add(sig.i);
      const [a, b] = clave(sig[0].p) === k ? [sig[0], sig[1]] : [sig[1], sig[0]];
      lista.push(a.p); k = clave(b.p);
    }
    if (cerrado && lista.length >= 3) contornos.push(lista);
  }
  return contornos;
}

export function cortarTronco(malla, desde, hasta) {
  const { pos, nor, uv } = malla;
  const idx = malla.idx || Array.from({ length: pos.length / 3 }, (_, i) => i);
  const vert = i => ({ p: [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], n: nor ? [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]] : [0, 0, 1], t: uv ? [uv[i * 2], uv[i * 2 + 1]] : [0, 0] });
  const P = [], N = [], T = [];
  const segAbajo = [], segArriba = [];
  const tri = (a, b, c) => { for (const v of [a, b, c]) { P.push(...v.p); N.push(...v.n); T.push(...v.t); } };
  for (let f = 0; f < idx.length; f += 3) {
    let poli = [vert(idx[f]), vert(idx[f + 1]), vert(idx[f + 2])];
    const yMin = Math.min(poli[0].p[1], poli[1].p[1], poli[2].p[1]), yMax = Math.max(poli[0].p[1], poli[1].p[1], poli[2].p[1]);
    if (yMax < desde - EPS || yMin > hasta + EPS) continue;
    const r1 = recortar(poli, desde, 1); poli = r1.poli; if (r1.segmento) segAbajo.push(r1.segmento);
    if (poli.length < 3) continue;
    const r2 = recortar(poli, hasta, -1); poli = r2.poli; if (r2.segmento) segArriba.push(r2.segmento);
    for (let k = 1; k + 1 < poli.length; k++) tri(poli[0], poli[k], poli[k + 1]);
  }
  const nCorteza = P.length / 3;

  // Tapas: un abanico desde el centro de cada contorno; el mayor marca el eje y el radio del tronco
  const contAbajo = unirContornos(segAbajo), contArriba = unirContornos(segArriba);
  const centro = c => { let x = 0, z = 0; for (const p of c) { x += p[0]; z += p[2]; } return [x / c.length, z / c.length]; };
  const area = c => { let a = 0; for (let i = 0; i < c.length; i++) { const p = c[i], q = c[(i + 1) % c.length]; a += p[0] * q[2] - q[0] * p[2]; } return a / 2; };
  const mayor = cs => cs.reduce((m, c) => (!m || Math.abs(area(c)) > Math.abs(area(m)) ? c : m), null);
  const cA = mayor(contAbajo), cB = mayor(contArriba);
  const ejeA = cA ? centro(cA) : [0, 0], ejeB = cB ? centro(cB) : ejeA;
  const radioDe = c => { if (!c) return 0; const [cx, cz] = centro(c); let r = 0; for (const p of c) r += Math.hypot(p[0] - cx, p[2] - cz); return r / c.length; };
  const radio = Math.max(radioDe(cA), radioDe(cB)) || 0.2;
  const tapa = (cs, y, arriba) => {
    for (const c of cs) {
      const [cx, cz] = centro(c), R = Math.max(radio, radioDe(c)) * 1.02;
      // orden: visto desde fuera de la tapa (arriba: desde +Y; abajo: desde -Y), en sentido antihorario
      const antihorario = area(c) < 0; // en el plano XZ visto desde +Y, area < 0 es antihorario
      const pts = (antihorario === arriba) ? c : c.slice().reverse();
      const ny = arriba ? 1 : -1;
      const mid = { p: [cx, y, cz], n: [0, ny, 0], t: [0.5, 0.5] };
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const va = { p: a, n: [0, ny, 0], t: [0.5 + (a[0] - cx) / (2 * R), 0.5 + (a[2] - cz) / (2 * R)] };
        const vb = { p: b, n: [0, ny, 0], t: [0.5 + (b[0] - cx) / (2 * R), 0.5 + (b[2] - cz) / (2 * R)] };
        tri(mid, va, vb);
      }
    }
  };
  tapa(contAbajo, desde, false);
  tapa(contArriba, hasta, true);

  // centrado: el eje (media de los centros de los dos cortes) en x = z = 0 y la mitad del trozo en y = 0
  const ox = (ejeA[0] + ejeB[0]) / 2, oz = (ejeA[1] + ejeB[1]) / 2, oy = (desde + hasta) / 2;
  for (let i = 0; i < P.length; i += 3) { P[i] -= ox; P[i + 1] -= oy; P[i + 2] -= oz; }
  const n = P.length / 3;
  return {
    pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(T),
    idx: null, cuenta: n,
    grupos: [{ inicio: 0, cuenta: nCorteza, material: 0 }, { inicio: nCorteza, cuenta: n - nCorteza, material: 1 }],
    largo: hasta - desde, radio, centro: [ox, oy, oz], contornos: { abajo: contAbajo.length, arriba: contArriba.length }
  };
}

// Un tramo de `largo` metros dentro del tronco del modelo (de yMin a yMax), siempre el mismo para la misma semilla
export function elegirTramo(yMin, yMax, largo, semilla, margen) {
  const m = margen == null ? 0.02 : margen;
  const libre = Math.max(0, yMax - yMin - 2 * m - largo);
  let s = ((semilla || 1) * 9301 + 49297) % 233280; s = s / 233280;
  const desde = yMin + m + libre * s;
  return [desde, Math.min(yMax - m, desde + largo)];
}
