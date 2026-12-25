// Agua: riachuelos, mar y lagos. Lo que la hace parecer agua y no una lámina:
//   - refleja el cielo (mapa de entorno sacado del propio cielo, con Fresnel: más reflejo cuanto más rasante se mira)
//   - color según la hondura: clara y transparente en la orilla, oscura en el centro (atributo aProf por vértice)
//   - espuma en la orilla y ondas de dos capas de normales que se mueven a distinta velocidad (y río abajo)
//   - brillos del sol (rugosidad muy baja)
import * as THREE from 'three';
import { GLSL_FONDO, GLSL_OLAS, uniformesFondo } from './orilla.js';
import { Sky } from 'three/addons/objects/Sky.js';

const E = window.Escenario;
const rutaMundos = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r; // MUNDOS_BASE: carpeta de esta copia (p. ej. 'vendor/mundos/')
let normales = null;
function texNormales() {
  if (!normales) {
    normales = new THREE.TextureLoader().load(rutaMundos('assets/agua/waternormals.jpg'));
    normales.wrapS = normales.wrapT = THREE.RepeatWrapping;
  }
  return normales;
}

const MAPA_N = THREE.ShaderChunk.normal_fragment_maps.replace(
  'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
  `vec3 n1 = texture2D( normalMap, vNormalMapUv + uFlujo * uTiempoAgua * 0.11 ).xyz * 2.0 - 1.0;
   vec3 n2 = texture2D( normalMap, vNormalMapUv * 2.7 + vec2(0.37, 0.11) + uFlujo.yx * uTiempoAgua * 0.05 + uFlujo * uTiempoAgua * 0.21 ).xyz * 2.0 - 1.0;
   float turbRap = 1.0 + clamp(vRapido, 0.0, 1.5) * 1.45;
   vec3 mapN = normalize( vec3( (n1.xy + n2.xy * 0.65) * turbRap, max(0.15, n1.z * n2.z) ) );`);

