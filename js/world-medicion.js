// Medir y pintar el terreno desde window.WorldAPI (js/world-api.js): sondeos, perfiles, mapa de alturas en texto,
// búsqueda de sitios, plano cenital con cuadrícula y pintura exacta de suelo y vegetación.
// Todo sale de los datos del escenario (no de la malla), así que también funciona sin WebGL, salvo el plano, que
// necesita un canvas. Convenios del motor: x crece al este, z crece al sur, metros; rotación 0 mira a +z (sur).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const grados = t => Math.round(Math.atan(t) * 180 / Math.PI * 10) / 10;
const clave = v => String(v == null ? '' : v).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '_');

export const PAINT_MATERIALS = {
  auto: 0, grass: 1, dry_grass: 2, dirt: 3, rock: 4, sand: 5, snow: 6, asphalt: 7, mud: 8, gravel: 9, moss: 10, ash: 11,
  ice: 12, tiles: 13, granite: 14, limestone: 15, mossy_rock: 16, stratified_rock: 17, sandstone: 18, slate: 19, snowy_rock: 20
};
const ALIAS_MATERIAL = {
  automatico: 0, hierba: 1, hierba_seca: 2, tierra: 3, earth: 3, roca: 4, arena: 5, nieve: 6, asfalto: 7, barro: 8, grava: 9,
  musgo: 10, ceniza: 11, hielo: 12, baldosa: 13, paving: 13, granito: 14, caliza: 15, estratos: 17, arenisca: 18, pizarra: 19
};
// Altura de la hierba, en proporción a la normal (default: la de todo el mapa, grassHeight)
export const PAINT_HEIGHT = { short: 0.35, medium: 1, tall: 1.8, default: 0 };
export const PAINT_VEGETATION = { auto: 'auto', none: 'nada', grass: 'hierba', wheat: 'trigo', flowers: 'flores', tall_grass: 'hierbaAlta', bamboo: 'bambu', reeds: 'juncos' };
const ALIAS_VEGETACION = { nada: 'nada', clear: 'nada', hierba: 'hierba', trigo: 'trigo', flores: 'flores', hierbaalta: 'hierbaAlta', hierba_alta: 'hierbaAlta', bambu: 'bambu', juncos: 'juncos' };

export function punto(v) {
  if (Array.isArray(v) && v.length >= 2) v = { x: v[0], z: v[v.length >= 3 ? 2 : 1] };
  if (!v || typeof v !== 'object' || v.x == null || v.z == null) return null;
  const x = Number(v.x), z = Number(v.z);
  return Number.isFinite(x) && Number.isFinite(z) ? { x, z } : null;
}

// Agua sin los ríos (mar y lagos) y proyección a cada río con su muestreo guardado: aguaEn para miles de puntos
export function medidorAgua(E, esc) {
  const rios = (esc.caminos || []).filter(c => E.esRio(c) && c.puntos.length >= 2).map(c => {
    const mu = E.muestrearCamino(c, 2);
    return { c, mu, niv: E.nivelesRio(esc, c, mu) };
  });
  const sinRios = Object.assign({}, esc, { caminos: [] });
  return (x, z) => {
    let n = E.aguaEn(sinRios, x, z);
    for (const r of rios) {
      const rad = r.c.ancho * 0.72;
      let mejor = rad * rad, niv = -Infinity;
      for (let k = 0; k < r.mu.length; k++) {
        const d = (r.mu[k].x - x) ** 2 + (r.mu[k].z - z) ** 2;
        if (d <= mejor + 1) { if (d <= mejor) { mejor = d; niv = r.niv[k]; } }
      }
      if (niv > n) n = niv;
    }
    return n;
  };
}

