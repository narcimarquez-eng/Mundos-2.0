shader_type spatial;
#include "comun.gdshaderinc"
uniform vec3 color : source_color = vec3(0.1, 0.4, 1.0);
uniform vec3 borde : source_color = vec3(0.6, 0.9, 1.0);
uniform float brillo = 0.5;
varying vec3 lp;
void vertex() { lp = VERTEX; }
void fragment() {
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0); vec3 h = normalize(reflect(-VIEW, NORMAL)); float dest = smoothstep(0.55, 0.95, h.y * 0.6 + h.x * 0.5 + 0.2);
	float den = 0.5 + 0.5 * sin(dot(NORMAL, vec3(9.0, 5.0, 7.0)));   // cada faceta con su valor, como un cristal tallado
	ALBEDO = S(L(color, OUTPUT_IS_SRGB) * mix(0.55, 1.15, den), OUTPUT_IS_SRGB); EMISSION = S((L(color, OUTPUT_IS_SRGB) * mix(0.25, 1.0, den) + L(borde, OUTPUT_IS_SRGB) * (f * 0.9 + dest * 0.55)) * brillo, OUTPUT_IS_SRGB) * (OUTPUT_IS_SRGB ? 0.55 : 1.0); ROUGHNESS = 0.08; SPECULAR = 0.8; METALLIC = 0.1;
}
