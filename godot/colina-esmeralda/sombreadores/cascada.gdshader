shader_type spatial;
render_mode cull_disabled, depth_draw_never, shadows_disabled;
#include "comun.gdshaderinc"
uniform float largo = 14.0; uniform float densidad = 1.0; uniform float ancho = 3.0;
void fragment() {
	float d = UV.y, x = UV.x * ancho; float t = TIME; float cae = smoothstep(3.0, 6.0, d);
	float v = d * mix(0.9, 0.42, cae) - t * 2.6;                     // se estira al coger velocidad
	x += (ruido(vec2(d * 0.5 - t * 0.7, 3.0)) - 0.5) * 0.25 * cae;
	float a = ruido(vec2(x * 3.2, v * 0.75)), b = ruido(vec2(x * 8.0 + 9.0, v * 1.15 + 4.0)), c = ruido(vec2(x * 21.0, v * 1.7));
	float carril = ruido(vec2(x * 1.7 + 2.0, d * 0.05));
	float h = a * 0.42 + b * 0.34 + c * 0.24;
	float blanco = smoothstep(0.36, 0.66, h + cae * 0.10 + (carril - 0.5) * 0.35);
	float bor = smoothstep(0.0, 0.16, UV.x - b * 0.07) * smoothstep(0.0, 0.16, 1.0 - UV.x - a * 0.07);
	vec3 agua = mix(vec3(0.16, 0.46, 0.60), vec3(0.42, 0.72, 0.82), a); vec3 col = mix(agua, vec3(0.96, 0.99, 1.0), blanco);
	float pie = smoothstep(largo - 3.0, largo, d); col = mix(col, vec3(1.0), pie * 0.7);
	ALBEDO = S(col, OUTPUT_IS_SRGB); EMISSION = S(col * mix(0.10, 0.22, blanco), OUTPUT_IS_SRGB); ROUGHNESS = 0.45; SPECULAR = 0.4;
	ALPHA = clamp(bor * mix(0.62, 0.97, blanco) * densidad * mix(1.0, smoothstep(0.30, 0.55, h + (1.0 - densidad) * 0.1), 1.0 - densidad), 0.0, 1.0) * smoothstep(largo + 0.1, largo - 0.8, d);
	NORMAL = normalize(NORMAL + vec3((a - 0.5) * 0.9, (b - 0.5) * 0.5, 0.0));
}
