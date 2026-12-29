shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, fog_disabled;
uniform float fuerza = 0.5;
void fragment() { float d = length(UV * 2.0 - 1.0); ALBEDO = vec3(0.05, 0.045, 0.06); ALPHA = pow(smoothstep(1.0, 0.0, d), 1.5) * fuerza; }
