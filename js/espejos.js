// Haces de luz que se guían de cristal en cristal: un rompecabezas para una sala, una ruina o un patio. Solo reglas (sin Three.js; tests en
// test/espejos.test.js); el rayo que se ve lo dibuja js/haz-luz.js.
// Un cristal recibe la luz venga de donde venga y la suelta hacia donde mira: uno de ocho rumbos (0 = +z, 2 = +x, 4 = −z, 6 = −x).
//   const juego = tender(rect, 2, { semilla, libre })    coloca foco, cristales y meta (siempre tiene solución); null si no caben
//   girar(juego.cristales[0])                            lo gira 45°
//   trazar(juego, { libre })                             { puntos, tocados, llega }: por dónde va la luz y si llega a la meta
const azar = s => { s = (s >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const R2 = Math.SQRT1_2;
export const RUMBOS = [[0, 1], [R2, R2], [1, 0], [R2, -R2], [0, -1], [-R2, -R2], [-1, 0], [-R2, R2]];
export const ANCHO = 0.6; // m a los que la luz acierta en un cristal
const suelto = () => true;

// La primera pieza que encuentra la luz desde (x, z) hacia un rumbo
function siguiente(j, x, z, rumbo, libre, quien) {
  const [dx, dz] = RUMBOS[rumbo]; let mejor = null;
  for (const q of [...j.cristales, j.meta]) {
    if (q === quien) continue; const t = (q.x - x) * dx + (q.z - z) * dz; if (t < 0.5 || (mejor && t > mejor.t)) continue;
    if (Math.abs((q.x - x) * dz - (q.z - z) * dx) < ANCHO) mejor = { q, t };
  }
  return mejor && libre({ x, z }, mejor.q) ? mejor.q : null;
}
// libre(a, b): ¿llega la luz de un punto a otro?; tope(p, dx, dz): m hasta la pared
export function trazar(j, { libre = suelto, tope = () => 12 } = {}) {
  const puntos = [{ x: j.foco.x, z: j.foco.z }], tocados = []; let p = j.foco, quien = null;
  for (;;) {
    const q = siguiente(j, p.x, p.z, p.rumbo, libre, quien);
    if (!q) { const [dx, dz] = RUMBOS[p.rumbo], t = tope(p, dx, dz); puntos.push({ x: p.x + dx * t, z: p.z + dz * t }); return { puntos, tocados, llega: false }; }
    puntos.push({ x: q.x, z: q.z }); if (q === j.meta) return { puntos, tocados, llega: true };
    if (tocados.includes(q)) return { puntos, tocados, llega: false }; tocados.push(q); p = quien = q;
  }
}
export function girar(c, pasos = 1) { c.rumbo = (((c.rumbo + pasos) % 8) + 8) % 8; return c; }

// Coloca un rompecabezas de n cristales en rect [x0, z0, x1, z1]: el foco da siempre en el primero, y girando bien cada uno la luz llega a la
// meta. libre(a, b) descarta los sitios sin línea de vista y vale(x, z, que) los que ya están ocupados (que: 'foco' | 'cristal' | 'meta')
export function tender(rect, n, { semilla = 1, libre = suelto, vale = suelto, margen = 1.6, min = 3.5, max = 11, intentos = 900 } = {}) {
  const rnd = azar(semilla * 7919 + n), [x0, z0, x1, z1] = rect.map((v, k) => v + (k < 2 ? margen : -margen));
  const en = (x, z) => x >= x0 - 1e-6 && x <= x1 + 1e-6 && z >= z0 - 1e-6 && z <= z1 + 1e-6, que = k => (k ? (k > n ? 'meta' : 'cristal') : 'foco');
  const lejosDeTodos = (l, a, b) => l.every(q => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), t = Math.max(0, Math.min(d, ((q.x - a.x) * dx + (q.z - a.z) * dz) / d)); return q === a || Math.hypot(a.x + dx / d * t - q.x, a.z + dz / d * t - q.z) > ANCHO * 1.7; });
  for (let i = 0; i < intentos; i++) {
    const l = [{ x: x0 + rnd() * (x1 - x0), z: z0 + rnd() * (z1 - z0) }], r = []; if (!vale(l[0].x, l[0].z, 'foco')) continue;
    while (l.length < n + 2) {
      const a = l[l.length - 1]; let b = null, rumbo = 0;
      for (let k = 0; k < 14 && !b; k++) {
        rumbo = Math.floor(rnd() * 8); if (r.length && (rumbo + 4) % 8 === r[r.length - 1]) continue; const d = min + rnd() * (max - min), q = { x: a.x + RUMBOS[rumbo][0] * d, z: a.z + RUMBOS[rumbo][1] * d };
        // ni encima ni delante de otra pieza, ni en el paso de un tramo de luz que ya está puesto
        if (en(q.x, q.z) && vale(q.x, q.z, que(l.length)) && libre(a, q) && lejosDeTodos(l, a, q) && l.every((o, h) => !h || lejosDeTodos([q], l[h - 1], o))) b = q;
      }
      if (!b) break; l.push(b); r.push(rumbo);
    }
    if (l.length < n + 2) continue;
    const cristales = l.slice(1, -1).map((q, k) => ({ x: q.x, z: q.z, bien: r[k + 1], rumbo: (r[k + 1] + 2 + Math.floor(rnd() * 5)) % 8 }));
    const j = { foco: { ...l[0], rumbo: r[0] }, cristales, meta: l[n + 1] }, resuelto = { ...j, cristales: cristales.map(c => ({ ...c, rumbo: c.bien })) };
    if (!trazar(j, { libre }).llega && trazar(resuelto, { libre }).llega) return j;
  }
  return null;
}
