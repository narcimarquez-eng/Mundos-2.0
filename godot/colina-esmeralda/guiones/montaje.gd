extends SceneTree
## Monta escenas/colina.tscn a partir de los modelos y la siembra.
## godot --headless --path . -s guiones/montaje.gd   (después de --import)

var raiz: Node3D
var valle: Dictionary
var materiales := {}
const T := "res://texturas/"

func tex(n: String) -> Texture2D: return load(T + n)
func ruta(n: String) -> String: return "res://modelos/" + n   # montaje_nivel.gd busca antes en la carpeta del nivel
var marco := Vector4(-46, -42, 184, 54)

func sh(nombre: String, par := {}, orden := 0) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://sombreadores/%s.gdshader" % nombre)
	for k in par: m.set_shader_parameter(k, par[k])
	m.render_priority = orden
	return m

func pbr(color: Color, rug: float, metal := 0.0, tx := "", nor := "") -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color; m.roughness = rug; m.metallic = metal
	m.vertex_color_use_as_albedo = true   # oclusión horneada en Blender
	if tx: m.albedo_texture = tex(tx)
	if nor: m.normal_enabled = true; m.normal_texture = tex(nor); m.normal_scale = 0.7
	return m

func prepara_materiales() -> void:
	var roca := {"roca": tex("roca.jpg"), "roca_n": tex("roca_n.jpg"), "musgo": tex("musgo.jpg"), "prado_tx": tex("prado.png"), "vetas": tex("vetas.png")}
	var con := func(extra: Dictionary) -> Dictionary: var d := roca.duplicate(); d.merge(extra, true); return d
	var pie: Array = leer("cascada.json")["pie"]
	var lad := pbr(Color(0.88, 0.70, 0.62), 0.82, 0.0, "ladrillo.jpg")
	lad.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	var oro := pbr(Color(1.0, 0.60, 0.10), 0.26, 0.72); oro.emission_enabled = true; oro.emission = Color(1.0, 0.45, 0.03); oro.emission_energy_multiplier = 0.22
	var astro := pbr(Color(1.0, 0.80, 0.22), 0.3, 0.15); astro.emission_enabled = true; astro.emission = Color(1.0, 0.66, 0.10); astro.emission_energy_multiplier = 0.45
	var ambar := pbr(Color(0.86, 0.34, 0.10), 0.5); ambar.emission_enabled = true; ambar.emission = Color(1.0, 0.5, 0.08); ambar.emission_energy_multiplier = 0.10
	var luz := pbr(Color(1.0, 0.92, 0.40), 0.4); luz.emission_enabled = true; luz.emission = Color(1.0, 0.75, 0.15); luz.emission_energy_multiplier = 0.5
	var coral := pbr(Color(1.0, 0.36, 0.16), 0.4); coral.emission_enabled = true; coral.emission = Color(1.0, 0.25, 0.05); coral.emission_energy_multiplier = 0.35; coral.cull_mode = BaseMaterial3D.CULL_DISABLED
	var rubi := pbr(Color(1.0, 0.10, 0.20), 0.22); rubi.emission_enabled = true; rubi.emission = Color(1.0, 0.05, 0.15); rubi.emission_energy_multiplier = 0.35
	materiales = {
		"corazon": rubi, "salto": sh("cascada", {}, 1), "loto": sh("flor", {"color": Color(1.0, 0.62, 0.80), "fondo": Color(0.92, 0.25, 0.50)}),
		"terreno": sh("terreno", {"mascara": tex("mascara.png"), "cesped": tex("cesped.jpg"), "camino": tex("camino.jpg"), "camino_n": tex("camino_n.jpg"), "roca": tex("roca.jpg"), "prado_tx": tex("prado.png"), "vetas": tex("vetas.png")}),
		"acantilado": sh("roca", con.call({"escala": 0.17, "verde": 0.62, "mojado": Vector3(pie[0], pie[1], pie[2]), "tinte": Color(1.12, 1.04, 0.95)})),
		"roca": sh("roca", con.call({"escala": 0.42, "verde": 0.80, "tinte": Color(1.08, 1.04, 1.0)})),
		"isla": sh("roca", con.call({"escala": 0.48, "verde": 0.92, "ao_fuerza": 0.75, "tinte": Color(1.18, 1.05, 0.92)})),
		"cesped": sh("cesped_isla", {"musgo": tex("musgo.jpg")}),
		"hierba": sh("hierba"),
		"ladrillo": lad, "mortero": pbr(Color(0.80, 0.70, 0.58), 0.95), "oro": oro, "ambar": ambar, "estrella": astro,
		"madera": pbr(Color(1.05, 0.98, 0.9), 0.8, 0.0, "madera.jpg"), "piedra": pbr(Color(1.25, 1.18, 1.06), 0.9, 0.0, "roca.jpg"),
		"tela": sh("tela", {"tela": tex("tela.jpg")}),
		"pie": pbr(Color(0.96, 0.89, 0.74), 0.75), "laminas": pbr(Color(0.90, 0.78, 0.60), 0.85), "sombrero": pbr(Color(0.80, 0.10, 0.07), 0.34), "motas": pbr(Color(1.0, 0.96, 0.87), 0.6),
		"gema": sh("cristal", {"color": Color(0.0, 0.50, 0.22), "borde": Color(0.62, 1.0, 0.80), "brillo": 0.36}),
		"azul": sh("cristal", {"color": Color(0.05, 0.30, 0.98), "borde": Color(0.55, 0.90, 1.0), "brillo": 0.55}),
		"petalo_blanco": sh("flor", {"color": Color(1.0, 0.98, 0.94), "fondo": Color(0.95, 0.88, 0.6)}), "petalo_rosa": sh("flor", {"color": Color(0.96, 0.38, 0.52), "fondo": Color(0.7, 0.1, 0.25)}),
		"petalo_lila": sh("flor", {"color": Color(0.62, 0.50, 0.96), "fondo": Color(0.95, 0.9, 1.0)}), "tallo": sh("flor", {"color": Color(0.25, 0.48, 0.12), "fondo": Color(0.25, 0.48, 0.12)}),
		"rabo": sh("brote", {"claro": Color(0.42, 0.66, 0.14), "hondo": Color(0.10, 0.30, 0.06)}), "verde": sh("brote", {"claro": Color(0.42, 0.66, 0.14), "hondo": Color(0.10, 0.30, 0.06)}), "hoja": sh("brote", {"claro": Color(0.40, 0.74, 0.16), "hondo": Color(0.08, 0.36, 0.08)}), "nervio": sh("brote", {"claro": Color(0.78, 0.92, 0.42), "hondo": Color(0.45, 0.66, 0.2)}),
		"tierra": pbr(Color(1.0, 0.97, 0.92), 0.95, 0.0, "camino.jpg", "camino_n.jpg"), "turbo": coral, "sombrero_salto": pbr(Color(0.30, 0.16, 0.86), 0.28), "motas_salto": luz,
		"centro": pbr(Color(0.98, 0.76, 0.16), 0.7), "corteza": sh("corteza", {"corteza": tex("corteza.jpg"), "corteza_n": tex("corteza_n.jpg")}),
		"flor": sh("follaje", {"hoja": tex("flor_cerezo.png"), "claro": Color(1.0, 0.95, 0.97), "hondo": Color(0.80, 0.50, 0.66)}),
		"roble": sh("follaje", {"hoja": tex("hoja_roble.png"), "claro": Color(0.80, 0.90, 0.72), "hondo": Color(0.30, 0.46, 0.42)}),
		"fresno": sh("follaje", {"hoja": tex("hoja_fresno.png"), "claro": Color(0.84, 0.94, 0.80), "hondo": Color(0.30, 0.48, 0.46)}),
		"hiedra": sh("follaje", {"hoja": tex("hiedra.png"), "claro": Color(0.95, 1.0, 0.75), "hondo": Color(0.5, 0.65, 0.5), "mece": 0.6}),
		"agua": sh("agua", {"mascara": tex("mascara.png"), "ondas": tex("agua_n.jpg"), "pie": Vector3(pie[0], pie[1], pie[2])}),
	}
	for k in materiales: materiales[k].resource_name = k
	materiales["mortero"].vertex_color_use_as_albedo = true
	for n in ["centro"]: materiales[n].vertex_color_use_as_albedo = false

