shader_type sky;
#include "comun.gdshaderinc"
uniform sampler2D nubes : source_color, filter_linear, repeat_enable;
uniform sampler2D luna : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 dir_luna = vec3(-0.112, 0.158, -1.0); uniform float radio = 0.074; uniform bool web = false; uniform float giro = 0.868; uniform float tarde = 0.0;   // 1: atardecer
uniform float noche = 0.0; uniform float tormenta = 0.0;
void sky() {
	vec3 d = EYEDIR;
	// El doble de grande que la foto: así las nubes altas caen dentro del encuadre.
	vec2 uv = vec2(atan(d.x, -d.z) / TAU * 2.0 + giro, 0.462 - asin(clamp(d.y, -1.0, 1.0)) / PI * 2.0); uv.y = clamp(uv.y, 0.004, 0.49);
	vec3 n = L(textureLod(nubes, uv, 0.0).rgb, web); float nube_ = smoothstep(0.15, 0.02, n.b - n.r);
	vec3 azul = mix(vec3(0.36, 0.66, 0.94), vec3(0.10, 0.34, 0.80), smoothstep(0.0, 0.45, d.y));
	vec3 ocaso = mix(mix(vec3(1.0, 0.50, 0.20), vec3(0.92, 0.38, 0.40), smoothstep(0.02, 0.16, d.y)), vec3(0.24, 0.22, 0.58), smoothstep(0.10, 0.42, d.y)); azul = mix(azul, ocaso, tarde);
	azul = mix(azul, mix(vec3(0.10, 0.22, 0.42), vec3(0.012, 0.022, 0.09), smoothstep(0.0, 0.40, d.y)), noche);
	vec2 es = vec2(atan(d.x, -d.z), asin(d.y)) * 46.0; vec2 ce = floor(es); float az = azar(ce + 17.0); float br = step(0.90, az) * smoothstep(0.16, 0.0, length(fract(es) - 0.5 - 0.3 * (vec2(azar(ce + 3.0), azar(ce + 9.0)) - 0.5))) * (0.35 + az * 6.0 - 5.4);
	azul += vec3(0.85, 0.92, 1.0) * br * noche * smoothstep(0.02, 0.15, d.y) * (0.75 + 0.25 * sin(TIME * 2.0 + az * 90.0));
	vec3 c = mix(azul, mix(vec3(0.40, 0.52, 0.76), vec3(1.0, 0.94, 0.86), smoothstep(0.12, 0.75, dot(n, vec3(0.3, 0.55, 0.15)))) * mix(vec3(1.0), vec3(1.10, 0.66, 0.56), tarde) * mix(vec3(1.0), vec3(0.10, 0.15, 0.30), noche), nube_ * (1.0 - 0.35 * noche));
	if (tormenta > 0.0) { float nn = nube(vec2(atan(d.x, -d.z) * 5.0 + TIME * 0.05, d.y * 9.0)); c = mix(c, mix(vec3(0.050, 0.060, 0.11), vec3(0.24, 0.27, 0.36), smoothstep(0.25, 0.75, nn)) * mix(1.5, 0.8, smoothstep(0.0, 0.4, d.y)), tormenta); }
	vec3 eje = normalize(dir_luna), dx = normalize(cross(eje, vec3(0, 1, 0))), dy = cross(dx, eje); vec2 p = vec2(dot(d, dx), dot(d, dy)) / radio;
	if (!AT_CUBEMAP_PASS && tormenta < 0.6 && dot(d, eje) > 0.0) {
		float r = length(p); c += vec3(0.75, 0.85, 1.0) * exp(-max(r - 1.0, 0.0) * 2.6) * mix(0.16, 0.42, noche) * step(1.0, r) * (1.0 - nube_);
		if (r < 1.04) { vec4 l = textureLod(luna, p * vec2(0.5, -0.5) / 1.06 + 0.5, 0.5); l.a *= smoothstep(1.02, 0.985, r); c = mix(c, azul * 0.30 + L(l.rgb, web) * mix(vec3(0.86, 0.80, 0.70), vec3(1.5, 1.5, 1.35), noche), l.a * (1.0 - nube_ * 0.18)); }
	}
	COLOR = S(mix(c, mix(vec3(0.92, 0.86, 0.80), vec3(1.0, 0.62, 0.30), tarde) * mix(vec3(1.0), vec3(0.16, 0.30, 0.48), max(noche, tormenta)), exp(-max(d.y, 0.0) * 16.0) * 0.45), web);
}
