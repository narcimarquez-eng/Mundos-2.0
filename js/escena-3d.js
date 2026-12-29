// Dibujo 3D de un escenario con three.js. Lo usan el editor (editor.html) y el visor (visor.html).
// Cada tipo de elemento tiene una función de dibujo registrada en DIBUJOS: para añadir tipos nuevos basta con
// registrarTipo() en escenario-core.js y registrarDibujo() aquí.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { cortarTronco, elegirTramo } from './troncos.mjs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { Vegetacion } from './vegetacion.js';
import { VARIANTES_EZ, PRESETS_EZ_TREE } from './arboles-ez.js';
import { VARIANTES_PROC, PRESETS_PROC_TREE } from './arboles-procthree.js';
import { Pradera } from './pradera.js';
import { Animales } from './animales.js';
import { crearCriatura } from './criaturas.js';
import { modeloDeColeccion } from './colecciones.js';
import { crearMoneda, crearFaro } from './piezas-juego.js';
import { MontesBorde, hayMontes } from './montes-borde.js';
import { crearPlantioWeeds } from './geo/plantas-weeds.js';
import { crearAfloramiento } from './geo/afloramientos.js';
import { crearConstruccion } from './geo/construcciones.js';
import { geoSaguaro, materialCactus } from './saguaro.js';
import { cargarGeneradorPueblos, construirPueblo, reservasDePueblo, arbolesDePueblo, setLuzPueblos } from './pueblos3d.js';
import { VidaPueblo } from './pueblo-vida.js';
import { setLuzFaroles, encendidoPorDia, focoDeFarol, crearHalos } from './farolas.js';
import { sombraSencilla } from './pieza-sencilla.js';
import { RepartoLejano } from './reparto-lejano.js';
import { ColaTexturas } from './subir-texturas.js';
import { crearCasaPueblo3D } from './casas-pueblo-3d.js';
import { repartirDetalle } from './detalle-acantilado.js';
import { geoRocaForma, geoBoulderAcantilado, geoFormacionAcantilado, geoLienzo, geoCascote, materialRoca, piedrasDe, tinteRoca, formaAzar, setPBRRocas, setAtmosferaRocas } from './rocas.js';
import { uniformesFondo, ponerFondo } from './orilla.js';
import { unirRio, espumaRapidos } from './uniones-agua.js';
import { materialAgua, materialAguaCongelada, materialLava, ponerHondura, EntornoAgua } from './agua.js';
import { CieloFoto } from './cielo-foto.js';
import { CieloDinamico } from './cielo-dinamico.js';
import { CieloIslasPBR } from './cielo-islas.js';
import { firmaDetalle } from './detalle-suelo.js';
import { cargarSuelos, crearMezcla, actualizarMezcla, materialTerreno, materialFormacionAcantilado, materialCamino, capaTierraCamino, setTierraCamino, escalaCamino, capaCamino, uvEnMetros, CAPAS, CAPA_MATERIAL } from './suelos.js';
import {
  PILARES_DEFECTO, PILARES_META, PERFILES_RENDIMIENTO, PIXEL_RATIOS, BIOMAS_PBR,
  normalizarPilares, esTodoFotorrealista, esSinRealismo, resolverPixelRatio,
  crearLuzRebote, direccionSolRasante, actualizarLuzRebote,
  SistemaSombrasCascada, MonitorFPS,
  categoriaDeTextura, asegurarUV2, vincularMaterialPBR, estadoPolyHaven,
  setPackPBR, limpiarCachePolyHaven,
  POLYHAVEN_CURADOS, urlMiniaturaPolyHaven, cargarCatalogoPolyHaven, crearMaterialPolyHaven,
  crearCajaBiselada, crearSombraContactoAO,
  calcularDensidadFogExp2, crearAtmosferaVolumetrica, actualizarAtmosferaVolumetrica,
  aplicarPostprocesado
} from './fotorrealismo.js';
import { PipelinePostprocesado, crearOverlayComparador } from './postprocesado.js';
import { ColoresMundo } from './colores-mundo.js';
import { MundoSDK, FISICA_MATERIAL, FISICA_CAMINO } from './mundo-sdk.js';
import { SistemaClima, AudioEntorno } from './clima-audio.js';
import { ClimaAllWeather, cieloVolumetricoDisponible } from './clima-allweather.js';
import { MarOceanico, marOceanicoDisponible } from './mar-oceanico.js';
import { LagosWatery, lagoEsRealista } from './lago-wateryjs.js';
import { unirPiezas, TIPOS_UNIBLES } from './unir-piezas.js';
import { RecorteLejano } from './recorte-lejano.js';
import { Interiores, delanteDe } from './interiores.js';
import { crearEntradaMazmorra } from './geo/entrada-mazmorra.js';
import { unaPasada } from './una-pasada.js';
import { ajustarRecorte, aligerarSombras } from './recorte-sombras.js';
import { partirEnLosetas, medirLosetas } from './losetas-terreno.js';
import { ResolucionDinamica } from './resolucion-dinamica.js';
import { escalaPagina } from './escala-pagina.js';
import { nombrar, nombreGrafica } from './diagnostico-grafico.js';
import { ajustarPorGrafica } from './ajustes-grafica.js';
import { muroDe, verticesDe, esFortaleza } from './pueblo-defensas.js';
import {
  crearCascadaReal, pieCascada, crearCuevaReal, crearArcoRocaReal, crearAntorchaReal, crearPuertaMonumentalReal,
  crearPuenteColganteReal, crearHogueraReal, crearCristalMagicoReal,
  crearFumarolaLavaReal, crearRuinaReal, crearFaunaReal,
  crearPortalMagicoReal, crearCofreTesoroReal, crearMonolitoReal, crearFaroMar, crearBarca, crearVidriera, crearMolinoReal
} from './accidentes-geo.js';
import { assetRegistry, normalizeAsset, extractInstancedParts, CURATED_CC0_CATALOG } from './asset-registry.js';
export {
  PILARES_DEFECTO, PILARES_META, PERFILES_RENDIMIENTO, PIXEL_RATIOS, BIOMAS_PBR,
  normalizarPilares, esTodoFotorrealista, esSinRealismo, resolverPixelRatio,
  estadoPolyHaven, limpiarCachePolyHaven, crearOverlayComparador,
  POLYHAVEN_CURADOS, urlMiniaturaPolyHaven, cargarCatalogoPolyHaven, crearMaterialPolyHaven,
  MundoSDK, FISICA_MATERIAL, FISICA_CAMINO, SistemaClima, AudioEntorno,
  assetRegistry, normalizeAsset, extractInstancedParts, CURATED_CC0_CATALOG
};

const E = window.Escenario;
const DEG = Math.PI / 180;
const rutaMundos = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r; // MUNDOS_BASE: carpeta de esta copia (p. ej. 'vendor/mundos/')

// ---------------------------------------------------------------------------
// Utilidades de geometría con color por vértice
// ---------------------------------------------------------------------------
function pintarGeo(geo, color, variacion, semilla) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(color), n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  const rnd = E.mulberry32(semilla || 7);
  for (let k = 0; k < n; k += 3) {
    const v = variacion ? 1 + (rnd() - 0.5) * variacion : 1;
    for (let q = 0; q < 3 && k + q < n; q++) { arr[(k + q) * 3] = c.r * v; arr[(k + q) * 3 + 1] = c.g * v; arr[(k + q) * 3 + 2] = c.b * v; }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  return geo;
}
function unir(geos) { const g = mergeGeometries(geos, false); g.computeVertexNormals(); return g; }
function mover(geo, x, y, z) { geo.translate(x, y, z); return geo; }

// Árboles a 10 m de alto (se escalan): una geometría por especie con tronco y copa en colores
const GEO_ARBOL = {};
function geoArbol(especie) {
  if (GEO_ARBOL[especie]) return GEO_ARBOL[especie];
  if (especie === 'cactus') return (GEO_ARBOL[especie] = geoSaguaro()); // con textura de piel (js/saguaro.js)
  const T = '#6b4a2f', partes = [];
  switch (especie) {
    case 'pino': {
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.18, 0.38, 6.2, 6), 0, 3.1, 0), T, 0.1));
      const pisosP = [
        [0, 4.4, 0, 2.4, 1.3], [1.1, 4.7, 0.7, 1.6, 1.1], [-1.2, 4.9, -0.5, 1.5, 1.0],
        [0.4, 6.3, -0.6, 1.9, 1.2], [-0.9, 6.6, 0.8, 1.4, 1.0], [0.2, 8.0, 0.2, 1.35, 1.25], [0, 9.2, 0, 0.85, 1.1]
      ];
      pisosP.forEach(([x, y, z, rx, ry], idx) => {
        const gC = new THREE.IcosahedronGeometry(1, 1);
        gC.scale(rx, ry * 0.72, rx * (0.86 + (idx % 2) * 0.22));
        partes.push(pintarGeo(mover(gC, x, y, z), idx % 2 ? '#345d36' : '#2a4f2d', 0.20, idx + 1));
      });
      break;
    }
    case 'abeto': {
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.16, 0.36, 5.8, 6), 0, 2.9, 0), T, 0.1));
      const pisosA = [
        [0, 3.6, 0, 2.3, 1.2], [1.0, 4.0, -0.7, 1.5, 1.0], [-1.0, 4.4, 0.6, 1.5, 1.0],
        [0.5, 5.8, 0.6, 1.7, 1.1], [-0.7, 6.2, -0.5, 1.4, 1.0], [0.2, 7.6, -0.2, 1.2, 1.1], [0, 9.0, 0, 0.72, 1.15]
      ];
      pisosA.forEach(([x, y, z, rx, ry], idx) => {
        const gC = new THREE.IcosahedronGeometry(1, 1);
        gC.scale(rx, ry * 0.68, rx * (0.88 + (idx % 3) * 0.12));
        partes.push(pintarGeo(mover(gC, x, y, z), idx % 2 ? '#294c2f' : '#213f27', 0.20, idx + 11));
      });
      break;
    }
    case 'palmera': {
      const tr = new THREE.CylinderGeometry(0.22, 0.38, 9, 6, 6);
      const p = tr.attributes.position;
      for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 4.5; p.setX(k, p.getX(k) + Math.pow(y / 9, 2) * 1.4); }
      partes.push(pintarGeo(mover(tr, 0, 4.5, 0), '#8a6b45', 0.15));
      for (let h = 0; h < 7; h++) {
        const hoja = new THREE.ConeGeometry(0.6, 4.2, 4, 1);
        hoja.scale(1, 1, 0.25); hoja.rotateZ(-Math.PI / 2 + 0.55); hoja.translate(2, 0, 0); hoja.rotateY(h / 7 * Math.PI * 2);
        partes.push(pintarGeo(mover(hoja, 1.4, 9, 0), h % 2 ? '#3f8a3a' : '#4f9a40', 0.15, h));
      }
      break;
    }
    case 'abedul':
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.18, 0.3, 6.5, 6), 0, 3.25, 0), '#e8e4da', 0.08));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(2.2, 1), 0, 7.2, 0).scale(1, 1.35, 1), '#7fae4a', 0.2, 5));
      break;
    case 'seco':
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.2, 0.45, 7, 5), 0, 3.5, 0), '#5a4636', 0.1));
      for (let r = 0; r < 4; r++) { const b = new THREE.CylinderGeometry(0.06, 0.14, 3, 4); b.rotateZ(0.9); b.translate(1.1, 5 + r * 0.6, 0); b.rotateY(r * 1.7); partes.push(pintarGeo(b, '#5a4636', 0.1)); }
      break;
    case 'cerezo_sencillo': {
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.26, 0.46, 4.4, 7), 0, 2.2, 0), '#4a2c24', 0.1));
      const racimosC = [
        [0.0, 6.8, 0.0, 2.1, 1.2, '#f5b0c9'], [2.1, 5.7, 0.8, 1.7, 1.0, '#ffd4e4'], [-2.0, 5.9, -0.7, 1.65, 1.0, '#eb96b6'],
        [0.4, 7.9, -1.2, 1.45, 0.95, '#ffe3ee'], [-1.1, 7.3, 1.4, 1.5, 0.9, '#f7bdd2'], [1.4, 6.9, -1.3, 1.35, 0.85, '#f2a4c0']
      ];
      racimosC.forEach(([x, y, z, rx, ry, col], idx) => {
        const gC = new THREE.IcosahedronGeometry(1, 1);
        gC.scale(rx, ry, rx * 0.92);
        partes.push(pintarGeo(mover(gC, x, y, z), col, 0.16, 11 + idx));
      });
      break;
    }
    case 'almendro_sencillo':
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.32, 0.52, 3.6, 7), 0, 1.8, 0), '#5b4f45', 0.12));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(2.8, 1), 0, 5.9, 0), '#fff5f7', 0.10, 15));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(2.0, 1), 1.7, 5.2, 0.8), '#fbe2ea', 0.10, 16));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(1.9, 1), -1.6, 5.4, -0.8), '#fff9fb', 0.10, 17));
      break;
    case 'sauce_sencillo':
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.36, 0.62, 4.4, 7), 0, 2.2, 0), '#584b3c', 0.12));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(3.4, 1).scale(1.12, 0.92, 1.12), 0, 6.2, 0), '#6fa148', 0.18, 18));
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(3.1, 3.6, 3.8, 9, 1, true), 0, 4.2, 0), '#7eb252', 0.16, 19));
      break;
    case 'arce_sencillo':
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.30, 0.48, 4.0, 7), 0, 2.0, 0), '#564336', 0.10));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(3.0, 1), 0, 6.4, 0), '#cf4a24', 0.18, 20));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(2.1, 1), 1.8, 5.7, 0.8), '#e66c2c', 0.16, 21));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(2.0, 1), -1.7, 5.9, -0.7), '#b6341c', 0.16, 22));
      break;
    case 'olivo_sencillo':
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.42, 0.72, 3.2, 7), 0, 1.6, 0), '#6d6559', 0.15));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(2.9, 1).scale(1.15, 0.76, 1.12), 0, 5.2, 0), '#899b7c', 0.14, 23));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(2.1, 1).scale(1.1, 0.75, 1.1), 1.8, 4.7, 0.7), '#98aa8b', 0.14, 24));
      break;
    case 'cipres_sencillo':
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.24, 0.38, 2.6, 6), 0, 1.3, 0), '#5c4635', 0.10));
      partes.push(pintarGeo(mover(new THREE.ConeGeometry(1.35, 8.6, 8), 0, 5.7, 0), '#284a2a', 0.16, 25));
      break;
    default: // roble
      partes.push(pintarGeo(mover(new THREE.CylinderGeometry(0.35, 0.55, 4.5, 6), 0, 2.25, 0), T, 0.1));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(3.0, 1), 0, 6.6, 0), '#4c7d32', 0.22, 6));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(2.0, 1), 1.6, 5.6, 0.8), '#558a37', 0.22, 7));
      partes.push(pintarGeo(mover(new THREE.IcosahedronGeometry(1.9, 1), -1.5, 5.9, -0.6), '#477530', 0.22, 8));
  }
  return (GEO_ARBOL[especie] = unir(partes));
}
// Especie que se dibuja: las de modelo .glb, EZ-Tree o ProcThreeTree pasan a su versión sencilla si los árboles realistas están desactivados
function arbolModelo(sp) {
  return E.ARBOLES_GLB[sp]
    || (E.ARBOLES_EZ && E.ARBOLES_EZ[sp])
    || (E.ARBOLES_PROC && E.ARBOLES_PROC[sp])
    || (typeof sp === 'string' && sp.startsWith('pt:') ? { procTree: sp, alto: 12, sencillo: 'roble' } : null);
}
function especieReal(sp, ctx) { const g = arbolModelo(sp); return g && !ctx.realistas ? g.sencillo : sp; }
function mezcla(ctx) { return (E.MEZCLA_BIOMA[ctx.esc.terreno.bioma] || E.MEZCLA_BIOMA.templado).map(sp => especieReal(sp, ctx)); }
// Árbol con modelo: lo dibuja la vegetación por instancias; el elemento solo lleva un cilindro invisible para poder tocarlo
function arbolesGlb(el, ctx, lista) {
  const g = new THREE.Group();
  ctx.vegetacion.registrar(el.id, lista);
  g.userData.alQuitar = () => ctx.vegetacion.quitar(el.id);
  return g;
}

// Rocas: 4 variantes de radio 1
const GEO_ROCA = [];
function geoRoca(v) {
  v = v % 4;
  if (GEO_ROCA[v]) return GEO_ROCA[v];
  const g = new THREE.IcosahedronGeometry(1, 1);
  const N = E.crearRuido(31 + v * 17), p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    const f = 1 + N.ruido(x * 1.7 + v, z * 1.7 + y) * 0.35;
    p.setXYZ(k, x * f * (1 + v * 0.1), Math.max(-0.3, y * f * 0.65), z * f);
  }
  g.translate(0, 0.25, 0);
  return (GEO_ROCA[v] = unir([pintarGeo(g, '#ffffff', 0.25, v + 3)]));
}

// Rampa (cuña) de ancho x alto x largo, con la base en y = 0 y la subida hacia +z
function geoRampa(ancho, alto, largo) {
  const a = ancho / 2, l = largo / 2;
  const v = [
    -a, 0, -l, a, 0, -l, a, 0, l, -a, 0, l, // base
    -a, alto, l, a, alto, l // arista alta
  ];
  const idx = [0, 2, 1, 0, 3, 2, /* base */ 0, 1, 5, 0, 5, 4, /* rampa */ 3, 4, 5, 3, 5, 2, /* trasera */ 0, 4, 3, /* lado */ 1, 2, 5];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  return ng;
}

// Texturas pequeñas generadas en un lienzo
function texturaRuido(tam, base, amp, semilla) {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  const ctx = c.getContext('2d'), img = ctx.createImageData(tam, tam);
  const N = E.crearRuido(semilla || 5);
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    // ruido periódico: suma de dos octavas sobre un toro
    const a = x / tam * Math.PI * 2, b = y / tam * Math.PI * 2;
    const n = N.fbm(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + Math.cos(b) * 3, 4) * 0.6 + N.ruido(Math.sin(b) * 9 + 3, Math.cos(a) * 9) * 0.4;
    const v = Math.max(0, Math.min(255, base + n * amp));
    const k = (y * tam + x) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function texturaAjedrez() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { ctx.fillStyle = (x + y) % 2 ? '#111' : '#fff'; ctx.fillRect(x * 16, y * 16, 16, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
  return t;
}
export function crearEtiqueta(texto, opts) {
  opts = opts || {};
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const fs = 44;
  ctx.font = `bold ${fs}px system-ui, sans-serif`;
  const w = Math.ceil(ctx.measureText(texto).width) + 36;
  c.width = w; c.height = fs + 26;
  ctx.font = `bold ${fs}px system-ui, sans-serif`;
  ctx.fillStyle = opts.fondo || 'rgba(15,20,30,0.72)';
  const r = 16; ctx.beginPath(); ctx.roundRect(0, 0, w, c.height, r); ctx.fill();
  ctx.fillStyle = opts.color || '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(texto, 18, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: opts.depthTest !== false, transparent: true }));
  const alto = opts.alto || 3;
  s.scale.set(alto * w / c.height, alto, 1);
  s.renderOrder = 10;
  s.userData.etiqueta = true; // marca para que los modos de juego (Aventura) puedan ocultar las etiquetas del editor
  if (opts.tamPantalla) { s.material.sizeAttenuation = false; s.scale.set(opts.tamPantalla * w / c.height, opts.tamPantalla, 1); }
  return s;
}
function texturaTexto(texto, fondo, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, 500, 244);
  ctx.fillStyle = color || '#fff8e8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // los textos largos se parten en dos o tres líneas: se queda el reparto que permite la letra más grande
  const fuente = n => { ctx.font = `bold ${n}px Georgia, serif`; }, palabras = String(texto).split(/\s+/).filter(Boolean);
  let mejor = { fs: 0, lineas: [String(texto)] };
  for (let n = 1; n <= Math.min(3, Math.max(1, palabras.length)); n++) {
    fuente(50);
    const total = ctx.measureText(texto).width / n, lineas = [''];
    for (const w of palabras) {
      const k = lineas.length - 1, junta = lineas[k] ? lineas[k] + ' ' + w : w;
      if (lineas[k] && lineas.length < n && ctx.measureText(junta).width > total * 1.12) lineas.push(w); else lineas[k] = junta;
    }
    const ancho = Math.max(1, ...lineas.map(l => ctx.measureText(l).width)), fs = Math.min(90, 50 * 466 / ancho, 214 / lineas.length / 1.08);
    if (fs > mejor.fs) mejor = { fs, lineas };
  }
  fuente(Math.floor(mejor.fs));
  mejor.lineas.forEach((l, k) => ctx.fillText(l, 256, 132 + (k - (mejor.lineas.length - 1) / 2) * mejor.fs * 1.08));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const BLANCO_SUELO = new THREE.Color(1.02, 1.02, 1.0);
const COLOR_VEG = { hierba: new THREE.Color('#8fe04a'), trigo: new THREE.Color('#f0c43a'), flores: new THREE.Color('#ef5fae'), hierbaAlta: new THREE.Color('#2f8f3a'), bambu: new THREE.Color('#b6ef6a'), juncos: new THREE.Color('#3b7a52') };
const COLOR_AREA = { pueblo: '#f5c542', zona: '#e74c3c', bosque: '#2ecc71', rocas: '#95a5a6', riscos: '#c08a52', lago: '#3498db' };
const COLOR_ZONA = { caza: '#e67e22', elite: '#9b59b6', jefe: '#c0392b', pvp: '#e84393', segura: '#2ecc71', arena: '#3498db' };

// ---------------------------------------------------------------------------
// Registro de dibujos por tipo de elemento
// ---------------------------------------------------------------------------
export const DIBUJOS = {};
export function registrarDibujo(tipo, fn) { DIBUJOS[tipo] = fn; }

const matCache = new Map();
function mat(color, extra) {
  const k = color + JSON.stringify(extra || {});
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85 }, extra || {})));
  return matCache.get(k);
}
const MAT_VC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
const MAT_VC_SUAVE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
const matArbol = sp => sp === 'cactus' ? materialCactus() : MAT_VC;
function malla(geo, material, sombra) { const m = new THREE.Mesh(geo, material); m.castShadow = sombra !== false; m.receiveShadow = true; return m; }

// Material PBR local de hielo glaciar (assets/texturas/pbr/frozen_water) para formas básicas
function matHielo(color) {
  const cHex = (color && typeof color === 'string' && color.toLowerCase() !== '#ffffff')
    ? '#' + new THREE.Color('#ffffff').lerp(new THREE.Color(color), 0.22).getHexString()
    : '#eef8ff';
  const m = crearMaterialPolyHaven('frozen_water', {
    vertexColors: false,
    color: cHex,
    roughness: 0.16,
    metalness: 0.04,
    normalScale: 0.9,
    aoMapIntensity: 0.45,
    fallbackCategoria: 'suelo'
  });
  m.envMapIntensity = 0.95;
  return m;
}

// Formas básicas: material hielo PBR, textura Poly Haven PBR, foto de la biblioteca repetida cada ~1,5–2 m o color
const matForma = (p, color) => p.material === 'hielo'
  ? matHielo(color || p.color)
  : (p.polyHaven
    ? crearMaterialPolyHaven(p.polyHaven, { vertexColors: false, roughness: 0.85, normalScale: 1.2, fallbackCategoria: 'piedra' })
    : (p.textura ? matFoto(p.textura, color || p.color) : mat(color || p.color)));
const geoForma = (g, p) => asegurarUV2((p.material === 'hielo' || p.polyHaven || p.textura) ? uvEnMetros(g, p.repeticion || (p.material === 'hielo' ? 2.5 : (p.polyHaven ? 2.0 : 1.5))) : g);
registrarDibujo('caja', (el, ctx) => {
  const p = el.props, g = new THREE.Group();
  const geo = ctx.geometria ? crearCajaBiselada(p.ancho, p.alto, p.fondo, 0.08, p.repeticion || (p.material === 'hielo' ? 2.5 : 1.5)) : geoForma(new THREE.BoxGeometry(p.ancho, p.alto, p.fondo), p);
  const m = malla(geo, matForma(p)); m.position.y = p.alto / 2; g.add(m);
  if (ctx.geometria) g.add(crearSombraContactoAO(p.ancho, p.fondo));
  return g;
});
// Plataformas con el aspecto del decorado (props.estilo):
//   'islote': roca con la piedra de las paredes del terreno y césped encima (la foto de la hierba del suelo)
//   'piedra': piedra plana para cruzar el agua · 'madera': tablones (repisas, balsas) · sin estilo: caja de colores
const TEX_PLAT = {};
function texPlat(nombre) {
  if (!TEX_PLAT[nombre]) { const t = new THREE.TextureLoader().load(rutaMundos('assets/rocas/' + nombre + '.jpg')); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX_PLAT[nombre] = t; }
  return TEX_PLAT[nombre];
}
const GEO_PLAT = {};
function geoRocaBocaAbajo(forma, v) { // roca con la cara plana arriba (y = 0) y el resto colgando
  const k = forma + v;
  if (!GEO_PLAT[k]) { const g = geoRocaForma(forma, v).clone().rotateX(Math.PI); g.computeBoundingBox(); g.translate(0, -g.boundingBox.max.y, 0); g.computeBoundingBox(); GEO_PLAT[k] = g; }
  return GEO_PLAT[k];
}
// Capa de arriba del islote con el suelo del bioma (props.suelo = id de material: 2 hierba seca, 5 arena, 6 nieve,
// 11 ceniza…): la misma foto que el terreno (celda del atlas). Mientras carga, el color del material.
const MAT_SUELO_ISLOTE = {};
function matSueloIslote(id) {
  if (MAT_SUELO_ISLOTE[id]) return MAT_SUELO_ISLOTE[id];
  const def = E.MATERIALES.find(m => m.id === +id), m = new THREE.MeshStandardMaterial({ color: def ? def.color : '#7a8a5a', roughness: 0.95 });
  const capa = CAPAS[CAPA_MATERIAL[id]];
  if (capa && capa.atlas != null) cargarSuelos().then(s => { m.map = s.atlasCelda(capa.atlas); m.color.set('#ffffff'); m.needsUpdate = true; }).catch(() => {});
  return (MAT_SUELO_ISLOTE[id] = m);
}
function plataformaNatural(el) {
  const p = el.props, g = new THREE.Group(), h = E.hashTexto(el.id), top = p.grosor;
  if (p.estilo === 'madera') {
    const mat = matFoto('madera/t03', '#b08a63');
    const n = Math.max(3, Math.round(p.ancho / 0.5));
    for (let k = 0; k < n; k++) {
      const tb = malla(uvEnMetros(new THREE.BoxGeometry(p.ancho / n - 0.04, 0.16, p.fondo * (0.96 + ((h >> k) & 1) * 0.04)), 1), mat);
      tb.position.set(-p.ancho / 2 + (k + 0.5) * p.ancho / n, top - 0.08, 0); tb.rotation.z = (((h >> (k + 3)) & 3) - 1.5) * 0.006; g.add(tb);
    }
    for (const sz of [-1, 1]) { const vg = malla(uvEnMetros(new THREE.BoxGeometry(p.ancho, 0.18, 0.22), 1), matFoto('madera/t05', '#8a6a4a')); vg.position.set(0, top - 0.25, sz * p.fondo * 0.32); g.add(vg); }
    return g;
  }
  const roca = geoRocaBocaAbajo(p.estilo === 'piedra' ? 'losa' : 'canto', h % 3), bb = roca.boundingBox;
  const sx = p.ancho / (bb.max.x - bb.min.x) * 1.04, sz = p.fondo / (bb.max.z - bb.min.z) * 1.04;
  const hondo = p.estilo === 'piedra' ? Math.max(1.2, p.grosor * 1.6) : Math.max(2.2, Math.min(p.ancho, p.fondo) * 0.75);
  const matPlatRoca = p.polyHaven
    ? crearMaterialPolyHaven(p.polyHaven, { vertexColors: true, roughness: 0.88, normalScale: 1.35, fallbackCategoria: 'roca' })
    : materialRoca(p.piedra || 'granito');
  const mr = malla(roca, matPlatRoca);
  mr.scale.set(sx, hondo / (bb.max.y - bb.min.y), sz);
  mr.position.y = p.estilo === 'piedra' ? top : top - 0.3;
  g.add(mr);
  if (p.estilo === 'islote') { // césped y una capa de tierra encima de la roca
    const forma = new THREE.Shape(), n = 14;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rr = 1 + Math.sin(a * 3 + h) * 0.05; const x = Math.cos(a) * p.ancho / 2 * rr * 1.02, z = Math.sin(a) * p.fondo / 2 * rr * 1.02; if (k) forma.lineTo(x, z); else forma.moveTo(x, z); }
    const capa = new THREE.ExtrudeGeometry(forma, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.12, bevelSegments: 2 }).rotateX(Math.PI / 2);
    capa.translate(0, top, 0);
    capa.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(capa.attributes.position.count * 3).fill(0.9), 3)); // el material de roca usa color por vértice
    const uv = capa.attributes.uv, pos = capa.attributes.position;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 2.5, pos.getZ(i) / 2.5);
    const mc = p.suelo ? matSueloIslote(p.suelo) : new THREE.MeshStandardMaterial({ map: texPlat('cesped'), roughness: 0.95 });
    const malCapa = new THREE.Mesh(capa, [mc, materialRoca(p.piedra || 'granito')]); // césped arriba, el canto de la misma roca malCapa.castShadow = malCapa.receiveShadow = true;
    g.add(malCapa);
  }
  return g;
}
// Plataforma que se mueve (props.movimiento): el dibujo se desplaza cada fotograma con la misma fórmula que el juego
function conMovimiento(el, g) {
  const mv = el.props.movimiento; if (!mv) return g;
  const fuera = new THREE.Group(); fuera.add(g);
  const a = (el.rotY || 0) * DEG, c = Math.cos(a), sn = Math.sin(a);
  fuera.userData.animar = t => {
    const w = 2 * Math.PI * (t / mv.periodo + (mv.fase || 0));
    const o = mv.tipo === 'circular' ? [mv.amplitud * Math.cos(w), 0, mv.amplitud * Math.sin(w)] : (mv.eje || [1, 0, 0]).map(v => v * mv.amplitud * Math.sin(w));
    g.position.set(o[0] * c - o[2] * sn, o[1], o[0] * sn + o[2] * c); // del mundo a los ejes del elemento (girado rotY)
  };
  return fuera;
}
registrarDibujo('plataforma', (el, ctx) => {
  if (el.props.estilo && el.props.estilo !== 'color') return conMovimiento(el, plataformaNatural(el));
  const p = el.props, g = new THREE.Group(), esHielo = p.material === 'hielo';
  const rep = p.repeticion || (esHielo ? 2.5 : 1.5);
  const geoC = ctx.geometria ? crearCajaBiselada(p.ancho, p.grosor * 0.8, p.fondo, 0.06, rep) : geoForma(new THREE.BoxGeometry(p.ancho, p.grosor * 0.8, p.fondo), p);
  const cuerpo = malla(geoC, matForma(p)); cuerpo.position.y = p.grosor * 0.4;
  const geoT = ctx.geometria ? crearCajaBiselada(p.ancho + 0.1, p.grosor * 0.2, p.fondo + 0.1, 0.03, rep) : geoForma(new THREE.BoxGeometry(p.ancho + 0.1, p.grosor * 0.2, p.fondo + 0.1), p);
  const tapa = malla(geoT, esHielo ? matHielo('#ffffff') : mat(p.borde)); tapa.position.y = p.grosor * 0.9;
  g.add(cuerpo, tapa);
  if (ctx.geometria) g.add(crearSombraContactoAO(p.ancho, p.fondo));
  return conMovimiento(el, g);
});
registrarDibujo('rampa', (el) => { const p = el.props; return malla(geoForma(geoRampa(p.ancho, p.alto, p.largo), p), matForma(p)); });
registrarDibujo('cilindro', (el) => { const p = el.props; const m = malla(geoForma(new THREE.CylinderGeometry(p.radio, p.radio, p.alto, 24), p), matForma(p)); m.position.y = p.alto / 2; return m; });
registrarDibujo('esfera', (el) => { const p = el.props; const m = malla(asegurarUV2(new THREE.SphereGeometry(p.radio, 24, 16)), p.polyHaven ? matForma(p) : mat(p.color)); m.position.y = p.radio; return m; });
registrarDibujo('muro', (el, ctx) => {
  const p = el.props, g = new THREE.Group();
  const geo = ctx.geometria ? crearCajaBiselada(p.largo, p.alto, p.grosor, 0.07, p.repeticion || 1.5) : geoForma(new THREE.BoxGeometry(p.largo, p.alto, p.grosor), p);
  const m = malla(geo, matForma(p)); m.position.y = p.alto / 2 - 0.3; g.add(m);
  if (ctx.geometria) g.add(crearSombraContactoAO(p.largo, p.grosor));
  return g;
});
// Tinte botánico orgánico interpolado dentro de la paleta natural de la especie (EZ-Tree o GLB)
const _tmpColA = new THREE.Color(), _tmpColB = new THREE.Color(), _tmpColW = new THREE.Color(1, 1, 1);
function colorBotanicoArbol(sp, t, variacion) {
  const preset = PRESETS_EZ_TREE[sp] || PRESETS_PROC_TREE[sp];
  if (!preset || !preset.tinteRango || variacion <= 0.01) return null;
  const pal = preset.tinteRango;
  const u = Math.max(0, Math.min(0.999, t)) * (pal.length - 1);
  const idx = Math.floor(u), frac = u - idx;
  _tmpColA.set(pal[idx]);
  _tmpColB.set(pal[Math.min(pal.length - 1, idx + 1)]);
  _tmpColA.lerp(_tmpColB, frac);
  if (variacion < 0.99) _tmpColA.lerp(_tmpColW, 1 - variacion);
  return _tmpColA.getHex();
}

registrarDibujo('arbol', (el, ctx) => {
  // Filtro global de pendiente (~29° máx.) para impedir árboles incrustados en paredes verticales de acantilado
  const maxPendArbol = (E.MAX_PENDIENTE_ARBOL || 0.54) + 0.02;
  if (!el.props.forzarPendiente && E.pendienteEn && E.pendienteEn(ctx.esc, el.x, el.z, 1.4) > maxPendArbol) {
    return new THREE.Group();
  }
  const sp = especieReal(el.props.especie, ctx), glb = arbolModelo(sp);
  const sem = (el.props.semilla && el.props.semilla > 0) ? Math.floor(el.props.semilla) : ((E.hashTexto(el.id) % 99991) + 1);
  const rng = E.crearAzar(sem);
  const vAmt = el.props.variacion == null ? 0.7 : Math.max(0, Math.min(1, el.props.variacion));
  const rVar = rng.next(), rEsc = rng.next(), rTiltX = rng.next(), rTiltZ = rng.next(), rTinte = rng.next(), rCol = rng.next();
  const escXZ = 1 + (rEsc - 0.5) * 0.28 * vAmt;
  const tiltX = (rTiltX - 0.5) * 0.14 * vAmt;
  const tiltZ = (rTiltZ - 0.5) * 0.14 * vAmt;

  if (!glb) {
    const m = malla(geoArbol(sp), matArbol(sp));
    const s = (el.props.alto || 9) / 10;
    m.scale.set(s * escXZ, s, s * escXZ);
    m.rotation.set(tiltX, 0, tiltZ);
    return m;
  }
  const espId = (glb.ezTree && vAmt > 0.05)
    ? `${sp}#${Math.floor(rVar * VARIANTES_EZ) % VARIANTES_EZ}`
    : ((glb.procTree && vAmt > 0.05) ? `${sp}#${Math.floor(rVar * VARIANTES_PROC) % VARIANTES_PROC}` : sp);
  const tinte = 1 + (rTinte - 0.5) * 0.20 * vAmt;
  const color = colorBotanicoArbol(sp, rCol, vAmt);
  const datos = () => [{
    e: espId,
    x: el.x, y: E.alturaEn(ctx.esc, el.x, el.z) + (el.y || 0) - 0.15, z: el.z,
    alto: (el.props.alto || glb.alto) * (el.escala || 1),
    escXZ, tiltX, tiltZ,
    rot: (el.rotY || 0) * DEG,
    tinte, color
  }];
  const g = arbolesGlb(el, ctx, datos());
  const alto = (el.props.alto || glb.alto);
  const toque = new THREE.Mesh(new THREE.CylinderGeometry(alto * 0.22, alto * 0.22, alto, 8).translate(0, alto / 2, 0), new THREE.MeshBasicMaterial({ visible: false }));
  g.add(toque);
  g.userData.alColocar = () => ctx.vegetacion.registrar(el.id, datos());
  return g;
});
registrarDibujo('roca', (el, ctx) => {
  const h = E.hashTexto(el.id), p = el.props;
  const forma = !p.forma || p.forma === 'variada' ? formaAzar((h % 1000) / 1000) : p.forma;
  const ps = piedrasDe(p.piedra, h);
  const matR = p.polyHaven
    ? crearMaterialPolyHaven(p.polyHaven, { vertexColors: true, roughness: 0.88, normalScale: 1.35, fallbackCategoria: 'roca' })
    : materialRoca(ps[h % ps.length], 0, tinteRoca(p.color));
  const m = malla(geoRocaForma(forma, h % 3), matR);
  m.scale.setScalar(p.tam); m.rotation.y = (h % 360) * DEG; void ctx; return m;
});

// Dispersión en un área (bosque, pedregal) con InstancedMesh; la altura sigue al terreno.
function dispersar(el, ctx, cantidad, crearInstancias, opts) {
  opts = opts || {};
  const rng = E.crearAzar(el.props.semilla || 1), r = el.props.radio, esc = ctx.esc;
  const pts = [];
  const agua = esc.terreno.agua.activa ? esc.terreno.agua.nivel : -Infinity;
  const caminos = ctx.muestrasCaminos();
  const holgura = el.props.holgura || 0; // metros libres de más a los lados de los caminos (bosques junto a la pista)
  const maxPend = opts.maxPendiente != null ? opts.maxPendiente : null;
  const radioPie = opts.radioPiePendiente || 0;
  const maxIntentos = cantidad * (opts.intentosMul || 3);
  for (let k = 0; k < maxIntentos && pts.length < cantidad; k++) {
    const a = rng.next() * Math.PI * 2, d = Math.sqrt(rng.next()) * r;
    const x = el.x + Math.cos(a) * d, z = el.z + Math.sin(a) * d;
    if (!E.dentro(esc, x, z)) continue;
    const h = E.alturaEn(esc, x, z);
    if (h < agua + 0.6) continue;
    if (maxPend != null && E.pendienteEn && E.pendienteEn(esc, x, z, radioPie) > maxPend) continue;
    if (caminos.some(c => c.cerca(x, z, holgura))) continue;
    pts.push({ x, z, y: h, s: rng.next(), rot: rng.next() * Math.PI * 2, v: rng.next() });
  }
  return crearInstancias(pts, rng);
}
registrarDibujo('bosque', (el, ctx) => {
  const p = el.props, area = Math.PI * p.radio * p.radio;
  const n = Math.min(4000, Math.round(area / 1000 * p.densidad));
  const vAmt = p.variacion == null ? 0.75 : Math.max(0, Math.min(1, p.variacion));
  return dispersar(el, ctx, n, (pts, rng) => {
    const g = new THREE.Group();
    const especies = p.especie === 'mixto' ? mezcla(ctx) : [especieReal(p.especie, ctx)];
    const porEspecie = {};
    const rocas = [];
    for (const q of pts) {
      if (q.v < (p.rocas || 0) * 0.5) { rocas.push(q); continue; }
      const sp = especies[Math.floor(q.v * 997) % especies.length];
      (porEspecie[sp] = porEspecie[sp] || []).push(q);
    }
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), col = new THREE.Color();
    const conModelo = [], troncos = []; // troncos: lo que choca (js/mundo-sdk.js)
    const tronco = (sp, q, alto, ancho) => troncos.push(Object.assign(E.troncoArbol(sp, q.x, q.z, alto, q.rot, ancho), { y: q.y }));
    for (const [sp, lista] of Object.entries(porEspecie)) {
      const glb = arbolModelo(sp);
      if (glb) {
        for (const q of lista) {
          const rV = rng.next(), rXZ = rng.next(), rTX = rng.next(), rTZ = rng.next(), rC = rng.next();
          const espId = (glb.ezTree && vAmt > 0.05)
            ? `${sp}#${Math.floor(rV * VARIANTES_EZ) % VARIANTES_EZ}`
            : ((glb.procTree && vAmt > 0.05) ? `${sp}#${Math.floor(rV * VARIANTES_PROC) % VARIANTES_PROC}` : sp);
          const altoSpread = 0.24 + 0.28 * vAmt; // ±12% .. ±26% altura
          const alto = glb.alto * (p.tamano || 1) * (1 - altoSpread * 0.5 + q.s * altoSpread);
          conModelo.push({
            e: espId,
            x: q.x, y: q.y - 0.15, z: q.z,
            alto,
            escXZ: 1 + (rXZ - 0.5) * 0.30 * vAmt,
            tiltX: (rTX - 0.5) * 0.14 * vAmt,
            tiltZ: (rTZ - 0.5) * 0.14 * vAmt,
            rot: q.rot,
            tinte: 1 + (q.v - 0.5) * (0.14 + 0.18 * vAmt),
            color: colorBotanicoArbol(sp, rC, vAmt)
          });
          tronco(sp, q, alto, 1 + (rXZ - 0.5) * 0.30 * vAmt);
        }
        continue;
      }
      const im = new THREE.InstancedMesh(geoArbol(sp), matArbol(sp), lista.length);
      lista.forEach((q, k) => {
        const alto = p.altoMin + (p.altoMax - p.altoMin) * q.s;
        const escXZ = 1 + (rng.next() - 0.5) * 0.28 * vAmt;
        const tX = (rng.next() - 0.5) * 0.13 * vAmt, tZ = (rng.next() - 0.5) * 0.13 * vAmt;
        p3.set(q.x - el.x, q.y - ctx.baseY - 0.2, q.z - el.z);
        eu.set(tX, q.rot, tZ); q4.setFromEuler(eu);
        s3.set((alto / 10) * escXZ, alto / 10, (alto / 10) * escXZ);
        im.setMatrixAt(k, m4.compose(p3, q4, s3));
        tronco(sp, q, alto, escXZ);
        col.setScalar(0.82 + q.v * 0.3); im.setColorAt(k, col);
      });
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere();
      g.add(im);
    }
    if (rocas.length) g.add(instanciasRocas(rocas, el, ctx, 0.5, 2.2, '#7d7a74', { piedra: 'mezcla', semilla: (p.semilla || 1) + 3 }));
    if (conModelo.length) ctx.vegetacion.registrar(el.id, conModelo);
    ctx.troncos.poner(el.id, troncos);
    g.userData.alQuitar = () => { if (conModelo.length) ctx.vegetacion.quitar(el.id); ctx.troncos.quitar(el.id); };
    g.userData.sinEscala = true;
    return g;
  }, { maxPendiente: E.MAX_PENDIENTE_ARBOL || 0.54, radioPiePendiente: 2.0, intentosMul: 6 });
});
// Rocas instanciadas: se agrupan por forma (canto, losa, bloque…, dos variantes de cada) y por foto de piedra.
// opts: { forma: 'variada' | 'canto' | …, piedra: 'mezcla' | 'granito' | …, semilla }
function instanciasRocas(pts, el, ctx, tMin, tMax, color, opts) {
  opts = opts || {};
  const g = new THREE.Group();
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();
  const piedras = piedrasDe(opts.piedra, opts.semilla != null ? opts.semilla : (el.props.semilla || 1));
  const tinte = tinteRoca(color);
  const grupos = new Map();
  pts.forEach(q => {
    const t = (q.v * 7.13) % 1, forma = !opts.forma || opts.forma === 'variada' ? formaAzar(t) : opts.forma;
    const variante = Math.floor(q.v * 977) % 2, piedra = piedras[Math.floor(q.v * 313) % piedras.length];
    const k = forma + variante + piedra;
    if (!grupos.has(k)) grupos.set(k, { forma, variante, piedra, lista: [] });
    grupos.get(k).lista.push(q);
  });
  const matPH = opts.polyHaven
    ? crearMaterialPolyHaven(opts.polyHaven, { vertexColors: true, roughness: 0.88, normalScale: 1.35, fallbackCategoria: 'roca' })
    : null;
  for (const gr of grupos.values()) {
    const im = new THREE.InstancedMesh(geoRocaForma(gr.forma, gr.variante), matPH || materialRoca(gr.piedra), gr.lista.length);
    gr.lista.forEach((q, k) => {
      const t = tMin + (tMax - tMin) * q.s * q.s;
      const incl = gr.forma === 'aguja' ? 0.12 : 0.18; // algo ladeadas, no todas rectas
      eu.set((q.v - 0.5) * incl, q.rot, (((q.v * 13.7) % 1) - 0.5) * incl);
      p3.set(q.x - el.x, q.y - ctx.baseY, q.z - el.z); q4.setFromEuler(eu); s3.setScalar(t);
      im.setMatrixAt(k, m4.compose(p3, q4, s3));
      col.copy(tinte).multiplyScalar(0.82 + ((q.v * 31.1) % 1) * 0.3); im.setColorAt(k, col);
    });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere();
    g.add(im);
  }
  return g;
}
registrarDibujo('rocas', (el, ctx) => {
  const p = el.props;
  const g = dispersar(el, ctx, Math.min(2000, p.cantidad | 0), pts => instanciasRocas(pts, el, ctx, p.tamMin, p.tamMax, p.color, { forma: p.forma, piedra: p.piedra, semilla: p.semilla, polyHaven: p.polyHaven }));
  g.userData.sinEscala = true; return g;
});
// Riscos: peñascos de roca con foto real que asoman de las laderas empinadas y las cumbres. Cada risco es una
// aguja o un bloque grande, unas lajas apoyadas alrededor y derrubios ladera abajo, de la misma piedra.
function alturaGeo(geo) { if (!geo.boundingBox) geo.computeBoundingBox(); return Math.max(0.3, geo.boundingBox.max.y); }
registrarDibujo('riscos', (el, ctx) => {
  const p = el.props, esc = ctx.esc, rng = E.crearAzar((p.semilla || 1) * 7 + 3);
  const agua = esc.terreno.agua.activa ? esc.terreno.agua.nivel : -Infinity;
  const caminos = ctx.muestrasCaminos();
  const pend = (x, z) => { const e = 2; return Math.hypot(E.alturaEn(esc, x + e, z) - E.alturaEn(esc, x - e, z), E.alturaEn(esc, x, z + e) - E.alturaEn(esc, x, z - e)) / (2 * e); };
  // candidatos: en «laderas y cumbres» se quedan los más empinados y altos
  const cand = [];
  const n = Math.max(1, Math.min(200, p.cantidad | 0));
  for (let k = 0; k < n * 14; k++) {
    const a = rng.next() * Math.PI * 2, d = Math.sqrt(rng.next()) * p.radio;
    const x = el.x + Math.cos(a) * d, z = el.z + Math.sin(a) * d;
    if (!E.dentro(esc, x, z)) continue;
    const y = E.alturaEn(esc, x, z);
    if (y < agua + 1) continue;
    if (caminos.some(c => c.cerca(x, z, p.altoMax * 0.4 + 3))) continue;
    cand.push({ x, z, y, s: pend(x, z), v: rng.next() });
  }
  if (p.pendiente !== false) {
    const ys = cand.map(c => c.y), y0 = Math.min(...ys), y1 = Math.max(...ys);
    cand.forEach(c => { c.nota = Math.min(1.5, c.s) + 0.6 * (c.y - y0) / Math.max(1, y1 - y0) + c.v * 0.25; });
    cand.sort((a, b) => b.nota - a.nota);
  }
  const elegidos = [], sep = Math.max(4, (p.altoMin + p.altoMax) * 0.45);
  for (const c of cand) {
    if (elegidos.length >= n) break;
    if (elegidos.some(o => Math.hypot(o.x - c.x, o.z - c.z) < sep)) continue;
    elegidos.push(c);
  }
  const mezcla = piedrasDe('mezcla', p.semilla || 1);
  const piedraDe = (x, z) => p.piedra === 'mezcla' ? mezcla[Math.floor(rng.next() * mezcla.length)]
    : p.piedra && p.piedra !== 'auto' ? p.piedra : (E.piedraPared(esc, x, z) || 'granito');
  // piezas: { forma, variante, piedra, x, y, z, alto, ancho, giro, incl: [x, z] }
  const piezas = [];
  const suelo = (x, z, r) => Math.min(E.alturaEn(esc, x, z), E.alturaEn(esc, x + r, z), E.alturaEn(esc, x - r, z), E.alturaEn(esc, x, z + r), E.alturaEn(esc, x, z - r));
  for (const c of elegidos) {
    const H = p.altoMin + (p.altoMax - p.altoMin) * Math.pow(rng.next(), 0.7);
    const piedra = piedraDe(c.x, c.z);
    // ladera abajo
    const e = 2, gx = E.alturaEn(esc, c.x + e, c.z) - E.alturaEn(esc, c.x - e, c.z), gz = E.alturaEn(esc, c.x, c.z + e) - E.alturaEn(esc, c.x, c.z - e);
    const gl = Math.hypot(gx, gz) || 1, bx = -gx / gl, bz = -gz / gl;
    const ancho = H * (0.3 + rng.next() * 0.18);
    const principal = rng.next() < 0.75 ? 'risco' : 'bloque';
    piezas.push({ forma: principal, variante: Math.floor(rng.next() * 2), piedra, x: c.x, z: c.z, y: suelo(c.x, c.z, ancho * 0.5), alto: H, ancho, giro: rng.next() * Math.PI * 2, incl: [bx * 0.1, bz * 0.1] });
    const nLajas = 2 + Math.floor(rng.next() * 3);
    for (let k = 0; k < nLajas; k++) {
      const a = rng.next() * Math.PI * 2, d = ancho * (0.55 + rng.next() * 0.6);
      const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, h = H * (0.3 + rng.next() * 0.4), w = h * (0.5 + rng.next() * 0.35);
      piezas.push({ forma: rng.next() < 0.45 ? 'risco' : rng.next() < 0.5 ? 'partida' : 'bloque', variante: Math.floor(rng.next() * 2), piedra, x, z, y: suelo(x, z, w * 0.5), alto: h, ancho: w,
        giro: rng.next() * Math.PI * 2, incl: [Math.cos(a) * 0.22, Math.sin(a) * 0.22] });
    }
    const nCantos = 3 + Math.floor(rng.next() * 5);
    for (let k = 0; k < nCantos; k++) {
      const d = ancho * (1.2 + rng.next() * 2.2), lat = (rng.next() - 0.5) * ancho * 2;
      const x = c.x + bx * d - bz * lat, z = c.z + bz * d + bx * lat, h = H * (0.05 + rng.next() * 0.08);
      piezas.push({ forma: rng.next() < 0.5 ? 'canto' : 'losa', variante: Math.floor(rng.next() * 2), piedra, x, z, y: E.alturaEn(esc, x, z), alto: h, ancho: h * 1.6, giro: rng.next() * Math.PI * 2, incl: [0.15, 0.1] });
    }
  }
  const g = new THREE.Group();
  const grupos = new Map();
  for (const q of piezas) { const k = q.forma + q.variante + q.piedra; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(q); }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();
  const matRiscoPH = p.polyHaven
    ? crearMaterialPolyHaven(p.polyHaven, { vertexColors: true, roughness: 0.88, normalScale: 1.35, fallbackCategoria: 'roca' })
    : null;
  for (const lista of grupos.values()) {
    const { forma, variante, piedra } = lista[0];
    const geo = geoRocaForma(forma, variante), hg = alturaGeo(geo);
    if (!geo.boundingBox) geo.computeBoundingBox();
    const ag = Math.max(0.3, geo.boundingBox.max.x - geo.boundingBox.min.x);
    const im = new THREE.InstancedMesh(geo, matRiscoPH || materialRoca(piedra, 3.2), lista.length);
    lista.forEach((q, k) => {
      eu.set(q.incl[1], q.giro, -q.incl[0]);
      p3.set(q.x - el.x, q.y - ctx.baseY, q.z - el.z); q4.setFromEuler(eu);
      s3.set(q.ancho / ag, q.alto / hg, q.ancho / ag * (0.8 + ((k * 0.37) % 0.3)));
      im.setMatrixAt(k, m4.compose(p3, q4, s3));
      col.setScalar(0.88 + ((k * 0.618) % 1) * 0.2); im.setColorAt(k, col);
    });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere();
    g.add(im);
  }
  g.userData.sinEscala = true;
  return g;
});
// Lámina de agua rectangular (pozas, el río del cañón): a la altura del elemento; solo se ve donde el suelo queda debajo
registrarDibujo('agua', (el, ctx) => {
  const p = el.props;
  // (cada 1,5 m: la espuma alrededor de pilares y piedras se ve por vértice)
  const geo = new THREE.PlaneGeometry(p.ancho, p.largo, Math.max(2, Math.ceil(p.ancho / 1.5)), Math.max(2, Math.ceil(p.largo / 1.5))).rotateX(-Math.PI / 2);
  const uvs = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) uvs.setXY(i, pos.getX(i) / 9, pos.getZ(i) / 9);
  const t = (el.rotY || 0) * DEG, c = Math.cos(t), sn = Math.sin(t);
  ponerHondura(geo, ctx.esc, ctx.baseY, (x, z) => ({ x: el.x + x * c + z * sn, z: el.z - x * sn + z * c }));
  const hondo = new THREE.Color(p.color || '#2f6f8f').multiplyScalar(0.45);
  const escAgua = p.escarcha != null && Number.isFinite(Number(p.escarcha)) ? Math.max(0, Math.min(1, Number(p.escarcha))) : 1;
  const matAgua = p.lava
    ? ctx.materialLava({ color: p.color, flujo: [0, -0.6 * (p.corriente || 0.2)] })
    : (p.congelada
      ? ctx.materialHielo({ colorHondo: '#' + hondo.getHexString(), colorSomero: '#cde5f0', hondura: 1.4, escarcha: escAgua, clave: 'hielo_agua' + hondo.getHexString() + '_e' + escAgua.toFixed(2) })
      : ctx.materialAgua({ colorHondo: '#' + hondo.getHexString(), colorSomero: '#4f8a80', hondura: 1.4, flujo: p.corriente ? [0, -1.2 * p.corriente] : undefined, clave: 'agua' + hondo.getHexString() + (p.corriente || 0) }));
  const m = new THREE.Mesh(geo, matAgua);
  m.receiveShadow = true; m.renderOrder = 2;
  const g = new THREE.Group(); g.add(m); return g;
});
registrarDibujo('lago', (el, ctx) => {
  const p = el.props;
  // disco con anillos (para que la hondura varíe de la orilla al centro) y uv en metros
  const geo = new THREE.RingGeometry(0.01, p.radio * 1.35, 72, 18).rotateX(-Math.PI / 2); // la orilla la marca el terreno
  const uvs = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) uvs.setXY(i, pos.getX(i) / 9, pos.getZ(i) / 9);
  const nivel = ctx.baseY + (p.nivel || 0) + 0.05;
  ponerHondura(geo, ctx.esc, nivel, (x, z) => ({ x: el.x + x, z: el.z + z }));
  const hp = geo.attributes.aProf; // el anillo de fuera, siempre fuera del agua: así no flota sobre terreno más bajo
  for (let i = 0; i < pos.count; i++) if (Math.hypot(pos.getX(i), pos.getZ(i)) > p.radio * 1.3) hp.setX(i, Math.min(-0.35, hp.getX(i)));
  if (!p.lava && !p.congelada && ctx.escena) for (const s of ctx.escena._piesCascadas()) { // una cascada que cae en el lago deja espuma alrededor
    if (Math.hypot(s.x - el.x, s.z - el.z) > p.radio * 1.3) continue;
    const ra = geo.attributes.aRapido, R = Math.max(2.5, s.ancho * 0.75);
    for (let i = 0; i < pos.count; i++) ra.setX(i, Math.max(ra.getX(i), 1.1 * Math.exp(-((Math.hypot(el.x + pos.getX(i) - s.x, el.z + pos.getZ(i) - s.z) / R) ** 2))));
  }
  const hondo = new THREE.Color(p.color || '#2f6f8f').multiplyScalar(0.45);
  const escLago = p.escarcha != null && Number.isFinite(Number(p.escarcha)) ? Math.max(0, Math.min(1, Number(p.escarcha))) : 1;
  const matLago = p.lava
    ? ctx.materialLava({ color: p.color })
    : (p.congelada
      ? ctx.materialHielo({ colorHondo: '#' + hondo.getHexString(), colorSomero: '#cde5f0', hondura: 1.6, escarcha: escLago, clave: 'hielo_lago' + hondo.getHexString() + '_e' + escLago.toFixed(2) })
      : ctx.materialAgua({ colorHondo: '#' + hondo.getHexString(), colorSomero: '#4f8a80', hondura: 1.6, clave: 'lago' + hondo.getHexString() }));
  const m = new THREE.Mesh(geo, matLago);
  m.position.y = (p.nivel || 0) + 0.05; m.receiveShadow = true; m.renderOrder = 2;
  m.userData.aguaLago = true; // lámina clásica: se oculta si este lago lo dibuja WateryJS (agua realista)
  const lw = ctx.escena && ctx.escena.lagosWatery;
  if (lw && lagoEsRealista(el) && lw.activos.includes(el.id)) m.visible = false;
  const g = new THREE.Group(); g.add(m); g.userData.sinEscala = true; return g;
});

// Marcas de juego
registrarDibujo('inicio', (el) => {
  const g = new THREE.Group(), c = el.props.color;
  const poste = malla(new THREE.CylinderGeometry(0.08, 0.08, 4, 8), mat('#dddddd')); poste.position.y = 2;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 3.9, 0, 0, 2.9, 0, 0, 3.4, 1.6], 3)); tri.computeVertexNormals();
  const bandera = new THREE.Mesh(tri, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide }));
  const flecha = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 3).rotateX(Math.PI / 2), mat(c, { emissive: c, emissiveIntensity: 0.25 }));
  flecha.position.set(0, 0.3, 2.2); flecha.scale.y = 0.2;
  const aro = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.7 }));
  aro.position.y = 0.08;
  g.add(poste, bandera, flecha, aro); return g;
});
function arco(ancho, alto, materialBanda, colorPoste) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const p = malla(new THREE.BoxGeometry(0.5, alto, 0.5), mat(colorPoste)); p.position.set(s * ancho / 2, alto / 2, 0); g.add(p); }
  const banda = malla(new THREE.BoxGeometry(ancho + 0.5, 1.1, 0.3), materialBanda); banda.position.y = alto;
  g.add(banda); return g;
}
let TEX_AJEDREZ = null;
registrarDibujo('meta', (el) => {
  if (!TEX_AJEDREZ) TEX_AJEDREZ = texturaAjedrez();
  const t = TEX_AJEDREZ.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, el.props.ancho / 8), 1); t.needsUpdate = true;
  const g = arco(el.props.ancho, el.props.alto, new THREE.MeshStandardMaterial({ map: t }), '#eeeeee');
  const linea = new THREE.Mesh(new THREE.PlaneGeometry(el.props.ancho, 1.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -4 }));
  linea.position.y = 0.12; g.add(linea);
  return g;
});
registrarDibujo('checkpoint', (el) => {
  if (el.props.estilo === 'faro') return crearFaro(el.props, matFoto('piedra/t05', '#c9c2b6')); // un juego lo enciende con userData.setActivo
  const g = arco(el.props.ancho, el.props.alto, mat(el.props.color, { emissive: el.props.color, emissiveIntensity: 0.35 }), '#dcdcdc');
  const et = crearEtiqueta(String(el.props.orden), { alto: 1.6, fondo: 'rgba(0,0,0,0)' }); et.position.y = el.props.alto + 1.3; g.add(et);
  return g;
});
registrarDibujo('moneda', (el) => crearMoneda(el.props.color, el.props.tam)); // acuñada (js/piezas-juego.js)
// Gema (los desvíos del mundo pequeño): cristal tallado de color, con un brillo suave y girando despacio
registrarDibujo('gema', (el) => {
  const p = el.props, c = new THREE.Color(p.color || '#3fb6c8');
  const geo = new THREE.OctahedronGeometry(0.5, 0).scale(1, 1.45, 1);
  const m = malla(geo, new THREE.MeshStandardMaterial({ color: c, metalness: 0.15, roughness: 0.12, emissive: c, emissiveIntensity: 0.35, transparent: true, opacity: 0.9, flatShading: true }));
  m.scale.setScalar(p.tam || 0.8); m.userData.girar = true;
  const g = new THREE.Group(); g.add(m); return g;
});
// Volumen Trigger (SDK del Mundo): visible en el editor o si mostrarAreas está activo
registrarDibujo('trigger', (el, ctx) => {
  const p = el.props, g = new THREE.Group();
  const visibleVol = ctx.editor || ctx.mostrarAreas;
  const col = new THREE.Color(p.color || '#3fa7d6');
  let geo;
  let cy = 0;
  if (p.forma === 'esfera') {
    const r = p.radio || 8;
    geo = new THREE.SphereGeometry(r, 20, 14);
    cy = r;
  } else if (p.forma === 'cilindro') {
    const r = p.radio || 8, h = p.alto || 6;
    geo = new THREE.CylinderGeometry(r, r, h, 24);
    cy = h * 0.5;
  } else {
    const w = p.ancho || 12, h = p.alto || 6, d = p.fondo || 12;
    geo = new THREE.BoxGeometry(w, h, d);
    cy = h * 0.5;
  }
  const matVol = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  const relleno = new THREE.Mesh(geo, matVol);
  relleno.position.y = cy;
  relleno.renderOrder = 4;
  const bordes = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.85 })
  );
  bordes.position.y = cy;
  bordes.renderOrder = 5;
  g.add(relleno, bordes);
  if (ctx.etiquetas !== false) {
    const txt = '⚡ ' + (el.nombre || 'Trigger') + ' [' + (p.etiqueta || 'evento') + ']';
    const et = crearEtiqueta(txt, { alto: 2.2, fondo: 'rgba(14,24,36,0.82)', color: '#d8f1ff' });
    et.position.y = (p.forma === 'esfera' ? (p.radio || 8) * 2 : (p.alto || 6)) + 1.4;
    g.add(et);
  }
  g.visible = !!visibleVol;
  g.userData.esTrigger = true;
  return g;
});
// Casa de sólido exacto (props.ancho × fondo × alto, azotea plana o tejado a dos aguas): paredes con la foto del estilo,
// zócalo de piedra, puerta con dintel, ventanas con contraventanas y alguna maceta, y una cornisa de tejas bajo la azotea.
// Todo lo que sobresale lo hace menos de 0,3 m y por debajo de la azotea: el sólido (esc.juego.solidos) es la caja.
const VERDES = ['#3f5a3a', '#2f4f6a', '#6a3b2a', '#4a4a4a', '#7a5a2a'];
// Detalle de una azotea (solo se ve; el sólido de la casa es su caja hasta H): pretil bajo en el borde y, en las esquinas
// (fuera del centro, por donde se salta), macetas, una chimenea, un depósito de agua o un tendedero, según la casa
function azotea(g, p, h, piedraClara, madera) {
  const A = p.ancho, F = p.fondo, H = p.alto, rnd = E.mulberry32(h || 1);
  const pretil = matFoto('piedra/t05', '#e6e0d6');
  for (const [w, d, x, z] of [[A + 0.2, 0.16, 0, F / 2 + 0.02], [A + 0.2, 0.16, 0, -F / 2 - 0.02], [0.16, F + 0.2, A / 2 + 0.02, 0], [0.16, F + 0.2, -A / 2 - 0.02, 0]]) {
    const m = malla(uvEnMetros(new THREE.BoxGeometry(w, 0.22, d), 1), pretil); m.position.set(x, H + 0.11, z); g.add(m);
  }
  // barajar con sort() da otro orden en cada navegador
  const mezcla = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; };
  const esquinas = mezcla([[1, 1], [-1, 1], [1, -1], [-1, -1]]), en = (e, m) => [e[0] * (A / 2 - m), e[1] * (F / 2 - m)];
  const barro = new THREE.MeshStandardMaterial({ color: '#9a5232', roughness: 0.9 }), verde = new THREE.MeshStandardMaterial({ color: '#4a7a32', roughness: 0.9 });
  const extras = mezcla(['chimenea', 'deposito', 'tendedero', 'macetas', 'macetas']).slice(0, 2 + Math.floor(rnd() * 2));
  extras.forEach((tipo, k) => {
    const e = esquinas[k % 4];
    if (tipo === 'chimenea') { const [x, z] = en(e, 0.45); const c = malla(uvEnMetros(new THREE.BoxGeometry(0.55, 1.1, 0.55), 1), piedraClara); c.position.set(x, H + 0.55, z); g.add(c);
      const t = malla(new THREE.BoxGeometry(0.7, 0.1, 0.7), matFoto(p.cubierta || 'tejados/t01', '#ffffff')); t.position.set(x, H + 1.2, z); g.add(t); }
    else if (tipo === 'deposito') { const [x, z] = en(e, 0.6); const d = malla(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 14), new THREE.MeshStandardMaterial({ color: '#8f9aa0', metalness: 0.5, roughness: 0.4 })); d.position.set(x, H + 0.65, z); g.add(d);
      for (const sx of [-1, 1]) { const pata = malla(new THREE.BoxGeometry(0.08, 0.2, 0.7), madera); pata.position.set(x + sx * 0.25, H + 0.1, z); g.add(pata); } }
    else if (tipo === 'tendedero') { const [x, z] = en(e, 0.25), L = Math.min(2.2, F * 0.45);
      for (const sz of [0, -Math.sign(e[1]) * L]) { const po = malla(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5), madera); po.position.set(x, H + 0.75, z + sz); g.add(po); }
      const COL = ['#e8e2d4', '#b5653a', '#5a6e7a', '#c9b45a'];
      for (let i = 0; i < 3; i++) { const ropa = malla(new THREE.PlaneGeometry(0.45, 0.5), new THREE.MeshStandardMaterial({ color: COL[(h + i) % 4], side: THREE.DoubleSide, roughness: 0.95 }), false); ropa.rotation.y = Math.PI / 2; ropa.position.set(x, H + 1.2, z - Math.sign(e[1]) * L * (i + 0.7) / 3.4); g.add(ropa); } }
    else for (let i = 0; i < 2; i++) { const [x, z] = en(e, 0.3 + i * 0.45); const m = malla(new THREE.CylinderGeometry(0.17, 0.13, 0.28, 10), barro); m.position.set(e[0] > 0 ? x : x, H + 0.14, i ? z : z - Math.sign(e[1]) * 0.45 + Math.sign(e[1]) * 0.45); m.position.x = e[0] * (A / 2 - 0.3 - i * 0.45); g.add(m);
      const pl = malla(new THREE.SphereGeometry(0.24, 8, 6), verde); pl.position.copy(m.position).setY(H + 0.38); g.add(pl); }
  });
}
registrarDibujo('casa_pueblo', (el, ctx) => crearCasaPueblo3D(el, ctx));
registrarDibujo('casa', (el) => {
  const p = el.props, g = new THREE.Group(), A = p.ancho, F = p.fondo, H = p.alto, h = E.hashTexto(el.id);
  const Hm = p.tejado === 'dos_aguas' ? H : H - 0.06; // (con azotea, los muros acaban bajo la losa: sin caras a la misma altura que parpadeen)
  const matMuros = p.polyHaven
    ? crearMaterialPolyHaven(p.polyHaven, { roughness: 0.86, normalScale: 1.25, fallbackCategoria: 'piedra' })
    : matFoto(p.pared || 'piedra/t07', '#ffffff');
  const muros = malla(asegurarUV2(uvEnMetros(new THREE.BoxGeometry(A, Hm + 0.5, F).translate(0, (Hm - 0.5) / 2, 0), 1.6)), matMuros);
  g.add(muros);
  // zócalo de piedra a media altura de la puerta
  const zocalo = malla(uvEnMetros(new THREE.BoxGeometry(A + 0.08, Math.min(0.9, H * 0.3) + 0.5, F + 0.08).translate(0, (Math.min(0.9, H * 0.3) - 0.5) / 2, 0), 1.2), matFoto('piedra/t05', '#d8d2c8'));
  g.add(zocalo);
  const madera = matFoto('madera/t05', '#ffffff'), piedraClara = matFoto('piedra/t02', '#ffffff');
  if (p.tejado === 'dos_aguas') {
    const t = p.altoTejado || 2, v = 0.35, fz = F / 2 + v;
    const geo = new THREE.BufferGeometry();
    const P = [[-A / 2 - v, 0, -fz], [A / 2 + v, 0, -fz], [A / 2 + v, t, 0], [-A / 2 - v, t, 0], [-A / 2 - v, 0, fz], [A / 2 + v, 0, fz]];
    const caras = [[0, 3, 2], [0, 2, 1], [4, 5, 2], [4, 2, 3], [0, 4, 3], [1, 2, 5]];
    const pos = []; caras.forEach(cara => cara.forEach(i => pos.push(...P[i])));
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const tej = malla(uvEnMetros(geo, 2.2), matFoto(p.cubierta || 'tejados/t01', '#ffffff', { side: THREE.DoubleSide }));
    tej.position.y = H; g.add(tej);
  } else {
    // azotea: losa clara con cornisa y, por debajo, un faldón de tejas de 0,25 m (tejaroz)
    // el suelo de la azotea cambia de una casa a otra (losas de piedra, baldosas, ladrillo); su cara de arriba está en H
    const SUELOS_AZOTEA = ['piedra/t02', 'mlosa/t02', 'msuelo/t03', 'msuelo/t04', 'msuelo/t06', 'mlosa/t04'];
    const suelo = matFoto(SUELOS_AZOTEA[h % SUELOS_AZOTEA.length], '#ffffff');
    const losa = malla(uvEnMetros(new THREE.BoxGeometry(A + 0.2, 0.2, F + 0.2), 1.5), suelo);
    losa.position.y = H - 0.1; g.add(losa);
    const tejaroz = malla(uvEnMetros(new THREE.BoxGeometry(A + 0.5, 0.22, F + 0.5), 1.2), matFoto(p.cubierta || 'tejados/t01', '#ffffff'));
    tejaroz.position.y = H - 0.38; g.add(tejaroz);
    azotea(g, p, h, piedraClara, madera);
  }
  if (H >= 2.4) {
    // fachada (+z local): puerta con dintel de piedra; ventanas con contraventanas en las plantas que quepan
    const pu = malla(uvEnMetros(new THREE.BoxGeometry(1.1, 2.1, 0.12), 1), madera); pu.position.set(-A * 0.2, 1.05, F / 2 + 0.03); g.add(pu);
    const di = malla(uvEnMetros(new THREE.BoxGeometry(1.5, 0.22, 0.2), 1), piedraClara); di.position.set(-A * 0.2, 2.22, F / 2 + 0.05); g.add(di);
    const color = VERDES[h % VERDES.length], hoja = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    const vidrio = new THREE.MeshStandardMaterial({ color: '#1d2228', roughness: 0.3, metalness: 0.1 });
    const barro = new THREE.MeshStandardMaterial({ color: '#8a4a2a', roughness: 0.9 }), verde = new THREE.MeshStandardMaterial({ color: '#3d6a2a', roughness: 0.9 });
    const flor = new THREE.MeshStandardMaterial({ color: ['#c0392b', '#d35a8a', '#e6e6e6', '#e08a1a'][h % 4], roughness: 0.8 });
    for (const [cara, sx, ancho] of [[1, 1, A], [-1, 1, A], [1, 0, F]]) {
      for (let y = 1.3; y + 1.2 < H; y += 2.6) {
        const xs = cara === 1 && sx === 1 ? [A * 0.22] : [-ancho * 0.2, ancho * 0.2];
        for (const x of xs) {
          const grupo = new THREE.Group();
          const v = malla(new THREE.BoxGeometry(0.8, 1.0, 0.06), vidrio); grupo.add(v);
          const marco = malla(new THREE.BoxGeometry(1.0, 0.12, 0.18), piedraClara); marco.position.y = -0.56; grupo.add(marco);
          for (const l of [-1, 1]) { const c = malla(new THREE.BoxGeometry(0.42, 1.04, 0.05), hoja); c.position.set(l * 0.66, 0, 0.04); c.rotation.y = l * 0.35; grupo.add(c); }
          if (((h >> (Math.round(x * 3) & 7)) & 1) === 1) { // maceta con flores en el alféizar
            const ma = malla(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 10), barro); ma.position.set(0, -0.38, 0.14); grupo.add(ma);
            const pl = malla(new THREE.SphereGeometry(0.2, 8, 6), verde); pl.position.set(0, -0.2, 0.14); grupo.add(pl);
            const fl = malla(new THREE.SphereGeometry(0.09, 6, 4), flor); fl.position.set(0.06, -0.08, 0.2); grupo.add(fl);
          }
          if (sx === 1) { grupo.position.set(x, y + 0.5, cara * (F / 2 + 0.03)); if (cara === -1) grupo.rotation.y = Math.PI; }
          else { grupo.position.set(A / 2 + 0.03, y + 0.5, x); grupo.rotation.y = Math.PI / 2; }
          g.add(grupo);
        }
      }
    }
  }
  return g;
});
// Cascada real (caída parabólica multicapa, espuma animada, rocas húmedas, poza y bruma),
// Cueva transitable real (bóveda 3D doble pared, estalactitas y antorchas/cristales) y Arco natural de roca
registrarDibujo('cascada', crearCascadaReal);
registrarDibujo('cueva', crearCuevaReal);
registrarDibujo('arco_roca', crearArcoRocaReal);
registrarDibujo('antorcha', crearAntorchaReal);
registrarDibujo('puerta_monumental', crearPuertaMonumentalReal);
registrarDibujo('puente_colgante', crearPuenteColganteReal);
registrarDibujo('hoguera', crearHogueraReal);
registrarDibujo('cristal_magico', crearCristalMagicoReal);
registrarDibujo('fumarola_lava', crearFumarolaLavaReal);
registrarDibujo('ruina', crearRuinaReal);
registrarDibujo('fauna', crearFaunaReal);
// Animales de tierra: manadas vivas (js/animales.js)
registrarDibujo('animales', (el, ctx) => ctx.escena.animales.crear(el, ctx));
registrarDibujo('portal_magico', crearPortalMagicoReal);
registrarDibujo('cofre_tesoro', crearCofreTesoroReal);
registrarDibujo('monolito', crearMonolitoReal);
registrarDibujo('molino', crearMolinoReal);
registrarDibujo('faro', crearFaroMar);
registrarDibujo('barca', crearBarca);
registrarDibujo('vidriera', crearVidriera);
// Plantíos con WeedsJS (huertos, flores, helechos, humedales…)
registrarDibujo('plantio', crearPlantioWeeds);
registrarDibujo('afloramiento', crearAfloramiento);
registrarDibujo('construccion', crearConstruccion);
// ----- Elementos del juego de plataformas, con la estética del decorado -----
// Trampolín: seta grande (sombrero de color tierra con motas claras) o tronco elástico (corteza y testa)
registrarDibujo('trampolin', (el) => {
  const p = el.props, g = new THREE.Group(), r = p.radio || 1.4, h = p.alto || 0.6;
  if (p.forma === 'tronco') {
    const lado = malla(uvEnMetros(new THREE.CylinderGeometry(r, r * 1.05, h, 20, 1, true).translate(0, h / 2, 0), 1), matFoto('madera/t08', '#ffffff'));
    const tapa = malla(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2).translate(0, h, 0), matFoto('madera/t02', '#ffffff'));
    g.add(lado, tapa);
  } else {
    const pie = malla(new THREE.CylinderGeometry(r * 0.32, r * 0.42, h * 0.9, 12).translate(0, h * 0.45, 0), new THREE.MeshStandardMaterial({ color: '#d9cdb4', roughness: 0.9 }));
    const som = malla(new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.32, 1).translate(0, h * 0.75, 0), new THREE.MeshStandardMaterial({ color: '#8a4a2c', roughness: 0.75 }));
    g.add(pie, som);
    const mota = new THREE.MeshStandardMaterial({ color: '#e8dcc4', roughness: 0.9 }), hh = E.hashTexto(el.id);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + (hh % 10) * 0.3, rr = r * (0.35 + ((hh >> k) & 3) * 0.15);
      const m = malla(new THREE.SphereGeometry(r * 0.08, 6, 4).scale(1, 0.4, 1), mota);
      m.position.set(Math.cos(a) * rr, h * 0.75 + 0.32 * r * Math.sqrt(Math.max(0, 1 - (rr / r) ** 2)), Math.sin(a) * rr); g.add(m);
    }
  }
  return g;
});
// Géiser: corro de piedras con agua caliente (o lava y vapor) y un chorro que sale mientras está encendido, con la misma
// fórmula que el juego: encendido si ((t / periodo + fase) mod 1) · periodo < activo
registrarDibujo('geiser', (el, ctx) => {
  const p = el.props, g = new THREE.Group(), r = p.radio || 1.4;
  const pied = materialRoca('oscura');
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, m = malla(geoRocaForma('canto', k % 3), pied); m.scale.setScalar(r * 0.35); m.position.set(Math.cos(a) * r * 1.05, 0.05, Math.sin(a) * r * 1.05); g.add(m); }
  const charco = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2).translate(0, 0.08, 0),
    p.agua === false ? new THREE.MeshStandardMaterial({ color: '#2a0d05', emissive: '#ff5a1f', emissiveIntensity: 1.2, roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: '#7fb8c0', roughness: 0.1, transparent: true, opacity: 0.8 }));
  g.add(charco);
  const chorro = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.8, 1, 16, 1, true).translate(0, 0.5, 0),
    new THREE.MeshStandardMaterial({ color: p.agua === false ? '#d8d0c8' : '#eef6f8', transparent: true, opacity: 0.55, roughness: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  g.add(chorro);
  g.userData.animar = t => {
    const per = p.periodo || 4, fase = ((t / per + (p.fase || 0)) % 1 + 1) % 1, on = fase * per < (p.activo || 2);
    const alto = on ? (p.impulso || 6) * (0.85 + 0.15 * Math.sin(t * 9)) : 0.4 + 0.2 * Math.sin(t * 3);
    chorro.scale.set(1, Math.max(0.05, alto), 1); chorro.material.opacity = on ? 0.6 : 0.25;
  };
  g.userData.animar(0);
  return g;
});
// Tirolina: dos postes de madera con travesaño y el cable de lo alto del primero a props.hasta (en coordenadas del mundo)
registrarDibujo('tirolina', (el, ctx) => {
  const p = el.props, g = new THREE.Group(), madera = matFoto('madera/t08', '#ffffff'), H = p.alto || 4;
  const a = (el.rotY || 0) * DEG, c = Math.cos(a), sn = Math.sin(a);
  const base0 = ctx.baseY + (el.y || 0);
  const local = (x, y, z) => { const dx = x - el.x, dz = z - el.z; return new THREE.Vector3(dx * c - dz * sn, y - base0, dx * sn + dz * c); };
  const poste = (pos, alto) => {
    const m = malla(uvEnMetros(new THREE.CylinderGeometry(0.16, 0.2, alto + 0.6, 8).translate(0, (alto - 0.6) / 2, 0), 1), madera); m.position.copy(pos); g.add(m);
    const tr = malla(new THREE.BoxGeometry(1.2, 0.18, 0.18), madera); tr.position.set(pos.x, pos.y + alto - 0.2, pos.z); g.add(tr);
  };
  const ini = new THREE.Vector3(0, H, 0), fin = local(p.hasta.x, p.hasta.y, p.hasta.z);
  poste(new THREE.Vector3(0, 0, 0), H);
  const sueloFin = E.alturaEn(ctx.esc, p.hasta.x, p.hasta.z) - base0;
  poste(new THREE.Vector3(fin.x, sueloFin, fin.z), fin.y - sueloFin + 0.3);
  const curva = new THREE.QuadraticBezierCurve3(ini, ini.clone().lerp(fin, 0.5).add(new THREE.Vector3(0, -0.4, 0)), fin);
  g.add(malla(new THREE.TubeGeometry(curva, 40, 0.03, 5), new THREE.MeshStandardMaterial({ color: '#3a3a3a', metalness: 0.6, roughness: 0.4 })));
  const polea = malla(new THREE.TorusGeometry(0.18, 0.05, 6, 12), new THREE.MeshStandardMaterial({ color: '#6a5a4a', metalness: 0.5, roughness: 0.5 }));
  polea.position.copy(ini).add(new THREE.Vector3(0, -0.1, 0)); g.add(polea);
  g.userData.sinEscala = true;
  return g;
});
// Viento: ráfagas finas (una sola malla LineSegments por elemento, con recorte por distancia a la cámara)
// que cruzan el volumen en su dirección y con velocidad proporcional a fuerza.
registrarDibujo('viento', (el, ctx) => {
  const p = el.props, g = new THREE.Group();
  g.userData.sinEscala = true;
  if (p.visible === false) return g;

  const esCil = (p.radio || 0) > 0;
  const W = Math.max(0.5, esCil ? p.radio * 2 : (p.ancho || 8));
  const Lr = Math.max(0.5, esCil ? p.radio * 2 : (p.largo || 20));
  const Hh = Math.max(0.5, p.alto || p.altura || 10);
  const fuerza = Math.max(0.5, Number(p.fuerza) || 6);

  // Dirección en ejes locales del elemento (rotado rotY)
  const a = (el.rotY || 0) * DEG, c = Math.cos(a), sn = Math.sin(a);
  const d = Array.isArray(p.direccion) && p.direccion.length >= 3 ? p.direccion : [0, 1, 0];
  const dLen = Math.hypot(d[0], d[1], d[2]) || 1;
  const dnx = d[0] / dLen, dny = d[1] / dLen, dnz = d[2] / dLen;
  const dlx = dnx * c - dnz * sn;
  const dly = dny;
  const dlz = dnx * sn + dnz * c;

  // Vector perpendicular ligero para dar ondulación orgánica a las ráfagas
  let px = -dlz, py = 0, pz = dlx;
  let pLen = Math.hypot(px, py, pz);
  if (pLen < 0.05) { px = 1; py = 0; pz = 0; pLen = 1; }
  px /= pLen; py /= pLen; pz /= pLen;

  const baja = ctx.calidad === 'baja';
  const vol = W * Lr * Hh;
  const n = baja
    ? Math.max(20, Math.min(36, Math.round(vol / 110)))
    : Math.max(40, Math.min(96, Math.round(vol / 45)));

  const rng = E.crearAzar((E.hashTexto(el.id || 'viento') % 99991) + 17);
  const halfW = W * 0.5, halfL = Lr * 0.5, rad = esCil ? p.radio : 0;

  // Precalcular cuerdas exactas dentro de la caja/cilindro para cada ráfaga (sin líneas de salto al volver)
  const pistas = [];
  for (let k = 0; k < n; k++) {
    let rx, ry, rz;
    if (esCil) {
      const ang = rng.next() * Math.PI * 2;
      const rr = Math.sqrt(rng.next()) * rad * 0.96;
      rx = Math.cos(ang) * rr;
      rz = Math.sin(ang) * rr;
    } else {
      rx = (rng.next() - 0.5) * W * 0.96;
      rz = (rng.next() - 0.5) * Lr * 0.96;
    }
    ry = (0.04 + rng.next() * 0.92) * Hh;

    // Intersección de rayo (r + t * dl) con la caja [-halfW, halfW] x [0, Hh] x [-halfL, halfL]
    let tMin = -1e6, tMax = 1e6;
    const clipAxis = (o, dir, lo, hi) => {
      if (Math.abs(dir) < 1e-5) return;
      let t1 = (lo - o) / dir, t2 = (hi - o) / dir;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
    };
    clipAxis(rx, dlx, -halfW, halfW);
    clipAxis(ry, dly, 0, Hh);
    clipAxis(rz, dlz, -halfL, halfL);

    if (esCil) {
      const A = dlx * dlx + dlz * dlz;
      if (A > 1e-6) {
        const B = 2 * (rx * dlx + rz * dlz);
        const C = rx * rx + rz * rz - rad * rad;
        const disc = Math.max(0, B * B - 4 * A * C);
        const sq = Math.sqrt(disc);
        const tc1 = (-B - sq) / (2 * A), tc2 = (-B + sq) / (2 * A);
        if (tc1 > tMin) tMin = tc1;
        if (tc2 < tMax) tMax = tc2;
      }
    }

    const chord = Math.max(0.8, tMax - tMin);
    pistas.push({
      sx: rx + dlx * tMin,
      sy: ry + dly * tMin,
      sz: rz + dlz * tMin,
      chord,
      fase: rng.next(),
      velMul: 0.72 + rng.next() * 0.56,
      largoMul: 0.7 + rng.next() * 0.65,
      ondaFase: rng.next() * Math.PI * 2
    });
  }

  const pos = new Float32Array(n * 6);
  const cols = new Float32Array(n * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

  const bioma = ctx.esc.terreno.bioma;
  const clima = ctx.esc.ambiente && ctx.esc.ambiente.clima;
  const esNieve = bioma === 'nevado' || clima === 'nieve';
  const esPolvo = bioma === 'desierto' || bioma === 'volcanico';
  const cCabeza = new THREE.Color(esNieve ? '#ffffff' : (esPolvo ? '#f5e6c8' : '#eef7fd'));
  const cCola = new THREE.Color(esNieve ? '#c4e3f7' : (esPolvo ? '#d4bc92' : '#bddbf0'));

  const matLin = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: esNieve ? 0.78 : 0.66,
    depthWrite: false
  });
  const lineas = new THREE.LineSegments(geo, matLin);
  lineas.frustumCulled = false;
  lineas.renderOrder = 3;
  g.add(lineas);

  const velBase = 2.6 + Math.sqrt(fuerza) * 3.1;
  const largoBase = Math.min(Math.max(W, Lr, Hh) * 0.35, 1.35 + Math.sqrt(fuerza) * 0.52);
  const centroY = ctx.baseY + Hh * 0.5;
  const radioVol = Math.hypot(halfW, Hh * 0.5, halfL);
  const maxDist = radioVol + (baja ? 65 : 130);
  const maxDist2 = maxDist * maxDist;

  g.userData.animar = (t, _dt, camara) => {
    if (camara) {
      const dx = camara.position.x - el.x;
      const dy = camara.position.y - centroY;
      const dz = camara.position.z - el.z;
      if (dx * dx + dy * dy + dz * dz > maxDist2) {
        lineas.visible = false;
        return;
      }
    }
    lineas.visible = true;
    for (let k = 0; k < n; k++) {
      const s = pistas[k];
      const seg = Math.min(s.chord * 0.45, largoBase * s.largoMul);
      const u = ((t * velBase * s.velMul + s.fase * s.chord) % s.chord + s.chord) % s.chord;
      const uTail = Math.max(0, u - seg);
      const fadeIn = Math.min(1, u / Math.max(0.2, seg));
      const fadeOut = Math.min(1, (s.chord - u) / Math.max(0.2, seg * 0.85));
      const br = 0.52 + 0.48 * fadeIn * fadeOut;

      const ondH = Math.sin(t * 3.2 + s.ondaFase) * 0.14;
      const ondT = Math.sin(t * 3.2 + s.ondaFase - 0.6) * 0.14;

      const o = k * 6;
      // Cola
      pos[o] = s.sx + dlx * uTail + px * ondT;
      pos[o + 1] = s.sy + dly * uTail + py * ondT;
      pos[o + 2] = s.sz + dlz * uTail + pz * ondT;
      // Cabeza
      pos[o + 3] = s.sx + dlx * u + px * ondH;
      pos[o + 4] = s.sy + dly * u + py * ondH;
      pos[o + 5] = s.sz + dlz * u + pz * ondH;

      const brCola = br * 0.62;
      cols[o] = cCola.r * brCola; cols[o + 1] = cCola.g * brCola; cols[o + 2] = cCola.b * brCola;
      cols[o + 3] = cCabeza.r * br; cols[o + 4] = cCabeza.g * br; cols[o + 5] = cCabeza.b * br;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
  g.userData.animar(0);
  return g;
});
// Potenciador: un objeto con la estética del decorado que flota y gira: pluma (doble salto), botas de cuero
// (velocidad), brújula de latón (imán) o cometa de tela (planeador)
registrarDibujo('potenciador', (el) => {
  const p = el.props, g = new THREE.Group(), o = new THREE.Group();
  const cuero = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.7 }), laton = new THREE.MeshStandardMaterial({ color: '#b08d3c', metalness: 0.8, roughness: 0.35 });
  if (p.tipo === 'doble_salto') {
    const pluma = malla(new THREE.SphereGeometry(0.5, 12, 8).scale(0.25, 1, 0.05), new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.8, side: THREE.DoubleSide }));
    const canon = malla(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 5), new THREE.MeshStandardMaterial({ color: '#cfc4b0' }));
    pluma.rotation.z = 0.4; canon.rotation.z = 0.4; o.add(pluma, canon);
  } else if (p.tipo === 'velocidad') {
    for (const x of [-0.18, 0.18]) {
      const caña = malla(new THREE.BoxGeometry(0.22, 0.45, 0.24), cuero); caña.position.set(x, 0.22, -0.06);
      const pie = malla(new THREE.BoxGeometry(0.22, 0.14, 0.44), cuero); pie.position.set(x, 0.02, 0.04);
      o.add(caña, pie);
    }
  } else if (p.tipo === 'iman') {
    const caja = malla(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 24), laton); caja.rotation.x = Math.PI / 2; o.add(caja);
    const esfera = malla(new THREE.CircleGeometry(0.3, 24), new THREE.MeshStandardMaterial({ color: '#efe6d0', roughness: 0.6 })); esfera.position.z = 0.051; o.add(esfera);
    const aguja = malla(new THREE.ConeGeometry(0.04, 0.5, 4), new THREE.MeshStandardMaterial({ color: '#8a2a1a' })); aguja.position.z = 0.06; o.add(aguja);
  } else { // planeador: cometa de tela con cruz de madera
    const tela = new THREE.BufferGeometry();
    tela.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.6, 0, -0.4, 0, 0, 0, -0.7, 0, 0, 0.6, 0, 0, -0.7, 0, 0.4, 0, 0], 3)); tela.computeVertexNormals();
    o.add(malla(tela, new THREE.MeshStandardMaterial({ color: '#b5653a', roughness: 0.9, side: THREE.DoubleSide })));
    const vara = new THREE.MeshStandardMaterial({ color: '#8a6a44' });
    const v1 = malla(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 4), vara); v1.position.y = -0.05; o.add(v1);
    const v2 = malla(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 4), vara); v2.rotation.z = Math.PI / 2; o.add(v2);
  }
  o.userData.girar = true; o.position.y = 0.2;
  const brillo = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 10), new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.12, depthWrite: false }));
  g.add(o, brillo);
  return g;
});
// Accesos a los tejados. Escalera de piedra: peldaños macizos (ancho × largo, sube alto hacia +z local), con la foto de la
// piedra; para chocar es una rampa. Escalera de mano: dos largueros y travesaños de madera apoyados en la fachada (el pie
// en el elemento, mirando a +z local, hacia el que sube). Andamio: postes y tablones a las alturas de props.niveles.
registrarDibujo('escalera', (el) => {
  const p = el.props, g = new THREE.Group(), n = Math.max(3, Math.round(p.alto / 0.2)), mat = matFoto(p.textura || 'piedra/t05', '#ffffff');
  for (let k = 0; k < n; k++) {
    const h = p.alto * (k + 1) / n, z0 = -p.largo / 2 + p.largo * k / n, prof = p.largo - p.largo * k / n;
    const m = malla(uvEnMetros(new THREE.BoxGeometry(p.ancho, p.alto / n, prof), 1), mat);
    m.position.set(0, h - p.alto / n / 2, z0 + prof / 2); g.add(m);
  }
  return g;
});
registrarDibujo('escalera_mano', (el) => {
  const p = el.props, g = new THREE.Group(), madera = matFoto('madera/t03', '#ffffff'), incl = 0.25; // apoyada, algo inclinada
  const largo = p.alto / Math.cos(incl);
  for (const x of [-p.ancho / 2, p.ancho / 2]) { const l = malla(uvEnMetros(new THREE.BoxGeometry(0.07, largo, 0.07), 1), madera); l.position.set(x, largo / 2, 0); g.add(l); }
  for (let y = 0.3; y < largo - 0.1; y += 0.3) { const t = malla(new THREE.CylinderGeometry(0.025, 0.025, p.ancho, 6), madera); t.rotation.z = Math.PI / 2; t.position.set(0, y, 0); g.add(t); }
  // (x, z) del elemento = pie de la fachada: la punta se apoya ahí arriba y el pie queda separado hacia +z (el que sube)
  g.rotation.x = -incl; g.position.z = p.alto * Math.tan(incl);
  return g;
});
registrarDibujo('andamio', (el) => {
  const p = el.props, g = new THREE.Group(), madera = matFoto('madera/t08', '#ffffff'), tabla = matFoto('madera/t01', '#ffffff');
  const top = Math.max(...p.niveles) + 0.9;
  for (const x of [-p.ancho / 2, p.ancho / 2]) for (const z of [-p.fondo / 2, p.fondo / 2]) { const m = malla(new THREE.CylinderGeometry(0.06, 0.07, top, 6), madera); m.position.set(x, top / 2, z); g.add(m); }
  for (const h of p.niveles) {
    const t = malla(uvEnMetros(new THREE.BoxGeometry(p.ancho, p.grosor, p.fondo), 1), tabla); t.position.y = h - p.grosor / 2; g.add(t);
    const b = malla(new THREE.BoxGeometry(p.ancho, 0.06, 0.06), madera); b.position.set(0, h + 0.8, p.fondo / 2); g.add(b); // barandilla
  }
  return g;
});
registrarDibujo('solar', () => new THREE.Group());
// Entrada apilada (cajas, barriles, pacas, carro con toldo, porche, pozo, muro de huerto, balcón): cada pieza ocupa su caja
// (ancho × fondo, del suelo a su alto) y lo de arriba está justo a esa altura, que es por donde se pisa
const MAT_AP = {};
const matAp = (k, o) => MAT_AP[k] || (MAT_AP[k] = new THREE.MeshStandardMaterial(o));
registrarDibujo('apilado', (el, ctx) => {
  const g = new THREE.Group(), r = (el.rotY || 0) * DEG, c = Math.cos(r), sn = Math.sin(r);
  const madera = matFoto('madera/t03', '#ffffff'), tablas = matFoto('madera/t08', '#ffffff'), piedra = matFoto('piedra/t05', '#ffffff'), hierro = matAp('hierro', { color: '#33302c', metalness: 0.6, roughness: 0.5 });
  const caja = (w, h, d, m, x, y, z) => { const b = malla(uvEnMetros(new THREE.BoxGeometry(w, h, d), 1), m); b.position.set(x, y, z); return b; };
  const TELAS = ['#b5653a', '#e8e2d4', '#5a6e7a', '#a83a3a', '#6a8a4a'];
  el.props.piezas.forEach((q, k) => {
    const dx = q.x - el.x, dz = q.z - el.z, p = new THREE.Group();
    p.position.set(dx * c - dz * sn, 0, dx * sn + dz * c);
    const W = q.ancho, F = q.fondo, H = q.alto, h = E.hashTexto(el.id + k);
    switch (q.aspecto) {
      case 'caja': { // cajas de madera apiladas hasta la altura
        const n = Math.max(1, Math.round(H / 0.75)), hh = H / n;
        for (let i = 0; i < n; i++) { const b = caja(W - (i % 2) * 0.08, hh - 0.02, F - (i % 2) * 0.08, i % 2 ? madera : tablas, 0, hh * (i + 0.5), 0); b.rotation.y = (i % 2 ? 0.04 : -0.03); p.add(b);
          for (const sz of [-1, 1]) p.add(caja(W + 0.02, 0.06, 0.05, hierro, 0, hh * (i + 0.5), sz * (F / 2 - 0.02))); }
        break;
      }
      case 'barril': { // barriles de pie, con aros, que llenan la pieza; encima, una tapa de tablas a la altura
        const nx = Math.max(1, Math.round(W / 0.75)), nz = Math.max(1, Math.round(F / 0.75)), rr = Math.min(W / nx, F / nz) / 2 - 0.02;
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W / 2 + (i + 0.5) * W / nx, z = -F / 2 + (j + 0.5) * F / nz;
          const b = malla(new THREE.CylinderGeometry(rr * 0.92, rr * 0.92, H - 0.06, 12), madera); b.position.set(x, (H - 0.06) / 2, z); p.add(b);
          for (const y of [0.2, 0.5, 0.8]) { const a = malla(new THREE.TorusGeometry(rr * 0.95, 0.025, 4, 14), hierro, false); a.rotation.x = Math.PI / 2; a.position.set(x, (H - 0.06) * y, z); p.add(a); } }
        p.add(caja(W, 0.06, F, tablas, 0, H - 0.03, 0)); break;
      }
      case 'paca': { const paja = matAp('paja', { color: '#d6b45a', roughness: 1 }), n = Math.max(1, Math.round(H / 0.5)), hh = H / n;
        for (let i = 0; i < n; i++) { p.add(caja(W, hh - 0.02, F, paja, (i % 2 ? 0.05 : -0.05), hh * (i + 0.5), 0));
          for (const sx of [-0.25, 0.25]) p.add(caja(0.03, hh, F + 0.02, matAp('cuerdaPaja', { color: '#8a6a3a' }), sx * W, hh * (i + 0.5), 0)); }
        break;
      }
      case 'carro': { // plataforma del carro a la altura, ruedas y varas
        p.add(caja(W, 0.12, F, tablas, 0, H - 0.06, 0));
        for (const sx of [-1, 1]) p.add(caja(0.08, 0.35, F, madera, sx * (W / 2 - 0.04), H + 0.12, 0));
        for (const sx of [-1, 1]) for (const sz of [-0.3, 0.3]) { const rd = malla(new THREE.CylinderGeometry(H * 0.45, H * 0.45, 0.1, 16), madera); rd.rotation.z = Math.PI / 2; rd.position.set(sx * (W / 2 + 0.06), H * 0.45, sz * F); p.add(rd); }
        for (const sx of [-0.3, 0.3]) { const v = caja(0.08, 0.08, 1.8, madera, sx * W, H * 0.55, -F / 2 - 0.8); v.rotation.x = -0.25; p.add(v); }
        break;
      }
      case 'toldo': case 'tejadillo': { // tejadillo (de tejas) o toldo (de tela) sobre cuatro palos, plano por arriba
        const techo = q.aspecto === 'toldo' ? matAp('tela' + (h % 5), { color: TELAS[h % 5], roughness: 0.95 }) : matFoto('tejados/t01', '#ffffff');
        p.add(caja(W, 0.12, F, techo, 0, H - 0.06, 0));
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const po = malla(new THREE.CylinderGeometry(0.06, 0.07, H - 0.12, 6), madera); po.position.set(sx * (W / 2 - 0.12), (H - 0.12) / 2, sz * (F / 2 - 0.12)); p.add(po); }
        if (q.aspecto === 'toldo') for (let i = 0; i < 6; i++) p.add(caja(W / 6 - 0.01, 0.25, 0.02, matAp('tela' + ((h + i) % 5), { color: TELAS[(h + i) % 5], roughness: 0.95 }), -W / 2 + (i + 0.5) * W / 6, H - 0.24, -F / 2));
        break;
      }
      case 'brocal': { // pozo: brocal de piedra a la altura, con agua dentro
        const b = malla(uvEnMetros(new THREE.CylinderGeometry(Math.min(W, F) / 2, Math.min(W, F) / 2 + 0.05, H, 14), 1), piedra); b.position.y = H / 2; p.add(b);
        const ag = new THREE.Mesh(new THREE.CircleGeometry(Math.min(W, F) / 2 - 0.15, 14).rotateX(-Math.PI / 2), matAp('aguaPozo', { color: '#1e2a2e', roughness: 0.1 })); ag.position.y = H + 0.01; p.add(ag);
        break;
      }
      case 'muro': p.add(caja(W, H, F, matFoto('piedra/t01', '#e6e0d6'), 0, H / 2, 0)); p.add(caja(W + 0.1, 0.1, F + 0.1, piedra, 0, H - 0.05, 0)); break;
      case 'peldano': p.add(caja(W, H, F, piedra, 0, H / 2, 0)); break;
      case 'balcon': { // balcón de madera pegado a la fachada, con barandilla por fuera y ménsulas
        p.add(caja(W, 0.12, F, tablas, 0, H - 0.06, 0));
        for (const sx of [-1, 1]) { const m = caja(0.1, 0.5, F * 0.8, madera, sx * (W / 2 - 0.2), H - 0.35, 0); m.rotation.x = 0.4; p.add(m); }
        const deLado = el.props.lado === 'costado'; // de costado se sube de lado (eje x): las barandillas, delante y detrás
        for (const sx of [-1, 1]) {
          if (deLado) { p.add(caja(W, 0.06, 0.06, madera, 0, H + 0.9, sx * (F / 2 - 0.03))); for (let i = 0; i <= 4; i++) p.add(caja(0.05, 0.9, 0.05, madera, -W / 2 + i * W / 4, H + 0.45, sx * (F / 2 - 0.03))); }
          else { p.add(caja(0.06, 0.06, F, madera, sx * (W / 2 - 0.03), H + 0.9, 0)); for (let i = 0; i <= 3; i++) p.add(caja(0.05, 0.9, 0.05, madera, sx * (W / 2 - 0.03), H + 0.45, -F / 2 + i * F / 3)); }
        }
        break;
      }
      default: p.add(caja(W, H, F, madera, 0, H / 2, 0));
    }
    g.add(p);
  });
  return g;
});
// Peligros y enemigos (mundo pequeño): se mueven con Escenario.estadoPeligro(el, t), la misma función que usa el juego
const MAT_PE = {};
const matPe = (k, o) => MAT_PE[k] || (MAT_PE[k] = new THREE.MeshStandardMaterial(o));
const COLOR_BICHO = { escarabajo: ['#2f4a2a', '#7a9a3a'], erizo: ['#6a4a2c', '#3a2a1a'], escorpion: ['#b8874a', '#6a4a24'], escarabajo_hielo: ['#7ab0d0', '#e8f4ff'], salamandra: ['#3a1a14', '#ff6a1a'], pez: ['#3d6e8c', '#e0553a'] };
// Pez que patrulla bajo el agua (aspecto 'pez' de un peligro 'patrulla'): cuerpo alargado hacia +z, cola y aletas
function pez(p) {
  const g = new THREE.Group(), [c1, c2] = COLOR_BICHO.pez, R = p.radio, H = p.alto;
  const cuerpo = matPe('pez1', { color: c1, roughness: 0.3, metalness: 0.35 }), aleta = matPe('pez2', { color: c2, roughness: 0.55, side: THREE.DoubleSide });
  const b = malla(new THREE.SphereGeometry(1, 18, 12), cuerpo); b.scale.set(R * 0.42, H * 0.42, R * 1.05); b.position.y = H * 0.5; g.add(b);
  const vientre = malla(new THREE.SphereGeometry(1, 14, 8), aleta); vientre.scale.set(R * 0.36, H * 0.26, R * 0.8); vientre.position.set(0, H * 0.36, R * 0.12); g.add(vientre);
  const cola = malla(new THREE.ConeGeometry(H * 0.42, R * 0.75, 4), aleta); cola.rotation.x = Math.PI / 2; cola.scale.set(0.22, 1, 1); cola.position.set(0, H * 0.5, -R * 1.25); g.add(cola);
  const dorsal = malla(new THREE.ConeGeometry(R * 0.32, H * 0.42, 4), aleta); dorsal.scale.set(0.2, 1, 1); dorsal.position.set(0, H * 0.95, -R * 0.1); g.add(dorsal);
  for (const sx of [-1, 1]) {
    const o = malla(new THREE.SphereGeometry(R * 0.11, 8, 6), matPe('ojoPez', { color: '#f4f0d8', roughness: 0.2 })); o.position.set(sx * R * 0.3, H * 0.62, R * 0.72); g.add(o);
    const n = malla(new THREE.SphereGeometry(R * 0.06, 8, 6), matPe('ojo', { color: '#111111', roughness: 0.2 })); n.position.set(sx * R * 0.37, H * 0.63, R * 0.78); g.add(n);
    const lat = malla(new THREE.ConeGeometry(R * 0.2, R * 0.45, 4), aleta); lat.scale.set(1, 1, 0.2); lat.rotation.set(0.6, 0, sx * 1.9); lat.position.set(sx * R * 0.42, H * 0.38, R * 0.25); g.add(lat);
  }
  g.userData.cola = cola;
  return g;
}
function bicho(p) {
  if (p.aspecto === 'pez') return pez(p);
  const g = new THREE.Group(), [c1, c2] = COLOR_BICHO[p.aspecto] || COLOR_BICHO.escarabajo, R = p.radio, H = p.alto;
  const cuerpo = matPe('b1' + c1, { color: c1, roughness: 0.35, metalness: 0.15 }), detalle = matPe('b2' + c2, { color: c2, roughness: 0.6, emissive: p.aspecto === 'salamandra' ? c2 : '#000000', emissiveIntensity: p.aspecto === 'salamandra' ? 0.8 : 0 });
  const b = malla(new THREE.SphereGeometry(1, 16, 10), cuerpo); b.scale.set(R * 0.85, H * 0.42, R); b.position.y = H * 0.45; g.add(b);
  const cab = malla(new THREE.SphereGeometry(1, 12, 8), detalle); cab.scale.set(R * 0.45, H * 0.28, R * 0.4); cab.position.set(0, H * 0.42, R * 0.95); g.add(cab);
  for (const sx of [-1, 1]) { const o = malla(new THREE.SphereGeometry(R * 0.09, 8, 6), matPe('ojo', { color: '#111111', roughness: 0.2 })); o.position.set(sx * R * 0.2, H * 0.5, R * 1.25); g.add(o); }
  if (p.aspecto === 'erizo') for (let k = 0; k < 40; k++) { const u = Math.acos(1 - 1.4 * ((k + 0.5) / 40)), v = k * 2.4; const c = malla(new THREE.ConeGeometry(R * 0.07, R * 0.45, 5), detalle, false);
    const d = new THREE.Vector3(Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v) * 0.9 - 0.1).normalize(); c.position.set(d.x * R * 0.85, H * 0.45 + d.y * H * 0.42, d.z * R); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(c); }
  else for (let k = 0; k < 6; k++) { const sx = k % 2 ? 1 : -1, z = (Math.floor(k / 2) - 1) * R * 0.55; const l = malla(new THREE.CylinderGeometry(R * 0.05, R * 0.04, R * 0.9, 5), detalle, false); l.position.set(sx * R * 0.95, H * 0.22, z); l.rotation.z = sx * 1.1; g.add(l); }
  if (p.aspecto === 'escorpion') { let y = H * 0.55, z = -R * 0.9; for (let k = 0; k < 5; k++) { const sg = malla(new THREE.SphereGeometry(R * (0.22 - k * 0.02), 8, 6), cuerpo); y += H * 0.16; z -= R * (k < 3 ? 0.22 : -0.1); sg.position.set(0, y, z); g.add(sg); }
    for (const sx of [-1, 1]) { const pz = malla(new THREE.SphereGeometry(1, 8, 6), detalle); pz.scale.set(R * 0.22, R * 0.12, R * 0.32); pz.position.set(sx * R * 0.55, H * 0.35, R * 1.45); g.add(pz); } }
  return g;
}
function bolaRodante(p) {
  const R = p.radio;
  if (p.aspecto === 'roca' || p.aspecto === 'roca_lava') { const m = malla(geoRocaForma('canto', 1), p.aspecto === 'roca_lava' ? matPe('lava', { color: '#2a2220', roughness: 0.9, emissive: '#ff4a10', emissiveIntensity: 0.08 }) : materialRoca('granito')); m.scale.setScalar(R * 1.1); return m; }
  if (p.aspecto === 'bola_nieve') return malla(new THREE.IcosahedronGeometry(R, 2), matPe('nieve', { color: '#f4f8ff', roughness: 0.85 }));
  if (p.aspecto === 'rodadora') return new THREE.Mesh(new THREE.IcosahedronGeometry(R, 2), matPe('rodadora', { color: '#9a7a4a', wireframe: true }));
  const g = new THREE.Group(), cuerpo = malla(new THREE.SphereGeometry(R * 0.8, 14, 10), matPe('castana', { color: '#7a9a3a', roughness: 0.7 })); g.add(cuerpo);
  for (let k = 0; k < 60; k++) { const u = Math.acos(1 - 2 * (k + 0.5) / 60), v = k * 2.4, d = new THREE.Vector3(Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v)); const c = malla(new THREE.ConeGeometry(R * 0.06, R * 0.4, 4), matPe('puas', { color: '#a8b84a' }), false); c.position.copy(d).multiplyScalar(R * 0.85); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.add(c); }
  return g;
}
const COLOR_PINCHO = { madera: '#8a6a44', cactus: '#5a7a3a', hielo: '#bfe4ff', obsidiana: '#1d1a24' };
// ---------------------------------------------------------------------------
// Troncos de verdad: trozos del tronco escaneado glb/naturaleza/tronco.glb (2,5 m, de pie en Y) cortados a la medida
// (js/troncos.mjs), con la corteza del modelo y, en los cortes, anillos de crecimiento. Aspectos: 'tronco' (madera),
// 'tronco_helado' (escarcha, nieve encima) y 'tronco_ardiente' (brasas). piezaTronco() devuelve un grupo a lo largo de
// su Y local, centrado; mientras se carga el modelo se ve un cilindro sencillo.
// ---------------------------------------------------------------------------
export const RUTA_TRONCO = 'glb/naturaleza/tronco.glb';
const TRONCO = { malla: null, yMin: 0, yMax: 2.5, corteza: null, cortes: new Map(), mats: {} };
function texAnillos() {
  if (TRONCO.texAnillos) return TRONCO.texAnillos;
  if (typeof document === 'undefined') return null;
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'), img = g.createImageData(n, n), d = img.data;
  const ruido = (a, r) => Math.sin(a * 3 + r * 7) * 0.5 + Math.sin(a * 7 - r * 13) * 0.3 + Math.sin(a * 13 + r * 3) * 0.2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x - n / 2) / (n / 2), dy = (y - n / 2) / (n / 2), r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const rr = r + ruido(a, r) * 0.012 + Math.sin(a * 2) * 0.01;
    const anillo = 0.5 + 0.5 * Math.cos(rr * 64 + Math.sin(rr * 9) * 1.5);
    let c = [196, 160, 112]; // albura clara
    const k = 0.78 + 0.22 * Math.pow(anillo, 3);
    c = c.map(v => v * k);
    if (r < 0.06) c = c.map(v => v * 0.75); // médula
    const grieta = Math.abs(Math.sin(a * 2.5 + 0.7)) < 0.03 && r > 0.25 && r < 0.85; // grietas radiales
    if (grieta) c = c.map(v => v * 0.45);
    const borde = r > 0.9 ? Math.min(1, (r - 0.9) / 0.08) : 0; // la corteza en el borde
    c = c.map((v, i) => v * (1 - borde) + [70, 48, 32][i] * borde);
    const o = (y * n + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (TRONCO.texAnillos = t);
}
// nieve en las caras de arriba (en coordenadas del mundo: el tronco puede girar) y un poco de escarcha
function conNieveArriba(m, cuanta) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vNorMundoT;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vNorMundoT = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'varying vec3 vNorMundoT;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float nieve = smoothstep(0.25, 0.7, vNorMundoT.y) * ${cuanta.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 1.0), nieve); }`);
  };
  m.customProgramCacheKey = () => 'tronco-nieve-' + cuanta;
  return m;
}
function matsTronco(aspecto) {
  const a = aspecto === 'tronco_helado' || aspecto === 'tronco_ardiente' ? aspecto : 'tronco';
  if (TRONCO.mats[a]) return TRONCO.mats[a];
  const base = TRONCO.corteza;
  const corteza = new THREE.MeshStandardMaterial({ map: base.map, roughnessMap: base.metalnessMap || base.roughnessMap || null, metalness: 0, roughness: 1, color: '#ffffff' });
  const corte = new THREE.MeshStandardMaterial({ map: texAnillos(), roughness: 0.9, metalness: 0 });
  if (a === 'tronco_helado') {
    corteza.color.set('#b9cfe0'); corteza.roughness = 0.55; corteza.emissive = new THREE.Color('#1c4561'); corteza.emissiveIntensity = 0.18;
    conNieveArriba(corteza, 0.85);
    corte.color.set('#cfe2ef'); corte.roughness = 0.4;
  } else if (a === 'tronco_ardiente') {
    corteza.color.set('#5a3d2c'); corteza.emissive = new THREE.Color('#ff4a10'); corteza.emissiveMap = base.map; corteza.emissiveIntensity = 0.35;
    corte.color.set('#3a2216'); corte.emissive = new THREE.Color('#ff6a1a'); corte.emissiveMap = corte.map; corte.emissiveIntensity = 0.6;
  }
  return (TRONCO.mats[a] = [corteza, corte]);
}
function geoTrozoTronco(desde, hasta) {
  const k = desde.toFixed(2) + '|' + hasta.toFixed(2);
  if (TRONCO.cortes.has(k)) return TRONCO.cortes.get(k);
  const r = cortarTronco(TRONCO.malla, desde, hasta);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(r.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(r.nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(r.uv, 2));
  for (const gr of r.grupos) geo.addGroup(gr.inicio, gr.cuenta, gr.material);
  geo.computeBoundingSphere();
  const v = { geo, radio: r.radio, largo: r.largo };
  TRONCO.cortes.set(k, v);
  return v;
}
function cargarTronco(ctx) {
  if (TRONCO.promesa) return TRONCO.promesa;
  TRONCO.promesa = ctx.cargarModelo(RUTA_TRONCO).then(res => {
    if (!res) return false;
    let m = null; res.escena.traverse(o => { if (o.isMesh && !m) m = o; });
    if (!m) return false;
    const g = m.geometry.index ? m.geometry : m.geometry;
    TRONCO.malla = { pos: g.attributes.position.array, nor: g.attributes.normal.array, uv: g.attributes.uv.array, idx: g.index ? g.index.array : null };
    g.computeBoundingBox(); TRONCO.yMin = g.boundingBox.min.y; TRONCO.yMax = g.boundingBox.max.y;
    TRONCO.corteza = m.material;
    return true;
  });
  return TRONCO.promesa;
}
// opts: { largo, radio, semilla, aspecto, provisional: material del cilindro mientras carga }
function piezaTronco(ctx, opts) {
  const g = new THREE.Group(), largo = opts.largo, radio = opts.radio;
  const prov = malla(uvEnMetros(new THREE.CylinderGeometry(radio, radio, largo, 12), 1), opts.provisional || mat('#6b4f36'));
  g.add(prov);
  if (!ctx || !ctx.cargarModelo) return g;
  cargarTronco(ctx).then(ok => {
    if (!ok) return;
    // el grosor del modelo (~0,14 m) se escala al radio pedido; el largo sale del corte (o se estira si no cabe)
    const r0 = 0.14, s = radio / r0, total = TRONCO.yMax - TRONCO.yMin - 0.04;
    const Lm = Math.min(total, Math.max(0.1, largo / s));
    const [a, b] = elegirTramo(TRONCO.yMin, TRONCO.yMax, Lm, opts.semilla || 1);
    const t = geoTrozoTronco(a, b);
    const m = malla(t.geo, matsTronco(opts.aspecto));
    m.scale.set(s, largo / t.largo, s);
    g.remove(prov); g.add(m);
  });
  return g;
}

registrarDibujo('peligro', (el, ctx) => {
  const p = el.props, g = new THREE.Group(), y0 = ctx.baseY, rel = (x, y, z) => new THREE.Vector3(x - el.x, y - y0, z - el.z);
  if (p.clase === 'patrulla' && p.criatura) { // modelo con esqueleto (js/criaturas.js); un juego lo lleva con userData.estado
    const cr = crearCriatura(ctx, p); g.add(cr); g.userData.criatura = cr.userData.criatura;
    g.userData.animar = (t, dt) => {
      let e = g.userData.estado;
      if (!e) { const q = E.estadoPeligro(el, t); e = { x: q.x, y: q.y - p.alto / 2 + (p.vuelo || 0), z: q.z, dir: q.giro ? -1 : 1, anim: p.vuelo ? 'volar' : 'andar', vel: p.vel || 2 }; }
      cr.position.copy(rel(e.x, e.y, e.z)); cr.userData.criatura.poner(e, dt || 0.016);
      if (e.sueloSombra != null) cr.userData.criatura.sombra.position.y = e.sueloSombra - e.y + 0.05; // la sombra se queda en el suelo
    };
  } else if (p.clase === 'patrulla') {
    const b = bicho(p); g.add(b);
    const ang = Math.atan2(p.movimiento.eje[0], p.movimiento.eje[2]);
    const cola = b.userData.cola;
    g.userData.animar = t => {
      const e = E.estadoPeligro(el, t); b.position.copy(rel(e.x, e.y - p.alto / 2, e.z)); b.rotation.y = ang + e.giro;
      if (cola) { cola.rotation.y = Math.sin(t * 11) * 0.45; b.position.y += Math.sin(t * 2.3) * 0.12; } // el pez nada: cola y vaivén
      else b.position.y += Math.abs(Math.sin(t * 9)) * 0.04;
    };
  } else if (p.clase === 'rodante') {
    const A = p.puntos[0], Z = p.puntos[p.puntos.length - 1], dir = new THREE.Vector3(Z.x - A.x, 0, Z.z - A.z).normalize(), eje = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    let b;
    if (p.ancho) { // tronco de lado a lado (props.ancho), que rueda sobre su eje
      b = new THREE.Group();
      const mt = p.aspecto === 'tronco_helado' ? matPe('troncoHielo', { color: '#cfe4f4', roughness: 0.35 }) : p.aspecto === 'tronco_ardiente' ? matPe('troncoArde', { color: '#2a1a12', roughness: 0.9, emissive: '#ff5a10', emissiveIntensity: 0.25 }) : matFoto('madera/t08', '#ffffff');
      const t = piezaTronco(ctx, { largo: p.ancho, radio: p.radio, semilla: (p.semilla || 0) + Math.round(Math.abs(el.x * 7 + el.z * 13)), aspecto: p.aspecto, provisional: mt });
      t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), eje); b.add(t);
    } else b = bolaRodante(p);
    g.add(b);
    g.userData.animar = t => { const e = E.estadoPeligro(el, t); b.visible = e.visible; if (!e.visible) return; b.position.copy(rel(e.x, e.y, e.z)); b.quaternion.setFromAxisAngle(eje, e.giro); };
  } else if (p.clase === 'pinchos') {
    const pin = new THREE.Group(), col = COLOR_PINCHO[p.aspecto] || COLOR_PINCHO.madera, mt = matPe('pin' + col, { color: col, roughness: p.aspecto === 'hielo' ? 0.15 : 0.6, metalness: p.aspecto === 'obsidiana' ? 0.3 : 0, transparent: p.aspecto === 'hielo', opacity: p.aspecto === 'hielo' ? 0.85 : 1 });
    const nx = Math.max(2, Math.round(p.ancho / 0.35)), nz = Math.max(2, Math.round(p.fondo / 0.35));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const c = malla(new THREE.ConeGeometry(0.13, p.alto * (0.8 + ((i * 7 + j * 3) % 5) * 0.08), 5), mt); c.position.set(-p.ancho / 2 + (i + 0.5) * p.ancho / nx, p.alto / 2, -p.fondo / 2 + (j + 0.5) * p.fondo / nz); pin.add(c); }
    const base = malla(new THREE.BoxGeometry(p.ancho + 0.2, 0.08, p.fondo + 0.2), matPe('basePin', { color: '#3a332c', roughness: 0.9 })); base.position.y = 0.02; g.add(base, pin);
    if (p.ciclo) g.userData.animar = t => { const c = p.ciclo, u = ((t / c.periodo + (c.fase || 0)) % 1 + 1) % 1, fuera = u < c.fuera, aviso = !fuera && (1 - u) * c.periodo < 0.35;
      const obj = fuera ? 0 : aviso ? -p.alto * 0.7 : -p.alto * 1.05; pin.position.y += (obj - pin.position.y) * 0.5; };
  } else if (p.clase === 'pendulo') {
    const plano = new THREE.Vector3(p.plano[0], 0, p.plano[2]), piv = rel(p.pivote.x, p.pivote.y, p.pivote.z), madera = matFoto('madera/t08', '#ffffff');
    const pie = piv.clone().addScaledVector(plano, p.poste || 6), altoPoste = piv.y + 0.4;
    const aspPalo = p.aspecto === 'tronco_helado' ? 'tronco_helado' : 'tronco', semPalo = Math.round(Math.abs(el.x * 3 + el.z * 5));
    const poste = piezaTronco(ctx, { largo: altoPoste, radio: 0.24, semilla: semPalo + 1, aspecto: aspPalo, provisional: madera }); poste.position.set(pie.x, altoPoste / 2, pie.z); g.add(poste);
    const viga = piezaTronco(ctx, { largo: (p.poste || 6) + 0.6, radio: 0.17, semilla: semPalo + 2, aspecto: aspPalo, provisional: madera }); viga.position.copy(piv.clone().addScaledVector(plano, (p.poste || 6) / 2)).setY(piv.y + 0.25); viga.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), plano.clone().normalize()); g.add(viga);
    const brazo = new THREE.Group(); brazo.position.copy(piv); g.add(brazo);
    const cuerda = malla(new THREE.CylinderGeometry(0.05, 0.05, p.largo, 6), matPe('cuerda', { color: '#5a4a34' }), false); cuerda.position.y = -p.largo / 2; brazo.add(cuerda);
    const tg = new THREE.Vector3(0, 1, 0).cross(plano).normalize();
    let cabeza;
    if (p.aspecto === 'hacha') { cabeza = malla(new THREE.BoxGeometry(0.12, 1.1, 1.3), matPe('acero', { color: '#8a8f96', metalness: 0.8, roughness: 0.3 })); cabeza.lookAt(plano); }
    else {
      cabeza = piezaTronco(ctx, { largo: 2 * p.radio + 0.2, radio: p.radio, semilla: 11 + Math.round(Math.abs(el.x * 7 + el.z * 13)), aspecto: p.aspecto, provisional: p.aspecto === 'tronco_helado' ? matPe('hielo2', { color: '#d8ecff', roughness: 0.3 }) : madera });
      cabeza.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
    }
    cabeza.position.y = -p.largo; brazo.add(cabeza);
    const ejeGiro = new THREE.Vector3(0, -1, 0).cross(plano).normalize();
    g.userData.animar = t => { const e = E.estadoPeligro(el, t); brazo.quaternion.setFromAxisAngle(ejeGiro, e.giro); };
  } else if (p.clase === 'llamarada') {
    // Boca de fuego: un anillo de piedras con brasas y un chorro de llamas en capas (como las de la hoguera, pero
    // altas y estrechas), con chispas. Medio segundo antes de encenderse avisa: las brasas se avivan y asoman lenguas.
    // anillo de piedras oscuras de verdad (con su foto), pequeñas, ennegrecidas por el fuego
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.3, m = malla(geoRocaForma('canto', k % 3), materialRoca('oscura')); m.scale.set(0.2 + (k % 3) * 0.05, 0.14 + (k % 2) * 0.05, 0.2 + ((k + 1) % 3) * 0.05); m.position.set(Math.cos(a) * p.radio * 0.95, 0.05, Math.sin(a) * p.radio * 0.95); m.rotation.y = a * 2.3; g.add(m); }
    const brasa = new THREE.Mesh(new THREE.CircleGeometry(p.radio * 0.62, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1c0704', roughness: 0.9, emissive: '#ff4a10', emissiveIntensity: 0.5 })); brasa.position.y = 0.05; g.add(brasa);
    const R = p.radio, A = p.alto || 3;
    const capas = [
      { r: 0.85, h: 0.8, col: '#b8260a', op: 0.32, x: 0, z: 0, f: 1.0 },
      { r: 0.66, h: 1.0, col: '#e8551a', op: 0.45, x: 0.16, z: -0.12, f: 1.35 },
      { r: 0.6, h: 0.88, col: '#ff7a22', op: 0.45, x: -0.18, z: 0.14, f: 1.7 },
      { r: 0.42, h: 0.64, col: '#ffb24a', op: 0.6, x: 0.05, z: 0.05, f: 2.0 },
      { r: 0.26, h: 0.44, col: '#ffe8a8', op: 0.8, x: 0, z: 0, f: 2.4 }
    ].map((cL, k) => {
      const geo = new THREE.ConeGeometry(cL.r * R, 1, 7, 4, true).translate(0, 0.5, 0);
      // estrecha la base: el chorro sale de la boca y se abre a media altura
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) { const y = pos.getY(v), e = 0.55 + 0.45 * Math.sin(Math.min(1, y * 1.6) * Math.PI / 2); pos.setX(v, pos.getX(v) * e); pos.setZ(v, pos.getZ(v) * e); }
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cL.col, transparent: true, opacity: cL.op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      m.position.set(cL.x * R, 0.1, cL.z * R); m.scale.set(1, 0.001, 1); m.visible = false; g.add(m);
      return Object.assign(cL, { m, fase: k * 1.9 });
    });
    const nCh = 26, posCh = new Float32Array(nCh * 3), semCh = Array.from({ length: nCh }, (_, k) => [((k * 2.399) % 6.283), 0.6 + ((k * 0.618) % 1) * 0.8, (k * 0.377) % 1]);
    const geoCh = new THREE.BufferGeometry(); geoCh.setAttribute('position', new THREE.BufferAttribute(posCh, 3));
    const chispas = new THREE.Points(geoCh, new THREE.PointsMaterial({ color: '#ffb448', size: 0.13, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    chispas.frustumCulled = false; g.add(chispas);
    let nivel = 0, tPrev = null;
    g.userData.animar = t => {
      const e = E.estadoPeligro(el, t), c = p.ciclo;
      const dt = tPrev == null ? 0.016 : Math.min(0.1, Math.max(0, t - tPrev)); tPrev = t;
      // 0 apagada, ~0,25 aviso (lenguas pequeñas), 1 chorro entero; sube y baja deprisa pero sin saltos
      const f = c ? ((t / c.periodo + (c.fase || 0)) % 1 + 1) % 1 : 0;
      const aviso = !e.activo && c ? THREE.MathUtils.smoothstep(f, 1 - 0.5 / c.periodo, 1) : 0;
      const obj = e.activo ? 1 : aviso * 0.22;
      nivel += (obj - nivel) * Math.min(1, dt * (obj > nivel ? 16 : 9));
      for (const L of capas) {
        const sY = 0.86 + 0.16 * Math.sin(t * 9 * L.f + L.fase) + 0.08 * Math.cos(t * 19 + L.fase);
        const sXZ = 0.92 + 0.12 * Math.cos(t * 7 * L.f + L.fase);
        L.m.visible = nivel > 0.02;
        L.m.scale.set(sXZ, Math.max(0.001, A * L.h * nivel * sY), sXZ);
        L.m.rotation.y = t * (0.8 + L.f * 0.5) + L.fase;
        L.m.rotation.z = Math.sin(t * 5.3 + L.fase) * 0.06;
      }
      brasa.material.emissiveIntensity = 0.35 + Math.sin(t * 5) * 0.1 + aviso * 0.9 + nivel * 0.8;
      const at = geoCh.attributes.position;
      for (let k = 0; k < nCh; k++) {
        const [ang, vel, off] = semCh[k], u = (t * (0.35 + 1.4 * nivel) * vel + off) % 1, rad = R * (0.15 + u * (0.35 + 0.5 * nivel)), a = ang + t * 1.3 + u * 2.2;
        at.setXYZ(k, Math.cos(a) * rad, 0.15 + u * (0.6 + A * 1.25 * nivel), Math.sin(a) * rad);
      }
      at.needsUpdate = true;
      chispas.material.opacity = 0.35 + 0.6 * Math.max(nivel, aviso);
    };
  }
  if (g.userData.animar) g.userData.animar(ctx.tiempo ? ctx.tiempo() : 0);
  return g;
});
// Adornos (solo se ven): con las fotos de la biblioteca y colores apagados. Los de detalle 2 no se dibujan en calidad baja.
const MAT_AD = {};
const matAd = (k, f) => MAT_AD[k] || (MAT_AD[k] = f());
registrarDibujo('adorno', (el, ctx) => {
  const p = el.props, g = new THREE.Group();
  if (p.detalle > 1 && ctx.calidad === 'baja') return g;
  const rnd = E.mulberry32(p.semilla || 1), L = p.largo || 4;
  const madera = matFoto('madera/t08', '#ffffff'), tabla = matFoto('madera/t03', '#ffffff'), piedra = matFoto('piedra/t05', '#ffffff');
  const caja = (w, h, d, m, x, y, z, ry) => { const b = malla(uvEnMetros(new THREE.BoxGeometry(w, h, d), 1), m); b.position.set(x, y, z); if (ry) b.rotation.y = ry; g.add(b); return b; };
  const cil = (r1, r2, h, m, x, y, z, seg) => { const c = malla(new THREE.CylinderGeometry(r1, r2, h, seg || 8), m); c.position.set(x, y, z); g.add(c); return c; };
  const roca = (tam, x, y, z, piedraTipo) => { const m = malla(geoRocaForma(formaAzar(rnd), Math.floor(rnd() * 3)), materialRoca(piedraTipo || 'granito')); m.scale.set(tam, tam * (0.5 + rnd() * 0.4), tam * (0.8 + rnd() * 0.4)); m.position.set(x, y, z); m.rotation.y = rnd() * 6.28; g.add(m); return m; };
  switch (p.tipo) {
    case 'valla': { const n = Math.max(2, Math.round(L / 1.6)); for (let k = 0; k <= n; k++) caja(0.12, 1.1, 0.12, madera, -L / 2 + k * L / n, 0.45, 0, (rnd() - 0.5) * 0.1); for (const y of [0.45, 0.85]) caja(L, 0.08, 0.05, tabla, 0, y, 0.07); break; }
    case 'murete': caja(L, 0.8 + rnd() * 0.3, 0.55, piedra, 0, 0.3, 0); break;
    case 'ruina': { const n = Math.max(2, Math.round(L / 1.5)); for (let k = 0; k < n; k++) { const h = 0.6 + rnd() * 2.4; caja(L / n + 0.02, h, 0.7, matFoto('piedra/t01', '#e8e2d8'), -L / 2 + (k + 0.5) * L / n, h / 2 - 0.2, 0); } break; }
    case 'carro': {
      caja(2.2, 0.5, 1.3, tabla, 0, 0.95, 0); caja(2.3, 0.08, 1.4, madera, 0, 0.7, 0);
      for (const sx of [-0.6, 0.6]) for (const sz of [-0.72, 0.72]) { const r = malla(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 14), madera); r.rotation.x = Math.PI / 2; r.position.set(sx, 0.5, sz); g.add(r); }
      for (const sz of [-0.4, 0.4]) caja(1.8, 0.06, 0.06, madera, 1.9, 0.6, sz);
      g.rotation.z = 0; break;
    }
    case 'pozo': {
      const anillo = malla(uvEnMetros(new THREE.CylinderGeometry(0.9, 0.95, 0.9, 16, 1, true).translate(0, 0.35, 0), 1), matFoto('piedra/t06', '#ffffff', { side: THREE.DoubleSide })); g.add(anillo);
      const agua = new THREE.Mesh(new THREE.CircleGeometry(0.85, 16).rotateX(-Math.PI / 2), matAd('aguaPozo', () => new THREE.MeshStandardMaterial({ color: '#1e2a2e', roughness: 0.1 }))); agua.position.y = 0.3; g.add(agua);
      for (const sx of [-0.85, 0.85]) caja(0.12, 2.0, 0.12, madera, sx, 1.0, 0);
      const techo = malla(uvEnMetros(new THREE.BoxGeometry(2.1, 0.08, 1.4), 1), matFoto('tejados/t01', '#ffffff')); techo.position.y = 2.05; g.add(techo);
      const cubo = cil(0.15, 0.12, 0.25, matAd('cubo', () => new THREE.MeshStandardMaterial({ color: '#6a5034', roughness: 0.8 })), 0, 1.2, 0); break;
    }
    case 'farol': {
      cil(0.05, 0.07, 3, matAd('hierro', () => new THREE.MeshStandardMaterial({ color: '#2a2a2a', metalness: 0.6, roughness: 0.5 })), 0, 1.5, 0);
      const luz = caja(0.3, 0.42, 0.3, matAd('farolLuz', () => new THREE.MeshStandardMaterial({ color: '#3a2a10', emissive: '#ffbf6a', emissiveIntensity: 1.4, roughness: 0.6 })), 0, 3.15, 0);
      caja(0.38, 0.06, 0.38, matAd('hierro', () => null), 0, 3.4, 0); luz.castShadow = false; break;
    }
    case 'tendedero': case 'banderines': {
      for (const sx of [-L / 2, L / 2]) caja(0.08, 2.4, 0.08, madera, sx, 1.2, 0);
      const cuerda = caja(L, 0.015, 0.015, matAd('cuerda', () => new THREE.MeshStandardMaterial({ color: '#cfc3a8' })), 0, 2.25, 0); cuerda.castShadow = false;
      const COL = ['#b5653a', '#e8e2d4', '#5a6e7a', '#8a7a4a', '#a85a5a', '#6a7a5a'];
      const n = p.tipo === 'banderines' ? Math.round(L / 0.5) : 4;
      for (let k = 0; k < n; k++) {
        const x = -L / 2 + (k + 0.5) * L / n, c = COL[Math.floor(rnd() * COL.length)];
        const mt = matAd('tela' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide }));
        if (p.tipo === 'banderines') { const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.18, 0, 0, 0.18, 0, 0, 0, -0.35, 0], 3)); tri.computeVertexNormals(); const m = malla(tri, mt); m.position.set(x, 2.24 - Math.sin((k + 0.5) / n * Math.PI) * 0.2, 0); g.add(m); }
        else { const m = malla(new THREE.PlaneGeometry(0.6 + rnd() * 0.4, 0.5 + rnd() * 0.5), mt); m.position.set(x, 1.95, 0); g.add(m); }
      }
      break;
    }
    case 'seta': for (let k = 0; k < 3 + Math.floor(rnd() * 3); k++) {
      const x = (rnd() - 0.5) * 1.2, z = (rnd() - 0.5) * 1.2, s = 0.12 + rnd() * 0.12;
      cil(s * 0.3, s * 0.4, s * 1.2, matAd('pieSeta', () => new THREE.MeshStandardMaterial({ color: '#e0d6c0' })), x, s * 0.6, z, 6);
      const c = malla(new THREE.SphereGeometry(s, 10, 6, 0, 6.29, 0, Math.PI / 2).scale(1, 0.55, 1), matAd('somSeta', () => new THREE.MeshStandardMaterial({ color: '#8a4a2c', roughness: 0.7 }))); c.position.set(x, s * 1.2, z); g.add(c);
    } break;
    case 'tronco': {
      const r = 0.25 + rnd() * 0.15, t = malla(uvEnMetros(new THREE.CylinderGeometry(r, r * 1.1, L, 12, 1, true), 1), madera); t.rotation.z = Math.PI / 2; t.position.y = r * 0.8; g.add(t);
      for (const sx of [-L / 2, L / 2]) { const tapa = malla(new THREE.CircleGeometry(r, 12), matFoto('madera/t02', '#ffffff')); tapa.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; tapa.position.set(sx, r * 0.8, 0); g.add(tapa); }
      break;
    }
    case 'hito': { let y = 0; for (let k = 0; k < 5; k++) { const tam = 0.55 - k * 0.08; const m = roca(tam, (rnd() - 0.5) * 0.08, y + tam * 0.25, (rnd() - 0.5) * 0.08, 'gris'); m.scale.y = tam * 0.45; y += tam * 0.42; } break; }
    case 'cantos': for (let k = 0; k < 5; k++) roca(0.2 + rnd() * 0.45, (rnd() - 0.5) * 2.5, 0.05, (rnd() - 0.5) * 2.5, ctx.esc.terreno.bioma === 'volcanico' ? 'oscura' : ctx.esc.terreno.bioma === 'desierto' ? 'ocre' : 'granito'); break;
    case 'huesos': {
      const hueso = matAd('hueso', () => new THREE.MeshStandardMaterial({ color: '#d9d0bc', roughness: 0.85 }));
      for (let k = 0; k < 4; k++) { const b = cil(0.04, 0.05, 0.5 + rnd() * 0.5, hueso, (rnd() - 0.5) * 1.2, 0.05, (rnd() - 0.5) * 1.2, 5); b.rotation.z = Math.PI / 2; b.rotation.y = rnd() * 6.28; }
      const cr = malla(new THREE.SphereGeometry(0.18, 8, 6).scale(1, 0.8, 1.3), hueso); cr.position.set(0.3, 0.12, 0); g.add(cr); break;
    }
    case 'fumarola': {
      for (let k = 0; k < 4; k++) roca(0.35 + rnd() * 0.4, (rnd() - 0.5) * 1.4, 0.05, (rnd() - 0.5) * 1.4, 'oscura');
      const n = 26, pos = new Float32Array(n * 3), sem = []; for (let k = 0; k < n; k++) sem.push([rnd() - 0.5, rnd(), rnd() - 0.5]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, matAd('humo', () => new THREE.PointsMaterial({ color: '#cfc8c0', size: 0.9, transparent: true, opacity: 0.25, depthWrite: false }))); pts.frustumCulled = false; g.add(pts);
      g.userData.animar = t => { for (let k = 0; k < n; k++) { const f = (t * 0.12 + sem[k][1]) % 1; pos[k * 3] = sem[k][0] * (0.4 + f * 1.6); pos[k * 3 + 1] = 0.3 + f * 4; pos[k * 3 + 2] = sem[k][2] * (0.4 + f * 1.6); } geo.attributes.position.needsUpdate = true; };
      g.userData.animar(0); break;
    }
    case 'cactus': { // el mismo saguaro de los árboles, de 1,6 a 3,2 m
      const m = malla(geoArbol('cactus'), materialCactus()); m.scale.setScalar((1.6 + rnd() * 1.6) / 10); m.rotation.y = rnd() * 6.28; g.add(m);
      break;
    }
  }
  return g;
});
// Zona resbaladiza y casas: la zona solo es un dato para el juego (el suelo ya tiene su material); no se dibuja
registrarDibujo('zona_deslizar', () => new THREE.Group());
registrarDibujo('luz', (el, ctx) => {
  const g = new THREE.Group(), p = el.props;
  const bombilla = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: p.color }));
  bombilla.position.y = 3;
  const poste = malla(new THREE.CylinderGeometry(0.07, 0.1, 3, 8), mat('#333333')); poste.position.y = 1.5;
  const luz = new THREE.PointLight(p.color, p.intensidad, p.alcance, 2); luz.position.y = 3;
  g.add(bombilla, poste, luz); void ctx; return g;
});
registrarDibujo('cartel', (el) => {
  const g = new THREE.Group();
  const poste = malla(new THREE.BoxGeometry(0.25, 2.6, 0.25), mat('#5a3d22')); poste.position.set(0, 1.3, -0.19); // detrás de la tabla: no tapa el texto
  const tabla = malla(new THREE.BoxGeometry(2.6, 1.3, 0.12), [mat(el.props.color), mat(el.props.color), mat(el.props.color), mat(el.props.color),
    new THREE.MeshStandardMaterial({ map: texturaTexto(el.props.texto || '', el.props.color) }), new THREE.MeshStandardMaterial({ map: texturaTexto(el.props.texto || '', el.props.color) })]);
  tabla.position.y = 2.5;
  g.add(poste, tabla); return g;
});
registrarDibujo('camara', (el, ctx) => {
  const g = new THREE.Group();
  if (!ctx.editor) return g;
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.6, 4).rotateX(-Math.PI / 2), mat('#222', { emissive: '#3498db', emissiveIntensity: 0.6 }));
  c.position.y = el.props.altura; c.rotation.x = el.props.inclinacion * DEG;
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, el.props.altura, 4), new THREE.MeshBasicMaterial({ color: '#3498db' })); palo.position.y = el.props.altura / 2;
  g.add(c, palo); return g;
});

// Modelos GLB (importados o de la biblioteca del Creador RPG)
function marcadorFalta(texto) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshStandardMaterial({ color: '#c0392b', wireframe: true }));
  m.position.y = 0.75; g.add(m);
  const et = crearEtiqueta(texto, { alto: 0.8 }); et.position.y = 2.2; g.add(et);
  return g;
}
function dibujarModelo(el, ctx, ruta, altura) {
  const g = new THREE.Group();
  if (!ruta) { g.add(marcadorFalta('Sin modelo')); return g; }
  const temporal = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#888', wireframe: true }));
  temporal.position.y = 0.5; temporal.scale.setScalar(Math.max(1, altura || 2)); g.add(temporal);
  ctx.cargarModelo(ruta).then(res => {
    g.remove(temporal);
    if (!res) { g.add(marcadorFalta('No se pudo cargar')); return; }
    const obj = SkeletonUtils.clone(res.escena);
    // base en y = 0, centrado en x/z y, si se pide, escalado a una altura
    const caja = new THREE.Box3().setFromObject(obj), tam = caja.getSize(new THREE.Vector3());
    const s = altura > 0 && tam.y > 0 ? altura / tam.y : 1;
    obj.scale.multiplyScalar(s);
    const c = caja.getCenter(new THREE.Vector3());
    const col = modeloDeColeccion(ruta); // lo que va bajo tierra o flota (js/colecciones.js)
    const agua = col && col.flota ? Math.max(0, E.aguaEn(ctx.esc, el.x, el.z) - ctx.baseY) : 0;
    obj.position.set(-c.x * s, agua / (el.escala || 1) - (caja.min.y + (col && col.hunde || 0)) * s, -c.z * s);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = el.props.sombras !== false; o.receiveShadow = true; } });
    g.add(obj);
    if (res.animaciones && res.animaciones.length) ctx.animar(obj, res.animaciones);
    ctx.alCambiar();
  });
  return g;
}
// Puentes: el .glb tal cual (cruza a lo largo de su X), estirado al largo y al ancho de la calzada
registrarDibujo('puente', (el, ctx) => {
  const def = E.PUENTES[el.props.modelo] || E.PUENTES.romano;
  const g = new THREE.Group();
  const sx = (el.props.largo || def.vano) / def.vano, sz = (el.props.ancho || def.calzada) / def.calzada;
  const tmp = new THREE.Mesh(new THREE.BoxGeometry(def.vano * sx, def.centro, def.calzada * sz), new THREE.MeshBasicMaterial({ color: '#888', wireframe: true }));
  tmp.position.y = def.centro / 2; g.add(tmp);
  ctx.cargarModelo(def.archivo).then(res => {
    g.remove(tmp);
    if (!res) { g.add(marcadorFalta('No se pudo cargar el puente')); return; }
    const obj = SkeletonUtils.clone(res.escena);
    obj.scale.set(sx, 1, sz);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.add(obj);
    ctx.alCambiar();
  });
  return g;
});
// Edificios de esta app (glb/edificios/) con su altura real: se usa si el elemento no pide otra
export const EDIFICIOS = [
  { ruta: 'glb/edificios/iglesia_granada_moguer.glb', nombre: 'Iglesia de la Granada (Moguer) · torre de 48 m', alto: 48 }
];
registrarDibujo('glb', (el, ctx) => dibujarModelo(el, ctx, el.props.modelo, el.props.alturaObjetivo || (EDIFICIOS.find(e => e.ruta === el.props.modelo) || {}).alto || 0));
registrarDibujo('asset_cc0', (el, ctx) => {
  const g = new THREE.Group();
  g.name = 'asset_cc0_slot_' + el.id;
  g.userData.esAssetCC0 = true;
  const hEst = Math.max(0.6, Number(el.props && el.props.targetHeight) || 1.4);
  const ph = new THREE.Mesh(
    new THREE.BoxGeometry(hEst * 0.7, hEst, hEst * 0.7),
    new THREE.MeshBasicMaterial({ color: '#7ea6c8', wireframe: true, transparent: true, opacity: 0.45 })
  );
  ph.position.y = hEst * 0.5;
  ph.userData.esPlaceholderCC0 = true;
  g.add(ph);
  g.userData.alColocar = () => { if (ctx.escena && ctx.escena._programarSyncAssetsCC0) ctx.escena._programarSyncAssetsCC0(); };
  g.userData.alQuitar = () => { if (ctx.escena && ctx.escena._programarSyncAssetsCC0) ctx.escena._programarSyncAssetsCC0(); };
  if (ctx.escena && ctx.escena._programarSyncAssetsCC0) ctx.escena._programarSyncAssetsCC0();
  return g;
});
registrarDibujo('enemigo', (el, ctx) => {
  const g = dibujarModelo(el, ctx, el.props.modelo, el.props.alturaObjetivo || 2.4);
  if (ctx.editor || ctx.etiquetas) { const et = crearEtiqueta((el.nombre || 'Enemigo') + ' · Nv ' + el.props.nivel, { alto: 0.9 }); et.position.y = (el.props.alturaObjetivo || 2.4) + 1; g.add(et); }
  return g;
});

// RPG: maqueta del pueblo (casas y muralla a partir de su configuración del Creador de Pueblos)
const PALETAS_PUEBLO = {
  andaluz: ['#f5f2ea', '#b4532a'], l2_fantasy: ['#d9cdb4', '#8b3a2f'], european: ['#e8dcc6', '#9c4a30'], fortified: ['#b8ad9c', '#5d4a3a'], trade: ['#e6d2a8', '#a4532d'],
  dwarven: ['#8f8577', '#4b4038'], elven: ['#e9efe0', '#3f7a5a'], desert: ['#e3c99a', '#c9a46a'], nordic: ['#8a6a4a', '#3e4a52'], oriental: ['#e7dcc8', '#7a2a2a'], swamp: ['#7a6a52', '#4a5a3a']
};
registrarDibujo('pueblo', (el, ctx) => {
  const cfg = el.props.cfg || E.cfgPuebloPorDefecto(1, 3), R = el.props.radio, esc = ctx.esc, sola = esFortaleza(cfg);
  const g = new THREE.Group(); g.userData.sinEscala = true;
  const [pared, tejado] = PALETAS_PUEBLO[cfg.style] || PALETAS_PUEBLO.european;
  const rng = E.crearAzar(cfg.seed || 1);
  const yLocal = (x, z) => E.alturaEn(esc, el.x + x, el.z + z) - ctx.baseY;
  // Suelo de la plaza y calles principales
  const suelo = new THREE.CircleGeometry(R * 0.2, 40).rotateX(-Math.PI / 2);
  const ps = suelo.attributes.position;
  for (let k = 0; k < ps.count; k++) ps.setY(k, yLocal(ps.getX(k), ps.getZ(k)) + 0.08);
  const mSuelo = malla(pintarGeo(suelo, '#b3a48e', 0.05), MAT_VC_SUAVE, false); mSuelo.userData.maqueta = true; g.add(mSuelo);
  const geos = [];
  const rot = (cfg.rotation || 0) * DEG;
  // calles: las 4 principales y, hasta el borde del terreno del pueblo, las de salida hacia los caminos
  const calles = sola ? [] : [0, 1, 2, 3].map(s => ({ a: rot + s * Math.PI / 2, largo: R * 0.95 }));
  for (const ex of (cfg.exits || [])) calles.push({ a: rot + ex.angle * DEG, largo: E.mitadTerrenoPueblo(cfg) / Math.max(Math.abs(Math.cos(ex.angle * DEG)), Math.abs(Math.sin(ex.angle * DEG))) });
  calles.forEach((cl, s) => {
    const a = cl.a, ancho = cfg.roadWidth || 7, n = Math.ceil(cl.largo / 4);
    const calle = new THREE.PlaneGeometry(ancho, cl.largo, 1, n).rotateX(-Math.PI / 2);
    calle.translate(0, 0, cl.largo / 2); calle.rotateY(-a + Math.PI / 2);
    const pc = calle.attributes.position;
    for (let k = 0; k < pc.count; k++) pc.setY(k, yLocal(pc.getX(k), pc.getZ(k)) + 0.07);
    geos.push(pintarGeo(calle, '#9c8f7c', 0.05, s));
  });
  // Casas en anillos, sin pisar las calles
  const nCasas = sola ? 0 : Math.round((cfg.size || 3) * 9 * (cfg.houseDensity || 80) / 80);
  // sin casas en los solares de los edificios del escenario (la iglesia…)
  const solares = reservasDePueblo(esc, el, E.dentroTerrenoPueblo).pols;
  const enSolar = (x, z) => solares.some(P => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) d = !d; } return d; });
  const casas = [];
  for (let k = 0; k < nCasas * 6 && casas.length < nCasas; k++) {
    const a = rng.next() * Math.PI * 2, d = R * (0.24 + rng.next() * 0.58);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    // distancia a las calles (4 rectas desde el centro)
    let lejos = true;
    for (let s = 0; s < 4; s++) { const b = rot + s * Math.PI / 2; const dist = Math.abs(-Math.sin(b) * x + Math.cos(b) * z); const proy = Math.cos(b) * x + Math.sin(b) * z; if (proy > 0 && dist < (cfg.roadWidth || 7) / 2 + 5) lejos = false; }
    if (!lejos || casas.some(c => Math.hypot(c.x - x, c.z - z) < 11)) continue;
    if ([[0, 0], [6, 6], [-6, 6], [6, -6], [-6, -6]].some(([ox, oz]) => enSolar(el.x + x + ox, el.z + z + oz))) continue;
    casas.push({ x, z, w: 6 + rng.next() * 4, f: 6 + rng.next() * 3, pisos: 1 + Math.floor(rng.next() * (cfg.maxFloors || 2)), a: Math.atan2(z, x) });
  }
  for (const c of casas) {
    const h = c.pisos * 3.2, y = yLocal(c.x, c.z);
    const cuerpo = new THREE.BoxGeometry(c.w, h + 1, c.f); cuerpo.translate(0, (h + 1) / 2 - 1, 0);
    const techo = new THREE.ConeGeometry(Math.hypot(c.w, c.f) / 2 + 0.4, 3.4, 4); techo.rotateY(Math.PI / 4); techo.scale(c.w / Math.hypot(c.w, c.f) * 1.41, 1, c.f / Math.hypot(c.w, c.f) * 1.41); techo.translate(0, h + 1.7, 0);
    for (const [geo, col] of [[cuerpo, pared], [techo, tejado]]) { geo.rotateY(-c.a); geo.translate(c.x, y, c.z); geos.push(pintarGeo(geo, col, 0.12, Math.round(c.x * 13))); }
  }
  // Muralla poligonal fortificada con torres robustas y tejados de pizarra oscura (maqueta lejana)
  const def = cfg.trazado === 'villa' && el.props.defensas, muro = cfg.trazado === 'villa' && muroDe(cfg), cr = Math.cos(rot), sr = Math.sin(rot);
  const colMuro = { empalizada: '#6d5238', tapial: '#c08a58', marmol: '#e6e2d8', ladrillo: '#8d5140', ciclopea: '#6a6660' }[muro] || '#8c8378';
  const bloque = (x, z, w, h, f, giro, col) => { const b = new THREE.BoxGeometry(w, h + 3, f); b.translate(0, h / 2 - 1.5, 0); b.rotateY(giro); b.translate(x, yLocal(x, z), z); geos.push(pintarGeo(b, col, 0.08, geos.length)); };
  if (def && sola) for (const q of def.obra || []) bloque(q.x * cr - q.z * sr, q.x * sr + q.z * cr, q.w, q.h, q.d, q.rot - rot, colMuro);
  else if (def && def.solar) { const x = def.solar.x - el.x, z = def.solar.z - el.z, a = Math.atan2(-x, -z), k = cfg.castillo === 'castillo'; if (k) bloque(x, z, 28, 7, 24, a, colMuro); bloque(x, z, 9, k ? 18 : 16, 9, a, colMuro); }
  if (def && def.lados && (sola || cfg.hasWalls)) { // la muralla ceñida, ya decidida al cavar el foso
    const v = verticesDe(def.lados).map(q => ({ x: q.x * cr - q.z * sr, z: q.x * sr + q.z * cr })), libres = sola ? calles : calles.slice(4);
    v.forEach((p, i) => {
      const q = v[(i + 1) % v.length], L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(L / 8)), giro = -Math.atan2(q.z - p.z, q.x - p.x);
      for (let k = 0; k < n; k++) { const x = p.x + (q.x - p.x) * (k + 0.5) / n, z = p.z + (q.z - p.z) * (k + 0.5) / n, a = Math.atan2(z, x); if (!libres.some(c => Math.abs(Math.sin((a - c.a) / 2)) * 2 * Math.hypot(x, z) < 5)) bloque(x, z, L / n + 0.1, 6.5, 2.2, giro, colMuro); }
      bloque(p.x, p.z, 6, 10, 6, giro, colMuro);
    });
  } else if (cfg.hasWalls && !sola) {
    const bioM = (ctx.esc && ctx.esc.terreno && ctx.esc.terreno.bioma) || 'templado';
    const colMuralla = bioM === 'volcanico' ? '#565250' : (bioM === 'desierto' ? '#b89f78' : (bioM === 'nevado' ? '#a19c96' : '#8c8378'));
    const rm = R * 0.90, segs = 12;
    const pts = [];
    for (let k = 0; k < segs; k++) {
      const a = (k / segs) * Math.PI * 2 + (rng.next() - 0.5) * 0.08;
      const rad = rm + 1.0 + rng.next() * 2.5;
      pts.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, a });
    }
    for (let k = 0; k < segs; k++) {
      const p0 = pts[k], p1 = pts[(k + 1) % segs];
      const mx = (p0.x + p1.x) * 0.5, mz = (p0.z + p1.z) * 0.5, am = Math.atan2(mz, mx);
      const enPuerta = [0, 1, 2, 3].some(s => { let d = Math.abs(((am - rot - s * Math.PI / 2) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); return d < 0.14; });
      if (!enPuerta) {
        const largo = Math.hypot(p1.x - p0.x, p1.z - p0.z) + 0.6;
        const w = new THREE.BoxGeometry(largo, 9.5, 2.7); w.translate(0, 2.8, 0); w.rotateY(-Math.atan2(p1.z - p0.z, p1.x - p0.x)); w.translate(mx, yLocal(mx, mz), mz);
        geos.push(pintarGeo(w, colMuralla, 0.08, k));
      }
      const yt = yLocal(p0.x, p0.z);
      const t = new THREE.CylinderGeometry(3.4, 4.1, 13.5, 8); t.translate(p0.x, yt + 3.8, p0.z); geos.push(pintarGeo(t, colMuralla, 0.08, k + 99));
      const tr = new THREE.ConeGeometry(4.0, 4.6, 8); tr.translate(p0.x, yt + 12.6, p0.z); geos.push(pintarGeo(tr, '#4a4541', 0.06, k + 199)); // pizarra envejecida cálida (sin tono azulado)
    }
  }
  if (geos.length) { const mq = malla(unir(geos), MAT_VC); mq.userData.maqueta = true; g.add(mq); }
  if (ctx.editor || ctx.etiquetas) { const et = crearEtiqueta('🏘 ' + el.nombre + ' · Nv ' + (el.props.nivel || 1), { alto: Math.max(4, R * 0.06) }); et.position.y = yLocal(0, 0) + 22; g.add(et); }
  return g;
});
registrarDibujo('zona', (el, ctx) => {
  const p = el.props, g = new THREE.Group(); g.userData.sinEscala = true;
  const col = COLOR_ZONA[p.subtipo] || '#e74c3c';
  // Enemigos colocados en la zona
  const lista = (p.enemigos || []).filter(e => e && e.modelo);
  const rng = E.crearAzar(p.semilla || 1);
  let total = 0;
  for (const en of lista) {
    for (let k = 0; k < Math.min(20, en.cantidad || 1) && total < 40; k++, total++) {
      const a = rng.next() * Math.PI * 2, d = Math.sqrt(rng.next()) * p.radio * 0.75;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const m = dibujarModelo({ props: { sombras: true } }, ctx, en.modelo, en.alto || 2.4);
      m.position.set(x, E.alturaEn(ctx.esc, el.x + x, el.z + z) - ctx.baseY, z);
      m.rotation.y = rng.next() * Math.PI * 2;
      g.add(m);
    }
  }
  if (ctx.editor || ctx.etiquetas) {
    const et = crearEtiqueta('⚔ ' + el.nombre + ' · Nv ' + p.nivelMin + '–' + p.nivelMax, { alto: Math.max(3, p.radio * 0.05), fondo: 'rgba(80,10,10,0.7)' });
    et.position.y = E.alturaEn(ctx.esc, el.x, el.z) - ctx.baseY + 12; g.add(et);
  }
  g.userData.colorArea = col;
  return g;
});
registrarDibujo('mazmorra', (el, ctx) => {
  const g = crearEntradaMazmorra(el);
  if (ctx.editor || ctx.etiquetas) { const et = crearEtiqueta('🕳 ' + el.nombre + ' · Nv ' + el.props.nivel, { alto: 2.4 }); et.position.y = 7.5; g.add(et); }
  return g;
});

// ---------------------------------------------------------------------------
// Vallas y barreras a lado y lado de los caminos (por instancias; las piezas largas van de un poste al siguiente)
// ---------------------------------------------------------------------------
const BLANCO = new THREE.Color(1, 1, 1);
function texturaRayas(c1, c2, n) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8;
  const ctx = cv.getContext('2d');
  for (let k = 0; k < n * 2; k++) { ctx.fillStyle = k % 2 ? c2 : c1; ctx.fillRect(k * 64 / (n * 2), 0, 64 / (n * 2) + 1, 8); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Material con una foto de la biblioteca del Creador de Pueblos (assets/texturas, js/texturas-lib.js)
// Enriquecido con los mapas PBR 2K de Poly Haven / respaldo procedural en Canvas (nor_gl, Rough, AO) cuando el pilar PBR está activo.
const cacheFotos = new Map();
let pbrGlobalActivo = true;
function matFoto(id, color, extra) {
  const k = id + color + JSON.stringify(extra || {});
  if (cacheFotos.has(k)) return cacheFotos.get(k);
  const T = window.TexturasLib;
  let map = T ? T.textura(THREE, id) : null;
  if (!map) { // grupos que no están en el catálogo de TexturasLib (setos, hierba): se cargan por su ruta
    map = new THREE.TextureLoader().load(rutaMundos('assets/texturas/' + id + '.jpg'));
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  }
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: map ? color : '#9a8a78', map, roughness: 0.9 }, extra || {}));
  vincularMaterialPBR(m, categoriaDeTextura(id), { conservarAlbedo: !!map, activo: pbrGlobalActivo });
  cacheFotos.set(k, m);
  return m;
}
const cachePiezas = {};
const pieza = (id, crear) => () => cachePiezas[id] || (cachePiezas[id] = crear());
const PIEZAS = {
  poste_madera: pieza('poste_madera', () => ({ geo: new THREE.BoxGeometry(0.14, 1.15, 0.14).translate(0, 0.5, 0), mat: matFoto('madera/t01', '#c9b49a') })),
  riel_madera: pieza('riel_madera', () => ({ geo: new THREE.BoxGeometry(1, 0.11, 0.05), mat: matFoto('madera/t07', '#d8c6ae') })),
  poste_metal: pieza('poste_metal', () => ({ geo: new THREE.BoxGeometry(0.1, 0.8, 0.12).translate(0, 0.3, 0), mat: mat('#9aa1a8', { metalness: 0.15, roughness: 0.55 }) })),
  bionda: pieza('bionda', () => ({ geo: new THREE.BoxGeometry(1, 0.32, 0.07), mat: mat('#d3d8de', { metalness: 0.2, roughness: 0.35 }) })),
  neumatico: pieza('neumatico', () => ({ geo: new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14).translate(0, 0.12, 0), mat: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }) })),
  muro: pieza('muro', () => {
    const f = new THREE.Shape([[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.12, 0.3], [0.09, 0.9], [-0.09, 0.9], [-0.12, 0.3], [-0.3, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(f, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2);
    return { geo: uvEnMetros(g, 1.5), mat: Object.assign(matFoto('piedra/t07', '#ffffff'), {}) };
  }),
  poste_cinta: pieza('poste_cinta', () => ({ geo: new THREE.CylinderGeometry(0.025, 0.03, 1.0, 6).translate(0, 0.5, 0), mat: mat('#e8e8e8'), sombra: false })),
  cinta: pieza('cinta', () => { const t = texturaRayas('#e3262b', '#ffffff', 4); return { geo: new THREE.PlaneGeometry(1, 0.08), mat: new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.6 }), sombra: false }; }),
  bala_paja: pieza('bala_paja', () => ({ geo: uvEnMetros(new THREE.BoxGeometry(1.2, 0.6, 0.6).translate(0, 0.3, 0), 0.6), mat: matFoto('hierba/t03', '#f2e2b0') })),
  cono: pieza('cono', () => ({ geo: unir([pintarGeo(new THREE.ConeGeometry(0.17, 0.5, 12).translate(0, 0.27, 0), '#f26a1b', 0), pintarGeo(new THREE.BoxGeometry(0.4, 0.03, 0.4).translate(0, 0.015, 0), '#222222', 0)]), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }) })),
  panel_publi: pieza('panel_publi', () => ({ geo: new THREE.BoxGeometry(2.8, 0.9, 0.06).translate(0, 0.85, 0), mat: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }) })),
  seto: pieza('seto', () => ({ geo: uvEnMetros(new THREE.BoxGeometry(1, 1.3, 0.9).translate(0, 0.62, 0), 1.2), mat: matFoto('setos/t01', '#ffffff', { roughness: 1 }) })),
  muro_piedra: pieza('muro_piedra', () => ({ geo: uvEnMetros(new THREE.BoxGeometry(1, 1.0, 0.6).translate(0, 0.45, 0), 1.2), mat: matFoto('piedra/t01', '#ffffff') })),
  pata_publi: pieza('pata_publi', () => ({ geo: new THREE.BoxGeometry(0.06, 0.45, 0.4).translate(0, 0.22, 0), mat: mat('#555a60') }))
};
const COLORES_PUBLI = ['#1f6fd1', '#d62a2a', '#f2c12e', '#2c9a4b', '#ffffff', '#111111'].map(c => new THREE.Color(c));

// Recorre las barreras de un camino y añade sus piezas a «piezas» (id → [{ m: Matrix4, color }])
function colocarBarreras(esc, c, piezas) {
  const mu = E.muestrearCamino(c, 1);
  const total = mu[mu.length - 1].d;
  if (total <= 0) return;
  const enD = d => {
    if (c.cerrado) d = ((d % total) + total) % total; else d = E.clamp(d, 0, total);
    let a = 0, b = mu.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (mu[m].d < d) a = m; else b = m; }
    const t = (d - mu[a].d) / Math.max(1e-6, mu[b].d - mu[a].d);
    let dx = mu[b].x - mu[a].x, dz = mu[b].z - mu[a].z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    return { x: mu[a].x + (mu[b].x - mu[a].x) * t, z: mu[a].z + (mu[b].z - mu[a].z) * t, dx, dz };
  };
  const meter = (id, m, color) => (piezas[id] = piezas[id] || []).push({ m, color });
  const q = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
  const poner = (id, p, giro, esc1, color) => meter(id, new THREE.Matrix4().compose(v.set(p.x, p.y, p.z), q.setFromAxisAngle(eje, giro), s.setScalar(esc1 || 1)), color);
  // pieza larga de a a b (a la altura h sobre el suelo), con su largo como escala en x
  const tramo = (id, a, b, h, color) => {
    const dir = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z), largo = dir.length();
    if (largo < 0.05) return;
    meter(id, new THREE.Matrix4().compose(v.set((a.x + b.x) / 2, (a.y + b.y) / 2 + h, (a.z + b.z) / 2), new THREE.Quaternion().setFromUnitVectors(X, dir.normalize()), s.set(largo + 0.02, 1, 1)), color);
  };
  for (const b of c.barreras || []) {
    const def = (E.TIPOS_BARRERA.find(t => t[0] === b.tipo) || E.TIPOS_BARRERA[0])[2];
    let d0 = b.desde || 0, d1 = b.hasta == null ? total : b.hasta;
    if (d1 < d0) { if (!c.cerrado) continue; d1 += total; }
    const n = Math.max(1, Math.round((d1 - d0) / def.paso));
    const lados = b.lado === 'izq' ? [1] : b.lado === 'der' ? [-1] : [1, -1];
    for (const lado of lados) {
      const off = lado * (c.ancho / 2 + (b.separacion == null ? 1 : b.separacion));
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const p = enD(d0 + (d1 - d0) * k / n);
        const x = p.x - p.dz * off, z = p.z + p.dx * off;
        pts.push({ x, z, y: E.alturaEn(esc, x, z), giro: Math.atan2(p.dx, p.dz) });
      }
      const rnd = E.mulberry32(E.hashTexto(c.id + b.tipo + lado + d0));
      const pueblos = esc.elementos.filter(e => e.tipo === 'pueblo' && e.props.cfg);
      const enPueblo = p => pueblos.some(pu => E.dentroTerrenoPueblo(pu, p.x, p.z, -2));
      pts.forEach((p, k) => {
        if (enPueblo(p)) return; // dentro del pueblo mandan sus calles
        let sig = pts[k + 1];
        if (sig && enPueblo(sig)) sig = null;
        switch (b.tipo) {
          case 'valla_madera': poner('poste_madera', p, p.giro); if (sig) { tramo('riel_madera', p, sig, 0.45); tramo('riel_madera', p, sig, 0.9); } break;
          case 'guardarrail': poner('poste_metal', p, p.giro); if (sig) tramo('bionda', p, sig, 0.55); break;
          case 'muro': if (sig) tramo('muro', p, sig, 0, new THREE.Color(k % 2 ? '#c9c4ba' : '#bdb7ac')); break;
          case 'cinta': poner('poste_cinta', p, p.giro); if (sig) tramo('cinta', p, sig, 0.92); break;
          case 'seto': if (sig) tramo('seto', p, sig, 0, new THREE.Color().setHSL(0.3, 0.2, 0.85 + rnd() * 0.15)); break;
          case 'muro_piedra': if (sig) tramo('muro_piedra', p, sig, 0); break;
          case 'neumaticos': {
            const col = k % 2 ? new THREE.Color('#1c1c1c') : (k % 4 === 0 ? new THREE.Color('#e9e9e9') : new THREE.Color('#c62828'));
            for (let h = 0; h < 3; h++) poner('neumatico', { x: p.x, y: p.y + h * 0.24, z: p.z }, rnd() * 6, 1, h === 2 ? col : new THREE.Color('#1c1c1c'));
            break;
          }
          case 'balas_paja': if (k < pts.length - 1 || pts.length === 1) poner('bala_paja', p, p.giro + Math.PI / 2 + (rnd() - 0.5) * 0.1); break;
          case 'conos': poner('cono', p, rnd() * 6); break;
          case 'valla_publi': if (k < pts.length - 1 || pts.length === 1) {
            const giro = p.giro + Math.PI / 2;
            poner('panel_publi', p, giro, 1, COLORES_PUBLI[Math.floor(rnd() * COLORES_PUBLI.length)]);
            for (const sx of [-1.1, 1.1]) poner('pata_publi', { x: p.x + Math.cos(giro) * sx, y: p.y, z: p.z - Math.sin(giro) * sx }, giro);
          } break;
        }
      });
    }
  }
}

// ---------------------------------------------------------------------------
// La escena
// ---------------------------------------------------------------------------
// Elementos junto a los que sí puede haber lienzos de roca y piedras caídas (la cascada, la cueva y el agua se tratan aparte)
// Troncos de los bosques tal como se han dibujado: { id del bosque: [{ x, y, z, radio, alto }] }. De aquí los toma el SDK para chocar
class Troncos {
  constructor() { this.listas = new Map(); this.version = 1; }
  poner(id, lista) { if (lista.length) this.listas.set(id, lista); else this.listas.delete(id); this.version++; }
  quitar(id) { if (this.listas.delete(id)) this.version++; }
  limpiar() { this.listas.clear(); this.version++; }
}
const SIN_ESTORBO = new Set(['arbol', 'bosque', 'roca', 'rocas', 'riscos', 'agua', 'lago', 'cascada', 'cueva', 'puente', 'animales', 'fauna', 'camara', 'luz', 'trigger', 'viento', 'zona', 'zona_deslizar', 'inicio']);

const RELLENO_DIA = 0.66; // ver Escena3D._relleno
const _cieloLuna = new THREE.Color('#8fa6da'), _sueloLuna = new THREE.Color('#5c6a8e');
const _vistaFocos = new THREE.Frustum(), _mFocos = new THREE.Matrix4(), _esferaFocos = new THREE.Sphere();

export class Escena3D {
  // opts: { scene, renderer, editor, calidad: 'baja'|'media'|'alta', cargarModeloLocal(id) → Promise<ArrayBuffer>, alCambiar() }
  constructor(opts) {
    this.o = Object.assign({ editor: false, calidad: 'media', etiquetas: true, mostrarAreas: true }, opts);
    this.scene = opts.scene;
    this.renderer = opts.renderer;
    if (this.renderer) ajustarPorGrafica(nombreGrafica(this.renderer)); // antes de crear ningún material
    // Las hojas cercanas (alphaToCoverage) dejan los bordes medio transparentes en el lienzo, y el navegador les suma el
    // fondo de la página: con un fondo claro, los árboles salían con halo blanco. Sobre negro no se suma nada
    if (this.renderer && this.renderer.domElement && this.renderer.domElement.style) this.renderer.domElement.style.background = '#000';
    this.raiz = new THREE.Group(); this.scene.add(this.raiz);
    this.gTerreno = new THREE.Group(); this.gCaminos = new THREE.Group(); this.gElementos = new THREE.Group(); this.gAreas = new THREE.Group();
    this.gBarreras = new THREE.Group(); this.gBarreras.name = 'barreras';
    this.gAssetsInstanciados = new THREE.Group(); this.gAssetsInstanciados.name = 'assets-cc0-instanciados';
    this.raiz.add(this.gTerreno, this.gCaminos, this.gElementos, this.gAreas, this.gBarreras, this.gAssetsInstanciados);
    this.assetRegistry = assetRegistry;
    this._cargandoAssetsCC0 = 0;
    this._assetsSyncGen = 0;
    this._syncAssetsTimer = null;
    this._assetsSyncPromise = null;
    this.objetos = new Map(); // id → Object3D
    this.modelos = new Map(); // ruta → Promise<{ escena, animaciones }>
    this.mezcladores = [];
    this.reloj = 0;
    this._muestrasCaminos = null;
    this.loader = new GLTFLoader();
    const draco = new DRACOLoader(); draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/draco/gltf/');
    this.loader.setDRACOLoader(draco); this.loader.setMeshoptDecoder(MeshoptDecoder);
    this.vegetacion = new Vegetacion({ renderer: this.renderer, loader: this.loader, calidad: this.o.calidad, especies: Object.assign({}, E.ARBOLES_GLB, E.ARBOLES_EZ || {}, E.ARBOLES_PROC || {}) });
    this.raiz.add(this.vegetacion.grupo);
    this.tiempoAgua = { value: 0 };
    this.lagosWatery = new LagosWatery(this); // lagos con agua realista (WateryJS)
    this.matsAgua = [];
    this.entornoAgua = new EntornoAgua(this.renderer);
    this.animales = new Animales(this, E);
    this.pradera = new Pradera({ renderer: this.renderer, calidad: this.o.calidad });
    this.raiz.add(this.pradera.grupo);
    // Texturas reales del suelo y de los caminos: mientras cargan se ven los colores planos. Si la gráfica no puede
    // con su shader, se vuelve a los colores planos y se avisa (con el error, para poder arreglarlo).
    const r0 = this.renderer;
    const antes = r0.debug.onShaderError;
    r0.debug.onShaderError = (gl, prog, vs, fs) => {
      const log = (gl.getProgramInfoLog(prog) || '') + ' ' + (gl.getShaderInfoLog(fs) || '') + ' ' + (gl.getShaderInfoLog(vs) || '');
      console.error('Error de shader:', log);
      const src = gl.getShaderSource(fs) || '';
      if (/muestraCapa/.test(src) && this.suelos) this.desactivarSuelos('La gráfica de este dispositivo no admite las texturas del suelo; se usan colores planos. (' + log.trim().slice(0, 160) + ')');
      else if (typeof antes === 'function') antes(gl, prog, vs, fs);
    };
    const tactil = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    if (this.o.texturasSuelo !== false) cargarSuelos(this.o.calidad === 'baja' || tactil ? 256 : 512).then(s => {
      if (this._sinSuelos) return;
      this.suelos = s;
      if (this.esc) { this.construirTerreno(); this.construirCaminos(); }
    }).catch(e => this.o.alAviso && this.o.alAviso('No se pudieron cargar las texturas del suelo: ' + e.message));
    this.fotorrealismo = normalizarPilares(opts.fotorrealismo);
    pbrGlobalActivo = this.fotorrealismo.pbr;
    setPBRRocas(this.fotorrealismo.pbr);
    this._crearAmbiente();
    this.texSuelo = texturaRuido(256, 200, 55, 11);
  }

  // Vuelca los materiales del suelo en la mezcla y descarga las texturas que este mundo use por primera vez
  _refrescarMezcla(reg, rango) {
    actualizarMezcla(this.mezcla, this.esc, reg, rango);
    if (this.suelos) this.suelos.pedirCapas(this.mezcla.userData.capas);
  }

  // La hojarasca y las calvas (js/detalle-suelo.js) dependen de los bosques y del mapa: si cambian, se rehace la mezcla
  detalleSueloAlDia() {
    if (!this.mezcla || !this.esc || this._construyendoEscena || !this._rango || this.mezcla.userData.firma === firmaDetalle(this.esc)) return;
    const r = this.esc.terreno.res;
    this._refrescarMezcla({ i0: 0, i1: r - 1, j0: 0, j1: r - 1 }, this._rango);
  }

  desactivarSuelos(motivo) {
    if (this._sinSuelos) return;
    this._sinSuelos = true; this.suelos = null; this._matCamino = null;
    setTimeout(() => { if (this.esc) { this.construirTerreno(); this.construirCaminos(); } }, 0);
    if (motivo && this.o.alAviso) this.o.alAviso(motivo);
  }

  // --- Cielo, sol, IBL, rebote cálido y atmósfera ---
  _crearAmbiente() {
    this.cielo = new Sky(); this.cielo.scale.setScalar(10000);
    const u = this.cielo.material.uniforms;
    u.turbidity.value = 2; u.rayleigh.value = 0.9; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
    this.scene.add(this.cielo);
    // Cielo dinámico volumétrico (por defecto): Rayleigh+Mie, nubes animadas, sol HDR, estrellas y luna
    this.cieloDinamico = new CieloDinamico({ brillo: 2.15 });
    this.cieloDinamico.malla.visible = true;
    this.scene.add(this.cieloDinamico.malla);
    // Cielo con fotos 360° de nubes reales, cielo PBR de islas flotantes y Sky clásico procedural
    this.cieloFoto = new CieloFoto(this.o.rutaCielos);
    this.cieloFoto.malla.visible = false;
    this.scene.add(this.cieloFoto.malla);
    this.cieloIslas = new CieloIslasPBR(this.o.rutaCielos);
    this.cieloIslas.malla.visible = false;
    this.scene.add(this.cieloIslas.malla);
    this.modoCielo = 'dinamico';
    this.sol = new THREE.DirectionalLight('#fff4e0', 2.4);
    this.sol.castShadow = this.o.calidad !== 'baja';
    const sm = this.o.calidad === 'alta' ? 4096 : 2048;
    this.sol.shadow.mapSize.set(sm, sm);
    this.sol.shadow.bias = -0.00025; this.sol.shadow.normalBias = 0.18; this.sol.shadow.radius = 2.2;
    this.scene.add(this.sol, this.sol.target);
    this._intensidadSol = 2.4;
    // Mejora 1: Sombras en cascada (CSM de 3 rangos con texel snapping)
    this.csm = new SistemaSombrasCascada(this.scene, this.sol, {
      activo: this.fotorrealismo.csm,
      sombras: this.o.calidad !== 'baja',
      perfil: this.fotorrealismo.perfil,
      calidad: this.o.calidad
    });
    this.hemi = new THREE.HemisphereLight('#cfe3ff', '#5a5040', 0.9);
    this.scene.add(this.hemi);
    // Pilar 1: luz de rebote cálida opuesta al sol + ambiente plano de respaldo cuando IBL está desactivado
    this.luzRebote = crearLuzRebote();
    this.scene.add(this.luzRebote, this.luzRebote.target);
    this.luzPlana = new THREE.AmbientLight('#ffffff', 0);
    this.scene.add(this.luzPlana);
    // Pilar 4: perspectiva aérea FogExp2 + capas suaves de bruma y haces volumétricos de fondo
    this._colorNiebla = new THREE.Color('#bcd3e6');
    this._niebla = 0.35;
    this.scene.fog = this.fotorrealismo.atmosfera ? new THREE.FogExp2(this._colorNiebla, 0.0018) : null;
    this.atmosferaVol = crearAtmosferaVolumetrica(700);
    this.atmosferaVol.visible = this.fotorrealismo.atmosfera;
    this.scene.add(this.atmosferaVol);
    this.foco = new THREE.Vector3();
    // Mejora 2 y 5: Postprocesado EffectComposer (lazy en render), comparador dividido y auto-ajuste por FPS
    this.post = null;
    this.comparador = { activo: false, split: 0.5 };
    this.monitorFps = new MonitorFPS((nuevoPerfil, fps) => {
      this.setPerfilRendimiento(nuevoPerfil);
      const meta = PERFILES_RENDIMIENTO[nuevoPerfil];
      if (this.o.alAviso) this.o.alAviso('Auto-FPS (' + fps + ' fps): perfil → ' + (meta ? meta.nombre : nuevoPerfil));
    });
    // Pilar 5: ACESFilmicToneMapping, sRGB, iluminación física, PCFShadowMap y órbita suave
    aplicarPostprocesado(this.renderer, this.sol, this.o.controles, this.fotorrealismo.post, {
      calidad: this.o.calidad, perfil: this.fotorrealismo.perfil, pixelRatio: this.fotorrealismo.pixelRatio, dia: 1, scene: this.scene
    });
    this.iluminacion = { exposicion: 1.0, intensidadSol: 1.0, intensidadAmbiente: 1.0 };
    this.colores = new ColoresMundo();
    this.estadoLuzDia = {
      dia: 1, ocaso: 0,
      colorSol: new THREE.Color('#fff4e0'),
      colorCielo: new THREE.Color('#cfe3ff'),
      intensidadSol: 1.0, intensidadAmbiente: 1.0, exposicion: 1.0
    };
    // SDK del Mundo: colisionadores/consultas unificadas + clima dinámico (partículas/rayos) + audio ambiental procedural
    this.interiores = new Interiores(this);
    this.troncos = new Troncos();
    this.sdk = new MundoSDK(null, { escena3D: this, core: E });
    this.audio = new AudioEntorno();
    this.clima = new SistemaClima(this.scene, {
      alRelampago: inten => { if (this.audio) this.audio.reproducirTrueno(inten); }
    });
  }
  setClima(tipo, intensidad, viento) {
    const amb = this.esc && this.esc.ambiente;
    const t = tipo || (amb && amb.clima) || 'despejado';
    const it = intensidad != null ? intensidad : (amb && amb.climaIntensidad != null ? amb.climaIntensidad : 0.55);
    const vn = viento != null ? viento : (amb && amb.viento != null ? amb.viento : 0.35);
    if (amb) { amb.clima = t; amb.climaIntensidad = it; amb.viento = vn; }
    if (this.clima) this.clima.configurar(t, it, vn);
    this.actualizarOleaje(); // el viento también levanta el mar oceánico
    // Clima realista (AllWeatherJS): lluvia, nieve y rayos de verdad; también alimenta el cielo volumétrico
    this._configurarClimaAW();
    if (this.audio) this.audio.setClima(t, it, vn);
    // Sincronizar sutilmente densidad de niebla / nubes cuando hay tormenta o lluvia
    if (this.cieloDinamico && (t === 'lluvia' || t === 'tormenta')) {
      const baseNubes = amb && amb.nubes != null ? amb.nubes : 0.45;
      const nub = Math.max(baseNubes, t === 'tormenta' ? 0.88 : 0.72);
      this.cieloDinamico.ajustar({ nubes: nub });
    } else if (this.cieloDinamico && amb) {
      this.cieloDinamico.ajustar({ nubes: amb.nubes == null ? 0.45 : amb.nubes });
    }
    this._aplicarHorizonteYAtmosfera();
  }
  // ¿Hace falta la simulación de AllWeatherJS? (clima realista activado o cielo volumétrico)
  _usaClimaAW() {
    const amb = this.esc && this.esc.ambiente;
    return !!(amb && (amb.climaRealista || amb.cielo === 'volumetrico'));
  }
  _configurarClimaAW() {
    const amb = this.esc && this.esc.ambiente;
    if (!this._usaClimaAW()) {
      if (this.climaAW) this.climaAW.configurar({ tipo: 'despejado', precipitacion: false });
      return;
    }
    if (!this.climaAW) this.climaAW = new ClimaAllWeather(this, E);
    this.climaAW.configurar({
      tipo: amb.clima || 'despejado', intensidad: amb.climaIntensidad, viento: amb.viento,
      nubes: amb.nubes, niebla: this._niebla, precipitacion: !!amb.climaRealista
    });
    this.climaAW.setHora(this.hora != null ? this.hora : amb.hora);
    // Las partículas de siempre se apartan cuando AllWeatherJS hace la lluvia o la nieve (las estelas siguen)
    if (this.climaAW.precipitacion && this.clima) this.clima.configurar('despejado', amb.climaIntensidad, amb.viento);
  }
  setAudioActivo(v) {
    return this.audio ? this.audio.setActivo(v) : false;
  }
  reconstruirSDK() {
    if (this.sdk && this.esc) this.sdk.usar(this.esc, this);
    return this.sdk;
  }
  getIluminacion() {
    return Object.assign({ acimutSol: this.acimutSol || 0 }, this.iluminacion);
  }
  setAcimutSol(deg, opts) {
    const a = Number.isFinite(Number(deg)) ? ((Number(deg) % 360) + 360) % 360 : 0;
    this.acimutSol = a;
    if ((!opts || opts.persistir !== false) && this.esc && this.esc.ambiente) {
      this.esc.ambiente.acimutSol = a;
    }
    const h = this.hora != null ? this.hora : ((this.esc && this.esc.ambiente && this.esc.ambiente.hora != null) ? this.esc.ambiente.hora : 13);
    this.setHora(h);
    return a;
  }
  // Apaga o enciende los colores del mundo por familias (azul, ambar, verde, violeta), en `seg` segundos: js/colores-mundo.js
  setColores(c, seg) { this.colores.poner(c, seg); }
  setIluminacion(cfg, opts) {
    if (!cfg) return this.getIluminacion();
    const il = this.iluminacion || (this.iluminacion = { exposicion: 1.0, intensidadSol: 1.0, intensidadAmbiente: 1.0 });
    if (cfg.exposicion != null) il.exposicion = THREE.MathUtils.clamp(Number(cfg.exposicion), 0.25, 2.2);
    if (cfg.intensidadSol != null) il.intensidadSol = THREE.MathUtils.clamp(Number(cfg.intensidadSol), 0, 2.5);
    if (cfg.intensidadAmbiente != null) il.intensidadAmbiente = THREE.MathUtils.clamp(Number(cfg.intensidadAmbiente), 0, 2.5);
    if (cfg.color != null) this.colores.ponerBase(cfg.color);
    if (cfg.acimutSol != null) {
      this.acimutSol = Number.isFinite(Number(cfg.acimutSol)) ? ((Number(cfg.acimutSol) % 360) + 360) % 360 : 0;
    }
    if ((!opts || opts.persistir !== false) && this.esc && this.esc.ambiente) {
      this.esc.ambiente.exposicion = il.exposicion;
      this.esc.ambiente.intensidadSol = il.intensidadSol;
      this.esc.ambiente.intensidadAmbiente = il.intensidadAmbiente;
      if (cfg.color != null) this.esc.ambiente.color = this.colores.base;
      if (cfg.acimutSol != null) this.esc.ambiente.acimutSol = this.acimutSol;
    }
    const h = this.hora != null ? this.hora : ((this.esc && this.esc.ambiente && this.esc.ambiente.hora != null) ? this.esc.ambiente.hora : 13);
    this.setHora(h);
    return this.getIluminacion();
  }
  _notificarLuzElementos() {
    if (!this.gElementos || !this.estadoLuzDia) return;
    this.gElementos.traverse(o => {
      if (o.userData && typeof o.userData.actualizarLuzDia === 'function') {
        o.userData.actualizarLuzDia(this.estadoLuzDia);
      }
    });
  }
  // Cuánta luz ambiental queda de día (1 = toda). Es la que llena las sombras: con toda, casi no se distinguen del suelo al
  // sol. Lo que se quita se devuelve al sol, así que lo iluminado se ve igual. Sin sombras o de noche no se toca.
  _relleno(dia) { return this.o.calidad === 'baja' || !this.fotorrealismo.ibl ? 1 : 1 - (1 - RELLENO_DIA) * THREE.MathUtils.clamp(dia, 0, 1); }
  // opts.suave: la hora avanza poco a poco (js/ciclo-dia.js): el reflejo del cielo, lo más caro, solo se rehace cada
  // cuarto de hora de juego
  setHora(h, opts) {
    this.hora = h;
    const il = this.iluminacion || { exposicion: 1.0, intensidadSol: 1.0, intensidadAmbiente: 1.0 };
    const mSol = il.intensidadSol == null ? 1.0 : il.intensidadSol;
    const mAmb = il.intensidadAmbiente == null ? 1.0 : il.intensidadAmbiente;
    const mExp = il.exposicion == null ? 1.0 : il.exposicion;
    const acimutExtra = this.acimutSol != null ? this.acimutSol : ((this.esc && this.esc.ambiente && this.esc.ambiente.acimutSol != null) ? Number(this.esc.ambiente.acimutSol) : 0);
    const smooth = (a, b, x) => {
      const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
      return u * u * (3 - 2 * u);
    };
    const t = (h - 6) / 12; // 0 amanecer, 0.5 mediodía, 1 anochecer
    const elev = Math.sin(t * Math.PI) * 70; // grados
    const azim = 30 + (t - 0.5) * 160 + acimutExtra; // rotación global configurable 0°-360°
    const dia = THREE.MathUtils.clamp((elev + 6) / 20, 0, 1);
    const mediodia = smooth(10.2, 11.1, h) * (1 - smooth(13.9, 14.8, h));
    const horaDorada = smooth(15.0, 15.65, h) * (1 - smooth(17.35, 18.25, h));
    const diaLuz = Math.max(dia, horaDorada * 0.94);
    const ocaso = THREE.MathUtils.clamp(1 - Math.abs(elev - 4) / 14, 0, 1) * diaLuz;
    const calidezTarde = Math.max(THREE.MathUtils.clamp((48 - elev) / 36, 0, 1) * diaLuz, horaDorada * 0.88);
    const fAmbMediodia = 1 - 0.22 * mediodia, fRelleno = this._relleno(diaLuz);
    const sunBase = new THREE.Vector3().setFromSphericalCoords(1, (90 - Math.max(elev, -10)) * DEG, azim * DEG);
    const ibl = this.fotorrealismo.ibl;
    const sun = direccionSolRasante(sunBase, ibl);
    this.cielo.material.uniforms.sunPosition.value.copy(sun);
    this.dirSol = sun.clone();
    this._intensidadSol = (ibl ? (0.15 + 2.65 * diaLuz) : (0.15 + 1.9 * diaLuz)) * (1 + 0.14 * horaDorada - 0.05 * mediodia) * (1 + (1 - fRelleno) * 0.5) * mSol;
    const colSol = new THREE.Color('#fff4e0')
      .lerp(new THREE.Color('#ffd29d'), horaDorada * 0.92)
      .lerp(new THREE.Color('#ff9a52'), ocaso * (1 - horaDorada * 0.45));
    if (diaLuz < 0.05) colSol.set('#8fa6d8');
    // Luz de luna (opcional, esc.ambiente.luna 0-1): al caer la noche la luz direccional deja el sol bajo el horizonte
    // y pasa a una luna alta y opuesta, fría y suave, que perfila el relieve y da sombras tenues. De 1 a 2, la misma luna
    // con más claridad: para juegos en los que hay que ver al enemigo de noche.
    const fLuna = this.esc && this.esc.ambiente && this.esc.ambiente.luna ? THREE.MathUtils.clamp(Number(this.esc.ambiente.luna) || 0, 0, 2) : 0;
    const noche = Math.min(1, fLuna) * smooth(0.3, 0, diaLuz), claridad = Math.max(0, fLuna - 1) * smooth(0.3, 0, diaLuz);
    if (noche > 0) {
      // la misma luna que pinta el cielo dinámico (cielo-dinamico.js)
      const dirLuna = new THREE.Vector3(-sun.x * 0.8 + 0.25, Math.max(0.32, -sun.y * 0.75 + 0.38), -sun.z * 0.8 - 0.18).normalize();
      this.dirSol.lerp(dirLuna, smooth(0, 0.6, noche)).normalize();
      this._intensidadSol += (ibl ? 0.7 : 0.5) * (noche + claridad * 1.6) * mSol;
      colSol.lerp(new THREE.Color('#a9bfef'), noche);
    }
    // Cielo volumétrico: las nubes de AllWeatherJS tapan el sol (luz directa más débil cuanto más cubierto)
    if (this.modoCielo === 'volumetrico' && this.climaAW && this.climaAW.cielo) {
      this._factorNubesSol = this.climaAW.luzSolar;
      this._intensidadSol *= this._factorNubesSol;
    }
    if (this.climaAW) this.climaAW.setHora(h);
    this._baseSolColor = colSol.clone();
    this._baseSolInt = this._intensidadSol;
    this._baseHemiInt = (ibl ? (0.38 + 0.92 * diaLuz + 0.22 * noche + 1.6 * claridad) : 0) * fAmbMediodia * fRelleno * mAmb;
    this._basePlanaInt = (ibl ? 0 : (0.40 + 0.80 * diaLuz + 0.2 * noche + 0.5 * claridad)) * fAmbMediodia * mAmb;
    if (this.csm) this.csm.aplicarLuz(colSol, this._intensidadSol);
    else { this.sol.color.copy(colSol); this.sol.intensity = this._intensidadSol; }
    this.hemi.intensity = this._baseHemiInt;
    this.luzPlana.intensity = this._basePlanaInt;
    this.vegetacion.setLuz(THREE.MathUtils.clamp((0.12 + 0.88 * diaLuz + 0.06 * noche + 0.16 * claridad) * (0.45 * mAmb * fAmbMediodia + 0.55 * mSol), 0.05, 1.8), this.dirSol);
    if (!(opts && opts.suave) || this._horaEntorno == null || Math.abs(h - this._horaEntorno) >= 0.25) { this._entornoPendiente = true; this._horaEntorno = h; }
    if (this.matsAgua) for (const m of this.matsAgua) m.envMapIntensity = (ibl ? (0.12 + 0.22 * diaLuz) : 0.02) * fAmbMediodia * mAmb;
    // Relleno azulado suave en sombras durante la hora dorada (15:30-17:30) para contrastar con el sol cálido #ffd29d
    this.hemi.color.set('#cfe3ff')
      .lerp(new THREE.Color('#9fc4f5'), horaDorada * 0.72)
      .lerp(new THREE.Color('#33406a'), 1 - diaLuz);
    const bioma = this.esc && this.esc.terreno && this.esc.terreno.bioma;
    const sueloHemi = bioma === 'nevado' ? '#9bb2c9' : bioma === 'desierto' ? '#8f724d' : bioma === 'otono' ? '#7a5c3c' : bioma === 'volcanico' ? '#494240' : '#4f6443';
    this.hemi.groundColor.set(sueloHemi).lerp(new THREE.Color('#4a5e78'), horaDorada * 0.22).lerp(new THREE.Color('#161b26'), 1 - diaLuz);
    // La luna no solo da sombra: su claridad llena lo que queda a contraluz. El reflejo del cielo nocturno es casi negro y,
    // sin esto, un personaje de espaldas a ella era una silueta
    if (noche > 0) {
      const k = Math.min(1, 0.4 * noche + 0.75 * claridad);
      this.hemi.color.lerp(_cieloLuna, k); this.hemi.groundColor.lerp(_sueloLuna, k);
    }
    this._dia = diaLuz; this._ocaso = ocaso; this._calidezTarde = calidezTarde;
    setLuzPueblos(setLuzFaroles(encendidoPorDia(dia)));
    this._horaDorada = horaDorada; this._mediodia = mediodia;
    const niebla = this._calcularColorHorizonte(diaLuz, ocaso, calidezTarde, horaDorada);
    this._colorNiebla.copy(niebla);
    if (this.scene.fog) this.scene.fog.color.copy(niebla);
    this.scene.background = niebla.clone();
    if (this.terreno) this._luzTerreno(this.terreno.material);
    this._actualizarBrumaCalida();
    this._sincronizarAtmosferaVegetacion();
    if (!ibl) this.scene.environment = null;
    else if (this._ajustarLuzCielo) this._ajustarLuzCielo();
    this.cieloFoto.ajustar(diaLuz, ocaso, sun, niebla);
    if (this.cieloIslas) {
      this.cieloIslas.ajustar({
        dia: diaLuz, ocaso, horaDorada, dirSol: sun, colorSol: this.sol.color, horizonte: niebla,
        niebla: this._niebla,
        brillo: (this.fotorrealismo.post ? 1.65 : 1.35) * THREE.MathUtils.clamp(0.50 + 0.50 * mAmb * fAmbMediodia, 0.4, 1.7),
        realismo: this.fotorrealismo.atmosfera
      });
    }
    if (this.cieloDinamico) {
      this.cieloDinamico.ajustar({
        dia: diaLuz, ocaso, dirSol: sun, colorSol: this.sol.color, horizonte: niebla,
        bioma: bioma || 'templado',
        brillo: (this.fotorrealismo.post ? 1.50 : 1.15) * THREE.MathUtils.clamp(0.45 + 0.55 * mAmb * fAmbMediodia, 0.35, 1.8),
        realismo: this.fotorrealismo.atmosfera
      });
    }
    this._mostrarCielo();
    if (this.fotorrealismo.post) {
      this.renderer.toneMappingExposure = (0.50 + 0.40 * diaLuz + 0.04 * horaDorada - 0.065 * mediodia + 0.1 * noche + 0.55 * claridad) * mExp;
    } else {
      this.renderer.toneMappingExposure = (1.0 - 0.06 * mediodia + 0.4 * claridad) * mExp;
    }
    if (this.post) this.post.actualizarAtmosfera(diaLuz, ocaso, calidezTarde, mediodia);
    this._colocarSol();
    if (this.atmosferaVol) {
      const nAtm = this._niebla == null ? 0.35 : THREE.MathUtils.clamp(this._niebla, 0, 1);
      this.atmosferaVol.visible = !!(this.fotorrealismo.atmosfera && nAtm > 0.002);
      actualizarAtmosferaVolumetrica(this.atmosferaVol, {
        colorHorizonte: niebla, colorSol: this.sol.color, dirSol: sun,
        intensidad: nAtm * (0.2 + 0.8 * diaLuz) * THREE.MathUtils.clamp(0.4 + 0.6 * mSol, 0.2, 1.8)
      });
    }
    this.estadoLuzDia = {
      dia: diaLuz, ocaso, horaDorada, mediodia,
      acimutSol: acimutExtra, dirSol: sun.clone(),
      colorSol: colSol.clone(),
      colorCielo: this.hemi.color.clone(),
      intensidadSol: mSol,
      intensidadAmbiente: mAmb,
      exposicion: mExp
    };
    this._notificarLuzElementos();
    if (this._profCueva > 0.001) this._aplicarOclusionCueva();
  }
  _calcularColorHorizonte(diaLuz, ocaso, calidezTarde, horaDorada) {
    const bioma = this.esc && this.esc.terreno && this.esc.terreno.bioma;
    const clima = this.esc && this.esc.ambiente && this.esc.ambiente.clima;
    const modo = this.modoCielo || 'dinamico';
    // Tono gris-azulado brumoso sincronizado con el horizonte del skybox activo
    let nieblaDia;
    if (modo === 'islas') {
      nieblaDia = bioma === 'desierto' ? '#c2c8cc' : '#9eb8ca';
    } else if (modo === 'foto') {
      nieblaDia = bioma === 'desierto' ? '#cfc9be' : '#b1c6d6';
    } else {
      nieblaDia = bioma === 'desierto' ? '#d8cbb7' : bioma === 'nevado' ? '#c9dbe9' : bioma === 'otono' ? '#c5c2b9' : bioma === 'volcanico' ? '#9fa9b3' : '#b4c9d8';
    }
    const col = new THREE.Color(nieblaDia);
    if (clima === 'lluvia' || clima === 'tormenta' || clima === 'niebla') {
      col.lerp(new THREE.Color('#97aebf'), clima === 'tormenta' ? 0.45 : 0.28);
    }
    const calidezPeso = modo === 'islas' ? 0.22 : (bioma === 'nevado' ? 0.20 : 0.36);
    const colTarde = modo === 'islas' ? '#bfc6c8' : '#d6cab8';
    col.lerp(new THREE.Color(colTarde), (calidezTarde || 0) * calidezPeso);
    const colOcaso = modo === 'islas' ? '#c8a38f' : '#d9a482';
    col.lerp(new THREE.Color(colOcaso), (ocaso || 0) * (1 - (horaDorada || 0) * 0.35) * (modo === 'islas' ? 0.68 : 0.85));
    col.lerp(new THREE.Color('#0d1526'), 1 - (diaLuz == null ? 1 : diaLuz));
    return col;
  }
  _aplicarHorizonteYAtmosfera() {
    const dia = this._dia == null ? 1 : this._dia;
    const niebla = this._calcularColorHorizonte(dia, this._ocaso || 0, this._calidezTarde || 0, this._horaDorada || 0);
    this._colorNiebla.copy(niebla);
    if (this.scene.fog) this.scene.fog.color.copy(niebla);
    this.scene.background = niebla.clone();
    if (this.cieloFoto) this.cieloFoto.ajustar(dia, this._ocaso || 0, this.dirSol || new THREE.Vector3(0.4, 0.7, 0.4), niebla);
    if (this.cieloIslas) this.cieloIslas.ajustar({ horizonte: niebla, niebla: this._niebla });
    if (this.cieloDinamico) this.cieloDinamico.ajustar({ horizonte: niebla, niebla: this._niebla });
    if (this.atmosferaVol) actualizarAtmosferaVolumetrica(this.atmosferaVol, { colorHorizonte: niebla });
    this._actualizarBrumaCalida();
    this._sincronizarAtmosferaVegetacion();
  }
  _sincronizarAtmosferaVegetacion() {
    if (!this.vegetacion || !this.vegetacion.setAtmosferaFria) return;
    const modo = this.modoCielo || 'dinamico';
    const bioma = this.esc && this.esc.terreno && this.esc.terreno.bioma;
    const clima = this.esc && this.esc.ambiente && this.esc.ambiente.clima;
    const nv = this._niebla == null ? 0.25 : THREE.MathUtils.clamp(this._niebla, 0, 1);
    const ocaso = this._ocaso || 0;
    let frio = modo === 'islas' ? 0.76 : modo === 'foto' ? 0.42 : (bioma === 'nevado' ? 0.44 : bioma === 'desierto' ? 0.0 : 0.14);
    frio += nv * 0.42;
    if (clima === 'niebla' || clima === 'lluvia' || clima === 'tormenta' || clima === 'nieve') frio += 0.34;
    frio = THREE.MathUtils.clamp(frio * (1 - 0.28 * ocaso), 0, 1);
    this.vegetacion.setAtmosferaFria(frio);
  }
  // modo: 'dinamico' (nubes animadas + sol HDR + estrellas, por defecto), 'foto' (fotos 360°), 'islas' (islas flotantes PBR) o 'procedural' (Sky clásico)
  // y 'volumetrico' (AllWeatherJS: nubes volumétricas que siguen al clima; si el equipo no puede, queda el dinámico)
  setCielo(modo) {
    if (modo === 'volumetrico' && !cieloVolumetricoDisponible(this.renderer)) {
      console.warn('[cielo] El cielo volumétrico necesita WebGL 2 con EXT_color_buffer_float; se usa el dinámico.');
      modo = 'dinamico';
    }
    this.modoCielo = modo === 'foto' ? 'foto' : modo === 'islas' ? 'islas' : modo === 'procedural' ? 'procedural' : modo === 'volumetrico' ? 'volumetrico' : 'dinamico';
    if (this.modoCielo !== 'volumetrico' && this.climaAW) this.climaAW.desactivarCielo();
    this._configurarClimaAW();
    const alCargar = () => { this._entornoPendiente = true; if (this.entornoAgua) this.entornoAgua.ultima = null; };
    if (this.modoCielo === 'foto') this.cieloFoto.cargar(alCargar);
    if (this.modoCielo === 'islas' && this.cieloIslas) this.cieloIslas.cargar(alCargar);
    this._mostrarCielo();
    this._aplicarHorizonteYAtmosfera();
    this._entornoPendiente = true;
    if (this.entornoAgua) this.entornoAgua.ultima = null;
  }
  _mostrarCielo() {
    // El volumétrico se dibuja solo (fondo opaco al fondo de la escena); mientras carga se ve el dinámico
    const vol = this.modoCielo === 'volumetrico';
    const volListo = vol && !!(this.climaAW && this.climaAW.cielo);
    const din = this.modoCielo === 'dinamico' || (vol && !volListo);
    const foto = this.modoCielo === 'foto';
    const islas = this.modoCielo === 'islas';
    if (this.cieloDinamico) this.cieloDinamico.malla.visible = din;
    this.cieloFoto.malla.visible = foto;
    if (this.cieloIslas) this.cieloIslas.malla.visible = islas;
    this.cielo.visible = !din && !foto && !islas && !volListo && (this._dia == null ? 1 : this._dia) > 0.02;
  }
  // Fuerza de las sombras de nubes (0–1): en dinámico y procedural sigue al deslizador de nubes; en fotos/islas, suave constante.
  _sombraNubes() {
    if (!this.fotorrealismo.atmosfera) return 0;
    const a = this.esc && this.esc.ambiente;
    if (!a || a.sombrasNubes === false || this.o.sombrasNubes === false) return 0;
    if (this.modoCielo === 'volumetrico' && this.climaAW && this.climaAW.cielo) return 0; // usa las sombras reales
    const base = (this.modoCielo === 'foto' || this.modoCielo === 'islas') ? 0.65 : Math.min(1, (a.nubes == null ? 0.45 : a.nubes) * 1.6);
    return base * (a.sombrasNubes == null ? 1 : +a.sombrasNubes) * (this._dia == null ? 1 : this._dia);
  }
  _ajustarLuzCielo() {
    if (!this.fotorrealismo.ibl) { this.scene.environment = null; return; }
    if (!this.scene.environment) return;
    const dia = this._dia == null ? 1 : this._dia;
    const fAmbMediodia = 1 - 0.22 * (this._mediodia || 0);
    const mAmb = this.iluminacion && this.iluminacion.intensidadAmbiente != null ? this.iluminacion.intensidadAmbiente : 1.0;
    this._baseEnvInt = (0.28 + 0.44 * dia) * fAmbMediodia * this._relleno(dia) * mAmb;   // el cielo aclara las caras a la sombra sin quemar el resto
    const p = THREE.MathUtils.clamp(this._profCueva || 0, 0, 1);
    const fEnv = 0.02 + 0.98 * Math.pow(1 - p, 1.55);
    this.scene.environmentIntensity = this._baseEnvInt * fEnv;
  }
  setNubes(n) { // 0–1
    const u = this.cielo.material.uniforms;
    if (u.cloudCoverage) { u.cloudCoverage.value = n; u.cloudDensity.value = 0.25 + n * 0.4; }
    if (this.cieloDinamico) {
      this.cieloDinamico.ajustar({ nubes: n });
      this._entornoPendiente = true;
    }    if (this.climaAW) this._configurarClimaAW();
  }
  crearMaterialAgua(opts) {
    this._cacheAgua = this._cacheAgua || {};
    if (opts && opts.clave && this._cacheAgua[opts.clave]) return this._cacheAgua[opts.clave];
    const m = materialAgua(Object.assign({ tiempo: this.tiempoAgua, calidad: this.o.calidad }, opts));
    if (m.userData.u.uDirSol && this.dirSol) { m.userData.u.uDirSol.value.copy(this.dirSol); m.userData.u.uColorSol.value.copy(this.sol.color).multiplyScalar((this._intensidadSol || this.sol.intensity) / 2.75); }
    if (this.entornoAgua.textura) m.envMap = this.entornoAgua.textura;
    this.matsAgua.push(m); this._entornoPendiente = true;
    if (opts && opts.clave) this._cacheAgua[opts.clave] = m;
    return m;
  }
  crearMaterialHielo(opts) {
    this._cacheHielo = this._cacheHielo || {};
    if (opts && opts.clave && this._cacheHielo[opts.clave]) return this._cacheHielo[opts.clave];
    const m = materialAguaCongelada(Object.assign({ calidad: this.o.calidad }, opts));
    if (m.userData.u.uDirSol && this.dirSol) { m.userData.u.uDirSol.value.copy(this.dirSol); m.userData.u.uColorSol.value.copy(this.sol.color).multiplyScalar((this._intensidadSol || this.sol.intensity) / 2.75); }
    if (this.entornoAgua.textura) m.envMap = this.entornoAgua.textura;
    this.matsAgua.push(m); this._entornoPendiente = true;
    if (opts && opts.clave) this._cacheHielo[opts.clave] = m;
    return m;
  }
  setNiebla(n) { // 0–1
    const nv = n == null ? 0.35 : THREE.MathUtils.clamp(Number(n), 0, 1);
    this._niebla = nv;
    if (this.climaAW) this._configurarClimaAW();
    if (!this.fotorrealismo.atmosfera) {
      this.scene.fog = null;
    } else {
      const tam = this.esc ? this.esc.terreno.tam : 1024;
      const dens = calcularDensidadFogExp2(nv, tam);
      if (!this.scene.fog || !this.scene.fog.isFogExp2) {
        this.scene.fog = new THREE.FogExp2(this._colorNiebla, dens);
      } else {
        this.scene.fog.color.copy(this._colorNiebla);
        this.scene.fog.density = dens;
      }
    }
    if (this.cieloDinamico) this.cieloDinamico.ajustar({ niebla: nv, horizonte: this._colorNiebla });
    if (this.cieloIslas) this.cieloIslas.ajustar({ niebla: nv, horizonte: this._colorNiebla });
    if (this.atmosferaVol) {
      this.atmosferaVol.visible = !!(this.fotorrealismo.atmosfera && nv > 0.002);
      actualizarAtmosferaVolumetrica(this.atmosferaVol, {
        intensidad: nv * (0.2 + 0.8 * (this._dia == null ? 1 : this._dia))
      });
    }
    this._actualizarBrumaCalida();
    this._sincronizarAtmosferaVegetacion();
  }
  _actualizarBrumaCalida() {
    const activo = !!(this.fotorrealismo && this.fotorrealismo.atmosfera);
    const dia = this._dia == null ? 1 : this._dia;
    const oc = this._ocaso || 0;
    const ct = this._calidezTarde == null ? 0.45 : this._calidezTarde;
    const nieblaVal = this._niebla == null ? 0.25 : this._niebla;
    const nC = THREE.MathUtils.clamp(nieblaVal, 0, 1);
    const pCueva = THREE.MathUtils.clamp(this._profCueva || 0, 0, 1);
    const fCueva = Math.pow(1 - pCueva, 1.5);
    const bioma = this.esc && this.esc.terreno && this.esc.terreno.bioma;
    // Sincronizado con el horizonte gris-azulado del skybox activo para fundir las colinas lejanas
    if (!this._colorBrumaCalida) this._colorBrumaCalida = new THREE.Color('#b6c8d6');
    if (this._colorNiebla) {
      this._colorBrumaCalida.copy(this._colorNiebla);
      if (oc > 0.02) this._colorBrumaCalida.lerp(new THREE.Color('#dfb089'), oc * 0.24);
    } else {
      const colBase = bioma === 'desierto' ? '#d4c8b4' : bioma === 'nevado' ? '#cadbe9' : '#b2c7d6';
      this._colorBrumaCalida.set(colBase)
        .lerp(new THREE.Color('#dfb089'), oc * 0.35)
        .lerp(new THREE.Color('#131d30'), 1 - dia);
    }
    const intensidad = (activo && nC > 0.001)
      ? Math.pow(nC, 0.72) * (0.24 + 0.76 * dia) * (0.82 + 0.18 * ct) * fCueva
      : 0;
    let baseAltura = 4.0;
    if (this.esc && this.esc.terreno) {
      const ini = (this.esc.elementos || []).find(e => e.tipo === 'inicio');
      baseAltura = ini ? E.alturaEn(this.esc, ini.x, ini.z) : E.alturaEn(this.esc, 0, 0);
      if (!Number.isFinite(baseAltura)) baseAltura = this._rango ? Math.max(0, this._rango.min) : 4.0;
    }
    const uT = this.terreno && this.terreno.material && this.terreno.material.userData && this.terreno.material.userData.u;
    if (uT) {
      if (uT.uNeblinaCalida) uT.uNeblinaCalida.value = intensidad;
      if (uT.uColorBrumaCalida) uT.uColorBrumaCalida.value.copy(this._colorBrumaCalida);
      if (uT.uBaseAltura) uT.uBaseAltura.value = baseAltura;
      if (uT.uHumidoLadera) uT.uHumidoLadera.value = (bioma === 'desierto' || bioma === 'volcanico') ? 0.12 : 1.0;
    }
    setAtmosferaRocas(intensidad, this._colorBrumaCalida, baseAltura);
  }
  setFoco(x, z, radio) {
    this.foco.set(x, this.esc ? E.alturaEn(this.esc, x, z) : 0, z);
    if (radio) this.radioSombra = radio;
    this._colocarSol();
  }
  _colocarSol(camara) {
    if (!this.dirSol) return;
    const r = this.radioSombra || 200;
    const tam = this.esc ? this.esc.terreno.tam : 1024;
    if (this.csm) {
      this.csm.actualizar(camara || this._ultimaCamara, this.dirSol, this.foco, r, tam);
    } else {
      this.sol.position.copy(this.foco).addScaledVector(this.dirSol, r * 3);
      this.sol.target.position.copy(this.foco);
      const c = this.sol.shadow.camera;
      c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = r * 7;
      c.updateProjectionMatrix();
    }
    actualizarLuzRebote(this.luzRebote, this.dirSol, this.foco, r, this._dia, this._ocaso, this.fotorrealismo.ibl, {
      horaDorada: this._horaDorada || 0,
      mediodia: this._mediodia || 0
    });
    const mAmb = this.iluminacion && this.iluminacion.intensidadAmbiente != null ? this.iluminacion.intensidadAmbiente : 1.0;
    if (this.luzRebote) {
      this._baseReboteInt = this.luzRebote.intensity * this._relleno(this._dia == null ? 1 : this._dia) * mAmb;
      const p = THREE.MathUtils.clamp(this._profCueva || 0, 0, 1);
      this.luzRebote.intensity = this._baseReboteInt * Math.pow(1 - p, 1.8);
    }
  }

  // Oclusión subterránea real: al entrar en una cueva atenúa progresivamente el cielo (IBL/hemi),
  // el rebote exterior sin sombras y la filtración solar/niebla diurna para que la luz venga
  // de forma clara e inequívoca desde la puerta de entrada y las antorchas/braseros.
  _aplicarOclusionCueva() {
    const p = THREE.MathUtils.clamp(this._profCueva || 0, 0, 1);
    const ext = 1 - p;
    const fHemi = 0.03 + 0.97 * Math.pow(ext, 1.45);
    const fEnv = 0.02 + 0.98 * Math.pow(ext, 1.55);
    const fPlana = 0.04 + 0.96 * Math.pow(ext, 1.45);
    const fReb = Math.pow(ext, 1.8);
    const fSol = 0.02 + 0.98 * Math.pow(ext, 1.35);

    if (this._baseHemiInt != null) this.hemi.intensity = this._baseHemiInt * fHemi;
    if (this._basePlanaInt != null) this.luzPlana.intensity = this._basePlanaInt * fPlana;
    if (this.luzRebote && this._baseReboteInt != null) this.luzRebote.intensity = this._baseReboteInt * fReb;
    if (this.scene.environment && this._baseEnvInt != null) this.scene.environmentIntensity = this._baseEnvInt * fEnv;
    if (this._baseSolInt != null && this._baseSolColor) {
      const solInt = this._baseSolInt * fSol;
      if (this.csm) this.csm.aplicarLuz(this._baseSolColor, solInt);
      else this.sol.intensity = solInt;
    }
    if (this.scene.fog && this._colorNiebla) {
      if (!this._colorNieblaCueva) this._colorNieblaCueva = new THREE.Color('#090b10');
      this.scene.fog.color.copy(this._colorNiebla).lerp(this._colorNieblaCueva, p * 0.94);
    }
    this._actualizarBrumaCalida();
    this._habiaOclusionCueva = p > 0.001;
  }

  _actualizarOclusionCueva(camara, dt) {
    let profObj = 0;
    // Un juego puede decir él mismo cuánto se está dentro de una cueva (0 fuera … 1 al fondo): p. ej. con la cámara
    // fuera, de lado, y el personaje dentro (opción profundidadCueva: () => número)
    if (typeof this.o.profundidadCueva === 'function') profObj = THREE.MathUtils.clamp(+this.o.profundidadCueva() || 0, 0, 1);
    else if (camara && this.sdk && typeof this.sdk.estaEnCueva === 'function') {
      const en = this.sdk.estaEnCueva(camara.position.x, camara.position.y, camara.position.z, 0.9);
      if (en && en.q) {
        let dBoca = Math.max(0, en.q.sDist || 0);
        if (en.cv && en.cv.tunel && en.cv.longitudTotal) {
          dBoca = Math.min(dBoca, Math.max(0, en.cv.longitudTotal - (en.q.sDist || 0)));
        }
        const zTrans = Math.max(7.5, Math.min(18.0, (en.q.halfW || 6) * 1.45));
        const u = THREE.MathUtils.clamp(dBoca / zTrans, 0, 1);
        const s = u * u * (3 - 2 * u);
        // Incluso justo bajo el dintel ya estamos a resguardo del cielo abierto; hacia el fondo alcanza 1.0
        profObj = 0.28 + 0.72 * s;
      }
    }
    const prev = this._profCueva || 0;
    const k = dt > 0 ? (1 - Math.exp(-6.0 * dt)) : 1;
    const sig = prev + (profObj - prev) * k;
    this._profCueva = Math.abs(sig - profObj) < 0.0005 ? profObj : sig;
    if (this._profCueva > 0.0005 || this._habiaOclusionCueva) {
      this._aplicarOclusionCueva();
    }
  }

  // --- API pública del motor de fotorrealismo (usada por Editor, Visor y cualquier juego futuro) ---
  getFotorrealismo() {
    return Object.assign({}, this.fotorrealismo);
  }
  setModoFotorrealismo(activado) {
    const v = !!activado;
    return this.setFotorrealismo({ ibl: v, pbr: v, geometria: v, atmosfera: v, post: v });
  }
  setPerfilRendimiento(id) {
    const p = PERFILES_RENDIMIENTO[id] || PERFILES_RENDIMIENTO.equilibrado;
    return this.setFotorrealismo({
      perfil: p.id,
      csm: p.csm,
      bloom: p.bloom,
      ssao: p.ssao
    });
  }
  setComparadorDividido(activo, split) {
    this.comparador.activo = !!activo;
    if (typeof split === 'number') this.comparador.split = THREE.MathUtils.clamp(split, 0.05, 0.95);
    return this.getComparadorDividido();
  }
  getComparadorDividido() {
    return { activo: this.comparador.activo, split: this.comparador.split };
  }
  setPixelRatio(valor) {
    return this.setFotorrealismo({ pixelRatio: valor });
  }
  setFotorrealismo(parcial, opts) {
    opts = opts || {};
    const antes = Object.assign({}, this.fotorrealismo);
    const sig = normalizarPilares(Object.assign({}, this.fotorrealismo, parcial));
    this.fotorrealismo = sig;
    if (this.esc && this.esc.ambiente && opts.persistir !== false) {
      const guardado = Object.assign({}, sig);
      if (guardado.pixelRatio === 'auto') delete guardado.pixelRatio;
      this.esc.ambiente.fotorrealismo = guardado;
    }

    // Mejora 4: Pack PBR Poly Haven 2K por bioma (con caché IndexedDB)
    setPackPBR(sig.packPbr, this.esc && this.esc.terreno && this.esc.terreno.bioma);

    // Pilar 2: PBR 2K (Poly Haven / respaldo procedural Canvas) + uv2
    pbrGlobalActivo = sig.pbr;
    setPBRRocas(sig.pbr);
    for (const m of cacheFotos.values()) {
      if (m && m.userData && m.userData.aplicarPBR) m.userData.aplicarPBR(sig.pbr);
    }
    for (const ma of this.matsAgua || []) {
      if (ma && ma.normalScale) ma.normalScale.set(sig.pbr ? 0.4 : 0.06, sig.pbr ? 0.4 : 0.06);
    }
    this._sincronizarShaderTerreno();

    // Pilar 1: IBL PMREM + sol rasante + Hemisphere + luz de rebote cálida
    this._entornoPendiente = true;
    if (!sig.ibl) {
      this.scene.environment = null;
    } else if (this.entornoAgua && this.entornoAgua.textura && this.o.luzCielo !== false) {
      this.scene.environment = this.entornoAgua.textura;
    }
    if (this.hora != null) this.setHora(this.hora);

    // Pilar 3: Geometría orgánica / biselada + sombras de contacto AO + ruptura de patrones
    if (this._matCamino && this._matCamino.userData && this._matCamino.userData.u) {
      this._matCamino.userData.u.uRuptura.value = sig.geometria ? 1 : 0;
    }
    if (this.pradera) {
      const prefPradera = this.o.pradera !== false;
      this.pradera.setVisible(prefPradera && sig.geometria);
      if (this.pradera.setSombras) {
        this.pradera.setSombras(sig.post && this.o.calidad !== 'baja' && sig.perfil !== 'movil');
      }
    }
    if (this.bloquesAcantilado) this.bloquesAcantilado.visible = sig.geometria;
    if (this.detalleAcantilado) this.detalleAcantilado.visible = sig.geometria;
    this.gElementos.traverse(o => { if (o.userData && o.userData.esContactoAO) o.visible = sig.geometria; });
    if (this.esc && antes.geometria !== sig.geometria && !opts.sinReconstruir) {
      this.reconstruirElementos();
    }

    // Pilar 4: Atmósfera FogExp2 + capas de bruma y haces volumétricos de fondo
    if (this.atmosferaVol) this.atmosferaVol.visible = sig.atmosfera;
    this.setNiebla(this._niebla != null ? this._niebla : (this.esc ? this.esc.ambiente.niebla : 0.35));

    // Mejora 1: Sombras en cascada (CSM) + perfil de rendimiento
    if (this.csm) {
      this.csm.configurar({
        activo: sig.csm && sig.post,
        sombras: sig.post && this.o.calidad !== 'baja',
        perfil: sig.perfil,
        calidad: this.o.calidad
      });
      this.csm.aplicarLuz(this.sol.color, this._intensidadSol || 2.4);
      this._colocarSol();
    }

    // Pilar 5 + Mejora 2: ACESFilmic, sRGB, PCFShadowMap, órbita suave y EffectComposer (Bloom + SSAO + Color Grading)
    aplicarPostprocesado(this.renderer, this.sol, this.o.controles, sig.post, {
      calidad: this.o.calidad,
      perfil: sig.perfil,
      pixelRatio: sig.pixelRatio,
      factorResolucion: this.resolucion ? this.resolucion.factor : 1,
      dia: this._dia == null ? 1 : this._dia,
      scene: this.scene
    });
    if (this.post) {
      const perf = PERFILES_RENDIMIENTO[sig.perfil] || PERFILES_RENDIMIENTO.equilibrado;
      this.post.configurar({
        activo: sig.post,
        bloom: sig.bloom,
        ssao: sig.ssao,
        vignette: sig.post && perf.vignette
      });
    }

    if (this.o.alCambiarFotorrealismo) this.o.alCambiarFotorrealismo(this.getFotorrealismo());
    return this.getFotorrealismo();
  }
  _sincronizarShaderTerreno() {
    const uT = this.terreno && this.terreno.material && this.terreno.material.userData && this.terreno.material.userData.u;
    if (uT) {
      if (uT.uPbrActivo) uT.uPbrActivo.value = this.fotorrealismo.pbr ? 1 : 0;
      if (uT.uRuptura) uT.uRuptura.value = this.fotorrealismo.geometria ? 1 : 0;
      if (uT.uReboteActivo) uT.uReboteActivo.value = this.fotorrealismo.ibl ? 1 : 0;
    }
    this._actualizarBrumaCalida();
  }

  // Intercambio instantáneo por fotograma para el comparador en pantalla dividida (sin reconstruir geometría)
  _estadoSinRealismoRapido(sinRealismo) {
    const uT = this.terreno && this.terreno.material && this.terreno.material.userData && this.terreno.material.userData.u;
    const uC = this._matCamino && this._matCamino.userData && this._matCamino.userData.u;
    if (sinRealismo) {
      this._snapSplit = {
        env: this.scene.environment,
        fog: this.scene.fog,
        atmVis: this.atmosferaVol ? this.atmosferaVol.visible : false,
        bloquesVis: this.bloquesAcantilado ? this.bloquesAcantilado.visible : false,
        hemiInt: this.hemi.intensity,
        rebInt: this.luzRebote.intensity,
        planaInt: this.luzPlana.intensity,
        tm: this.renderer.toneMapping,
        exp: this.renderer.toneMappingExposure,
        sm: this.renderer.shadowMap.enabled,
        pbr: uT && uT.uPbrActivo ? uT.uPbrActivo.value : 1,
        rup: uT && uT.uRuptura ? uT.uRuptura.value : 1,
        reb: uT && uT.uReboteActivo ? uT.uReboteActivo.value : 1,
        bruma: uT && uT.uNeblinaCalida ? uT.uNeblinaCalida.value : 0,
        cRup: uC && uC.uRuptura ? uC.uRuptura.value : 1,
        solInt: this.sol.intensity,
        c1Int: this.csm && this.csm.sol1 ? this.csm.sol1.intensity : 0,
        c2Int: this.csm && this.csm.sol2 ? this.csm.sol2.intensity : 0,
        cieloReal: this.cieloDinamico ? this.cieloDinamico.uniforms.uRealismo.value : 1
      };
      this.scene.environment = null;
      this.scene.fog = null;
      if (this.atmosferaVol) this.atmosferaVol.visible = false;
      if (this.bloquesAcantilado) this.bloquesAcantilado.visible = false;
      if (this.detalleAcantilado) this.detalleAcantilado.visible = false;
      if (this.cieloDinamico) this.cieloDinamico.uniforms.uRealismo.value = 0;
      this.hemi.intensity = 0;
      this.luzRebote.intensity = 0;
      const dia = this._dia == null ? 1 : this._dia;
      this.luzPlana.intensity = 0.35 + 0.65 * dia;
      this.sol.intensity = 0.15 + 1.8 * dia;
      if (this.csm) {
        if (this.csm.sol1) this.csm.sol1.intensity = 0;
        if (this.csm.sol2) this.csm.sol2.intensity = 0;
      }
      this.renderer.shadowMap.enabled = false;
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      if (uT) {
        if (uT.uPbrActivo) uT.uPbrActivo.value = 0;
        if (uT.uRuptura) uT.uRuptura.value = 0;
        if (uT.uReboteActivo) uT.uReboteActivo.value = 0;
        if (uT.uNeblinaCalida) uT.uNeblinaCalida.value = 0;
      }
      setAtmosferaRocas(0);
      if (uC && uC.uRuptura) uC.uRuptura.value = 0;
    } else if (this._snapSplit) {
      const s = this._snapSplit;
      this.scene.environment = s.env;
      this.scene.fog = s.fog;
      if (this.atmosferaVol) this.atmosferaVol.visible = s.atmVis;
      if (this.bloquesAcantilado) this.bloquesAcantilado.visible = s.bloquesVis;
      if (this.detalleAcantilado) this.detalleAcantilado.visible = s.bloquesVis;
      if (this.cieloDinamico) this.cieloDinamico.uniforms.uRealismo.value = s.cieloReal;
      this.hemi.intensity = s.hemiInt;
      this.luzRebote.intensity = s.rebInt;
      this.luzPlana.intensity = s.planaInt;
      this.sol.intensity = s.solInt;
      if (this.csm) {
        if (this.csm.sol1) this.csm.sol1.intensity = s.c1Int;
        if (this.csm.sol2) this.csm.sol2.intensity = s.c2Int;
      }
      this.renderer.shadowMap.enabled = s.sm;
      this.renderer.toneMapping = s.tm;
      this.renderer.toneMappingExposure = s.exp;
      if (uT) {
        if (uT.uPbrActivo) uT.uPbrActivo.value = s.pbr;
        if (uT.uRuptura) uT.uRuptura.value = s.rup;
        if (uT.uReboteActivo) uT.uReboteActivo.value = s.reb;
        if (uT.uNeblinaCalida) uT.uNeblinaCalida.value = s.bruma;
      }
      setAtmosferaRocas(s.bruma);
      if (uC && uC.uRuptura) uC.uRuptura.value = s.cRup;
      this._snapSplit = null;
    }
  }

  // Presupuesto dinámico de luces puntuales/foco activas para no exceder jamás MAX_FRAGMENT_UNIFORM_VECTORS (256) en WebGL
  // Un foco con sombra (la boca de una cueva) rehace su mapa en cada fotograma, esté donde esté: solo si se ve lo que alumbra
  _sombrasDeFocos(camara) {
    let vista = null;
    for (const l of this._lucesSpot || []) {
      if (!l.castShadow) continue;
      let ver = l.visible && l.intensity > 0.005;
      if (ver && l.distance > 0 && !this.o.editor && !this._calentando) {
        if (!vista) { camara.updateMatrixWorld(); vista = _vistaFocos.setFromProjectionMatrix(_mFocos.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse)); }
        _esferaFocos.center.setFromMatrixPosition(l.matrixWorld); _esferaFocos.radius = l.distance;
        ver = vista.intersectsSphere(_esferaFocos) && _esferaFocos.center.distanceTo(camara.position) < l.distance * 4 + 40;
      }
      l.shadow.autoUpdate = ver;
    }
  }
  _aplicarPresupuestoLuces(camara) {
    if (!this.scene) return;
    const ahora = this.reloj || 0;
    if (this._lucesDinamicasSucias || !this._lucesPuntuales || !this._lucesSpot || (ahora - (this._tScanLuces || -9) > 1.5)) {
      const pts = [];
      const spots = [];
      this.scene.traverse(o => {
        if (o.isPointLight) pts.push(o);
        else if (o.isSpotLight) spots.push(o);
      });
      this._lucesPuntuales = pts;
      this._lucesSpot = spots;
      this._lucesDinamicasSucias = false;
      this._tScanLuces = ahora;
    }
    // Cada luz se calcula en todos los píxeles, alcance o no. Una app puede pedir un tope menor con `o.maxLuces`
    // (cambiarlo en marcha obliga a recompilar los materiales: mejor fijarlo al cargar).
    const MAX_PT = Number.isFinite(this.o.maxLuces) ? Math.max(0, this.o.maxLuces) : 10;
    const MAX_SP = 2;
    const pts = this._lucesPuntuales;
    const spots = this._lucesSpot;
    if (pts.length <= MAX_PT && spots.length <= MAX_SP) {
      for (let i = 0; i < pts.length; i++) pts[i].visible = true;
      for (let i = 0; i < spots.length; i++) spots[i].visible = true;
      return;
    }
    if (!this._vTmpLuz) this._vTmpLuz = new THREE.Vector3();
    const vTmp = this._vTmpLuz;
    const cp = camara ? camara.position : null;

    const priorizar = (lista, limite) => {
      if (lista.length <= limite) {
        for (let i = 0; i < lista.length; i++) lista[i].visible = true;
        return;
      }
      const cand = [];
      for (let i = 0; i < lista.length; i++) {
        const l = lista[i];
        if (l.intensity <= 0.005) { l.visible = false; continue; }
        l.getWorldPosition(vTmp);
        const d2 = cp ? vTmp.distanceToSquared(cp) : 0;
        const alc = Math.max(8, l.distance || 24);
        // Puntuación: prioriza luces dentro de su alcance y cercanas a la cámara
        const score = d2 / (alc * alc * 0.35 + 16);
        cand.push({ l, score });
      }
      cand.sort((a, b) => a.score - b.score);
      for (let i = 0; i < cand.length; i++) {
        cand[i].l.visible = i < limite;
      }
    };
    priorizar(pts, MAX_PT);
    priorizar(spots, MAX_SP);
  }

  _asegurarPost(camara) {
    if (this.post) return;
    const f = this.fotorrealismo;
    const perf = PERFILES_RENDIMIENTO[f.perfil] || PERFILES_RENDIMIENTO.equilibrado;
    this.post = new PipelinePostprocesado(this.renderer, this.scene, camara, {
      activo: f.post,
      bloom: f.bloom,
      ssao: f.ssao,
      vignette: f.post && perf.vignette,
      directo: this.o.efectos === false // sin búferes de efectos
    });
    this.post.colores = this.colores;
    this.post.actualizarAtmosfera(this._dia, this._ocaso, this._calidezTarde, this._mediodia);
  }

  // Deja la escena lista para dibujarse sin tirones, cediendo el paso al navegador (la página no se congela):
  // termina los pueblos cercanos, pide todos los programas gráficos a la vez (al dibujar se compilarían de uno en uno,
  // bloqueando) y sube las texturas por tandas. Se puede repetir tras añadir cosas: lo ya preparado no cuesta.
  // Mientras tanto no se debe dibujar. opciones: { maximo: ms que se espera como mucho en cada fase }
  async preparar(camara, opciones) {
    const maximo = (opciones && opciones.maximo) || 12000, tiempos = this.tiemposPreparar = {}; // ms de cada fase
    let tFase = performance.now();
    const fase = n => { const t = performance.now(); tiempos[n] = Math.round(t - tFase); tFase = t; if (this.o.alFasePreparar) this.o.alFasePreparar(n); };
    const ceder = () => new Promise(r => setTimeout(r, 0));
    const testigo = this.o.testigo || null; // js/diagnostico-grafico.js: vigila la carga paso a paso
    if (testigo) testigo('completar pueblos, hierba y animales');
    camara.updateMatrixWorld();
    this.actualizar(0.05, camara);
    this._montesAlDia(camara);
    const cp = camara.position, pueblos = () => (this.esc && this.o.pueblosReales !== false ? this.esc.elementos : []).some(el => el.tipo === 'pueblo' && el.props.cfg &&
      !(this.pueblosVivos && this.pueblosVivos.has(el.id)) && Math.hypot(cp.x - el.x, cp.y - E.alturaEn(this.esc, el.x, el.z), cp.z - el.z) <= 900);
    for (const fin = performance.now() + maximo; pueblos() && performance.now() < fin;) {
      this._tPueblos = 1;
      this._pueblosCerca(camara, 0);
      await new Promise(r => setTimeout(r, 15));
    }
    for (const fin = performance.now() + Math.min(6000, maximo); this.animales.pendientes && performance.now() < fin;) { this.animales.actualizar(0.02, camara); await new Promise(r => setTimeout(r, 15)); }
    await this._escenaCompleta(camara, Math.min(4000, maximo));
    const retirarHierba = this.pradera.muestras ? this.pradera.muestras() : null;
    if (this.pradera.plantas && this.pradera.plantas.densidad(this.esc)) await this.pradera.plantas.preparar(ceder);
    if (this.o.recorteLejano && !this.o.editor) aligerarSombras(this.gElementos);
    unaPasada(this.scene);
    fase('piezas');
    this._aplicarPresupuestoLuces(camara);
    this._asegurarPost(camara);
    this.scene.updateMatrixWorld();
    // El programa depende de adónde se dibuja (con efectos, a un búfer sin corrección de color): se compila para ese
    // (sin efectos pero con agua realista, para el búfer del agua, que es quien dibuja la escena)
    const r = this.renderer, antes = r.getRenderTarget(), w = this.lagosWatery, conEfectos = this.post.usaComposer();
    const bufferAgua = !conEfectos && w && (w.activos.length || w._lamina) ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
    r.setRenderTarget(conEfectos ? this.post.composer.readBuffer : bufferAgua);
    // El agua clásica de los lagos realistas está oculta, pero saldrá cuando un monte los tape: se prepara también
    const conAgua = w && w.estado === 'listo' && w.activos.length;
    if (conAgua) w._mostrarClasicos(new Set());
    const texturas = new Set(), cielos = [];
    this.scene.traverseVisible(o => {
      if (!o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        for (const k in m) { const t = m[k]; if (t && t.isTexture) texturas.add(t); }
        if (m.uniforms) for (const k in m.uniforms) { const t = m.uniforms[k] && m.uniforms[k].value; if (t && t.isTexture) texturas.add(t); }
      }
    });
    const cola = new ColaTexturas(texturas, r); // las fotos se van descomprimiendo mientras se compila
    // compile() también compila lo oculto: los otros cielos no van a salir, se dejan fuera
    this.scene.traverse(o => { if (o.isMesh && !o.visible && (o.renderOrder <= -500 || o === this.cielo) && o.material) cielos.push([o, o.material]); });
    let listos;
    for (const [o] of cielos) o.material = null;
    try { listos = testigo ? this._compilarUnoAUno(camara, testigo) : r.compileAsync(this.scene, camara); } finally { r.setRenderTarget(antes); for (const [o, m] of cielos) o.material = m; }
    await Promise.race([listos, new Promise(res => setTimeout(res, maximo))]);
    if (bufferAgua) bufferAgua.dispose();
    fase('programas');

    await cola.subir(r, ceder, testigo);
    fase('texturas');
    if (testigo) testigo('calentar');
    if (this.o.calentar !== false) this._calentar(camara);
    fase('sombras');
    if (testigo) testigo('acabar la carga');
    if (conAgua) { w._mostrarClasicos(new Set(w.activos)); w._clasicas = false; }
    if (retirarHierba) retirarHierba();
  }
  // Con testigo: un material cada vez, para saber cuál falla
  _compilarUnoAUno(camara, testigo) {
    const vistos = new Set(), objetos = [];
    this.scene.traverse(o => { if (o.material && !o.isLight) objetos.push(o); });
    for (const o of objetos) {
      const m = [].concat(o.material)[0], clave = [m.uuid, !!o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh, !!o.receiveShadow].join();
      if (vistos.has(clave)) continue; vistos.add(clave);
      const hijos = o.children; o.children = [];
      try { testigo('programa ' + nombrar(o, m)); this.renderer.compile(o, camara, this.scene); } finally { o.children = hijos; }
    }
  }
  // Espera a que terminen de llegar las piezas que se cargan aparte (casas y farolas de los pueblos, modelos) y a que
  // la hierba esté sembrada alrededor
  async _escenaCompleta(camara, maximo) {
    const cuantos = () => { let n = 0; this.scene.traverse(() => { n++; }); return n; };
    const fin = performance.now() + maximo;
    for (let n = -1, quieta = 0; quieta < 6 && performance.now() < fin;) {
      this.actualizar(0.05, camara);
      const m = cuantos(), sembrando = this.o.pradera !== false && this.pradera._pendiente;
      quieta = m === n && !sembrando && !(this.lagosWatery && this.lagosWatery.estado === 'cargando') ? quieta + 1 : 0;
      n = m;
      await new Promise(r => setTimeout(r, sembrando ? 0 : 40));
    }
  }
  // Un fotograma que no se ve: pasa por la gráfica una malla de cada material, también las que ahora quedan fuera de
  // cuadro, sin dibujar ningún triángulo. Compila lo que compile() no alcanza (los programas de las sombras y los del agua)
  // El recorte por distancia se aparta mientras tanto: volvería a ocultar las muestras y, al devolverles su máscara, se
  // quedarían a la vista para siempre
  _calentar(camara) {
    const r = this.renderer, muestra = new Map(), vistos = new Set(), recorta = this.o.recorteLejano;
    if (this.recorte) this.recorte.restaurar();
    this.o.recorteLejano = false; this._calentando = true;
    this.scene.traverseVisible(o => {
      if (!o.isMesh || !o.material) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const clave = [m.uuid, o.isInstancedMesh ? 1 : 0, o.instanceColor ? 1 : 0, o.isSkinnedMesh ? 1 : 0, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0].join();
      if (vistos.has(clave)) return;
      vistos.add(clave);
      muestra.set(o, { mascara: o.layers.mask, recorte: o.frustumCulled });
    });
    const dibujar = r.renderBufferDirect;
    try {
      for (const o of muestra.keys()) { o.frustumCulled = false; o.layers.enable(0); }
      r.renderBufferDirect = function (cam, escena, geo, mat, obj, grupo) {
        if (!muestra.has(obj)) return dibujar.call(this, cam, escena, geo, mat, obj, grupo);
        const rango = geo.drawRange, n = rango.count;
        rango.count = -1; // el programa y sus texturas se preparan; el dibujo no llega a hacerse
        try { return dibujar.call(this, cam, escena, geo, mat, obj, grupo); } finally { rango.count = n; }
      };
      if (this.csm) this.csm._turnoForzado = true;
      if (this.lagosWatery) this.lagosWatery.siempre = true;
      this.render(camara);
    } catch (e) {
      console.warn('[Escena3D] preparar:', e);
    } finally {
      if (this.lagosWatery) this.lagosWatery.siempre = false;
      this.o.recorteLejano = recorta; this._calentando = false;
      r.renderBufferDirect = dibujar;
      for (const [o, a] of muestra) { o.layers.mask = a.mascara; o.frustumCulled = a.recorte; }
      if (this.csm) this.csm._turnoForzado = true; // las sombras de ese fotograma salen incompletas: se rehacen todas
    }
  }

  // Resolución dinámica (js/resolucion-dinamica.js), si se pide con `o.resolucionDinamica`
  _ajustarResolucion() {
    const cfg = this.o.resolucionDinamica;
    if (!cfg || this.o.editor || (this.comparador && this.comparador.activo)) return;
    const base = resolverPixelRatio(this.fotorrealismo.pixelRatio, this.fotorrealismo.perfil);
    let cambio = false;
    if (!this.resolucion || this._cfgResolucion !== cfg || this._baseResolucion !== base) {
      if (!this.resolucion) this.resolucion = new ResolucionDinamica(cfg);
      this.resolucion.configurar(cfg, base / escalaPagina()); // `minima` va sin contar la reducción de la página
      this._cfgResolucion = cfg; this._baseResolucion = base;
      cambio = true;
    } else if (Math.abs(this.renderer.getPixelRatio() - base * this.resolucion.factor) > 0.01) {
      return; // otro la ha cambiado a propósito (WorldAPI.captureViews): no medir ni tocar
    }
    if (this.resolucion.fotograma(performance.now())) cambio = true;
    if (cambio) this.renderer.setPixelRatio(base * this.resolucion.factor);
  }

  // Render principal del motor (usa EffectComposer si aplica, y soporta comparador dividido en vivo)
  render(camara) {
    if (!camara) return;
    this._ultimaCamara = camara;
    this._ajustarResolucion();
    const ahora = performance.now(); this.colores.avanzar(Math.min(0.1, (ahora - (this._tColores || ahora)) / 1000)); this._tColores = ahora;
    const dentro = this.interiorEn(camara.position);
    if (dentro) {
      this._asegurarPost(camara);
      if (this.recorte) this.recorte.actualizar(camara, this.fotorrealismo.perfil, performance.now() / 1000);
      const sm = this.renderer.shadowMap, auto = sm.autoUpdate; sm.autoUpdate = false; sm.needsUpdate = false;
      this.post.factorResolucion = this.resolucion ? this.resolucion.factor : 1; this.post.dibujarEscena = null;
      this.interiores.dibujar(dentro, camara, () => this.post.render(camara));
      sm.autoUpdate = auto; return;
    }
    this._montesAlDia(camara);
    this._aplicarPresupuestoLuces(camara);
    this._sombrasDeFocos(camara);
    this._asegurarPost(camara);
    if (this.o.recorteLejano && !this.o.editor) {
      if (!this.recorte) { this.recorte = new RecorteLejano(this.scene, this.gElementos); if (this.csm) this.csm.luces.forEach(ajustarRecorte); }
      this.recorte.actualizar(camara, this.fotorrealismo.perfil, performance.now() / 1000);
    }
    // Las sombras se calculan una sola vez por fotograma, aunque la escena se dibuje varias (SSAO, agua realista):
    // el primer dibujo gasta needsUpdate y los demás reutilizan los mapas.
    const sm = this.renderer.shadowMap, dividido = this.comparador && this.comparador.activo;
    const sombrasAuto = sm.autoUpdate;
    if (!dividido && sombrasAuto) { sm.autoUpdate = false; sm.needsUpdate = true; }
    if (this.csm) this.csm.turnoSombras(camara, this.o.editor || dividido || !sombrasAuto);
    this.post.factorResolucion = this.resolucion ? this.resolucion.factor : 1;
    // lagos con agua realista: WateryJS dibuja la escena y compone el agua encima (si no toca, devuelve false)
    this.post.dibujarEscena = this.lagosWatery ? (cam, destino) => this.lagosWatery.dibujar(this.scene, cam, destino) : null;
    if (this.comparador && this.comparador.activo) {
      this.post.renderDividido(
        camara,
        this.comparador.split,
        () => this._estadoSinRealismoRapido(true),
        () => this._estadoSinRealismoRapido(false)
      );
    } else {
      this.post.render(camara);
    }
    sm.autoUpdate = sombrasAuto;
  }

  // --- Construcción completa ---
  construir(esc) {
    this.interiores.vaciar();
    this.esc = esc;
    if (!this.o.fotorrealismo && esc.ambiente && esc.ambiente.fotorrealismo) {
      this.fotorrealismo = normalizarPilares(esc.ambiente.fotorrealismo);
      pbrGlobalActivo = this.fotorrealismo.pbr;
      setPBRRocas(this.fotorrealismo.pbr);
    }
    setPackPBR(this.fotorrealismo.packPbr, esc.terreno && esc.terreno.bioma);
    this.pradera.usar(esc, this);
    this._muestrasCaminos = null;
    const amb = esc.ambiente || {};
    this.acimutSol = Number.isFinite(Number(amb.acimutSol)) ? ((Number(amb.acimutSol) % 360) + 360) % 360 : 0;
    this.iluminacion = {
      exposicion: amb.exposicion == null ? 1.0 : THREE.MathUtils.clamp(Number(amb.exposicion), 0.25, 2.2),
      intensidadSol: amb.intensidadSol == null ? 1.0 : THREE.MathUtils.clamp(Number(amb.intensidadSol), 0, 2.5),
      intensidadAmbiente: amb.intensidadAmbiente == null ? 1.0 : THREE.MathUtils.clamp(Number(amb.intensidadAmbiente), 0, 2.5)
    };
    this.colores.ponerBase(amb.color == null ? 1 : amb.color);
    this._construyendoEscena = true;
    this.construirTerreno();
    this.construirAgua();
    this.construirCaminos();
    this.reconstruirElementos();
    this._construyendoEscena = false;
    this.setHora(esc.ambiente.hora);
    this.setNiebla(esc.ambiente.niebla);
    this.setNubes(esc.ambiente.nubes == null ? 0.4 : esc.ambiente.nubes);
    if (this.climaAW) this.climaAW._configurado = false; // escenario nuevo: el tiempo empieza ya como está, sin transición
    this.setCielo(esc.ambiente.cielo);
    this.setClima(esc.ambiente.clima || 'despejado', esc.ambiente.climaIntensidad, esc.ambiente.viento);
    this.reconstruirSDK();
    this.setFoco(0, 0, Math.min(esc.terreno.tam * 0.6, this.o.editor ? 700 : 220));
    this.setFotorrealismo(this.fotorrealismo, { sinReconstruir: true, persistir: false });
    this._matTerrenoCC0 = null;
    this._matAcantiladoCC0 = null;
    this._matEdificiosCC0 = null;
    this.sincronizarMaterialesCC0();
  }

  construirTerreno() {
    const esc = this.esc, t = esc.terreno, r = t.res;
    if (this.terreno) { this.gTerreno.remove(this.terreno); this.terreno.geometry.dispose(); }
    if (this.falda) { this.gTerreno.remove(this.falda); this.falda.geometry.dispose(); }
    const geo = new THREE.PlaneGeometry(t.tam, t.tam, r - 1, r - 1).rotateX(-Math.PI / 2);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(r * r * 3), 3));
    // uv en metros para la textura de detalle + uv2 para aoMap
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * t.tam / 6, uv.getY(k) * t.tam / 6);
    asegurarUV2(geo);
    let m;
    if (this.suelos) { this.mezcla = crearMezcla(r); m = materialTerreno(this.suelos, this.mezcla, esc, { calidad: this.o.calidad, sombraArboles: this.vegetacion.sombras }); this._luzTerreno(m); }
    else { this.mezcla = null; m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, map: this.texSuelo }); }
    this.terreno = new THREE.Mesh(geo, m);
    this._sincronizarShaderTerreno();
    this._sincronizarCuevasTerreno();
    this.terreno.receiveShadow = true; this.terreno.castShadow = this.o.calidad === 'alta';
    this.terreno.name = 'terreno';
    this.terreno.renderOrder = 1; // el último de lo opaco: es lo más caro por píxel y así no se calcula donde queda tapado;
    this.gTerreno.add(this.terreno);
    // detalle adaptativo (opción detalleTerreno: 'adaptativo'): la malla completa queda como fuente de datos, sin
    // dibujarse, y se dibujan trozos con el detalle según la distancia a la cámara (ver _trozosTerreno)
    this.adaptativo = this.o.detalleTerreno === 'adaptativo' && !this.o.editor;
    this.terreno.visible = !this.adaptativo;
    if (!this.o.editor && !this.adaptativo) partirEnLosetas(this.terreno); // solo se dibuja lo que cae en cuadro
    // Falda en los bordes para que el terreno parezca un bloque
    this.falda = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#5b4a3a', roughness: 1, side: THREE.DoubleSide }));
    this.falda.visible = t.bordes !== 'infinito' || this.o.editor;
    this.gTerreno.add(this.falda);
    this._rango = E.rangoAlturas(esc);
    this._montesSucios = true; this._tMontes = null; // escenario nuevo: sin esperar
    this.actualizarTerreno();
  }

  // Colinas o montañas alrededor del mapa (terreno.bordes; js/montes-borde.js). Se rehacen aquí, una vez, cuando
  // cambian el borde del relieve, el material del suelo, el agua o el ajuste
  _montesAlDia(camara) {
    const hay = hayMontes(this.esc);
    if (this._montesSucios && performance.now() - (this._tMontes || -1e9) > 350) {
      this._montesSucios = false;
      if (this.montes) { this.montes.liberar(); this.montes = null; }
      this._arbolesMontes(false);
      if (hay && this.terreno) {
        const cols = E.MATERIALES.map(m => new THREE.Color(m.color));
        this.montes = new MontesBorde(this.esc, { E, suelos: this.mezcla ? this.suelos : null, calidad: this.o.calidad, terreno: this.terreno, agua: this.agua,
          color: (esc, i, j, rango) => cols[E.materialEn(esc, i, j, rango)] || cols[1] });
        this.gTerreno.add(this.montes.grupo);
      }
      this._tMontes = performance.now();
    }
    const cerrado = !!this.montes && this.montes.ver(camara);
    if (cerrado !== !!this._conArbolesMontes) this._arbolesMontes(cerrado);
    if (this.falda) this.falda.visible = !cerrado && (this.o.editor || this.esc.terreno.bordes !== 'infinito');
  }
  // Árboles en la ladera: los de los bosques del mapa y, si no hay bosques, los del bioma. Los dibuja la vegetación por instancias
  _arbolesMontes(poner) {
    this._conArbolesMontes = poner;
    if (!this.vegetacion) return;
    const veg = this.vegetacion, m = this.montes;
    if (!poner || !m) { veg.quitar('montes-borde'); veg.borde.value.set(0, 0); return; }
    veg.borde.value.set(m.m, m.bruma);
    const sps = this.o.arbolesRealistas !== false && this.fotorrealismo.geometria ? this._especiesLadera() : [];
    if (!sps.length) { veg.quitar('montes-borde'); return; }
    if (!m.arboles) m.arboles = m.sitiosArboles();
    veg.registrar('montes-borde', m.arboles.map(q => {
      const sp = sps[q.a < 0.78 ? 0 : sps.length - 1], def = arbolModelo(sp);
      return { e: def.ezTree ? sp + '#0' : def.procTree ? sp + '#0' : sp, x: q.x, y: q.y, z: q.z, alto: def.alto * (0.45 + q.b * 0.4), escXZ: 0.88 + q.c * 0.26, fondo: true,
        rot: q.c * 6.283, tinte: 0.85 + q.b * 0.25, color: colorBotanicoArbol(sp, q.c, 0.7) };
    }));
  }
  _especiesLadera() { // dos como mucho: cada una se descarga y se fotografía
    const t = this.esc.terreno, cuenta = new Map(), frio = t.bioma !== 'tropical' && t.bioma !== 'otono';
    // En la montaña mandan las coníferas; de la mezcla del bioma, solo ellas (el liquidámbar rojo desentona en verano)
    const conifera = sp => /pin|abeto|cedro|picea|cipres|secuoya|araucaria/.test(sp);
    const mez = (E.MEZCLA_BIOMA[t.bioma] || E.MEZCLA_BIOMA.templado).filter(sp => arbolModelo(sp) && (!frio || conifera(sp)));
    for (const el of this.esc.elementos) if (el.tipo === 'bosque') for (const sp of el.props.especie === 'mixto' || !el.props.especie ? mez : [el.props.especie]) if (arbolModelo(sp)) cuenta.set(sp, (cuenta.get(sp) || 0) + (el.props.radio || 20));
    const suyas = [...cuenta].sort((a, b) => b[1] - a[1]).map(q => q[0]);
    if (t.bioma === 'desierto' || t.bioma === 'volcanico') return []; // laderas peladas
    if (frio) { if (!suyas.some(conifera)) suyas.unshift('pinsapo'); suyas.sort((a, b) => conifera(b) - conifera(a)); }
    return (suyas.length ? suyas : mez).slice(0, 2);
  }
  // Cambia cómo termina el mapa: 'cortado', 'infinito', 'colinas' o 'montanas'
  setBordes(modo) {
    this.esc.terreno.bordes = modo; this._montesSucios = true; this._tMontes = null;
    this.construirAgua();
  }

  // Dirección del sol y color de la luz rebotada (cálida a la hora dorada) para el terreno y el destello del agua
  _luzTerreno(m) {
    const u = m && m.userData && m.userData.u, dir = this.dirSol || new THREE.Vector3(0.3, 0.8, 0.3);
    const cal = Math.max(this._ocaso || 0, (this._calidezTarde || 0) * 0.55);
    const reb = new THREE.Color('#6a625a').lerp(new THREE.Color('#9c724e'), cal).multiplyScalar(0.45 + 0.55 * (this._dia == null ? 1 : this._dia));
    if (u && u.uDirSol) { u.uDirSol.value.copy(dir); u.uRebote.value.copy(reb); }
    for (const ma of this.matsAgua || []) if (ma.userData.u && ma.userData.u.uDirSol) { ma.userData.u.uDirSol.value.copy(dir); ma.userData.u.uColorSol.value.copy(this.sol.color).multiplyScalar((this._intensidadSol || this.sol.intensity) / 2.75); }
    this._actualizarBrumaCalida();
  }

  // Calcula los cauces orientados (en espacio local de cada cascada) para despejar rocas y esculpir el canal en la ladera
  _caucesCascadas() {
    const esc = this.esc;
    if (!esc || !esc.terreno || !esc.terreno.alturas) return [];
    const elem = esc.elementos || [];
    const lista = [];
    for (let idx = 0; idx < elem.length; idx++) {
      const el = elem[idx];
      if (!el || el.tipo !== 'cascada') continue;
      const p = el.props || {};
      const escS = Math.max(0.1, el.escala || 1);
      const ancho = Math.max(2.5, p.ancho || 7.5);
      const alto = Math.max(4, p.alto || 24);
      const salto = Math.max(2.2, p.salto || Math.max(2.6, Math.min(7.5, alto * 0.24)));
      const rot = (el.rotY || 0) * DEG;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const baseY = E.alturaEn(esc, el.x || 0, el.z || 0) + (el.y || 0);
      const relY = (lx, lz) => {
        const wx = (el.x || 0) + (lx * cs + lz * sn) * escS;
        const wz = (el.z || 0) + (-lx * sn + lz * cs) * escS;
        return (E.alturaEn(esc, wx, wz) - baseY) / escS;
      };
      const maxBusq = Math.max(40, alto * 2.2 + 12);
      const buscarZ = (yObj, zDesde, zHasta) => {
        const paso = 0.85;
        let zPrev = zDesde, hPrev = relY(0, zPrev);
        if (hPrev >= yObj) {
          let zA = zPrev, hA = hPrev;
          const zLim = zDesde + Math.max(18, salto * 3);
          for (let z = zDesde + paso; z <= zLim; z += paso) {
            const h = relY(0, z);
            if (h < yObj) {
              const u = (hA - yObj) / Math.max(1e-4, hA - h);
              return { encontrado: true, z: zA + (z - zA) * u };
            }
            zA = z; hA = h;
          }
          return { encontrado: true, z: zDesde };
        }
        for (let z = zDesde - paso; z >= zHasta; z -= paso) {
          const h = relY(0, z);
          if (h >= yObj) {
            const u = (yObj - hPrev) / Math.max(1e-4, h - hPrev);
            return { encontrado: true, z: zPrev + (z - zPrev) * u };
          }
          zPrev = z; hPrev = h;
        }
        return { encontrado: false, z: -0.6 };
      };
      const hitTop = buscarZ(alto, salto + 4, -maxBusq);
      const zInicio = hitTop.encontrado ? hitTop.z : -0.6;
      const hitPie = buscarZ(Math.min(1.5, alto * 0.12), Math.max(salto + 8, 10), zInicio - 4);
      const zBaseLad = hitPie.encontrado ? hitPie.z : 0;
      const zPie = Math.min(
        zInicio + Math.max(salto * 2.8, alto * 0.85),
        Math.max(zInicio + Math.max(2.0, salto * 0.85), zBaseLad + Math.min(salto * 0.72, 3.6))
      );
      const radMundo = Math.max(Math.abs(zInicio) + 10, Math.abs(zPie) + 12, ancho * 1.5 + 10) * escS;
      lista.push({
        ex: el.x || 0, ez: el.z || 0, baseY, escS, cs, sn,
        ancho, alto, salto, zInicio, zPie, radMundo, seca: !!p.lava || p.estiloAgua === 'lava'
      });
    }
    return lista;
  }

  // Regenera únicamente las formaciones rocosas de acantilado (sin reconstruir árboles, colisionadores ni edificios)
  actualizarFormacionesAcantilado() {
    this._construirBloquesAcantilado();
  }

  // Generador global de formaciones rocosas de acantilado (contrafuertes 3D instanciados con el mismo shader triplanar PBR de la pared)
  // Puntos del aire de dentro de todas las cuevas (y de los metros delante de sus bocas), en el mundo
  _puntosInteriorCuevas() {
    const pts = [];
    for (const el of (this.esc && this.esc.elementos) || []) {
      if (el.tipo !== 'cueva') continue;
      const esp = E.calcularEspinaCueva(el, { conEscala: true }), ms = esp && esp.muestras;
      if (!ms || !ms.length) continue;
      const y0 = this._baseY(el), rot = (el.rotY || 0) * DEG, cs = Math.cos(rot), sn = Math.sin(rot);
      const corte = (m, avance) => {
        for (const u of [-0.9, -0.45, 0, 0.45, 0.9]) for (const v of [0.12, 0.5, 0.88]) {
          if (v > 0.6 && Math.abs(u) > 0.6) continue;
          const x = m.x + m.nx * m.halfW * u + m.tx * avance, z = m.z + m.nz * m.halfW * u + m.tz * avance;
          pts.push(new THREE.Vector3(el.x + x * cs + z * sn, y0 + m.alto * v, el.z - x * sn + z * cs));
        }
      };
      let ult = -9;
      for (const m of ms) if (m.dist - ult >= 1.6) { ult = m.dist; corte(m, 0); }
      for (const d of [1.5, 3, 4.5]) { corte(ms[0], -d); if ((el.props || {}).tunel) corte(ms[ms.length - 1], d); }
    }
    return pts;
  }
  // Las paredes junto a las cascadas de agua, mojadas (js/suelos.js, uMojada): las cuatro más anchas
  _mojarParedes(cauces) {
    const u = this.terreno && this.terreno.material && this.terreno.material.userData.u;
    if (!u || !u.uMojada) return;
    const c4 = cauces.filter(c => !c.seca).sort((a, b) => b.ancho * b.escS - a.ancho * a.escS);
    u.uMojada.value.forEach((v, i) => {
      const c = c4[i];
      if (!c) return v.set(0, 0, 0, -1e5);
      const lz = (c.zInicio + c.zPie) / 2 * c.escS;
      v.set(c.ex + lz * c.sn, c.ez + lz * c.cs, (c.ancho * 0.72 + 2.2) * c.escS, c.baseY + c.alto * c.escS);
    });
  }
  _construirBloquesAcantilado() {
    if (this.bloquesAcantilado) {
      this.gTerreno.remove(this.bloquesAcantilado);
      const oldMat = this.bloquesAcantilado.material;
      if (oldMat && oldMat.userData && oldMat.userData.uFormacion) oldMat.dispose();
      this.bloquesAcantilado = null;
    }
    if (this.detalleAcantilado) {
      this.gTerreno.remove(this.detalleAcantilado);
      for (const m of this.detalleAcantilado.children) { m.dispose(); if (m.material.userData.uFormacion) m.material.dispose(); }
      this.detalleAcantilado = null;
    }
    const esc = this.esc;
    if (!esc || !esc.terreno || !esc.terreno.alturas) return;
    const t = esc.terreno, r = t.res, paso = E.paso(esc), m0 = -t.tam / 2;
    const cfgA = E.normalizarAcantilado(t.acantilado);
    if (cfgA.tipo === 'ninguna' || cfgA.densidad <= 0.005) return;

    const estilo = cfgA.tipo === 'auto' ? E.formacionAcantiladoAuto(t.bioma, t.rocaPared) : cfgA.tipo;
    const dens = cfgA.densidad;
    const escForm = cfgA.escala;
    const sem = (t.gen && t.gen.semilla) || 1;
    const elem = esc.elementos || [];
    const nivelAgua = (t.agua && t.agua.activa) ? (t.agua.nivel || 0) : -1e9;

    // Punto focal de la escena (prioriza los acantilados visibles alrededor de la zona jugable)
    let fx = 0, fz = 0, fw = 0;
    for (const el of elem) {
      const w = el.tipo === 'cueva' || el.tipo === 'cascada' ? 2.2
        : el.tipo === 'inicio' || el.tipo === 'puerta_monumental' || el.tipo === 'arco_roca' ? 1.4 : 0;
      if (w > 0) { fx += el.x * w; fz += el.z * w; fw += w; }
    }
    if (fw > 0) { fx /= fw; fz /= fw; }
    const ini = elem.find(e => e.tipo === 'inicio');
    const baseY = ini ? E.alturaEn(esc, ini.x, ini.z) : E.alturaEn(esc, fx, fz);

    // Zonas de exclusión: bocas de cueva/puertas monumentales, estructuras, caminos e interior del chorro de cascadas
    const excl = [];
    const aguasExcl = [];
    const sinBloques = [];
    if (Array.isArray(t.sinBloques)) {
      for (let bi = 0; bi < t.sinBloques.length; bi++) {
        const z = t.sinBloques[bi];
        if (!Array.isArray(z) || z.length < 4) continue;
        const x0 = Number(z[0]), x1 = Number(z[1]), z0 = Number(z[2]), z1 = Number(z[3]);
        if (!Number.isFinite(x0) || !Number.isFinite(x1) || !Number.isFinite(z0) || !Number.isFinite(z1)) continue;
        sinBloques.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
      }
    }
    const caucesCascada = this._caucesCascadas();
    this._mojarParedes(caucesCascada);
    for (const el of elem) {
      const p = el.props || {};
      const by = E.alturaEn(esc, el.x, el.z);
      if (el.tipo === 'cueva' || el.tipo === 'puerta_monumental') {
        const ancho = (p.ancho || 8) * (el.escala || 1);
        const alto = (p.alto || 6.5) * (el.escala || 1);
        excl.push({ x: el.x, z: el.z, rad: ancho * 0.85 + 6.5, yMax: by + alto + 4.5 });
      } else if (el.tipo === 'arco_roca' || el.tipo === 'portal_magico' || el.tipo === 'fuente' || el.tipo === 'puente') {
        excl.push({ x: el.x, z: el.z, rad: 7.5, yMax: by + 15 });
      } else if (el.tipo === 'inicio') {
        excl.push({ x: el.x, z: el.z, rad: 6.0, yMax: by + 12 });
      } else if (el.tipo === 'agua') {
        const rot = (el.rotY || 0) * DEG;
        aguasExcl.push({
          tipo: 'agua',
          x: el.x,
          z: el.z,
          mAncho: (p.ancho || 20) * 0.5 + 3.5,
          mLargo: (p.largo || 20) * 0.5 + 3.5,
          cs: Math.cos(rot),
          sn: Math.sin(rot),
          nivel: by + (el.y || 0)
        });
      } else if (el.tipo === 'lago') {
        aguasExcl.push({
          tipo: 'lago',
          x: el.x,
          z: el.z,
          rad: (p.radio || 30) * 1.18 + 3.5,
          nivel: by + (el.y || 0) + (p.nivel || 0) + 0.05
        });
      }
    }
    const caminos = this.muestrasCaminos(), fortines = elem.filter(el => el.tipo === 'pueblo' && el.props && el.props.cfg && el.props.cfg.trazado === 'villa' && (el.props.defensas || (el.props.cfg.hasWalls && (el.props.cfg.muralla || 'clasica') !== 'clasica'))); // sus taludes no son acantilados

    const hash01 = (a, b, s) => {
      let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    };

    const bloqueadoBase = (x, y, z, excluirCascadas) => {
      for (const el of fortines) if (E.enDefensas(el, x, z, 9) || Math.hypot(x - el.x, z - el.z) < E.radioPueblo(el.props.cfg.size, el.props.cfg) + 8) return true;
      for (let bi = 0; bi < sinBloques.length; bi++) {
        const b = sinBloques[bi];
        if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) return true;
      }
      for (let ai = 0; ai < aguasExcl.length; ai++) {
        const aw = aguasExcl[ai];
        if (aw.nivel <= y - 3.0) continue;
        if (aw.tipo === 'lago') {
          if (Math.hypot(x - aw.x, z - aw.z) < aw.rad) return true;
        } else {
          const dx = x - aw.x, dz = z - aw.z;
          const lx = dx * aw.cs - dz * aw.sn;
          const lz = dx * aw.sn + dz * aw.cs;
          if (Math.abs(lx) < aw.mAncho && Math.abs(lz) < aw.mLargo) return true;
        }
      }
      for (let e = 0; e < excl.length; e++) {
        const ex = excl[e];
        if (y < ex.yMax && Math.hypot(x - ex.x, z - ex.z) < ex.rad) return true;
      }
      for (let c = 0; c < caminos.length; c++) {
        if (caminos[c].cerca(x, z, 3.8)) return true;
      }
      if (excluirCascadas && caucesCascada.length) {
        for (let ci = 0; ci < caucesCascada.length; ci++) {
          const c = caucesCascada[ci];
          const dx = (x - c.ex) / c.escS;
          const dz = (z - c.ez) / c.escS;
          const lx = dx * c.cs - dz * c.sn;
          const lz = dx * c.sn + dz * c.cs;
          const medioAncho = c.ancho * 0.72 + 2.8;
          if (Math.abs(lx) < medioAncho && lz >= c.zInicio - 5.5 && lz <= c.zPie + 6.5) return true;
        }
      }
      return false;
    };

    const normalEnCelda = (i, j) => {
      const ci = Math.max(1, Math.min(r - 2, i));
      const cj = Math.max(1, Math.min(r - 2, j));
      const k = cj * r + ci;
      const dhdx = (t.alturas[k + 1] - t.alturas[k - 1]) / (2 * paso);
      const dhdz = (t.alturas[k + r] - t.alturas[k - r]) / (2 * paso);
      const invL = 1 / Math.hypot(-dhdx, 1, -dhdz);
      return { nx: -dhdx * invL, ny: invL, nz: -dhdz * invL };
    };

    const candCascada = [];
    const candBase = [];
    const candCornisa = [];
    const candPared = []; // cualquier punto de pared: para los lienzos y las piedras caídas

    // (a) Laterales y escalones de cascadas: contrafuertes rocosos enmarcando el cauce sin invadir el chorro de agua
    for (let ci = 0; ci < caucesCascada.length; ci++) {
      const c = caucesCascada[ci];
      const tramos = [0.14, 0.42, 0.70, 0.94];
      for (let ti = 0; ti < tramos.length; ti++) {
        const f = tramos[ti];
        for (const lado of [-1, 1]) {
          const rnd = hash01(ci * 17 + ti * 7, lado + 5, sem + 401);
          const lz = THREE.MathUtils.lerp(c.zInicio - 0.5, c.zPie + 1.2, f) + (rnd - 0.5) * 2.2;
          // Ensancha progresivamente con la cascada y deja siempre libre la caída de agua
          const sepLat = c.ancho * (0.64 + f * 0.28) + (2.6 + rnd * 1.8) * Math.sqrt(escForm);
          const lx = lado * sepLat;
          const x = c.ex + (lx * c.cs + lz * c.sn) * c.escS;
          const z = c.ez + (-lx * c.sn + lz * c.cs) * c.escS;
          const gi = Math.round((x - m0) / paso);
          const gj = Math.round((z - m0) / paso);
          if (gi < 3 || gi > r - 4 || gj < 3 || gj > r - 4) continue;
          const y = E.alturaEn(esc, x, z);
          if (y <= nivelAgua + 0.4) continue;
          if (bloqueadoBase(x, y, z, false)) continue;
          // Verificar que no invada el chorro interior de ninguna cascada
          let enChorro = false;
          for (let cj = 0; cj < caucesCascada.length; cj++) {
            const cc = caucesCascada[cj];
            const dx = (x - cc.ex) / cc.escS, dz = (z - cc.ez) / cc.escS;
            const tlx = dx * cc.cs - dz * cc.sn, tlz = dx * cc.sn + dz * cc.cs;
            if (Math.abs(tlx) < cc.ancho * 0.56 + 1.4 && tlz >= cc.zInicio - 3.0 && tlz <= cc.zPie + 2.5) {
              enChorro = true; break;
            }
          }
          if (enChorro) continue;
          const n = normalEnCelda(gi, gj);
          const s = E.pendienteIdx(esc, gi, gj);
          const score = 2.4 - f * 0.35 + rnd * 0.4;
          candCascada.push({ x, y, z, s: Math.max(0.75, s), nx: n.nx, ny: n.ny, nz: n.nz, score, i: gi, j: gj, zona: 'cascada', fCasc: f });
        }
      }
    }

    // (b) Base del acantilado donde la pared escarpada encuentra el terreno y (c) salientes puntuales cerca de la cornisa.
    // Se omiten completamente los puntos aislados en mitad de la pared vertical.
    const pasoCelda = Math.max(1, Math.round(r / 128));
    const offsetCerca = Math.max(2, Math.round(4.5 / paso));
    const offsetLejos = Math.max(3, Math.round(8.5 / paso));

    for (let j = offsetLejos + 2; j <= r - offsetLejos - 3; j += pasoCelda) {
      for (let i = offsetLejos + 2; i <= r - offsetLejos - 3; i += pasoCelda) {
        const k = j * r + i;
        const y = t.alturas[k];
        if (y <= nivelAgua + 0.8) continue;
        const s = E.pendienteIdx(esc, i, j);
        if (s < 0.70) continue;

        const dhdx = (t.alturas[k + 1] - t.alturas[k - 1]) / (2 * paso);
        const dhdz = (t.alturas[k + r] - t.alturas[k - r]) / (2 * paso);
        const hLen = Math.hypot(dhdx, dhdz);
        if (hLen < 0.45) continue;
        // Vector horizontal cuesta abajo (saliendo del acantilado hacia el valle)
        const hnx = -dhdx / hLen, hnz = -dhdz / hLen;
        if (s >= 1.15) {
          const xP = m0 + i * paso, zP = m0 + j * paso;
          candPared.push({ x: xP, z: zP, nx: hnx, nz: hnz, score: (0.75 + 0.5 * hash01(i, j, sem + 613)) / (1 + ((xP - fx) ** 2 + (zP - fz) ** 2) / 7744) });
        }

        // Sondeo cuesta abajo (para detectar base del acantilado) y cuesta arriba (para detectar cornisa)
        const dI1 = Math.max(2, Math.min(r - 3, Math.round(i + hnx * offsetCerca)));
        const dJ1 = Math.max(2, Math.min(r - 3, Math.round(j + hnz * offsetCerca)));
        const dI2 = Math.max(2, Math.min(r - 3, Math.round(i + hnx * offsetLejos)));
        const dJ2 = Math.max(2, Math.min(r - 3, Math.round(j + hnz * offsetLejos)));
        const sDown1 = E.pendienteIdx(esc, dI1, dJ1);
        const sDown2 = E.pendienteIdx(esc, dI2, dJ2);
        const yDown2 = t.alturas[dJ2 * r + dI2];

        const uI1 = Math.max(2, Math.min(r - 3, Math.round(i - hnx * offsetCerca)));
        const uJ1 = Math.max(2, Math.min(r - 3, Math.round(j - hnz * offsetCerca)));
        const uI2 = Math.max(2, Math.min(r - 3, Math.round(i - hnx * offsetLejos)));
        const uJ2 = Math.max(2, Math.min(r - 3, Math.round(j - hnz * offsetLejos)));
        const sUp1 = E.pendienteIdx(esc, uI1, uJ1);
        const sUp2 = E.pendienteIdx(esc, uI2, uJ2);
        const yUp2 = t.alturas[uJ2 * r + uI2];

        const esBase = (sDown1 < 0.56 || sDown2 < 0.44) && (y - yDown2 >= 1.2) && (y - yDown2 <= 14.0);
        const esCornisa = !esBase && (s >= 0.76) && (sUp1 < 0.54 || sUp2 < 0.42) && (yUp2 - y >= 0.6) && (yUp2 - y <= 9.5) && (y - baseY >= 7.5);
        if (!esBase && !esCornisa) continue;

        const x = m0 + i * paso, z = m0 + j * paso;
        if (bloqueadoBase(x, y, z, true)) continue;

        const invL = 1 / Math.hypot(-dhdx, 1, -dhdz);
        const nx = -dhdx * invL, ny = invL, nz = -dhdz * invL;
        const rnd = hash01(i, j, sem + 911);
        const distFoco = Math.hypot(x - fx, z - fz);
        const fDist = 1 / (1 + Math.pow(distFoco / 88, 2));

        if (esBase) {
          const transicion = Math.max(0, s - Math.min(sDown1, sDown2));
          const score = (0.75 + Math.min(1.2, transicion)) * fDist * (0.72 + 0.52 * rnd);
          candBase.push({ x, y, z, s, nx, ny, nz, score, i, j, zona: 'base' });
        } else {
          const borde = Math.max(0, s - Math.min(sUp1, sUp2));
          const score = (0.65 + Math.min(1.1, borde)) * fDist * (0.68 + 0.58 * rnd);
          candCornisa.push({ x, y, z, s, nx, ny, nz, score, i, j, zona: 'cornisa' });
        }
      }
    }

    candCascada.sort((a, b) => b.score - a.score);
    candBase.sort((a, b) => b.score - a.score);
    candCornisa.sort((a, b) => b.score - a.score);

    const totalMax = Math.round(12 + dens * 48);
    const cuotaCasc = Math.min(candCascada.length, Math.max(caucesCascada.length ? 4 : 0, Math.round(caucesCascada.length * (3.5 + dens * 5.5))));
    const resto = Math.max(0, totalMax - cuotaCasc);
    const cuotaBase = Math.round(resto * 0.68);
    const cuotaCornisa = Math.max(0, resto - cuotaBase);

    const elegidos = [];
    const espEsc = Math.sqrt(escForm);
    const seleccionar = (lista, limite, minDist) => {
      const md2 = minDist * minDist;
      let n = 0;
      for (let idx = 0; idx < lista.length && n < limite; idx++) {
        const c = lista[idx];
        let ok = true;
        for (let q = 0; q < elegidos.length; q++) {
          const p = elegidos[q];
          const dx = c.x - p.x, dy = (c.y - p.y) * 1.05, dz = c.z - p.z;
          if (dx * dx + dy * dy + dz * dz < md2) { ok = false; break; }
        }
        if (ok) { elegidos.push(c); n++; }
      }
    };

    // Prioridad: 1) flancos y escalones de cascada, 2) contrafuertes de base, 3) salientes puntuales de cornisa
    seleccionar(candCascada, cuotaCasc, 7.2 * espEsc);
    seleccionar(candBase, cuotaBase, (11.5 - dens * 2.8) * espEsc);
    seleccionar(candCornisa, cuotaCornisa, (16.5 - dens * 3.5) * espEsc);

    // Lienzos de pared y piedras caídas (js/detalle-acantilado.js), lejos de lo que haya construido
    const estorbos = elem.filter(el => !SIN_ESTORBO.has(el.tipo)).map(el => {
      const p = el.props || {};
      return { x: el.x, z: el.z, r: Math.max(2.5, (Math.max(p.radio || 0, (p.ancho || 0) * 0.6, (p.largo || 0) * 0.6, p.lado || 0) || 3) * (el.escala || 1)) };
    });
    const ligero = this.o.calidad === 'baja' ? 0.4 : 1;
    candPared.sort((a, b) => b.score - a.score);
    const detalle = repartirDetalle(candPared, {
      alturaEn: (x, z) => E.alturaEn(esc, x, z), azar: hash01, escala: espEsc, nivelAgua,
      maxLienzos: Math.round((24 + dens * 130) * ligero), maxPiedras: Math.round((60 + dens * 420) * ligero),
      bloqueado: (x, y, z, margen) => Math.abs(x) > t.tam / 2 - 3 || Math.abs(z) > t.tam / 2 - 3
        || estorbos.some(o => (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + margen) ** 2) || bloqueadoBase(x, y, z, true)
    });
    if (!elegidos.length && !detalle.lienzos.length && !detalle.piedras.length) return;

    // Determinar capa de roca dominante de la pared para igualar al 100% el material del acantilado
    const conteoPiedra = {};
    let piedraDom = 'granito', maxP = 0;
    const muestraPiedra = elegidos.length ? elegidos : detalle.lienzos.concat(detalle.piedras).slice(0, 40);
    for (let k = 0; k < muestraPiedra.length; k++) {
      const pi = E.piedraPared(esc, muestraPiedra[k].x, muestraPiedra[k].z) || 'granito';
      conteoPiedra[pi] = (conteoPiedra[pi] || 0) + 1;
      if (conteoPiedra[pi] > maxP) { maxP = conteoPiedra[pi]; piedraDom = pi; }
    }
    const CAPA_POR_PIEDRA = { granito: 16, gris: 17, musgo: 18, estratos: 19, ocre: 20, oscura: 21, nevada: 22 };
    const capaDef = CAPA_POR_PIEDRA[piedraDom] != null ? CAPA_POR_PIEDRA[piedraDom] : 16;

    const usaShaderTerreno = !!(this.terreno && this.terreno.material && this.terreno.material.userData && this.terreno.material.userData.u);
    const mat = this._matAcantiladoCC0
      ? this._matAcantiladoCC0
      : (usaShaderTerreno
        ? (this.suelos && this.suelos.pedirCapas([capaDef]), materialFormacionAcantilado(this.terreno.material, estilo, capaDef))
        : materialRoca(piedraDom, 4.8));

    const mesh = new THREE.InstancedMesh(geoFormacionAcantilado(estilo), mat, elegidos.length);
    const tinteP = (E.BIOMAS[t.bioma] || {}).tintePared || [1, 1, 1];
    const colTerreno = this.terreno && this.terreno.geometry && this.terreno.geometry.attributes && this.terreno.geometry.attributes.color;

    const mtx = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const eul = new THREE.Euler();
    const scl = new THREE.Vector3();
    const col = new THREE.Color();
    // Un bloque grande colocado lejos de la boca puede atravesar la cueva: se mide contra todo su interior
    const huecos = this._puntosInteriorCuevas(), mInv = new THREE.Matrix4(), pLocal = new THREE.Vector3();
    if (huecos.length) mesh.geometry.computeBoundingBox();
    let puestos = 0;
    // Tono de la pared en ese punto, para que la pieza no se note añadida
    const colorPared = (i, j, r4, r5) => {
      if (this._matAcantiladoCC0) return col.setScalar(0.94 + r4 * 0.1);
      let cr = tinteP[0], cg = tinteP[1], cb = tinteP[2];
      if (usaShaderTerreno && colTerreno) {
        const idxV = Math.max(0, Math.min(r * r - 1, j * r + i));
        const vr = colTerreno.getX(idxV), vg = colTerreno.getY(idxV), vb = colTerreno.getZ(idxV);
        if (vr + vg + vb > 0.2) {
          cr = vr * 0.72 + tinteP[0] * 0.28;
          cg = vg * 0.72 + tinteP[1] * 0.28;
          cb = vb * 0.72 + tinteP[2] * 0.28;
        }
      }
      const varLum = 0.96 + r4 * 0.08, varCal = (r5 - 0.5) * 0.03, entre = THREE.MathUtils.clamp;
      return col.setRGB(entre((cr + varCal) * varLum, 0.45, 1.15), entre((cg + varCal * 0.4) * varLum, 0.45, 1.15), entre((cb - varCal * 0.4) * varLum, 0.45, 1.15));
    };

    for (let k = 0; k < elegidos.length; k++) {
      const c = elegidos[k];
      const r1 = hash01(c.i, c.j, sem + 101);
      const r2 = hash01(c.i, c.j, sem + 211);
      const r3 = hash01(c.i, c.j, sem + 307);
      const r4 = hash01(c.i, c.j, sem + 409);
      const r5 = hash01(c.i, c.j, sem + 521);

      // Formaciones grandes (3x a 6x respecto a bloques antiguos) formando contrafuertes geológicos reales
      let sx, sy, sz;
      if (c.zona === 'base') {
        sx = (7.2 + r1 * 5.6) * escForm;
        sy = (7.6 + r2 * 6.4) * escForm;
        sz = (6.8 + r3 * 4.6) * escForm;
      } else if (c.zona === 'cornisa') {
        sx = (6.0 + r1 * 4.6) * escForm;
        sy = (5.2 + r2 * 4.0) * escForm;
        sz = (5.6 + r3 * 3.8) * escForm;
      } else {
        // Flancos y escalones de cascada: más compactos arriba, más robustos al pie
        const fC = 0.82 + (c.fCasc || 0.5) * 0.36;
        sx = (5.4 + r1 * 3.8) * fC * escForm;
        sy = (6.2 + r2 * 4.8) * fC * escForm;
        sz = (5.2 + r3 * 3.4) * fC * escForm;
      }

      // Ajuste de proporciones según tipo geológico
      if (estilo === 'caliza_estratificada') {
        sx *= 1.18; sy *= 0.84; sz *= 1.05;
      } else if (estilo === 'basalto_columnar') {
        sx *= 0.84; sy *= 1.24; sz *= 0.86;
      } else if (estilo === 'volcanica_obsidiana') {
        sx *= 0.88; sy *= 1.22; sz *= 0.92;
      }

      const yaw = Math.atan2(c.nx, c.nz) + (r4 - 0.5) * (estilo === 'caliza_estratificada' ? 0.55 : 0.82);
      const pitch = estilo === 'basalto_columnar' ? (r5 - 0.5) * 0.14 : (r5 - 0.5) * 0.28;
      const roll = estilo === 'basalto_columnar' ? (r2 - 0.5) * 0.14 : (estilo === 'caliza_estratificada' ? (r2 - 0.5) * 0.16 : (r2 - 0.5) * 0.30);
      eul.set(pitch, yaw, roll, 'YXZ');
      quat.setFromEuler(eul);

      // Hundido un 62%–72% dentro de la pared del acantilado para emerger como contrafuerte macizo sin costuras
      const hundido = 0.62 + r3 * 0.10;
      const hLenXZ = Math.hypot(c.nx, c.nz) || 1;
      const dnx = c.nx / hLenXZ, dnz = c.nz / hLenXZ;
      const yOff = c.zona === 'base' ? (-sy * 0.24) : (c.zona === 'cornisa' ? (-sy * 0.30) : (-sy * 0.16));
      pos.set(
        c.x - dnx * (sz * hundido),
        c.y + yOff,
        c.z - dnz * (sz * hundido)
      );
      scl.set(sx, sy, sz);
      mtx.compose(pos, quat, scl);
      if (huecos.length) {
        mInv.copy(mtx).invert();
        const alcance = Math.max(sx, sy, sz) * 1.5;
        if (huecos.some(q => q.distanceTo(pos) < alcance && mesh.geometry.boundingBox.containsPoint(pLocal.copy(q).applyMatrix4(mInv)))) continue;
      }
      const n = puestos++;
      mesh.setMatrixAt(n, mtx);

      colorPared(c.i, c.j, r4, r5);
      mesh.setColorAt(n, col);
    }
    mesh.count = puestos;

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'bloques-acantilado';
    mesh.visible = !!this.fotorrealismo.geometria;
    this.bloquesAcantilado = mesh;
    this.gTerreno.add(mesh);

    // Lienzos y piedras: mismo material, dos formas de cada
    const grupo = this.detalleAcantilado = new THREE.Group();
    grupo.name = 'detalle-acantilado';
    grupo.visible = mesh.visible;
    const poner = (geo, lista, colocar) => {
      if (!lista.length) return;
      const m = new THREE.InstancedMesh(geo, mat, lista.length);
      let n = 0;
      for (const d of lista) {
        colocar(d);
        mtx.compose(pos, quat, scl);
        if (huecos.length && huecos.some(q => q.distanceTo(pos) < Math.max(scl.x, scl.y) + 1.5)) continue;
        m.setMatrixAt(n, mtx);
        m.setColorAt(n++, colorPared(Math.round((d.x - m0) / paso), Math.round((d.z - m0) / paso), d.tono, 1 - d.tono));
      }
      m.count = n;
      m.castShadow = m.receiveShadow = true;
      m.computeBoundingSphere();
      grupo.add(m);
    };
    for (const v of [0, 1]) {
      poner(geoLienzo(v), detalle.lienzos.filter(d => d.variante === v), d => {
        pos.set(d.x, d.y, d.z);
        quat.setFromEuler(eul.set(-d.caida, d.yaw, 0, 'YXZ'));
        scl.set(d.ancho / 2, d.alto / 2, d.fondo);
      });
      poner(geoCascote(v), detalle.piedras.filter(d => d.forma === v), d => {
        pos.set(d.x, d.y - d.r * 0.12, d.z);
        quat.setFromEuler(eul.set((d.tono - 0.5) * 0.7, d.yaw, (0.5 - d.tono) * 0.5, 'YXZ'));
        scl.set(d.r, d.r * (0.6 + d.tono * 0.3), d.r * 0.9);
      });
    }
    this.gTerreno.add(grupo);
  }

  // Actualiza alturas y colores (en una región de la rejilla o entero)
  actualizarTerreno(reg, soloColor) {
    const esc = this.esc, t = esc.terreno, r = t.res;
    if (!soloColor) this._fondoMarSucio = true; // el mar oceánico rehace su mapa de hondura
    if (!this.terreno || this.terreno.geometry.attributes.position.count !== r * r) return this.construirTerreno();
    const pos = this.terreno.geometry.attributes.position, col = this.terreno.geometry.attributes.color;
    const esEntero = !reg;
    if (!reg) { reg = { i0: 0, i1: r - 1, j0: 0, j1: r - 1 }; E.olvidarRango(esc); this._rango = E.rangoCache(esc); }
    const i0 = Math.max(0, reg.i0 - 1), i1 = Math.min(r - 1, reg.i1 + 1), j0 = Math.max(0, reg.j0 - 1), j1 = Math.min(r - 1, reg.j1 + 1);
    const cols = E.MATERIALES.map(m => new THREE.Color(m.color));
    if (!this._ruidoColor || this._ruidoColor.semilla !== t.gen.semilla) { this._ruidoColor = E.crearRuido((t.gen.semilla || 1) + 555); this._ruidoColor.semilla = t.gen.semilla; }
    const N = this._ruidoColor, p = E.paso(esc), m0 = -t.tam / 2;
    const tinteP = (E.BIOMAS[t.bioma] || {}).tintePared || null;
    const caucesCascada = this._caucesCascadas();
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * r + i;
      const x = m0 + i * p, z = m0 + j * p;
      // Esculpido visual del cauce cóncavo en la ladera de la montaña para que la roca del acantilado no atraviese la cascada
      let excCauce = 0;
      let humCauce = 0;
      if (caucesCascada.length) {
        for (let ci = 0; ci < caucesCascada.length; ci++) {
          const cc = caucesCascada[ci];
          if (Math.abs(x - cc.ex) > cc.radMundo || Math.abs(z - cc.ez) > cc.radMundo) continue;
          const dx = (x - cc.ex) / cc.escS;
          const dz = (z - cc.ez) / cc.escS;
          const lx = dx * cc.cs - dz * cc.sn;
          const lz = dx * cc.sn + dz * cc.cs;
          if (lz < cc.zInicio - 6.5 || lz > cc.zPie + 4.2) continue;
          const longTot = Math.max(4.0, (cc.zPie + 1.5) - (cc.zInicio - 3.0));
          const tz = THREE.MathUtils.clamp((lz - (cc.zInicio - 3.0)) / longTot, 0, 1);
          const halfW = cc.ancho * (0.50 + tz * 0.48) + 1.35;
          const ax = Math.abs(lx);
          if (ax >= halfW) continue;
          // Perfil en U: fondo amplio en el centro del cauce y paredes suaves hacia los flancos
          const uX = THREE.MathUtils.clamp((ax / halfW - 0.38) / 0.62, 0, 1);
          const pX = 1 - uX * uX * (3 - 2 * uX);
          // Fundido completo antes de la primera meseta y suave al llegar a la poza del valle
          const uTop = THREE.MathUtils.clamp((lz - (cc.zInicio - 6.2)) / 3.2, 0, 1);
          const pTop = uTop * uTop * (3 - 2 * uTop);
          const uBot = THREE.MathUtils.clamp(((cc.zPie + 3.2) - lz) / 4.8, 0, 1);
          const pBot = uBot * uBot * (3 - 2 * uBot);
          const pZ = pTop * pBot;
          if (pZ <= 0.001) continue;
          const pend = E.pendienteIdx(esc, i, j);
          const fPend = THREE.MathUtils.clamp((pend - 0.18) / 0.52, 0.08, 1.0);
          // Escalar la excavación vertical según la pendiente (Δy = Δz · pend) para lograr un cauce horizontal real incluso en paredes muy verticales
          const recesoZ = Math.min(3.2, 2.05 + cc.ancho * 0.16);
          const prof = Math.min(13.5, Math.max(2.0, recesoZ * Math.max(1.0, pend * 1.12))) * pX * pZ * fPend * cc.escS;
          if (prof > excCauce) excCauce = prof;
          const hum = pX * pZ * (0.07 + 0.05 * fPend);
          if (hum > humCauce) humCauce = hum;
        }
      }
      if (!soloColor) pos.setY(k, t.alturas[k] - excCauce);
      const c = this.mezcla ? BLANCO_SUELO : (cols[E.materialEn(esc, i, j, this._rango)] || cols[1]);
      // variación: grano fino por vértice + manchas grandes, para que el suelo no sea plano
      const mancha = N.fbm(x / 90, z / 90, 3);
      const v = (0.94 + ((Math.imul(k, 2654435761) >>> 0) % 1000) / 1000 * 0.12) * (0.92 + mancha * 0.16);
      const calido = Math.max(0, N.ruido(x / 260 + 7, z / 260 - 3)) * 0.12;
      let cr = (c.r + calido * 0.5) * v, cg = (c.g + calido * 0.25) * v, cb = c.b * v;
      // Paredes del bioma (arenisca roja en el desierto…): tinte sobre la roca de las pendientes fuertes
      if (tinteP && !t.materiales[k]) {
        const s = E.pendienteIdx(esc, i, j);
        if (s > 0.85) { const f = Math.min(1, (s - 0.85) / 0.6); cr *= 1 + (tinteP[0] - 1) * f; cg *= 1 + (tinteP[1] - 1) * f; cb *= 1 + (tinteP[2] - 1) * f; }
      }
      // Ligero oscurecimiento húmedo en las paredes excavadas del cauce de la cascada
      if (humCauce > 0.001) {
        cr *= 1 - humCauce;
        cg *= 1 - humCauce * 0.96;
        cb *= 1 - humCauce * 0.88;
      }
      if (this.verVegetacion) { // en el editor, al pintar vegetación: color de lo que crece encima
        const veg = E.vegetacionEn(esc, x, z);
        if (veg) { const cv = COLOR_VEG[veg.tipo]; const f = 0.25 + 0.6 * veg.d; cr += (cv.r - cr) * f; cg += (cv.g - cg) * f; cb += (cv.b - cb) * f; }
      }
      col.setXYZ(k, cr, cg, cb);
    }
    pos.needsUpdate = true; col.needsUpdate = true;
    if (this.mezcla) this._refrescarMezcla({ i0, i1, j0, j1 }, this._rango);
    if (i0 < 2 || j0 < 2 || i1 > r - 3 || j1 > r - 3) this._montesSucios = true;
    if (this.pradera) this.pradera.invalidar(i0 === 0 && j0 === 0 && i1 === r - 1 && j1 === r - 1 ? null : reg);
    if (!soloColor) {
      this.terreno.geometry.computeVertexNormals();
      this.terreno.geometry.computeBoundingSphere(); this.terreno.geometry.computeBoundingBox(); medirLosetas(this.terreno);
      this._actualizarFalda();
      this._sincronizarCuevasTerreno();
      if (esEntero) this._construirBloquesAcantilado();
    }
    if (this.adaptativo) this._trozosTerreno();
  }

  // ---------------------------------------------------------------------------
  // Terreno con detalle adaptativo (para el móvil): trozos de TROZO × TROZO celdas, cada uno con 4 niveles de detalle
  // (un punto de cada 1, 2, 4 y 8) hechos de antemano, y con faldones verticales en los bordes que tapan las grietas
  // entre trozos de distinto detalle. Las alturas, normales y colores salen de la malla completa (oculta), así que
  // Escenario.alturaEn y las texturas no cambian. El nivel se elige con la distancia de la cámara al trozo (_detalleCerca).
  _trozosTerreno() {
    const t = this.esc.terreno, r = t.res, TROZO = 64, NIVELES = [1, 2, 4, 8];
    if (this.gTrozos) { this.gTerreno.remove(this.gTrozos); this.gTrozos.traverse(o => o.geometry && o.geometry.dispose()); }
    this.gTrozos = new THREE.Group(); this.gTrozos.name = 'terreno-trozos'; this.gTerreno.add(this.gTrozos);
    this.trozos = [];
    const src = this.terreno.geometry.attributes, P = src.position.array, Nn = src.normal.array, Cc = src.color.array, U = src.uv.array;
    const n = Math.ceil((r - 1) / TROZO), paso = E.paso(this.esc);
    for (let tj = 0; tj < n; tj++) for (let ti = 0; ti < n; ti++) {
      const i0 = ti * TROZO, j0 = tj * TROZO, i1 = Math.min(r - 1, i0 + TROZO), j1 = Math.min(r - 1, j0 + TROZO);
      const tr = { niveles: [], cx: 0, cz: 0, cy: 0, nivel: -1 };
      for (const st of NIVELES) {
        const pos = [], nor = [], col = [], uv = [], idx = [];
        const cols = [], filas = [];
        for (let i = i0; i <= i1; i += st) cols.push(i); if (cols[cols.length - 1] !== i1) cols.push(i1);
        for (let j = j0; j <= j1; j += st) filas.push(j); if (filas[filas.length - 1] !== j1) filas.push(j1);
        const W = cols.length, Hn = filas.length;
        const vert = (k, bajar) => { pos.push(P[k * 3], P[k * 3 + 1] - (bajar || 0), P[k * 3 + 2]); nor.push(Nn[k * 3], Nn[k * 3 + 1], Nn[k * 3 + 2]); col.push(Cc[k * 3], Cc[k * 3 + 1], Cc[k * 3 + 2]); uv.push(U[k * 2], U[k * 2 + 1]); return pos.length / 3 - 1; };
        for (const j of filas) for (const i of cols) vert(j * r + i);
        for (let b = 0; b < Hn - 1; b++) for (let a = 0; a < W - 1; a++) {
          const v0 = b * W + a, v1 = v0 + 1, v2 = v0 + W, v3 = v2 + 1;
          idx.push(v0, v2, v1, v1, v2, v3);
        }
        // faldones: en cada borde, una tira que baja (más honda cuanto menos detalle)
        const hondo = st * paso * 2 + 2;
        const borde = (lista) => {
          const arriba = lista.map(k => k), abajo = lista.map(k => vert(k.k, hondo));
          // (por las dos caras: así se ve desde cualquier lado sin cambiar el material del terreno)
          for (let q = 0; q < lista.length - 1; q++) idx.push(lista[q].v, abajo[q], lista[q + 1].v, lista[q + 1].v, abajo[q], abajo[q + 1],
            lista[q].v, lista[q + 1].v, abajo[q], lista[q + 1].v, abajo[q + 1], abajo[q]);
          return arriba;
        };
        const fila = (b) => cols.map((i, a) => ({ v: b * W + a, k: filas[b] * r + i }));
        const colu = (a) => filas.map((j, b) => ({ v: b * W + a, k: j * r + cols[a] }));
        borde(fila(0)); borde(fila(Hn - 1).reverse()); borde(colu(0).reverse()); borde(colu(W - 1));
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
        const m = new THREE.Mesh(g, this.terreno.material);
        m.receiveShadow = true; m.castShadow = this.terreno.castShadow; m.visible = false; m.name = 'terreno-trozo';
        this.gTrozos.add(m); tr.niveles.push(m);
      }
      const bb = tr.niveles[0].geometry.boundingBox;
      tr.cx = (bb.min.x + bb.max.x) / 2; tr.cz = (bb.min.z + bb.max.z) / 2; tr.cy = (bb.min.y + bb.max.y) / 2; tr.radio = Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
      this.trozos.push(tr);
    }
    this._detalleCerca(null, true);
  }
  // Elige el detalle de cada trozo: completo a menos de 90 m de la cámara, la mitad hasta 200 m, un cuarto hasta 400 m y
  // un octavo más lejos (distancias al borde del trozo)
  _detalleCerca(camara, forzar) {
    if (!this.trozos) return;
    const cp = camara ? camara.position : (this._focoTrozos || new THREE.Vector3());
    if (camara) this._focoTrozos = cp.clone();
    for (const tr of this.trozos) {
      const d = Math.max(0, Math.hypot(cp.x - tr.cx, cp.z - tr.cz, (cp.y - tr.cy) * 0.5) - tr.radio);
      const nv = d < 90 ? 0 : d < 200 ? 1 : d < 400 ? 2 : 3;
      if (nv !== tr.nivel || forzar) { tr.niveles.forEach((m, k) => { m.visible = k === nv; }); tr.nivel = nv; }
    }
  }
  _actualizarFalda() {
    const esc = this.esc, t = esc.terreno, r = t.res, m = t.tam / 2, p = E.paso(esc);
    const fondo = Math.min(this._rango.min, t.agua.activa ? t.agua.nivel : this._rango.min) - Math.max(10, t.tam * 0.02);
    const borde = [];
    for (let i = 0; i < r; i++) borde.push([i, 0]);
    for (let j = 1; j < r; j++) borde.push([r - 1, j]);
    for (let i = r - 2; i >= 0; i--) borde.push([i, r - 1]);
    for (let j = r - 2; j >= 0; j--) borde.push([0, j]);
    const v = [];
    for (let k = 0; k < borde.length - 1; k++) {
      const [ia, ja] = borde[k], [ib, jb] = borde[k + 1];
      const ax = -m + ia * p, az = -m + ja * p, bx = -m + ib * p, bz = -m + jb * p;
      const ha = t.alturas[ja * r + ia], hb = t.alturas[jb * r + ib];
      v.push(ax, ha, az, bx, hb, bz, bx, fondo, bz, ax, ha, az, bx, fondo, bz, ax, fondo, az);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    this.falda.geometry.dispose(); this.falda.geometry = g;
  }

  construirAgua() {
    const esc = this.esc, a = esc.terreno.agua;
    if (hayMontes(esc) || this.montes) this._montesSucios = true;
    this._riosAlDia();
    for (const el of esc.elementos) if (el.tipo === 'afloramiento' && (el.props.forma === 'farallon' || el.props.forma === 'calzada') && this.objetos.has(el.id)) this.colocar(el); // se apoyan en el nivel del agua
    if (this.agua) { this.gTerreno.remove(this.agua); if (!this.agua.userData.marOceanico) this.agua.geometry.dispose(); this.agua = null; }
    if (!a.activa) return;
    const B = E.BIOMAS[esc.terreno.bioma] || E.BIOMAS.templado;
    // Mar oceánico (oleaje FFT de Ultra Water): solo el agua general, sin hielo, y si el renderer puede simularlo
    if (a.oceano && !a.congelada && this._marOceanicoPosible()) {
      const mar = this._crearMarOceanico();
      if (mar) {
        const hondo = new THREE.Color(a.color || B.agua).multiplyScalar(0.5);
        mar.u.uHondo.value.copy(hondo);
        mar.u.uSomero.value.copy(new THREE.Color(a.color || B.agua).lerp(new THREE.Color('#5fb0a4'), 0.55));
        mar.configurar(a.oceano, esc.ambiente);
        mar.actualizarFondo(esc);
        this.agua = mar.mesh;
        this.agua.position.y = a.nivel;
        this.gTerreno.add(this.agua);
        return;
      }
    }
    const tam = this.o.editor || esc.terreno.bordes !== 'infinito' ? esc.terreno.tam : esc.terreno.tam * 8;
    const seg = Math.min(200, Math.max(64, Math.round(tam / 12)));
    const geo = new THREE.PlaneGeometry(tam, tam, seg, seg).rotateX(-Math.PI / 2);
    const uvs = geo.attributes.uv, pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) uvs.setXY(i, pos.getX(i) / 12, pos.getZ(i) / 12);
    ponerHondura(geo, esc, a.nivel);
    const hondo = new THREE.Color(a.color || B.agua).multiplyScalar(0.5);
    let matMar;
    if (a.congelada) {
      const escG = a.escarcha != null && Number.isFinite(Number(a.escarcha)) ? Math.max(0, Math.min(1, Number(a.escarcha))) : 1;
      if (!this._matMarHielo) this._matMarHielo = this.crearMaterialHielo({ colorHondo: '#' + hondo.getHexString(), colorSomero: '#cde5f0', hondura: 3, escala: 8.5, escarcha: escG });
      else {
        this._matMarHielo.userData.u.uHondo.value.copy(hondo);
        if (this._matMarHielo.userData.u.uEscarcha) this._matMarHielo.userData.u.uEscarcha.value = escG;
      }
      matMar = this._matMarHielo;
    } else {
      if (!this._matMar) this._matMar = this.crearMaterialAgua({ colorHondo: '#' + hondo.getHexString(), colorSomero: '#4f8f86', hondura: 3, playa: this._fondoMar || (this._fondoMar = uniformesFondo()) });
      else this._matMar.userData.u.uHondo.value.copy(hondo);
      matMar = this._matMar;
      ponerFondo(this._fondoMar, esc); this._nivelFondoMar = a.nivel; this._fondoMarSucio = false;
    }
    this.agua = new THREE.Mesh(geo, matMar);
    this.agua.position.y = a.nivel; this.agua.receiveShadow = true; this.agua.name = 'agua'; this.agua.renderOrder = 2;
    this.gTerreno.add(this.agua);
  }

  _marOceanicoPosible() {
    if (this._marOceanicoFallido) return false;
    return marOceanicoDisponible(this.renderer);
  }
  _crearMarOceanico() {
    if (this.marOceanico) return this.marOceanico;
    try {
      const mar = new MarOceanico(this.renderer, { tiempo: this.tiempoAgua });
      const m = mar.material;
      if (this.dirSol) { mar.u.uDirSol.value.copy(this.dirSol); mar.u.uColorSol.value.copy(this.sol.color).multiplyScalar((this._intensidadSol || this.sol.intensity) / 2.75); }
      if (this.entornoAgua && this.entornoAgua.textura) m.envMap = this.entornoAgua.textura;
      this.matsAgua.push(m); this._entornoPendiente = true;
      this.marOceanico = mar;
      return mar;
    } catch (e) {
      console.warn('[MarOceanico] no disponible, se usa el agua clásica:', e);
      this._marOceanicoFallido = true;
      return null;
    }
  }
  // Viento o rumbo del oleaje cambiados (ambiente.viento, terreno.agua.oceano): sin reconstruir la malla
  actualizarOleaje() {
    const a = this.esc && this.esc.terreno.agua;
    if (this.marOceanico && a && a.oceano && this.agua === this.marOceanico.mesh) this.marOceanico.configurar(a.oceano, this.esc.ambiente);
  }

  // --- Caminos ---
  muestrasCaminos() {
    if (this._muestrasCaminos) return this._muestrasCaminos;
    this._muestrasCaminos = this.esc.caminos.filter(c => c.puntos.length >= 2).map(c => {
      const rio = E.esRio(c);
      const mu = E.muestrearCamino(c, rio ? 2 : 1.5), lim = c.ancho / 2 + 1.5;
      const niv = rio ? E.nivelesRio(this.esc, c, mu) : null;
      const celdas = new Map();
      for (let k = 0; k < mu.length; k++) {
        const m = mu[k];
        if (niv) m.niv = niv[k];
        const key = Math.floor(m.x / 10) + ',' + Math.floor(m.z / 10);
        if (!celdas.has(key)) celdas.set(key, []);
        celdas.get(key).push(m);
      }
      // Muestras a menos de una celda de (x, z), en una sola lista por celda (null si no hay): la pradera pregunta por
      // cada mata y por cada camino, y casi siempre está lejos de todos
      const juntas = new Map();
      const vecinas = (x, z) => {
        const cx = Math.floor(x / 10), cz = Math.floor(z / 10), key = (cx + 32768) * 65536 + cz + 32768;
        let r = juntas.get(key);
        if (r === undefined) {
          r = [];
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = celdas.get((cx + a) + ',' + (cz + b)); if (l) r.push(...l); }
          if (!r.length) r = null;
          juntas.set(key, r);
        }
        return r;
      };
      const masCercana = (l, x, z) => {
        let mejor = null, d2 = Infinity;
        for (let i = 0; i < l.length; i++) { const m = l[i], dx = m.x - x, dz = m.z - z, d = dx * dx + dz * dz; if (d < d2) { d2 = d; mejor = m; } }
        return mejor;
      };
      return {
        esRio: rio,
        ancho: c.ancho,
        fusion: rio ? 0 : E.fusionCamino(c), invade: !rio && c.ancho > 1.8 && !c.bordes && c.tipo !== 'asfalto', // la hierba se mete a trozos en sus bordes
        cerca(x, z, extra) {
          const L = lim + (extra || 0);
          if (L <= 10) {
            const l = vecinas(x, z);
            if (l) for (let i = 0; i < l.length; i++) { const dx = l[i].x - x, dz = l[i].z - z; if (dx * dx + dz * dz < L * L) return true; }
            return false;
          }
          const cx = Math.floor(x / 10), cz = Math.floor(z / 10), n = Math.ceil(L / 10);
          for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const l = celdas.get((cx + a) + ',' + (cz + b)); if (l) for (const m of l) if (Math.hypot(m.x - x, m.z - z) < L) return true; }
          return false;
        },
        // distancia al borde del camino (hasta ~10 m; más allá, 99)
        borde(x, z) {
          const l = vecinas(x, z);
          if (!l) return 99;
          const m = masCercana(l, x, z);
          return Math.hypot(m.x - x, m.z - z) - c.ancho / 2;
        },
        // información ribereña para juncos en ríos: distancia al eje, al borde y nivel de agua más cercano
        infoRio: rio ? (x, z) => {
          const l = vecinas(x, z);
          if (!l) return null;
          const m = masCercana(l, x, z), d = Math.hypot(m.x - x, m.z - z);
          return { d, borde: d - c.ancho / 2, nivel: m.niv, ancho: c.ancho };
        } : null
      };
    });
    return this._muestrasCaminos;
  }
  _rehacerRios() {
    this._ponerMallasCaminos(new Set(this.esc.caminos.filter(c => E.esRio(c)).map(c => c.id)));
    if (this.lagosWatery && this.lagosWatery._lamina) this.lagosWatery._mostrarRios(); // el tramo de rápidos realistas sigue oculto
  }
  _ponerMallasCaminos(cuales) {
    const compartidos = new Set([this._geoRocaRio, this._matRocaRio, this._matEstelaRio, this._matRio, this._matCamino, this._geoLosaBorde, this._matLosaBorde]);
    for (const o of this.gCaminos.children.slice()) {
      if (cuales && !cuales.has(o.userData.caminoId)) continue;
      this.gCaminos.remove(o);
      o.traverse(n => {
        if (n.geometry && !compartidos.has(n.geometry)) n.geometry.dispose();
        if (n.material) {
          const mats = Array.isArray(n.material) ? n.material : [n.material];
          for (const m of mats) if (m && !compartidos.has(m)) m.dispose();
        }
      });
    }
    for (const c of this.esc.caminos) if (!cuales || cuales.has(c.id)) this.gCaminos.add(this._mallaCamino(c));
  }
  construirCaminos() {
    this._muestrasCaminos = null;
    this.pradera.invalidar();
    this._ponerMallasCaminos();
    this.construirBarreras();
    if (this.mezcla && this.esc && !this._construyendoEscena) {
      const r = this.esc.terreno.res;
      this._refrescarMezcla({ i0: 0, i1: r - 1, j0: 0, j1: r - 1 }, this._rango);
    }
  }
  construirBarreras() {
    for (const o of this.gBarreras.children.slice()) { this.gBarreras.remove(o); o.dispose && o.dispose(); }
    const piezas = {};
    for (const c of this.esc.caminos) if (c.puntos.length >= 2 && (c.barreras || []).length) colocarBarreras(this.esc, c, piezas);
    for (const [id, lista] of Object.entries(piezas)) {
      const def = PIEZAS[id]();
      const im = new THREE.InstancedMesh(def.geo, def.mat, lista.length);
      lista.forEach((it, k) => { im.setMatrixAt(k, it.m); if (it.color) im.setColorAt(k, it.color); });
      if (lista.some(it => it.color)) for (let k = 0; k < lista.length; k++) if (!lista[k].color) im.setColorAt(k, BLANCO);
      im.castShadow = def.sombra !== false; im.receiveShadow = true; im.computeBoundingSphere();
      this.gBarreras.add(im);
    }
  }
  _recursosRio() {
    if (!this._geoRocaRio) {
      // Canto esculpido (js/esculturas/), centrado y con el tamaño de siempre: 1 de radio y 0,74 de medio alto
      const geo = geoRocaForma('canto', 1).clone();
      geo.computeBoundingBox();
      const b = geo.boundingBox, c = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3());
      geo.translate(-c.x, -c.y, -c.z).scale(2 / t.x, 1.48 / t.y, 2 / t.z);
      geo.userData = {};
      this._geoRocaRio = geo;
      this._matRocaRio = materialRoca('granito', 1.6, new THREE.Color('#a9aaa2')); // mojada: algo más oscura
    }
    if (!this._matEstelaRio) {
      this._matEstelaRio = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uTiempo: this.tiempoAgua },
        vertexShader: `
          attribute float aFase;
          attribute float aFuerza;
          varying vec2 vUv;
          varying float vFase;
          varying float vFuerza;
          void main() {
            vUv = uv;
            vFase = aFase;
            vFuerza = aFuerza;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTiempo;
          varying vec2 vUv;
          varying float vFase;
          varying float vFuerza;
          float hash21(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float noise2(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
              mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }
          void main() {
            // u en [-1, 1] lateral; v en [-0.28, 1.0] (negativo: choque frontal agua arriba; positivo: estela y remolinos agua abajo)
            float u = (vUv.x - 0.5) * 2.0;
            float au = abs(u);
            float v = vUv.y * 1.28 - 0.28;
            float t = uTiempo * (1.35 + vFuerza * 0.55) + vFase;

            // 1) Ola frontal de impacto (bow wave) donde el agua choca con la cara anterior de la roca
            float arcoFrente = exp(-pow((v + 0.05 - au * au * 0.26) * 8.5, 2.0)) * smoothstep(0.68, 0.16, au) * smoothstep(-0.28, -0.02, v);

            // 2) Estela en V dividida que rodea ambos flancos de la roca
            float centroBrazo = 0.22 + max(0.0, v) * 0.54;
            float distBrazo = abs(au - centroBrazo);
            float estelaV = exp(-pow(distBrazo / (0.11 + max(0.0, v) * 0.12), 2.0))
                          * smoothstep(-0.06, 0.08, v) * smoothstep(1.0, 0.22, v);

            // 3) Doble remolino turbulento contrarrotatorio en la zona de sombra detrás de la roca
            vec2 pRem = vec2(au - 0.18, v - 0.24);
            float rRem = length(pRem);
            float ang = atan(pRem.y, pRem.x) + t * 2.6 * sign(u + 0.0001) + rRem * 7.5;
            float espiral = 0.5 + 0.5 * sin(ang * 2.0 - rRem * 9.0);
            float bolsaRem = smoothstep(0.42, 0.06, rRem) * smoothstep(0.04, 0.20, v) * smoothstep(0.86, 0.30, v);
            float remolinos = bolsaRem * (0.45 + 0.55 * espiral);

            // Ruido animado que rompe la espuma en hilos orgánicos
            float n1 = noise2(vec2(u * 6.5, v * 3.2 - t * 1.6));
            float n2 = noise2(vec2(u * 14.0 + n1 * 1.4, v * 6.5 - t * 2.6));
            float espuma = (arcoFrente * 0.95 + estelaV * (0.5 + 0.6 * n1) + remolinos * 0.42 * n2);
            espuma *= smoothstep(0.34, 0.74, n1 * 0.55 + n2 * 0.45 + arcoFrente * 0.48);

            float fadeBorde = smoothstep(1.0, 0.72, au) * smoothstep(1.0, 0.76, v) * smoothstep(-0.28, -0.14, v);
            float alpha = clamp(espuma * fadeBorde * (0.5 + vFuerza * 0.3), 0.0, 0.78);
            if (alpha < 0.015) discard;
            vec3 col = mix(vec3(0.76, 0.91, 0.94), vec3(0.96, 0.99, 1.0), clamp(arcoFrente * 0.8 + n2 * 0.65, 0.0, 1.0));
            gl_FragColor = vec4(col, alpha);
          }
        `
      });
    }
    if (!this._texGotaRio) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 64;
      const c2 = cv.getContext('2d');
      const gr = c2.createRadialGradient(32, 32, 2, 32, 32, 30);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.45, 'rgba(225,246,252,0.75)');
      gr.addColorStop(1, 'rgba(200,235,245,0)');
      c2.fillStyle = gr;
      c2.fillRect(0, 0, 64, 64);
      this._texGotaRio = new THREE.CanvasTexture(cv);
      this._texGotaRio.colorSpace = THREE.SRGBColorSpace;
    }
  }
  // Pies de las cascadas del mapa, en el mundo: de ellos nacen los ríos (y la espuma que arrastran)
  _piesCascadas() {
    return this.esc.elementos.filter(e => e.tipo === 'cascada').map(e => pieCascada(e, { esc: this.esc, baseY: this._baseY(e) })).filter(Boolean);
  }
  // Rehace solo los ríos (al mover un lago o una cascada, o al cambiar el mar): sus uniones dependen de ellos
  _riosAlDia() {
    if (this._construyendoEscena || this._tRios || !this.esc || !this.esc.caminos.some(c => E.esRio(c))) return;
    this._tRios = setTimeout(() => { this._tRios = null; if (this.esc) this._rehacerRios(); }, 0);
  }
  _cintaRio(g, c, R, rocasRio, cruz) {
    // Construir cinta de agua con atributos aProf, aOrilla y aRapido (pendiente + física de choque con rocas)
    const { mu, niv, tang } = R, esc = this.esc, W = cruz.length, une = !!R.borra, col = new THREE.Color();
    const rapidos = espumaRapidos(mu, niv);
    const pos = [], uv = [], idx = [], prof = [], ori = [], rap = [], tinte = [], union = [];
    for (let k = 0; k < mu.length; k++) {
      const { dx, dz } = tang[k];
      const rapPend = rapidos[k];
      const anchoK = c.ancho * (une ? R.abre[k] : 1);
      if (une && R.color[k]) col.set(R.color[k].color).multiplyScalar(R.color[k].k);
      for (const u of cruz) {
        const x = mu[k].x - dz * u * anchoK;
        const z = mu[k].z + dx * u * anchoK;
        const fuera = une && R.cubre(k, x, z), hReal = niv[k] - E.alturaEn(esc, x, z); // fuera: ya en el agua que lo recibe, sin orilla
        const h = Math.abs(u) >= 0.8 && !fuera ? Math.min(-0.35, hReal) : hReal;
        if (une) {
          const lado = THREE.MathUtils.smoothstep(Math.abs(u), R.afluente ? 0.1 : 0.35, R.afluente ? 0.8 : 1.02) * Math.min(1, R.dentro[k] * (R.afluente ? 20 : 8));
          union.push(Math.max(R.borra[k], fuera || R.afluente ? lado : 0), R.mezcla[k]);
          tinte.push(col.r, col.g, col.b);
        }
        pos.push(x, niv[k], z);
        uv.push((u + 0.5) * c.ancho / 5, mu[k].d / 5);
        prof.push(h);

        // Distancia a orilla (bordes del cauce y rocas emergentes)
        let o = fuera ? 2 : h <= 0 ? 0 : Math.min(2.0, Math.max(0.05, (0.75 - Math.abs(u)) * c.ancho));
        let rVal = rapPend * (0.55 + 0.45 * (1 - Math.abs(u)));

        if (une) rVal = Math.max(rVal, R.espuma[k] * 1.2 * (1 - 0.6 * Math.abs(u)));

        for (let ri = 0; ri < rocasRio.length; ri++) {
          const rk = rocasRio[ri];
          const ox = x - rk.x, oz = z - rk.z;
          const d2 = ox * ox + oz * oz;
          const maxR = rk.r * 5.2;
          if (d2 > maxR * maxR) continue;
          const d = Math.sqrt(d2);
          o = Math.min(o, Math.max(0.02, d - rk.r * 0.92));

          // Coordenadas locales alineadas con la corriente: along < 0 (agua arriba), along > 0 (estela agua abajo)
          const along = ox * rk.dx + oz * rk.dz;
          const lat = Math.abs(-ox * rk.dz + oz * rk.dx);
          // Choque frontal (bow wave)
          if (along >= -rk.r * 1.9 && along <= rk.r * 0.45 && lat < rk.r * 1.45) {
            const fFrontal = Math.exp(-Math.pow((along + rk.r * 0.72) / (rk.r * 0.65), 2)) * (1 - lat / (rk.r * 1.45));
            rVal = Math.max(rVal, fFrontal * 1.15 * rk.fuerza);
          }
          // Estela en V y remolino detrás de la piedra
          if (along >= -rk.r * 0.15 && along <= rk.r * 4.8) {
            const tA = Math.max(0, along) / (rk.r * 4.8);
            const brazo = rk.r * (0.72 + tA * 1.35);
            const fV = Math.exp(-Math.pow((lat - brazo) / (rk.r * (0.48 + tA * 0.4)), 2)) * (1 - tA * 0.88);
            const fRem = (lat < rk.r * 1.15 ? (1 - lat / (rk.r * 1.15)) : 0) * Math.sin(Math.min(1, tA * 1.25) * Math.PI);
            rVal = Math.max(rVal, (fV * 0.95 + fRem * 0.85) * rk.fuerza);
          }
        }
        ori.push(o);
        rap.push(Math.min(1.35, rVal));
      }
      if (k > 0) for (let q = 0; q < W - 1; q++) { const a0 = (k - 1) * W + q, a1 = a0 + 1, b0 = k * W + q, b1 = b0 + 1; idx.push(a0, a1, b0, a1, b1, b0); }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aProf', new THREE.Float32BufferAttribute(prof, 1));
    g.setAttribute('aOrilla', new THREE.Float32BufferAttribute(ori, 1));
    g.setAttribute('aRapido', new THREE.Float32BufferAttribute(rap, 1));
    if (une) {
      g.setAttribute('aTinte', new THREE.Float32BufferAttribute(tinte, 3));
      g.setAttribute('aUnion', new THREE.Float32BufferAttribute(union, 2));
      g.userData.afluente = R.afluente;
    }
    g.setIndex(idx); g.computeVertexNormals();
  }
  _mallaRio(c) {
    const esc = this.esc, mu = E.muestrearCamino(c, 1.35), g = new THREE.BufferGeometry();
    const grp = new THREE.Group();
    grp.userData.caminoId = c.id;
    const rocasRio = [];

    if (mu.length >= 2) {
      const niv = E.nivelesRio(esc, c, mu);
      const cruz = [-1.1, -0.82, -0.58, -0.38, -0.2, 0, 0.2, 0.38, 0.58, 0.82, 1.1], W = cruz.length;
      const tang = [];
      const pend = [];
      for (let k = 0; k < mu.length; k++) {
        const k0 = Math.max(0, k - 1), k1 = Math.min(mu.length - 1, k + 1);
        const a = mu[k0], b = mu[k1];
        let dx = b.x - a.x, dz = b.z - a.z;
        const l = Math.hypot(dx, dz) || 1;
        dx /= l; dz /= l;
        tang.push({ dx, dz });
        const dSpan = Math.max(0.5, (b.d - a.d) || l);
        pend.push(Math.max(0, (niv[k0] - niv[k1]) / dSpan));
      }

      // Evitar colocar rocas del lecho donde haya puentes o cruces con caminos
      const evitar = [];
      if (typeof E.crucesCaminoRio === 'function') {
        for (const cr of E.crucesCaminoRio(esc)) {
          if (cr.rio === c || (cr.rio && cr.rio.id === c.id)) evitar.push({ x: cr.x, z: cr.z, r: Math.max(5.5, c.ancho * 1.1) });
        }
      }
      for (const el of (esc.elementos || [])) {
        if (el.tipo === 'puente' || el.tipo === 'puente_colgante') {
          evitar.push({ x: el.x, z: el.z, r: Math.max(6.5, ((el.props && el.props.largo) || 10) * 0.65) });
        }
      }

      // Generador pseudoaleatorio determinista por río para rocas sumergidas/emergentes
      let seed = 1337;
      const cid = String(c.id || c.nombre || 'rio');
      for (let i = 0; i < cid.length; i++) seed = (seed * 31 + cid.charCodeAt(i)) >>> 0;
      const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

      // Colocar rocas asentadas en el lecho del río (en rápidos y meandros)
      const pasoPiedras = Math.max(6.5, Math.min(11.5, c.ancho * 1.65));
      let sigDist = 4.5 + rnd() * 3.5;
      for (let k = 2; k < mu.length - 2 && rocasRio.length < 24; k++) {
        if (mu[k].d < sigDist) continue;
        const { dx, dz } = tang[k];
        const sl = pend[k];
        const nx = -dz, nz = dx;
        const uLat = (rnd() - 0.5) * 0.78;
        const rx = mu[k].x + nx * uLat * c.ancho;
        const rz = mu[k].z + nz * uLat * c.ancho;
        if (evitar.some(ev => Math.hypot(rx - ev.x, rz - ev.z) < ev.r)) {
          sigDist = mu[k].d + 3.5;
          continue;
        }
        const yAgua = niv[k];
        const yLecho = E.alturaEn(esc, rx, rz);
        const hAgua = yAgua - yLecho;
        if (hAgua < 0.08) { sigDist = mu[k].d + 3.0; continue; }

        const radBase = THREE.MathUtils.clamp(c.ancho * (0.11 + rnd() * 0.11), 0.36, 1.32);
        const sobreAgua = Math.min(radBase * 0.58, 0.14 + rnd() * 0.34);
        const yFondo = yLecho - radBase * 0.35;
        const yCima = yAgua + sobreAgua;
        const alturaTotal = Math.max(radBase * 0.9, yCima - yFondo);
        rocasRio.push({
          x: rx, z: rz, yAgua, yCentro: (yFondo + yCima) * 0.5,
          rx: radBase * (0.9 + rnd() * 0.35),
          ry: alturaTotal * 0.5 / 0.74,
          rz: radBase * (0.85 + rnd() * 0.32),
          r: radBase,
          rotY: Math.atan2(dx, dz) + (rnd() - 0.5) * 1.4,
          dx, dz,
          fuerza: THREE.MathUtils.clamp(0.45 + sl * 4.5 + (1 - Math.abs(uLat)) * 0.35, 0.38, 1.35),
          fase: rnd() * 20.0
        });
        // A veces añadir una piedra satélite pequeña creando un estrechamiento de rápidos
        if (sl > 0.035 && rnd() < 0.45 && rocasRio.length < 24) {
          const lado2 = uLat >= 0 ? -1 : 1;
          const offLat = uLat * c.ancho + lado2 * (radBase * 1.55 + rnd() * 0.7);
          if (Math.abs(offLat) < c.ancho * 0.46) {
            const sx = mu[k].x + nx * offLat + dx * (rnd() - 0.5) * 1.2;
            const sz = mu[k].z + nz * offLat + dz * (rnd() - 0.5) * 1.2;
            const yL2 = E.alturaEn(esc, sx, sz);
            if (yAgua - yL2 > 0.06) {
              const r2 = radBase * (0.55 + rnd() * 0.28);
              const yF2 = yL2 - r2 * 0.35, yC2 = yAgua + 0.10 + rnd() * 0.22;
              rocasRio.push({
                x: sx, z: sz, yAgua, yCentro: (yF2 + yC2) * 0.5,
                rx: r2 * 1.05, ry: Math.max(r2 * 0.85, yC2 - yF2) * 0.5 / 0.74, rz: r2 * 0.95,
                r: r2, rotY: rnd() * Math.PI * 2, dx, dz,
                fuerza: THREE.MathUtils.clamp(0.42 + sl * 4.2, 0.35, 1.2), fase: rnd() * 20.0
              });
            }
          }
        }
        sigDist = mu[k].d + pasoPiedras * (sl > 0.04 ? 0.65 : 1.0) * (0.75 + rnd() * 0.55);
      }

      // Uniones: desembocaduras, afluentes y pies de cascada (js/uniones-agua.js). Con hielo, la cinta de siempre
      const U = esc.terreno.agua && esc.terreno.agua.congelada ? null : unirRio(E, esc, c, mu, niv, this._piesCascadas());
      if (U) for (let i = rocasRio.length - 1; i >= 0; i--) { // sin rocas donde el río ya se funde, y con el agua a su nivel nuevo
        const rk = rocasRio[i];
        let k = 0, d2 = Infinity;
        for (let q = 0; q < U.mu.length; q++) { const d = (U.mu[q].x - rk.x) ** 2 + (U.mu[q].z - rk.z) ** 2; if (d < d2) { d2 = d; k = q; } }
        if (U.borra[k] > 0.12 || d2 > c.ancho * c.ancho) rocasRio.splice(i, 1);
        else rk.yAgua = Math.max(rk.yAgua, U.niv[k]);
      }
      this._cintaRio(g, c, U || { mu, niv, tang }, rocasRio, cruz);
    }
    // río abajo: las ondas avanzan en el sentido del camino (v crece con la distancia); si el agua global está congelada, usa hielo glaciar
    const rioCongelado = !!(esc.terreno.agua && esc.terreno.agua.congelada);
    let matRio;
    if (rioCongelado) {
      const escG = esc.terreno.agua && esc.terreno.agua.escarcha != null && Number.isFinite(Number(esc.terreno.agua.escarcha))
        ? Math.max(0, Math.min(1, Number(esc.terreno.agua.escarcha))) : 1;
      if (!this._matRioHielo) this._matRioHielo = this.crearMaterialHielo({ colorSomero: '#cde5f0', colorHondo: '#25526b', hondura: 0.9, escala: 5.5, escarcha: escG });
      else if (this._matRioHielo.userData && this._matRioHielo.userData.u && this._matRioHielo.userData.u.uEscarcha) this._matRioHielo.userData.u.uEscarcha.value = escG;
      matRio = this._matRioHielo;
    } else {
      if (!this._matRio) this._matRio = this.crearMaterialAgua({ flujo: [0.08, -1], colorSomero: '#5a7a62', colorHondo: '#1b4746', hondura: 1.0, union: true });
      matRio = this._matRio;
    }
    const mAgua = new THREE.Mesh(g, matRio);
    mAgua.receiveShadow = true; mAgua.userData.caminoId = c.id;
    mAgua.renderOrder = g.userData.afluente ? 2.2 : 2.1; // encima del mar y del lago en que se funde; el afluente, encima del grande
    mAgua.userData.aguaRio = true; // los rápidos realistas (js/lago-wateryjs.js) ocultan aquí su tramo
    grp.userData.rocasRio = rocasRio;
    grp.add(mAgua);

    // Instanciar rocas del río + estelas/remolinos animados + salpicaduras de choque
    if (rocasRio.length) {
      this._recursosRio();
      const imRocas = new THREE.InstancedMesh(this._geoRocaRio, this._matRocaRio, rocasRio.length);
      const dummy = new THREE.Object3D();
      const colInst = new THREE.Color();
      for (let i = 0; i < rocasRio.length; i++) {
        const rk = rocasRio[i];
        dummy.position.set(rk.x, rk.yCentro, rk.z);
        dummy.rotation.set(((i * 17) % 10) * 0.04, rk.rotY, ((i * 23) % 10) * 0.04);
        dummy.scale.set(rk.rx, rk.ry, rk.rz);
        dummy.updateMatrix();
        imRocas.setMatrixAt(i, dummy.matrix);
        const tC = 0.84 + ((i * 37) % 100) / 300;
        colInst.setRGB(tC, tC * 1.02, tC * 0.96);
        imRocas.setColorAt(i, colInst);
      }
      imRocas.castShadow = true;
      imRocas.receiveShadow = true;
      imRocas.computeBoundingSphere();
      grp.add(imRocas);

      // 1 solo Mesh combinado con las estelas de choque y remolinos alrededor de cada roca
      const ePos = [], eUv = [], eFase = [], eFuerza = [], eIdx = [];
      for (let i = 0; i < rocasRio.length; i++) {
        const rk = rocasRio[i];
        const nx = -rk.dz, nz = rk.dx;
        const wLat = rk.r * 2.45;
        const lFrente = -rk.r * 1.35;
        const lCola = rk.r * 4.75;
        const yW = rk.yAgua + 0.045;
        const base = i * 4;
        const ptsQ = [
          { lat: -wLat, al: lFrente, u: 0, v: 0 },
          { lat:  wLat, al: lFrente, u: 1, v: 0 },
          { lat: -wLat, al: lCola,   u: 0, v: 1 },
          { lat:  wLat, al: lCola,   u: 1, v: 1 }
        ];
        for (const pq of ptsQ) {
          ePos.push(rk.x + nx * pq.lat + rk.dx * pq.al, yW, rk.z + nz * pq.lat + rk.dz * pq.al);
          eUv.push(pq.u, pq.v);
          eFase.push(rk.fase);
          eFuerza.push(rk.fuerza);
        }
        eIdx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      }
      const geoEst = new THREE.BufferGeometry();
      geoEst.setAttribute('position', new THREE.Float32BufferAttribute(ePos, 3));
      geoEst.setAttribute('uv', new THREE.Float32BufferAttribute(eUv, 2));
      geoEst.setAttribute('aFase', new THREE.Float32BufferAttribute(eFase, 1));
      geoEst.setAttribute('aFuerza', new THREE.Float32BufferAttribute(eFuerza, 1));
      geoEst.setIndex(eIdx);
      const mEstelas = new THREE.Mesh(geoEst, this._matEstelaRio);
      mEstelas.userData.estelaRio = true;
      mEstelas.renderOrder = 3;
      grp.add(mEstelas);

      // Salpicaduras ligeras donde la corriente impacta contra las rocas
      const gotasPorRoca = 6;
      const nGotas = Math.min(132, rocasRio.length * gotasPorRoca);
      const posG = new Float32Array(nGotas * 3);
      const semG = [];
      for (let i = 0; i < nGotas; i++) {
        const rk = rocasRio[i % rocasRio.length];
        const lado = (i % 2 === 0 ? 1 : -1) * (0.25 + ((i * 19) % 10) * 0.08);
        semG.push({
          rk,
          lado,
          f0: ((i * 0.6180339) % 1),
          vel: 1.35 + ((i * 29) % 10) * 0.12 * rk.fuerza,
          hMax: (0.22 + ((i * 13) % 10) * 0.045) * rk.fuerza,
          alcance: rk.r * (0.75 + ((i * 23) % 10) * 0.08)
        });
      }
      const geoG = new THREE.BufferGeometry();
      geoG.setAttribute('position', new THREE.BufferAttribute(posG, 3));
      const matG = new THREE.PointsMaterial({
        map: this._texGotaRio, color: '#eefaff', size: 0.24,
        transparent: true, opacity: 0.72, depthWrite: false, sizeAttenuation: true
      });
      const ptsSpray = new THREE.Points(geoG, matG);
      ptsSpray.renderOrder = 4;
      ptsSpray.frustumCulled = false;
      grp.add(ptsSpray);

      const animarSpray = (t) => {
        const arr = geoG.attributes.position.array;
        for (let i = 0; i < nGotas; i++) {
          const s = semG[i];
          const rk = s.rk;
          const nx = -rk.dz, nz = rk.dx;
          const u = (t * s.vel + s.f0) % 1;
          // Arco balístico desde la cara de impacto hacia los flancos y corriente abajo
          const along = -rk.r * 0.85 + u * (rk.r * 1.85 + s.alcance);
          const lat = s.lado * rk.r * (0.45 + u * 1.45);
          const y = rk.yAgua + 0.04 + 4 * u * (1 - u) * s.hMax;
          arr[i * 3]     = rk.x + rk.dx * along + nx * lat;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = rk.z + rk.dz * along + nz * lat;
        }
        geoG.attributes.position.needsUpdate = true;
      };
      animarSpray(0);
      grp.userData.animar = animarSpray;
    }

    return grp;
  }
  _recursosLosaCamino() {
    if (!this._geoLosaBorde) {
      // Losa / piedra plana biselada irregular para los márgenes del camino empedrado
      const geo = new THREE.CylinderGeometry(0.46, 0.56, 0.24, 7, 2);
      const pos = geo.attributes.position;
      const col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const a = Math.atan2(z, x);
        const rIrreg = 0.88 + 0.14 * Math.sin(a * 3.0 + 0.7) + 0.08 * Math.cos(a * 5.0 - 1.2);
        x *= rIrreg;
        z *= rIrreg * 0.84;
        // Cara superior ligeramente redondeada y natural
        if (y > 0.06) y += (0.04 - Math.hypot(x, z) * 0.06);
        pos.setXYZ(i, x, y, z);
        const hNorm = THREE.MathUtils.clamp((y + 0.12) / 0.24, 0, 1);
        const ao = 0.68 + hNorm * 0.34;
        col[i * 3] = ao; col[i * 3 + 1] = ao * 0.99; col[i * 3 + 2] = ao * 0.95;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.computeVertexNormals();
      asegurarUV2(geo);
      this._geoLosaBorde = geo;
      this._matLosaBorde = materialRoca('granito', 1.7);
    }
  }
  _mallaCamino(c) {
    const esc = this.esc;
    if (E.esRio(c)) return this._mallaRio(c);
    const mu = E.muestrearCamino(c, 1.5);
    const g = new THREE.BufferGeometry();
    if (mu.length < 2) { const m = new THREE.Mesh(g); m.userData.caminoId = c.id; return m; }
    // Color de la superficie en cada punto (por tramos, con 3 m de transición) y líneas blancas donde hay asfalto o bordes
    const colTipo = tp => { const t = E.TIPOS_CAMINO.find(x => x[0] === tp) || E.TIPOS_CAMINO[0]; return new THREE.Color(E.MATERIALES[t[2]].color); };
    const cache = {}, colDe = tp => cache[tp] || (cache[tp] = colTipo(tp));
    const blanco = new THREE.Color('#f2f2f2');
    const hayLineas = c.bordes || c.tipo === 'asfalto' || (c.tramos || []).some(t => t.tipo === 'asfalto');
    const esNatural = !hayLineas;
    const tex = !!this.suelos;
    // con texturas: columnas exteriores para borde orgánico difuminado con el terreno y tierra/gravilla
    const cruz = (hayLineas
      ? [-0.5, -0.47, -0.462, -0.448, -0.44, -0.2, 0, 0.2, 0.44, 0.448, 0.462, 0.47, 0.5]
      : [-0.52, -0.42, -0.2, 0, 0.2, 0.42, 0.52]);
    // fundido con el terreno: la cinta se ensancha y es el material quien decide, piedra a piedra, dónde acaba (materialCamino)
    const funde = tex && esNatural && [c.tipo, ...(c.tramos || []).map(t => t.tipo)].some(t => E.fusionCamino(c, t) > 0.01), fuera = Math.min(1.6, c.ancho * 0.36) / c.ancho;
    if (funde) { cruz.length = 0; cruz.push(-0.5 - fuera, -0.5 - fuera * 0.45, -0.46, -0.24, 0, 0.24, 0.46, 0.5 + fuera * 0.45, 0.5 + fuera); }
    else if (tex) { cruz.unshift(hayLineas ? -0.56 : -0.64); cruz.push(hayLineas ? 0.56 : 0.64); }
    const tipos = E.TIPOS_CAMINO.map(t => t[0]);
    // Puentes de este camino: bajo el tablero no se dibuja el camino y a los lados sube en rampa hasta él
    const puentes = E.puentesDeCamino(esc, c);
    const enPuente = d => puentes.some(b => d > b.d0 + 0.4 && d < b.d1 - 0.4);
    // rampa: { alto (tablero), f (0 lejos del puente … 1 en su extremo) } o null
    const rampaEn = d => {
      let r = null;
      for (const b of puentes) {
        const fuera = d < b.d0 ? b.d0 - d : d > b.d1 ? d - b.d1 : 0;
        if (fuera > b.rampa) continue;
        const f = THREE.MathUtils.smoothstep(1 - fuera / b.rampa, 0, 1);
        if (!r || f > r.f) r = { alto: b.alto, f };
      }
      return r;
    };
    const hueco = new Uint8Array(mu.length);
    const pueblos = esc.elementos.filter(e => e.tipo === 'pueblo' && e.props.cfg);
    let pesos = null;
    const pesosEn = d => { const p = new Array(8).fill(0); for (const dd of [d - 1.5, d, d, d + 1.5]) p[Math.max(0, tipos.indexOf(E.superficieEn(c, dd)))] += 0.25; return p; };
    const escTex = escalaCamino(c.tipo);
    if (tex) { // texturas de las superficies de este camino (las demás no se descargan)
      const capas = new Set([capaCamino(c.tipo), capaTierraCamino(esc.terreno.bioma)]);
      for (const q of mu) capas.add(capaCamino(E.superficieEn(c, q.d)));
      this.suelos.pedirCapas(capas);
    }
    const pA = [], pB = [], extra = [];
    let base = null, lineas = false;
    const muestraSup = d => {
      const a = colDe(E.superficieEn(c, d - 1.5)), b = colDe(E.superficieEn(c, d)), cc = colDe(E.superficieEn(c, d + 1.5));
      base = new THREE.Color((a.r + b.r * 2 + cc.r) / 4, (a.g + b.g * 2 + cc.g) / 4, (a.b + b.b * 2 + cc.b) / 4);
      lineas = c.bordes || E.superficieEn(c, d) === 'asfalto';
    };
    const colorEn = u => { const a = Math.abs(u); if (lineas && a > 0.445 && a < 0.465) return blanco; if (a > 0.466) return base.clone().multiplyScalar(0.82); return base; };
    const pos = [], col = [], uv = [], idx = [];
    const W = cruz.length;
    const agua = esc.terreno.agua.activa ? esc.terreno.agua.nivel + 0.3 : -Infinity;
    const losasBorde = [];
    const hashCam = (a, b) => {
      let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    };
    const semCam = (c.id ? String(c.id).length * 31 : 7) + Math.round((mu[0].x || 0) * 3 + (mu[0].z || 0) * 5);

    for (let k = 0; k < mu.length; k++) {
      const a = mu[Math.max(0, k - 1)], b = mu[Math.min(mu.length - 1, k + 1)];
      let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const nx = -dz, nz = dx;
      const supActual = E.superficieEn(c, mu[k].d);
      muestraSup(mu[k].d);
      if (tex) pesos = pesosEn(mu[k].d);
      // bajo un puente o dentro de un pueblo (allí la calzada son las calles del pueblo) no se dibuja
      hueco[k] = (puentes.length && enPuente(mu[k].d)) || pueblos.some(pu => E.dentroTerrenoPueblo(pu, mu[k].x, mu[k].z, 1)) ? 1 : 0;
      const rampa = puentes.length ? rampaEn(mu[k].d) : null, fus = funde ? E.fusionCamino(c, supActual) : 0;
      for (let q = 0; q < W; q++) {
        const u = cruz[q], au = Math.abs(u);
        // Pequeña ondulación orgánica en las columnas exteriores de caminos naturales para romper el trazado recto
        let uEff = u;
        if (esNatural && au >= 0.40) {
          const sgn = u < 0 ? -1 : 1;
          const piedra = supActual === 'piedra' || supActual === 'adoquin'; // lo colocado va más recto que lo pisado
          const onda = Math.sin(mu[k].d * 0.55 + sgn * 1.9 + semCam * 0.1) * 0.032 + Math.sin(mu[k].d * 1.35 - sgn * 0.7) * 0.018 + (piedra ? 0 : Math.sin(mu[k].d * 0.21 + sgn * 2.6 + semCam) * 0.045);
          uEff = u + onda * THREE.MathUtils.clamp((au - 0.36) / 0.28, 0, 1);
        }
        const x = mu[k].x + nx * uEff * c.ancho, z = mu[k].z + nz * uEff * c.ancho;
        let y = Math.max(E.alturaEn(esc, x, z), agua) + (au > 0.54 ? 0.03 : au > 0.47 ? 0.07 : 0.13);
        if (funde) y += (au > 0.5 ? 0.05 : 0.1) - (au > 0.54 ? 0.03 : au > 0.47 ? 0.07 : 0.13);
        if (rampa) y = Math.max(y, THREE.MathUtils.lerp(y, rampa.alto + 0.05, rampa.f));
        pos.push(x, y, z);
        const v = 0.95 + ((k * 7 + q * 13) % 10) / 100;
        if (tex) {
          const linea = lineas && au > 0.445 && au < 0.465 ? 1 : 0;
          const borde = au > 0.47 && !funde ? 0.84 : 1; // arcén algo más oscuro
          col.push(v * borde, v * borde, v * borde);
          pA.push(pesos[0], pesos[1], pesos[2], pesos[3]); pB.push(pesos[4], pesos[5], pesos[6], pesos[7]);
          const bordeNorm = (lineas || supActual === 'asfalto') ? -1 : au * 2.0;
          const opBase = funde ? (au >= 0.499 + fuera ? 0 : 1) : hayLineas ? (au > 0.55 ? 0 : au > 0.5 ? 0.55 : 1) : (au > 0.62 ? 0 : au > 0.52 ? 0.80 : 1);
          extra.push(bordeNorm, linea || -fus, opBase, c.ancho);
          uv.push((uEff + 0.5) * c.ancho / escTex, mu[k].d / escTex);
        } else {
          const cc = colorEn(u);
          col.push(cc.r * v, cc.g * v, cc.b * v);
          uv.push((u + 0.5) * c.ancho / 6, mu[k].d / 6);
        }
      }

      // Losas ligeramente separadas y piedras sueltas en los márgenes de caminos empedrados/piedra/adoquín/grava/tierra
      if (esNatural && !hueco[k] && !rampa && supActual !== 'asfalto' && supActual !== 'nieve') {
        const esEmpedrado = supActual === 'piedra' || supActual === 'adoquin';
        const probLosa = esEmpedrado ? 0.62 : 0.55;
        for (const lado of [-1, 1]) {
          const h0 = hashCam(k * 13 + (lado > 0 ? 7 : 3), semCam);
          if (h0 > probLosa) continue;
          const h1 = hashCam(k * 19 + lado * 11, semCam + 5);
          const h2 = hashCam(k * 29 + lado * 17, semCam + 13);
          const h3 = hashCam(k * 37 + lado * 23, semCam + 29);
          const h4 = hashCam(k * 43 + lado * 31, semCam + 47);
          const offLat = c.ancho * (0.47 + h1 * 0.14) + (h2 - 0.35) * 0.38 + fus * h4 * h4 * 1.1;
          const offLon = (h3 - 0.5) * 1.15;
          const lx = mu[k].x + nx * lado * offLat + dx * offLon;
          const lz = mu[k].z + nz * lado * offLat + dz * offLon;
          const ly = E.alturaEn(esc, lx, lz);
          if (ly <= agua + 0.15) continue;
          // en tierra y grava, casi todo piedras pequeñas y alguna grande
          const talla = esEmpedrado ? 1 : h4 > 0.86 ? 0.95 : 0.26 + h1 * 0.34;
          const sx = ((esEmpedrado ? 0.56 : 0.38) + h2 * (esEmpedrado ? 0.52 : 0.36)) * talla;
          const sz = ((esEmpedrado ? 0.46 : 0.34) + h3 * (esEmpedrado ? 0.44 : 0.30)) * talla;
          const sy = ((esEmpedrado ? 0.42 : 0.55) + h4 * 0.42) * Math.sqrt(talla) * (esEmpedrado ? 1 : 0.8);
          losasBorde.push({ x: lx, y: ly + 0.02, z: lz, sx, sy, sz, yaw: Math.atan2(dx, dz) + (h1 - 0.5) * 1.4, h4, h2 });
        }
      }

      if (k > 0 && !(hueco[k] && hueco[k - 1])) for (let q = 0; q < W - 1; q++) { const a0 = (k - 1) * W + q, a1 = a0 + 1, b0 = k * W + q, b1 = b0 + 1; idx.push(a0, a1, b0, a1, b1, b0); }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (tex) {
      g.setAttribute('aPesosA', new THREE.Float32BufferAttribute(pA, 4));
      g.setAttribute('aPesosB', new THREE.Float32BufferAttribute(pB, 4));
      g.setAttribute('aExtra', new THREE.Float32BufferAttribute(extra, 4));
    }
    g.setIndex(idx); g.computeVertexNormals();
    if (tex && !this._matCamino) this._matCamino = materialCamino(this.suelos);
    if (tex) setTierraCamino(this._matCamino, esc.terreno.bioma);
    const m = new THREE.Mesh(g, tex ? this._matCamino : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: c.tipo === 'asfalto' ? 0.75 : 0.95, map: this.texSuelo, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.receiveShadow = true; m.userData.caminoId = c.id;

    if (!losasBorde.length || !this.fotorrealismo.geometria) return m;
    this._recursosLosaCamino();
    const grp = new THREE.Group();
    grp.userData.caminoId = c.id;
    grp.add(m);
    const im = new THREE.InstancedMesh(this._geoLosaBorde, this._matLosaBorde, losasBorde.length);
    const mtx = new THREE.Matrix4(), pV = new THREE.Vector3(), qV = new THREE.Quaternion(), eV = new THREE.Euler(), sV = new THREE.Vector3(), cV = new THREE.Color();
    for (let i = 0; i < losasBorde.length; i++) {
      const lo = losasBorde[i];
      // Inclina suavemente la losa siguiendo la pendiente del suelo para que asiente sin despegarse
      const hx = (E.alturaEn(esc, lo.x + 0.5, lo.z) - E.alturaEn(esc, lo.x - 0.5, lo.z));
      const hz = (E.alturaEn(esc, lo.x, lo.z + 0.5) - E.alturaEn(esc, lo.x, lo.z - 0.5));
      eV.set(THREE.MathUtils.clamp(hz * 0.65, -0.35, 0.35), lo.yaw, THREE.MathUtils.clamp(-hx * 0.65, -0.35, 0.35), 'YXZ');
      qV.setFromEuler(eV);
      pV.set(lo.x, lo.y, lo.z);
      sV.set(lo.sx, lo.sy, lo.sz);
      mtx.compose(pV, qV, sV);
      im.setMatrixAt(i, mtx);
      const lum = 0.76 + lo.h4 * 0.30;
      const cal = (lo.h2 - 0.5) * 0.08;
      cV.setRGB((lum + cal) * 1.12, lum + cal * 0.35, (lum - cal * 0.45) * 0.80); // el granito es azulado: se templa para que case con el suelo
      im.setColorAt(i, cV);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = true;
    im.receiveShadow = true;
    im.userData.caminoId = c.id;
    grp.add(im);
    return grp;
  }

  // --- Elementos ---
  _ctx(el) {
    const self = this;
    return {
      escena: this,
      esc: this.esc, editor: this.o.editor, etiquetas: this.o.etiquetas, mostrarAreas: this.o.mostrarAreas,
      baseY: this._baseY(el),
      cargarModelo: ruta => self.cargarModelo(ruta),
      animar: (obj, anims) => self._animar(obj, anims),
      muestrasCaminos: () => self.muestrasCaminos(),
      vegetacion: this.vegetacion, troncos: this.troncos,
      realistas: this.o.arbolesRealistas !== false && this.fotorrealismo.geometria,
      geometria: this.fotorrealismo.geometria,
      pbr: this.fotorrealismo.pbr,
      materialAgua: opts => self.crearMaterialAgua(opts),
      materialHielo: opts => self.crearMaterialHielo(opts),
      materialLava: opts => materialLava(Object.assign({ tiempo: self.tiempoAgua }, opts)),
      tiempoAgua: self.tiempoAgua,
      tiempo: () => self.tiempoJuego(),
      estadoLuzDia: self.estadoLuzDia,
      calidad: self.o.calidad,
      matFoto: (id, color, extra) => matFoto(id, color, extra),
      alCambiar: () => self.o.alCambiar && self.o.alCambiar()
    };
  }
  _baseY(el) { return E.alturaEn(this.esc, el.x, el.z) + (el.y || 0); }
  _sincronizarCuevasTerreno() {
    const u = this.terreno && this.terreno.material && this.terreno.material.userData && this.terreno.material.userData.u;
    if (!u || !u.uNumCuevas || !this.esc) return;
    const cuevas = (this.esc.elementos || []).filter(e => e.tipo === 'cueva');
    let nBocas = 0;
    let nCams = 0;
    for (let i = 0; i < cuevas.length; i++) {
      const el = cuevas[i], p = el.props || {}, s = el.escala || 1;
      const baseY = this._baseY(el);
      const rot = (el.rotY || 0) * DEG;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const esp = E && E.calcularEspinaCueva ? E.calcularEspinaCueva(el, { conEscala: true }) : null;

      const esMoria = p.perfilBoveda === 'moria';
      const flagBoca = esMoria ? 2.0 : 1.0;

      // 1) Boca de entrada (siempre recortada limpia en la ladera)
      const maxBocas = u.uCuevaPos.value.length;
      if (nBocas < maxBocas) {
        const wBoca = Math.max(3, p.ancho || 6.5) * s * 0.5;
        const hBoca = Math.max(2.5, p.alto || 5.0) * s;
        const profBoca = esp ? Math.min(esp.longitudTotal, Math.max(5.5 * s, wBoca * 1.4)) : Math.max(6, p.fondo || 18) * s;
        u.uCuevaPos.value[nBocas].set(el.x, baseY, el.z, rot);
        u.uCuevaDim.value[nBocas].set(wBoca, hBoca, profBoca, flagBoca);
        nBocas++;
      }

      // 2) Boca de salida (si es túnel pasante)
      if (esp && p.tunel && esp.bocaSalida && nBocas < maxBocas) {
        const bs = esp.bocaSalida;
        const wx = el.x + bs.x * cs + bs.z * sn;
        const wz = el.z - bs.x * sn + bs.z * cs;
        // La boca de salida apunta hacia afuera en dirección +t (inversa a entrada)
        const thetaOut = Math.atan2(bs.tx, -bs.tz);
        const rotSalida = rot - thetaOut + Math.PI;
        u.uCuevaPos.value[nBocas].set(wx, baseY, wz, rotSalida);
        u.uCuevaDim.value[nBocas].set(bs.halfW, bs.alto, Math.max(5.0 * s, bs.halfW * 1.4), flagBoca);
        nBocas++;
      }

      // 3) Recortes volumétricos por cámara / espina para que nunca asome terreno dentro de bóvedas curvas
      if (esp && u.uCuevaCamPos && u.uCuevaCamH) {
        const ms = esp.muestras;
        const pasoDist = Math.max(3.4 * s, esp.longitudTotal / Math.max(4, Math.floor(24 / Math.max(1, cuevas.length))));
        let ultDist = -999;
        for (let k = 0; k < ms.length && nCams < 24; k++) {
          const m = ms[k];
          const esUltimo = k === ms.length - 1;
          if (m.dist - ultDist < pasoDist && !esUltimo) continue;
          ultDist = m.dist;
          const wx = el.x + m.x * cs + m.z * sn;
          const wz = el.z - m.x * sn + m.z * cs;
          u.uCuevaCamPos.value[nCams].set(wx, baseY, wz, m.halfW * 1.02);
          const rawH = (esMoria ? -1 : 1) * m.alto * 1.03;
          const pack = u.uCuevaCamH.value[nCams >> 2];
          if (pack && typeof pack.setComponent === 'function') pack.setComponent(nCams & 3, rawH);
          else u.uCuevaCamH.value[nCams] = rawH;
          nCams++;
        }
      }
    }
    u.uNumCuevas.value = nBocas;
    if (u.uNumCuevaCams) u.uNumCuevaCams.value = nCams;
  }
  reconstruirElementos() {
    this._conArbolesMontes = null; // los bosques pueden haber cambiado de especie
    this.pradera.invalidar();
    this._zonasVientoCache = null;
    this._limpiarAssetsInstanciados();
    for (const id of Array.from(this.objetos.keys())) this.quitarElemento(id);
    for (const el of this.esc.elementos) this.actualizarElemento(el);
    this._sincronizarCuevasTerreno();
    this._construirBloquesAcantilado();
    this._lucesDinamicasSucias = true;
    this._programarSyncAssetsCC0();
  }
  _limpiarAssetsInstanciados() {
    if (!this.gAssetsInstanciados) return;
    this._repartosAssets = [];
    for (const child of this.gAssetsInstanciados.children.slice()) {
      this.gAssetsInstanciados.remove(child);
      if (child.isPoints) child.geometry.dispose();
      if (child.isInstancedMesh && typeof child.dispose === 'function') {
        child.dispose();
      }
    }
  }
  _programarSyncAssetsCC0() {
    if (this._syncAssetsTimer != null) return this._assetsSyncPromise;
    this._assetsSyncPromise = new Promise(resolve => {
      this._syncAssetsTimer = setTimeout(() => {
        this._syncAssetsTimer = null;
        this._sincronizarAssetsCC0().then(resolve, () => resolve());
      }, 0);
    });
    return this._assetsSyncPromise;
  }
  async _sincronizarAssetsCC0() {
    const gen = ++this._assetsSyncGen;
    if (!this.esc || !Array.isArray(this.esc.elementos)) {
      this._limpiarAssetsInstanciados();
      return;
    }
    const items = this.esc.elementos.filter(el => el && el.tipo === 'asset_cc0');
    if (!items.length) {
      this._limpiarAssetsInstanciados();
      return;
    }

    // Agrupar por (source, assetId, url, resolution, targetHeight) para descargar una sola vez e instanciar repetidos
    const grupos = new Map();
    for (const el of items) {
      const p = el.props || {};
      const source = p.source === 'local' ? 'local' : 'polyhaven';
      const assetId = String(p.assetId || p.polyHavenId || '').trim();
      const url = String(p.url || '').trim();
      if (!assetId && !url) continue;
      const resolution = p.resolution || '1k';
      const targetHeight = Number(p.targetHeight) > 0 ? Number(p.targetHeight) : 0;
      const envMapIntensity = p.envMapIntensity != null ? Number(p.envMapIntensity) : 1.0;
      const key = `${source}|${assetId}|${url}|${resolution}|${targetHeight.toFixed(3)}|${envMapIntensity.toFixed(2)}`;
      if (!grupos.has(key)) {
        grupos.set(key, { source, assetId, url, resolution, targetHeight, envMapIntensity, elementos: [] });
      }
      grupos.get(key).elementos.push(el);
    }

    this._cargandoAssetsCC0++;
    this._cargando = (this._cargando || 0) + 1;
    this.o.alCargar && this.o.alCargar(this._cargando);
    try {
      const entries = Array.from(grupos.values());
      const loaded = await Promise.all(entries.map(grp =>
        this.assetRegistry.loadModel(
          { source: grp.source, assetId: grp.assetId, url: grp.url || undefined },
          { resolution: grp.resolution, targetHeight: grp.targetHeight, envMapIntensity: grp.envMapIntensity }
        ).then(rec => ({ grp, rec }))
      ));

      if (gen !== this._assetsSyncGen) return;

      this._limpiarAssetsInstanciados();
      const tmpPos = new THREE.Vector3();
      const tmpQuat = new THREE.Quaternion();
      const tmpScale = new THREE.Vector3();
      const tmpElemMat = new THREE.Matrix4();
      const tmpFinalMat = new THREE.Matrix4();
      const yAxis = new THREE.Vector3(0, 1, 0);
      let sdkNecesitaActualizar = false;

      const limpiarSlot = (slot) => {
        if (!slot) return;
        for (const ch of slot.children.slice()) {
          slot.remove(ch);
          ch.traverse(n => {
            if (n.geometry && !(n.geometry.userData && n.geometry.userData.compartida)) {
              n.geometry.dispose();
            }
          });
        }
      };

      for (const { grp, rec } of loaded) {
        if (!rec || !rec.template) {
          // Fallback silencioso: reemplazar wireframe de carga por marcador discreto sin congelar la escena
          for (const el of grp.elementos) {
            const wrap = this.objetos.get(el.id);
            const slot = wrap && wrap.children[0];
            if (!slot) continue;
            limpiarSlot(slot);
            slot.add(marcadorFalta('CC0: ' + (grp.assetId || 'local')));
          }
          continue;
        }

        const usarInstancing = grp.elementos.length >= 2 && rec.canInstance && rec.parts.length > 0;
        const size = rec.size || { x: 1, y: 1, z: 1 };

        // Sincronizar radio/altura real para colisionadores SDK y reporte espacial
        for (const el of grp.elementos) {
          const p = el.props || (el.props = {});
          if (Math.abs((p._radioCol || 0) - rec.radius) > 0.05 || Math.abs((p._altoCol || 0) - size.y) > 0.05) {
            p._radioCol = Math.round(rec.radius * 100) / 100;
            p._altoCol = Math.round(size.y * 100) / 100;
            sdkNecesitaActualizar = true;
          }
        }

        const foco = focoDeFarol(rec.parts); // farolas y faroles: un resplandor de noche (js/farolas.js)
        if (foco) {
          this.gAssetsInstanciados.add(crearHalos(grp.elementos.map(el => {
            const sc = el.escala != null ? el.escala : 1, p = foco.clone().multiplyScalar(sc).applyAxisAngle(yAxis, (el.rotY || 0) * DEG);
            return { x: el.x + p.x, y: this._baseY(el) + p.y, z: el.z + p.z, escala: sc };
          }), Math.max(0.9, Math.min(2.2, size.y * 0.6))));
        }

        if (usarInstancing) {
          // 1 InstancedMesh por sub-malla compartida para minimizar draw calls
          for (const part of rec.parts) {
            const im = new THREE.InstancedMesh(part.geometry, part.material, grp.elementos.length);
            im.name = `inst_${grp.assetId || 'cc0'}`;
            im.castShadow = part.castShadow;
            im.receiveShadow = part.receiveShadow;
            for (let i = 0; i < grp.elementos.length; i++) {
              const el = grp.elementos[i];
              tmpPos.set(el.x, this._baseY(el), el.z);
              tmpQuat.setFromAxisAngle(yAxis, (el.rotY || 0) * DEG);
              const sc = el.escala != null ? el.escala : 1;
              tmpScale.setScalar(sc);
              tmpElemMat.compose(tmpPos, tmpQuat, tmpScale);
              tmpFinalMat.multiplyMatrices(tmpElemMat, part.localMatrix);
              im.setMatrixAt(i, tmpFinalMat);
            }
            im.instanceMatrix.needsUpdate = true;
            im.computeBoundingSphere();
            this.gAssetsInstanciados.add(sombraSencilla(im));
            if (im.geometry.userData.nCompleta && !this.o.editor) { // un modelo con versión ligera: la usa de lejos
              const r = new RepartoLejano(THREE, im, { distancia: 35 * Math.max(1, ...grp.elementos.map(e => e.escala || 1)), lejos: 'sencilla' });
              this._repartosAssets.push(r); this.gAssetsInstanciados.add(r.lejana);
            }
          }

          // Proxy invisible en gElementos para selección/gizmo en el editor sin duplicar draw calls visibles
          for (const el of grp.elementos) {
            const wrap = this.objetos.get(el.id);
            const slot = wrap && wrap.children[0];
            if (!slot) continue;
            limpiarSlot(slot);
            const proxyGeo = new THREE.BoxGeometry(Math.max(0.4, size.x), Math.max(0.4, size.y), Math.max(0.4, size.z));
            const proxyMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
            const proxy = new THREE.Mesh(proxyGeo, proxyMat);
            proxy.position.y = Math.max(0.4, size.y) * 0.5;
            proxy.userData.esProxyCC0 = true;
            slot.add(proxy);
          }
        } else {
          // Instancia única (o modelo con animaciones): clon ligero compartiendo geometrías y materiales cacheados
          for (const el of grp.elementos) {
            const wrap = this.objetos.get(el.id);
            const slot = wrap && wrap.children[0];
            if (!slot) continue;
            limpiarSlot(slot);
            const obj = (rec.animations && rec.animations.length)
              ? SkeletonUtils.clone(rec.template)
              : rec.template.clone(true);
            const sombras = !(el.props && el.props.sombras === false);
            obj.traverse(n => {
              if (n.isMesh) {
                n.castShadow = sombras && n.castShadow;
                n.receiveShadow = true;
                sombraSencilla(n);
                if (n.geometry && n.geometry.userData) n.geometry.userData.compartida = true;
              }
            });
            slot.add(obj);
            if (rec.animations && rec.animations.length) this._animar(obj, rec.animations);
          }
        }
      }

      if (sdkNecesitaActualizar && this.sdk && this.esc) {
        this.sdk.usar(this.esc, this);
      }
      if (this.o.alCambiar) this.o.alCambiar();
    } finally {
      this._cargandoAssetsCC0 = Math.max(0, (this._cargandoAssetsCC0 || 1) - 1);
      this._cargando = Math.max(0, (this._cargando || 1) - 1);
      this.o.alCargar && this.o.alCargar(this._cargando);
    }
  }
  _zonasViento() {
    if (this._zonasVientoCache) return this._zonasVientoCache;
    const res = [];
    if (this.esc && Array.isArray(this.esc.elementos)) {
      for (let i = 0; i < this.esc.elementos.length; i++) {
        const el = this.esc.elementos[i];
        if (el.tipo !== 'viento') continue;
        const p = el.props || {};
        const d = Array.isArray(p.direccion) && p.direccion.length >= 3 ? p.direccion : [0, 1, 0];
        const dLen = Math.hypot(d[0], d[1], d[2]) || 1;
        const esCil = (p.radio || 0) > 0;
        const mAncho = esCil ? p.radio : (p.ancho || 8) * 0.5;
        const mLargo = esCil ? p.radio : (p.largo || 20) * 0.5;
        const alto = p.alto || p.altura || 10;
        const baseY = this._baseY(el);
        const rot = (el.rotY || 0) * DEG;
        const radMax = esCil ? p.radio : Math.hypot(mAncho, mLargo);
        res.push({
          x: el.x, z: el.z,
          yMin: baseY, yMax: baseY + alto,
          esCil, rad: p.radio || 0, rad2: (p.radio || 0) * (p.radio || 0),
          mAncho, mLargo, radMax,
          cs: Math.cos(rot), sn: Math.sin(rot),
          dx: d[0] / dLen, dy: d[1] / dLen, dz: d[2] / dLen,
          fuerza: Math.max(0, Number(p.fuerza) || 6)
        });
      }
    }
    this._zonasVientoCache = res;
    return res;
  }
  actualizarElemento(el) {
    this.quitarElemento(el.id);
    this._zonasVientoCache = null;
    if (el.tipo === 'puente' && this.esc) setTimeout(() => this.construirCaminos(), 0); // el camino sube al tablero
    const fn = DIBUJOS[el.tipo];
    const g = new THREE.Group();
    g.userData.elId = el.id; g.userData.elTipo = el.tipo;
    if (fn) { try { g.add(fn(el, this._ctx(el))); if (TIPOS_UNIBLES.has(el.tipo) && this.o.unirPiezas !== false) unirPiezas(g); } catch (e) { console.error('Error dibujando', el, e); g.add(marcadorFalta('Error: ' + el.tipo)); } }
    else g.add(marcadorFalta('Tipo sin dibujo: ' + el.tipo));
    unaPasada(g);
    if (el.tipo === 'hoguera') { const k = Number(el.escala) || 1; g.userData.recorte = { radio: 4 * k, alto: 1.5 * k, distancia: { movil: 170 * k, equilibrado: 230 * k, cinematografico: 300 * k } }; } // más lejos son dos píxeles y catorce órdenes de dibujo
    this.colocar(el, g);
    this.gElementos.add(g);
    this.objetos.set(el.id, g);
    this._lucesDinamicasSucias = true;
    if (this.recorte) this.recorte.invalidar();
    if (el.tipo === 'pueblo') this._tPueblos = 0.5;
    // Contorno de las áreas
    const def = E.TIPOS[el.tipo];
    if (def && def.forma === 'area' && (this.o.editor || this.o.mostrarAreas)) {
      const col = (g.children[0] && g.children[0].userData.colorArea) || COLOR_AREA[el.tipo] || '#ffffff';
      const aro = this._aro(el.x, el.z, el.props.radio, col);
      aro.userData.elId = el.id; this.gAreas.add(aro);
      g.userData.aro = aro;
    }
    return g;
  }
  colocar(el, g) {
    g = g || this.objetos.get(el.id);
    if (!g) return;
    if (el.tipo === 'viento') this._zonasVientoCache = null;
    const def = E.TIPOS[el.tipo] || {};
    g.position.set(el.x, this._baseY(el), el.z);
    const area = def.forma === 'area';
    g.rotation.set(0, area ? 0 : (el.rotY || 0) * DEG, 0);
    g.scale.setScalar(area ? 1 : (el.escala || 1));
    g.traverse(o => { if (o.userData.alColocar) o.userData.alColocar(); });
    if (el.tipo === 'bosque' && this.pradera) this.pradera.centro = null; // su sotobosque y sus hojas, sin esperar a que se mueva la cámara
    if (el.tipo === 'cueva') this._sincronizarCuevasTerreno();
    if (el.tipo === 'cascada' || el.tipo === 'lago') this._riosAlDia();
    if (el.tipo === 'cascada' && this.esc && !this._construyendoEscena) {
      this.actualizarTerreno();
    }
    if ((el.tipo === 'agua' || el.tipo === 'lago') && this.esc && !this._construyendoEscena) {
      this._construirBloquesAcantilado();
    }
    const esFuente = el.tipo === 'fuente' || (el.tipo === 'monolito' && el.props && el.props.estilo === 'fuente_antigua');
    if (esFuente && this.mezcla && this.esc && !this._construyendoEscena) {
      const r = this.esc.terreno.res;
      this._refrescarMezcla({ i0: 0, i1: r - 1, j0: 0, j1: r - 1 }, this._rango);
      if (this.pradera) this.pradera.invalidar();
    }
  }
  // Pueblos completos: se construyen al acercarse la cámara (a menos de 900 m) y se quitan al alejarse (1200 m);
  // mientras tanto se ve la maqueta. Uno por vuelta, para no congelar la imagen.
  _pueblosCerca(camara, dt) {
    this._tPueblos = (this._tPueblos || 0) + dt;
    if (this._tPueblos < 0.4 || !this.esc) return;
    this._tPueblos = 0;
    this.pueblosVivos = this.pueblosVivos || new Map();
    const activos = this.o.pueblosReales !== false;
    const cp = camara.position;
    let construido = false;
    for (const el of this.esc.elementos) {
      if (el.tipo !== 'pueblo' || !el.props.cfg) continue;
      const d = Math.hypot(cp.x - el.x, cp.y - E.alturaEn(this.esc, el.x, el.z), cp.z - el.z);
      let vivo = this.pueblosVivos.get(el.id);
      if (vivo && (!activos || d > 1200)) { this._quitarPueblo(el.id); continue; }
      // si se ha movido un edificio con solar (la iglesia…) dentro del pueblo, se rehace
      if (vivo && vivo.firmaReservas != null && reservasDePueblo(this.esc, el, E.dentroTerrenoPueblo).firma !== vivo.firmaReservas && !construido) { this._quitarPueblo(el.id); vivo = null; }
      if (vivo || !activos || d > 900 || construido) continue;
      if (!window.VillageLib) {
        if (!this._cargandoPueblos) {
          this._cargandoPueblos = true;
          cargarGeneradorPueblos().catch(e => { console.warn(e); this.o.alAviso && this.o.alAviso('No se pudo cargar el generador de pueblos: ' + e.message); this.o.pueblosReales = false; })
            .finally(() => { this._cargandoPueblos = false; });
        }
        return;
      }
      const g = this.objetos.get(el.id);
      if (!g) continue;
      try {
        const rs = reservasDePueblo(this.esc, el, E.dentroTerrenoPueblo);
        const p = construirPueblo(window.VillageLib, el, g, (x, z) => E.alturaEn(this.esc, x, z), THREE, rs.pols, this.esc.terreno && this.esc.terreno.bioma, el.props.puertasCaminos ? this._caminosDePueblo(el) : null, { arbolesFuera: true, aguaFoso: el.props.defensas && el.props.defensas.agua ? this.crearMaterialAgua({ colorHondo: '#1f3a2e', colorSomero: '#62714e', hondura: 1.3, clave: 'foso' }) : null, aguaArroyo: el.props.defensas && el.props.defensas.arroyo ? this.crearMaterialAgua({ flujo: [0.05, -1], colorHondo: '#234a40', colorSomero: '#6f8a6a', hondura: 1.1, clave: 'arroyo' }) : null });
        p.firmaReservas = rs.firma;
        unaPasada(p.grupo);
        p._ver = (this._verPueblos = (this._verPueblos || 0) + 1);
        // Asegura uv2 en mallas del pueblo para soportar aoMap y PBR
        p.grupo.traverse(o => { if (o.isMesh && o.geometry) asegurarUV2(o.geometry); });
        if (this._matEdificiosCC0) this._aplicarMaterialEdificiosEnGrupo(p.grupo, this._matEdificiosCC0);
        this.pueblosVivos.set(el.id, p);
        if (this.sdk) this.sdk.sincronizarPueblosVivos();
        g.traverse(o => { if (o.userData.maqueta) o.visible = false; });
        if (p.pueblo.plano) { // trazado «villa»: árboles del motor, hierba que respeta calles y huertos, vecinos y ganado
          const bioma = this.esc.terreno.bioma;
          this.vegetacion.registrar('pueblo:' + el.id, arbolesDePueblo(p, el, bioma, (x, z) => E.alturaEn(this.esc, x, z)).filter(a => arbolModelo(a.sp) && E.sobreAgua(this.esc, a.x, a.z, 0.4)).map(a => { // en un pueblo de costa, ninguno en el mar
            const m = arbolModelo(a.sp);
            return Object.assign(a, { e: m.ezTree ? a.sp + '#' + Math.floor(a.v * 97) % VARIANTES_EZ : a.sp, color: colorBotanicoArbol(a.sp, a.v, 0.6) });
          }));
          this.pradera.invalidar();
          if (el.props.cfg.vida !== false && !this.o.editor) p.vida = new VidaPueblo(this, p, (x, z) => E.alturaEn(this.esc, x, z));
        }
      } catch (e) { console.warn('Pueblo', el.nombre, e); this.pueblosVivos.set(el.id, { destroy() {} }); }
      construido = true;
      if (this.o.alCambiar) this.o.alCambiar();
    }
  }
  // Caminos del escenario que pasan por un pueblo, para que su muralla abra las puertas donde llegan
  _caminosDePueblo(el) {
    const R = E.mitadTerrenoPueblo(el.props.cfg) * 1.3, salida = [];
    for (const c of this.esc.caminos || []) {
      if (E.esRio(c) || !c.puntos || c.puntos.length < 2) continue;
      const pts = E.muestrearCamino(c, 2).filter(q => Math.hypot(q.x - el.x, q.z - el.z) < R).map(q => ({ x: q.x, z: q.z }));
      if (pts.length > 1) salida.push({ pts, width: Math.max(4, c.ancho) });
    }
    return salida;
  }

  _quitarPueblo(id) {
    const p = this.pueblosVivos && this.pueblosVivos.get(id);
    if (!p) return;
    if (p.vida) p.vida.destruir();
    if (p.pueblo && p.pueblo.plano) { this.vegetacion.quitar('pueblo:' + id); this.pradera.invalidar(); }
    p.destroy(); this.pueblosVivos.delete(id);
    this._verPueblos = (this._verPueblos || 0) + 1;
    if (this.sdk) this.sdk.sincronizarPueblosVivos();
    const g = this.objetos.get(id);
    if (g) g.traverse(o => { if (o.userData.maqueta) o.visible = true; });
  }

  // --- Materiales PBR CC0 (Poly Haven) sobre terreno, acantilados o edificios/murallas ---
  sincronizarMaterialesCC0() {
    if (!this.esc || !this.esc.ambiente || !this.esc.ambiente.materialesCC0) return Promise.resolve();
    const cfg = this.esc.ambiente.materialesCC0;
    const tareas = [];
    for (const dest of ['terreno', 'acantilados', 'edificios']) {
      const entry = cfg[dest];
      if (entry && entry.polyHavenId) {
        tareas.push(this.aplicarMaterialCC0(dest, entry.polyHavenId, { resolution: entry.resolution || '1k', persistir: false }));
      }
    }
    return Promise.all(tareas);
  }

  _aplicarMaterialEdificiosEnGrupo(grupo, rec) {
    if (!grupo || !rec || !rec.material) return;
    const matBase = rec.material;
    const excluir = /agua|water|foliage|hoja|leaf|copa|fuego|llama|fire|luz|glow|vidrio|glass|ventana|cristal|tejado|roof|paja|thatch|madera|wood|puerta|door|banner|bandera|tela|cloth/i;
    grupo.traverse(o => {
      if (!o || !o.isMesh) return;
      if (o.userData && (o.userData.maqueta || o.userData.esTrigger || o.userData.esProxyCC0 || o.userData.esFarolaCC0)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const nombreObj = String(o.name || '');
      const nuevoMats = mats.map(m => {
        if (!m || m.transparent || (m.emissive && m.emissiveIntensity > 0.35)) return m;
        const nombreMat = String(m.name || '') + ' ' + nombreObj;
        if (excluir.test(nombreMat)) return m;
        return matBase;
      });
      o.material = Array.isArray(o.material) ? nuevoMats : nuevoMats[0];
      if (o.geometry) asegurarUV2(o.geometry);
    });
  }

  async aplicarMaterialCC0(destino, polyHavenId, opts = {}) {
    const dest = ['terreno', 'acantilados', 'edificios'].includes(destino) ? destino : null;
    if (!dest || !this.esc) return { ok: false, error: 'Destino no válido' };
    const resolution = opts.resolution === '2k' ? '2k' : '1k';
    const cleanId = polyHavenId ? String(polyHavenId).trim() : '';

    if (opts.persistir !== false) {
      if (!this.esc.ambiente) this.esc.ambiente = {};
      if (!this.esc.ambiente.materialesCC0) {
        this.esc.ambiente.materialesCC0 = { terreno: null, acantilados: null, edificios: null };
      }
      this.esc.ambiente.materialesCC0[dest] = cleanId ? { polyHavenId: cleanId, resolution } : null;
    }

    this._matCC0Gen = this._matCC0Gen || { terreno: 0, acantilados: 0, edificios: 0 };
    const gen = ++this._matCC0Gen[dest];

    if (!cleanId) {
      if (dest === 'terreno') {
        this._matTerrenoCC0 = null;
        this.construirTerreno();
      } else if (dest === 'acantilados') {
        this._matAcantiladoCC0 = null;
        this._construirBloquesAcantilado();
        for (const el of this.esc.elementos || []) {
          if (['risco', 'roca', 'rocas', 'arco_roca'].includes(el.tipo) && el.props && el.props._polyHavenCC0Global) {
            delete el.props.polyHaven;
            delete el.props._polyHavenCC0Global;
            this.actualizarElemento(el);
          }
        }
      } else if (dest === 'edificios') {
        this._matEdificiosCC0 = null;
        for (const el of this.esc.elementos || []) {
          if (['casa', 'ruina', 'puerta_monumental', 'monolito', 'molino', 'bloque', 'muro', 'rampa', 'torre', 'casa_pueblo'].includes(el.tipo) && el.props && el.props._polyHavenCC0Global) {
            delete el.props.polyHaven;
            delete el.props._polyHavenCC0Global;
            this.actualizarElemento(el);
          }
        }
        if (this.pueblosVivos) {
          for (const id of Array.from(this.pueblosVivos.keys())) this._quitarPueblo(id);
        }
      }
      return { ok: true, destino: dest, polyHavenId: null };
    }

    this._cargandoMatCC0 = (this._cargandoMatCC0 || 0) + 1;
    this._cargando++;
    this.o.alCargar && this.o.alCargar(this._cargando);
    try {
      const repeat = dest === 'terreno' ? 1.5 : 2;
      const rec = await this.assetRegistry.loadPBRMaterial(cleanId, {
        resolution,
        repeat,
        roughness: dest === 'terreno' ? 0.92 : 0.87,
        metalness: dest === 'edificios' ? 0.04 : 0.02,
        envMapIntensity: dest === 'terreno' ? 0.65 : 0.75
      });
      if (gen !== this._matCC0Gen[dest]) return { ok: false, stale: true };
      if (!rec || !rec.material) {
        return { ok: false, error: `No se pudo descargar el material PBR «${cleanId}».` };
      }

      if (dest === 'terreno') {
        const matT = rec.material.clone();
        matT.vertexColors = false;
        matT.roughness = 0.92;
        matT.needsUpdate = true;
        this._matTerrenoCC0 = matT;
        if (this.terreno) {
          this.terreno.material = matT;
          this.terreno.material.needsUpdate = true;
        }
        if (Array.isArray(this.trozos)) {
          for (const tr of this.trozos) {
            if (tr && tr.malla) {
              tr.malla.material = matT;
              tr.malla.material.needsUpdate = true;
            }
          }
        }
      } else if (dest === 'acantilados') {
        this._matAcantiladoCC0 = rec.material;
        this._construirBloquesAcantilado();
        for (const el of this.esc.elementos || []) {
          if (['risco', 'roca', 'rocas', 'arco_roca'].includes(el.tipo)) {
            const p = el.props || (el.props = {});
            p.polyHaven = cleanId;
            p._polyHavenCC0Global = true;
            this.actualizarElemento(el);
          }
        }
      } else if (dest === 'edificios') {
        this._matEdificiosCC0 = rec;
        for (const el of this.esc.elementos || []) {
          if (['casa', 'ruina', 'puerta_monumental', 'monolito', 'molino', 'bloque', 'muro', 'rampa', 'torre', 'casa_pueblo'].includes(el.tipo)) {
            const p = el.props || (el.props = {});
            p.polyHaven = cleanId;
            p._polyHavenCC0Global = true;
            this.actualizarElemento(el);
            const obj = this.objetos.get(el.id);
            if (obj) this._aplicarMaterialEdificiosEnGrupo(obj, rec);
          }
        }
        if (this.pueblosVivos) {
          for (const p of this.pueblosVivos.values()) {
            if (p && p.grupo) this._aplicarMaterialEdificiosEnGrupo(p.grupo, rec);
          }
        }
      }

      return { ok: true, destino: dest, polyHavenId: cleanId, resolution: rec.resolution || resolution };
    } finally {
      this._cargandoMatCC0 = Math.max(0, (this._cargandoMatCC0 || 1) - 1);
      this._cargando = Math.max(0, this._cargando - 1);
      this.o.alCargar && this.o.alCargar(this._cargando);
    }
  }
  setPueblosReales(v) { this.o.pueblosReales = v; if (!v && this.pueblosVivos) for (const id of Array.from(this.pueblosVivos.keys())) this._quitarPueblo(id); }
  quitarElemento(id) {
    if (this.pradera && this.objetos.has(id) && this.objetos.get(id).userData.elTipo === 'bosque') this.pradera.centro = null;
    this._quitarPueblo(id);
    const g = this.objetos.get(id);
    if (!g) return;
    this.gElementos.remove(g);
    if (g.userData.elTipo === 'lago' || g.userData.elTipo === 'cascada') this._riosAlDia();
    g.traverse(o => { if (o.userData.alQuitar) o.userData.alQuitar(); });
    if (g.userData.aro) { this.gAreas.remove(g.userData.aro); g.userData.aro.geometry.dispose(); }
    this.mezcladores = this.mezcladores.filter(m => { let dentroG = false; m.raiz.traverseAncestors(a => { if (a === g) dentroG = true; }); return !dentroG; });
    g.traverse(o => { if (o.geometry && !(o.geometry.userData && o.geometry.userData.compartida) && !Object.values(GEO_ARBOL).includes(o.geometry) && !GEO_ROCA.includes(o.geometry)) o.geometry.dispose(); });
    this.objetos.delete(id);
    this._zonasVientoCache = null;
    this._lucesDinamicasSucias = true;
    if (this.recorte) this.recorte.invalidar();
    this._sincronizarCuevasTerreno();
  }
  _aro(x, z, r, color) {
    const n = Math.max(48, Math.min(256, Math.round(r))), pts = [];
    for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; pts.push(px, E.sueloEn(this.esc, px, pz) + 0.6, pz); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color, dashSize: 4, gapSize: 2.5, transparent: true, opacity: 0.9, depthTest: false }));
    l.computeLineDistances(); l.renderOrder = 5;
    return l;
  }
  setMostrarAreas(v) {
    this.o.mostrarAreas = v;
    this.gAreas.visible = v;
    this.gElementos.traverse(o => { if (o.userData && o.userData.esTrigger) o.visible = !!(this.o.editor || v); });
  }

  // --- Modelos .glb ---
  // ruta: 'local:<id>' (importado, en IndexedDB), 'rpg:<ruta>' (biblioteca del Creador RPG) o una URL
  resolverRuta(ruta) {
    if (ruta.startsWith('rpg:')) return (this.esc.enlaces.rpgBase || E.RPG_BASE).replace(/\/?$/, '/') + ruta.slice(4);
    // base de los .glb relativos: la opción baseAssets, globalThis.MUNDOS_ASSETS (la de antes) o MUNDOS_BASE (la de todo)
    const base = this.o.baseAssets != null ? this.o.baseAssets : (globalThis.MUNDOS_ASSETS || globalThis.MUNDOS_BASE || '');
    if (base && !/^(https?:|blob:|data:|local:|\/)/i.test(ruta)) return base + ruta;
    return ruta;
  }
  cargarModelo(ruta) {
    const clave = ruta.startsWith('local:') ? ruta : this.resolverRuta(ruta);
    if (this.modelos.has(clave)) return this.modelos.get(clave);
    const pr = (async () => {
      try {
        this._cargando = (this._cargando || 0) + 1; this.o.alCargar && this.o.alCargar(this._cargando);
        let gltf;
        if (ruta.startsWith('local:')) {
          const buf = this.o.cargarModeloLocal ? await this.o.cargarModeloLocal(ruta.slice(6)) : null;
          if (!buf) throw new Error('Modelo local no encontrado: ' + ruta);
          gltf = await this.loader.parseAsync(buf, '');
        } else gltf = await this.loader.loadAsync(clave);
        return { escena: gltf.scene, animaciones: gltf.animations || [] };
      } catch (e) {
        console.warn('No se pudo cargar el modelo', ruta, e);
        this.modelos.delete(clave);
        return null;
      } finally { this._cargando--; this.o.alCargar && this.o.alCargar(this._cargando); }
    })();
    this.modelos.set(clave, pr);
    return pr;
  }
  _animar(obj, anims) {
    if (this.o.editor && !this.o.animarEnEditor) return;
    const mx = new THREE.AnimationMixer(obj);
    const clip = anims.find(a => /idle|reposo|espera|stand/i.test(a.name)) || anims[0];
    const accion = mx.clipAction(clip); accion.play(); accion.time = Math.random() * clip.duration;
    mx.raiz = obj;
    this.mezcladores.push(mx);
  }
  // Tumba la hierba bajo quien pasa (js/hierba-pisada.js). Llámalo cada fotograma con sus pies:
  //   escena.pisarHierba(personaje, { x, y, z }, { radio: 0.4 })
  // `quien` lo distingue de los demás (deja rastro entre un fotograma y el siguiente); en el aire no pisa.
  pisarHierba(quien, pos, opts) {
    const p = this.pradera;
    if (!p || !p.visible || !p.u.uPisada || !this.esc) return;
    const alto = pos.y == null ? 0 : pos.y - E.alturaEn(this.esc, pos.x, pos.z);
    p.pisada.pisar(quien, pos.x, pos.z, (opts && opts.radio) || 0.4, alto);
  }
  // Sitios donde no debe crecer ningún arbusto: lo que pone el juego y no está en el mapa (cofres, gente…). lista: [{ x, z, r }]
  despejarArbustos(lista) {
    const a = this.pradera && this.pradera.arbustos;
    if (a) { a.evitar = lista.map(o => ({ x: o.x, z: o.z, r: o.r || 2 })); a.centro = null; }
  }
  // Los animales (js/animales.js) huyen de quien se avise aquí cada fotograma: el jugador, un coche…
  //   escena.espantarAnimales(personaje, { x, z }, { fuerza: 1.3 })      fuerza: cuánto más lejos se le oye (corriendo, a caballo)
  espantarAnimales(quien, pos, opts) { this.animales.espantar(quien, pos, (opts && opts.fuerza) || 1); }
  // --- Mazmorras (js/interiores.js) ---
  // Prepara la mazmorra de un elemento «mazmorra» (su id) o de { semilla, salas, pisos, estilo }. Devuelve { mazmorra, pos, rumbo }
  async entrarMazmorra(cual, opciones) {
    const m = await this.interiores.abrir(cual, opciones), i = m.plano.puntos.inicio;
    return { mazmorra: m, pos: m.punto(i), rumbo: i.r * DEG };
  }
  // Dónde se aparece al salir: a esos metros de su entrada (más lejos si la cámara va detrás del personaje)
  salirMazmorra(m, metros) {
    const el = this.esc.elementos.find(e => e.id === m.idElemento);
    if (el) return delanteDe(el, E, this.esc, metros);
    const ini = this.esc.elementos.find(e => e.tipo === 'inicio') || { x: 0, z: 0 };
    return delanteDe(ini, E, this.esc, 0);
  }
  interiorEn(pos) { return this.interiores.lista.length ? this.interiores.en(pos) : null; }
  // `jugador`: posición de los pies, si no es la cámara. La app lo da una vez (el mismo objeto) y sirve para puertas y luz
  setJugador(pos) { this.interiores.jugador = pos; }

  actualizar(dt, camara) {
    this.reloj += dt;
    const dentro = camara && this.interiorEn(camara.position);
    if (dentro) { // bajo tierra el mundo de fuera no se mueve ni se calcula
      this._ultimaCamara = camara; this.tiempoAgua.value += dt;
      if (this.monitorFps) this.monitorFps.actualizar(dt, this.fotorrealismo.perfil, this.fotorrealismo.autoFps);
      for (const m of this.mezcladores) m.update(dt);
      const j = this.interiores.jugador;
      dentro.actualizar(dt, camara, j && dentro.contiene(j) ? j : null);
      return;
    }
    if (camara) {
      this._ultimaCamara = camara;
      this._actualizarOclusionCueva(camara, dt);
      this.vegetacion.actualizar(camara, dt);
      this.animales.actualizar(dt, camara);
      this.pradera.actualizar(camara, dt);
      this._pueblosCerca(camara, dt);
      if (this.adaptativo) this._detalleCerca(camara);
      // Actualiza las cascadas CSM para mantener máxima nitidez alrededor de la cámara
      this._tCsm = (this._tCsm || 0) + dt;
      if (this.csm && (this.csm.activo || this.csm._activo) && this._tCsm > 0.12) {
        this._tCsm = 0;
        this._colocarSol(camara);
      }
    }
    if (this.monitorFps) this.monitorFps.actualizar(dt, this.fotorrealismo.perfil, this.fotorrealismo.autoFps);
    this.tiempoAgua.value += dt;
    // el cielo hecho mapa de entorno: reflejo del agua y luz ambiente del cielo para el terreno, las rocas y los árboles
    // (los coches del juego llevan su propio envMap). Se rehace al cambiar la hora (como mucho cada 1,5 s)
    const luzCielo = this.o.luzCielo !== false && this.fotorrealismo.ibl;
    if ((this.matsAgua.length || luzCielo) && this._entornoPendiente && this.reloj - (this._tEntorno || -9) > 1.5) {
      this._entornoPendiente = false; this._tEntorno = this.reloj;
      const domo = this.modoCielo === 'dinamico' ? this.cieloDinamico : (this.modoCielo === 'foto' ? this.cieloFoto : (this.modoCielo === 'islas' ? this.cieloIslas : null));
      const tex = this.entornoAgua.actualizar(this.cielo, this._colorNiebla || this.scene.background, false, domo);
      for (const m of this.matsAgua) { if (!m.envMap) m.needsUpdate = true; m.envMap = tex; }
      if (luzCielo) { this.scene.environment = tex; this._ajustarLuzCielo(); }
    }
    if (this.cieloDinamico && this.cieloDinamico.malla.visible) this.cieloDinamico.actualizar(this.reloj);
    if (this.cieloFoto && this.cieloFoto.malla.visible) this.cieloFoto.actualizar(this.reloj);
    if (this.cieloIslas && this.cieloIslas.malla.visible) this.cieloIslas.actualizar(this.reloj);
    if (this.clima) this.clima.actualizar(dt, camara, this._zonasViento());
    if (this.climaAW && camara) this._actualizarClimaAW(dt, camara);
    if (this.marOceanico && this.agua === this.marOceanico.mesh && this.agua.visible) {
      if (this._fondoMarSucio || this.marOceanico._nivelFondo !== this.esc.terreno.agua.nivel) {
        this._tFondoMar = (this._tFondoMar || 0) + dt;
        if (this._tFondoMar > 0.4) { this._tFondoMar = 0; this._fondoMarSucio = false; this.marOceanico.actualizarFondo(this.esc); }
      }
      this.marOceanico.actualizar(dt, camara || this._ultimaCamara);
    }
    // El mar clásico, igual: su mapa de hondura (olas de la orilla) sigue al relieve y al nivel
    if (this.agua && this._matMar && this.agua.material === this._matMar && (this._fondoMarSucio || this._nivelFondoMar !== this.esc.terreno.agua.nivel)) {
      this._tFondoMar = (this._tFondoMar || 0) + dt;
      if (this._tFondoMar > 0.4) { this._tFondoMar = 0; this._fondoMarSucio = false; this._nivelFondoMar = this.esc.terreno.agua.nivel; ponerFondo(this._fondoMar, this.esc); }
    }
    if (this.lagosWatery) this.lagosWatery.actualizar(dt, camara || this._ultimaCamara);
    if (this.audio && camara && this.esc && this.esc.elementos) {
      let proxCascada = 0;
      let proxHoguera = 0;
      // Por defecto se oye desde la cámara; un juego con la cámara lejos (p. ej. de lado) puede dar otra posición
      // de escucha con la opción posicionOyente: () => { x, y, z }
      const cp = (typeof this.o.posicionOyente === 'function' && this.o.posicionOyente()) || camara.position;
      for (const el of this.esc.elementos) {
        if (el.tipo === 'cascada') {
          const p = el.props || {};
          const by = E.alturaEn(this.esc, el.x, el.z) + (el.y || 0) + (p.alto || 10) * 0.35;
          const d = Math.hypot(cp.x - el.x, (cp.y - by) * 0.7, cp.z - el.z);
          const radioSon = Math.max(38, Math.min(85, 32 + (p.alto || 10) * 1.6 + (p.ancho || 5) * 1.4));
          if (d < radioSon) proxCascada = Math.max(proxCascada, 1 - d / radioSon);
        } else if (el.tipo === 'hoguera') {
          const p = el.props || {};
          const by = E.alturaEn(this.esc, el.x, el.z) + (el.y || 0) + 0.8;
          const d = Math.hypot(cp.x - el.x, (cp.y - by) * 0.8, cp.z - el.z);
          const radioSon = Math.max(16, Math.min(34, 15 + (p.tam || 1.15) * 5.5));
          if (d < radioSon) proxHoguera = Math.max(proxHoguera, 1 - d / radioSon);
        }
      }
      this.audio.actualizarCascada(proxCascada);
      if (typeof this.audio.actualizarHoguera === 'function') this.audio.actualizarHoguera(proxHoguera);
    }
    if (this.atmosferaVol && this.atmosferaVol.visible) {
      const tam = this.esc ? this.esc.terreno.tam : 1024;
      actualizarAtmosferaVolumetrica(this.atmosferaVol, {
        tiempo: this.reloj, camara, radio: Math.min(2600, Math.max(420, tam * 0.85)),
        baseY: this._rango ? this._rango.min - 10 : -10
      });
    }
    // sombras de nubes en el terreno
    const uT = this.terreno && this.terreno.material && this.terreno.material.userData.u;
    if (uT && uT.uTiempo) { uT.uTiempo.value = this.reloj; uT.uSombraNubes.value = this._sombraNubes(); }
    if (uT && uT.uNubesAW) {
      const su = this.modoCielo === 'volumetrico' && this.climaAW && this.climaAW.uniformesSombra;
      const fuerza = su && this.fotorrealismo.atmosfera && !(this.esc && this.esc.ambiente && this.esc.ambiente.sombrasNubes === false);
      uT.uNubesAW.value = fuerza ? 1 : 0;
      if (fuerza) for (const k of ['cloudShadeMap', 'cloudCentre', 'cloudAxisU', 'cloudAxisV', 'cloudStrength']) if (su[k]) uT[k].value = su[k].value;
    }
    if (this.cielo.material.uniforms.time) this.cielo.material.uniforms.time.value = this.reloj;
    for (const m of this.mezcladores) m.update(dt);
    const tj = this.tiempoJuego();
    this.gElementos.traverse(o => { if (o.userData.girar) o.rotation.y += dt * 2; if (o.userData.animar) o.userData.animar(tj, dt, camara); });
    this.gCaminos.traverse(o => { if (o.userData.animar) o.userData.animar(tj, dt, camara); });
    if (camara && this._repartosAssets) for (const r of this._repartosAssets) r.actualizar(camara.position);
    if (this.pueblosVivos && this.pueblosVivos.size) {
      for (const vivo of this.pueblosVivos.values()) {
        if (vivo && vivo.pueblo) {
          if (vivo.pueblo.update) vivo.pueblo.update(tj);
          if (camara && vivo.pueblo.updateTreeLod) vivo.pueblo.updateTreeLod(camara);
          if (camara && vivo.vida) vivo.vida.actualizar(dt, camara);
        }
      }
    }
  }
  _actualizarClimaAW(dt, camara) {
    const aw = this.climaAW;
    // El cielo volumétrico necesita la cámara: se crea en el primer fotograma (en segundo plano)
    if (this.modoCielo === 'volumetrico' && !aw.cielo && !aw._cieloPromesa && !aw.cieloFallido && camara.isPerspectiveCamera) {
      aw.activarCielo(this.renderer, camara).then(cielo => {
        if (!cielo && aw.cieloFallido && this.modoCielo === 'volumetrico') { this.setCielo('dinamico'); return; }
        this._mostrarCielo(); this.setHora(this.hora);
      });
    }
    aw.actualizar(dt, camara, this.dirSol);
    // Si cambia mucho la cubierta de nubes (transiciones del clima), reajusta la luz del sol
    if (this.modoCielo === 'volumetrico' && aw.cielo) {
      this._tLuzNubes = (this._tLuzNubes || 0) - dt;
      if (this._tLuzNubes <= 0) {
        this._tLuzNubes = 0.5;
        if (Math.abs(aw.luzSolar - (this._factorNubesSol || 1)) > 0.02 && this.hora != null) this.setHora(this.hora);
      }
    }
  }
  // Reloj de lo que se anima con el tiempo (plataformas móviles, géiseres): opción tiempo() de la escena (el juego da el
  // suyo, en segundos desde el inicio de la partida) o, si no, los segundos desde que se abrió la escena
  tiempoJuego() { return this.o.tiempo ? this.o.tiempo() : this.tiempoAgua.value;
  }

  // --- Consultas ---
  // Punto del terreno bajo un rayo (marcha a lo largo del rayo sobre el mapa de alturas)
  rayoTerreno(rayo, conAgua) {
    const esc = this.esc;
    if (!esc) return null;
    const o = rayo.origin, d = rayo.direction;
    const pasoR = Math.max(0.5, E.paso(esc) * 0.5), max = esc.terreno.tam * 3;
    const suelo = (x, z) => conAgua ? E.sueloEn(esc, x, z) : E.alturaEn(esc, x, z);
    let tPrev = 0, prevSobre = o.y - suelo(o.x, o.z);
    if (prevSobre < 0) return null;
    // Avance con paso que crece con la distancia
    for (let t = pasoR; t < max; t += pasoR * (1 + t / 400)) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      const m = esc.terreno.tam / 2;
      if (Math.abs(x) > m * 1.5 || Math.abs(z) > m * 1.5) { if (d.y >= 0) return null; continue; }
      const sobre = y - suelo(x, z);
      if (sobre < 0 && E.dentro(esc, x, z)) {
        let a = tPrev, b = t;
        for (let k = 0; k < 18; k++) { const c = (a + b) / 2; const yy = o.y + d.y * c, xx = o.x + d.x * c, zz = o.z + d.z * c; if (yy - suelo(xx, zz) > 0) a = c; else b = c; }
        const tt = (a + b) / 2;
        return new THREE.Vector3(o.x + d.x * tt, o.y + d.y * tt, o.z + d.z * tt);
      }
      tPrev = t; prevSobre = sobre;
    }
    return null;
  }
  // Elemento bajo un rayo (devuelve su id)
  rayoElemento(raycaster) {
    const hits = raycaster.intersectObjects(this.gElementos.children, true);
    for (const h of hits) {
      if (h.object.isSprite) continue;
      let o = h.object;
      while (o && !o.userData.elId) o = o.parent;
      if (o) return { id: o.userData.elId, punto: h.point, dist: h.distance };
    }
    return null;
  }
}