func leer(n: String) -> Dictionary: return JSON.parse_string(FileAccess.get_file_as_string(ruta(n)))

func mallas(archivo: String) -> Dictionary:
	if not ResourceLoader.exists(ruta(archivo + ".glb")): return {}
	var r := {}; var e: Node = (load(ruta(archivo + ".glb")) as PackedScene).instantiate()
	for n in e.find_children("*", "MeshInstance3D", true, false):
		var me: Mesh = n.mesh
		me.resource_name = n.name; r[String(n.name)] = me
		r[String(n.name) + "#t"] = n.transform
	e.free(); return r

func viste(me: Mesh, cambio := {}) -> Mesh:
	for i in me.get_surface_count():
		var o := me.surface_get_material(i); var n := String(o.resource_name) if o else "mat"
		n = cambio.get(n, n)
		if materiales.has(n): me.surface_set_material(i, materiales[n])
		else: push_warning("sin material: " + n)
	return me

func pon(nodo: Node, padre: Node, nombre := "") -> Node:
	if nombre: nodo.name = nombre
	padre.add_child(nodo, true); nodo.owner = raiz; return nodo

func pieza(me: Mesh, padre: Node, nombre: String, pos := Vector3.ZERO, giro := 0.0, esc := 1.0, sombra := true) -> MeshInstance3D:
	var m := MeshInstance3D.new(); m.mesh = me; m.position = pos; m.rotation.y = giro; m.scale = Vector3.ONE * esc
	if not sombra: m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pon(m, padre, nombre); return m

func grupo(nombre: String) -> Node3D: return pon(Node3D.new(), raiz, nombre)

func multi(me: Mesh, filas: Array, padre: Node, nombre: String, sombra := true) -> MultiMeshInstance3D:
	# filas: [Transform3D, Color]
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = me; mm.instance_count = filas.size()
	for i in filas.size():   # redondeado a potencias de 2 (1 mm): no se nota y el archivo comprime mucho mejor
		var tr: Transform3D = filas[i][0]; var s := Vector3.ONE / 512.0; var c: Color = filas[i][1]
		mm.set_instance_transform(i, Transform3D(tr.basis.x.snapped(s), tr.basis.y.snapped(s), tr.basis.z.snapped(s), tr.origin.snapped(s * 0.5)))
		mm.set_instance_custom_data(i, Color(snappedf(c.r, 1.0 / 256), snappedf(c.g, 1.0 / 2048), snappedf(c.b, 1.0 / 2048), snappedf(c.a, 1.0 / 2048)))
	var n := MultiMeshInstance3D.new(); n.multimesh = mm
	if not sombra: n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	pon(n, padre, nombre); return n

func siembra(n: String) -> Array:
	var a := FileAccess.get_file_as_bytes(ruta("s_%s.bin" % n)).to_float32_array(); var r := []
	for i in range(0, a.size(), 6):
		var b := Basis(Vector3.UP, a[i + 3]).scaled(Vector3.ONE * a[i + 4]); r.append([Transform3D(b, Vector3(a[i], a[i + 1], a[i + 2])), Color(a[i + 5], 0, 0, 0)])
	return r

