shader_type spatial;
render_mode cull_disabled, shadows_disabled;
// Hojas y pétalos que suben girando dentro de una corriente. INSTANCE_CUSTOM: fase, giro, radio, velocidad.
uniform vec3 color : source_color = vec3(1.0, 0.55, 0.30); uniform float alto = 6.0; uniform float ancho = 1.0;
void vertex() {
	vec4 a = INSTANCE_CUSTOM; float t = fract(TIME * mix(4.5, 7.5, a.w) / alto + a.x); float s = TIME * mix(3.0, 6.0, a.y) + a.x * 40.0;
	mat3 rz = mat3(vec3(cos(s), sin(s), 0), vec3(-sin(s), cos(s), 0), vec3(0, 0, 1)); mat3 rx = mat3(vec3(1, 0, 0), vec3(0, cos(s * 0.7), sin(s * 0.7)), vec3(0, -sin(s * 0.7), cos(s * 0.7)));
	VERTEX = rz * rx * VERTEX * smoothstep(0.0, 0.1, t) * smoothstep(1.0, 0.88, t); NORMAL = rz * rx * NORMAL; float g = t * alto * 1.1 + a.x * 20.0;
	VERTEX += vec3(cos(g) * ancho * mix(0.3, 0.95, a.z), t * alto, sin(g) * mix(0.2, 0.8, a.z));
}
void fragment() { vec2 p = UV * 2.0 - 1.0; ALPHA = step(length(p * vec2(1.7, 1.0)), 0.95); ALPHA_SCISSOR_THRESHOLD = 0.5; ALBEDO = color; BACKLIGHT = color * 0.6; ROUGHNESS = 0.6; }
