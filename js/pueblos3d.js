// Pueblos completos dentro del escenario, con el generador del Creador de Pueblos (js/village-core.js y compañía,
// copiados de Creador-de-mundos-Rpg). Se carga solo cuando hay un pueblo cerca de la cámara.
// El pueblo sigue el terreno del escenario (village.terrainBase), así casas, calles y murallas se apoyan en él.
import { defensasDe } from './pueblo-terreno.js';
const SCRIPTS = [
  ['js/pbr-relieve.js'], ['js/casa-madera.js'], ['js/puestos-datos.js'], ['js/three-puente.js', 'module'], ['js/arboles.js', 'module'],
  ['js/pueblo-edits.js', 'module'], ['js/casas-glb.js'], ['js/village-core.js', 'module']
];
let carga = null;
const rutaMundos = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r; // MUNDOS_BASE: carpeta de esta copia (p. ej. 'vendor/mundos/')
function script(src, tipo) {
  return new Promise((ok, mal) => {
    const s = document.createElement('script');
    if (tipo) s.type = tipo;
    s.src = rutaMundos(src); s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar ' + src));
    document.head.appendChild(s);
  });
}
export function cargarGeneradorPueblos() {
  if (window.VillageLib) return Promise.resolve(window.VillageLib);
  if (!carga) carga = (async () => {
    // se ejecutan en orden, pero se descargan todos a la vez
    for (const [src, tipo] of SCRIPTS) {
      const l = document.createElement('link');
      l.rel = tipo ? 'modulepreload' : 'preload'; if (!tipo) l.as = 'script';
      l.href = rutaMundos(src); document.head.appendChild(l);
    }
    for (const [src, tipo] of SCRIPTS) await script(src, tipo);
    // los módulos se ejecutan al cargar; village-core deja window.VillageLib
    for (let k = 0; k < 50 && !window.VillageLib; k++) await new Promise(r => setTimeout(r, 50));
    if (!window.VillageLib) throw new Error('El generador de pueblos no se ha iniciado');
    return window.VillageLib;
  })();
  carga.catch(() => { carga = null; });
  return carga;
}

const kits = {};
function kit(V, estilo) {
  const k = V.ARCHITECTURAL_STYLES[estilo] ? estilo : 'l2_fantasy';
  if (!kits[k]) { kits[k] = V.createKit(k); encender(kits[k]); }
  return kits[k];
}

// Encendido de farolas, charcos de luz y ventanas (0 de día, 1 de noche). Lo ajusta Escena3D.setHora
let luzPueblos = 0;
const mezcla = (a, b) => a + (b - a) * luzPueblos;
function encender(k) { k.setLevels({ glow: mezcla(0.5, 5), window: mezcla(0.15, 0.9), pool: luzPueblos, plaza: mezcla(1.2, 3.8), forge: mezcla(2, 4) }); }
export function setLuzPueblos(v) {
  if (v === luzPueblos) return;
  luzPueblos = v;
  for (const k of Object.values(kits)) encender(k);
}

// Construye el pueblo de un elemento «pueblo» dentro de «grupo» (en coordenadas del elemento).
// alturaMundo(x, z): altura del terreno del escenario. Devuelve el objeto del generador (con destroy()).
// reservas: solares del escenario dentro del pueblo (polígonos en coordenadas del mundo, [{x, z}, …]) donde el
// pueblo no pone casas, calles, árboles ni farolas (p. ej. la iglesia). Se pasan al generador en locales.
// caminos: con el.props.puertasCaminos, los caminos del escenario ([{ pts, width }], mundo) por los que la muralla abre puertas.
// opts.arbolesFuera: los árboles del trazado «villa» no se dibujan aquí; quedan en `arboles` (mundo) para que los ponga
// la vegetación del escenario.
export function construirPueblo(V, el, grupo, alturaMundo, THREE, reservas, bioma, caminos, opts) {
  const cfg = el.props.cfg;
  const r = (cfg.rotation || 0) * Math.PI / 180, cr = Math.cos(r), sr = Math.sin(r);
  const h0 = alturaMundo(el.x, el.z);
  const g = new THREE.Group();
  g.rotation.y = -r;
  g.position.y = -(el.y || 0); // el grupo del elemento ya está a la altura del centro + el.y
  grupo.add(g);
  const k = kit(V, cfg.style), def = defensasDe(el);
  const pueblo = k.createVillage(g, { skipGround: true, noLights: true, arbolesFuera: !!(opts && opts.arbolesFuera), foso: def && def.trazaMuralla ? { agua: el.props.defensas.agua.map(y => y - h0), material: opts && opts.aguaFoso } : null });
  // altura del terreno del escenario en coordenadas locales del pueblo, relativa al centro
  pueblo.terrainBase = (lx, lz) => alturaMundo(el.x + lx * cr - lz * sr, el.z + lx * sr + lz * cr) - h0;
  const aLocal = q => { const dx = q.x - el.x, dz = q.z - el.z; return { x: dx * cr + dz * sr, z: -dx * sr + dz * cr }; };
  const res = (reservas || []).map(pol => ({ puntos: pol.map(aLocal) }));
  const cfgGen = Object.assign({}, cfg, { style: k.styleKey, hasRiver: false, biome: bioma || cfg.biome || 'templado' }, res.length ? { reservas: (cfg.reservas || []).concat(res) } : {});
  if (def) Object.assign(cfgGen, def);
  if (caminos && caminos.length) cfgGen.caminosMapa = caminos.map(c => ({ width: c.width, pts: c.pts.map(aLocal) }));
  if (cfg.edits && typeof window.PuebloEdits !== 'undefined' && cfg.edits.base === window.PuebloEdits.baseKey(cfg)) {
    cfgGen.edits = { base: window.PuebloEdits.baseKey(cfgGen), ops: cfg.edits.ops };
  }
  pueblo.generate(cfgGen);
  if (pueblo.waterMesh) pueblo.waterMesh.visible = false;
  g.traverse(o => { if (o.isMesh) { o.receiveShadow = true; } });
  const aMundo = (x, z) => ({ x: el.x + x * cr - z * sr, z: el.z + x * sr + z * cr });
  const arboles = (pueblo.arbolesVilla || []).map(a => Object.assign({}, a, aMundo(a.x, a.z)));
  return { pueblo, grupo: g, aMundo, giro: r, arboles, destroy() { try { pueblo.destroy(); } catch (e) { /* nada */ } grupo.remove(g); } };
}