function gradiente(E, esc, x, z) {
  const d = Math.max(1, E.paso(esc));
  const gx = (E.alturaEn(esc, x + d, z) - E.alturaEn(esc, x - d, z)) / (2 * d);
  const gz = (E.alturaEn(esc, x, z + d) - E.alturaEn(esc, x, z - d)) / (2 * d);
  return { gx, gz, t: Math.hypot(gx, gz) };
}
// E.materialEn va por índices de la rejilla, no por metros
export function materialXZ(E, esc, x, z, rango) {
  const r = esc.terreno.res, p = E.paso(esc), m = esc.terreno.tam / 2;
  return E.materialEn(esc, clamp(Math.round((x + m) / p), 0, r - 1), clamp(Math.round((z + m) / p), 0, r - 1), rango);
}
const rumbo = (x, z) => (Math.round(Math.atan2(x, z) * 180 / Math.PI) + 360) % 360;

function sonda(E, esc, agua, p) {
  const m = esc.terreno.tam / 2;
  if (Math.abs(p.x) > m || Math.abs(p.z) > m) return { x: r1(p.x), z: r1(p.z), outOfBounds: true };
  const h = E.alturaEn(esc, p.x, p.z), g = gradiente(E, esc, p.x, p.z), n = agua(p.x, p.z);
  const mat = E.MATERIALES.find(q => q.id === materialXZ(E, esc, p.x, p.z));
  const veg = E.vegetacionEn(esc, p.x, p.z);
  const out = { x: r1(p.x), z: r1(p.z), height: r1(h), slopeDeg: grados(g.t) };
  if (g.t > 0.02) out.downhillRotation = rumbo(-g.gx, -g.gz);
  if (n > h) { out.waterLevel = r1(n); out.waterDepth = r1(n - h); }
  if (mat) out.material = Object.keys(PAINT_MATERIALS).find(k => PAINT_MATERIALS[k] === mat.id) || mat.nombre;
  if (veg && veg.tipo) out.vegetation = Object.keys(PAINT_VEGETATION).find(k => PAINT_VEGETATION[k] === veg.tipo) || veg.tipo;
  return out;
}

// probe: un punto, una lista de puntos o { from, to, step } (perfil con resumen)
export function sondear(E, esc, cfg) {
  const agua = medidorAgua(E, esc);
  const uno = punto(cfg);
  if (uno) return sonda(E, esc, agua, uno);
  if (Array.isArray(cfg)) {
    const ps = cfg.map(punto);
    if (!ps.length || ps.some(p => !p)) throw new Error('probe: usa { x, z }, una lista de puntos o { from, to, step }.');
    return ps.slice(0, 500).map(p => sonda(E, esc, agua, p));
  }
  const a = punto(cfg && cfg.from), b = punto(cfg && cfg.to);
  if (!a || !b) throw new Error('probe: usa { x, z }, una lista de puntos o { from, to, step }.');
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const n = clamp(Math.ceil(L / Math.max(0.5, Number(cfg.step) || L / 20)), 1, 400);
  const points = [];
  for (let k = 0; k <= n; k++) points.push(sonda(E, esc, agua, { x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }));
  const dentro = points.filter(p => !p.outOfBounds);
  if (!dentro.length) throw new Error('probe: el perfil queda fuera del mapa.');
  let sube = 0, baja = 0, max = 0;
  for (let k = 1; k < dentro.length; k++) {
    const d = dentro[k].height - dentro[k - 1].height;
    if (d > 0) sube += d; else baja -= d;
    max = Math.max(max, Math.abs(d) / (L / n));
  }
  return {
    length: r1(L), minHeight: Math.min(...dentro.map(p => p.height)), maxHeight: Math.max(...dentro.map(p => p.height)),
    climb: r1(sube), descent: r1(baja), maxSlopeDeg: grados(max), crossesWater: dentro.some(p => p.waterDepth > 0), points
  };
}

