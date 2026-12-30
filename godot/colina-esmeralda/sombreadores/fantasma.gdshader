shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, shadows_disabled, unshaded;
#include "comun.gdshaderinc"
// Gato fantasma: borde brillante, cuerpo translúcido y franjas que suben.
uniform float viva = 1.0; varying float alto;
void vertex() { alto = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y; }
void fragment() {
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 1.7); float an = 0.5 + 0.5 * sin(alto * 34.0 - TIME * 7.0);
	ALBEDO = S(mix(vec3(0.02, 0.16, 0.55), vec3(0.45, 0.92, 1.0), clamp(f * 1.1 + an * 0.16, 0.0, 1.0)), OUTPUT_IS_SRGB); ALPHA = clamp(0.58 + f * 0.42 + an * 0.06, 0.0, 1.0) * viva;
}