// Solares de los elementos del escenario con props.huella ([ancho, fondo] en m) que caen dentro del pueblo «el».
// Devuelve polígonos (4 esquinas, mundo) y una firma para saber si han cambiado.
export function reservasDePueblo(esc, el, dentro) {
  const pols = [];
  for (const o of esc.elementos) {
    const h = o.props && o.props.huella;
    if (o === el || !Array.isArray(h) || !dentro(el, o.x, o.z, 40)) continue;
    const t = (o.rotY || 0) * Math.PI / 180, e = o.escala || 1, c = Math.cos(t), s = Math.sin(t);
    const w = h[0] * e / 2, f = h[1] * e / 2;
    pols.push([[-w, -f], [w, -f], [w, f], [-w, f]].map(([x, z]) => ({ x: o.x + x * c + z * s, z: o.z - x * s + z * c })));
  }
  return { pols, firma: pols.map(p => p.map(q => q.x.toFixed(1) + ',' + q.z.toFixed(1)).join(';')).join('|') };
}

// Especies para cada papel de los árboles de un pueblo «villa» (js/pueblo-piezas.js), según el bioma: pocas, porque cada
// especie se genera y se dibuja aparte
const ARBOLEDA = {
  templado: { calle: ['roble_real', 'abedul_real'], sombra: 'roble_real', flor: 'cerezo', frutal: 'almendro', cipres: 'cipres', centenario: 'roble_real' },
  otono: { calle: ['arce_rojo', 'abedul_real'], sombra: 'liquidambar', flor: 'arce_rojo', frutal: 'arce_rojo', cipres: 'cipres', centenario: 'roble_real' },
  desierto: { calle: ['palmera_datilera', 'olivo'], sombra: 'olivo', flor: 'almendro', frutal: 'olivo', cipres: 'cipres', centenario: 'olivo' },
  tropical: { calle: ['palmera_datilera'], sombra: 'ptt_jacaranda', flor: 'ptt_jacaranda', frutal: 'olivo', cipres: 'palmera_datilera', centenario: 'ptt_jacaranda' },
  nevado: { calle: ['pinsapo', 'abedul_real'], sombra: 'pinsapo', flor: 'abedul_real', frutal: 'abedul_real', cipres: 'pinsapo', centenario: 'pinsapo' },
  andaluz: { calle: ['olivo', 'cipres'], sombra: 'olivo', flor: 'almendro', frutal: 'olivo', cipres: 'cipres', centenario: 'olivo' }
};
const ALTO = { campo: 10, calle: 7.5, sombra: 7.5, flor: 5.6, frutal: 4.6, frutalito: 3.4, cipres: 8.5, centenario: 13 };
/** Árboles del pueblo para Vegetacion.registrar (coordenadas del mundo); `sp` es la especie. */
export function arbolesDePueblo(p, el, bioma, alturaMundo) {
  const A = el.props.cfg.style === 'andaluz' && bioma !== 'nevado' ? ARBOLEDA.andaluz : ARBOLEDA[bioma] || ARBOLEDA.templado;
  return p.arboles.map(a => {
    const c = A[a.papel === 'frutalito' ? 'frutal' : a.papel] || A.calle, sp = Array.isArray(c) ? c[a.v < 0.7 ? 0 : c.length - 1] : c;
    return { sp, v: a.v, x: a.x, y: alturaMundo(a.x, a.z) - 0.1, z: a.z, alto: ALTO[a.papel] * (0.85 + a.v * 0.32) * (sp === 'olivo' ? 0.75 : 1), rot: a.v * 40, tinte: 0.94 + (a.v * 7 % 1) * 0.12 };
  });
}
