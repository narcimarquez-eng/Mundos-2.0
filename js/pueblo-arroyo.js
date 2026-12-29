/**
 * El arroyo o el canal que cruza un pueblo «villa» (cfg.arroyo). Solo datos, sin Three.js:
 *
 *   trazarArroyo(o)            → por dónde pasa: busca entre muchos trazados el que baja con el terreno y corta mejor las calles
 *   pasosArroyo(ar, …)         → dónde lo cruza algo (calles, salidas, muralla): ahí el suelo se queda firme y va un puente
 *   enCauce(ar, x, z)          → metros hasta el borde del cauce y sitio a lo largo de él
 *   cavarArroyo / taparArroyo  → el terreno del escenario; lo decidido queda en el.props.defensas.arroyo
 *
 * Quien lo levanta (agua, orillas y puentes) es js/pueblo-arroyo-piezas.js. Todo va en las coordenadas del pueblo.
 */
export const ARROYOS = ['ninguno', 'arroyo', 'canal'];
/** Medio ancho del agua, ancho de cada orilla en cuesta, metros del borde al agua y del agua al fondo */
export const CAUCE = { arroyo: { medio: 1.7, orilla: 2.3, bajo: 0.75, hondo: 0.55 }, canal: { medio: 2.1, orilla: 1.5, bajo: 1.0, hondo: 0.8 } };
export const CHARCA = 5; // radio de la charca donde acaba

const TAU = Math.PI * 2, lim = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (a, n) => ((a % n) + n) % n;
const difAng = (a, b) => mod(a - b + Math.PI, TAU) - Math.PI;
const BARRO = 8;

/**
 * o: { tipo, R, seed, altura(x, z), enCalle(x, z), vetado(x, z, m), plaza(x, z, m), salidas: [ángulos], iglesia: ángulo, celda }
 * Devuelve { tipo, medio, orilla, celda, pts: [{ x, z, m }] } (m: medio ancho del agua en ese punto), o null si no cabe.
 */
