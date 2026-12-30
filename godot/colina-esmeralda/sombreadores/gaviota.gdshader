shader_type spatial;
render_mode cull_disabled;
// INSTANCE_CUSTOM: x fase, y radio del giro, z rapidez, w altura
varying vec3 c;
void vertex() {
	vec4 q = INSTANCE_CUSTOM; float t = TIME * (0.10 + q.z * 0.10) + q.x * 6.283; float bate = sin(TIME * 7.0 + q.x * 40.0) * smoothstep(-0.2, 0.6, sin(TIME * 0.7 + q.x * 20.0)); float ax = abs(VERTEX.x); VERTEX.y += ax * ax * 0.55 * bate + ax * 0.10;
	float r = 6.0 + q.y * 10.0; float a = -t; mat2 g = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))); VERTEX.xz = g * VERTEX.xz; NORMAL.xz = g * NORMAL.xz; VERTEX += vec3(cos(t) * r, q.w * 5.0 + sin(t * 1.7) * 0.8, sin(t) * r * 0.6);
	c = vec3(0.95) * mix(vec3(1.0), vec3(0.45, 0.47, 0.52), smoothstep(0.55, 0.8, ax));
}
void fragment() { ALBEDO = c; ROUGHNESS = 0.9; }