// surveyTerrain: mapa de alturas en texto. Cada fila va de oeste a este; las filas, de norte a sur.
export function reconocer(E, esc, opts = {}) {
  const T = esc.terreno.tam, n = clamp(Math.round(Number(opts.cells) || 16), 4, 64);
  const c = punto(opts.center) || { x: 0, z: 0 }, lado = clamp(Number(opts.size) || T, 8, T);
  const agua = medidorAgua(E, esc), cel = lado / n, m = T / 2;
  const xs = [], rows = [];
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < n; i++) xs.push(r1(c.x - lado / 2 + (i + 0.5) * cel));
  for (let j = 0; j < n; j++) {
    const z = c.z - lado / 2 + (j + 0.5) * cel, f = [];
    for (const x of xs) {
      if (Math.abs(x) > m || Math.abs(z) > m) { f.push('·'); continue; }
      const h = E.alturaEn(esc, x, z), g = gradiente(E, esc, x, z).t;
      min = Math.min(min, h); max = Math.max(max, h);
      f.push((agua(x, z) > h ? '~' : '') + Math.round(h) + (g > 1.2 ? '!' : g > 0.45 ? '/' : ''));
    }
    rows.push({ z: r1(z), cells: f.join(' ') });
  }
  return {
    legend: 'Altura en m del centro de cada celda. ~ bajo el agua · / ladera (> 24°) · ! pared (> 50°). Columnas de oeste (x−) a este (x+); filas de norte (z−) a sur (z+).',
    mapSize: T, cellSize: r1(cel), terrainStep: Math.round(E.paso(esc) * 100) / 100, minHeight: r1(min), maxHeight: r1(max),
    waterLevel: esc.terreno.agua && esc.terreno.agua.activa ? r1(esc.terreno.agua.nivel) : null, x: xs, rows
  };
}

export const SITE_KINDS = ['flat', 'cliff', 'shore', 'summit', 'river'];