var im_prado: Image; var im_masc: Image
func color_prado(p: Vector3, contacto := true) -> Color:
	# el mismo color que pinta el suelo ahí, para que hierba y suelo se fundan
	if not im_prado: im_prado = tex("prado.png").get_image(); im_masc = tex("mascara.png").get_image(); im_prado.decompress(); im_masc.decompress()
	var u := clampf((p.x - marco.x) / marco.z, 0, 1); var v := clampf((p.z - marco.y) / marco.w, 0, 1)
	var c := im_prado.get_pixel(int(u * (im_prado.get_width() - 1)), int(v * (im_prado.get_height() - 1)))
	var s := lerpf(0.55, 1.0, im_masc.get_pixel(int(u * (im_masc.get_width() - 1)), int(v * (im_masc.get_height() - 1))).b) if contacto else 1.0
	return Color(pow(c.r, 2.2) * s, pow(c.g, 2.2) * s, pow(c.b, 2.2) * s)

func tinta(filas: Array, contacto := true) -> Array:
	for f in filas: var c := color_prado(f[0].origin, contacto); f[1] = Color(f[1].r, c.r, c.g, c.b)
	return filas

func parcelas(hb: Dictionary, n: String, filas: Array, padre: Node, lado: float) -> void:
	# en trozos, para que la gráfica se salte los que no se ven; lejos de la cámara, matas más simples
	if n.begins_with("mata"): tinta(filas)
	var celdas := {}
	for f in filas:
		var k := Vector2i(floori(f[0].origin.x / lado), floori(f[0].origin.z / lado))
		if not celdas.has(k): celdas[k] = []
		celdas[k].append(f)
	var rb := RandomNumberGenerator.new(); rb.seed = 29
	for k in celdas:
		var c: Array = celdas[k]   # barajadas: al bajar la calidad se quitan salteadas, no por zonas
		for i in range(c.size() - 1, 0, -1): var j := rb.randi_range(0, i); var tmp = c[i]; c[i] = c[j]; c[j] = tmp
		var me: Mesh = hb["mata_media" if n == "mata_a" and k.y * lado < -0.1 else n]
		var g := multi(me, celdas[k], padre, "%s_%d_%d" % [n, k.x, k.y], n == "mata_b" and k.y >= 0); g.extra_cull_margin = 0.6

func agrupa(padre: Node, lado: float) -> void:
	# une el decorado fijo por material y zona: muchas menos órdenes de dibujo
	var montones := {}
	for m in padre.find_children("*", "MeshInstance3D", true, false):
		var gt: Transform3D = m.transform; var q: Node = m.get_parent()
		while q != raiz: gt = q.transform * gt; q = q.get_parent()
		var c: Vector3 = gt * m.mesh.get_aabb().get_center(); var fondo := c.z < -21.0; var l := lado * (3.0 if fondo else 1.0)
		for i in m.mesh.get_surface_count():
			var mt: Material = m.mesh.surface_get_material(i); var k := [mt.get_instance_id(), floori(c.x / l), fondo, m.cast_shadow]
			if not montones.has(k): montones[k] = [mt, []]
			montones[k][1].append([m.mesh, i, gt])
		m.get_parent().remove_child(m); m.queue_free()
	for k in montones:
		var st := SurfaceTool.new(); for e in montones[k][1]: st.append_from(e[0], e[1], e[2])
		var o := MeshInstance3D.new(); o.mesh = st.commit(null, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); o.mesh.surface_set_material(0, montones[k][0]); o.cast_shadow = k[3]; pon(o, padre, "Fondo" if k[2] else "Grupo")

func trocea(me: Mesh, lado: float, padre: Node, nombre: String) -> void:
	# parte una malla grande en losetas
	var a := me.surface_get_arrays(0); var v: PackedVector3Array = a[0]; var ix: PackedInt32Array = a[12]; var losas := {}
	for t in range(0, ix.size(), 3):
		var c := (v[ix[t]] + v[ix[t + 1]] + v[ix[t + 2]]) / 3.0; var k := Vector2i(floori(c.x / lado), floori(c.z / lado))
		if not losas.has(k): losas[k] = []
		losas[k].append(t)
	for k in losas:
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var ya := {}; var n := 0
		for t in losas[k]:
			for j in 3:
				var i := ix[t + j]
				if not ya.has(i): ya[i] = n; n += 1; st.set_normal(a[1][i]); st.set_color(a[3][i]); st.add_vertex(v[i])
				st.add_index(ya[i])
		var o := MeshInstance3D.new(); o.mesh = st.commit(null, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES); o.mesh.surface_set_material(0, me.surface_get_material(0)); pon(o, padre, "Fondo" + nombre if (k.y + 1) * lado < -20.0 else nombre)

func halo(padre: Node, pos: Vector3, tam: float, color: Color, fuerza: float) -> void:
	var q := QuadMesh.new(); q.size = Vector2(tam, tam); q.material = sh("halo", {"color": color, "fuerza": fuerza}, 2); pieza(q, padre, "Halo", pos, 0, 1, false)

func _init() -> void: construye()
func construye() -> void:
	valle = leer("valle.json"); prepara_materiales()
	raiz = Node3D.new(); raiz.name = "ColinaEsmeralda"; raiz.set_script(load("res://guiones/colina.gd"))
	var h := FileAccess.get_file_as_bytes("res://modelos/alturas.bin").to_float32_array()
	raiz.alturas = h; raiz.nx = valle.nx; raiz.origen = Vector2(valle.x0, valle.z0); raiz.paso = valle.paso
	var c := PackedVector2Array(); for p in valle.carril: c.append(Vector2(p[0], p[1]))
	raiz.carril = c
	ambiente(); mundo(); vegetacion(); juego_(); plataformas(); pistas(); agua(); personajes()
	var ps := PackedScene.new(); ps.pack(raiz)
	var e := ResourceSaver.save(ps, "res://escenas/colina.scn", ResourceSaver.FLAG_COMPRESS); print("escena: ", error_string(e))
	raiz.free(); quit()

