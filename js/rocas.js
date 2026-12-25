// Rocas del campo con fotos reales de roca (assets/rocas/, recortadas del atlas del terreno: ambientCG, CC0)
// y formas esculpidas con Blender (tools/blender/rocas.py): canto rodado, losa, bloque fracturado, aguja, roca partida…
// La textura se proyecta desde los tres ejes del mundo (sin costuras ni estiramientos), con su mapa de relieve,
// y una segunda pasada a otra escala rompe la repetición. Cada roca puede llevar su tinte (color de instancia).
import * as THREE from 'three';
import { ROCAS } from './esculturas/rocas-datos.js';
import { leerEscultura } from './esculturas/leer.js';
const rutaMundos = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r; // MUNDOS_BASE: carpeta de esta copia (p. ej. 'vendor/mundos/')

export const FORMAS_ROCA = [['variada', 'Variadas'], ['canto', 'Canto rodado'], ['losa', 'Losa'], ['bloque', 'Bloque fracturado'], ['aguja', 'Aguja'], ['partida', 'Roca partida'], ['risco', 'Risco (columna de caras planas)']];
export const PIEDRAS = [['mezcla', 'Mezcla'], ['granito', 'Granito con líquenes'], ['gris', 'Caliza gris'], ['musgo', 'Con musgo'], ['estratos', 'En estratos'], ['ocre', 'Arenisca ocre'], ['oscura', 'Pizarra oscura'], ['nevada', 'Roca con nieve']];
const FORMAS = ['canto', 'losa', 'bloque', 'aguja', 'partida', 'risco'];
// Calibración equilibrada para las texturas PBR HD 512px de roca (conserva detalle en sombra sin quemar luces)
const GANANCIA = { granito: 1.05, gris: 1.08, musgo: 1.10, estratos: 1.05, ocre: 1.08, oscura: 1.20, nevada: 1.06 };

// Ruido de valor 3D sencillo (determinista)
function ruido3(semilla) {
  const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + semilla * 17.3) * 43758.5453; return s - Math.floor(s); };
  const n = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let fx = x - ix, fy = y - iy, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(ix, iy, iz), h(ix + 1, iy, iz), fx), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), fx), fy),
      l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), fx), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), fx), fy), fz) * 2 - 1;
  };
  return (x, y, z) => n(x, y, z) * 0.6 + n(x * 2.1, y * 2.1, z * 2.1) * 0.28 + n(x * 4.7, y * 4.7, z * 4.7) * 0.12;
}

// Proyecta las coordenadas de la foto desde el eje al que mira cada vértice (para los materiales que no la proyectan solos)
function ponerUV(g, esc) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const arriba = ay >= ax && ay >= az, lado = ax >= az;
    uv[i * 2] = (arriba || !lado ? x : z) * esc;
    uv[i * 2 + 1] = (arriba ? z : y) * esc;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv), 2));
}

const GEOS = {};
// Geometría de una roca de radio ~1, apoyada en y = 0 (con un poco enterrado). variante: 0, 1, 2…
export function geoRocaForma(forma, variante = 0) {
  const vIdx = Math.abs(Math.floor(Number(variante) || 0));
  if (!FORMAS.includes(forma)) forma = FORMAS[vIdx % FORMAS.length];
  const clave = forma + vIdx % 3;
  if (GEOS[clave]) return GEOS[clave];
  const { geo: g, sombra } = leerEscultura(ROCAS[clave]), p = g.attributes.position, N = ruido3(vIdx % 3 * 7.31 + FORMAS.indexOf(forma) * 3.17 + 1);
  g.computeBoundingBox();
  const alto = g.boundingBox.max.y - g.boundingBox.min.y, col = new Float32Array(p.count * 3);
  // color por vértice: la sombra de grietas y huecos, y más oscuro abajo (suciedad y contacto con el suelo)
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / alto, tierra = 0.74 + Math.min(1, Math.max(0, y + 0.1) * 2.2) * 0.26;
    const c = Math.min(1.1, (0.42 + 0.7 * sombra[i]) * tierra + N(p.getX(i) * 3, p.getY(i) * 3, p.getZ(i) * 3) * 0.08);
    col[i * 3] = c; col[i * 3 + 1] = c * 0.98; col[i * 3 + 2] = c * 0.95;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ponerUV(g, 0.55);
  g.computeBoundingSphere();
  g.userData.compartida = true;
  return (GEOS[clave] = g);
}

