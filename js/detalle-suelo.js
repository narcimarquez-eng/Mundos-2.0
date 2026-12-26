// Detalle natural del suelo: calvas de tierra en los prados y hojarasca bajo los árboles. Solo datos, sin Three.js.
// Lo usan la mezcla de suelos (js/suelos.js, se calcula una vez: no cuesta por píxel), la hierba (js/pradera.js, que ahí
// ralea) y las plantas silvestres (guijarros y ramitas). Cada punto da siempre lo mismo.
// Cantidad: terreno.detalleSuelo (0–1; sin definir = POR_DEFECTO; 0 = nada).
export const POR_DEFECTO = 0.5;
export const cantidadDetalle = esc => { const v = esc.terreno.detalleSuelo, d = v == null ? POR_DEFECTO : Number(v) || 0; return Math.max(0, Math.min(1, d)); };

const azar = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function ruido(x, z) {
  const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (azar(i, j) * (1 - u) + azar(i + 1, j) * u) * (1 - v) + (azar(i, j + 1) * (1 - u) + azar(i + 1, j + 1) * u) * v;
}
const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Tierra a la vista en (x, z): 0 (hierba) … 1 (calva). d: cantidadDetalle; p: metros entre puntos del terreno
export function calva(x, z, d, p) {
  if (d <= 0) return 0;
  const k = 1 / Math.max(1, (p || 1) / 1.5); // con el terreno basto, calvas más grandes: si no, saldrían a cuadros
  const n = ruido(x * 0.15 * k + 71.3, z * 0.15 * k - 33.8) * 0.66 + ruido(x * 0.41 * k - 12.6, z * 0.41 * k + 58.1) * 0.34;
  const u = 0.80 - 0.26 * d, fino = ruido(x * 0.9 * k + 5.2, z * 0.9 * k - 9.4); // el grano fino deshace el contorno
  return suave(u - 0.04, u + 0.16, n) * (0.45 + 0.55 * suave(0.25, 0.6, fino));
}

// Lo que suelta cada árbol: 1 = manto de hojas; las coníferas y los de hoja perenne, menos; palmeras y cactus, nada
const POCA = /pin|abeto|cedro|cipres|secuoya|picea|araucaria|olivo|eucalipto/, NADA = /palmer|cocotero|cactus|josue|helecho|manglar|seco/;
export const hojasDe = especie => NADA.test(especie || '') ? 0 : POCA.test(especie || '') ? 0.6 : 1;

// Bosques que dejan hojas: [{ x, z, r, w }]
export function bosquesConHojas(esc) {
  const d = cantidadDetalle(esc), bioma = esc.terreno.bioma;
  if (!d || bioma === 'desierto' || bioma === 'nevado' || bioma === 'volcanico') return [];
  const l = [];
  for (const e of esc.elementos || []) {
    const q = e.tipo === 'bosque' && e.props; // los matorrales (árboles en miniatura) no cuentan
    if (!q || q.sotobosque === 'prado' || (q.tamano != null && q.tamano < 0.5)) continue;
    const w = hojasDe(q.especie) * Math.min(1, (q.densidad == null ? 6 : q.densidad) / 4) * Math.min(1, 0.45 + d * 0.9);
    if (w > 0) l.push({ x: e.x, z: e.z, r: q.radio, w });
  }
  return l;
}
// Hojas en el suelo en (x, z): 0 … 1, a manchas y aclarándose hacia la orla
export function hojarasca(bosques, x, z) {
  let m = 0;
  for (const b of bosques) {
    const dx = x - b.x, dz = z - b.z, d2 = dx * dx + dz * dz;
    if (d2 >= b.r * b.r * 1.1) continue;
    const n = ruido(x * 0.13 - 7.7, z * 0.13 + 19.2) * 0.6 + ruido(x * 0.37 + 41.9, z * 0.37 - 3.3) * 0.4;
    m = Math.max(m, b.w * (1 - suave(0.72, 1.04, Math.sqrt(d2) / b.r + (n - 0.5) * 0.3)) * (0.35 + 0.65 * suave(0.28, 0.56, n)));
  }
  return m;
}
// Cambia cuando hay que rehacer la mezcla por este detalle
export const firmaDetalle = esc => cantidadDetalle(esc) + ',' + (esc.terreno.hierbaAlto || 1) + '|' + bosquesConHojas(esc).map(b => [b.x, b.z, b.r, b.w].join()).join('|');
