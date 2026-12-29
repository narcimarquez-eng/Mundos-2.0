// Vegetación con modelos .glb: todos los árboles de todos los bosques se dibujan por instancias, con tres
// niveles de detalle según la distancia a la cámara:
//   cerca  → el modelo completo (nodos «tronco» y «copa» del .glb)
//   medio  → la versión simplificada (nodos «tronco_medio» y «copa_medio», ver tools/preparar-arboles.mjs)
//   lejos  → un impostor: una tarjeta que mira a la cámara con la foto del árbol hecha desde 8 ángulos
// Cada 0,1 s se reparte cada árbol en su nivel y se descartan los que quedan fuera de la vista.
import * as THREE from 'three';
import { ColaTexturas } from './subir-texturas.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { generarEspecieEzTreeAsync } from './arboles-ez.js';
import { generarEspecieProcTreeAsync } from './arboles-procthree.js';
const rutaMundos = r => (typeof r === 'string' && r && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(r) ? (globalThis.MUNDOS_BASE || '') : '') + r; // MUNDOS_BASE: carpeta de esta copia (p. ej. 'vendor/mundos/')

// Distancias (m) de cambio de nivel y distancia máxima, por calidad
export const DISTANCIAS = {
  baja: { cerca: 25, medio: 90, max: 1500, frame: 128, sombraMedio: false },
  media: { cerca: 45, medio: 150, max: 3000, frame: 256, sombraMedio: false },
  alta: { cerca: 90, medio: 300, max: 5000, frame: 384, sombraMedio: true }
};
const FRAMES = 8;
const FOTO = { ambiente: 2.5, sol: 2.1 }; // luz con la que se fotografía cada árbol, para que la foto se parezca al modelo cercano a mediodía

// Atributos a Float32 sin intercalar (los .glb vienen cuantizados y comprimidos con meshopt)
function aDecimal(geo) {
  for (const [n, a] of Object.entries(geo.attributes)) {
    if (a.isBufferAttribute && a.array instanceof Float32Array && !a.normalized) continue;
    const k = a.itemSize, out = new Float32Array(a.count * k);
    const get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) out[i * k + c] = get[c].call(a, i);
    geo.setAttribute(n, new THREE.BufferAttribute(out, k));
  }
  return geo;
}

// Normales «de copa» (esféricas radiales) y oclusión ambiental interior/base (35-45%) para volumen 3D real.
function normalesDeCopa(geos, mezcla, soloNormales = false) {
  const caja = new THREE.Box3().setFromBufferAttribute(geos[0].attributes.position);
  const c = caja.getCenter(new THREE.Vector3()), e = caja.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  e.max(new THREE.Vector3(0.05, 0.05, 0.05));
  const altoCopa = Math.max(0.05, caja.max.y - caja.min.y);
  const cyAO = caja.min.y + altoCopa * 0.45;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const g of geos) {
    if (g.userData && g.userData.sombreadoCopa3D) continue;
    const P = g.attributes.position, N = g.attributes.normal;
    let C = g.attributes.color;
    const crearColor = !C && !soloNormales;
    const cols = crearColor ? new Float32Array(P.count * 3) : null;
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i);
      const dx = (px - c.x) / e.x;
      const dy = (py - cyAO) / e.y;
      const dz = (pz - c.z) / e.z;
      v.set(dx, dy + 0.22, dz).normalize();
      n.set(N.getX(i), N.getY(i), N.getZ(i));
      n.lerp(v, mezcla).normalize();
      N.setXYZ(i, n.x, n.y, n.z);

      if (!soloNormales) {
        const rRad = Math.min(1.25, Math.hypot(dx, dy * 0.80, dz));
        const rXZ = Math.min(1.20, Math.hypot(dx, dz));
        const hNorm = Math.max(0, Math.min(1, (py - caja.min.y) / altoCopa));
        const ext = Math.max(0, Math.min(1, rRad * 0.52 + hNorm * 0.34 + rXZ * 0.16));
        const t = Math.max(0, Math.min(1, (ext - 0.08) / 0.86));
        const sT = t * t * (3 - 2 * t);
        // Limitar oclusión interna máxima (~28%) para que las copas mantengan volumen sin empastarse en sombra
        const sombraBajo = dy < 0 ? Math.max(-0.04, dy * 0.05) : 0;
        const ao = Math.max(0.72, Math.min(1.06, 0.72 + 0.34 * sT + sombraBajo));
        if (crearColor) {
          cols[i * 3] = ao; cols[i * 3 + 1] = ao; cols[i * 3 + 2] = ao;
        } else {
          C.setXYZ(i, Math.min(1.12, C.getX(i) * ao), Math.min(1.12, C.getY(i) * ao), Math.min(1.12, C.getZ(i) * ao));
        }
      }
    }
    N.needsUpdate = true;
    if (crearColor) g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    else if (C && !soloNormales) C.needsUpdate = true;
    g.userData.sombreadoCopa3D = true;
  }
}
const NORMAL_SIN_GIRO = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');
// Wrap lighting / half-lambert suave + translucidez a contraluz en tarjetas de follaje para evitar parches quemados y sombras duras
const LUZ_FISICA_FOLLAJE = THREE.ShaderChunk.lights_physical_pars_fragment
  .replace(
    'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;',
    `float rawNL = dot( geometryNormal, directLight.direction );
\tfloat dotNL = saturate( rawNL );
\tfloat wrapNL = clamp( ( rawNL + 0.55 ) / 1.55, 0.0, 1.0 );
\tfloat softDiffuseNL = pow( wrapNL, 1.12 ) * 0.78;
\tfloat viewBack = pow( saturate( dot( geometryViewDir, -directLight.direction ) ), 2.6 );
\tfloat backWrap = saturate( -rawNL * 0.65 + 0.35 );
\tvec3 sssTint = vec3( 1.04, 1.01, 0.90 ) * ( ( 0.10 + 0.24 * viewBack ) * backWrap );
\tvec3 irradiance = dotNL * directLight.color;
\tvec3 foliageDiffuseIrradiance = ( vec3( softDiffuseNL ) + sssTint ) * directLight.color;`
  )
  .replace(
    'reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;',
    'reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation * 0.42;'
  )
  .replace(
    'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
    'reflectedLight.directDiffuse += foliageDiffuseIrradiance * diffuseBRDF * ( 1.0 - F );'
  );