// Los atributos aTinte y aUnion solo los llevan los ríos (js/uniones-agua.js); en las demás mallas faltan y uUnion los deja a cero (opts.union)
// opts: { colorSomero, colorHondo, flujo: [x, y] (dirección de las ondas en uv; los ríos, río abajo) }
let FONDO_VACIO = null;
const GLSL_OLAS_VERT = 'uniform float uPlaya, uTiempoAgua;\nvarying float vVaiven;\n' + GLSL_OLAS.slice(0, GLSL_OLAS.indexOf('// x: espuma')); // solo el vaivén
export function materialAgua(opts) {
  opts = opts || {};
  const m = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.04, metalness: 0.0, transparent: true, depthWrite: false,
    normalMap: texNormales(), normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 0.32
  });
  const u = {
    uTiempoAgua: opts.tiempo || { value: 0 },
    uFlujo: { value: new THREE.Vector2(...(opts.flujo || [0.6, -0.8])) },
    uSomero: { value: new THREE.Color(opts.colorSomero || '#6fa7a0') },
    uHondo: { value: new THREE.Color(opts.colorHondo || '#123c4a') },
    uUnion: { value: opts.union ? 1 : 0 },
    uPlaya: { value: opts.playa ? 1 : 0 }, ...(opts.playa || (FONDO_VACIO = FONDO_VACIO || uniformesFondo())), // el mar: hondura por píxel y olas en la orilla (js/orilla.js)
    uHondura: { value: opts.hondura || 2.0 }, // metros a partir de los cuales el agua ya es «honda»
    uDirSol: { value: new THREE.Vector3(0.3, 0.8, 0.3) }, uColorSol: { value: new THREE.Color('#fff4e0') } // la escena los pone con la hora
  };
  m.userData.u = u;
  const baja = opts.calidad === 'baja';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    if (!baja) sh.defines = Object.assign({}, sh.defines, { AGUA_DETALLE: 1 });
    sh.vertexShader = GLSL_OLAS_VERT + 'uniform float uUnion;\nattribute float aProf;\nattribute float aOrilla;\nattribute float aRapido;\nattribute vec3 aTinte;\nattribute vec2 aUnion;\nvarying vec3 vTinte;\nvarying vec2 vUnion;\nvarying float vProf;\nvarying float vOrilla;\nvarying float vRapido;\nvarying vec3 vPosAgua;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vProf = aProf; vOrilla = aOrilla; vRapido = aRapido; vTinte = aTinte; vUnion = aUnion * uUnion;\n vVaiven = 0.0;\n if (uPlaya > 0.5) { vVaiven = vaivenOrilla((modelMatrix * vec4(position, 1.0)).xz, uTiempoAgua); transformed.y += vVaiven; }')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vPosAgua = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `uniform float uTiempoAgua; uniform vec2 uFlujo; uniform vec3 uSomero; uniform vec3 uHondo; uniform float uHondura;
      uniform vec3 uDirSol, uColorSol;
      varying float vProf; varying float vOrilla; varying float vRapido; varying vec3 vPosAgua; varying vec3 vTinte; varying vec2 vUnion; varying float vVaiven; uniform float uPlaya, uUnion;
      ${GLSL_FONDO}
      ${GLSL_OLAS}
      float ruidoAgua(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
    ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float prof = uPlaya > 0.5 ? honduraEn(vPosAgua.xz) + vVaiven : vProf; // el mar la lee por píxel: su malla es basta
          float h = max(prof, 0.0);
          float fondo = smoothstep(0.0, uHondura, h);
          // vUnion: x, cuánto se desvanece la cinta de un río; y, cuánto toma el color (vTinte) del agua que lo recibe
          diffuseColor.rgb = mix(mix(uSomero, vec3(0.075, 0.25, 0.22), vUnion.y), mix(uHondo, vTinte, vUnion.y), fondo);
          // lo muy hondo, aún más oscuro (la luz se apaga con la profundidad)
          diffuseColor.rgb *= mix(1.0, 0.55, smoothstep(uHondura, uHondura * 4.0, h));
          diffuseColor.a = mix(0.45, 0.93, smoothstep(0.0, uHondura * 0.5, h));
          if (uPlaya > 0.5) diffuseColor.a = mix(0.06, 0.93, smoothstep(0.0, uHondura * 0.5, h)); // en la arena, una lámina transparente
          // espuma fina y translúcida: hilos (las crestas de un ruido que se mueve con el agua) que se rompen a trozos
          vec2 q = vPosAgua.xz * 1.9 + uFlujo * uTiempoAgua * 0.5;
          float hilo = 1.0 - smoothstep(0.0, 0.07, abs(ruidoAgua(q) - 0.5));
          hilo *= smoothstep(0.35, 0.7, ruidoAgua(vPosAgua.xz * 0.9 - uFlujo * uTiempoAgua * 0.35)); // se rompe
          // en el filo de la orilla (los primeros centímetros de hondura)
          float banda = 1.0 - smoothstep(0.0, 0.1, h);
          #ifdef AGUA_DETALLE
          // franja de 0,3–1 m junto a la orilla, los pilares y las piedras (vOrilla: metros hasta tierra seca); nada más allá de 1,5 m
          float ancho = 0.3 + 0.7 * ruidoAgua(vPosAgua.xz * 0.6 + 7.3);
          banda = max(banda, (1.0 - smoothstep(ancho * 0.5, ancho, vOrilla)) * step(vOrilla, 1.5));
          hilo = max(hilo, 0.35 * (1.0 - smoothstep(0.0, 0.25, vOrilla))); // pegado a la piedra, una línea casi continua
          #endif
          float esp = banda * hilo;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.92), esp * 0.45);
          diffuseColor.a = max(diffuseColor.a, esp * 0.5);
          #ifdef AGUA_DETALLE
          if (uPlaya > 0.5) {
            vec2 ola = olasPlaya(vPosAgua.xz, prof, uTiempoAgua);
            diffuseColor.rgb += uSomero * 0.3 * ola.y; // el lomo de la ola deja pasar la luz
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.94), ola.x * 0.92);
            diffuseColor.a = max(diffuseColor.a, ola.x * 0.95);
          }
          #endif
          // Rápidos, espuma turbulenta y remolinos alrededor de rocas sumergidas/emergentes (vRapido > 0)
          float rap = clamp(vRapido, 0.0, 1.35);
          if (rap > 0.01) {
            // En un río el dibujo va en metros a lo ancho y a lo largo (sus uv) y se estira río abajo: hilos y estelas, no manchas.
            // Con poca fuerza solo asoman los hilos más marcados; con mucha se juntan, siempre con huecos de agua entre ellos
            vec2 m = uUnion > 0.5 ? vNormalMapUv * 5.0 : vPosAgua.xz * 0.8;
            float baja = uUnion > 0.5 ? uTiempoAgua * 1.5 : uTiempoAgua * 0.25;
            float largo = uUnion > 0.5 ? 0.34 : 1.2;
            m.x += (ruidoAgua(vec2(m.x * 0.5, m.y * 0.4 - baja * 0.3)) - 0.5) * 1.5; // los hilos serpentean
            float nA = ruidoAgua(vec2(m.x * 1.7, (m.y - baja) * largo));
            float nB = ruidoAgua(vec2(m.x * 4.1 + 5.0, (m.y - baja * 1.25) * largo * 2.1));
            float nC = ruidoAgua(vec2(m.x * 9.0, (m.y - baja * 1.4) * largo * 6.0));
            float campo = nA * 0.46 + nB * 0.34 + nC * 0.20;
            float umbral = mix(0.74, 0.47, clamp(rap / 1.1, 0.0, 1.0));
            float espumaRap = smoothstep(umbral, umbral + 0.17, campo);
            // agua batida: burbujas bajo la superficie, más clara y verdosa
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.42, 0.40), clamp(rap * 0.42, 0.0, 0.45));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.94, 0.93), espumaRap * 0.86);
            diffuseColor.a = max(diffuseColor.a, clamp(0.5 * min(rap * 3.0, 1.0) + espumaRap * 0.45, 0.0, 0.95));
          }
          diffuseColor.a *= smoothstep(-0.3, 0.02, prof); // donde la malla queda fuera del agua (hondura negativa), desaparece
          diffuseColor.a *= 1.0 - clamp(vUnion.x, 0.0, 1.0);
        }`)
      .replace('#include <normal_fragment_maps>', MAPA_N)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef AGUA_DETALLE
        {
          // destello del sol: reflejo muy concentrado de su dirección (dorado a la hora dorada, con su color)
          vec3 V = normalize(vViewPosition), L = normalize(mat3(viewMatrix) * uDirSol); // V: hacia la cámara
          float rs = max(dot(reflect(-L, normal), V), 0.0), arriba = step(0.0, uDirSol.y);
          totalEmissiveRadiance += uColorSol * pow(rs, 320.0) * 3.5 * arriba;
          // a contraluz con el sol bajo, el agua refleja el cielo cálido que rodea al sol (más cuanto más rasante)
          float fres = pow(1.0 - max(dot(normal, V), 0.0), 3.0);
          float bajo = 1.0 - smoothstep(0.08, 0.45, uDirSol.y);
          totalEmissiveRadiance += uColorSol * vec3(1.0, 0.82, 0.6) * pow(rs, 6.0) * mix(0.25, 1.0, fres) * 0.55 * bajo * arriba;
        }
        #endif`);
  };
  m.customProgramCacheKey = () => 'agua-v8' + (baja ? 'b' : '');
  return m;
}