func ambiente() -> void:
	var g := grupo("Ambiente"); var we := WorldEnvironment.new(); var en := Environment.new()
	var sk := Sky.new(); sk.sky_material = sh("cielo", {"nubes": tex("cielo.jpg"), "luna": tex("luna.png")}); sk.radiance_size = Sky.RADIANCE_SIZE_256; sk.process_mode = Sky.PROCESS_MODE_QUALITY
	en.background_mode = Environment.BG_SKY; en.sky = sk
	en.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; en.ambient_light_color = Color(0.70, 0.80, 0.95); en.ambient_light_energy = 0.50; en.ambient_light_sky_contribution = 0.45
	en.tonemap_mode = Environment.TONE_MAPPER_ACES; en.tonemap_exposure = 0.98; en.tonemap_white = 6.0
	en.ssao_enabled = true; en.ssao_radius = 1.1; en.ssao_intensity = 2.0; en.ssao_power = 1.4; en.ssao_light_affect = 0.12
	en.ssil_enabled = true; en.ssil_radius = 4.0; en.ssil_intensity = 0.9
	en.glow_enabled = true; en.glow_intensity = 0.55; en.glow_bloom = 0.04; en.glow_hdr_threshold = 1.05; en.glow_blend_mode = Environment.GLOW_BLEND_MODE_SOFTLIGHT if false else Environment.GLOW_BLEND_MODE_SCREEN
	en.fog_enabled = true; en.fog_mode = Environment.FOG_MODE_DEPTH; en.fog_light_color = Color(0.60, 0.77, 0.94); en.fog_light_energy = 0.95; en.fog_sun_scatter = 0.12; en.fog_density = 0.88; en.fog_depth_begin = 19.0; en.fog_depth_end = 200.0; en.fog_depth_curve = 0.74; en.fog_sky_affect = 0.0
	en.adjustment_enabled = true; en.adjustment_saturation = 1.10; en.adjustment_contrast = 1.10
	we.environment = en; pon(we, g, "Entorno")
	var sol := DirectionalLight3D.new(); sol.light_color = Color(1.0, 0.91, 0.76); sol.light_energy = 1.75; sol.light_angular_distance = 0.6; sol.shadow_enabled = true; sol.shadow_blur = 1.3; sol.shadow_opacity = 0.93
	sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS; sol.directional_shadow_max_distance = 75.0; sol.directional_shadow_split_1 = 0.18; sol.directional_shadow_split_2 = 0.32; sol.directional_shadow_split_3 = 0.55; sol.shadow_normal_bias = 1.4
	sol.look_at_from_position(Vector3.ZERO, Vector3(0.66, -0.66, -0.36)); pon(sol, g, "Sol")
	var re := DirectionalLight3D.new(); re.light_color = Color(0.72, 0.82, 1.0); re.light_energy = 0.30; re.light_specular = 0.2; re.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY; re.look_at_from_position(Vector3.ZERO, Vector3(-0.7, 0.18, -0.65)); pon(re, g, "Relleno")

func mundo() -> void:
	var g := grupo("Escenario"); var t := mallas("terreno")
	var mo := mallas("montes"); var k := 0
	for n in ["monte0", "monte1"]:
		var m: Mesh = mo[n]; m.surface_set_material(0, sh("monte", [{"bajo": Color(0.20, 0.36, 0.22), "alto": Color(0.50, 0.52, 0.56), "cota": 30.0}, {"bajo": Color(0.30, 0.42, 0.42), "alto": Color(0.78, 0.82, 0.90), "cota": 46.0}][k])); pieza(m, g, "Monte%d" % k, Vector3.ZERO, 0, 1, false); k += 1
	var r := mallas("rocas"); for n in r: if not n.ends_with("#t"): viste(r[n])
	var gr: Node3D = pon(Node3D.new(), g, "Rocas")
	for s in valle.sitios.roca: pieza(r["roca%d" % (int(s[5]) % 8)], gr, "Roca", Vector3(s[0], s[1] - 0.09 * s[4], s[2]), s[3], s[4])
	var il := viste(mallas("isla_lejos")["isla_lejos"], {"roca": "isla"})
	for s in [[-3.4, 13.2, -47.0, 0.4, 1.7]]: pieza(il, g, "IslaLejana", Vector3(s[0], s[1], s[2]), s[3], s[4])
	agrupa(g, 16.0); trocea(viste(t["terreno"]), 13.0, g, "Terreno"); trocea(viste(t["acantilado"], {"roca": "acantilado"}), 26.0, g, "Acantilado")