// Dentro de una copa, buena parte de la luz del cielo llega rebotada en otras hojas: verdosa, no azul. Sin esto, las
// copas de hoja gris (pinsapo) salen azules de cerca y verdes en la foto de lejos. uCopa.y = cuánto se corrige
const LUZ_CIELO_COPA = `#include <lights_fragment_maps>
  #if defined( RE_IndirectDiffuse )
    vec3 luzCielo = irradiance;
    #if defined( USE_ENVMAP ) && defined( STANDARD )
      luzCielo = iblIrradiance;
    #endif
    luzCielo = mix(luzCielo, dot(luzCielo, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.93, 1.03, 0.88), uCopa.y);
    #if defined( USE_ENVMAP ) && defined( STANDARD )
      iblIrradiance = luzCielo;
    #else
      irradiance = luzCielo;
    #endif
  #endif
  #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
    radiance *= 0.35; // brillo del cielo: casi todo lo tapan las ramas de al lado
  #endif`;
// Al alejarse, los mipmaps promedian la opacidad y las ramitas finas dejan de pasar el corte: el árbol se quedaba calvo.
// Se sube la opacidad con el nivel de mipmap. uCopa.x = cuánto por nivel
const OPACIDAD_COPA = `
  #ifdef USE_MAP
    vec2 texel = vMapUv * vec2(textureSize(map, 0));
    vec2 tdx = dFdx(texel), tdy = dFdy(texel);
    diffuseColor.a *= 1.0 + uCopa.x * max(0.0, 0.5 * log2(max(dot(tdx, tdx), dot(tdy, tdy))));
  #endif
  #include <alphatest_fragment>`;
export const COPA = { value: new THREE.Vector2(0.3, 0.7) };

