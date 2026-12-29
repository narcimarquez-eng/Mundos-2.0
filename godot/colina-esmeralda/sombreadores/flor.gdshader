shader_type spatial;
render_mode cull_disabled, world_vertex_coords;
#include "comun.gdshaderinc"
uniform vec3 color : source_color = vec3(1.0);
uniform vec3 fondo : source_color = vec3(1.0);
uniform vec3 pisada = vec3(0.0, -99.0, 0.0);
varying vec3 vn;
void vertex() {
	vn = (VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz;
	vec3 raiz = MODEL_MATRIX[3].xyz; float k = clamp((VERTEX.y - raiz.y) * 3.0, 0.0, 1.0); VERTEX += viento(raiz, TIME) * 0.09 * k;
	vec2 d = VERTEX.xz - pisada.xz; float r = length(d); VERTEX.xz += d / max(r, 0.05) * smoothstep(0.6, 0.1, r) * k * 0.25;
}
void fragment() { ALBEDO = S(mix(L(fondo, OUTPUT_IS_SRGB), L(color, OUTPUT_IS_SRGB), smoothstep(0.1, 0.6, UV.x)), OUTPUT_IS_SRGB); BACKLIGHT = ALBEDO * 0.5; if (OUTPUT_IS_SRGB) { EMISSION = ALBEDO * 0.10; } ROUGHNESS = 0.7; SPECULAR = 0.2; NORMAL = normalize(vn);}