export function trazarArroyo(o) {
  const celda = Math.min(2.6, o.celda || 2), C = Object.assign({}, CAUCE[o.tipo]); if (!CAUCE[o.tipo]) return null;
  if (o.tipo === 'canal') C.orilla = red(0.75 + 0.9 * celda); // hasta donde se cava: que la hierba no asome por dentro del muro aunque el terreno tenga la malla gruesa
  const { R, altura, vetado } = o, ancho = C.medio + C.orilla, f1 = (o.seed % 97) / 97 * TAU, f2 = (o.seed % 61) / 61 * TAU, suave = o.tipo === 'canal' ? 0.35 : 1;
  const alcances = R > 90 ? [36, 42, 50, 60] : [35, 40, 47];
  const trazo = (a, d) => { // recta a d metros del centro hacia el rumbo a, con sus meandros
    const c = Math.cos(a), s = Math.sin(a), S0 = Math.sqrt(Math.max(0, (R + 9) ** 2 - d * d)), S1 = Math.sqrt(Math.max(0, (R + 15) ** 2 - d * d)), n = Math.round((S0 + S1) / 2.5), pts = [];
    for (let i = 0; i <= n; i++) {
      const u = -S0 + (S0 + S1) * i / n, w = d + Math.sign(d) * suave * (3.4 * Math.sin(u * 0.052 + f1) + 1.5 * Math.sin(u * 0.13 + f2));
      pts.push({ x: c * u - s * w, z: s * u + c * w });
    }
    return pts;
  };
  const todos = []; let mejor = null;
  for (let k = 0; k < 48; k++) for (const lado of [-1, 1]) for (const d of alcances) {
    const a = k / 48 * TAU, pts = trazo(a, lado * d); let v = (d - 34) * 0.16, enCalle = 0, calles = 0, y = Infinity, vale = true;
    // que no pase por donde va la iglesia ni por la puerta de una salida
    const medio = Math.atan2(Math.cos(a) * lado, -Math.sin(a) * lado); if (o.iglesia != null && Math.abs(difAng(medio, o.iglesia)) < 0.75) v += d < 45 ? 9 : 2;
    for (let i = 0; i < pts.length && vale; i++) {
      const p = pts[i], r = Math.hypot(p.x, p.z), h = altura(p.x, p.z);
      if (vetado(p.x, p.z, ancho + 1.5) || o.plaza(p.x, p.z, ancho + 1.5)) { vale = false; break; }
      if (r < R) { if (o.enCalle(p.x, p.z)) { if (!enCalle++) calles++; v += 0.25 * enCalle; } else enCalle = 0; }
      else for (const e of o.salidas) if (Math.abs(difAng(Math.atan2(p.z, p.x), e)) * r < 11) v += 7;
      y = Math.min(y, h); const sube = h - y; v += sube > 0.3 ? (sube - 0.3) * 1.3 : 0; if (sube > 3) { vale = false; break; }
      if (i % 4 === 0) { const q = pts[Math.min(pts.length - 1, i + 1)], w = pts[Math.max(0, i - 1)], l = Math.hypot(q.x - w.x, q.z - w.z) || 1, nx = -(q.z - w.z) / l, nz = (q.x - w.x) / l; v += Math.max(0, Math.abs(altura(p.x + nx * 5, p.z + nz * 5) - altura(p.x - nx * 5, p.z - nz * 5)) - 0.8) * 0.8; }
    }
    if (!vale) continue;
    v += calles ? Math.max(0, calles - 5) * 2 : 12; todos.push({ v, pts });
  }
  // Entre los mejores, el que cruza las calles más limpio: sin puentes pegados (un cruce sobre el agua) ni larguísimos
  todos.sort((a, b) => a.v - b.v); for (const t of todos.slice(0, 40)) {
    if (mejor && t.v >= mejor.v) break; // van de mejor a peor y lo que sigue solo suma: ya no hay otro que gane
    if (o.lineas) { const ar = { tipo: o.tipo, medio: C.medio, orilla: C.orilla, celda: o.celda || 2, pts: t.pts.map(p => ({ x: p.x, z: p.z, m: C.medio })) }, q = pasosArroyo(ar, o.lineas), L = q.map(p => Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z)); L.forEach(l => { t.v += Math.max(0, l - 13) * 1.5; }); for (let i = 0; i < q.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(q[i].a.x + q[i].b.x - q[j].a.x - q[j].b.x, q[i].a.z + q[i].b.z - q[j].a.z - q[j].b.z) / 2 < q[i].m + q[j].m + 3) t.v += 18; t.v += roceArroyo(ar, q, o.lineas) * 1.2; }
    if (!mejor || t.v < mejor.v) mejor = t;
  }
  if (!mejor || mejor.v > 90) return null;
  const pts = mejor.pts, n = pts.length - 1;
  pts.forEach((p, i) => { const q = lim((i - (n - 3)) / 3, 0, 1); p.m = C.medio * (1 + 0.14 * suave * Math.sin(i * 0.8 + f1)) + (CHARCA - C.medio) * q * q * (3 - 2 * q); p.x = red(p.x); p.z = red(p.z); p.m = red(p.m); });
  return { tipo: o.tipo, medio: C.medio, orilla: C.orilla, celda: o.celda || 2, pts };
}
const red = v => Math.round(v * 1000) / 1000;

/** Sitio respecto al cauce: d (metros hasta el borde del agua; negativo, dentro), i y t (tramo), lado y m (medio ancho) */
export function enCauce(ar, x, z) {
  const P = ar.pts; let d = Infinity, i = 0, t = 0, m = 0, lado = 1;
  for (let k = 0; k < P.length - 1; k++) {
    const a = P[k], b = P[k + 1], vx = b.x - a.x, vz = b.z - a.z, L = vx * vx + vz * vz || 1, u = lim(((x - a.x) * vx + (z - a.z) * vz) / L, 0, 1), w = a.m + (b.m - a.m) * u, q = Math.hypot(x - a.x - vx * u, z - a.z - vz * u) - w;
    if (q < d) { d = q; i = k; t = u; m = w; lado = vx * (z - a.z) - vz * (x - a.x) < 0 ? -1 : 1; }
  }
  return { d, i, t, m, lado };
}

/**
 * Los sitios donde algo cruza el cauce. lineas: [{ pts, medio, muro }] (medio ancho de lo que pasa por encima).
 * Cada paso: { a, b, m, dx, dz, medio, muro }: de a a b en el sentido en que se cruza; m es la distancia del eje a la cara del puente.
 */
