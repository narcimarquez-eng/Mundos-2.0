extends "res://guiones/montaje_costa.gd"
## Niveles que salen de un mapa de Mundos 2.0: NIVEL=aldea godot … -s guiones/montaje_mapa.gd. El relieve lo hace blender/mapa.py; las casas y piezas son las del editor (mapa.glb).

func mundo() -> void:
	var en: Environment = raiz.get_node("Ambiente/Entorno").environment; en.sky.radiance_size = Sky.RADIANCE_SIZE_32; en.fog_depth_begin = 26.0; en.fog_depth_end = 260.0
	var g := grupo("Escenario"); var c := mallas("costa"); trocea(viste(c["costa"]), 24.0, g, "Risco")
	if c.has("agua"):
		var m := pbr(Color(0.10, 0.42, 0.50, 0.72), 0.06); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.vertex_color_use_as_albedo = false; m.normal_enabled = true; m.normal_texture = tex("agua_n.jpg"); m.normal_scale = 0.5; m.uv1_triplanar = true; m.uv1_world_triplanar = true; m.uv1_scale = Vector3.ONE * 0.22
		c["agua"].surface_set_material(0, m); pieza(c["agua"], g, "Rio", Vector3(0, -0.02, 0), 0, 1, false)
	var p := mallas("mapa"); var dy: float = valle.dy
	for n in p: if not n.ends_with("#t"):
		var me: Mesh = p[n]
		for i in me.get_surface_count(): var m := me.surface_get_material(i) as BaseMaterial3D; if m: m.vertex_color_use_as_albedo = true; m.vertex_color_is_srgb = false; m.metallic_specular = 0.3
		pieza(me, g, "Mapa", Vector3(0, dy, 0))
	var r := mallas("rocas"); for n in r: if not n.ends_with("#t"): viste(r[n], {"roca": "risco"})
	for s in valle.sitios.roca: pieza(r["roca%d" % (int(s[5]) % 8)], g, "Roca", Vector3(s[0], s[1] - 0.12 * s[4], s[2]), s[3], s[4])
	var mo := mallas("montes"); var k := 0
	for n in ["monte0", "monte1"]:
		var m: Mesh = mo[n]; m.surface_set_material(0, sh("monte", [{"bajo": Color(0.20, 0.36, 0.22), "alto": Color(0.50, 0.52, 0.56), "cota": 30.0}, {"bajo": Color(0.30, 0.42, 0.42), "alto": Color(0.78, 0.82, 0.90), "cota": 46.0}][k]))
		var bb := m.get_aabb(); var o := pieza(m, g, "Monte%d" % k, Vector3.ZERO, 0, 1, false); var es := maxf(1.0, (valle.ancho + 160.0) / bb.size.x); o.scale = Vector3(es, 1.25, 1); o.position = Vector3(valle.x0 + valle.ancho * 0.5 - bb.get_center().x * es, 0, minf(0.0, valle.z0 - 6.0 - bb.end.z)); k += 1

func agua() -> void:
	if valle.mar: super.agua()
	else: grupo("Agua")

func plataformas() -> void:
	super.plataformas(); var g: Node3D = raiz.get_node("Plataformas"); var me := mallas("plataformas"); for n in me: if not n.ends_with("#t"): viste(me[n], {"verde": "rabo"} if n == "hoja" else {})
	var se: Mesh = viste(mallas("seta")["seta"].duplicate(), {"sombrero": "sombrero_salto", "motas": "motas_salto"}); var i := 0
	for l in N.plataformas:
		var o: Node3D = g.get_node("P%d" % i); i += 1
		match l[0]:
			"seta": pieza(se, o, "Seta", Vector3(0, -0.98, -0.5), l[1], 1.32)
			"nube": pieza(me["nube"], o, "Nube")
