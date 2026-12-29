shader_type spatial;
#include "comun.gdshaderinc"
uniform sampler2D corteza : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D corteza_n : hint_normal, filter_linear_mipmap_anisotropic;
uniform vec3 tinte : source_color = vec3(1.0);
void fragment() { ALBEDO = S(L(texture(corteza, UV).rgb, OUTPUT_IS_SRGB) * L(tinte, OUTPUT_IS_SRGB) * COLOR.r, OUTPUT_IS_SRGB); NORMAL_MAP = texture(corteza_n, UV).xyz; ROUGHNESS = 0.9; SPECULAR = 0.2; AO = COLOR.r; }
