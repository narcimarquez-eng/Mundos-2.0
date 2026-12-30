extends "res://guiones/montaje_nivel.gd"
## Niveles de riscos y mar: NIVEL=n21 godot … -s guiones/montaje_costa.gd. La roca sale entera de blender/costa.py; el mar está en y = 0.

func prepara_materiales() -> void:
	super.prepara_materiales(); var r := {"roca": tex("risco_estratos.jpg"), "roca2": tex("risco_ocre.jpg"), "roca_n": tex("risco_estratos_n.jpg"), "camino": tex("camino.jpg"), "prado_tx": tex("prado.png"), "musgo": tex("musgo.jpg"), "vetas": tex("vetas.png"), "marco": marco}
	materiales["risco"] = sh("risco", r); var l := r.duplicate(); l["lejos"] = 1.0; materiales["risco_lejos"] = sh("risco", l)
	for q in [["pPiedra", "cPiedra", Color(1.25, 1.2, 1.1)], ["pCal", "cMuro", Color(1.05, 1.05, 1.05)], ["pMadera", "cMadera", Color(1.5, 1.3, 1.1)], ["pLona", "sabana", Color(0.98, 0.93, 0.82)]]: var m: StandardMaterial3D = materiales[q[1]].duplicate(); m.albedo_color = q[2]; m.vertex_color_is_srgb = true; m.cull_mode = BaseMaterial3D.CULL_DISABLED if q[0] == "pLona" else BaseMaterial3D.CULL_BACK; materiales[q[0]] = m
	materiales["pHierro"] = pbr(Color(0.16, 0.18, 0.20), 0.5, 0.6); var le := pbr(Color(1.0, 0.95, 0.82), 0.25); le.emission_enabled = true; le.emission = Color(1.0, 0.78, 0.40); le.emission_energy_multiplier = 0.02; materiales["pLente"] = le
	var cr := pbr(Color(0.80, 0.92, 0.96, 0.25), 0.1); cr.vertex_color_use_as_albedo = false; cr.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; cr.cull_mode = BaseMaterial3D.CULL_DISABLED; materiales["pCristal"] = cr
	for k in ["sabana", "cPosta"]: materiales[k].vertex_color_is_srgb = true
	materiales["sabana"].cull_mode = BaseMaterial3D.CULL_DISABLED

func mundo() -> void:
	var en: Environment = raiz.get_node("Ambiente/Entorno").environment; en.sky.radiance_size = Sky.RADIANCE_SIZE_32; en.fog_depth_begin = 30.0; en.fog_depth_end = 420.0; en.fog_density = 0.80
	var g := grupo("Escenario"); trocea(viste(mallas("costa")["costa"]), 16.0, g, "Risco"); var r := mallas("rocas"); for n in r: if not n.ends_with("#t"): viste(r[n], {"roca": "risco"})
	for s in valle.sitios.roca: pieza(r["roca%d" % (int(s[5]) % 8)], g, "Roca", Vector3(s[0], s[1] - 0.12 * s[4], s[2]), s[3], s[4])
	var mb: StandardMaterial3D = materiales["cMadera"].duplicate(); mb.uv1_scale = mb.uv1_scale * 0.36; mb.albedo_color = Color(1.75, 1.36, 0.98); materiales["cBarco"] = mb
	var ba := mallas("barco"); for n in ba: if not n.ends_with("#t"): viste(ba[n], {"cMadera": "cBarco"})
	for b in N.barcos: var p := suelo(b[0], 0.0); p.z = raiz.en_carril((b[0] + b[1]) * 0.5).z; pieza(ba["barco"], g, "Barco", p)
	if N.faro: var pc := suelo(5.6, alto(5.6)); pc.z -= 1.5; pieza(ba["cartel"], g, "Cartel", pc, 0.12, 1.15)
	if N.faro: faro(g, r)
	var rn := RandomNumberGenerator.new(); rn.seed = 9; var fi := []
	for k in 16: fi.append([Transform3D(Basis.from_scale(Vector3.ONE * rn.randf_range(0.9, 1.3)), Vector3(rn.randf_range(0.0, N.largo), rn.randf_range(9.0, 13.0), rn.randf_range(-26.0, -8.0))), Color(rn.randf(), rn.randf(), rn.randf(), rn.randf())])
	ba["gaviota"].surface_set_material(0, sh("gaviota")); if ba["gaviota"].get_surface_count() > 1: ba["gaviota"].surface_set_material(1, sh("gaviota"))
	var gm := multi(ba["gaviota"], fi, g, "Gaviotas", false); gm.custom_aabb = AABB(Vector3(-20, 0, -45), Vector3(N.largo + 40.0, 35, 50))
	var ve: Array = (N.costa if N.get("costa") else {}).get("veleros", [["velero_a", N.largo * 0.2, -74.0, 0.5], ["velero_b", N.largo * 0.7, -92.0, -0.6]])
	for v in ve: var m := mallas("puerto/" + v[0]); for n in m: if not n.ends_with("#t"): pieza(viste(m[n]), g, "Velero", Vector3(v[1], -0.2, v[2]), v[3] + PI / 2, 1.2, false)

