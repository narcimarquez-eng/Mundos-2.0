shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, fog_disabled;
// INSTANCE_CUSTOM: fase, tamaño, ritmo, tono
varying float bri; varying float tono;
void vertex() {
	vec4 a = INSTANCE_CUSTOM; float t = TIME * mix(0.25, 0.6, a.z) + a.x * 40.0; vec3 o = vec3(sin(t) + sin(t * 2.3) * 0.4, sin(t * 1.4 + 1.0) * 0.5, cos(t * 0.9) * 0.7);
	vec4 c = MODEL_MATRIX * vec4(o, 1.0); float s = mix(0.10, 0.22, a.y); bri = pow(0.5 + 0.5 * sin(TIME * mix(1.0, 2.4, a.z) + a.x * 60.0), 1.5); tono = a.w;
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * s, INV_VIEW_MATRIX[1] * s, INV_VIEW_MATRIX[2] * s, c);
}
void fragment() { float d = length(UV * 2.0 - 1.0); float g = pow(max(0.0, 1.0 - d), 2.5) + smoothstep(0.28, 0.12, d); ALBEDO = mix(vec3(0.75, 1.0, 0.25), vec3(1.0, 0.85, 0.35), tono) * g * bri; }
