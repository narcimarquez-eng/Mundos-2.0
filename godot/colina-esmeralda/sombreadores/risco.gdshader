shader_type spatial;
#include "comun.gdshaderinc"
// Acantilado de estratos: capas horizontales, cima de prado, senda pisada, arena y franja mojada junto al mar.
// COLOR: r oclusión, g senda, b arena.
uniform sampler2D roca : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D roca2 : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D roca_n : filter_linear_mipmap_anisotropic;
uniform sampler2D camino : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D prado_tx : source_color, filter_linear, repeat_disable;
uniform sampler2D musgo : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D vetas : filter_linear_mipmap;
uniform float lejos = 0.0;
varying vec3 wp; varying vec3 wn;
float veta_(vec2 p) { return texture(vetas, p / 32.0).r; }
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(MODEL_NORMAL_MATRIX * NORMAL); }
void fragment() {
	vec3 n = normalize(wn); vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
	float al = wp.y + (veta_(wp.xz * 0.35) - 0.5) * 0.9; vec2 a = vec2(wp.z, -al) * 0.27, b = vec2(wp.x, -al) * 0.27, t = wp.xz * 0.27;   // las capas ondulan un poco
	vec3 c = L(texture(roca, a).rgb, OUTPUT_IS_SRGB) * w.x + L(texture(roca, b).rgb, OUTPUT_IS_SRGB) * w.z + L(texture(roca, t).rgb, OUTPUT_IS_SRGB) * w.y;
	vec3 o = L(texture(roca2, a * 0.41 + 0.3).rgb, OUTPUT_IS_SRGB) * w.x + L(texture(roca2, b * 0.41 + 0.3).rgb, OUTPUT_IS_SRGB) * (w.z + w.y);
	float ve = veta_(vec2(wp.x * 0.10 + wp.z * 0.12, wp.y * 0.42)); c = mix(c, o, 0.30 + 0.35 * smoothstep(0.35, 0.7, ve)); float gris = dot(c, vec3(0.33)); c = mix(vec3(gris), c, 0.80) * vec3(1.60, 1.50, 1.42);
	c *= mix(0.78, 1.20, veta_(wp.xy * 0.22 + wp.z * 0.2));
	vec3 na = texture(roca_n, a).xyz * 2.0 - 1.0, nb = texture(roca_n, b).xyz * 2.0 - 1.0; vec3 nn = normalize(n + (vec3(0.0, -na.y, na.x) * w.x + vec3(nb.x, -nb.y, 0.0) * w.z) * 0.55);
	float ao = mix(COLOR.r, 1.0, lejos), senda = COLOR.g * (1.0 - lejos), arena = COLOR.b * (1.0 - lejos);
	float g = smoothstep(0.80, 0.92, n.y + (veta_(wp.xz * 1.3 + wp.y) - 0.5) * 0.42) * smoothstep(1.4, 2.6, wp.y + veta_(wp.xz) * 1.2) * (1.0 - arena);
	vec3 v = L(texture(musgo, wp.xz * 0.5).rgb, OUTPUT_IS_SRGB) / 0.17; vec3 hi = L(texture(prado_tx, a_mascara(wp.xz)).rgb, OUTPUT_IS_SRGB) * mix(0.75, 1.2, clamp(v.g, 0.0, 1.5) * 0.7); hi = mix(hi, vec3(0.13, 0.21, 0.09), lejos);
	c = mix(c, hi, g); float liquen = smoothstep(0.66, 0.80, veta_(wp.xy * 0.6 + wp.z * 0.5)) * smoothstep(3.0, 6.0, wp.y) * (1.0 - g) * 0.35; c = mix(c, vec3(0.62, 0.50, 0.16), liquen);
	vec3 ca = L(texture(camino, wp.xz * 0.34).rgb, OUTPUT_IS_SRGB) * vec3(1.18, 1.10, 0.98); float bo = smoothstep(0.35, 0.62, senda + (veta_(wp.xz * 2.1) - 0.5) * 0.5) * smoothstep(0.55, 0.8, n.y); c = mix(c, ca, bo * (1.0 - arena));
	vec3 ar = vec3(0.86, 0.70, 0.46) * mix(0.86, 1.10, veta_(wp.xz * 2.7)) * mix(0.94, 1.05, sin(wp.x * 5.0 + sin(wp.z * 3.0) * 1.6) * 0.5 + 0.5); c = mix(c, ar, arena * smoothstep(0.35, 0.7, n.y));
	float moja = smoothstep(1.25, 0.35, wp.y + (veta_(wp.xz * 0.9) - 0.5) * 0.9 + 0.16 * sin(TIME * 1.15 + wp.x * 0.6)); vec3 alga = mix(c, vec3(0.055, 0.085, 0.045), (1.0 - arena) * 0.6 * smoothstep(0.7, 0.0, wp.y)); c = mix(c, alga * 0.58, moja * 0.85);
	c *= mix(vec3(0.34, 0.33, 0.46), vec3(1.0), smoothstep(0.0, 0.85, ao));
	ALBEDO = S(c, OUTPUT_IS_SRGB); AO = ao; AO_LIGHT_AFFECT = 0.25; ROUGHNESS = mix(0.92, 0.28, moja); SPECULAR = 0.35; NORMAL = normalize((VIEW_MATRIX * vec4(mix(nn, n, max(g, max(bo, arena))), 0.0)).xyz);
}
