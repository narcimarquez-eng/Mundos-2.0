shader_type spatial;
render_mode cull_disabled;
#include "comun.gdshaderinc"
uniform sampler2D tela : source_color, filter_linear_mipmap_anisotropic;
uniform float apagada = 0.0;   // 0 encendida, 1 gris: el punto de control sin activar
float onda(vec2 u, float t) { return (sin(u.x * 6.2 - t * 3.6 + u.y * 1.3) * 0.13 + sin(u.x * 11.0 - t * 5.3 - u.y * 2.1) * 0.045) * smoothstep(0.0, 0.55, u.x) + 0.05 * u.x * sin(t * 0.9); }
void vertex() {
	float t = TIME, e = 0.01; float a = onda(UV, t), dx = (onda(UV + vec2(e, 0), t) - a) / (e * 1.62), dy = (onda(UV + vec2(0, e), t) - a) / (e * 1.07);
	VERTEX.z += a; VERTEX.y -= UV.x * UV.x * 0.11 + 0.02 * sin(t * 2.0 + UV.x * 5.0) * UV.x; VERTEX.x -= UV.x * 0.07 * (1.0 + 0.4 * sin(t * 1.8));
	NORMAL = normalize(vec3(-dx, -dy, 1.0));
}
void fragment() {
	vec2 uv = FRONT_FACING ? UV : UV; vec3 c = L(texture(tela, vec2(uv.x, 1.0 - uv.y)).rgb, OUTPUT_IS_SRGB); c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * vec3(0.75, 0.85, 1.0), apagada); ALBEDO = S(c, OUTPUT_IS_SRGB); BACKLIGHT = c * 0.45; ROUGHNESS = 0.88; SPECULAR = 0.15;
	if (!FRONT_FACING) { NORMAL = -NORMAL; }
}
