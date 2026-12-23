// Materiales de la mazmorra. La luz ya viene calculada (js/mazmorras/luz.js) en una textura o en cada vértice, con la
// dirección de la que llega para que el relieve de la piedra responda. Solo el farol del jugador se calcula al dibujar.
import * as THREE from 'three';
import { ESCALA_LUZ } from './luz.js';

const cache = new Map();
function foto(carpeta, cual, color) {
  const k = carpeta + '/' + cual; if (cache.has(k)) return cache.get(k);
  let t; const lista = new Promise(f => { t = new THREE.TextureLoader().load(`assets/texturas/pbr/${k}.jpg`, f, undefined, f); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.userData.lista = lista; cache.set(k, t); return t;
}

const VERT = /* glsl */`
attribute vec2 uvLuz;
#ifdef LUZ_VERTICE
attribute vec3 aLuz; attribute vec3 aDir; attribute vec4 aTinte;
varying vec3 vLuz; varying vec3 vDir; varying vec4 vTinte;
#endif
varying vec2 vUv; varying vec2 vUvLuz; varying vec3 vP; varying vec3 vN; varying float vZ;
uniform float uMetros; uniform vec3 uOrigen;
void main() {
  vUv = uv / uMetros; vUvLuz = uvLuz;
  #ifdef LUZ_VERTICE
  vLuz = aLuz; vDir = aDir; vTinte = aTinte;
  #endif
  vec4 p = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal;
  vP = p.xyz - uOrigen;
  vec4 v = viewMatrix * p; vZ = -v.z;
  gl_Position = projectionMatrix * v;
}`;
const FRAG = /* glsl */`
precision highp float;
uniform sampler2D uFoto, uRelieve, uLuz, uDir;
uniform vec3 uTinte, uNiebla, uOjo, uFarolPos, uFarolColor;
uniform float uGris, uDensidad, uTiempo, uBrillo, uFarolAlcance;
varying vec2 vUv; varying vec2 vUvLuz; varying vec3 vP; varying vec3 vN; varying float vZ;
#ifdef LUZ_VERTICE
varying vec3 vLuz; varying vec3 vDir; varying vec4 vTinte;
#endif
#include <common>
#include <dithering_pars_fragment>
void main() {
  vec3 G = normalize(vN), N = G, base = vec3(1.0); float brillo = uBrillo;
  #ifdef FOTO
    vec3 c = texture2D(uFoto, vUv).rgb; float g = dot(c, vec3(0.3, 0.59, 0.11));
    float mancha = texture2D(uFoto, vUv * 0.13 + 0.37).g; // rompe la repetición
    base = mix(c, vec3(g), uGris) * uTinte * (0.7 + 0.75 * mancha);
    #ifdef RELIEVE
    vec3 r = texture2D(uRelieve, vUv).xyz * 2.0 - 1.0;
    vec3 T = abs(G.y) > 0.7 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(G.z, 0.0, -G.x)), B = cross(G, T);
    N = normalize(G * r.z + (T * r.x + B * r.y) * 1.25);
    #endif
    brillo += g * 0.35;
  #endif
  vec3 V = normalize(uOjo - vP), luz, D;
  #ifdef LUZ_VERTICE
    luz = vLuz; D = vDir; base *= vTinte.rgb; brillo = max(brillo, vTinte.a);
  #else
    vec3 l = texture2D(uLuz, vUvLuz).rgb; luz = l * l * ${ESCALA_LUZ.toFixed(1)}; D = texture2D(uDir, vUvLuz).rgb * 2.0 - 1.0;
  #endif
  // las llamas tiemblan: cada zona a su ritmo
  float t = uTiempo * 7.0 + dot(floor(vP.xz / 9.0), vec2(2.7, 4.1));
  luz *= 1.0 + 0.045 * (sin(t) + sin(t * 1.73 + 1.3) * 0.7);
  float junta = length(D); vec3 L = D / max(junta, 0.001);
  float cerca = max(dot(G, L), 0.0), rel = max(dot(N, L), 0.0);
  vec3 dif = luz * mix(1.0, min((rel + 0.18) / (cerca + 0.18), 2.4), min(junta * 1.15, 1.0));
  vec3 H = normalize(L + V); float esp = pow(max(dot(N, H), 0.0), 28.0) * junta;
  vec3 col = base * dif + luz * esp * brillo * mix(vec3(0.28), base, step(0.8, brillo));
  // farol del jugador
  vec3 F = uFarolPos - vP; float df = length(F); F /= df;
  float af = max(0.0, 1.0 - pow(df / uFarolAlcance, 4.0)); af = af * af / (1.0 + df * df * 0.18);
  col += uFarolColor * af * (base * max(dot(N, F), 0.0) + pow(max(dot(N, normalize(F + V)), 0.0), 24.0) * brillo * 0.25);
  #ifdef LUZ_VERTICE
    if (vTinte.a > 1.5) col = vTinte.rgb * vTinte.a * (0.85 + 0.15 * sin(t * 1.4)); // brasas y llamas
  #endif
  float n = exp(-uDensidad * uDensidad * vZ * vZ);
  gl_FragColor = vec4(mix(uNiebla, col, n), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
}`;

export class Materiales {
  constructor(estilo, { relieve = true } = {}) {
    this.estilo = estilo; this.relieve = relieve; this.lista = []; this.fotos = new Set();
    const v3 = a => new THREE.Vector3(...a);
    this.comunes = { uLuz: { value: null }, uDir: { value: null }, uNiebla: { value: v3(estilo.niebla) }, uDensidad: { value: estilo.densidad }, uTiempo: { value: 0 }, uOrigen: { value: new THREE.Vector3() }, uOjo: { value: new THREE.Vector3() },
      uFarolPos: { value: new THREE.Vector3(0, -999, 0) }, uFarolColor: { value: new THREE.Vector3(1.5, 1.02, 0.62) }, uFarolAlcance: { value: 11 } };
    this.porClase = {};
    for (const c of ['sala', 'pasillo']) { const s = estilo.superficies[c]; this.porClase[c] = { suelo: this.crear(s.suelo, { brillo: 0.12 }), pared: this.crear(s.pared), techo: this.crear(s.techo, { sinRelieve: true }) }; }
    this.piedra = this.crear(estilo.piedra, { vertice: true });
    this.pintado = this.crear(null, { vertice: true });
  }
  crear(sup, o = {}) {
    const [carpeta, metros, tinte, gris] = sup || [null, 1, [1, 1, 1], 0], def = { DITHERING: '' };
    if (carpeta) def.FOTO = ''; if (carpeta && this.relieve && !o.sinRelieve) def.RELIEVE = ''; if (o.vertice) def.LUZ_VERTICE = '';
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: def, uniforms: { ...this.comunes, uMetros: { value: metros }, uTinte: { value: new THREE.Vector3(...tinte) }, uGris: { value: gris }, uBrillo: { value: o.brillo ?? 0.04 },
      uFoto: { value: carpeta ? this._foto(carpeta, 'diff', true) : null }, uRelieve: { value: def.RELIEVE !== undefined ? this._foto(carpeta, 'nor', false) : null } } });
    m.name = 'mazmorra-' + (carpeta || 'pintado'); this.lista.push(m); return m;
  }
  _foto(...a) { const t = foto(...a); this.fotos.add(t); return t; }
  listas() { return Promise.all([...this.fotos].map(t => t.userData.lista)); }
  soltar() { for (const m of this.lista) m.dispose(); }
}