// Atributo aProf (hondura en m) para una geometría de agua ya colocada: nivel del agua − terreno, por vértice.
// aMundo(x, z) convierte las coordenadas del vértice al mundo (por defecto, las mismas).
export function ponerHondura(geo, esc, nivel, aMundo) {
  const p = geo.attributes.position, prof = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const w = aMundo ? aMundo(p.getX(i), p.getZ(i)) : { x: p.getX(i), z: p.getZ(i) };
    const n = typeof nivel === 'function' ? nivel(i) : nivel;
    prof[i] = E.dentro(esc, w.x, w.z) ? n - E.alturaEn(esc, w.x, w.z) : 30;
  }
  geo.setAttribute('aProf', new THREE.BufferAttribute(prof, 1));
  // aOrilla: metros hasta la tierra seca más cercana (0 fuera del agua, 2 si no hay a menos de 2 m): ahí va la espuma de orillas, pilares y piedras
  const ori = new Float32Array(p.count), DIST = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
  for (let i = 0; i < p.count; i++) {
    if (prof[i] <= 0) { ori[i] = 0; continue; }
    const w = aMundo ? aMundo(p.getX(i), p.getZ(i)) : { x: p.getX(i), z: p.getZ(i) }, n = typeof nivel === 'function' ? nivel(i) : nivel;
    let o = 2;
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6;
      for (const d of DIST) { if (d >= o) break; const x = w.x + Math.cos(a) * d, z = w.z + Math.sin(a) * d; if (E.dentro(esc, x, z) && E.alturaEn(esc, x, z) > n) { o = d; break; } } }
    ori[i] = o;
  }
  geo.setAttribute('aOrilla', new THREE.BufferAttribute(ori, 1));
  if (!geo.attributes.aRapido) geo.setAttribute('aRapido', new THREE.BufferAttribute(new Float32Array(p.count), 1));
  return geo;
}

