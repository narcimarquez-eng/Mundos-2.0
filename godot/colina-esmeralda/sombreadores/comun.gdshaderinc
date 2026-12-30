// El motor web trabaja en sRGB y el de escritorio en lineal: L() pasa lo leído a lineal y S() devuelve el color final.
vec3 L(vec3 c, bool web) { return web ? pow(max(c, vec3(0.0)), vec3(2.2)) : c; }
vec3 S(vec3 c, bool web) { return web ? pow(max(c, vec3(0.0)), vec3(0.4545)) : c; }
float azar(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float ruido(vec2 p) {
	vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y);
}
float nube(vec2 p) { return ruido(p) * 0.55 + ruido(p * 2.1 + 7.3) * 0.3 + ruido(p * 4.3 + 3.1) * 0.15; }
// Color del prado según el sitio: lo comparten el suelo y las briznas, para que se fundan.
vec3 prado(vec2 xz) {
	float a = nube(xz * 0.16), b = ruido(xz * 0.55 + 11.0);
	vec3 c = mix(vec3(0.040, 0.190, 0.042), vec3(0.135, 0.355, 0.050), smoothstep(0.25, 0.75, a));
	return mix(c, vec3(0.24, 0.40, 0.060), smoothstep(0.55, 0.95, b) * 0.45);
}
uniform vec4 marco = vec4(-46.0, -42.0, 184.0, 54.0);   // esquina y tamaño del terreno que cubren la máscara y el prado
vec2 a_mascara(vec2 xz) { return (xz - marco.xy) / marco.zw; }
vec3 viento(vec3 p, float t) {
	float r = ruido(p.xz * 0.22 - vec2(t * 0.55, t * 0.12));
	float s = sin(t * 1.7 + p.x * 0.9 + p.z * 0.5) * 0.5 + sin(t * 3.1 + p.x * 2.3 - p.z * 1.7) * 0.22;
	return vec3(0.35 + r * 1.1 + s * 0.45, 0.0, s * 0.35 - 0.1) * (0.35 + r);
}
