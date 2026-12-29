shader_type spatial;
#include "comun.gdshaderinc"
uniform sampler2D musgo : source_color, filter_linear_mipmap_anisotropic;
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float v = L(texture(musgo, wp.xz * 0.5 + wp.y * 0.4).rgb, OUTPUT_IS_SRGB).g / 0.18;
	ALBEDO = S(mix(prado(wp.xz), vec3(0.22, 0.42, 0.06), 0.5) * mix(0.8, 1.2, clamp(v, 0.0, 1.5) * 0.66) * mix(0.75, 1.0, COLOR.r), OUTPUT_IS_SRGB); ROUGHNESS = 0.9; SPECULAR = 0.2; AO = COLOR.r;
}
