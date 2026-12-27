// Afloramientos rocosos con GeoloJS (núcleo + adaptador de Three copiados en js/vendor/geolojs; MIT, Max Liebscher).
// Las formas nuevas (farallón, torre, columnas, calzada y mesa) salen de js/geo/formaciones.js y se dibujan aquí igual.
// Tipo 'afloramiento': pared estratificada de arenisca, caliza con agujas, granito en bolos o arenisca de Gohrisch
// (también repisa, pilar y abrigo bajo roca) con piedras caídas al pie.
// - La pared (150–650 ms de cálculo) se genera en un worker de módulo, en cola y con caché por roca/forma/semilla/LOD:
//   primero el nivel lejano y luego el cercano (THREE.LOD). Mientras tanto el motor cuenta una carga pendiente para
//   que WorldAPI.captureViews espere.
// - Las piedras sueltas (rápidas) se generan en el hilo principal y cada una se asienta en la altura real del terreno.
// - Se pintan con materialRoca (fotos PBR proyectadas en 3 ejes de js/rocas.js); los colores de GeoloJS (estratos,
//   pátina) solo modulan la luminosidad de la foto. No hace falta WebGPU.
import * as THREE from 'three';
import { compile } from '../vendor/geolojs/index.js';
import { GeologyWorker } from '../vendor/geolojs/client.js';
import { geometry as geometriaGeolo } from '../vendor/geolojs/three.js';
import { materialRoca } from '../rocas.js';
import { E, clamp, crearRnd } from './comun.js';
import { pedirFormacion, registrarChoques } from './formaciones.js';

const DEG = Math.PI / 180;
const METROS_POR_FOTO = 2.6;

// --- Cola de trabajos en un único worker (un trabajo cada vez, así ninguno sustituye al anterior) ---
let _worker = null, _sinWorker = false, _revision = 0, _cola = Promise.resolve();
const _paredes = new Map(); // clave → Promise<BufferGeometry>

async function compilarEnWorker(plan) {
  if (!_sinWorker && typeof Worker !== 'undefined') {
    try {
      if (!_worker) _worker = new GeologyWorker();
      const res = await _worker.build(Object.assign({ revision: ++_revision }, plan));
      if (res && res.cells) return res;
    } catch (e) {
      console.warn('[afloramientos] El worker de GeoloJS falló; se calcula en el hilo principal.', e);
      _sinWorker = true;
      try { _worker && _worker.cancel && _worker.cancel(); } catch (_) { /* noop */ }
      _worker = null;
    }
  }
  return compile(plan);
}

// Une las celdas de GeoloJS en una BufferGeometry y convierte sus colores en una modulación gris de la foto
function geometriaDeCeldas(celdas) {
  const geos = celdas.map(c => geometriaGeolo(c));
  let geo = geos[0];
  if (geos.length > 1) {
    // Pocas veces hay más de una celda: se concatenan a mano (mismos atributos)
    const total = geos.reduce((s, g) => s + g.attributes.position.count, 0);
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3), idx = [];
    let v0 = 0;
    for (const g of geos) {
      pos.set(g.attributes.position.array, v0 * 3); nor.set(g.attributes.normal.array, v0 * 3);
      if (g.attributes.color) col.set(g.attributes.color.array, v0 * 3); else col.fill(1, v0 * 3, (v0 + g.attributes.position.count) * 3);
      for (const i of g.index.array) idx.push(i + v0);
      v0 += g.attributes.position.count; g.dispose();
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
  }
  modularColores(geo);
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return geo;
}
function modularColores(geo) {
  const c = geo.getAttribute('color');
  if (!c) { const n = geo.attributes.position.count; geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return; }
  const a = c.array, lum = i => a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722;
  let media = 0;
  for (let i = 0; i < a.length; i += 3) media += lum(i);
  media = Math.max(1e-4, media / (a.length / 3));
  for (let i = 0; i < a.length; i += 3) {
    const v = 0.5 + 0.5 * clamp(lum(i) / media, 0.45, 1.5); // 0.72..1.25: estratos y pátina sobre la foto
    a[i] = a[i + 1] = a[i + 2] = v;
  }
  c.needsUpdate = true;
}

export function geometriaPared(rocaGeo, formaGeo, semilla, lod) {
  const k = `${rocaGeo}|${formaGeo}|${semilla}|${lod}`;
  if (!_paredes.has(k)) {
    const plan = { seed: semilla, rock: rocaGeo, lod, cliff: { profile: 'game', form: formaGeo, cut: false } };
    const p = (_cola = _cola.catch(() => {}).then(() => compilarEnWorker(plan)).then(res => {
      const g = geometriaDeCeldas(res.cells);
      g.userData.compartida = true; // la comparten todos los afloramientos iguales: quitarElemento no la libera
      return g;
    }));
    p.catch(() => _paredes.delete(k));
    _paredes.set(k, p);
  }
  return _paredes.get(k);
}

