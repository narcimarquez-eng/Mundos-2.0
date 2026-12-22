// Plantíos con WeedsJS (solo la parte `weedsjs/geometry`, copiada en js/vendor/weedsjs; MIT, maxliebscher).
// Genera huertos, praderas de flores, arriates, helechales, humedales… como áreas del editor (tipo 'plantio').
// Funciona con el WebGLRenderer clásico: geometría de WeedsJS + MeshStandardMaterial con vertex colors,
// instanciada por especie/variante, con LOD por área (detalle medio cerca, lejano después, oculto muy lejos)
// y un vaivén de viento barato en el vertex shader. No toca colisionadores: las plantas se atraviesan.
import * as THREE from 'three';
import { plantCatalog, createPlantGeometry } from '../vendor/weedsjs/geometry.js';
import { E, clamp, crearRnd } from './comun.js';
import { HUELLAS, GLSL_HUELLAS, GLSL_HUELLAS_DECL } from '../hierba-pisada.js';

// Estilos de plantío. especies: [clave del catálogo de WeedsJS, peso]. densidad: plantas por m² (con densidad = 1).
// madurez: la de plena temporada en WeedsJS (≈0.5 flor abierta, ≈0.8 fruto maduro, 1 semilla/seco).
// filas: plantación en surcos (huertos y campos); si no, matas naturales agrupadas en manchas.
// tierra: color del bancal de tierra que se dibuja bajo los surcos. agua: admite plantas en la orilla.
export const ESTILOS_PLANTIO = {
  pradera_flores: {
    nombre: 'Pradera de flores silvestres', densidad: 2.6, mancha: 3.2, madurez: 0.5,
    especies: [['oxeyeDaisy', 3], ['redClover', 2], ['poppy', 2], ['cornflower', 2], ['chamomile', 2], ['brownKnapweed', 1], ['yarrow', 1], ['greatBurnet', 1]]
  },
  huerto: {
    nombre: 'Huerto (surcos de hortalizas)', densidad: 1.5, madurez: 0.8, filas: { entreFilas: 0.95, enFila: 0.6 }, tierra: '#4d3a2a',
    especies: [['tomato', 1], ['cabbage', 1], ['bellPepper', 1], ['carrot', 1], ['beetroot', 1], ['bean', 1], ['pumpkin', 1]]
  },
  jardin: {
    nombre: 'Jardín de casa (arriates)', densidad: 1.6, mancha: 1.6, madurez: 0.48,
    especies: [['lavender', 3], ['calendula', 2], ['dahlia', 2], ['shrubRose', 1], ['hollyhock', 1], ['sage', 2]]
  },
  girasoles: {
    nombre: 'Campo de girasoles', densidad: 2.2, madurez: 0.52, filas: { entreFilas: 0.75, enFila: 0.5 }, tierra: '#5a4632',
    especies: [['sunflower', 1]]
  },
  helechal: {
    nombre: 'Helechal de bosque', densidad: 0.7, mancha: 4, madurez: 0.5,
    especies: [['ostrichFern', 3], ['bracken', 3], ['woodFern', 3], ['royalFern', 1], ['hartsTongue', 2], ['butterbur', 1]]
  },
  sotobosque_primavera: {
    nombre: 'Sotobosque de primavera', densidad: 3.5, mancha: 2.5, madurez: 0.45,
    especies: [['wildGarlic', 3], ['woodAnemone', 3], ['fiddlehead', 1]]
  },
  humedal: {
    nombre: 'Humedal y orilla', densidad: 1.8, mancha: 2.8, agua: true, madurez: 0.55,
    especies: [['sedge', 3], ['rush', 3], ['cattail', 2], ['yellowIris', 2], ['meadowsweet', 1], ['purpleLoosestrife', 1], ['marshMarigold', 1]]
  },
  borde_camino: {
    nombre: 'Borde de camino', densidad: 1.2, mancha: 2.2, madurez: 0.55,
    especies: [['wildCarrot', 2], ['chicory', 2], ['bugloss', 1], ['mullein', 1], ['yarrow', 2], ['plantain', 2], ['dandelion', 2]]
  }
};

const MAX_PLANTAS = 4000; // tope de plantas por área (con calidad media)
const MULT_CALIDAD = { baja: 0.5, media: 1, alta: 1.35, ultra: 1.6 };

