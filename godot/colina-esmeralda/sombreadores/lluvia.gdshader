shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, fog_disabled, cull_disabled;
// Gotas en tiras inclinadas dentro de una caja que va con la cámara.
uniform float fuerza = 1.0; varying float a;
void vertex() {
	vec4 q = INSTANCE_CUSTOM; float t = fract(TIME * mix(1.1, 1.6, q.w) + q.x); vec3 b = vec3((q.y - 0.5) * 26.0 - t * 3.0, 9.0 - t * 15.0, (q.z - 0.5) * 13.0);
	VERTEX = VERTEX * vec3(0.026, 0.80, 1.0) + b + vec3(VERTEX.y * 0.13, 0.0, 0.0); a = 0.24 + 0.30 * q.w;
}
void fragment() { ALBEDO = vec3(0.62, 0.74, 0.95) * a * fuerza * smoothstep(0.0, 0.5, UV.y); }