// findSites: sitios que cumplen una condición, del mejor al peor y separados entre sí
export function buscarSitios(E, esc, opts = {}) {
  const kind = clave(opts.kind || 'flat');
  if (!SITE_KINDS.includes(kind)) throw new Error('findSites: kind debe ser ' + SITE_KINDS.join(' | ') + '.');
  const T = esc.terreno.tam, m = T / 2 - Math.max(4, T * 0.03), agua = medidorAgua(E, esc);
  const cerca = punto(opts.near), dentroDe = Number(opts.within) || (cerca ? T * 0.25 : Infinity);
  const n = clamp(Math.round(Number(opts.count) || 5), 1, 30), R = clamp(Number(opts.radius) || 8, 2, T * 0.25);
  const libre = opts.avoidExisting !== false;
  const objetos = libre ? (esc.elementos || []).filter(el => el.tipo !== 'bosque' && el.tipo !== 'inicio').map(el => ({ x: el.x, z: el.z, r: Math.min(40, E.radioElemento(el) || 4) })) : [];
  const caminos = libre ? (esc.caminos || []).filter(c => c.puntos.length >= 2).map(c => ({ a: c.ancho, mu: E.muestrearCamino(c, 4) })) : [];
  const vale = (x, z, r) => Math.abs(x) <= m && Math.abs(z) <= m && (!cerca || Math.hypot(x - cerca.x, z - cerca.z) <= dentroDe) &&
    objetos.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r) && caminos.every(c => c.mu.every(p => Math.hypot(p.x - x, p.z - z) > c.a / 2 + r));
  const H = (x, z) => E.alturaEn(esc, x, z);
  const cand = [], paso = Math.max(3, T / 90);

  if (kind === 'river') {
    // Recorridos rectos que bajan sin parar y con pendiente suave (los que admiten rápidos realistas)
    const L = clamp(Number(opts.length) || T * 0.3, 20, T), maxP = Math.tan((Number(opts.maxSlope) || 7.5) * Math.PI / 180), N = Math.max(5, Math.round(L / 8));
    const g = Math.max(8, T / 28);
    for (let x = -m; x <= m; x += g) for (let z = -m; z <= m; z += g) for (let a = 0; a < 16; a++) {
      const dx = Math.sin(a * Math.PI / 8), dz = Math.cos(a * Math.PI / 8);
      if (Math.abs(x + dx * L) > m || Math.abs(z + dz * L) > m) continue;
      const h0 = H(x, z), caida = h0 - H(x + dx * L, z + dz * L);
      if (caida < Math.max(1, L * 0.012) || caida / L > maxP) continue;
      let malo = 0, seco = true;
      for (let k = 0; k <= N && seco; k++) {
        const s = k / N, px = x + dx * L * s, pz = z + dz * L * s, h = H(px, pz);
        malo = Math.max(malo, Math.abs(h - (h0 - caida * s)));
        if (agua(px, pz) > h || malo > 3 || !vale(px, pz, 3)) seco = false;
      }
      if (seco) cand.push({ x, z, dx, dz, s: -malo - Math.abs(caida / L - 0.045) * 30, caida, malo });
    }
    cand.sort((p, q) => q.s - p.s);
    return separar(cand, n, L * 0.3).map(c => ({
      points: [0, 0.33, 0.66, 1].map(s => ({ x: r1(c.x + c.dx * L * s), z: r1(c.z + c.dz * L * s) })),
      length: r1(L), drop: r1(c.caida), slopeDeg: grados(c.caida / L), unevenness: r1(c.malo)
    }));
  }

  for (let x = -m; x <= m; x += paso) for (let z = -m; z <= m; z += paso) {
    if (cerca && Math.hypot(x - cerca.x, z - cerca.z) > dentroDe) continue;
    const h = H(x, z);
    if (kind === 'flat') {
      if (agua(x, z) > h - 0.3) continue;
      let a = h, b = h, mojado = false;
      for (let k = 0; k < 16; k++) {
        const an = k * Math.PI / 8, rr = k % 2 ? R : R * 0.5, px = x + Math.sin(an) * rr, pz = z + Math.cos(an) * rr, q = H(px, pz);
        a = Math.min(a, q); b = Math.max(b, q);
        if (agua(px, pz) > q) mojado = true;
      }
      const pend = (b - a) / (2 * R);
      if (mojado || grados(pend) > (Number(opts.maxSlope) || 8) || !vale(x, z, R)) continue;
      cand.push({ x, z, s: -pend * 100, d: { height: r1(h), unevenness: r1(b - a) } });
    } else if (kind === 'summit') {
      let alto = true, bajo = 0;
      for (let k = 0; k < 16 && alto; k++) { const an = k * Math.PI / 8, q = H(x + Math.sin(an) * R * 2, z + Math.cos(an) * R * 2); if (q > h) alto = false; bajo = Math.max(bajo, h - q); }
      if (alto && bajo > 1 && vale(x, z, R)) cand.push({ x, z, s: h + bajo, d: { height: r1(h), prominence: r1(bajo) } });
    } else if (kind === 'shore') {
      const n0 = agua(x, z);
      if (n0 > h) continue;
      for (let k = 0; k < 16; k++) {
        const an = k * Math.PI / 8, px = x + Math.sin(an) * 6, pz = z + Math.cos(an) * 6, w = agua(px, pz), t = gradiente(E, esc, x, z).t;
        if (w > H(px, pz) && h - w < 2.5) { if (vale(x, z, Math.min(R, 3))) cand.push({ x, z, s: -t * 10 - Math.abs(h - w - 0.6), d: { height: r1(h), waterLevel: r1(w), slopeDeg: grados(t), rotationToWater: rumbo(px - x, pz - z) } }); break; }
      }
    } else { // cliff: pie de una pared, con su altura e inclinación
      const minH = Number(opts.minHeight) || 10, h1 = gradiente(E, esc, x, z).t;
      if (h1 > 0.6 || agua(x, z) > h + 0.5) continue;
      let mejor = null;
      for (let k = 0; k < 16; k++) {
        const an = k * Math.PI / 8, dx = Math.sin(an), dz = Math.cos(an);
        let cima = h, dCima = 0, base = null;
        for (let d = 1.5; d <= 30; d += 1.5) {
          const q = H(x + dx * d, z + dz * d);
          if (base == null && q > h + 1.5) { if (d > 9) break; base = d; }
          if (q > cima + 0.5) { cima = q; dCima = d; } else if (base != null && d > dCima + 4) break;
        }
        if (base == null || cima - h < minH) continue;
        const incl = Math.atan2(cima - h, Math.max(1, dCima - base + 1.5)) * 180 / Math.PI;
        if (!mejor || incl > mejor.incl) mejor = { incl, alto: cima - h, dx, dz };
      }
      if (mejor && vale(x, z, 2)) cand.push({ x, z, s: mejor.incl + Math.min(20, mejor.alto * 0.3), d: { height: r1(h), wallHeight: r1(mejor.alto), wallSlopeDeg: Math.round(mejor.incl), rotation: rumbo(-mejor.dx, -mejor.dz), realisticWaterfall: mejor.incl >= 68 && mejor.alto >= 6 } });
    }
  }
  cand.sort((p, q) => q.s - p.s);
  return separar(cand, n, Math.max(R * 2, 12)).map(c => Object.assign({ x: r1(c.x), z: r1(c.z) }, c.d));
}
function separar(cand, n, d) {
  const out = [];
  for (const c of cand) { if (out.length >= n) break; if (out.every(o => Math.hypot(o.x - c.x, o.z - c.z) >= d)) out.push(c); }
  return out;
}