// Bloques y formaciones de las paredes: centrados para empotrarse. El color de vértice es claro para fundirse con el
// shader del acantilado; solo oscurece grietas y huecos.
function geoPared(clave, semilla, escUV) {
  if (GEOS[clave]) return GEOS[clave];
  const { geo: g, sombra } = leerEscultura(ROCAS[clave]), p = g.attributes.position, n = g.attributes.normal, N = ruido3(semilla), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const c = Math.min(1.08, (0.90 + n.getY(i) * 0.07 + N(p.getX(i) * 2.2, p.getY(i) * 2.2, p.getZ(i) * 2.2) * 0.06) * (0.62 + 0.46 * sombra[i]));
    col[i * 3] = c; col[i * 3 + 1] = c * 0.99; col[i * 3 + 2] = c * 0.975;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ponerUV(g, escUV);
  g.computeBoundingSphere();
  g.userData.compartida = true;
  return (GEOS[clave] = g);
}
export function geoBoulderAcantilado() { return geoPared('saliente', 47.13, 0.42); }
// Formaciones globales de acantilado (contrafuertes angulosos, estratos, columnas de basalto u obsidiana)
const SEM_FORMACION = { caliza_estratificada: 617, granito_anguloso: 823, basalto_columnar: 911, volcanica_obsidiana: 947 };
export function geoFormacionAcantilado(estilo) {
  const clave = SEM_FORMACION[estilo] ? estilo : 'granito_anguloso';
  return geoPared(clave, SEM_FORMACION[clave], 0.35);
}
// Trozo de pared con repisas y grietas, de 2 × 2 y mirando a +Z, para pegar a un acantilado (js/detalle-acantilado.js)
export function geoLienzo(variante) { return geoPared('lienzo' + (variante ? 1 : 0), 733 + (variante ? 1 : 0), 0.35); }
// Piedra caída, de radio 1 y muy pocas caras
export function geoCascote(variante) { return geoPared('cascote' + (variante ? 1 : 0), 757 + (variante ? 1 : 0), 0.42); }

const TEX = {}, MATS = {};
const reflejo = relieve => relieve < 1 ? 0.78 : 1; // la piedra labrada tiene caras grandes: con todo el reflejo del cielo azulea
let pbrRocasActivo = true;
const ATMO_ROCA = {
  uNeblinaCalida: { value: 0.65 },
  uColorBrumaCalida: { value: new THREE.Color('#b6c8d6') },
  uBaseAltura: { value: 4.5 }
};
export function setAtmosferaRocas(intensidad, color, baseAltura) {
  if (intensidad != null) ATMO_ROCA.uNeblinaCalida.value = intensidad;
  if (color) ATMO_ROCA.uColorBrumaCalida.value.copy(color);
  if (baseAltura != null) ATMO_ROCA.uBaseAltura.value = baseAltura;
}
export function setPBRRocas(activo) {
  pbrRocasActivo = !!activo;
  for (const m of Object.values(MATS)) {
    const ns = pbrRocasActivo ? 1.56 * m.userData.relieve : 0.0;
    if (m.normalScale) m.normalScale.set(ns, ns);
    m.roughness = pbrRocasActivo ? 0.90 : 0.72;
    m.envMapIntensity = (pbrRocasActivo ? 1.55 : 0.75) * reflejo(m.userData.relieve);
  }
}
function textura(nombre, normal) {
  const k = nombre + (normal ? '_n' : '');
  if (!TEX[k]) {
    const t = new THREE.TextureLoader().load(rutaMundos('assets/rocas/' + k + '.jpg'));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (!normal) t.colorSpace = THREE.SRGBColorSpace;
    TEX[k] = t;
  }
  return TEX[k];
}

