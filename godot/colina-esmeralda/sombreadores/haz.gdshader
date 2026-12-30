shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform float fuerza = 0.0;
void fragment() { float f = abs(dot(normalize(NORMAL), normalize(VIEW))); ALBEDO = vec3(1.0, 0.86, 0.52) * pow(f, 2.0) * pow(1.0 - UV.y, 1.5) * fuerza * 0.55; }
