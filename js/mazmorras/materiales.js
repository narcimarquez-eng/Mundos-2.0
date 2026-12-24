// Materiales de la mazmorra. La luz ya viene calculada (js/mazmorras/luz.js) en una textura o en cada vértice, con la
// dirección de la que llega para que el relieve de la piedra responda. Solo el farol del jugador se calcula al dibujar.
import * as THREE from 'three';
import { ESCALA_LUZ } from './luz.js';
import { relievesTesoro } from './tesoro.js';

const cache = new Map();
function foto(carpeta, cual, color) {
  const k = carpeta + '/' + cual; if (cache.has(k)) return cache.get(k);
  let t; const lista = new Promise(f => { t = new THREE.TextureLoader().load(`assets/texturas/pbr/${k}.jpg`, f, undefined, f); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.userData.lista = lista; cache.set(k, t); return t;
}

const VERT = /* glsl */`
attribute vec2 uvLuz;
#ifdef MUEBLES
attribute float aMat; varying float vMat;
#endif
#ifdef LUZ_VERTICE
attribute vec3 aLuz; attribute vec3 aDir; attribute vec4 aTinte;
varying vec3 vLuz; varying vec3 vDir; varying vec4 vTinte;
#endif
varying vec2 vUv; varying vec2 vUvLuz; varying vec3 vP; varying vec3 vN; varying float vZ;
uniform float uMetros; uniform vec3 uOrigen;
void main() {
  vUv = uv / uMetros; vUvLuz = uvLuz;
  #ifdef MUEBLES
  vMat = aMat;
  #endif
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
#ifdef MUEBLES
varying float vMat; uniform sampler2D uMadera, uMetal, uMaderaN, uMetalN;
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
  #ifdef MUEBLES
    // madera y metal: la foto da las vetas y el desgaste; el color de cada pieza la tiñe. Las dos se leen siempre (las
    // derivadas dentro de un «if» no valen), pero los muebles ocupan poca pantalla
    float girada = step(9.5, vMat), mt = vMat - girada * 10.0, esMad = step(abs(mt - 1.0), 0.4), esMet = step(abs(mt - 2.0), 0.4), esHueso = step(abs(mt - 4.0), 0.4);
    vec3 cm = texture2D(uMadera, vUv * 1.15).rgb, ch = texture2D(uMetal, vUv * 1.6).rgb; const vec3 GR = vec3(0.3, 0.59, 0.11);
    float gm = dot(cm, GR) / 0.049, gh = dot(ch, GR) / 0.065;
    base = mix(base, vec3(0.22 + 0.8 * gm) * mix(vec3(1.0), cm / (dot(cm, GR) + 0.004) * vec3(0.44, 1.0, 1.5), 0.25), esMad);
    base = mix(base, vec3(0.35 + 0.65 * gh) * mix(vec3(1.0), ch / (dot(ch, GR) + 0.004) * vec3(0.7, 1.0, 1.4), 0.4), esMet);
    base *= mix(1.0, 0.45 + 0.6 * dot(texture2D(uMetal, vUv * 0.55).rgb, GR) / 0.065, step(abs(mt - 3.0), 0.4)); // tela gastada
    // hueso: marfil tostado con manchas de tierra; los huecos (cuencas, entre costillas) se quedan pardos y oscuros
    float mugre = dot(texture2D(uMetal, vUv * 0.7).rgb, GR) / 0.065, hueco = vTinte.a * vTinte.a * (3.0 - 2.0 * vTinte.a);
    base = mix(base, mix(vec3(0.17, 0.12, 0.085), vec3(1.0), hueco) * mix(vec3(0.62, 0.52, 0.42), vec3(1.08), smoothstep(0.35, 1.25, mugre + hueco * 0.35)) * (0.9 + 0.12 * gh), esHueso);
    #ifdef RELIEVE
    vec3 rm = texture2D(uMaderaN, vUv * 1.15).xyz * 2.0 - 1.0, rh = texture2D(uMetalN, vUv * 1.6).xyz * 2.0 - 1.0;
    vec3 r = mix(mix(vec3(0.0, 0.0, 1.0), rm, esMad), rh, esMet); r.xy = mix(r.xy, r.yx, girada);
    vec3 T = abs(G.y) > 0.7 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(G.z, 0.0, -G.x)), B = cross(G, T);
    N = normalize(G * r.z + (T * r.x + B * r.y) * 1.3);
    #endif
  #endif
  vec3 V = normalize(uOjo - vP), luz, D;
  #ifdef LUZ_VERTICE
    luz = vLuz; D = vDir; base *= vTinte.rgb;
    #ifdef MUEBLES
    brillo = max(brillo, mix(vTinte.a, 0.16 * vTinte.a, esHueso)); luz *= mix(1.0, 0.45 + 0.55 * hueco, esHueso);
    #else
    brillo = max(brillo, vTinte.a);
    #endif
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

// Metal de los tesoros. La luz horneada dice cuánta llega y desde dónde; el reflejo se inventa con ella: un foco fuerte hacia
// las llamas, la sala en penumbra alrededor y zonas claras y oscuras que cambian con cada inclinación, como en el metal pulido.
const FRAG_ORO = /* glsl */`
precision highp float; uniform sampler2D uCuno, uLecho; uniform vec3 uNiebla, uOjo, uFarolPos, uFarolColor; uniform float uDensidad, uTiempo, uFarolAlcance;
varying vec2 vUv; varying vec3 vP, vN, vLuz, vDir; varying vec4 vTinte; varying float vZ, vMat;
#include <common>
#include <dithering_pars_fragment>
float h3(vec3 p) { return fract(sin(dot(p, vec3(41.3, 289.1, 73.7))) * 43758.5); }
float r3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  vec3 G = normalize(vN), N = G, F0 = vTinte.rgb; float sombra = vTinte.a, lecho = step(abs(vMat - 1.0), 0.4), joya = step(abs(vMat - 3.0), 0.4), cuno = step(abs(vMat - 4.0), 0.4);
  vec4 a = texture2D(uLecho, vUv), b = texture2D(uCuno, vUv), t = mix(vec4(0.5, 0.5, 1.0, 1.0), mix(b, a, lecho), max(lecho, cuno));
  // ejes del dibujo sobre la pieza, sacados de cómo cambia en pantalla
  vec3 px = dFdx(vP), py = dFdy(vP); vec2 ux = dFdx(vUv), uy = dFdy(vUv); vec3 T = px * uy.y - py * ux.y, B = py * ux.x - px * uy.x; float s = ux.x * uy.y - ux.y * uy.x, m = max(dot(T, T), dot(B, B)), lejos = smoothstep(9.0, 2.0, vZ);
  vec2 r = (t.xy * 2.0 - 1.0) * (0.35 + 0.65 * lejos); if (m > 1e-16) { float k = sign(s) / sqrt(m); T *= k; B *= k; N = normalize(G * sqrt(max(0.06, 1.0 - dot(r, r))) + (T - G * dot(T, G)) * r.x + (B - G * dot(B, G)) * r.y); }
  sombra *= t.b; F0 *= mix(1.0, 0.72 + 0.36 * t.a, lecho);
  vec3 V = normalize(uOjo - vP), R = reflect(-V, N); float j = length(vDir); vec3 L = vDir / max(j, 0.001); float q = max(dot(R, L), 0.0), nv = max(dot(N, V), 0.0);
  float te = uTiempo * 7.0 + dot(floor(vP.xz / 9.0), vec2(2.7, 4.1)); vec3 luz = vLuz * (1.0 + 0.045 * (sin(te) + sin(te * 1.73 + 1.3) * 0.7));
  float sala = r3(R * 2.6 + 4.0) * 0.65 + r3(R * 6.0) * 0.35; // lo que refleja: rincones claros y oscuros
  vec3 env = luz * (0.14 + 1.5 * smoothstep(0.32, 0.7, sala) * (0.6 + 0.4 * R.y) + 0.9 * q * q + 3.4 * pow(q, 12.0) + 20.0 * pow(q, 160.0) * j);
  vec3 F = uFarolPos - vP; float df = length(F); F /= df; float af = max(0.0, 1.0 - pow(df / uFarolAlcance, 4.0)); af = af * af / (1.0 + df * df * 0.18); float rf = max(dot(R, F), 0.0);
  env += uFarolColor * af * (0.12 * max(dot(N, F), 0.0) + 0.4 * pow(rf, 5.0) + 4.5 * pow(rf, 120.0));
  vec3 fres = F0 + (1.0 - F0) * pow(1.0 - nv, 5.0) * 0.6, col = fres * mix(env, vec3(dot(env, vec3(0.4, 0.45, 0.15))) * vec3(1.1, 1.0, 0.82), 0.3) * sombra; // la luz de las llamas ya es naranja: sin esto la plata parecería cobre
  // gema: el color sale de dentro, a destellos según la talla, y encima el reflejo de la cara
  float dentro = pow(r3(refract(-V, N, 0.6) * 5.0 + G * 3.0), 2.0); vec3 g = F0 * (luz + uFarolColor * af * 0.5) * (0.25 + 4.5 * dentro) + env * (0.05 + 0.7 * pow(1.0 - nv, 4.0)); col = mix(col, g, joya);
  gl_FragColor = vec4(mix(uNiebla, col, exp(-uDensidad * uDensidad * vZ * vZ)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
}`;
let relieves = null;
function texturasTesoro() {
  if (relieves) return relieves; const { lado, cuno, lecho } = relievesTesoro(), t = (d, repite) => { const x = new THREE.DataTexture(d, lado, lado); x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.anisotropy = 4; if (repite) x.wrapS = x.wrapT = THREE.RepeatWrapping; x.needsUpdate = true; return x; };
  return (relieves = { cuno: t(cuno), lecho: t(lecho, true) });
}

export class Materiales {
  constructor(estilo, { relieve = true } = {}) {
    this.estilo = estilo; this.relieve = relieve; this.lista = []; this.fotos = new Set();
    const v3 = a => new THREE.Vector3(...a);
    this.comunes = { uLuz: { value: null }, uDir: { value: null }, uNiebla: { value: v3(estilo.niebla) }, uDensidad: { value: estilo.densidad }, uTiempo: { value: 0 }, uOrigen: { value: new THREE.Vector3() }, uOjo: { value: new THREE.Vector3() },
      uFarolPos: { value: new THREE.Vector3(0, -999, 0) }, uFarolColor: { value: new THREE.Vector3(1.5, 1.02, 0.62) }, uFarolAlcance: { value: 11 } };
    this.porClase = {};
    for (const c of ['sala', 'pasillo']) { const s = estilo.superficies[c]; this.porClase[c] = { suelo: this.crear(s.suelo, { brillo: 0.12 }), pared: this.crear(s.pared), techo: this.crear(s.techo, { sinRelieve: true }) }; }
    this.piedra = this.crear(estilo.piedra, { vertice: true });
    this.pintado = this.crear(null, { vertice: true, muebles: true });
    this.haces = null;
  }
  crear(sup, o = {}) {
    const [carpeta, metros, tinte, gris] = sup || [null, 1, [1, 1, 1], 0], def = { DITHERING: '' };
    if (carpeta) def.FOTO = ''; if (carpeta && this.relieve && !o.sinRelieve) def.RELIEVE = ''; if (o.vertice) def.LUZ_VERTICE = ''; if (o.muebles) { def.MUEBLES = ''; if (this.relieve) def.RELIEVE = ''; }
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: def, uniforms: { ...this.comunes, uMetros: { value: metros }, uTinte: { value: new THREE.Vector3(...tinte) }, uGris: { value: gris }, uBrillo: { value: o.brillo ?? 0.04 },
      uFoto: { value: carpeta ? this._foto(carpeta, 'diff', true) : null }, uRelieve: { value: carpeta && def.RELIEVE !== undefined ? this._foto(carpeta, 'nor', false) : null } } });
    if (o.muebles) { const u = m.uniforms; u.uMadera = { value: this._foto('dark_wood', 'diff', true) }; u.uMetal = { value: this._foto('rust_coarse_01', 'diff', true) }; if (this.relieve) { u.uMaderaN = { value: this._foto('dark_wood', 'nor', false) }; u.uMetalN = { value: this._foto('rust_coarse_01', 'nor', false) }; } }
    m.name = 'mazmorra-' + (carpeta || 'pintado'); this.lista.push(m); return m;
  }
  // Se crea solo si la mazmorra tiene tesoros
  get oro() {
    if (this._oro) return this._oro; const { cuno, lecho } = texturasTesoro(); this.fotos.add(cuno).add(lecho);
    this._oro = new THREE.ShaderMaterial({ name: 'mazmorra-oro', vertexShader: VERT, fragmentShader: FRAG_ORO, defines: { DITHERING: '', MUEBLES: '', LUZ_VERTICE: '' }, uniforms: { ...this.comunes, uMetros: { value: 1 }, uCuno: { value: cuno }, uLecho: { value: lecho } } }); this.lista.push(this._oro); return this._oro;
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
    sitio.set([l.x, l.y + (l.llama ? 0.05 : 0), l.z, l.tono === 'abismo' ? 0 : l.halo ?? Math.max(0.5, l.llama * 4.2)], k * 4); color.set([...l.color, 1], k * 4); k++;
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

// Destellos del oro: estrellas de luz que se encienden un instante. `puntos`: [[x, y, z], …]. Un solo dibujo
export function crearDestellos(puntos, comunes) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aSitio', new THREE.InstancedBufferAttribute(new Float32Array(puntos.flat()), 3)); g.instanceCount = puntos.length;
  const m = new THREE.ShaderMaterial({ name: 'mazmorra-destellos', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...comunes },
    vertexShader: `attribute vec3 aSitio; varying vec2 vUv; varying float vA; uniform float uTiempo;
void main() { vUv = uv * 2.0 - 1.0; float f = fract(sin(dot(aSitio, vec3(12.9, 78.2, 37.7))) * 43758.5); vec4 c = modelViewMatrix * vec4(aSitio, 1.0); vec3 d = normalize((modelMatrix * vec4(aSitio, 1.0)).xyz - cameraPosition);
vA = pow(max(0.0, sin(uTiempo * (0.9 + f) + f * 40.0 + dot(d, vec3(17.0, 23.0, 19.0)))), 14.0) * smoothstep(16.0, 5.0, -c.z); c.xy += position.xy * (0.07 + 0.07 * f) * (0.5 + 0.5 * vA); c.z += 0.03; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vA;
void main() { vec2 p = abs(vUv); float r = length(vUv), e = max(0.0, 1.0 - r); float s = e * e * (0.018 / (p.x + 0.018) * max(0.0, 1.0 - p.y) + 0.018 / (p.y + 0.018) * max(0.0, 1.0 - p.x)) + 0.9 * pow(e, 9.0); gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * s * vA * 1.5, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  g.boundingSphere = new THREE.Sphere(); const caja = new THREE.Box3().setFromPoints(puntos.map(p => new THREE.Vector3(...p))); caja.getBoundingSphere(g.boundingSphere); g.boundingSphere.radius += 0.2;
  const malla = new THREE.Mesh(g, m); malla.renderOrder = 6; malla.name = 'mazmorra-destellos'; return malla;
}

// Haces de luz que bajan de las vidrieras: { x, y, z, dx, dy, dz (hacia dónde caen), ancho, alto, largo, color }. Un solo dibujo
export function crearHaces(lista, comunes) {
  const pos = [], uv = [], col = [], idx = [];
  for (const h of lista) {
    const l = Math.hypot(h.dx, h.dz) || 1, lx = -h.dz / l, lz = h.dx / l; // a lo ancho de la ventana
    const plano = (a, b) => { const n = pos.length / 3; for (const [p, v] of [[a, 0], [b, 1]]) for (const u of [0, 1]) { pos.push(p[0] + h.dx * h.largo * u, p[1] + h.dy * h.largo * u, p[2] + h.dz * h.largo * u); uv.push(u, v); col.push(...h.color); } idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); };
    for (const k of [-0.55, 0, 0.55]) plano([h.x + lx * h.ancho * k, h.y, h.z + lz * h.ancho * k], [h.x + lx * h.ancho * k, h.y + h.alto, h.z + lz * h.ancho * k]);
    for (const k of [0.3, 0.7]) plano([h.x - lx * h.ancho, h.y + h.alto * k, h.z - lz * h.ancho], [h.x + lx * h.ancho, h.y + h.alto * k, h.z + lz * h.ancho]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...comunes },
    vertexShader: 'attribute vec3 aColor; varying vec2 vUv; varying vec3 vC; varying float vZ; void main(){ vUv = uv; vC = aColor; vec4 v = modelViewMatrix * vec4(position, 1.0); vZ = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vC; varying float vZ; uniform float uTiempo, uDensidad;
void main(){ float b = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y), l = smoothstep(0.0, 0.06, vUv.x) * pow(1.0 - vUv.x, 1.3);
float p = 0.75 + 0.25 * sin(vUv.x * 9.0 - uTiempo * 0.35 + vUv.y * 5.0) * sin(vUv.y * 11.0 + uTiempo * 0.21);
gl_FragColor = vec4(vC * b * l * p * exp(-uDensidad * uDensidad * vZ * vZ) * smoothstep(0.5, 4.0, vZ), 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const malla = new THREE.Mesh(g, m); malla.renderOrder = 4; malla.name = 'mazmorra-haces'; return malla;
}
