/**
 * Fortaleza sola (cfg.forma: 'fortaleza' en un pueblo «villa»): un recinto amurallado con su patio de armas, la torre del
 * homenaje, el palacio, el cuartel y las dependencias arrimadas al muro. Sin casas, plaza ni campos. Solo datos: la llama
 * planificarPueblo (js/pueblo-plano.js) y la levanta js/pueblo-castillo.js; el terreno lo llana js/pueblo-terreno.js.
 *
 * Coordenadas del pueblo. `v` son metros hacia la puerta principal (la del primer camino; sin caminos, el sur) y `u`, de lado.
 */
import { ceñirMuralla, contornoPlaza, enFoso, fueraDe } from './pueblo-defensas.js';

const CASILLA = { LIBRE: 0, CALLE: 1, EDIFICIO: 2, PLAZA: 3, CESPED: 4 }; // SUELO en js/pueblo-plano.js

/** K: { rej, rng, R, mitad, seed, rw, altura, vetado(x, z, margen), salidas: [{ i, a }], edificios: EDIFICIOS } */
export function planificarFortaleza(o, K) {
  const { rej, rng, R, mitad, seed, rw, vetado } = K;
  const a0 = K.salidas.length ? K.salidas[0].a : Math.PI / 2, fx = Math.cos(a0), fz = Math.sin(a0);
  const P = (u, v) => ({ x: fz * u + fx * v, z: -fx * u + fz * v }), frente = Math.atan2(fx, fz); // P(1, 0): a la derecha de quien mira a la puerta desde fuera
  const W = R * 0.9, D = R * 0.82;

  // --- El recinto: un rectángulo de esquinas desiguales, con pocos lados y largos ---
  const puntos = []; for (const i of [-1, 1]) for (const j of [-1, 1]) puntos.push(P(i * W * rng.range(0.78, 0.94), j * D * rng.range(0.94, 1)), P(i * W, j * D * rng.range(0.3, 0.62)));
  const salidas = K.salidas.length ? K.salidas : [{ i: -1, a: a0 }];
  const arterias = salidas.map((s, k) => {
    const pts = [], r0 = 9, n = Math.ceil((R - r0) / 2.5); for (let q = 0; q <= n; q++) { const r = r0 + (R - r0) * q / n; pts.push({ x: Math.cos(s.a) * r, z: Math.sin(s.a) * r }); }
    return { id: 'art-' + k, clase: 'arteria', width: rw * 0.78, pts, angulo: s.a, salida: s.i };
  });
  const muralla = ceñirMuralla({ lados: o.trazaMuralla, puntos, caminos: arterias.map(c => ({ a: c.angulo, width: rw, pts: c.pts.concat({ x: Math.cos(c.angulo) * (R + 30), z: Math.sin(c.angulo) * (R + 30) }) })), castillo: null, foso: !!o.foso, R, giros: rng.next, margen: 0, paso: 0.86 });
  const alMuro = (x, z) => fueraDe(muralla.lados, x, z).d; // negativo dentro

  // --- El patio de armas, empedrado, y el suelo ocupado ---
  const w = Math.min(17, W * 0.42), d = Math.min(19, D * 0.44), q = 4.5;
  const plaza = contornoPlaza('patio', [[-w, d - q], [-w + q, d], [w - q, d], [w, d - q], [w, -d + q], [w - q, -d], [-w + q, -d], [-w, -d + q]].map(p => P(p[0], p[1])), a0 + Math.PI);
  rej.donde(24, (x, z) => plaza.dentro(x, z, 0.5), CASILLA.PLAZA);
  arterias.forEach(c => { for (let r = 9; r < mitad * 1.42; r += 0.6) rej.disco(Math.cos(c.angulo) * r, Math.sin(c.angulo) * r, r < R + 14 || c.salida >= 0 ? rw * 0.5 + 0.8 : 0.5, c.salida >= 0 || r < R ? CASILLA.CALLE : CASILLA.CESPED); });
  rej.donde(R + 45, (x, z) => { const e = alMuro(x, z); return (e > -1 && e < 6) || (muralla.foso && enFoso(muralla.foso, x, z).d > 0); }, CASILLA.EDIFICIO);
  // junto a cada puerta quedan libres las escaleras de la muralla
  muralla.puertas.forEach(p => { const l = muralla.lados[p.lado]; for (let s = -24; s <= 24; s += 2) rej.disco(p.x - l.nz * s - l.nx * 2.6, p.z + l.nx * s - l.nz * 2.6, 2.4, CASILLA.CALLE); });

  // --- Lo que hay dentro ---
  const cabe = (x, z, hx, hz, rot, m) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const px = x + i * hx * c + j * hz * s, pz = z - i * hx * s + j * hz * c; if (alMuro(px, pz) > -m || vetado(px, pz, 1.4)) return false; }
    return rej.libre(x, z, hx, hz, rot);
  };
  const nivel = o.castillo === 'ninguno' ? 0 : o.castillo === 'torre' ? 1 : 2, obra = { frente };
  // la torre del homenaje, al fondo, y mejor en el eje de la puerta
  for (const r of nivel ? [5.2, 4.6, 4] : []) {
    let mejor = null;
    for (let u = -W; u <= W; u += 1.5) for (let v = -D; v <= -4; v += 1.5) {
      const p = P(u, v); if (!cabe(p.x, p.z, r + 1.6, r + 2.4, frente, 3.4)) continue;
      const nota = v + Math.abs(u) * 0.3 + rng.next() * 2; if (!mejor || nota < mejor.nota) mejor = { nota, x: p.x, z: p.z };
    }
    if (!mejor) continue;
    obra.torre = { x: mejor.x, z: mejor.z, r, rot: frente, alto: 15 + r * 2 }; rej.pintar(mejor.x, mejor.z, r + 0.9, r + 0.9, frente, CASILLA.EDIFICIO, true); break;
  }
  // y las demás dependencias, de espaldas a la muralla. nota(x, z, puerta): cuanto menos, mejor
  const arrimar = (hx, hz, nota, hueco = 1.75) => {
    let mejor = null;
    muralla.tramos.forEach((t, i) => {
      if (muralla.puertas.some(p => p.lado === i) && t.L < 40) return;
      for (let s = hx + 0.8; s <= t.L - hx - 0.8; s += 1.5) {
        const x = t.a.x + t.ux * s - t.nx * (hueco + hz), z = t.a.z + t.uz * s - t.nz * (hueco + hz), rot = Math.atan2(-t.nx, -t.nz); if (!cabe(x, z, hx, hz + 0.2, rot, 1.4)) continue;
        const n = nota(x, z) + rng.next() * 3; if (!mejor || n < mejor.n) mejor = { n, x, z, rot };
      }
    });
    if (mejor) rej.pintar(mejor.x, mejor.z, hx + 0.6, hz + 0.6, mejor.rot, CASILLA.EDIFICIO, true);
    return mejor;
  };
  const haciaPuerta = (x, z) => x * fx + z * fz, aTorre = (x, z) => (obra.torre ? Math.hypot(x - obra.torre.x, z - obra.torre.z) : 0);
  if (nivel === 2) for (const an of [18, 15, 12]) { const s = arrimar(an / 2, 3.3, (x, z) => aTorre(x, z) * 0.5 + haciaPuerta(x, z) * 0.3); if (s) { obra.palacio = { x: s.x, z: s.z, rot: s.rot, w: an, d: 6.4, h: 6.4 }; break; } }
  const edificios = [], cuantos = o.specialCount == null ? 4 : Math.max(0, Math.min(10, o.specialCount));
  ['cuartel', 'establo', 'blacksmith', 'granero'].slice(0, cuantos).forEach(tipo => {
    if (tipo === 'cuartel') { for (const an of [15, 12]) { const s = arrimar(an / 2, 2.8, (x, z) => aTorre(x, z) * -0.4 - haciaPuerta(x, z) * 0.2); if (s) { obra.cuartel = { x: s.x, z: s.z, rot: s.rot, w: an, d: 5.4, h: 3.7 }; break; } } return; }
    const h = K.edificios[tipo], s = arrimar(h.hx, h.hz, (x, z) => (tipo === 'establo' ? -0.6 : -0.1) * haciaPuerta(x, z) - Math.min(20, ...edificios.map(e => Math.hypot(e.x - x, e.z - z)), aTorre(x, z)));
    if (s) edificios.push({ id: 'esp_' + tipo, type: tipo, nombre: h.nombre, x: s.x, z: s.z, rot: s.rot, hx: h.hx, hz: h.hz });
  });
  // pozo y estafermos en el borde del patio
  const suelto = (hx, lista) => { for (const [u, v] of lista) { const p = P(u, v); if (!vetado(p.x, p.z, hx + 1) && alMuro(p.x, p.z) < -hx - 4 && !edificios.concat(obra.torre || [], obra.palacio || [], obra.cuartel || []).some(e => Math.hypot(e.x - p.x, e.z - p.z) < hx + 7.5)) { rej.disco(p.x, p.z, hx + 0.4, CASILLA.EDIFICIO, true); return p; } } return null; };
  const m = rng.si(0.5) ? 1 : -1; obra.pozo = suelto(1.6, [[m * (w - 4), -d + 5], [-m * (w - 4), -d + 5], [m * (w - 4), d - 6], [-m * (w - 4), d - 6]]);
  if (o.hasProps !== false) { const e = suelto(3, [[-m * (w + 3.5), 1], [m * (w + 3.5), 1], [-m * (w + 3.5), 8], [m * (w + 3.5), 8]]); if (e) obra.estafermos = { x: e.x, z: e.z, rot: frente }; }
  // el resto del recinto, hierba pisada
  rej.donde(R + 12, (x, z) => alMuro(x, z) <= -1, CASILLA.CESPED);

  return {
    forma: 'fortaleza', R, mitad, seed, calles: arterias, arterias, accesos: [], plazuelas: [], edificios, casas: [], zonas: [], arboles: [], huecosPlaza: [], ladosPlaza: [], centro: 'libre',
    rejilla: rej, pendiente: 0, plaza, muralla, fortaleza: obra, enBorde: (a, r) => r, dentroPlaza: (x, z, k = 0) => plaza.dentro(x, z, k), enCalle: (x, z) => { const c = rej.en(x, z); return c === CASILLA.CALLE || c === CASILLA.PLAZA; }
  };
}