// Reflejo del cielo: una copia del cielo convertida en mapa de entorno (se rehace al cambiar la hora)
export class EntornoAgua {
  constructor(renderer) {
    this.r = renderer;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.escena = new THREE.Scene();
    this.cielo = new Sky(); this.cielo.scale.setScalar(50);
    this.escena.add(this.cielo);
    this.textura = null;
    this.ultima = null;
  }
  // cieloEscena: el Sky de la escena (se copian sus valores); fondo: color si es de noche
  // domoCielo (opcional): CieloDinamico o CieloFoto; si se da, los reflejos del agua y el IBL usan ese cielo
  actualizar(cieloEscena, fondo, forzar, domoCielo) {
    const u = this.cielo.material.uniforms, v = cieloEscena.material.uniforms;
    const firmaDomo = domoCielo
      ? 'd:' + (domoCielo.firma || '') + (domoCielo.uniforms && domoCielo.uniforms.uPesos ? domoCielo.uniforms.uPesos.value.toArray().map(x => x.toFixed(2)).join() : '')
      : '';
    const firma = v.sunPosition.value.toArray().map(x => x.toFixed(2)).join() + (cieloEscena.visible ? 1 : 0) + firmaDomo;
    if (!forzar && firma === this.ultima) return this.textura;
    this.ultima = firma;
    for (const k of Object.keys(u)) if (v[k] && v[k].value != null) { if (v[k].value.copy) u[k].value.copy(v[k].value); else u[k].value = v[k].value; }
    if (domoCielo) {
      if (!this.domo) {
        this.domo = domoCielo.copia();
        this.escena.add(this.domo);
      } else if (this.domo.material !== domoCielo.malla.material) {
        this.domo.material = domoCielo.malla.material;
      }
      this.domo.visible = true;
    } else if (this.domo) {
      this.domo.visible = false;
    }
    this.cielo.visible = !domoCielo && cieloEscena.visible;
    this.escena.background = fondo ? fondo.clone() : null;
    const rt = this.pmrem.fromScene(this.escena, 0, 0.1, 1000);
    if (this.rtViejo) this.rtViejo.dispose();
    this.rtViejo = rt;
    this.textura = rt.texture;
    return this.textura;
  }
}

