shader_type spatial;
#include "comun.gdshaderinc"
uniform sampler2D mascara : filter_linear_mipmap, repeat_disable;
uniform sampler2D prado_tx : source_color, filter_linear, repeat_disable;
uniform sampler2D cesped : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D camino : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D camino_n : filter_linear_mipmap_anisotropic;
uniform sampler2D roca : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D vetas : filter_linear_mipmap;
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment() {
	vec4 m = texture(mascara, a_mascara(wp.xz)); vec3 n = normalize(wn);
	vec3 g = L(texture(cesped, wp.xz * 0.21).rgb, OUTPUT_IS_SRGB); float gl = dot(g, vec3(0.3, 0.6, 0.1)) / 0.15;
	vec3 hierba = L(texture(prado_tx, a_mascara(wp.xz)).rgb, OUTPUT_IS_SRGB) * mix(0.75, 1.15, clamp(gl, 0.0, 1.6) * 0.6);
	vec3 t = L(texture(camino, wp.xz * 0.23).rgb, OUTPUT_IS_SRGB); vec3 t2 = L(texture(camino, wp.zx * 0.07 + 0.3).rgb, OUTPUT_IS_SRGB);
	float alto = dot(t, vec3(0.33)); 
	float c = smoothstep(0.34, 0.60, m.r + (alto - 0.42) * 0.55 + (texture(vetas, wp.xz * 0.15).r - 0.5) * 0.18);
	vec3 tierra = t * mix(vec3(1.0), t2 / 0.40, 0.35) * vec3(1.22, 1.13, 1.0);
	tierra *= mix(0.72, 1.0, smoothstep(0.45, 0.95, m.r));               // borde más oscuro, el centro pisado y claro
	vec3 col = mix(hierba, tierra, c);
	vec3 nm = texture(camino_n, wp.xz * 0.23).xyz * 2.0 - 1.0; n = normalize(n + vec3(nm.x, 0.0, -nm.y) * 0.75 * c);
	float orilla = smoothstep(0.62, 0.50, m.g); col = mix(col, L(texture(roca, wp.xz * 0.3).rgb, OUTPUT_IS_SRGB) * vec3(0.62, 0.58, 0.46), orilla * 0.85);
	vec3 cara = cross(dFdx(wp), dFdy(wp)); cara /= length(cara) + 1e-6;   // la cara real: la normal suavizada engaña en los cantos
	float lado = smoothstep(0.45, 0.62, abs(cara.x) / (abs(cara.x) + abs(cara.z) + 0.001)); vec3 pared = L(mix(texture(roca, wp.xy * 0.2), texture(roca, wp.zy * 0.2), lado).rgb, OUTPUT_IS_SRGB);
	float empinado = max(smoothstep(0.72, 0.55, wn.y) * max(smoothstep(0.92, 0.80, abs(cara.y)), step(wn.y, 0.0)), smoothstep(0.62, 0.42, abs(cara.y))); col = mix(col, pared * vec3(1.0, 0.92, 0.78), empinado);
	ALBEDO = S(col * mix(0.62, 1.0, m.b), OUTPUT_IS_SRGB); AO = COLOR.r * m.b; AO_LIGHT_AFFECT = 0.25;
	ROUGHNESS = mix(0.95, 0.55, orilla); SPECULAR = 0.25;
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
}
