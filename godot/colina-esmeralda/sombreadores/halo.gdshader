shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, fog_disabled;
uniform vec3 color : source_color = vec3(1.0, 0.8, 0.4); uniform float fuerza = 0.35;
varying float fase;
void vertex() { fase = MODEL_MATRIX[3].x * 3.7; float s = length(MODEL_MATRIX[0].xyz);
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * s, INV_VIEW_MATRIX[1] * s, INV_VIEW_MATRIX[2] * s, MODEL_MATRIX[3]); }
float destello(vec2 p, float r) { p = abs(p) / r; return pow(max(0.0, 1.0 - p.x), 6.0) * max(0.0, 1.0 - p.y * 14.0) + pow(max(0.0, 1.0 - p.y), 6.0) * max(0.0, 1.0 - p.x * 14.0); }
void fragment() {
	vec2 p = UV * 2.0 - 1.0; float d = length(p); float g = pow(max(0.0, 1.0 - d), 2.2) * (0.85 + 0.15 * sin(TIME * 2.2 + fase)); float s = 0.0;
	for (int i = 0; i < 3; i++) { float f = float(i) * 2.1 + fase; float t = fract(TIME * 0.42 + f * 0.37); vec2 c = vec2(cos(f * 2.3 + floor(TIME * 0.42 + f * 0.37) * 1.9), sin(f * 1.7 + floor(TIME * 0.42 + f * 0.37) * 2.7)) * 0.38; s += destello(p - c, 0.16) * sin(t * 3.1416) * sin(t * 3.1416); }
	if (OUTPUT_IS_SRGB) { g = pow(g, 0.62) * 1.5; }   // sumado en sRGB apenas se notaría
	ALBEDO = color * g * fuerza + mix(color, vec3(1.0), 0.6) * s * 0.9; ALPHA = 1.0;
}