// Caché global de geometrías (compartidas entre áreas; quitarElemento no las libera gracias a userData.compartida)
const _geos = new Map();
export function geoPlanta(especie, lod, variante, madurez) {
  const k = `${especie}|${lod}|${variante}|${madurez}`;
  let g = _geos.get(k);
  if (!g) {
    g = createPlantGeometry(especie, { lod, variant: variante, maturity: madurez, growth: 1 });
    // Solo se usan posición, normal y color: los demás canales son para renderers propios
    for (const a of ['joint', 'organ', 'transmission']) if (g.getAttribute(a)) g.deleteAttribute(a);
    g.computeBoundingSphere();
    g.userData.compartida = true;
    _geos.set(k, g);
  }
  return g;
}

// Material PBR por rugosidad con vaivén de viento: el desplazamiento crece con el cuadrado de la altura
// sobre la raíz y la fase depende de la posición de cada instancia (las matas no se mueven al unísono).
const _mats = new Map();
// Al pisarlas se apartan (js/hierba-pisada.js); las altas, menos. radio: metros a los que desaparecen (plantas silvestres)
export function materialPlanta(rugosidad, viento, tiempo, sombraLejana, especie, radio = 0) {
  const alto = (plantCatalog[especie] && plantCatalog[especie].height) || 0.6, flex = clamp(0.9 / alto, 0.3, 1);
  const k = `${rugosidad.toFixed(2)}|${viento.toFixed(2)}|${sombraLejana ? 1 : 0}|${flex.toFixed(1)}|${radio}`;
  let m = _mats.get(k);
  if (m && m.userData.tiempo === tiempo) return m;
  m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: rugosidad, metalness: 0 });
  m.userData.tiempo = tiempo;
  {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uHuellas = HUELLAS.tex; sh.uniforms.uHuellasViva = HUELLAS.viva; sh.uniforms.uHuellasCentro = HUELLAS.centro;
      sh.uniforms.uFlexPl = { value: flex }; sh.uniforms.uRadioPl = { value: radio };
      sh.uniforms.uTiempoPl = tiempo;
      sh.uniforms.uVientoPl = { value: viento };
      sh.vertexShader = GLSL_HUELLAS_DECL + 'uniform float uTiempoPl;\nuniform float uVientoPl;\nuniform float uRadioPl;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          float hPl = max(transformed.y, 0.0);
          vec2 basePl = vec2(0.0);
          #ifdef USE_INSTANCING
            basePl = instanceMatrix[3].xz;
          #endif
          float fasePl = uTiempoPl * 1.7 + basePl.x * 0.37 + basePl.y * 0.29;
          float rachaPl = 0.65 + 0.35 * sin(uTiempoPl * 0.43 + basePl.x * 0.05 + basePl.y * 0.04);
          float kPl = uVientoPl * rachaPl * hPl * hPl * 0.085;
          transformed.x += sin(fasePl) * kPl;
          transformed.z += cos(fasePl * 0.83 + 1.3) * kPl * 0.6;
          transformed.y -= kPl * kPl * 0.5;
        }${GLSL_HUELLAS}
        ${radio ? `{ // cada una desaparece a una distancia algo distinta, encogiéndose
          vec2 raizPl = instanceMatrix[3].xz;
          float lejPl = length(raizPl - uHuellasCentro) + 6.0 * fract(sin(dot(raizPl, vec2(41.31, 17.77))) * 9137.31);
          transformed *= 1.0 - smoothstep(uRadioPl - 5.0, uRadioPl, lejPl);
          // El verde de las hojas, a juego con la hierba (COLOR_BRIZNA): más cálido; las flores no cambian. Cada mata, su tono
          float hojaPl = smoothstep(0.0, 0.25, (vColor.g - max(vColor.r, vColor.b)) / max(vColor.g, 0.001));
          vColor.rgb = mix(vColor.rgb, vColor.g * vec3(0.52, 0.84, 0.20), hojaPl * 0.88) * mix(0.82, 1.14, fract(lejPl * 7.7));
        }` : ''}`);
    };
    m.customProgramCacheKey = () => 'plantio-weeds-viento-2' + (radio ? '-radio' : '');
  }
  _mats.set(k, m);
  return m;
}

// Elige especie con agrupación en manchas: cada celda de ~mancha metros tiene una especie dominante
function selectorEspecies(estilo, semilla) {
  const lista = estilo.especies.filter(([sp]) => plantCatalog[sp]);
  const total = lista.reduce((s, [, w]) => s + w, 0);
  const porPeso = (u) => { let acc = 0; for (const [sp, w] of lista) { acc += w / total; if (u <= acc) return sp; } return lista[lista.length - 1][0]; };
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263 + semilla * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const tam = estilo.mancha || 3;
  return (x, z, u) => {
    if (u < 0.3) return porPeso(u / 0.3); // 30 % sueltas al azar
    return porPeso(hash(Math.floor(x / tam), Math.floor(z / tam)));
  };
}

function suelo(esc, x, z) { return E.alturaEn(esc, x, z); }

// Puntos de plantación (coordenadas del mundo)
function puntosPlantio(el, ctx, estilo, p, rnd) {
  const esc = ctx.esc, r = p.radio;
  const agua = esc.terreno.agua.activa ? esc.terreno.agua.nivel : -Infinity;
  const caminos = ctx.muestrasCaminos ? ctx.muestrasCaminos() : [];
  const holgura = Math.max(0.3, Number(p.holgura) || 0);
  const mult = MULT_CALIDAD[ctx.calidad] || 1;
  const pts = [];
  const valido = (x, z) => {
    if (!E.dentro(esc, x, z)) return null;
    const h = suelo(esc, x, z);
    if (estilo.agua ? h < agua - 0.15 : h < agua + 0.4) return null;
    if (E.pendienteEn && E.pendienteEn(esc, x, z, 0) > 0.75) return null; // > ~37°
    if (caminos.some(c => c.cerca(x, z, holgura))) return null;
    return h;
  };
  if (estilo.filas) {
    // Surcos dentro de un cuadrado (lado ~1.5 r), orientados por props.orientacion
    const ang = (Number(p.orientacion) || 0) * Math.PI / 180, cs = Math.cos(ang), sn = Math.sin(ang);
    const fact = 1 / Math.sqrt(clamp(p.densidad, 0.2, 3));
    const dF = estilo.filas.entreFilas * fact, dP = estilo.filas.enFila * fact / Math.sqrt(mult);
    const lado = r * 0.75;
    let fila = 0;
    for (let v = -lado + dF / 2; v <= lado; v += dF, fila++) {
      for (let u = -lado + dP / 2; u <= lado; u += dP) {
        const ju = u + (rnd() - 0.5) * dP * 0.25, jv = v + (rnd() - 0.5) * dF * 0.12;
        const x = el.x + ju * cs - jv * sn, z = el.z + ju * sn + jv * cs;
        const h = valido(x, z);
        if (h == null) continue;
        pts.push({ x, z, y: h, fila, s: rnd(), rot: rnd() * Math.PI * 2, u: rnd() });
        if (pts.length >= MAX_PLANTAS * mult) return pts;
      }
    }
    return pts;
  }
  const n = Math.min(Math.round(MAX_PLANTAS * mult), Math.round(Math.PI * r * r * estilo.densidad * clamp(p.densidad, 0.1, 3) * mult));
  const borde = clamp(Number(p.borde == null ? 0.35 : p.borde), 0, 1);
  for (let k = 0; k < n * 3 && pts.length < n; k++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
    // borde difuso: la densidad cae en el último tramo del radio
    if (borde > 0 && d > r * (1 - borde) && rnd() > (r - d) / (r * borde)) continue;
    const x = el.x + Math.cos(a) * d, z = el.z + Math.sin(a) * d;
    const h = valido(x, z);
    if (h == null) continue;
    pts.push({ x, z, y: h, s: rnd(), rot: rnd() * Math.PI * 2, u: rnd() });
  }
  return pts;
}

// Bancal de tierra bajo los surcos: rejilla que sigue el terreno
function crearBancal(el, ctx, p, color) {
  const esc = ctx.esc, lado = p.radio * 0.75 + 0.5, n = clamp(Math.round(lado / 1.2), 6, 80);
  const ang = (Number(p.orientacion) || 0) * Math.PI / 180, cs = Math.cos(ang), sn = Math.sin(ang);
  const geo = new THREE.PlaneGeometry(lado * 2, lado * 2, n, n).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getZ(i);
    const x = u * cs - v * sn, z = u * sn + v * cs;
    pos.setXYZ(i, x, suelo(esc, el.x + x, el.z + z) - ctx.baseY + 0.04, z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true;
  m.name = 'Bancal';
  return m;
}

// Dibujo del elemento 'plantio' (área). Devuelve un Group con un THREE.LOD: medio / lejano / nada.
export function crearPlantioWeeds(el, ctx) {
  const p = Object.assign({ radio: 12, estilo: 'pradera_flores', densidad: 1, tamano: 1, madurez: null, viento: 0.6, borde: 0.35, orientacion: 0, holgura: 0, semilla: 1 }, el.props || {});
  p.radio = clamp(Number(p.radio) || 12, 2, 120);
  const estilo = ESTILOS_PLANTIO[p.estilo] || ESTILOS_PLANTIO.pradera_flores;
  const mBase = (p.madurez == null || p.madurez === '' || isNaN(Number(p.madurez))) ? (estilo.madurez ?? 0.5) : Number(p.madurez);
  const madurez = Math.round(clamp(mBase, 0, 1) * 20) / 20; // pasos de 0.05 para compartir geometrías
  const tamano = clamp(Number(p.tamano) || 1, 0.3, 3);
  const viento = clamp(Number(p.viento) || 0, 0, 2);
  const rnd = crearRnd((Number(p.semilla) || 1) * 7919 + 17);
  const g = new THREE.Group();
  g.name = 'Plantio_' + p.estilo;
  if (!ctx || !ctx.esc || !E) return g;

  const pts = puntosPlantio(el, ctx, estilo, p, rnd);
  const elegir = selectorEspecies(estilo, Number(p.semilla) || 1);
  const listaFilas = estilo.especies.map(([sp]) => sp).filter(sp => plantCatalog[sp]);
  // Agrupa por especie y variante (2 variantes por especie para no multiplicar draw calls)
  const grupos = new Map();
  for (const q of pts) {
    const sp = estilo.filas ? listaFilas[(q.fila + (Number(p.semilla) || 1)) % listaFilas.length] : elegir(q.x, q.z, q.u);
    const nVar = Math.min(2, plantCatalog[sp].variants || 1);
    const k = sp + '#' + Math.floor(q.s * 7919) % nVar;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(q);
  }

  const lod = new THREE.LOD();
  lod.name = 'PlantioLOD';
  const niveles = [['mid', true], ['far', false]];
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  let triangulos = 0;
  for (const [nivel, sombras] of niveles) {
    const capa = new THREE.Group();
    capa.name = 'Plantio_' + nivel;
    for (const [k, lista] of grupos) {
      const [sp, vStr] = k.split('#');
      const cat = plantCatalog[sp];
      const lodReal = cat.lods.includes(nivel) ? nivel : cat.lods[0];
      const geo = geoPlanta(sp, lodReal, Number(vStr), madurez);
      const rug = (geo.userData.material && geo.userData.material.roughness) || 0.85;
      const im = new THREE.InstancedMesh(geo, materialPlanta(rug, viento, ctx.tiempoAgua || { value: 0 }, sombras, sp), lista.length);
      let i = 0;
      for (const q of lista) {
        const t = tamano * (0.82 + q.s * 0.36);
        eu.set((q.u - 0.5) * 0.12, q.rot, (q.s - 0.5) * 0.12);
        q4.setFromEuler(eu);
        p3.set(q.x - el.x, q.y - ctx.baseY - 0.02, q.z - el.z);
        s3.setScalar(t);
        im.setMatrixAt(i++, m4.compose(p3, q4, s3));
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.castShadow = sombras;
      im.receiveShadow = true;
      im.userData.especie = sp;
      capa.add(im);
      if (nivel === 'mid') triangulos += (geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3) * lista.length;
    }
    lod.addLevel(capa, nivel === 'mid' ? 0 : p.radio + 15);
  }
  lod.addLevel(new THREE.Object3D(), p.radio + 450); // muy lejos: nada
  g.add(lod);
  if (estilo.tierra) g.add(crearBancal(el, ctx, p, estilo.tierra));
  g.userData.plantio = { plantas: pts.length, especies: [...new Set([...grupos.keys()].map(k => k.split('#')[0]))], triangulosCerca: Math.round(triangulos) };
  return g;
}