export function pasosArroyo(ar, lineas) {
  const out = [], borde = ar.orilla + 0.5, caja = ar.pts.reduce((c, p) => Math.max(c, Math.hypot(p.x, p.z)), 0) + 12;
  lineas.forEach(l => {
    let desde = null, hasta = null, cruza = false; const cerrar = () => {
      if (desde && cruza) {
        const L = Math.hypot(hasta.x - desde.x, hasta.z - desde.z); if (L > 3) {
          const dx = (hasta.x - desde.x) / L, dz = (hasta.z - desde.z) / L, m = l.medio + (l.muro ? 0.4 : 0.45) + Math.min(2.6, ar.celda) * 0.75;
          if (!out.some(q => Math.hypot((q.a.x + q.b.x - desde.x - hasta.x) / 2, (q.a.z + q.b.z - desde.z - hasta.z) / 2) < 3 && Math.abs(q.dx * dx + q.dz * dz) > 0.9)) out.push({ a: { x: red(desde.x), z: red(desde.z) }, b: { x: red(hasta.x), z: red(hasta.z) }, m: red(m), dx: red(dx), dz: red(dz), medio: red(l.medio), muro: !!l.muro });
        }
      }
      desde = hasta = null; cruza = false;
    };
    for (let i = 0; i < l.pts.length - 1; i++) {
      const a = l.pts[i], b = l.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
      for (let k = 0; k < n; k++) {
        const p = { x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }; if (Math.hypot(p.x, p.z) > caja) { cerrar(); continue; }
        const q = enCauce(ar, p.x, p.z); if (q.d < borde) { desde = desde || p; hasta = p; if (q.d < 0) cruza = true; } else cerrar();
      }
    }
    cerrar();
  });
  return out;
}
/** Metros de calle que van por la orilla excavada (el eje, o media calle) sin que un puente los sostenga */
export function roceArroyo(ar, pasos, lineas) {
  let m = 0; const caja = ar.pts.reduce((c, p) => Math.max(c, Math.hypot(p.x, p.z)), 0);
  for (const l of lineas) if (!l.muro) for (let i = 0; i < l.pts.length - 1; i++) {
    const a = l.pts[i], b = l.pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(L));
    for (let k = 0; k < n; k++) { const x = a.x + (b.x - a.x) * (k + 0.5) / n, z = a.z + (b.z - a.z) * (k + 0.5) / n; if (Math.hypot(x, z) < caja && enCauce(ar, x, z).d < ar.orilla + l.medio * 0.6 && !pasos.some(q => enPaso(q, x, z) < 0.6)) m += L / n; }
  }
  return m;
}
/** Metros por fuera del suelo firme de un paso (negativo: sobre él) */
export function enPaso(p, x, z, m = 0) {
  const vx = x - p.a.x, vz = z - p.a.z, L = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z), u = vx * p.dx + vz * p.dz; if (u < -4 || u > L + 4) return Infinity;
  return Math.abs(-vx * p.dz + vz * p.dx) - p.medio - m;
}

// ---------------------------------------------------------------- el terreno del escenario
const amundo = f => (x, z) => ({ x: f.x + x * f.c - z * f.s, z: f.z + x * f.s + z * f.c });
function celdasDe(esc, f, fn) {
  const t = esc.terreno, n = t.res, p = t.tam / (n - 1), I = v => lim(Math.round((v + t.tam / 2) / p), 0, n - 1), M = amundo(f);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; f.pts.forEach(q => { const m = M(q.x, q.z); x0 = Math.min(x0, m.x); x1 = Math.max(x1, m.x); z0 = Math.min(z0, m.z); z1 = Math.max(z1, m.z); });
  for (let j = I(z0 - 12); j <= I(z1 + 12); j++) for (let i = I(x0 - 12); i <= I(x1 + 12); i++) {
    const dx = i * p - t.tam / 2 - f.x, dz = j * p - t.tam / 2 - f.z, x = dx * f.c + dz * f.s, z = -dx * f.s + dz * f.c, e = enCauce(f, x, z); if (e.d >= f.orilla) continue;
    if (f.pasos.some(q => enPaso(q, x, z, 0.35) < 0)) continue;
    fn(j * n + i, x, z, e);
  }
}
/** Metros de agua: el canal, más hondo cuanto más gruesa es la malla del terreno, para que sus paredes queden a plomo */
export const hondoDe = ar => CAUCE[ar.tipo].hondo + (ar.tipo === 'canal' ? 0.16 * Math.min(2.6, ar.celda) : 0);
const nivelEn = (f, e) => f.pts[e.i].y + (f.pts[e.i + 1].y - f.pts[e.i].y) * e.t;

