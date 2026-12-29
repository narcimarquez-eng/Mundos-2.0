shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled;
#include "comun.gdshaderinc"
varying float vida; varying float az;
void vertex() {
	az = INSTANCE_CUSTOM.x; float t = fract(TIME * mix(0.10, 0.17, INSTANCE_CUSTOM.y) + az); vida = t; float s = mix(0.9, 3.4, t) * mix(0.8, 1.3, INSTANCE_CUSTOM.y);
	vec4 c = MODEL_MATRIX * vec4(0, 0, 0, 1); c.xyz += vec3((INSTANCE_CUSTOM.z - 0.5) * 3.5 * t + t * 0.8, t * (1.0 + INSTANCE_CUSTOM.w * 2.4), t * 1.6);
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * s, INV_VIEW_MATRIX[1] * s, INV_VIEW_MATRIX[2] * s, c);
}
void fragment() { vec2 p = UV * 2.0 - 1.0; float n = nube(UV * 3.0 + az * 20.0 + TIME * 0.2); ALBEDO = vec3(0.90, 0.96, 1.0); ALPHA = smoothstep(1.0, 0.1, length(p) + (n - 0.5) * 0.7) * smoothstep(0.0, 0.15, vida) * pow(1.0 - vida, 1.4) * 0.30; }