func vegetacion() -> void:
	var g := grupo("Vegetacion"); var a := mallas("arboles"); for n in a: if not n.ends_with("#t"): viste(a[n])
	for t in ["cerezo", "roble", "fresno", "mata_roble", "mata_flor"]:
		for s in valle.sitios[t]: pieza(a[t], g, t.to_pascal_case(), Vector3(s[0], s[1], s[2]), s[3], s[4])
	pieza(a["fresno"], g, "FresnoIsla", Vector3(-3.6, 13.3, -47.0), 1, .52); pieza(a["mata_flor"], g, "MataIsla", Vector3(-2.2, 13.35, -46.6), 1, 1.0)
	var rn := RandomNumberGenerator.new(); rn.seed = 5
	# pinsapos del repositorio en la ladera del fondo
	var p := mallas("pinsapo"); var q := [[-13.5, -33.5, .55], [-17, -35.5, .72], [-21, -33, .62], [-25, -35, .8], [-30, -31, .75], [17, -33, .62], [20.5, -35, .8], [24.5, -32, .7], [29, -30, .8], [-34, -27, .8], [33, -26, .85], [-9.8, -35.5, .5], [36, -31, .7], [40.5, -33, .8], [46, -30, .75], [52, -29, .8], [57.5, -26, .7], [63, -28, .85], [69, -24, .8]]
	for n in ["tronco_medio", "copa_medio"]:
		var m: Mesh = p[n]; var o: BaseMaterial3D = m.surface_get_material(0); var mt: Material
		if n == "copa_medio": mt = sh("follaje", {"hoja": o.albedo_texture, "claro": Color(1.25, 1.35, 0.95), "hondo": Color(1.0, 1.15, 0.95), "corte": 0.35, "mece": 0.5})
		else: o.roughness = 1.0; mt = o
		m.surface_set_material(0, mt)
		for s in q: 
			var tr: Transform3D = Transform3D(Basis(Vector3.UP, s[0]).scaled(Vector3.ONE * s[2]), Vector3(s[0], raiz.altura(s[0], s[1]) - .1, s[1])) * p[n + "#t"]
			var mi := pieza(m, g, "Pinsapo"); mi.transform = tr
	var hb := mallas("hierba"); for n in hb: if not n.ends_with("#t"): viste(hb[n])
	var cesped: Node3D = pon(Node3D.new(), g, "Hierba")
	raiz.mat_hierba = materiales["hierba"]; raiz.mata_ligera = hb["mata_media"]; raiz.mata_fina = hb["mata_fina"]
	for n in ["mata_a", "mata_b", "mata_lejos", "margarita", "amapola", "campanilla"]:
		var lado: float = {"mata_a": 7.0, "mata_b": 12.0}.get(n, 24.0)
		parcelas(hb, n, siembra(n) + siembra(n + "_izq") + siembra(n + "_der") + siembra(n + "_fin"), cesped, lado)
	# césped sobre la isla de la gema
	var ma: Mesh = hb["mata_a"].duplicate(); var fi := []; mallas_hierba = ma
	for i in 620:
		var an := rn.randf() * TAU; var rr := sqrt(rn.randf()) * .97; var b := 1 + .10 * sin(an * 3 + 1) + .06 * sin(an * 5 + 2)
		fi.append([Transform3D(Basis(Vector3.UP, rn.randf() * TAU).scaled(Vector3.ONE * rn.randf_range(.42, .72)), Vector3(cos(an) * rr * b * 1.75, .13 - .11 * pow(rr, 4), sin(an) * rr * b * 1.15) + ISLA), Color(rn.randf(), 0, 0, 0)])
	multi(ma, tinta(fi, false), cesped, "Isla", false)
	for w0 in [[-14.2, 3.55, .74], [-18.4, 4.75, .74]]:
		var z: Vector3 = raiz.en_carril(w0[0]); ISLAS.append([Vector3(w0[0], z.y + w0[1], z.z), w0[2]])
	fi = []
	var rp := RandomNumberGenerator.new(); rp.seed = 17   # aparte, para no mover lo que va detrás
	for b in ISLAS:
		for i in 340:
			var an := rp.randf() * TAU; var rr := sqrt(rp.randf()) * .97; var w := 1 + .10 * sin(an * 3 + 1) + .06 * sin(an * 5 + 2)
			fi.append([Transform3D(Basis(Vector3.UP, rp.randf() * TAU).scaled(Vector3.ONE * rp.randf_range(.36, .6)), Vector3(cos(an) * rr * w * 1.75, .13 - .11 * pow(rr, 4), sin(an) * rr * w * 1.15).rotated(Vector3.UP, b[0].x) * b[1] + b[0]), Color(rp.randf(), 0, 0, 0)])
	multi(ma, tinta(fi, false), cesped, "IslasPaso", false)
	# matas, hiedra y pinsapos en la cornisa del acantilado
	var co: Array = JSON.parse_string(FileAccess.get_file_as_string("res://modelos/cornisa.json"))
	for c in co:
		if absf(c[0] - 7.5) < 2.6 or c[0] < -34 or c[0] > 128: continue
		var v := Vector3(c[0], c[1], c[2]); var az := rn.randf()
		if az < .55: pieza(a["mata_roble"], g, "MataCornisa", v + Vector3(0, -.25, -.6), rn.randf() * 6., rn.randf_range(1.1, 2.0))
		if az > .4 and az < .8: pieza(a["hiedra"], g, "Hiedra", v + Vector3(0, .15, .25), rn.randf_range(-.3, .3), rn.randf_range(.9, 1.5))
		if az > .8 and absf(c[0] - 7.5) > 5: pieza(a["fresno"], g, "FresnoCornisa", v + Vector3(0, -.3, -2.6), rn.randf() * 6., rn.randf_range(.55, .8))
	agrupa(g, 16.0)

const ISLA := Vector3(6.55, 3.3, -1.0)
var ISLAS := []

