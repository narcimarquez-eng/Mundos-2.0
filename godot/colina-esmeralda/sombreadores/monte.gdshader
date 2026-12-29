shader_type spatial;
#include "comun.gdshaderinc"
uniform vec3 bajo : source_color; uniform vec3 alto : source_color; uniform float cota = 30.0;
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = NORMAL; }
void fragment() { float n = nube(wp.xy * 0.13 + wp.z * 0.07); float k = smoothstep(0.25, 0.75, wp.y / cota + (n - 0.5) * 0.7 - wn.y * 0.25 + 0.1); ALBEDO = S(mix(L(bajo, OUTPUT_IS_SRGB), L(alto, OUTPUT_IS_SRGB), k) * mix(0.75, 1.2, nube(wp.xy * 0.5)), OUTPUT_IS_SRGB); ROUGHNESS = 1.0; SPECULAR = 0.0; }