// --- Piedras caídas al pie (coordenadas locales a tam = 1; la cara libre de la pared mira a +Z) ---
const MEZCLA_PIEZAS = {
  arenisca: [['slab', 4], ['talus', 4], ['boulder', 2], ['pebble', 2]],
  caliza: [['talus', 5], ['chip', 3], ['slab', 2], ['pebble', 2]],
  granito: [['boulder', 5], ['talus', 3], ['pebble', 2]],
  gohrisch: [['slab', 3], ['talus', 4], ['boulder', 2], ['pebble', 2]],
  basalto: [['talus', 5], ['chip', 3], ['pebble', 2]]
};
function tamPieza(kind, r) {
  const k = 0.75 + r() * 0.5;
  switch (kind) {
    case 'boulder': return [1.2 * k, 0.85 * k, 1.05 * k];
    case 'slab': return [1.4 * k, 0.26 * k, 0.8 * k];
    case 'chip': return [0.3 * k, 0.12 * k, 0.24 * k];
    case 'pebble': return [0.22 * k, 0.11 * k, 0.18 * k];
    default: return [0.55 * k, 0.38 * k, 0.46 * k]; // talus
  }
}
export function planPiezas(roca, caja, derrubio, semilla) {
  const n = Math.round(clamp(derrubio, 0, 1) * 18 * clamp((caja[1][0] - caja[0][0]) / 12, 0.4, 1));
  const r = crearRnd(semilla * 131 + 7);
  const mezcla = MEZCLA_PIEZAS[roca] || MEZCLA_PIEZAS.arenisca, total = mezcla.reduce((s, m) => s + m[1], 0);
  const elegir = () => { let u = r() * total; for (const [k, w] of mezcla) { if ((u -= w) <= 0) return k; } return mezcla[0][0]; };
  const piezas = [];
  for (let intento = 0; intento < n * 6 && piezas.length < n; intento++) {
    const kind = elegir(), size = tamPieza(kind, r);
    const x = caja[0][0] * 0.85 + r() * (caja[1][0] - caja[0][0]) * 0.85;
    const z = caja[1][2] + 0.15 + Math.pow(r(), 1.6) * (kind === 'pebble' || kind === 'chip' ? 4.2 : 3.0);
    const rad = Math.max(size[0], size[2]) * 0.55;
    if (piezas.some(q => Math.hypot(q.x - x, q.z - z) < rad + q.rad)) continue;
    piezas.push({ id: 'p' + piezas.length, kind, x, z, size, yaw: r() * Math.PI * 2, weathering: 0.1 + r() * 0.3, transport: kind === 'pebble' ? 0.7 : 0, rad });
  }
  return piezas;
}