func faro(g: Node3D, r: Dictionary) -> void:
	# el faro del creador de mundos, sobre el islote del final
	var fa := mallas("puerto/faro"); for n in fa: if not n.ends_with("#t"): viste(fa[n])
	var f: Array = N.faro; var pf := Vector3(f[0], f[1] - 0.1, raiz.en_carril(f[0]).z + f[2])
	for n in fa: if not n.ends_with("#t"): pieza(fa[n], g, {"pLente": "Lente"}.get(n, "Faro"), pf, 0.0, 1.0, n not in ["pLente", "pCristal"])
	var foco := pf + Vector3(0, 13.69, 0); halo(g, foco, 9.0, Color(1.0, 0.78, 0.40), 0.9); g.get_child(-1).name = "HaloFaro"; halo(g, foco, 26.0, Color(1.0, 0.70, 0.35), 0.35); g.get_child(-1).name = "HaloFaro2"
	var hz: Node3D = pon(Node3D.new(), g, "Haz"); hz.position = foco; var co := CylinderMesh.new(); co.top_radius = 0.5; co.bottom_radius = 6.5; co.height = 60.0; co.cap_top = false; co.cap_bottom = false; co.radial_segments = 24; co.material = sh("haz", {}, 5); hz.visible = false
	for k in 2: var o := pieza(co, hz, "Cono%d" % k, Vector3([30.0, -30.0][k], 0, 0), 0, 1, false); o.rotation.z = [PI / 2, -PI / 2][k]
	# el mismo faro a lo lejos, en su peñón
	var le: Node3D = pon(Node3D.new(), g, "FaroLejos")
	for q in [[0, Vector3(0, -3.0, 0), 13.0, 0.4], [3, Vector3(-11, -4.0, -3), 9.0, 2.0], [5, Vector3(12, -3.0, 2), 7.0, 4.0]]: var rm: Mesh = r["roca%d" % q[0]].duplicate(); rm.surface_set_material(0, materiales["risco_lejos"]); var bb := rm.get_aabb(); var o := pieza(rm, le, "Penon", q[1], q[3], 1.0, false); o.scale = Vector3(q[2], q[2] * 0.75, q[2]) / maxf(bb.size.x, bb.size.z) * 2.0
	for n in fa: if not n.ends_with("#t") and n not in ["pLente", "pCristal"]: pieza(fa[n], le, "FaroL", Vector3(0, 5.0, 0), 0.4, 1.35, false)

func agua() -> void:
	## Una sola lámina, con más malla cerca, donde se ven las olas.
	var xs := []; var zs := []; var x := -140.0; while x <= N.largo + 260.0: xs.append(x); x += 1.6 if x > -22.0 and x < N.largo + 20.0 else 12.0
	var z := 44.0; while z > -72.0: zs.append(z); z -= 1.2 if z > -24.0 else 5.0
	zs.append_array([-78.0, -520.0])
	var g := grupo("Agua"); var par := {"orilla": load(dir + "orilla.png"), "ondas": tex("agua_n.jpg"), "marco": marco}; var w := xs.size(); var c := zs.size() - 2
	for q in [["Mar", zs.slice(0, c + 1), "mar"], ["MarLejos", zs.slice(c), "mar_lejos"]]:
		var v := PackedVector3Array(); var no := PackedVector3Array(); var ix := PackedInt32Array()
		for b in q[1]: for a in xs: v.append(Vector3(a, 0, b)); no.append(Vector3.UP)
		for j in q[1].size() - 1: for i in w - 1: var k: int = j * w + i; ix.append_array([k, k + w, k + 1, k + 1, k + w, k + w + 1])
		var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_NORMAL] = no; a[Mesh.ARRAY_INDEX] = ix; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); m.surface_set_material(0, sh(q[2], par, 0)); pieza(m, g, q[0], Vector3.ZERO, 0, 1, false)

func bosque() -> void: pass   # aquí el fondo es el mar

func plataformas() -> void:
	var g := grupo("Plataformas"); var bo := []; for n in ["barca_a", "barca_b", "barca_c"]: bo.append(mallas("puerto/" + n)); for k in bo[-1]: if not k.ends_with("#t"): viste(bo[-1][k])
	var me := mallas("plataformas"); viste(me["nube"]); var rep: Mesh = viste(mallas("plantilla")["repisa"]); var i := 0; var j := 0
	var se: Mesh = viste(mallas("seta")["seta"].duplicate(), {"sombrero": "sombrero_salto", "motas": "motas_salto"})
	for l in N.plataformas:
		var o: Node3D = pon(Node3D.new(), g, "P%d" % i); o.position = suelo(l[1], l[2]); i += 1
		if l[0] == "barca":
			for k in bo[j % 3]: if not k.ends_with("#t"): pieza(bo[j % 3][k], o, "Casco", Vector3(0, -0.44, 0), PI / 2, 1.0)
			j += 1
		elif l[0] == "seta": pieza(se, o, "Seta", Vector3(0, -0.98, -0.5), l[1], 1.32)
		elif l[0] == "nube": pieza(me["nube"], o, "Nube")
		elif l[0] == "repisa": pieza(rep, o, "Repisa")

func pistas() -> void:
	for a in N.arcos: var h := PackedFloat32Array(); for y in a[3]: h.append(y); arcos.append([a[1], a[2], h])
	super.pistas()