func juego_() -> void:
	var g := grupo("Objetos"); var pz := mallas("piezas"); for n in pz: if not n.ends_with("#t"): viste(pz[n])
	var bl := mallas("bloque"); for n in bl: if not n.ends_with("#t"): viste(bl[n])
	var xb := [-2.35, -1.33, -.31]; var zb: float = raiz.en_carril(-1.3).z
	var gb: Node3D = pon(Node3D.new(), g, "Bloques")
	for i in 3: pieza(bl["estrella" if i == 1 else "ladrillos"], gb, "Bloque", Vector3(xb[i], 3.0, zb), 0, 1)
	var pr := pieza(viste(mallas("premio")["premio"]), g, "Premio", Vector3(-1.3, -3, zb)); halo(pr, Vector3.ZERO, 1.7, Color(1.0, .8, .25), .30)
	var so := PackedVector4Array()   # los tres primeros son los bloques que se golpean
	for i in 3: so.append(Vector4(xb[i] - .51, xb[i] + .51, 3.0, 4.0))
	# escalones de la izquierda: dos alturas de ladrillo y dos islas, para medir el salto
	for b in [[-12.42, 1], [-11.4, 2]]:
		var q: Vector3 = raiz.en_carril(b[0]); var y0: float = raiz.en_carril(-11.9).y - .06
		for k in b[1]: pieza(bl["ladrillos"], g, "Escalon", Vector3(b[0], y0 + k, q.z), 0, 1)
		so.append(Vector4(b[0] - .5, b[0] + .5, y0 - 1.0, y0 + b[1]))
	for b in ISLAS + [[ISLA, 1.0]]:
		var q: Vector3 = b[0]; var e: float = b[1]
		for c in [[1.6, -.35, .13], [1.15, -.8, -.35], [.6, -1.3, -.8]]: so.append(Vector4(q.x - c[0] * e, q.x + c[0] * e, q.y + c[1] * e, q.y + c[2] * e))
	raiz.solidos = so
	var co: Node3D = pon(Node3D.new(), g, "Corazones"); var fm := mallas("final"); viste(fm["corazon"]); viste(fm["meta"])
	for q in [[55.0, 4.45], [67.2, 0.0], [106.2, 4.85]]:
		var p: Vector3 = raiz.en_carril(q[0]); p.y = p.y + q[1] if q[1] else .35; pieza(fm["corazon"], co, "Corazon", p, .3, .85); halo(co, p + Vector3(0, .34, 0), 2.0, Color(1.0, .35, .45), .30)
	pieza(fm["meta"], g, "Meta", raiz.en_carril(preload("res://guiones/juego.gd").META))
	var bd := mallas("bandera"); var s: Array = valle.sitios.bandera[0]; viste(bd["poste"]); viste(bd["tela"])
	var s2: Array = valle.sitios.bandera[1]; pieza(bd["poste"], g, "Poste2", Vector3(s2[0], s2[1] - .03, s2[2])); pieza(bd["tela"], g, "Bandera2", Vector3(s2[0], s2[1] - .03, s2[2]))
	pieza(bd["poste"], g, "Poste", Vector3(s[0], s[1] - .03, s[2])); pieza(bd["tela"], g, "Bandera", Vector3(s[0], s[1] - .03, s[2]))
	var az: Node3D = pon(Node3D.new(), g, "PiezasAzules")
	for i in 4:
		var x := -6.8 + i * .5; var p: Vector3 = raiz.en_carril(x) + Vector3(0, .95 + .42 * sin((i + .5) / 4. * PI), 0); pieza(pz["pieza"], az, "Pieza", p, i * .5); halo(az, p + Vector3(0, .32, 0), 1.35, Color(.22, .58, 1.0), .34)
	var se := viste(mallas("seta")["seta"]); var an: Node3D = pon(Node3D.new(), g, "Anillos")
	for q in valle.sitios.seta:
		pieza(se, g, "Seta", Vector3(q[0], q[1], q[2]), q[3], q[4]); var p := Vector3(q[0], q[1] + .74 * q[4] + .52, q[2] + .1); pieza(pz["anillo"], an, "Anillo", p, .5); halo(an, p + Vector3(0, .33, 0), 1.35, Color(1.0, .62, .15), .20)
	# más anillos, en el tramo de la izquierda: [x, altura sobre el camino]
	for q in [[-18.3, .5], [-17.6, .5], [-16.3, 2.6], [-16.3, 3.5], [-16.3, 4.4], [-14.7, 4.05], [-13.7, 4.05], [-12.42, 1.65], [-11.4, 2.65], [-9.6, .55], [-8.9, .9], [-8.1, .9], [-7.4, .55], [-8.5, 6.6], [-5.55, 5.0], [-3.95, 4.9], [1.25, 5.65], [2.95, 6.75], [4.65, 7.65], [5.6, 6.6], [6.2, 5.4]]:
		var p: Vector3 = raiz.en_carril(q[0]); p.y += q[1]; pieza(pz["anillo"], an, "Anillo", p, .5); halo(an, p + Vector3(0, .33, 0), 1.35, Color(1.0, .62, .15), .20)
	# tramo de la derecha: sobre los toboganes, en los loops y en el vuelo de la rampa
	var pi := leer("pistas.json"); var ar: Array[Vector2] = []
	for n in [["tobogan", 4], ["olas", 7]]:
		var d: Array = pi.pistas[n[0]]
		for i in n[1]: var u: float = (i + .7) / (n[1] + .4); ar.append(Vector2(lerpf(d[0], d[1], u), d[2][int(u * (d[2].size() - 1))] + .75))
	for r in pi.rulos: for i in 9: var a: float = TAU * (i + 1) / 10.0; ar.append(Vector2(r[0] + sin(a) * (r[2] - .85), r[1] + r[2] - .33 - cos(a) * (r[2] - .85)))
	for q in [[26.8, 3.1], [27.7, 3.65], [28.6, 3.75], [29.5, 3.5]]: ar.append(Vector2(q[0], raiz.en_carril(q[0]).y + q[1]))
	for x in [49.0, 50.2, 53.2, 57.0, 58.2, 63.9, 65.0, 66.4, 68.0, 69.6, 71.0, 72.4, 76.2, 77.8, 79.4, 81.0, 82.6, 84.2, 85.8, 87.4, 101.0, 102.6, 102.6, 104.4, 105.6]:
		var y: float = raiz.en_carril(x).y + .5
		if x == 53.2: y = raiz.en_carril(x).y + 4.1
		if x == 104.4: y = raiz.en_carril(x).y + 4.35
		if x > 63.5 and x < 72.5: y = 5.95 if x in [65.0, 68.0, 71.0] else 6.7
		if x == 102.6: y += 1.8 + (1.0 if ar[-1].x == 102.6 else 0.0)
		ar.append(Vector2(x, y))
	for x in [64.9, 69.4]: ar.append(Vector2(x, .35))
	for i in 9: var u := (i - 4) / 4.4; ar.append(Vector2(94.5 + u * 4.6, -2.6 + 2.3 * (1 - u * u)))
	for q in ar: var p: Vector3 = raiz.en_carril(q.x); p.y = q.y; pieza(pz["anillo"], an, "Anillo", p, .5); halo(an, p + Vector3(0, .33, 0), 1.35, Color(1.0, .62, .15), .20)
	pieza(viste(mallas("isla")["isla"], {"roca": "isla"}), g, "Isla", ISLA)
	for b in ISLAS: pieza(g.get_node("Isla").mesh, g, "IslaPaso", b[0], b[0].x, b[1])
	var ge: Node3D = pon(Node3D.new(), g, "Gema"); pieza(pz["gema"], ge, "Gema", ISLA + Vector3(-.1, .62, .15), 0, 1.25); halo(ge, ISLA + Vector3(-.1, 1.0, .15), 2.1, Color(.25, 1.0, .58), .30)
	pieza(pz["gema"], ge, "Gema", ISLAS[1][0] + Vector3(0, .5, 0), 0, 1.25); halo(ge, ISLAS[1][0] + Vector3(0, .9, 0), 2.1, Color(.25, 1.0, .58), .30)
	mancha(g, ISLA + Vector3(-.1, .17, .15), .7, .55, "SombraGema")

