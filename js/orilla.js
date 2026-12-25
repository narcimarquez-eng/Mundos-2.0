// La orilla del mar, común al agua clásica (js/agua.js) y al mar oceánico (js/mar-oceanico.js): mapa de hondura sacado
// del terreno y olas pequeñas que rompen y corren hacia la arena. La arena mojada la pinta materialTerreno (js/suelos.js).
// Todo es visual: el nivel del agua para la física sigue siendo plano.
import * as THREE from 'three';

// Hondura (nivel − terreno) en cada punto de la rejilla del relieve, para leerla por píxel: la malla del agua es mucho más basta
export function texturaHondura(esc) {
  const t = esc.terreno, r = t.res, nivel = t.agua.nivel || 0, al = t.alturas, datos = new Uint16Array(r * r);
  for (let k = 0; k < r * r; k++) datos[k] = THREE.DataUtils.toHalfFloat(THREE.MathUtils.clamp(nivel - al[k], -60, 200));
  const tex = new THREE.DataTexture(datos, r, r, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
export function texturaHonda() { // una sola casilla de 60 m: mientras no haya mapa
  const t = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(60)]), 1, 1, THREE.RedFormat, THREE.HalfFloatType);
  t.needsUpdate = true;
  return t;
}
export function uniformesFondo() {
  return { uFondo: { value: texturaHonda() }, uFondoRect: { value: new THREE.Vector4(-100, -100, 200, 1) }, uFondoFuera: { value: new THREE.Vector2(60, 250) } };
}
// Pone el mapa de este escenario en los uniformes (y suelta el anterior)
export function ponerFondo(u, esc) {
  const t = esc.terreno, viejo = u.uFondo.value;
  if (!t.alturas || !t.res) return;
  u.uFondo.value = texturaHondura(esc);
  if (viejo) viejo.dispose();
  u.uFondoRect.value.set(-t.tam / 2, -t.tam / 2, t.tam, (t.res - 1) / t.res);
  u.uFondoFuera.value.set(60, Math.max(120, t.tam * 0.25)); // fuera del terreno, mar abierto (el borde manda hasta esa distancia)
}

export const GLSL_FONDO = /* glsl */`
uniform sampler2D uFondo;
uniform vec4 uFondoRect;   // x0, z0, tamaño, (res-1)/res
uniform vec2 uFondoFuera;  // hondura fuera del terreno, metros de transición
float honduraEn(vec2 xz) {
  vec2 uv = (xz - uFondoRect.xy) / uFondoRect.z;
  vec2 uvt = uv * uFondoRect.w + 0.5 * (1.0 - uFondoRect.w);
  float h = texture2D(uFondo, clamp(uvt, 0.0, 1.0)).r;
  vec2 fuera = max(max(-uv, uv - 1.0), 0.0) * uFondoRect.z;
  float d = max(fuera.x, fuera.y);
  return d > 0.0 ? mix(h, max(h, uFondoFuera.x), smoothstep(0.0, uFondoFuera.y, d)) : h;
}
`;

// Olas de playa. La fase avanza con los metros que faltan hasta la arena (hondura / pendiente del fondo): las crestas salen
// paralelas a la costa y corren hacia ella. Donde el fondo cae a pico (un acantilado, un muelle) no hay rompiente.
export const GLSL_OLAS = /* glsl */`
float ruidoPl(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
  float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float faseOrilla(vec2 xz, float t) { return t * 0.16 + ruidoPl(xz * 0.055) * 1.7; }
// Lo que sube y baja el agua en la arena (m), al compás de las olas que llegan
float vaivenOrilla(vec2 xz, float t) { return 0.05 * sin(6.2832 * (faseOrilla(xz, t) + 0.8)); }
// x: espuma (0–1); y: lomo de la ola (0–1), justo mar adentro del frente
vec2 olasPlaya(vec2 xz, float h, float t) {
  if (h > 2.4 || h < -0.3) return vec2(0.0);
  const float e = 2.0;
  vec2 g = vec2(honduraEn(xz + vec2(e, 0.0)) - honduraEn(xz - vec2(e, 0.0)), honduraEn(xz + vec2(0.0, e)) - honduraEn(xz - vec2(0.0, e))) / (2.0 * e);
  float pend = length(g), d = max(h, 0.0) / max(pend, 0.05);
  float cerca = (1.0 - smoothstep(6.0, 11.0, d)) * (1.0 - smoothstep(0.35, 0.8, pend));
  if (cerca < 0.01) return vec2(0.0);
  float f = d / 4.8 + faseOrilla(xz, t) + (ruidoPl(xz * 0.42) - 0.5) * 0.16, n = floor(f), q = f - n; // q: 0 en el frente, crece mar adentro
  float fuerza = smoothstep(0.22, 0.6, ruidoPl(xz * 0.05 + n * 17.3)); // cada ola rompe en unos tramos y en otros no
  float frente = exp(-q * 11.0);
  // el encaje que queda detrás: filamentos entre burbujas, que se deshacen
  float w = ruidoPl(xz * 0.8 + t * 0.05), enc = 1.0 - abs(ruidoPl(xz * 1.9 + w * 2.2) * 2.0 - 1.0);
  float encaje = smoothstep(0.62, 0.95, enc) * exp(-q * 2.4) + smoothstep(0.8, 1.0, enc) * 0.35 * exp(-d * 0.45);
  float rota = 0.55 + 0.45 * smoothstep(0.25, 0.6, ruidoPl(xz * 3.1 - t * 0.2));
  float rompe = mix(1.0, 0.35, smoothstep(3.0, 8.0, d));
  float filo = smoothstep(0.0, clamp(fwidth(f) * 1.8, 0.03, 0.3), q); // sin dientes de sierra en el borde de la ola
  return vec2(clamp((frente * rota + encaje * 0.62) * filo * fuerza * rompe * cerca, 0.0, 1.0), exp(-pow((q - 0.12) / 0.13, 2.0)) * fuerza * cerca);
}
`;
