// Malla de navegación: por dónde puede andar un personaje. Convierte los datos del mundo (relieve, agua, choques y
// suelos pisables, ver datosNavegacion en js/navegacion.js) en losetas de navcat (js/vendor/navcat/, MIT).
// Sin DOM ni Three.js: se ejecuta en un worker (js/navegacion-worker.js) y se puede probar con node --test.
//
// No usa las mallas 3D: rellena directamente las columnas de vóxeles con lo mismo que usa la física (js/mundo-sdk.js),
// así que un personaje puede ir justo por donde podría ir el jugador.
import * as N from './vendor/navcat/navcat.js';

const LADO = 64, BORDE = 4; // celdas por loseta y margen que se comparte con las vecinas

// Medidas del personaje y de la malla (metros)
// isla: metros cuadrados que debe tener una zona suelta para contar (lo alto de un muro o de una fuente no cuenta)
export const CONFIG = { isla: 30, radio: 0.4, alto: 1.8, paso: 0.6, pendiente: 48, vado: 0.7, celda: 0.4, vertical: 0.2 };

export function medidas(datos) {
  const c = datos.cfg, lado = LADO * c.celda;
  return { lado, n: Math.ceil(datos.tam / lado) };
}

export function crearMalla(datos) {
  const m = N.createNavMesh(), { lado } = medidas(datos);
  m.tileWidth = m.tileHeight = lado;
  m.origin[0] = m.origin[2] = -datos.tam / 2; m.origin[1] = datos.y0;
  return m;
}

// Apaga las zonas sueltas más pequeñas que cfg.isla: nadie puede llegar a ellas y confundirían a quien busca «el suelo
// más cercano». Devuelve cuántos polígonos ha apagado
export function apagarIslas(malla, minimo) {
  const nodos = malla.nodes, visto = new Set();
  let apagados = 0;
  const area = nd => {
    const t = malla.tiles[nd.tileId], p = t.polys[nd.polyIndex].vertices, v = t.vertices;
    let s = 0;
    for (let k = 2; k < p.length; k++) { const a = p[0] * 3, b = p[k - 1] * 3, c = p[k] * 3; s += Math.abs((v[b] - v[a]) * (v[c + 2] - v[a + 2]) - (v[c] - v[a]) * (v[b + 2] - v[a + 2])) / 2; }
    return s;
  };
  for (const t of Object.values(malla.tiles)) for (const ini of t.polyNodes) {
    if (visto.has(ini)) continue;
    const zona = [ini]; visto.add(ini);
    let total = 0;
    for (let k = 0; k < zona.length; k++) {
      const nd = nodos[zona[k]];
      total += area(nd);
      for (const l of nd.links) { const q = malla.links[l].toNodeIndex; if (!visto.has(q)) { visto.add(q); zona.push(q); } }
    }
    for (const q of zona) nodos[q].flags = total < minimo ? 0 : 1;
    if (total < minimo) apagados += zona.length;
  }
  return apagados;
}

const lejos = (o, x0, z0, x1, z1) => o.x + o.r < x0 || o.x - o.r > x1 || o.z + o.r < z0 || o.z - o.r > z1;