// Balanceo con el viento: tronco flexible + movimiento suave de viento por racimo de hojas en vertex shader
// En hojas, desatura sutilmente cerezos rosados y copas amarillentas cuando el cielo/skybox es frío o brumoso
export function conViento(mat, viento, hojas, desatFrio) {
  mat.onBeforeCompile = sh => {
    if (hojas) {
      sh.uniforms.uDesatFrio = desatFrio || { value: 0 };
      sh.uniforms.uCopa = COPA;
      sh.fragmentShader = 'uniform float uDesatFrio;\nuniform vec2 uCopa;\n' + sh.fragmentShader
        .replace('#include <alphatest_fragment>', OPACIDAD_COPA)
        .replace('#include <lights_fragment_maps>', LUZ_CIELO_COPA)
        .replace('#include <normal_fragment_begin>', NORMAL_SIN_GIRO)
        .replace('#include <lights_physical_pars_fragment>', LUZ_FISICA_FOLLAJE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          if (uDesatFrio > 0.001) {
            vec3 fc = diffuseColor.rgb;
            float fLum = dot(fc, vec3(0.299, 0.587, 0.114));
            float esRosa = smoothstep(0.05, 0.24, fc.r - fc.g) * smoothstep(-0.04, 0.14, fc.b - fc.g * 0.72);
            float esAmarillo = smoothstep(0.06, 0.24, min(fc.r, fc.g) - fc.b) * smoothstep(-0.08, 0.14, fc.r - fc.g * 0.80);
            float desat = clamp(uDesatFrio * (0.09 + 0.36 * esRosa + 0.34 * esAmarillo), 0.0, 0.52);
            vec3 tonoFrio = vec3(fLum) * vec3(0.96, 0.99, 1.03);
            diffuseColor.rgb = mix(fc, tonoFrio, desat);
          }`);
    }
    sh.uniforms.uViento = viento;
    sh.vertexShader = 'uniform float uViento;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 vO = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 vO = vec3(0.0);
      #endif
      float vH = max(0.0, transformed.y);
      float vF = vH * vH;
      float vFase = vO.x * 0.071 + vO.z * 0.053;
      float vRafaga = sin(uViento * 1.15 + vFase) * 0.72 + sin(uViento * 2.05 + vFase * 1.7) * 0.28;
      transformed.x += vRafaga * 0.015 * vF;
      transformed.z += cos(uViento * 0.98 + vFase * 1.3) * 0.011 * vF;
      ${hojas ? `
      float vHojaMask = smoothstep(0.14, 0.85, vH);
      float vLocal = position.x * 11.5 + position.y * 7.2 + position.z * 9.8 + vFase * 2.1;
      transformed.x += sin(uViento * 2.85 + vLocal) * 0.011 * vHojaMask;
      transformed.y += sin(uViento * 3.65 + vLocal * 1.35) * 0.0065 * vHojaMask;
      transformed.z += cos(uViento * 2.45 + vLocal * 0.92) * 0.010 * vHojaMask;` : ''}`);
  };
  mat.customProgramCacheKey = () => 'viento5' + (hojas ? 'H' : 'T');
}

const VERT_IMPOSTOR = /* glsl */`
  uniform float uF, uW, uH;
  varying vec2 vUv;
  varying vec3 vTinte;
  varying float vBrumaBorde;
  uniform vec2 uBorde;
  uniform vec3 uSol;
  varying vec3 vSol;
  varying vec2 vLado;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec3 o = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float esc = length(instanceMatrix[1].xyz);
    float giro = atan(-instanceMatrix[0].z, instanceMatrix[0].x);
    vec3 a = cameraPosition - o;
    float ang = atan(a.x, a.z) - giro;
    float fr = mod(floor(ang / 6.28318530718 * uF + 0.5), uF);
    vec3 der = normalize(vec3(a.z, 0.0, -a.x) + vec3(1e-5, 0.0, 0.0));
    vec3 w = o + der * position.x * uW * esc + vec3(0.0, (position.y * uH - 0.01) * esc, 0.0);
    vSol = vec3(dot(der, uSol), uSol.y, dot(normalize(vec3(a.x, 0.0, a.z) + vec3(0.0, 0.0, 1e-5)), uSol));
    vLado = vec2(position.x * 2.0, position.y * 2.2 - 1.2);
    vUv = vec2((fr + position.x + 0.5) / uF, position.y);
    #ifdef USE_INSTANCING_COLOR
      vTinte = instanceColor;
    #else
      vTinte = vec3(1.0);
    #endif
    // Árboles de la sierra del borde: la misma bruma que su suelo (BORDE_MONTES en js/suelos.js)
    vBrumaBorde = uBorde.y > 0.0 && max(abs(o.x), abs(o.z)) > uBorde.x ? 0.62 * smoothstep(0.12, 0.95, length(a) / uBorde.y) : 0.0;
    vec4 mvPosition = viewMatrix * vec4(w, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAG_IMPOSTOR = /* glsl */`
  uniform sampler2D uMapa;
  uniform float uLuz;
  uniform float uDesatFrio;
  varying vec2 vUv;
  varying vec3 vTinte;
  varying float vBrumaBorde;
  varying vec3 vSol;
  varying vec2 vLado;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec4 c = texture2D(uMapa, vUv);
    if (c.a < 0.5) discard;
    vec3 col = c.rgb / max(c.a, 0.001) * vTinte;
    // La foto lleva una luz fija: aquí se aclara el lado del sol y se oscurece el contrario, como si la copa fuera una bola
    vec3 nCopa = normalize(vec3(vLado, sqrt(max(0.05, 1.0 - dot(vLado, vLado)))));
    col *= 0.82 + 0.36 * smoothstep(-0.7, 0.9, dot(nCopa, vSol));
    if (uDesatFrio > 0.001) {
      float fLum = dot(col, vec3(0.299, 0.587, 0.114));
      float esRosa = smoothstep(0.05, 0.24, col.r - col.g) * smoothstep(-0.04, 0.14, col.b - col.g * 0.72);
      float esAmarillo = smoothstep(0.06, 0.24, min(col.r, col.g) - col.b) * smoothstep(-0.08, 0.14, col.r - col.g * 0.80);
      float desat = clamp(uDesatFrio * (0.09 + 0.36 * esRosa + 0.34 * esAmarillo), 0.0, 0.52);
      col = mix(col, vec3(fLum) * vec3(0.96, 0.99, 1.03), desat);
    }
    gl_FragColor = vec4(col * uLuz * mix(0.8, 1.0, smoothstep(0.55, 0.95, uLuz)), 1.0); // borde suavizado: se recupera el color
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
    #ifdef USE_FOG
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, vBrumaBorde);
    #endif
  }`;

// Huella de las copas vistas desde arriba, para la sombra de los árboles que ya no dan sombra de verdad (los lejanos y,
// en calidad baja, todos). arboles: [x, z, radio, …]; escribe en `datos` (n × n, 0–255) el cuadrado de -lado a lado metros
export function pintarHuellas(arboles, datos, n, lado) {
  datos.fill(0);
  const m = 2 * lado / n;
  for (let k = 0; k < arboles.length; k += 3) {
    // en mapas enormes la copa cabe en un texel: se ensancha y se aclara para que no parpadee
    const r0 = arboles[k + 2] / m, r = Math.max(1.2, r0), fuerza = 0.92 * Math.min(1, (r0 * r0) / (r * r));
    const cx = (arboles[k] + lado) / m - 0.5, cz = (arboles[k + 1] + lado) / m - 0.5;
    for (let j = Math.max(0, Math.ceil(cz - r)); j <= Math.min(n - 1, cz + r); j++) for (let i = Math.max(0, Math.ceil(cx - r)); i <= Math.min(n - 1, cx + r); i++) {
      const d = Math.hypot(i - cx, j - cz) / r; if (d >= 1) continue;
      const q = 1 - d * d, o = j * n + i;
      datos[o] += (255 - datos[o]) * fuerza * Math.min(1, q * 1.35);
    }
  }
  return datos;
}

export class Vegetacion {
  // opts: { renderer, loader (GLTFLoader con MeshoptDecoder), calidad, especies: { id: { archivo, alto } }, alCambiar }
  constructor(opts) {
    this.o = opts;
    this.d = DISTANCIAS[opts.calidad] || DISTANCIAS.media;
    this.grupo = new THREE.Group(); this.grupo.name = 'vegetacion';
    this.viento = { value: 0 };
    this.luz = { value: 1 };
    this.ambienteFrio = { value: 0 };
    this.sol = { value: new THREE.Vector3(0.4, 0.8, 0.45) }; // hacia el sol (o la luna); da volumen a los árboles lejanos
    this.borde = { value: new THREE.Vector2(0, 0) }; // medio lado del mapa y escala de la bruma de la sierra (0 = sin sierra)
    // Sombra pintada en el suelo (la lee materialTerreno): huella y { x: medio lado (0 = no hay), y: distancia desde la que se ve, z: fuerza }
    this.sombras = { uArbHuella: { value: null }, uArb: { value: new THREE.Vector3(0, opts.calidad === 'baja' ? 0 : opts.calidad === 'alta' ? this.d.medio : this.d.cerca, 1) } };
    this.especies = new Map();   // id → Promise<especie>
    this.listas = new Map();     // especie id → estado de dibujo
    this.registros = new Map();  // clave (id del elemento) → [árboles]
    this.sucio = true; this.t = 0;
    this.frustum = new THREE.Frustum(); this.mProy = new THREE.Matrix4();
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.eje = new THREE.Vector3(0, 1, 0);
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
  }

  // --- Carga de una especie: geometrías normalizadas a 1 m de alto, materiales y foto para el impostor ---
  especie(id) {
    if (this.especies.has(id)) return this.especies.get(id);
    const [baseId, varStr] = String(id).split('#');
    const variante = varStr ? (parseInt(varStr, 10) || 0) : 0;
    const def = this.o.especies[baseId] || (baseId.startsWith('pt:') ? { procTree: baseId, alto: 0 } : null);
    const p = (async () => {
      if (!def) throw new Error('Especie desconocida: ' + id);
      const geos = {};
      let matTronco, matCopa;
      let altoDesdeGen = 0;
      if (def.procTree) {
        const pt = await generarEspecieProcTreeAsync(def.procTree, { variante, calidad: this.o.calidad });
        geos.tronco = pt.tronco;
        geos.copa = pt.copa;
        if (pt.tronco_medio) geos.tronco_medio = pt.tronco_medio;
        if (pt.copa_medio) geos.copa_medio = pt.copa_medio;
        matTronco = pt.matTronco;
        matCopa = pt.matCopa;
        altoDesdeGen = pt.altoDefecto || 0;
      } else if (def.ezTree) {
        const ez = await generarEspecieEzTreeAsync(def.ezTree, { variante });
        geos.tronco = ez.tronco;
        geos.copa = ez.copa;
        if (ez.tronco_medio) geos.tronco_medio = ez.tronco_medio;
        if (ez.copa_medio) geos.copa_medio = ez.copa_medio;
        matTronco = ez.matTronco;
        matCopa = ez.matCopa;
      } else {
        const gltf = await this.o.loader.loadAsync(rutaMundos(def.archivo));
        gltf.scene.updateMatrixWorld(true);
        const partes = {};
        gltf.scene.traverse(o => { if (o.isMesh && /^(tronco|copa)(_medio)?$/.test(o.name)) partes[o.name] = o; });
        if (!partes.tronco || !partes.copa) throw new Error(def.archivo + ': faltan los nodos «tronco» y «copa» (prepáralo con tools/preparar-arboles.mjs)');
        for (const [n, m] of Object.entries(partes)) {
          const g = aDecimal(m.geometry.clone()); g.applyMatrix4(m.matrixWorld);
          if (!g.attributes.normal) g.computeVertexNormals();
          geos[n] = g;
        }
        matTronco = partes.tronco.material.clone();
        matCopa = partes.copa.material.clone();
      }
      const caja = new THREE.Box3();
      caja.union(new THREE.Box3().setFromBufferAttribute(geos.tronco.attributes.position));
      caja.union(new THREE.Box3().setFromBufferAttribute(geos.copa.attributes.position));
      let alto, ancho;
      if (def.ezTree || def.procTree) {
        // EZ-Tree y ProcThreeTree nacen en (0,0,0) con base/raíces en y=0: mantener el tronco anclado exactamente en el suelo y centrado en XZ
        alto = Math.max(0.01, caja.max.y);
        for (const g of Object.values(geos)) { g.scale(1 / alto, 1 / alto, 1 / alto); g.computeBoundingSphere(); }
        ancho = Math.max(Math.abs(caja.min.x), Math.abs(caja.max.x), Math.abs(caja.min.z), Math.abs(caja.max.z)) * 2 / alto;
      } else {
        alto = Math.max(0.01, caja.max.y - caja.min.y);
        const cx = (caja.min.x + caja.max.x) / 2, cz = (caja.min.z + caja.max.z) / 2;
        for (const g of Object.values(geos)) { g.translate(-cx, -caja.min.y, -cz); g.scale(1 / alto, 1 / alto, 1 / alto); g.computeBoundingSphere(); }
        ancho = Math.max(caja.max.x - caja.min.x, caja.max.z - caja.min.z) / alto;
      }
      // ProcThreeTree ya trae AO/gradiente botánico por vértice: suavizamos solo normales radiales sin oscurecer doblemente
      normalesDeCopa([geos.copa, geos.copa_medio].filter(Boolean), def.procTree ? 0.56 : 0.84, !!def.procTree);
      matCopa.vertexColors = true;
      if (def.tinteCopa) matCopa.color.set(def.tinteCopa);
      matCopa.roughness = Math.max(0.76, matCopa.roughness || 0.82);
      matCopa.alphaTest = Math.max(0.36, matCopa.alphaTest || 0.44); matCopa.transparent = false; matCopa.side = THREE.DoubleSide;
      matCopa.alphaToCoverage = true;
      // Emisivo muy contenido: el wrap lighting y la translucidez direccional ya iluminan suavemente las hojas sin quemarlas
      matCopa.emissiveMap = matCopa.map; matCopa.emissive = new THREE.Color(1, 1, 1); matCopa.emissiveIntensity = (def.ezTree || def.procTree ? 0.058 : 0.052) * this.luz.value;
      this.materialesCopa = (this.materialesCopa || []).concat(matCopa);
      conViento(matTronco, this.viento, false); conViento(matCopa, this.viento, true, this.ambienteFrio);
      const esp = {
        id, alto: def.alto || altoDesdeGen || alto, ancho,
        cerca: [[geos.tronco, matTronco], [geos.copa, matCopa]],
        medio: [[geos.tronco_medio || geos.tronco, matTronco], [geos.copa_medio || geos.copa, matCopa]]
      };
      // sus fotos se suben aquí, al hacerle la suya: descomprimidas antes y con el límite de memoria que haya
      const fotos = new Set();
      for (const m of [matTronco, matCopa]) for (const k in m) if (m[k] && m[k].isTexture) fotos.add(m[k]);
      await new ColaTexturas(fotos, this.o.renderer).subir(this.o.renderer, () => new Promise(r => setTimeout(r, 0)));
      esp.impostor = this._fotografiar(esp);
      this.sucio = true;
      if (this.o.alCambiar) this.o.alCambiar();
      return esp;
    })();
    p.catch(e => console.warn('Árbol', id, e));
    this.especies.set(id, p);
    return p;
  }

  // Foto del árbol desde FRAMES ángulos alrededor, en una sola textura
  _fotografiar(esp) {
    const r = this.o.renderer;
    const W = esp.ancho * 1.04, H = 1.02;
    const fh = this.d.frame, fw = Math.max(32, Math.round(fh * W / H));
    // La foto se hace con bordes suavizados (samples) y se pasa a una textura normal: el búfer de hacerla, con unos
    // 30 MB, se devuelve al acabar
    const rt = new THREE.WebGLRenderTarget(fw * FRAMES, fh, { type: THREE.HalfFloatType, samples: 4, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const foto = new THREE.WebGLRenderTarget(fw * FRAMES, fh, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const escena = new THREE.Scene();
    // materiales opacos para la foto (con alphaToCoverage la transparencia de las hojas acabaría en la textura)
    for (const [g, m] of esp.cerca) { const mf = m.clone(); mf.alphaToCoverage = false; mf.onBeforeCompile = m.onBeforeCompile; mf.customProgramCacheKey = () => m.customProgramCacheKey() + 'foto'; escena.add(new THREE.Mesh(g, mf)); }
    escena.add(new THREE.AmbientLight('#d6e0ff', FOTO.ambiente));
    const sol = new THREE.DirectionalLight('#fff4e0', FOTO.sol); escena.add(sol, sol.target);
    const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H - 0.01, -0.01, 0.01, 20);
    const antes = { rt: r.getRenderTarget(), color: r.getClearColor(new THREE.Color()), alfa: r.getClearAlpha(), auto: r.autoClear, sombras: r.shadowMap.enabled, desat: this.ambienteFrio.value };
    this.ambienteFrio.value = 0;
    r.shadowMap.enabled = false;
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear();
    r.autoClear = false;
    for (let k = 0; k < FRAMES; k++) {
      const a = k / FRAMES * Math.PI * 2;
      cam.position.set(Math.sin(a) * 5, 0, Math.cos(a) * 5); cam.lookAt(0, 0, 0);
      // la luz viene de arriba y un poco de lado respecto a la cámara, igual en todas las fotos
      sol.position.set(Math.sin(a + 0.6) * 3, 4, Math.cos(a + 0.6) * 3);
      rt.viewport.set(k * fw, 0, fw, fh); rt.scissor.set(k * fw, 0, fw, fh); rt.scissorTest = true;
      r.setRenderTarget(rt);
      r.render(escena, cam);
    }
    if (!this._copia) {
      this._copia = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
        fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = texture2D( t, vUv ); }' }));
    }
    this._copia.material.uniforms.t.value = rt.texture;
    r.setRenderTarget(foto); this._copia.render(r);
    this._copia.material.uniforms.t.value = null; rt.dispose();
    this.ambienteFrio.value = antes.desat;
    r.setRenderTarget(antes.rt); r.setClearColor(antes.color, antes.alfa); r.autoClear = antes.auto; r.shadowMap.enabled = antes.sombras;
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMapa: { value: null }, uF: { value: FRAMES }, uW: { value: W }, uH: { value: H }, uBorde: { value: null }, uSol: { value: null } }]),
      vertexShader: VERT_IMPOSTOR, fragmentShader: FRAG_IMPOSTOR, fog: true
    });
    mat.uniforms.uMapa.value = foto.texture;
    mat.uniforms.uLuz = this.luz; mat.uniforms.uBorde = this.borde; mat.uniforms.uSol = this.sol;
    mat.uniforms.uDesatFrio = this.ambienteFrio;
    mat.userData.sinSSAO = true;
    const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    return { mat, geo, rt: foto };
  }

  // --- Registro de árboles. arboles: [{ e: especie, x, y, z, alto (m, 0 = el del modelo), rot (rad), tinte,
  // fondo: true = decorado al que no se llega: pasa del modelo completo a la foto, sin el nivel medio }] ---
  registrar(clave, arboles) {
    this.registros.set(clave, arboles);
    for (const a of arboles) this.especie(a.e);
    this.sucio = true;
  }
  quitar(clave) { if (this.registros.delete(clave)) this.sucio = true; }
  limpiar() { this.registros.clear(); this.sucio = true; }
  setLuz(f, dirSol) { if (dirSol) this.sol.value.copy(dirSol); this.luz.value = f; this.sombras.uArb.value.z = 0.3 + 0.7 * Math.min(1, f); for (const m of this.materialesCopa || []) m.emissiveIntensity = 0.055 * f; }
  setAtmosferaFria(f) { this.ambienteFrio.value = THREE.MathUtils.clamp(f == null ? 0 : Number(f), 0, 1); }

  _pintarSombras() {
    this._sombraSucia = false; this._tSombra = performance.now();
    const u = this.sombras, a = this._huellas || [];
    if (!a.length) { u.uArb.value.x = 0; return; }
    let lado = 0;
    for (let k = 0; k < a.length; k += 3) lado = Math.max(lado, Math.abs(a[k]) + a[k + 2], Math.abs(a[k + 1]) + a[k + 2]);
    lado += 14; // sitio para la sombra desplazada por el sol
    const n = lado > 700 ? 2048 : lado > 200 ? 1024 : 512;
    let t = u.uArbHuella.value;
    if (!t || t.image.width !== n) {
      if (t) t.dispose();
      t = new THREE.DataTexture(new Uint8Array(n * n), n, n, THREE.RedFormat, THREE.UnsignedByteType);
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
      u.uArbHuella.value = t;
    }
    pintarHuellas(a, t.image.data, n, lado); t.needsUpdate = true;
    u.uArb.value.x = lado;
  }

  // Rehace, por especie, el conjunto de matrices de todos los árboles registrados
  async _reconstruir() {
    this.sucio = false;
    const porEsp = new Map(), huellas = [];
    for (const lista of this.registros.values()) for (const a of lista) { if (!porEsp.has(a.e)) porEsp.set(a.e, []); porEsp.get(a.e).push(a); }
    for (const [id, est] of this.listas) if (!porEsp.has(id)) { this._borrarMallas(est); this.listas.delete(id); }
    for (const [id, arboles] of porEsp) {
      let esp;
      try { esp = await this.especie(id); } catch (e) { continue; }
      if (this.sucio) return; // ha cambiado mientras cargaba: se rehará en la próxima vuelta
      let est = this.listas.get(id);
      const n = arboles.length;
      if (!est || est.cap < n) { if (est) this._borrarMallas(est); est = this._crearMallas(esp, Math.ceil(n * 1.25) + 8); this.listas.set(id, est); }
      est.n = n;
      const col = new THREE.Color();
      arboles.forEach((a, i) => {
        const alto = a.alto > 0 ? a.alto : esp.alto;
        const escXZ = a.escXZ > 0 ? a.escXZ : 1;
        this.v.set(a.x, a.y, a.z);
        if (a.tiltX || a.tiltZ) {
          this._euler.set(a.tiltX || 0, a.rot || 0, a.tiltZ || 0);
          this.q.setFromEuler(this._euler);
        } else {
          this.q.setFromAxisAngle(this.eje, a.rot || 0);
        }
        this.s.set(alto * escXZ, alto, alto * escXZ);
        this.m4.compose(this.v, this.q, this.s).toArray(est.mat, i * 16);
        est.fondo[i] = a.fondo ? 1 : 0;
        huellas.push(a.x, a.z, alto * escXZ * esp.ancho * 0.46);
        est.esf[i * 4] = a.x; est.esf[i * 4 + 1] = a.y + alto * 0.5; est.esf[i * 4 + 2] = a.z;
        est.esf[i * 4 + 3] = alto * Math.max(0.55, esp.ancho * 0.6 * Math.max(1, escXZ));
        if (a.color) col.set(a.color).multiplyScalar(a.tinte || 1);
        else col.setScalar(a.tinte || 1);
        col.toArray(est.col, i * 3);
      });
    }
    this._huellas = huellas; this._sombraSucia = true;
    this._repartir(this._ultimaCamara);
  }
  _crearMallas(esp, cap) {
    // La copa no recibe sombras: sus tarjetas se taparían unas a otras y quedaría casi negra
    const hacer = (geo, mat, sombra, recibe) => {
      const im = new THREE.InstancedMesh(geo, mat, cap);
      im.count = 0; im.frustumCulled = false; im.castShadow = sombra; im.receiveShadow = recibe !== false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.setColorAt(0, new THREE.Color(1, 1, 1));
      this.grupo.add(im); return im;
    };
    return {
      cap, n: 0, mat: new Float32Array(cap * 16), esf: new Float32Array(cap * 4), fondo: new Uint8Array(cap), col: new Float32Array(cap * 3),
      cerca: esp.cerca.map(([g, m], k) => hacer(g, m, true, k === 0)),
      medio: esp.medio.map(([g, m], k) => hacer(g, m, this.d.sombraMedio, k === 0)),
      lejos: [hacer(esp.impostor.geo, esp.impostor.mat, false, false)]
    };
  }
  _borrarMallas(est) { for (const im of [...est.cerca, ...est.medio, ...est.lejos]) { this.grupo.remove(im); im.dispose(); } }

  // Reparte cada árbol en su nivel de detalle (y quita los que no se ven)
  _repartir(camara) {
    if (!camara) return;
    this.mProy.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.mProy);
    const pl = this.frustum.planes, cp = camara.position;
    const d1 = this.d.cerca * this.d.cerca, d2 = this.d.medio * this.d.medio, d3 = this.d.max * this.d.max;
    // Hasta dónde llega la sombra de un árbol, en radios suyos, y el centro de lo que ocupan él y ella
    const s = this.sol.value, ls = Math.min(5, 2 * Math.hypot(s.x, s.z) / Math.max(0.05, s.y)), hs = Math.hypot(s.x, s.z) || 1, sx = s.x / hs * ls * 0.5, sz = s.z / hs * ls * 0.5;
    for (const est of this.listas.values()) {
      let nc = 0, nm = 0, nl = 0;
      const mc = est.cerca.map(im => im.instanceMatrix.array), mm = est.medio.map(im => im.instanceMatrix.array), ml = est.lejos[0].instanceMatrix.array;
      const cc = est.cerca.map(im => im.instanceColor.array), cm = est.medio.map(im => im.instanceColor.array), cl = est.lejos[0].instanceColor.array;
      for (let i = 0; i < est.n; i++) {
        const x = est.esf[i * 4], y = est.esf[i * 4 + 1], z = est.esf[i * 4 + 2], r = est.esf[i * 4 + 3];
        let fuera = false;
        for (let k = 0; k < 6; k++) { const p = pl[k]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) { fuera = true; break; } }
        const dx = x - cp.x, dy = y - cp.y, dz = z - cp.z, d = dx * dx + dy * dy + dz * dz;
        // Un árbol cercano fuera de cuadro se dibuja igual si su sombra puede entrar en él: si no, aparecería y desaparecería al girar
        if (fuera && d < d1) {
          const mx = x - sx * r, mz = z - sz * r, rs = r * (1 + ls * 0.5);
          fuera = false;
          for (let k = 0; k < 6; k++) { const p = pl[k]; if (p.normal.x * mx + p.normal.y * y + p.normal.z * mz + p.constant < -rs) { fuera = true; break; } }
        }
        if (fuera || (est.fondo[i] && !(this.borde.value.y > 0))) continue; // sin sierra a la vista, sus árboles no flotan
        const m = est.mat.subarray(i * 16, i * 16 + 16), c = est.col.subarray(i * 3, i * 3 + 3);
        if (d < d1) { for (let k = 0; k < mc.length; k++) { mc[k].set(m, nc * 16); cc[k].set(c, nc * 3); } nc++; }
        else if (d < d2 && !est.fondo[i]) { for (let k = 0; k < mm.length; k++) { mm[k].set(m, nm * 16); cm[k].set(c, nm * 3); } nm++; }
        else if (d < d3) { ml.set(m, nl * 16); cl.set(c, nl * 3); nl++; }
      }
      const fijar = (lista, n) => { for (const im of lista) { im.count = n; for (const [a, w] of [[im.instanceMatrix, 16], [im.instanceColor, 3]]) { a.clearUpdateRanges(); if (n) a.addUpdateRange(0, n * w); a.needsUpdate = n > 0; } } };
      fijar(est.cerca, nc); fijar(est.medio, nm); fijar(est.lejos, nl);
    }
  }

  // Para una imagen suelta (capturas): los árboles de esta cámara, ya, sin esperar al reparto de cada 0,1 s
  async alDia(camara) {
    this._ultimaCamara = camara;
    const obra = (async () => { await this._obra; for (let k = 0; k < 4 && this.sucio; k++) await (this._obra = this._reconstruir()); })();
    await Promise.race([obra, new Promise(r => setTimeout(r, 5000))]); // un modelo que no llega no bloquea la captura
    this._repartir(camara);
  }

  actualizar(camara, dt) {
    this.viento.value += dt;
    this._ultimaCamara = camara;
    if (this.sucio) { this._obra = this._reconstruir(); return; }
    if (this._sombraSucia && performance.now() - (this._tSombra || -1e9) > 400) this._pintarSombras(); // en el editor, arrastrar un árbol no la rehace a cada paso
    this.t += dt;
    if (this.t < 0.1) return;
    this.t = 0;
    this._repartir(camara);
  }

  // Cuántos árboles hay y cuántos se dibujan en cada nivel (para depurar)
  resumen() {
    const r = { especies: this.listas.size, arboles: 0, cerca: 0, medio: 0, lejos: 0 };
    for (const e of this.listas.values()) { r.arboles += e.n; r.cerca += e.cerca[0].count; r.medio += e.medio[0].count; r.lejos += e.lejos[0].count; }
    return r;
  }
}
