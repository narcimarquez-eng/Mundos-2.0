shader_type spatial;
render_mode cull_disabled, shadows_disabled;
uniform vec3 color : source_color = vec3(1.0, 0.72, 0.82);
void vertex() {
	vec4 a = INSTANCE_CUSTOM; float dur = mix(9.0, 15.0, a.y); float t = fract(TIME / dur + a.x); float s = TIME * mix(1.2, 2.6, a.z) + a.w * 6.28;
	float g = s * 1.3; mat3 rx = mat3(vec3(1, 0, 0), vec3(0, cos(g), sin(g)), vec3(0, -sin(g), cos(g))); mat3 rz = mat3(vec3(cos(s), sin(s), 0), vec3(-sin(s), cos(s), 0), vec3(0, 0, 1));
	VERTEX = rz * rx * VERTEX; NORMAL = rz * rx * NORMAL; VERTEX += vec3(t * 13.0 + sin(s * 0.7) * 0.5, -t * 5.2 + sin(s) * 0.18, cos(s * 0.6) * 0.5 + t * 2.0);
}
void fragment() { vec2 p = UV * 2.0 - 1.0; ALPHA = step(length(p * vec2(1.25, 1.0) + vec2(0.0, 0.25 * p.x * p.x)), 0.95); ALPHA_SCISSOR_THRESHOLD = 0.5; ALBEDO = color; BACKLIGHT = color * 0.6; ROUGHNESS = 0.6; }
