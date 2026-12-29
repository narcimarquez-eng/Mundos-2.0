shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap;
// Tallo y hojas del brote gigante. `crece` corta el tallo a esa altura (m) y lo afina cerca de la punta.
#include "comun.gdshaderinc"
uniform vec3 claro : source_color; uniform vec3 hondo : source_color;
uniform float crece = 99.0;
varying float alto;
void vertex() { alto = VERTEX.y; VERTEX += -NORMAL * 0.16 * smoothstep(0.9, 0.0, crece - VERTEX.y) * step(crece, 50.0) * step(crece, 7.75); }
void fragment() {
	if (alto > crece) { discard; }
	float f = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	vec3 c = mix(L(hondo, OUTPUT_IS_SRGB), L(claro, OUTPUT_IS_SRGB), COLOR.r * 0.85 + 0.15) * (1.0 + 0.35 * f);
	ALBEDO = S(c, OUTPUT_IS_SRGB); ROUGHNESS = 0.55; SPECULAR = 0.35;
}
