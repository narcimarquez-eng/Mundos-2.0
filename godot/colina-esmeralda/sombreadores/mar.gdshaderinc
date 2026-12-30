// Mar: turquesa donde hay fondo, azul en lo hondo, cenefas de espuma que van y vienen junto a la roca y brillo del sol.
uniform sampler2D orilla : filter_linear, repeat_disable;   // r: distancia a la roca (16 m), g: hondura (4,5 m)
uniform sampler2D ondas : filter_linear_mipmap_anisotropic;
uniform float tarde = 0.0; uniform float noche = 0.0;
varying vec3 wp; varying float ola;
float alto(vec2 p, float t) { return sin(p.x * 0.42 + t * 1.15) * 0.10 + sin(p.y * 0.55 - t * 0.9 + p.x * 0.2) * 0.07 + sin((p.x - p.y) * 1.1 + t * 1.7) * 0.03; }
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float k = smoothstep(-70.0, -25.0, wp.z); ola = alto(wp.xz, TIME) * k; VERTEX.y += ola; }
void fragment() {
	float t = TIME; vec2 uv = a_mascara(wp.xz); vec2 m = texture(orilla, uv).rg; float fuera = max(max(-uv.x, uv.x - 1.0), max(-uv.y, uv.y - 1.0)); float q = smoothstep(0.0, 0.03, fuera);
	float d = mix((m.r - 0.5) * 16.0, 8.0, q), h = mix(m.g * 4.5, 4.5, q); float lejos = smoothstep(-20.0, -120.0, wp.z);
	vec3 n1 = texture(ondas, wp.xz * 0.11 + vec2(-t * 0.022, t * 0.012)).xyz * 2.0 - 1.0, n2 = texture(ondas, wp.zx * 0.27 + vec2(t * 0.03, t * 0.021)).xyz * 2.0 - 1.0, n3 = texture(ondas, wp.xz * 0.021 + vec2(t * 0.006, 0.0)).xyz * 2.0 - 1.0;
	float e = nube(wp.xz * 1.5 + vec2(t * 0.22, -t * 0.16)), e2 = nube(wp.xz * 0.33 - vec2(t * 0.1, 0.0));
	float ce = 0.0; float vaiven = sin(t * 0.9 + wp.x * 0.35 + e2 * 4.0) * 0.35;   // tres cenefas
	ce = max(ce, smoothstep(0.75, 0.25, d + vaiven + (e - 0.5) * 1.1)); float fr = fract(d * 0.42 - t * 0.16 + e2 * 0.6); ce = max(ce, smoothstep(0.80, 0.97, fr) * smoothstep(1.0, 0.985, fr) * smoothstep(5.0, 1.2, d) * smoothstep(0.32, 0.62, e) * 0.85);
	ce = max(ce, smoothstep(0.70, 0.80, e2 + ola * 0.7) * smoothstep(0.45, 0.65, e) * 0.35 * (1.0 - lejos));   // borreguillos
	vec3 so = vec3(0.10, 0.62, 0.60), me = vec3(0.012, 0.30, 0.44), ho = vec3(0.008, 0.115, 0.27); vec3 c = mix(so, me, smoothstep(0.3, 2.6, h)); c = mix(c, ho, max(smoothstep(3.0, 9.0, d), lejos) * 0.9); c *= mix(0.85, 1.18, e2 + n3.x * 0.4); c += vec3(0.02, 0.10, 0.09) * smoothstep(0.02, 0.2, ola) * (1.0 - lejos);
	c = mix(c, c * vec3(1.15, 0.72, 0.72) + vec3(0.10, 0.045, 0.03) * lejos, tarde); c = mix(c, c * vec3(0.24, 0.30, 0.46), noche); vec3 es = mix(mix(vec3(0.96, 0.99, 1.0), vec3(1.0, 0.80, 0.68), tarde), vec3(0.34, 0.44, 0.62), noche);
	ALBEDO = S(mix(c, es, ce), OUTPUT_IS_SRGB); ALPHA = mix(mix(0.60, 0.97, smoothstep(0.2, 3.0, h)), 0.95, ce); ALPHA = mix(ALPHA, 1.0, q); ROUGHNESS = mix(0.10 + lejos * 0.2, 0.7, ce); SPECULAR = 0.55;
	vec2 o = (n1.xy + n2.xy) * 0.16 * (1.0 - lejos * 0.55) + n3.xy * 0.05; NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(o.x, 1.0, o.y)), 0.0)).xyz);
}
