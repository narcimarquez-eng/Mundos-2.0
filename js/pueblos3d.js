// Pueblos completos dentro del escenario, con el generador del Creador de Pueblos (js/village-core.js y compañía,
// copiados de Creador-de-mundos-Rpg). Se carga solo cuando hay un pueblo cerca de la cámara.
// El pueblo sigue el terreno del escenario (village.terrainBase), así casas, calles y murallas se apoyan en él.
import { defensasDe } from './pueblo-terreno.js';
import { esFortaleza } from './pueblo-defensas.js';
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
  const pueblo = k.createVillage(g, { skipGround: true, noLights: true, arbolesFuera: !!(opts && opts.arbolesFuera), foso: def && el.props.defensas.agua ? { agua: el.props.defensas.agua.map(y => y - h0), material: opts && opts.aguaFoso } : null, arroyo: def && el.props.defensas.arroyo ? { agua: el.props.defensas.arroyo.pts.map(p => p.y - h0), material: opts && opts.aguaArroyo } : null });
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
// Una fortaleza deja además sitio a lo que haya en su recinto sin huella propia: [ancho, fondo, centro hacia su frente]
const EN_FORTALEZA = { mazmorra: [8, 12, 1.5], cueva: [10, 10], portal_magico: [7, 7], hoguera: [5, 5], monolito: [4, 4], cofre_tesoro: [3, 3], fuente: [8, 8], cristal_magico: [4, 4], casa: [12, 12], casa_pueblo: [12, 12], ruina: [12, 12], totem: [4, 4], asset_cc0: [2, 2] };
export function reservasDePueblo(esc, el, dentro) {
  const pols = [], cfg = (el.props && el.props.cfg) || {}, sola = esFortaleza(cfg);
  const holgura = !sola && !!(cfg.muralla || cfg.plaza); // con muralla, corrales y campos salen lejos: que no cerquen una casa suelta (los pueblos guardados de antes, igual)
  for (const o of esc.elementos) {
    const m = sola && EN_FORTALEZA[o.tipo], h = (o.props && o.props.huella) || m;
    if (o === el || !Array.isArray(h) || !dentro(el, o.x, o.z, sola ? 26 : holgura ? -6 : 40)) continue;
    const t = (o.rotY || 0) * Math.PI / 180, e = o.escala || 1, c = Math.cos(t), s = Math.sin(t);
    const w = h[0] * e / 2, f = h[1] * e / 2, k = (h === m && h[2] || 0) * e;
    const g = holgura && (o.tipo === 'casa' || o.tipo === 'casa_pueblo') ? [5, 14] : [0, 0]; // a los lados y delante de la puerta
    pols.push([[-w - g[0], -f - g[0]], [w + g[0], -f - g[0]], [w + g[0], f + g[1]], [-w - g[0], f + g[1]]].map(([x, z]) => ({ x: o.x + x * c + (z + k) * s, z: o.z - x * s + (z + k) * c })));
  }
  return { pols, firma: pols.map(p => p.map(q => q.x.toFixed(1) + ',' + q.z.toFixed(1)).join(';')).join('|') };
}

// Especies para cada papel de los árboles de un pueblo «villa» (js/pueblo-piezas.js), según el bioma: pocas, porque cada
// especie se genera y se dibuja aparte
const ARBOLEDA = {
  templado: { paseo: 'abedul_real', calle: ['roble_real', 'abedul_real'], sombra: 'roble_real', flor: 'cerezo', frutal: 'almendro', cipres: 'cipres', centenario: 'roble_real' },
  otono: { paseo: 'arce_rojo', calle: ['arce_rojo', 'abedul_real'], sombra: 'liquidambar', flor: 'arce_rojo', frutal: 'arce_rojo', cipres: 'cipres', centenario: 'roble_real' },
  desierto: { paseo: 'palmera_datilera', calle: ['palmera_datilera', 'olivo'], sombra: 'olivo', flor: 'almendro', frutal: 'olivo', cipres: 'cipres', centenario: 'olivo' },
  tropical: { paseo: 'palmera_datilera', calle: ['palmera_datilera'], sombra: 'ptt_jacaranda', flor: 'ptt_jacaranda', frutal: 'olivo', cipres: 'palmera_datilera', centenario: 'ptt_jacaranda' },
  nevado: { paseo: 'abedul_real', calle: ['pinsapo', 'abedul_real'], sombra: 'pinsapo', flor: 'abedul_real', frutal: 'abedul_real', cipres: 'pinsapo', centenario: 'pinsapo' },
  andaluz: { paseo: 'cipres', calle: ['olivo', 'cipres'], sombra: 'olivo', flor: 'almendro', frutal: 'olivo', cipres: 'cipres', centenario: 'olivo' }
};
const ALTO = { paseo: 7.8, campo: 10, calle: 7.5, sombra: 7.5, flor: 5.6, frutal: 4.6, frutalito: 3.4, cipres: 8.5, centenario: 13 };
/** Árboles del pueblo para Vegetacion.registrar (coordenadas del mundo); `sp` es la especie. */
export function arbolesDePueblo(p, el, bioma, alturaMundo) {
  const A = el.props.cfg.style === 'andaluz' && bioma !== 'nevado' ? ARBOLEDA.andaluz : ARBOLEDA[bioma] || ARBOLEDA.templado;
  return p.arboles.map(a => {
    const c = A[a.papel === 'frutalito' ? 'frutal' : a.papel] || A.calle, sp = Array.isArray(c) ? c[a.v < 0.7 ? 0 : c.length - 1] : c;
    return { sp, v: a.v, x: a.x, y: alturaMundo(a.x, a.z) - 0.1, z: a.z, alto: ALTO[a.papel] * (0.85 + a.v * 0.32) * (sp === 'olivo' ? 0.75 : 1), rot: a.v * 40, tinte: 0.94 + (a.v * 7 % 1) * 0.12 };
  });
}