func plataformas() -> void:
	var g := grupo("Plataformas"); var L := preload("res://guiones/plataformas.gd"); var me := mallas("plataformas"); for n in me: if not n.ends_with("#t"): viste(me[n], {"verde": "rabo"} if n == "hoja" else {})
	var se: Mesh = viste(mallas("seta")["seta"].duplicate(), {"sombrero": "sombrero_salto", "motas": "motas_salto"}); var i := 0
	var rn := RandomNumberGenerator.new(); rn.seed = 77; var nen: Mesh = viste(mallas("final")["nenufar"])
	for l in L.LISTA:
		var p: Vector3 = raiz.en_carril(l[1]); var n: Node3D
		match l[0]:
			"seta":
				p.z -= .5; if L.en_rio(l[1]) >= 0: p.y = l[2] - .98
				n = pieza(se, g, "P%d" % i, p, l[1], 1.32); mancha(g, p + Vector3(0, .03, 0), 1.9, .6, "SombraSeta")
			"nenufar": n = pieza(nen, g, "P%d" % i, Vector3(l[1], l[2], p.z), l[1])
			"islote":
				n = pon(Node3D.new(), g, "P%d" % i); n.position = Vector3(l[1], l[2], p.z); pieza(raiz.get_node("Objetos/Isla").mesh, n, "Islote", Vector3(0, -.09, 0), 2.0, .5); var fi := []
				for k in 200:
					var an := rn.randf() * TAU; var rr := sqrt(rn.randf()) * .93; var w := 1 + .10 * sin(an * 3 + 1) + .06 * sin(an * 5 + 2)
					fi.append([Transform3D(Basis(Vector3.UP, rn.randf() * TAU).scaled(Vector3.ONE * rn.randf_range(.26, .42)), Vector3(cos(an) * rr * w * .875, .06 - .055 * pow(rr, 4), sin(an) * rr * w * .575).rotated(Vector3.UP, 2.0) + Vector3(0, -.09, 0)), Color(rn.randf(), .055, .20, .028)])
				multi(mallas_hierba, fi, n, "Hierba", false); halo(n, Vector3(0, -.75, .1), 1.5, Color(.35, .8, 1.0), .22)
			_: n = pieza(me[l[0]], g, "P%d" % i, Vector3(l[1], l[2] + (0.0 if L.en_rio(l[1]) >= 0 else p.y), p.z), 0.0)
		i += 1
	var q: Vector3 = raiz.en_carril(L.NORIA.x) + Vector3(0, L.NORIA.y, 0); pieza(me["rueda"], g, "Rueda", q + Vector3(0, 0, -.80)); pieza(me["soporte"], g, "Soporte", q + Vector3(0, 0, -.80))
	var z: float = raiz.en_carril(1.25).z; var tl := pieza(me["tallo"], g, "Tallo", Vector3(0, 0, z)); tl.visible = false; tl.extra_cull_margin = 1.0
	# la semilla: un brote que brilla sobre los bloques y avisa de la sorpresa
	var s := pieza(viste(mallas("piezas")["gema"].duplicate(), {"gema": "motas_salto"}), g, "Semilla", Vector3(.02, 4.02, zbloques()), 0, .55); halo(s, Vector3(0, .5, 0), 2.6, Color(.7, 1.0, .3), .30)

func pistas() -> void:
	var g := grupo("Pistas"); var me := mallas("pistas"); var d := leer("pistas.json"); raiz.pistas = []; raiz.rulos = d.rulos
	for n in me: if not n.ends_with("#t"): viste(me[n])
	for n in d.pistas: raiz.pistas.append([d.pistas[n][0], d.pistas[n][1], PackedFloat32Array(d.pistas[n][2])]); pieza(me[n], g, n.capitalize())
	raiz.muros = PackedVector4Array(); for w in d.muros: raiz.muros.append(Vector4(w[0], w[1], w[2], w[3]))
	for r in preload("res://guiones/plataformas.gd").RIOS:   # las orillas son paredes: no se sube andando desde el agua
		for l in [-1.0, 1.0]: var e: float = r[0] + l * (r[1] + .3); raiz.muros.append(Vector4(minf(e, e + l * 1.2), maxf(e, e + l * 1.2), -30.0, raiz.en_carril(e + l * .25).y - .02))
	for i in d.rulos.size(): pieza(me["rulo%d" % i], g, "Rulo%d" % i)
	var fi := []; var rn := RandomNumberGenerator.new(); rn.seed = 51
	for q in d.hierba:   # brota siguiendo la curva, también de lado
		var y := Vector3(q[3], q[4], q[5]).normalized(); var x := y.cross(Vector3.BACK if absf(y.z) < .8 else Vector3.RIGHT).normalized().rotated(y, rn.randf() * TAU)
		fi.append([Transform3D(Basis(x, y, x.cross(y)).scaled(Vector3.ONE * q[6]), Vector3(q[0], q[1], q[2])), Color(rn.randf(), 0, 0, 0)])
	for n in 3:   # por zonas, para no dibujar lo que no se ve
		var z := fi.filter(func(f): return [f[0].origin.x < 21.5, f[0].origin.x >= 21.5 and f[0].origin.x < 38.4, f[0].origin.x >= 38.4][n]); multi(raiz.mata_ligera, tinta(z, false), g, "HierbaViva%d" % n, false)
	var i := 0
	for x in preload("res://guiones/plataformas.gd").TURBOS:
		var p: Vector3 = raiz.en_carril(x); var t := pieza(me["turbo"], g, "Turbo%d" % i, p + Vector3(0, .05, 0)); t.rotation.x = .16; halo(g, p + Vector3(0, .35, .1), 2.2, Color(1.0, .5, .2), .26); i += 1

