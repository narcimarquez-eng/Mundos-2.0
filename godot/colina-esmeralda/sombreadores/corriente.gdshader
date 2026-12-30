shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled, fog_disabled;
#include "comun.gdshaderinc"
// Corriente de aire: vetas que suben, y un remolino claro en el borde.
uniform vec3 color : source_color = vec3(1.0, 0.92, 0.80); uniform float alto = 6.0; uniform float fuerza = 0.5;
void fragment() {
	float y = (1.0 - UV.y) * alto; float x = UV.x + 0.05 * sin(y * 1.3 - TIME * 4.0);
	float v = ruido(vec2(x * 15.0, y * 0.55 - TIME * 4.2)); float f = ruido(vec2(x * 34.0 + 5.0, y * 0.9 - TIME * 6.5));
	float k = smoothstep(0.62, 0.95, v) * 0.8 + smoothstep(0.72, 1.0, f) * 0.6 + 0.07;
	float borde = smoothstep(0.0, 0.16, UV.x) * smoothstep(1.0, 0.84, UV.x);
	ALBEDO = color * k * borde * smoothstep(0.0, 0.06, 1.0 - UV.y) * smoothstep(0.0, 1.6 / alto, UV.y) * fuerza;
}
