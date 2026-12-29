shader_type spatial;
render_mode cull_disabled, world_vertex_coords;
#include "comun.gdshaderinc"
// INSTANCE_CUSTOM: x azar, yzw color del prado en ese sitio (lo pone montaje.gd)
uniform vec3 pisada = vec3(0.0, -99.0, 0.0);
uniform vec3 pisada2 = vec3(0.0, -99.0, 0.0);
uniform float fuerza = 0.16;
varying vec3 col;
varying vec3 vn;
void vertex() {
	vn = (VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz;
	vec3 raiz = MODEL_MATRIX[3].xyz; float t = UV.y; float k = t * t;
	vec3 v = viento(raiz, TIME) * fuerza; VERTEX += v * k; VERTEX.y -= dot(v, v) * k * 0.9;
	for (int i = 0; i < 2; i++) {
		vec3 q = i == 0 ? pisada : pisada2; vec2 d = VERTEX.xz - q.xz; float r = length(d);
		float f = smoothstep(0.75, 0.15, r) * step(abs(raiz.y - q.y), 0.6); VERTEX.xz += d / max(r, 0.05) * f * k * 0.30; VERTEX.y -= f * k * 0.16;
	}
	vec3 b = INSTANCE_CUSTOM.yzw;
	vec3 punta = mix(b * vec3(1.55, 1.45, 1.35), vec3(0.36, 0.52, 0.10), 0.10 + 0.42 * UV.x * INSTANCE_CUSTOM.x);
	col = mix(b * 0.42, punta, smoothstep(0.05, 1.0, t)) * mix(0.72, 1.16, INSTANCE_CUSTOM.x);
}
void fragment() {
	ALBEDO = S(col, OUTPUT_IS_SRGB); ROUGHNESS = 0.75; SPECULAR = 0.18; BACKLIGHT = col * 0.55; if (OUTPUT_IS_SRGB) { EMISSION = S(col, true) * 0.16; } NORMAL = normalize(vn);
}