var mallas_hierba: Mesh
func zbloques() -> float: return raiz.en_carril(-1.3).z

func mancha(padre: Node, pos: Vector3, tam: float, fuerza: float, nombre: String) -> MeshInstance3D:
	var q := PlaneMesh.new(); q.size = Vector2(tam, tam); q.material = sh("sombra", {"fuerza": fuerza}, 1); return pieza(q, padre, nombre, pos, 0, 1, false)

func agua() -> void:
	var g := grupo("Agua"); var a := PlaneMesh.new(); a.size = Vector2(66, 24); a.material = materiales["agua"]; pieza(a, g, "Poza", Vector3(-14, valle.nivel, -27), 0, 1, false)
	var j := leer("cascada.json"); var m := mallas("cascada"); var i := 0
	for n in ["caida", "velo_i", "velo_d"]:
		var me: Mesh = m[n]; var y: float = j.labio[1] - j.pie[1] + 5.0; me.surface_set_material(0, sh("cascada", {"largo": y, "ancho": [3.2, .9, .95][i], "densidad": [1.0, .55, .55][i]}, 1)); pieza(me, g, n.to_pascal_case(), Vector3.ZERO, 0, 1, false); i += 1
	var fm := mallas("final"); var rs: Array = JSON.parse_string(FileAccess.get_file_as_string("res://modelos/rios.json")); var L := preload("res://guiones/plataformas.gd"); i = 0
	for r in rs:
		for k in 3: assert(is_equal_approx(r[k], L.RIOS[i][k]))
		pieza(viste(fm["rio%d" % i]), g, "Rio%d" % i, Vector3.ZERO, 0, 1, false)
		var sa: Mesh = fm["salto%d" % i]; sa.surface_set_material(0, sh("cascada", {"largo": [6.91, 12.77, 10.89][i], "ancho": r[1] * 1.2, "densidad": 1.0}, 1)); pieza(sa, g, "Salto%d" % i, Vector3.ZERO, 0, 1, false); i += 1
	var q := QuadMesh.new(); q.size = Vector2(2, 2); q.material = sh("bruma", {}, 3); var f := []; var rn := RandomNumberGenerator.new(); rn.seed = 3
	for k in 26: f.append([Transform3D(Basis(), Vector3(j.pie[0] + rn.randf_range(-2.4, 2.4), j.pie[1] + .1, j.pie[2] + rn.randf_range(.2, 1.4))), Color(rn.randf(), rn.randf(), rn.randf(), rn.randf())])
	var b := multi(q, f, g, "Bruma", false); b.custom_aabb = AABB(Vector3(-8, 0, -45), Vector3(30, 14, 20))
	for r in rs:
		f = []
		for k in 12: f.append([Transform3D(Basis(), Vector3(r[0] + 1.1 * sin(r[3] * .33) + rn.randf_range(-.8, .8) * r[1], r[2] + .1, r[3] + rn.randf_range(.5, 1.4))), Color(rn.randf(), rn.randf(), rn.randf(), rn.randf())])
		b = multi(q, f, g, "BrumaRio", false); b.custom_aabb = AABB(Vector3(r[0] - 7, r[2] - 2, r[3] - 4), Vector3(14, 9, 9))
	var p := QuadMesh.new(); p.size = Vector2(.105, .075); p.material = sh("petalos"); f = []
	for k in 90: f.append([Transform3D(Basis(), Vector3(rn.randf_range(-14, -5.5), rn.randf_range(3.4, 6.4), rn.randf_range(-8, 1.5))), Color(rn.randf(), rn.randf(), rn.randf(), rn.randf())])
	b = multi(p, f, g, "Petalos", false); b.custom_aabb = AABB(Vector3(-20, -3, -12), Vector3(45, 14, 24))

func personajes() -> void:
	var g := grupo("Personajes")
	for d in [["Miko", "miko", -19.3, .92], ["Mariquin", "mariquin", 4.2, .95], ["Mariquin3", "mariquin", 61.5, .95], ["Mariquin4", "mariquin", 107.5, .95], ["Mariquin2", "mariquin", -13.6, .95]]:
		var n: Node3D = load("res://personajes/%s.glb" % d[1]).instantiate(); n.position = raiz.en_carril(d[2]); n.scale = Vector3.ONE * d[3]; pon(n, g, d[0]); mancha(g, n.position + Vector3(0, .03, 0), 1.15 if d[1] == "miko" else 1.45, .62, "Sombra" + d[0])
	var c := Camera3D.new(); c.fov = 36; c.near = .3; c.far = 400; c.current = true; c.position = Vector3(0, 3.7, 15.2); var ca := CameraAttributesPractical.new(); ca.dof_blur_far_enabled = true; ca.dof_blur_far_distance = 24.0; ca.dof_blur_far_transition = 30.0; ca.dof_blur_near_enabled = true; ca.dof_blur_near_distance = 9.0; ca.dof_blur_near_transition = 4.0; ca.dof_blur_amount = 0.007; c.attributes = ca; pon(c, raiz, "Camara")
