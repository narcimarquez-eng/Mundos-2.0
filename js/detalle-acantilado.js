// Detalle de los acantilados: lienzos de roca con repisas y grietas pegados a la pared y piedras caídas al pie.
// Aquí solo se calcula dónde va cada pieza (sin Three.js; tests en test/detalle-acantilado.test.js); las mallas las monta
// Escena3D._construirBloquesAcantilado. Es solo visual: no choca, y por eso las piedras son bajas.

// Avanza desde (x, z) en la dirección (dx, dz) hasta que el terreno cruza la altura y. Devuelve los metros, o null
function cruce(alturaEn, x, z, dx, dz, y, max) {
  const paso = 0.6;
  let antes = alturaEn(x, z) - y;
  const signo = antes > 0 ? 1 : -1; // por encima de y se baja (a favor de la pendiente); por debajo se sube
  for (let d = paso; d <= max; d += paso) {
    const q = alturaEn(x + dx * d * signo, z + dz * d * signo) - y;
    if ((q > 0) !== (antes > 0)) return signo * (d - paso + paso * antes / (antes - q));
    antes = q;
  }
  return null;
}

// Pie y cima de la pared que pasa por (x, z), con (nx, nz) mirando hacia afuera
export function tramoPared(alturaEn, x, z, nx, nz, alcance = 14) {
  let pie = { d: 0, y: alturaEn(x, z) }, cima = { d: 0, y: pie.y };
  for (let d = 1; d <= alcance; d++) {
    const y = alturaEn(x + nx * d, z + nz * d);
    if (pie.y - y < 0.62) break;
    pie = { d, y };
  }
  for (let d = 1; d <= alcance; d++) {
    const y = alturaEn(x - nx * d, z - nz * d);
    if (y - cima.y < 0.62) break;
    cima = { d: -d, y };
  }
  return { pie, cima, alto: cima.y - pie.y };
}

/**
 * candidatos: [{ x, z, nx, nz, score }] puntos de pared, con la normal horizontal hacia afuera, ya ordenados por interés.
 * bloqueado(x, y, z, margen): true donde no debe haber nada. azar(a, b, c): 0–1 repetible.
 * Devuelve { lienzos: [{ x, y, z, yaw, caida, ancho, alto, fondo, tono, variante }], piedras: [{ x, y, z, r, yaw, forma, tono }] }.
 */
export function repartirDetalle(candidatos, { alturaEn, bloqueado, azar, maxLienzos, maxPiedras, escala = 1, nivelAgua = -1e9 }) {
  const lienzos = [], piedras = [], celda = 9 * escala, ocupado = new Map(), pies = new Map();
  const lejos = (x, y, z, min) => {
    const i = Math.floor(x / celda), j = Math.floor(z / celda);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of ocupado.get((i + a) + ',' + (j + b)) || []) {
      if ((p.x - x) ** 2 + (p.y - y) ** 2 * 1.5 + (p.z - z) ** 2 < min * min) return false;
    }
    return true;
  };
  for (let k = 0; k < candidatos.length; k++) {
    if (lienzos.length >= maxLienzos && piedras.length >= maxPiedras) break;
    const c = candidatos[k], t = tramoPared(alturaEn, c.x, c.z, c.nx, c.nz);
    if (t.alto < 4.5) continue;
    const sem = Math.round(c.x * 8) * 7919 + Math.round(c.z * 8);
    // 1) Lienzos, de abajo arriba
    const filas = Math.max(1, Math.round(t.alto / (6.2 * escala)));
    for (let f = 0; f < filas && lienzos.length < maxLienzos; f++) {
      const r = [0, 1, 2, 3].map(q => azar(sem, f * 13 + q, 71));
      const ancho = (7 + r[0] * 5) * escala, alto = Math.min(t.alto * 0.95, (6 + r[1] * 3.2) * escala), dy = alto * 0.3;
      const y = t.pie.y + t.alto * (f + 0.5) / filas + (r[2] - 0.5) * 0.8;
      const d = cruce(alturaEn, c.x, c.z, c.nx, c.nz, y, 16);
      if (d == null) continue;
      const x = c.x + c.nx * d, z = c.z + c.nz * d;
      if (y < nivelAgua + 1 || !lejos(x, y, z, 5.6 * escala) || bloqueado(x, y, z, ancho * 0.5)) continue;
      // Se amolda a la pared: gira con ella y se tumba lo que ella. Donde hace esquina o hueco no cabe
      const lx = c.nz, lz = -c.nx, w = ancho * 0.36, q = (u, h) => cruce(alturaEn, x + lx * u, z + lz * u, c.nx, c.nz, h, 5);
      const izq = q(-w, y), der = q(w, y), aba = q(0, y - dy), arr = q(0, y + dy);
      if (izq == null || der == null || aba == null || arr == null) continue;
      const media = (izq + der) / 2, media2 = (aba + arr) / 2;
      if (Math.abs(media) > 1.5 || Math.abs(media2) > 1.5) continue;
      const mete = Math.min(0, media, media2) * 0.8 - 0.1;
      const p = {
        x: x + c.nx * mete, y, z: z + c.nz * mete,
        yaw: Math.atan2(c.nx, c.nz) + Math.atan2(izq - der, 2 * w), caida: Math.atan2(aba - arr, 2 * dy),
        ancho, alto, fondo: (5 + r[3] * 3.4) * escala, tono: r[2], variante: r[1] > 0.5 ? 1 : 0
      };
      lienzos.push(p);
      const kc = Math.floor(p.x / celda) + ',' + Math.floor(p.z / celda);
      if (!ocupado.has(kc)) ocupado.set(kc, []);
      ocupado.get(kc).push(p);
    }
    // 2) Piedras caídas: un corro cada 5 m de pie, muchas pequeñas y alguna grande, que es la que más rueda
    const px = c.x + c.nx * t.pie.d, pz = c.z + c.nz * t.pie.d, kp = Math.round(px / 5) + ',' + Math.round(pz / 5);
    if (pies.has(kp) || t.pie.d >= 14) continue;
    pies.set(kp, true);
    const n = 4 + Math.floor(azar(sem, 5, 91) * 7);
    for (let i = 0; i < n && piedras.length < maxPiedras; i++) {
      const r = [0, 1, 2, 3, 4].map(q => azar(sem, i * 17 + q, 97));
      const tam = (0.2 + 1.0 * r[0] ** 2.4) * escala, sale = 0.2 + (r[1] ** 1.6) * (2.2 + tam * 3.5), lado = (r[2] - 0.5) * 6.5;
      const x = px + c.nx * sale + c.nz * lado, z = pz + c.nz * sale - c.nx * lado, y = alturaEn(x, z);
      if (y < nivelAgua + 0.15 || bloqueado(x, y, z, tam + 0.6)) continue;
      if (Math.hypot(alturaEn(x + 0.8, z) - alturaEn(x - 0.8, z), alturaEn(x, z + 0.8) - alturaEn(x, z - 0.8)) / 1.6 > 0.8) continue; // ahí rodaría
      piedras.push({ x, y, z, r: tam, yaw: r[3] * Math.PI * 2, forma: r[4] < 0.55 ? 0 : 1, tono: r[3] });
    }
  }
  return { lienzos, piedras };
}
