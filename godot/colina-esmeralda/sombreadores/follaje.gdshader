shader_type spatial;
render_mode cull_disabled, world_vertex_coords;
#include "comun.gdshaderinc"
uniform sampler2D hoja : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec3 claro : source_color = vec3(1.0);
uniform vec3 hondo : source_color = vec3(0.4, 0.5, 0.5);
uniform float corte = 0.42;
uniform float mece = 1.0;
varying vec3 tono;
varying vec3 vn;
void vertex() {
	vn = (VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz;
	vec3 raiz = MODEL_MATRIX[3].xyz; vec3 v = viento(raiz * 0.4 + VERTEX * 0.35, TIME * 0.8);
	VERTEX += v * 0.10 * COLOR.b * mece + vec3(sin(TIME * 3.3 + COLOR.g * 40.0), cos(TIME * 2.7 + COLOR.g * 31.0), 0.0) * 0.012 * mece;
	tono = mix(L(hondo, OUTPUT_IS_SRGB), L(claro, OUTPUT_IS_SRGB), smoothstep(0.05, 0.85, COLOR.r)) * mix(0.86, 1.14, COLOR.g);
}
void fragment() {
	vec4 t = texture(hoja, UV); vec3 col = L(t.rgb, OUTPUT_IS_SRGB) * tono; ALBEDO = S(col, OUTPUT_IS_SRGB); ALPHA = t.a; ALPHA_SCISSOR_THRESHOLD = corte;
	BACKLIGHT = col * 0.55; if (OUTPUT_IS_SRGB) { EMISSION = S(col, true) * 0.10; } ROUGHNESS = 0.7; SPECULAR = 0.2; AO = mix(0.45, 1.0, COLOR.r); AO_LIGHT_AFFECT = 0.4; NORMAL = normalize(vn);
}