// Material de roca con la foto «piedra» (granito, gris, musgo, estratos, ocre, oscura) proyectada en 3 ejes.
// metrosPorFoto: cuántos metros cubre una repetición de la foto.
// tinte (opcional): color que multiplica la foto (para rocas sueltas; las instanciadas lo llevan por instancia).
// relieve (opcional): 1 = roca natural; menos, para piedra labrada.
export function materialRoca(piedra, metrosPorFoto, tinte, relieve = 1) {
  if (!PIEDRAS.some(p => p[0] === piedra) || piedra === 'mezcla') piedra = 'granito';
  const clave = piedra + (metrosPorFoto || 2.2) + (tinte ? '#' + tinte.getHexString() : '') + (relieve !== 1 ? 'r' + relieve : '');
  if (MATS[clave]) return MATS[clave];
  const ns = pbrRocasActivo ? 1.56 * relieve : 0.0;
  const m = new THREE.MeshStandardMaterial({
    map: textura(piedra), normalMap: textura(piedra, true), normalScale: new THREE.Vector2(ns, ns),
    vertexColors: true, roughness: pbrRocasActivo ? 0.90 : 0.72, metalness: 0,
    envMapIntensity: (pbrRocasActivo ? 1.55 : 0.75) * reflejo(relieve)
  });
  if (tinte) m.color.copy(tinte);
  const esc = { value: 1 / (metrosPorFoto || 2.2) }, gan = { value: GANANCIA[piedra] || 1.25 }, nieve = { value: piedra === 'nevada' ? 1.0 : 0.0 };
  m.userData.relieve = relieve;
  m.userData.unible = true; // el shader solo usa la posición del mundo (js/unir-piezas.js)
  m.onBeforeCompile = sh => {
    sh.uniforms.uEscalaRoca = esc;
    sh.uniforms.uGananciaRoca = gan;
    sh.uniforms.uNieveRoca = nieve;
    sh.uniforms.uNeblinaCalida = ATMO_ROCA.uNeblinaCalida;
    sh.uniforms.uColorBrumaCalida = ATMO_ROCA.uColorBrumaCalida;
    sh.uniforms.uBaseAltura = ATMO_ROCA.uBaseAltura;
    sh.vertexShader = 'varying vec3 vPosRoca;\nvarying vec3 vNorRoca;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        vec4 pR = vec4(transformed, 1.0);
        vec3 nR = objectNormal;
        #ifdef USE_INSTANCING
          pR = instanceMatrix * pR;
          nR = mat3(instanceMatrix) * nR;
        #endif
        vPosRoca = (modelMatrix * pR).xyz;
        vNorRoca = normalize(mat3(modelMatrix) * nR);
      }`);
    sh.fragmentShader = `uniform float uEscalaRoca;
      uniform float uGananciaRoca;
      uniform float uNieveRoca;
      uniform float uNeblinaCalida;
      uniform float uBaseAltura;
      uniform vec3 uColorBrumaCalida;
      varying vec3 vPosRoca;
      varying vec3 vNorRoca;
      float ruidoRoca(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
        float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
    ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 nRoca = normalize(vNorRoca);
        vec3 bRoca = pow(abs(nRoca), vec3(4.0)); bRoca /= (bRoca.x + bRoca.y + bRoca.z);
        vec3 pRoca = vPosRoca * uEscalaRoca;
        mat2 giroR = mat2(0.8, -0.6, 0.6, 0.8);
        vec2 qX = giroR * (pRoca.zy * 0.29) + vec2(0.31, 0.17);
        vec2 qY = giroR * (pRoca.xz * 0.29) + vec2(0.19, 0.43);
        vec2 qZ = giroR * (pRoca.xy * 0.29) + vec2(0.41, 0.23);
        float nMezR = smoothstep(0.20, 0.80,
          ruidoRoca(pRoca.zy * 0.24 + 4.1) * bRoca.x +
          ruidoRoca(pRoca.xz * 0.24 - 2.7) * bRoca.y +
          ruidoRoca(pRoca.xy * 0.24 + 7.3) * bRoca.z
        );
        float wMacroR = mix(0.18, 0.80, nMezR);
        vec4 cRoca = texture2D(map, pRoca.zy) * bRoca.x + texture2D(map, pRoca.xz) * bRoca.y + texture2D(map, pRoca.xy) * bRoca.z;
        vec4 c2Roca = texture2D(map, qX) * bRoca.x + texture2D(map, qY) * bRoca.y + texture2D(map, qZ) * bRoca.z;
        vec3 colRoca = mix(cRoca.rgb, c2Roca.rgb, wMacroR);
        // Variación mineral pizarra fría + contraste de vetas/grietas para evitar bloques lisos y pardos
        float varMinR = ruidoRoca(vPosRoca.xy * 0.055 + vec2(vPosRoca.z * 0.045, 3.7));
        float grietaR = smoothstep(0.18, 0.84, ruidoRoca(vPosRoca.xz * 0.16 + vec2(vPosRoca.y * 0.24, -1.9)));
        float lumRoca = dot(colRoca, vec3(0.299, 0.587, 0.114));
        vec3 pizarraR = vec3(lumRoca) * mix(vec3(0.84, 0.88, 0.93), vec3(0.97, 0.99, 1.02), varMinR);
        colRoca = mix(colRoca, pizarraR, 0.42);
        colRoca *= mix(0.80, 1.14, grietaR);
        if (uNieveRoca > 0.5) {
          float nNieve = (ruidoRoca(vPosRoca.xz * 0.42 + 2.1) - 0.5) * 0.26;
          float mantoNieve = smoothstep(0.46, 0.84, nRoca.y + nNieve);
          colRoca = mix(colRoca, vec3(0.89, 0.93, 0.97), mantoNieve * 0.68);
        } else {
          // Parches orgánicos de musgo oscuro en caras superiores de las rocas (normal Y alta)
          float nMusgoR = ruidoRoca(vPosRoca.xz * 0.28 + 5.4) * 0.62 + ruidoRoca(vPosRoca.xz * 0.92 - 3.1) * 0.38;
          float parMusgoR = smoothstep(0.46, 0.80, nRoca.y + (nMusgoR - 0.48) * 0.42) * smoothstep(0.28, 0.72, nMusgoR);
          vec3 colMusgoR = mix(vec3(0.16, 0.24, 0.13), vec3(0.24, 0.32, 0.18), varMinR);
          colRoca = mix(colRoca, colMusgoR, parMusgoR * 0.52);
        }
        diffuseColor *= vec4(colRoca * uGananciaRoca, cRoca.a);`)
      .replace('#include <normal_fragment_maps>', `
        {
          vec3 nx = mix(texture2D(normalMap, pRoca.zy).xyz, texture2D(normalMap, qX).xyz, wMacroR * 0.65) * 2.0 - 1.0;
          vec3 ny = mix(texture2D(normalMap, pRoca.xz).xyz, texture2D(normalMap, qY).xyz, wMacroR * 0.65) * 2.0 - 1.0;
          vec3 nz = mix(texture2D(normalMap, pRoca.xy).xyz, texture2D(normalMap, qZ).xyz, wMacroR * 0.65) * 2.0 - 1.0;
          nx = vec3(nx.xy * normalScale + nRoca.zy, abs(nx.z) * nRoca.x);
          ny = vec3(ny.xy * normalScale + nRoca.xz, abs(ny.z) * nRoca.y);
          nz = vec3(nz.xy * normalScale + nRoca.xy, abs(nz.z) * nRoca.z);
          vec3 wRoca = normalize(nx.zyx * bRoca.x + ny.xzy * bRoca.y + nz.xyz * bRoca.z);
          normal = normalize((viewMatrix * vec4(wRoca, 0.0)).xyz);
        }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        {
          // Suelo mínimo de luz ambiental/IBL en caras en sombra para no empastar a negro y conservar el relieve del normalMap
          vec3 nPertW = normalize((vec4(geometryNormal, 0.0) * viewMatrix).xyz);
          float relieveSky = clamp(0.56 + 0.44 * (nPertW.y * 0.68 + 0.32), 0.36, 1.12);
          float relieveFacet = 0.86 + 0.24 * clamp(dot(nPertW, normalize(vec3(0.45, 0.75, -0.48))) * 0.5 + 0.5, 0.0, 1.0);
          float facRelieve = relieveSky * relieveFacet;
          vec3 cieloRef = vec3(0.24, 0.28, 0.34);
          #if ( NUM_HEMI_LIGHTS > 0 )
            cieloRef = max(hemisphereLights[ 0 ].skyColor * 0.55 + hemisphereLights[ 0 ].groundColor * 0.45, vec3(0.05));
          #endif
          float luzDirL = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
          float enSombra = 1.0 - smoothstep(0.02, 0.32, luzDirL);
          vec3 pisoAmb = cieloRef * (0.48 * facRelieve);
          irradiance = max(irradiance, pisoAmb * (0.65 + 0.35 * enSombra));
          iblIrradiance = max(iblIrradiance, pisoAmb * (0.38 + 0.32 * enSombra));
        }`)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        {
          if (uNeblinaCalida > 0.001) {
            float dCamR = length(cameraPosition - vPosRoca);
            float fDistR = smoothstep(26.0, 138.0, dCamR);
            float altRelR = smoothstep(5.0, 40.0, vPosRoca.y - uBaseAltura);
            float brumaR = clamp((fDistR * 0.24 + fDistR * altRelR * 0.22) * uNeblinaCalida, 0.0, 0.38);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uColorBrumaCalida, brumaR);
            // Perspectiva aérea suave sincronizada con el horizonte del skybox en rocas y riscos lejanos
            float fLejosR = smoothstep(72.0, 310.0, dCamR);
            float altHorizR = smoothstep(3.0, 52.0, vPosRoca.y - uBaseAltura);
            float brumaHorizR = clamp(fLejosR * (0.44 + 0.34 * altHorizR) * smoothstep(0.0, 0.35, uNeblinaCalida) * (0.62 + 0.38 * uNeblinaCalida), 0.0, 0.78);
            #ifdef USE_FOG
              vec3 colHorizR = mix(uColorBrumaCalida, fogColor, 0.84);
            #else
              vec3 colHorizR = uColorBrumaCalida;
            #endif
            gl_FragColor.rgb = mix(gl_FragColor.rgb, colHorizR, brumaHorizR);
          }
        }`);
  };
  m.customProgramCacheKey = () => 'roca-triplanar-v7';
  return (MATS[clave] = m);
}

// Piedras que usa un pedregal en modo «mezcla», según su semilla (dos parecidas, como en un mismo terreno)
export function piedrasDe(piedra, semilla) {
  if (piedra && piedra !== 'mezcla') return [piedra];
  const juegos = [['granito', 'gris'], ['gris', 'musgo'], ['granito', 'musgo'], ['estratos', 'gris'], ['ocre', 'estratos'], ['oscura', 'gris']];
  return juegos[Math.abs(semilla | 0) % juegos.length];
}

// Tinte de las rocas a partir del color elegido: el gris por defecto deja la foto tal cual; otro color la tiñe
export function tinteRoca(color) {
  const c = new THREE.Color(color || '#7d7a74');
  const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return c.multiplyScalar(1 / Math.max(0.05, l)).lerp(new THREE.Color(1, 1, 1), 0.35);
}
// Forma de cada roca en el modo «variada»: más cantos y bloques, menos agujas
export function formaAzar(t) {
  return t < 0.33 ? 'canto' : t < 0.58 ? 'bloque' : t < 0.74 ? 'losa' : t < 0.9 ? 'partida' : 'aguja';
}