// Lava (props.lava en las láminas de agua y los lagos del bioma volcánico): opaca, brilla sola y se mueve despacio.
// Para el juego es igual que el agua: caer es caer.
export function materialLava(opts) {
  opts = opts || {};
  const m = new THREE.MeshStandardMaterial({ color: '#2a0d05', roughness: 0.75, metalness: 0, emissive: new THREE.Color(opts.color || '#ff5a1f'), emissiveIntensity: 1.6,
    normalMap: texNormales(), normalScale: new THREE.Vector2(0.9, 0.9) });
  const u = { uTiempoAgua: opts.tiempo || { value: 0 }, uFlujo: { value: new THREE.Vector2(...(opts.flujo || [0.2, -0.3])) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vPosLava;\n' + sh.vertexShader
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vPosLava = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `uniform float uTiempoAgua; uniform vec2 uFlujo; varying vec3 vPosLava;
      float ruidoLava(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
    ` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec2 q = vPosLava.xz * 0.18 + uFlujo * uTiempoAgua * 0.05;
          float n = ruidoLava(q) * 0.6 + ruidoLava(q * 2.7 + 3.1) * 0.4;
          totalEmissiveRadiance *= mix(0.25, 1.3, smoothstep(0.35, 0.75, n)); // costra oscura y vetas al rojo
        }`);
  };
  m.customProgramCacheKey = () => 'lava-v1';
  return m;
}

// Agua congelada (hielo glaciar fotorrealista con grietas, burbujas atrapadas, escarcha de orilla y brillos del sol)
let _texHielo = null, _texHieloNorm = null;
function texHielo() {
  if (!_texHielo) {
    _texHielo = new THREE.TextureLoader().load(rutaMundos('assets/agua/hielo.jpg'));
    _texHielo.wrapS = _texHielo.wrapT = THREE.RepeatWrapping;
    _texHielo.colorSpace = THREE.SRGBColorSpace;
    _texHielo.anisotropy = 4;
  }
  return _texHielo;
}
function texHieloNorm() {
  if (!_texHieloNorm) {
    _texHieloNorm = new THREE.TextureLoader().load(rutaMundos('assets/agua/hielo_n.jpg'));
    _texHieloNorm.wrapS = _texHieloNorm.wrapT = THREE.RepeatWrapping;
    _texHieloNorm.colorSpace = THREE.NoColorSpace;
    _texHieloNorm.anisotropy = 4;
  }
  return _texHieloNorm;
}

export function materialAguaCongelada(opts) {
  opts = opts || {};
  const m = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.18, metalness: 0.04, transparent: true, depthWrite: false,
    map: texHielo(), normalMap: texHieloNorm(), normalScale: new THREE.Vector2(0.82, 0.82), envMapIntensity: 0.58
  });
  const escarchaVal = opts.escarcha != null && Number.isFinite(Number(opts.escarcha))
    ? THREE.MathUtils.clamp(Number(opts.escarcha), 0, 1)
    : 1.0;
  const u = {
    uSomero: { value: new THREE.Color(opts.colorSomero || '#c7e2ee') },
    uHondo: { value: new THREE.Color(opts.colorHondo || '#2c5d78') },
    uHondura: { value: opts.hondura || 2.0 },
    uEscalaHielo: { value: opts.escala || 7.5 },
    uEscarcha: { value: escarchaVal },
    uDirSol: { value: new THREE.Vector3(0.3, 0.8, 0.3) },
    uColorSol: { value: new THREE.Color('#fff4e0') }
  };
  m.userData.u = u;
  const baja = opts.calidad === 'baja';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    if (!baja) sh.defines = Object.assign({}, sh.defines, { AGUA_DETALLE: 1 });
    sh.vertexShader = 'uniform float uUnion;\nattribute float aProf;\nattribute float aOrilla;\nvarying float vProf;\nvarying float vOrilla;\nvarying vec3 vPosHielo;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vProf = aProf; vOrilla = aOrilla;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vPosHielo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `uniform vec3 uSomero; uniform vec3 uHondo; uniform float uHondura; uniform float uEscalaHielo; uniform float uEscarcha;
      uniform vec3 uDirSol, uColorSol;
      varying float vProf; varying float vOrilla; varying vec3 vPosHielo;
      float ruidoHielo(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
        float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
    ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        {
          vec2 uvH1 = vPosHielo.xz / uEscalaHielo;
          mat2 giroH = mat2(0.8, -0.6, 0.6, 0.8);
          vec2 uvH2 = giroH * (uvH1 * 0.37) + vec2(0.31, 0.19);
          float mH = smoothstep(0.22, 0.78, ruidoHielo(uvH1 * 0.35 + vec2(3.7, -2.1)));
          vec3 texH = mix(texture2D(map, uvH1).rgb, texture2D(map, uvH2).rgb, mix(0.22, 0.72, mH));

          float h = max(vProf, 0.0);
          float esc = clamp(uEscarcha, 0.0, 1.0);
          float fondo = smoothstep(0.0, uHondura, h);
          // Al bajar uEscarcha, láminas poco hondas mantienen color de hielo glaciar sin blanquearse como nieve
          float fondoEf = mix(1.0, fondo, 0.35 + 0.65 * esc);
          vec3 tinteProf = mix(uSomero, uHondo, fondoEf);
          // Conserva el detalle nítido de grietas/burbujas de la foto y tintura el hielo según profundidad
          vec3 colHielo = mix(texH, texH * (tinteProf * 1.38 + vec3(0.26)), 0.56);
          colHielo *= mix(1.04, 0.78, smoothstep(uHondura, uHondura * 4.0, h));

          // Borde helado y escarcha nevada junto a las orillas y rocas emergentes
          float escarchaRuido = ruidoHielo(vPosHielo.xz * 0.85 + 4.3) * 0.6 + ruidoHielo(vPosHielo.xz * 2.4 - 1.9) * 0.4;
          float bordeNieve = 1.0 - smoothstep(0.0, 0.18 + escarchaRuido * 0.25, h);
          #ifdef AGUA_DETALLE
          float anchoEsc = 0.38 + 0.85 * escarchaRuido;
          bordeNieve = max(bordeNieve, (1.0 - smoothstep(anchoEsc * 0.35, anchoEsc, vOrilla)) * step(vOrilla, 1.55));
          #endif
          float escarchaSuave = smoothstep(0.58, 0.88, escarchaRuido) * 0.22;
          float fNieve = clamp(bordeNieve * 0.78 + escarchaSuave, 0.0, 0.88) * esc;
          colHielo = mix(colHielo, vec3(0.90, 0.94, 0.98), fNieve);

          diffuseColor.rgb *= colHielo;
          diffuseColor.a = mix(0.84, 0.97, smoothstep(0.0, uHondura * 0.45, h));
          diffuseColor.a = max(diffuseColor.a, fNieve * 0.94);
          diffuseColor.a *= smoothstep(-0.3, 0.02, vProf);
        }`)
      .replace('#include <normal_fragment_maps>', `
        {
          vec2 uvH1 = vPosHielo.xz / uEscalaHielo;
          mat2 giroH = mat2(0.8, -0.6, 0.6, 0.8);
          vec2 uvH2 = giroH * (uvH1 * 0.37) + vec2(0.31, 0.19);
          vec3 nh1 = texture2D(normalMap, uvH1).xyz * 2.0 - 1.0;
          vec3 nh2 = texture2D(normalMap, uvH2).xyz * 2.0 - 1.0;
          vec3 mapN = normalize(vec3((nh1.xy * 0.72 + nh2.xy * 0.45) * normalScale, max(0.25, nh1.z * nh2.z)));
          vec3 wNormH = normalize(vec3(mapN.x, max(0.35, mapN.z), mapN.y));
          normal = normalize((viewMatrix * vec4(wNormH, 0.0)).xyz);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef AGUA_DETALLE
        {
          vec3 V = normalize(vViewPosition), L = normalize(mat3(viewMatrix) * uDirSol);
          float rs = max(dot(reflect(-L, normal), V), 0.0), arriba = step(0.0, uDirSol.y);
          totalEmissiveRadiance += uColorSol * pow(rs, 120.0) * 1.15 * arriba;
          float fres = pow(1.0 - max(dot(normal, V), 0.0), 3.2);
          totalEmissiveRadiance += mix(vec3(0.55, 0.74, 0.92), uColorSol, 0.35) * fres * 0.18 * arriba;
        }
        #endif`);
  };
  m.customProgramCacheKey = () => 'agua-hielo-v2' + (baja ? 'b' : '');
  return m;
}

