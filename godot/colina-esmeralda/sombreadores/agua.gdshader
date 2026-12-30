shader_type spatial;
render_mode depth_draw_always;
#include "comun.gdshaderinc"
uniform sampler2D mascara : filter_linear_mipmap, repeat_disable;
uniform sampler2D ondas : filter_linear_mipmap_anisotropic;
uniform vec3 pie;
uniform float clara = 0.0;   // 1: se ve lo que hay debajo, para nadar
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float g = (texture(mascara, a_mascara(wp.xz)).g - 0.5) * 8.0; float hondo = smoothstep(0.6, -2.6, g); float t = TIME;
	vec3 n1 = texture(ondas, wp.xz * 0.13 + vec2(-t * 0.030, t * 0.012)).xyz * 2.0 - 1.0, n2 = texture(ondas, wp.zx * 0.21 + vec2(t * 0.02, t * 0.035)).xyz * 2.0 - 1.0;
	float d = distance(wp.xz, pie.xz); float cerca = smoothstep(7.0, 1.0, d);
	float ola = sin(d * 5.0 - t * 5.0 + ruido(wp.xz * 1.5) * 4.0) * cerca;
	float e = nube(wp.xz * 1.7 + vec2(-t * 0.35, t * 0.25)); float esp = smoothstep(3.6, 0.8, d + (e - 0.5) * 3.2);
	esp = max(esp, smoothstep(0.55, 0.75, ola * 0.35 + e) * cerca * 0.8); esp = max(esp, smoothstep(0.0, 0.5, g + (e - 0.5) * 1.6 + 0.15 * sin(t + wp.x)) * 0.75);
	vec3 col = mix(vec3(0.13, 0.42, 0.40), vec3(0.020, 0.17, 0.25), hondo); ALBEDO = S(mix(col, vec3(0.95, 0.99, 1.0), esp), OUTPUT_IS_SRGB);
	ROUGHNESS = mix(0.06, 0.6, esp); SPECULAR = 0.6; ALPHA = mix(mix(0.78, 0.96, max(hondo, esp)), mix(0.34, 0.80, esp), clara);
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3((n1.x + n2.x) * 0.16 + ola * 0.05, 1.0, (n1.y + n2.y) * 0.16)), 0.0)).xyz);
}