// Llamas y halos: un cuadro por luz, todos en un solo dibujo
export function crearLlamas(luces, comunes) {
  const n = luces.length * 2, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const sitio = new Float32Array(n * 4), color = new Float32Array(n * 4); let k = 0;
  for (const l of luces) {
    if (l.llama > 0) { sitio.set([l.x, l.y - 0.1, l.z, l.llama], k * 4); color.set([...l.color, 0], k * 4); k++; }
    sitio.set([l.x, l.y + (l.llama ? 0.05 : 0), l.z, l.tono === 'abismo' ? 0 : Math.max(0.5, l.llama * 4.2)], k * 4); color.set([...l.color, 1], k * 4); k++;
  }
  g.instanceCount = k; g.setAttribute('aSitio', new THREE.InstancedBufferAttribute(sitio, 4)); g.setAttribute('aColor', new THREE.InstancedBufferAttribute(color, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...comunes },
    vertexShader: /* glsl */`
attribute vec4 aSitio, aColor; varying vec2 vUv; varying vec4 vC; varying float vZ, vF;
void main() {
  vUv = uv; vC = aColor; vF = dot(aSitio.xz, vec2(3.1, 5.7));
  vec4 c = modelViewMatrix * vec4(aSitio.xyz, 1.0); vec2 q = position.xy;
  if (aColor.w < 0.5) { vec4 a = modelViewMatrix * vec4(aSitio.xyz + vec3(0.0, (q.y + 0.42) * aSitio.w * 1.5, 0.0), 1.0); c = a; c.x += q.x * aSitio.w * 0.85; }
  else { c.xy += q * aSitio.w; c.z += 0.25; }
  vZ = -c.z; gl_Position = projectionMatrix * c;
}`,
    fragmentShader: /* glsl */`
precision highp float; uniform float uTiempo, uDensidad; varying vec2 vUv; varying vec4 vC; varying float vZ, vF;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec3 c; float n = exp(-uDensidad * uDensidad * vZ * vZ);
  if (vC.w < 0.5) {
    float y = vUv.y, t = uTiempo * 2.6 + vF, a = r(vec2(vUv.x * 5.0 + vF, y * 3.5 - t)) * 0.65 + r(vec2(vUv.x * 11.0 - vF, y * 7.0 - t * 1.8)) * 0.35;
    float x = (vUv.x - 0.5) * 2.0 + (a - 0.5) * y * 1.1, w = 0.62 * sqrt(max(0.0, y * 4.0)) * (1.0 - y); w = min(w, 0.55);
    float f = smoothstep(w, w * 0.15, abs(x)) * smoothstep(0.0, 0.08, y) * smoothstep(1.02, 0.45, y + a * 0.35);
    c = mix(vC.rgb, mix(vC.rgb, vec3(1.0, 0.95, 0.8), 0.75), smoothstep(0.35, 0.95, f)) * f * 2.6;
  } else { float d = length(vUv - 0.5) * 2.0, f = max(0.0, 1.0 - d); c = vC.rgb * f * f * f * (0.34 + 0.04 * sin(uTiempo * 9.0 + vF)); }
  gl_FragColor = vec4(c * n, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const malla = new THREE.Mesh(g, m); malla.frustumCulled = false; malla.renderOrder = 5; malla.name = 'mazmorra-llamas'; return malla;
}
