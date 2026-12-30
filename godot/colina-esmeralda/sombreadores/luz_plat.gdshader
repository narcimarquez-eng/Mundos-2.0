shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, shadows_disabled, fog_disabled, unshaded;
#include "comun.gdshaderinc"
// Seta de luz: viva 0 es apenas un rastro; 1, sólida y brillante.
uniform float viva = 0.0; uniform vec3 color : source_color = vec3(0.10, 0.85, 0.60);
varying vec3 p;
void vertex() { p = VERTEX; }
void fragment() {
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 1.6); float r = length(p.xz); float an = 0.5 + 0.5 * sin(r * 24.0 - TIME * 3.0);
	vec3 c = mix(color * 0.16, mix(color, vec3(1.0), 0.12) * 0.75, clamp(f + an * 0.22 + smoothstep(-0.05, 0.05, p.y) * 0.25, 0.0, 1.0));
	ALBEDO = S(c * (1.0 + viva * 0.15), OUTPUT_IS_SRGB); ALPHA = mix(0.10 + f * 0.28, 0.96, viva);
}