// paint: capas exactas de suelo y vegetación. Cada una: { material, vegetation, density, soft } y su forma:
// círculo { pos, radius }, franja { points, width } o polígono { area: [puntos] }. Devuelve avisos.
export function pintarCapas(E, esc, capas) {
  const avisos = [], t = esc.terreno, r = t.res, p = E.paso(esc), m = t.tam / 2;
  capas.forEach((c, idx) => {
    const nom = `paint #${idx + 1}`;
    if (!c || typeof c !== 'object') { avisos.push(`${nom} omitido: no es un objeto.`); return; }
    let mat = null, veg = null;
    if (c.material != null) {
      const k = clave(c.material);
      mat = PAINT_MATERIALS[k] ?? ALIAS_MATERIAL[k] ?? (E.MATERIALES.some(q => q.id === Number(c.material)) ? Number(c.material) : null);
      if (mat == null) avisos.push(`${nom}: material "${c.material}" desconocido (${Object.keys(PAINT_MATERIALS).join(', ')}).`);
    }
    if (c.vegetation != null) {
      const k = clave(c.vegetation);
      veg = PAINT_VEGETATION[k] ?? ALIAS_VEGETACION[k] ?? null;
      if (veg == null) avisos.push(`${nom}: vegetation "${c.vegetation}" desconocida (${Object.keys(PAINT_VEGETATION).join(', ')}).`);
    }
    let alto = null;
    if (c.height != null) {
      const k = PAINT_HEIGHT[clave(c.height)] ?? Number(c.height);
      if (k === 0 || k > 0) alto = k === 0 ? 0 : E.codAltoHierba(k);
      else avisos.push(`${nom}: height "${c.height}" desconocida (${Object.keys(PAINT_HEIGHT).join(', ')} o un número).`);
    }
    if (mat == null && veg == null && alto == null) { if (c.material == null && c.vegetation == null && c.height == null) avisos.push(`${nom} omitido: falta material, vegetation o height.`); return; }
    // distancia con signo al borde de la forma: < 0 dentro
    const cen = punto(c.pos), area = Array.isArray(c.area) ? c.area.map(punto).filter(Boolean) : null, lin = Array.isArray(c.points) ? c.points.map(punto).filter(Boolean) : null;
    let dist, pts, ext;
    const alSeg = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, u = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a.x - dx * u, z - a.z - dz * u); };
    if (area && area.length >= 3) {
      pts = area; ext = 0;
      dist = (x, z) => {
        let d = Infinity, dentro = false;
        for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
          const a = area[i], b = area[j];
          d = Math.min(d, alSeg(x, z, a, b));
          if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) dentro = !dentro;
        }
        return dentro ? -d : d;
      };
    } else if (lin && lin.length >= 2) {
      const w = Math.max(p, Number(c.width) || 4) / 2; pts = lin; ext = w;
      dist = (x, z) => { let d = Infinity; for (let i = 1; i < lin.length; i++) d = Math.min(d, alSeg(x, z, lin[i - 1], lin[i])); return d - w; };
    } else if (cen) {
      const R = Math.max(p * 0.75, Number(c.radius) || 8); pts = [cen]; ext = R;
      dist = (x, z) => Math.hypot(x - cen.x, z - cen.z) - R;
    } else { avisos.push(`${nom} omitido: falta la forma (pos y radius, points y width, o area con 3 puntos o más).`); return; }
    const soft = clamp(c.soft != null ? Number(c.soft) || 0 : 1.5, 0, 40), rnd = E.mulberry32(9176 + idx * 131);
    const dens = clamp(c.density != null ? Number(c.density) || 0 : 0.7, 0, 1);
    const cod = veg == null ? null : veg === 'auto' ? 0 : veg === 'nada' || dens === 0 ? E.VEG_NADA : null;
    const lim = (v, f) => clamp(f((v + m) / p), 0, r - 1);
    const i0 = lim(Math.min(...pts.map(q => q.x)) - ext - soft, Math.floor), i1 = lim(Math.max(...pts.map(q => q.x)) + ext + soft, Math.ceil);
    const j0 = lim(Math.min(...pts.map(q => q.z)) - ext - soft, Math.floor), j1 = lim(Math.max(...pts.map(q => q.z)) + ext + soft, Math.ceil);
    if (alto != null && !t.alturaHierba) t.alturaHierba = new Uint8Array(r * r);
    if (veg != null && !t.vegetacion) t.vegetacion = new Uint8Array(r * r);
    let tocados = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = dist(-m + i * p, -m + j * p);
      // borde irregular: la probabilidad cae de 1 a 0 a lo ancho de `soft`, centrado en el borde
      if (soft > 0 ? d > soft / 2 || (d > -soft / 2 && rnd() > 0.5 - d / soft) : d > 0) continue;
      const k = j * r + i; tocados++;
      if (mat != null) t.materiales[k] = mat;
      if (alto != null) t.alturaHierba[k] = alto;
      if (veg != null) t.vegetacion[k] = cod != null ? cod : E.codVegetacion(veg, dens);
    }
    if (!tocados) avisos.push(`${nom} no toca ningún punto del terreno: está fuera del mapa o es menor que la rejilla (${Math.round(p * 100) / 100} m; sube res).`);
  });
  return avisos;
}