/** Cava el cauce de un trazo (con sus pasos) y lo apunta en el.props.defensas.arroyo con la altura del agua en cada punto (del mundo). */
export function cavarArroyo(E, esc, el, ar) {
  const r = ((el.props.cfg && el.props.cfg.rotation) || 0) * Math.PI / 180, C = CAUCE[ar.tipo], t = esc.terreno;
  const f = { x: el.x, z: el.z, c: Math.cos(r), s: Math.sin(r), tipo: ar.tipo, medio: ar.medio, orilla: ar.orilla, celda: ar.celda, pts: ar.pts.map(p => ({ x: p.x, z: p.z, m: p.m })), pasos: ar.pasos };
  const M = amundo(f), alto = (x, z) => { const m = M(x, z); return E.alturaEn(esc, m.x, m.z); };
  // El agua nunca sube: baja con la orilla más baja de las dos
  let y = Infinity; const n = f.pts.length;
  f.pts.forEach((p, i) => {
    const a = f.pts[Math.max(0, i - 1)], b = f.pts[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, w = p.m + f.orilla + 0.4; let h = Math.min(alto(p.x + nx * w, p.z + nz * w), alto(p.x - nx * w, p.z - nz * w), alto(p.x, p.z) + 0.4);
    if (i > n - 4) for (let k = 0; k < 10; k++) h = Math.min(h, alto(f.pts[n - 1].x + Math.cos(k / 10 * TAU) * (CHARCA + f.orilla), f.pts[n - 1].z + Math.sin(k / 10 * TAU) * (CHARCA + f.orilla)));
    y = p.y = Math.min(y, h - (i > n - 4 ? 0.45 : C.bajo));
  });
  for (let v = 0; v < 6; v++) for (let i = n - 2; i > 0; i--) { const q = (f.pts[i - 1].y + f.pts[i + 1].y) / 2; if (q < f.pts[i].y) f.pts[i].y = q; } // sin escalones: solo se rebaja
  f.pts.forEach(p => { p.y = red(p.y); });
  const nuevas = [];
  celdasDe(esc, f, (k, x, z, e) => {
    const w = nivelEn(f, e), h = t.alturas[k], fondo = w - hondoDe(ar) - 0.1, u = lim(e.d / f.orilla, 0, 1); // orilla recta, un poco por debajo de la que se dibuja
    nuevas.push([k, Math.min(h, u > 0 && ar.tipo !== 'canal' ? w - 0.35 + (h - w + 0.35) * u - 0.1 : fondo), e.d < 0.8]);
  });
  nuevas.forEach(([k, v, barro]) => { t.alturas[k] = v; if (barro && !t.materiales[k]) t.materiales[k] = BARRO; });
  el.props.defensas = Object.assign(el.props.defensas || {}, { arroyo: f });
  if (E.olvidarRango) E.olvidarRango(esc);
  return f;
}
/** Rellena el cauce que se cavó antes: cada punto vuelve a la altura entre sus dos orillas. */
export function taparArroyo(E, esc, el) {
  const f = el.props.defensas && el.props.defensas.arroyo; if (!f) return false;
  const M = amundo(f), alto = (x, z) => { const m = M(x, z); return E.alturaEn(esc, m.x, m.z); }, nuevas = [], p = esc.terreno.tam / (esc.terreno.res - 1), lejos = f.orilla + p * 1.05;
  for (let v = 0; v < 5; v++) { // varias pasadas: en la charca y las curvas del canal, el otro lado también puede caer en lo cavado
    nuevas.length = 0;
    celdasDe(esc, f, (k, x, z, e) => {
      const a = f.pts[e.i], b = f.pts[e.i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * e.lado, nz = (b.x - a.x) / l * e.lado, d = e.d + e.m, W = e.m + lejos; // d: metros al eje
      nuevas.push([k, (alto(x + nx * (W - d), z + nz * (W - d)) * (W + d) + alto(x - nx * (W + d), z - nz * (W + d)) * (W - d)) / (2 * W)]);
    });
    nuevas.forEach(([k, v]) => { esc.terreno.alturas[k] = v; if (esc.terreno.materiales[k] === BARRO) esc.terreno.materiales[k] = 0; });
  }
  delete el.props.defensas.arroyo;
  if (E.olvidarRango) E.olvidarRango(esc);
  return true;
}

/** La altura del suelo como si el cauce no estuviera: dentro de él, la que hay entre sus dos orillas. */
export function sinCauce(ar, terreno, pasadas = 2) {
  const alto = pasadas > 1 ? sinCauce(ar, terreno, pasadas - 1) : terreno;
  const lejos = ar.orilla + ar.celda * 1.1 + 0.2, R = Math.max(...ar.pts.map(p => Math.hypot(p.x, p.z))) + CHARCA + lejos;
  return (x, z) => {
    if (Math.hypot(x, z) > R) return alto(x, z);
    const e = enCauce(ar, x, z); if (e.d >= lejos) return alto(x, z);
    const a = ar.pts[e.i], b = ar.pts[e.i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * e.lado, nz = (b.x - a.x) / l * e.lado, d = e.d + e.m, W = e.m + lejos;
    return (alto(x + nx * (W - d), z + nz * (W - d)) * (W + d) + alto(x - nx * (W + d), z - nz * (W + d)) * (W - d)) / (2 * W);
  };
}