// --- Dibujo del elemento ---
export function crearAfloramiento(el, ctx) {
  const p = el.props || {};
  const A = E && E.AFLORAMIENTOS;
  const g = new THREE.Group();
  g.name = 'Afloramiento';
  if (!A) return g;
  const { roca, forma, caja, nueva } = A.resolver(p);
  const rocaGeo = nueva && roca === 'basalto' ? 'granite' : A.rocas[roca], formaGeo = A.formas[forma];
  const semilla = Math.max(1, Math.round(Number(p.semilla) || 1));
  const tam = clamp(Number(p.tam) || 2, 0.5, 8);
  const hundir = clamp(p.hundir == null ? 0.25 : Number(p.hundir) || 0, 0, 1);
  const piedra = p.piedra && p.piedra !== 'auto' ? p.piedra : A.textura[roca];
  const material = materialRoca(piedra, METROS_POR_FOTO);

  const interior = new THREE.Group(); // escala tam; se hunde según el terreno
  interior.scale.setScalar(tam);
  g.add(interior);
  g.userData.afloramiento = { roca, forma, piedra, caja };

  // Pared: LOD con nivel cercano y lejano (calculados en el worker)
  const lod = new THREE.LOD();
  lod.name = 'AfloramientoLOD';
  interior.add(lod);
  const nivelCerca = new THREE.Group(), nivelLejos = new THREE.Group();
  lod.addLevel(nivelCerca, 0);
  lod.addLevel(nivelLejos, 60 * tam);
  const escena = ctx && ctx.escena;
  let raiz = 0.7, cajas = null, vivo = true;
  const cargar = (lodGeo, destino) => {
    const r = raiz;
    if (escena) escena._cargando = (escena._cargando || 0) + 1;
    (nueva ? pedirFormacion(nueva, semilla, lodGeo, r, modularColores) : geometriaPared(rocaGeo, formaGeo, semilla, lodGeo).then(geo => ({ geo }))).then(({ geo, cajas: c }) => {
      if (!vivo || r !== raiz) return; // se quitó, o al moverlo hace falta otra profundidad
      if (nueva) destino.clear();
      if (c) { cajas = c; chocar(); }
      const m = new THREE.Mesh(geo, material);
      m.castShadow = true; m.receiveShadow = true; m.name = 'Pared_' + lodGeo;
      destino.add(m);
      // Si aún no hay nivel cercano, el lejano también se ve de cerca
      if (lodGeo === 'far' && !nivelCerca.children.length) nivelCerca.add(Object.assign(new THREE.Mesh(geo, material), { castShadow: true, receiveShadow: true, name: 'Pared_provisional' }));
      if (lodGeo !== 'far') nivelCerca.children.filter(o => o.name === 'Pared_provisional').forEach(o => nivelCerca.remove(o));
    }).catch(e => console.error('[afloramientos] No se pudo generar la pared', e)).finally(() => {
      if (escena) escena._cargando = Math.max(0, (escena._cargando || 1) - 1);
    });
  };
  const chocar = () => {
    if (!nueva || !cajas || !escena || !ctx.esc) return;
    const a = A.asiento(ctx.esc, el);
    registrarChoques(escena, el, cajas, a, a.k);
  };
  const cargarTodo = () => { cargar('far', nivelLejos); cargar(nueva ? 'mid' : 'near', nivelCerca); }; // las nuevas pesan más: les basta el nivel medio
  if (nueva && ctx && ctx.esc) raiz = A.asiento(ctx.esc, el).raiz;
  cargarTodo();

  // Piedras caídas (una malla; cada piedra se asienta en el terreno al colocar)
  let piezasMesh = null, rangos = [], yOriginal = null;
  const planP = forma === 'farallon' ? [] : planPiezas(roca, caja, Number(p.derrubio == null ? 0.5 : p.derrubio), semilla); // el farallón trae las suyas
  if (planP.length) {
    const res = compile({ seed: semilla, rock: rocaGeo, lod: 'near', pieces: planP.map(({ rad, ...q }) => q) });
    const geo = geometriaDeCeldas(res.cells);
    rangos = [];
    let vBase = 0;
    for (const c of res.cells) {
      for (const r of c.ranges) {
        const q = planP.find(x => x.id === r.id);
        if (q) rangos.push({ v0: vBase + r.vertex, n: r.vertices, x: q.x, z: q.z });
      }
      vBase += c.positions.length / 3;
    }
    yOriginal = Float32Array.from(geo.attributes.position.array.filter((_, i) => i % 3 === 1));
    piezasMesh = new THREE.Mesh(geo, material);
    piezasMesh.castShadow = true; piezasMesh.receiveShadow = true; piezasMesh.name = 'Derrubio';
    interior.add(piezasMesh);
  }

  // Asentar en el terreno (también al mover o girar el elemento)
  const asentar = () => {
    const esc = ctx && ctx.esc;
    if (!esc || !E) return;
    const s = el.escala || 1, ang = (el.rotY || 0) * DEG, cs = Math.cos(ang), sn = Math.sin(ang), k = s * tam;
    const aMundo = (lx, lz) => [el.x + (lx * cs + lz * sn) * k, el.z + (-lx * sn + lz * cs) * k];
    const baseY = E.alturaEn(esc, el.x, el.z) + (el.y || 0);
    const [mn, mx] = caja;
    let hMin = Infinity;
    for (const fx of [0, 0.25, 0.5, 0.75, 1]) for (const fz of [0, 0.5, 1]) {
      const [wx, wz] = aMundo(mn[0] + (mx[0] - mn[0]) * fx, mn[2] + (mx[2] - mn[2]) * fz);
      if (E.dentro(esc, wx, wz)) hMin = Math.min(hMin, E.alturaEn(esc, wx, wz));
    }
    if (!isFinite(hMin)) hMin = baseY;
    interior.position.y = (hMin - baseY) / s - hundir * tam;
    if (nueva) {
      const a = A.asiento(esc, el);
      interior.position.y = (a.y - baseY) / s;
      if (a.raiz !== raiz) { raiz = a.raiz; cajas = null; cargarTodo(); } else chocar();
    }
    if (piezasMesh) {
      const pos = piezasMesh.geometry.attributes.position, arr = pos.array;
      for (const r of rangos) {
        const [wx, wz] = aMundo(r.x, r.z);
        const h = E.dentro(esc, wx, wz) ? E.alturaEn(esc, wx, wz) : baseY;
        const dy = ((h - baseY) / s - interior.position.y) / tam;
        for (let v = r.v0; v < r.v0 + r.n; v++) arr[v * 3 + 1] = yOriginal[v] + dy;
      }
      pos.needsUpdate = true;
      piezasMesh.geometry.computeBoundingSphere();
    }
  };
  g.userData.alColocar = asentar;
  if (nueva) g.userData.alQuitar = () => { vivo = false; if (escena && escena.construccionesVivas) escena.construccionesVivas.delete(el.id); };
  asentar();
  return g;
}
