shader_type spatial;
#include "comun.gdshaderinc"
// Proyección triplanar: la misma piedra y el mismo musgo para acantilado, islas y rocas sueltas.
uniform sampler2D roca : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D roca_n : filter_linear_mipmap_anisotropic;
uniform sampler2D musgo : source_color, filter_linear_mipmap_anisotropic;
uniform float escala = 0.33;
uniform float verde = 0.6;       // desde qué inclinación crece la hierba
uniform vec3 tinte : source_color = vec3(1.0);
uniform vec3 mojado = vec3(0.0); // x y z de la cascada; vacío si no hay
uniform float ao_fuerza = 1.0;
uniform sampler2D prado_tx : source_color, filter_linear, repeat_disable;
uniform sampler2D vetas : filter_linear_mipmap;
float veta_(vec2 p) { return texture(vetas, p / 32.0).r; }
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(MODEL_NORMAL_MATRIX * NORMAL); }
void fragment() {
	vec3 n = normalize(wn); vec3 w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z; vec3 q = wp * escala;
	vec3 c = L(texture(roca, q.zy).rgb, OUTPUT_IS_SRGB) * w.x + L(texture(roca, q.xz).rgb, OUTPUT_IS_SRGB) * w.y + L(texture(roca, q.xy).rgb, OUTPUT_IS_SRGB) * w.z;
	vec3 a = texture(roca_n, q.zy).xyz * 2.0 - 1.0, b = texture(roca_n, q.xz).xyz * 2.0 - 1.0, d = texture(roca_n, q.xy).xyz * 2.0 - 1.0;
	vec3 nn = normalize(n + vec3(0.0, a.y, a.x) * w.x * 0.5 + vec3(b.x, 0.0, b.y) * w.y * 0.5 + vec3(d.x, d.y, 0.0) * w.z * 0.5);
	float veta = veta_(vec2(wp.x * 0.11 + wp.z * 0.1, wp.y * 0.55));
	c *= mix(vec3(0.80, 0.84, 0.98), vec3(1.22, 1.06, 0.86), smoothstep(0.3, 0.7, veta)) * L(tinte, OUTPUT_IS_SRGB);
	float ao = mix(1.0, COLOR.r, ao_fuerza); c *= mix(vec3(0.42, 0.40, 0.52), vec3(1.0), smoothstep(0.0, 0.8, ao));
	float g = smoothstep(verde - 0.10, verde + 0.10, n.y + (veta_(wp.xz * 1.3 + wp.y) - 0.5) * 0.35);
	float man = smoothstep(0.60, 0.78, veta_(wp.xy * 0.45 + wp.z * 0.3)) * 0.45 * smoothstep(-0.3, 0.4, n.y);
	vec3 v = L(texture(musgo, wp.xz * 0.5 + wp.y * 0.2).rgb, OUTPUT_IS_SRGB) / 0.17; vec3 hierba = L(texture(prado_tx, a_mascara(wp.xz)).rgb, OUTPUT_IS_SRGB) * mix(0.8, 1.2, clamp(v.g, 0.0, 1.5) * 0.7);
	c = mix(c, hierba, max(g, man)); float mj = 0.0;
	if (mojado.y > 0.0) { mj = smoothstep(4.6, 2.0, abs(wp.x - mojado.x) + (veta_(wp.xy * 0.7) - 0.5) * 2.2) * (1.0 - g); c *= mix(1.0, 0.48, mj); }
	ALBEDO = S(c, OUTPUT_IS_SRGB); AO = ao; AO_LIGHT_AFFECT = 0.3; ROUGHNESS = mix(0.92, 0.32, mj); SPECULAR = 0.3;
	NORMAL = normalize((VIEW_MATRIX * vec4(mix(nn, n, g * 0.7), 0.0)).xyz);
}