// captureMap: plano cenital con cuadrícula en metros (norte, z−, arriba)
export function dibujarPlano(E, esc, opts = {}, crearCanvas) {
  const T = esc.terreno.tam, lado = clamp(Number(opts.size) || T, 16, T), c = punto(opts.center) || { x: 0, z: 0 };
  const W = clamp(Math.round(Number(opts.width) || 1024), 256, 2048), mar = 34, S = W - mar;
  const cv = crearCanvas(W, W), g = cv.getContext('2d'), agua = medidorAgua(E, esc);
  const x0 = c.x - lado / 2, z0 = c.z - lado / 2, px = x => mar + (x - x0) / lado * S, pz = z => mar + (z - z0) / lado * S;
  const n = Math.min(320, S), im = g.createImageData(n, n), hs = new Float32Array(n * n);
  const cel = lado / n;
  let mn = Infinity, mx = -Infinity;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = E.alturaEn(esc, x0 + (i + 0.5) * cel, z0 + (j + 0.5) * cel); hs[j * n + i] = h; mn = Math.min(mn, h); mx = Math.max(mx, h); }
  const cotas = [0.5, 1, 2, 5, 10, 20, 50].find(q => (mx - mn) / q <= 14) || 100;
  const rango = E.rangoAlturas(esc), colores = E.MATERIALES.map(q => [1, 3, 5].map(k => parseInt(q.color.slice(k, k + 2), 16)));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * cel, z = z0 + (j + 0.5) * cel, h = hs[j * n + i], k = (j * n + i) * 4;
    const hx = hs[j * n + Math.min(n - 1, i + 1)], hz = hs[Math.min(n - 1, j + 1) * n + i];
    const fuera = Math.abs(x) > T / 2 || Math.abs(z) > T / 2;
    const mat = fuera ? 0 : materialXZ(E, esc, x, z, rango);
    let col = (colores[mat] || colores[1]).slice();
    const luz = clamp(0.92 + ((hx - h) * 0.7 + (hz - h) * 0.7) / cel * 0.55, 0.45, 1.35); // sol del noroeste
    col = col.map(v => v * luz);
    if (Math.floor(h / cotas) !== Math.floor(hx / cotas) || Math.floor(h / cotas) !== Math.floor(hz / cotas)) col = col.map(v => v * 0.72);
    const w = fuera ? -Infinity : agua(x, z);
    if (w > h) { const f = clamp(0.55 + (w - h) * 0.06, 0.55, 0.9); col = [30, 105, 170].map((v, q) => v * f + col[q] * (1 - f)); }
    if (fuera) col = [40, 40, 44];
    im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = 255;
  }
  const tmp = crearCanvas(n, n); tmp.getContext('2d').putImageData(im, 0, 0);
  g.fillStyle = '#15171b'; g.fillRect(0, 0, W, W);
  g.drawImage(tmp, mar, mar, S, S);
  g.save(); g.beginPath(); g.rect(mar, mar, S, S); g.clip();
  const colCam = { tierra: '#d8a86a', grava: '#d0ccc4', asfalto: '#26272b', piedra: '#cfc4ae', adoquin: '#cfc4ae', arena: '#f0dda0', barro: '#6b4a30', nieve: '#ffffff', riachuelo: '#2f86d6' };
  for (const cam of esc.caminos || []) {
    const mu = cam.puntos.length >= 2 ? E.muestrearCamino(cam, 3) : [];
    if (!mu.length) continue;
    g.strokeStyle = colCam[cam.tipo] || '#d8a86a'; g.lineWidth = Math.max(2, cam.ancho / lado * S); g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 0.85;
    g.beginPath(); mu.forEach((q, k) => k ? g.lineTo(px(q.x), pz(q.z)) : g.moveTo(px(q.x), pz(q.z))); g.stroke(); g.globalAlpha = 1;
  }
  // Cuadrícula
  const grid = Number(opts.grid) > 0 ? Math.max(Number(opts.grid), lado / 40) : [5, 10, 20, 25, 50, 100, 200, 250].find(q => lado / q <= 14) || 500;
  g.font = '12px sans-serif';
  const lineas = [];
  for (let v = Math.ceil(x0 / grid) * grid; v <= x0 + lado; v += grid) lineas.push(['x', v, px(v)]);
  for (let v = Math.ceil(z0 / grid) * grid; v <= z0 + lado; v += grid) lineas.push(['z', v, pz(v)]);
  for (const [eje, v, q] of lineas) {
    g.strokeStyle = Math.abs(v) < 1e-6 ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.28)'; g.lineWidth = 1;
    g.beginPath(); if (eje === 'x') { g.moveTo(q, mar); g.lineTo(q, W); } else { g.moveTo(mar, q); g.lineTo(W, q); } g.stroke();
  }
  // Objetos: círculo de su huella y nombre (los bosques, solo el contorno)
  const items = [];
  const gruposVistos = new Set();
  for (const el of esc.elementos || []) {
    if (Math.abs(el.x - c.x) > lado / 2 + 20 || Math.abs(el.z - c.z) > lado / 2 + 20) continue;
    const id = String((el.props && el.props._bpId) || el.id), R = Math.max(3, Math.min(400, (E.radioElemento(el) || 3)) / lado * S), X = px(el.x), Z = pz(el.z);
    const bosque = el.tipo === 'bosque' || el.tipo === 'plantio' || el.tipo === 'animales';
    g.strokeStyle = bosque ? '#7dff7a' : el.tipo === 'lago' ? '#8fd0ff' : '#ffd23f'; g.lineWidth = 1.5; g.setLineDash(bosque ? [5, 4] : []);
    g.beginPath(); g.arc(X, Z, R, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    if (!bosque && el.tipo !== 'lago') {
      const a = (el.rotY || 0) * Math.PI / 180; // hacia dónde mira su frente (+z local)
      g.beginPath(); g.moveTo(X, Z); g.lineTo(X + Math.sin(a) * (R + 6), Z + Math.cos(a) * (R + 6)); g.stroke();
    }
    // De un conjunto o una hilera, solo el nombre del primero: los demás se taparían entre sí
    const grupo = el.props && el.props._bpCfg && el.props._bpCfg.group;
    if (grupo && gruposVistos.has(grupo)) continue;
    if (grupo) gruposVistos.add(grupo);
    items.push([id, X, Z]);
  }
  if (opts.labels !== false) for (const [id, X, Z] of items.slice(0, 120)) {
    g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; g.fillStyle = '#fff';
    const tx = clamp(X + 5, mar + 2, W - 8 - id.length * 6.5); g.strokeText(id, tx, Z - 5); g.fillText(id, tx, Z - 5);
  }
  // Avisos de la revisión: número rojo en su sitio
  const marcas = (opts.avisos || []).filter(w => w.at && Math.abs(w.at[0] - c.x) <= lado / 2 && Math.abs(w.at[1] - c.z) <= lado / 2).slice(0, 40).map((w, k) => ({ n: k + 1, code: w.code, at: w.at, message: w.message }));
  for (const q of marcas) {
    const X = px(q.at[0]), Z = pz(q.at[1]);
    g.beginPath(); g.arc(X, Z, 9, 0, Math.PI * 2); g.fillStyle = '#e02424'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.fillText(String(q.n), X - (q.n > 9 ? 6.5 : 3.2), Z + 4);
  }
  g.font = '12px sans-serif';
  g.restore();
  g.fillStyle = '#e8e8ea';
  for (const [eje, v, q] of lineas) { const s = String(Math.round(v)); if (eje === 'x') g.fillText(s, clamp(q - s.length * 3.3, mar, W - s.length * 7), 22); else g.fillText(s, 2, clamp(q + 4, mar + 10, W - 4)); }
  g.fillText('N↑ x→', 2, 12);
  const format = opts.format === 'image/jpeg' ? 'image/jpeg' : 'image/png';
  return {
    preset: 'map', width: W, height: W, center: { x: c.x, z: c.z }, size: lado, grid, contour: cotas, minHeight: r1(mn), maxHeight: r1(mx),
    legend: `Plano cenital: norte (z−) arriba, este (x+) a la derecha. Cuadrícula de ${grid} m con las coordenadas en los márgenes; curvas de nivel cada ${cotas} m. Azul: agua. Amarillo: objetos, con una raya hacia donde miran. Verde discontinuo: bosques y plantíos.${marcas.length ? ' Círculos rojos numerados: avisos de getSceneReport(), en marks.' : ''}`,
    ...(marcas.length ? { marks: marcas } : {}),
    dataUrl: cv.toDataURL(format, 0.88)
  };
}