// Loseta (tx, tz) lista para N.addTile, o null si ahí no se puede andar
export function construirLoseta(datos, tx, tz) {
  const c = datos.cfg, celda = c.celda, cv = c.vertical, medio = datos.tam / 2, lado = LADO * celda, n = LADO + BORDE * 2;
  const x0 = -medio + tx * lado, z0 = -medio + tz * lado, bx = x0 - BORDE * celda, bz = z0 - BORDE * celda;
  const y0 = datos.y0, y1 = datos.y1, SI = N.WALKABLE_AREA, NO = N.NULL_AREA;
  const hf = N.createHeightfield(n, n, [bx, y0, bz, bx + n * celda, y1, bz + n * celda], celda, cv);
  const V = y => Math.max(0, Math.round((y - y0) / cv));
  const pasoV = Math.max(1, Math.floor(c.paso / cv + 1e-6)), altoV = Math.ceil(c.alto / cv), radioV = Math.max(1, Math.round(c.radio / celda));
  const poner = (i, j, a, b, area) => { a = V(a); b = V(b); N.addHeightfieldSpan(hf, i, j, Math.min(a, b - 1 < 0 ? 0 : b - 1), Math.max(b, 1), area, pasoV); };

  // Suelos que no son el relieve: tableros, rampas, cuevas y puentes de camino, ya medidos en la rejilla de celdas
  const i0 = tx * LADO - BORDE, j0 = tz * LADO - BORDE;
  const parches = datos.parches.filter(p => p.i0 < i0 + n && p.i0 + p.w > i0 && p.j0 < j0 + n && p.j0 + p.h > j0);
  const cuevas = parches.filter(p => p.techo);

  // 1. Relieve
  const H = datos.alturas, res = datos.res, pr = datos.tam / (res - 1), W = datos.agua, tan = Math.tan(c.pendiente * Math.PI / 180), lim = medio - 2;
  let hay = false;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = bx + (i + 0.5) * celda, z = bz + (j + 0.5) * celda;
    if (x < -lim || x > lim || z < -lim || z > lim) continue;
    const gi = (x + medio) / pr, gj = (z + medio) / pr, a = Math.min(res - 2, gi | 0), b = Math.min(res - 2, gj | 0), fx = gi - a, fz = gj - b;
    const h00 = H[b * res + a], h10 = H[b * res + a + 1], h01 = H[(b + 1) * res + a], h11 = H[(b + 1) * res + a + 1];
    const y = (h00 * (1 - fx) + h10 * fx) * (1 - fz) + (h01 * (1 - fx) + h11 * fx) * fz;
    const gx = ((h10 - h00) * (1 - fz) + (h11 - h01) * fz) / pr, gz = ((h01 - h00) * (1 - fx) + (h11 - h10) * fx) / pr;
    let area = Math.hypot(gx, gz) > tan ? NO : SI;
    if (area === SI && W) { const k = Math.min(W.n - 1, Math.round((z + medio) / W.paso)) * W.n + Math.min(W.n - 1, Math.round((x + medio) / W.paso)); if (W.v[k] - y > c.vado) area = NO; }
    let suelo = null;
    for (const p of cuevas) {
      const u = i + i0 - p.i0, v = j + j0 - p.j0;
      if (u < 0 || v < 0 || u >= p.w || v >= p.h || !Number.isFinite(p.y[v * p.w + u])) continue;
      suelo = p.y[v * p.w + u];
      poner(i, j, y0, suelo, SI);
      if (y > p.techo[v * p.w + u]) poner(i, j, p.techo[v * p.w + u], y, area);
      break;
    }
    if (suelo === null) poner(i, j, y0, y, area);
    if (area === SI || suelo !== null) hay = true;
  }
  if (!hay && !parches.length) return null;

  // 2. Choques: cajas y cilindros macizos. Por arriba se andan solo si el motor deja pisarlos
  const g = celda * 0.35;
  for (const o of datos.obstaculos) {
    if (lejos(o, bx, bz, bx + n * celda, bz + n * celda)) continue;
    const ia = Math.max(0, Math.floor((o.x - o.r - bx) / celda) - 1), ib = Math.min(n - 1, Math.ceil((o.x + o.r - bx) / celda) + 1);
    const ja = Math.max(0, Math.floor((o.z - o.r - bz) / celda) - 1), jb = Math.min(n - 1, Math.ceil((o.z + o.r - bz) / celda) + 1);
    for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) {
      const dx = bx + (i + 0.5) * celda - o.x, dz = bz + (j + 0.5) * celda - o.z;
      if (o.hx == null ? dx * dx + dz * dz > (o.r + g) ** 2 : Math.abs(dx * o.cos - dz * o.sin) > o.hx + g || Math.abs(dx * o.sin + dz * o.cos) > o.hz + g) continue;
      poner(i, j, o.yMin, o.yMax, o.pisa ? SI : NO);
    }
  }

  // 3. Tableros y rampas
  for (const p of parches) {
    if (p.techo) continue;
    for (let v = Math.max(0, j0 - p.j0); v < p.h && v + p.j0 < j0 + n; v++) for (let u = Math.max(0, i0 - p.i0); u < p.w && u + p.i0 < i0 + n; u++) {
      const y = p.y[v * p.w + u];
      if (Number.isFinite(y)) poner(u + p.i0 - i0, v + p.j0 - j0, y - p.grueso, y, SI);
    }
  }

  N.filterLowHangingWalkableObstacles(hf, pasoV);
  N.filterLedgeSpans(hf, altoV, pasoV);
  N.filterWalkableLowHeightSpans(hf, altoV);
  const ctx = N.BuildContext.create(), chf = N.buildCompactHeightfield(ctx, altoV, pasoV, hf);
  N.erodeWalkableArea(radioV, chf);
  N.buildDistanceField(chf);
  N.buildRegions(ctx, chf, BORDE, 12, 40);
  const pm = N.buildPolyMesh(ctx, N.buildContours(ctx, chf, 1.2, 24, N.ContourBuildFlags.CONTOUR_TESS_WALL_EDGES), 6);
  if (!pm.nPolys || !pm.vertices.length) return null;
  for (let k = 0; k < pm.nPolys; k++) { if (pm.areas[k] === SI) pm.areas[k] = 0; if (pm.areas[k] === 0) pm.flags[k] = 1; }
  const det = N.buildPolyMeshDetail(ctx, pm, chf, celda * 6, cv * 2);
  const tp = N.polyMeshToTilePolys(pm), td = N.polyMeshDetailToTileDetailMesh(tp.polys, det);
  return N.buildTile({
    bounds: pm.bounds, vertices: tp.vertices, polys: tp.polys,
    detailMeshes: td.detailMeshes, detailVertices: td.detailVertices, detailTriangles: td.detailTriangles,
    tileX: tx, tileY: tz, tileLayer: 0, cellSize: celda, cellHeight: cv,
    walkableHeight: c.alto, walkableRadius: c.radio, walkableClimb: c.paso
  });
}
