extends "res://guiones/montaje.gd"
## Monta la escena de un nivel hecho con la plantilla: NIVEL=n13 godot … -s guiones/montaje_nivel.gd → escenas/n13.scn
## Las piezas propias salen de niveles/<nivel>/ y las comunes de modelos/. Nada va colocado a mano: todo viene de la ficha.

var N: Dictionary; var dir := ""; var DX := 0.0; var arcos := []
const BICHOS := {   # enemigos del repositorio Enemigos juveniles: escala, alto que se pisa y si salta
	"orugin": [0.85, 0.95, false], "saltarin": [0.62, 1.30, true], "croak": [0.66, 1.15, true], "mariquin": [0.95, 0.84, false],
	"zumbon": [1.25, 1.0, false, {"vuela": true}], "nimbo": [0.85, 1.35, false, {"vuela": true, "rayo": true}],
	"noctul": [0.72, 1.0, false, {"vuela": true, "pica": 2.0}], "champi": [0.70, 1.35, true]}

func ruta(n: String) -> String: return dir + n if FileAccess.file_exists(dir + n) or ResourceLoader.exists(dir + n) else "res://modelos/" + n
func tex(n: String) -> Texture2D: return load(dir + n if n in ["mascara.png", "prado.png"] else T + n)
func leer(n: String) -> Dictionary:
	var d := super.leer(n)
	if n == "cascada.json": DX = valle.fx - 7.5; d.pie[0] += DX; d.labio[0] += DX
	return d

func prepara_materiales() -> void:
	super.prepara_materiales()
	for k in ["terreno", "acantilado", "roca", "isla", "agua"]: materiales[k].set_shader_parameter("marco", marco)
	var clara: ShaderMaterial = materiales["agua"].duplicate(); clara.set_shader_parameter("clara", 1.0); clara.resource_name = "agua_clara"; materiales["agua_clara"] = clara
	var liso := func(t: String, col: Color, rug: float) -> StandardMaterial3D: var q := pbr(col, rug); q.albedo_texture = load(t); return q
	materiales.merge({"cMuro": liso.call("res://modelos/casas/cMuro.png", Color.WHITE, 0.93), "cPiedra": liso.call(T + "casas/piedra_t01.jpg", Color.WHITE, 0.86), "cMadera": liso.call(T + "casas/madera_t03.jpg", Color(1.55, 1.55, 1.55), 0.82),
		"cTeja0": liso.call(T + "casas/tejados_t01.jpg", Color.WHITE, 0.8), "cTeja1": liso.call(T + "casas/tejados_t08.jpg", Color.WHITE, 0.8), "cCristal": liso.call("res://modelos/casas/cCristal.png", Color.WHITE, 0.18), "cHoja": liso.call("res://modelos/casas/cHoja.png", Color.WHITE, 0.85), "color": pbr(Color.WHITE, 0.8)})
	var ray := StandardMaterial3D.new(); ray.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; ray.albedo_color = Color(1.0, 0.95, 0.55); ray.emission_enabled = true; ray.emission = Color(1.0, 0.9, 0.4); ray.cull_mode = BaseMaterial3D.CULL_DISABLED; materiales["luz_rayo"] = ray; materiales["luz_plat"] = sh("luz_plat", {}, 1); materiales["pua"] = pbr(Color(0.86, 0.74, 0.62), 0.6)
	for q in [["cMuroA", Color(0.98, 0.86, 0.66)], ["cMuroB", Color(0.96, 0.74, 0.66)], ["cMuroC", Color(0.80, 0.88, 0.94)]]: materiales[q[0]] = liso.call("res://modelos/casas/cMuro.png", q[1], 0.93); materiales[q[0]].vertex_color_is_srgb = true
	materiales.merge({"cPosta": pbr(Color(0.20, 0.50, 0.62), 0.7), "sabana": pbr(Color(0.98, 0.95, 0.88), 0.85), "heno": pbr(Color(0.95, 0.76, 0.32), 0.95), "col": pbr(Color(0.42, 0.72, 0.30), 0.75), "calabaza": pbr(Color(0.98, 0.50, 0.12), 0.5), "hierro": pbr(Color(0.30, 0.32, 0.38), 0.45, 0.5), "losa": pbr(Color(0.62, 0.80, 0.90), 0.6)}); materiales["col"].cull_mode = BaseMaterial3D.CULL_DISABLED; materiales["heno"].cull_mode = BaseMaterial3D.CULL_DISABLED
	var fa := pbr(Color(1.0, 0.85, 0.5), 0.4); fa.emission_enabled = true; fa.emission = Color(1.0, 0.72, 0.25); fa.emission_energy_multiplier = 0.4; materiales["farol_luz"] = fa
	if N.get("luz", "") in ["noche", "tormenta"]:   # ventanas y motas de las setas encendidas
		var cr: StandardMaterial3D = materiales["cCristal"]; cr.emission_enabled = true; cr.emission = Color(1.0, 0.68, 0.25); cr.emission_energy_multiplier = 0.9
	if N.get("luz", "") == "noche":
		for k in ["motas", "sombrero"]: var q: StandardMaterial3D = materiales[k]; q.emission_enabled = true; q.albedo_color = Color(0.5, 1.0, 0.85) if k == "motas" else Color(0.10, 0.32, 0.55); q.emission = Color(0.25, 1.0, 0.75) if k == "motas" else Color(0.05, 0.35, 0.60); q.emission_energy_multiplier = 1.3 if k == "motas" else 0.55
	for k in ["cMuro", "cPiedra", "cMadera", "cTeja0", "cTeja1", "cCristal", "cHoja", "color"]: materiales[k].vertex_color_is_srgb = true
	materiales["cHoja"].transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; materiales["cHoja"].alpha_scissor_threshold = 0.42; materiales["cHoja"].cull_mode = BaseMaterial3D.CULL_DISABLED; materiales["cCristal"].metallic = 0.25

func construye() -> void:
	var nivel := OS.get_environment("NIVEL"); dir = "res://niveles/%s/" % nivel; N = super.leer("nivel.json"); valle = super.leer("valle.json"); marco = Vector4(valle.x0, valle.z0, valle.ancho, valle.fondo); prepara_materiales()
	raiz = Node3D.new(); raiz.name = "Nivel"; raiz.set_script(load("res://guiones/colina.gd"))
	raiz.alturas = FileAccess.get_file_as_bytes(ruta("alturas.bin")).to_float32_array(); raiz.nx = valle.nx; raiz.origen = Vector2(valle.x0, valle.z0); raiz.paso = valle.paso
	var c := PackedVector2Array(); for p in valle.carril: c.append(Vector2(p[0], p[1]))
	raiz.carril = c; var f := N.duplicate(true); f.perfil = valle.perfil; f.bichos = []; for i in N.bichos.size():
		var b: Array = N.bichos[i]; var d: Array = BICHOS[b[0]]; var ex := {"alto": d[1], "salta": d[2]}
		if b.size() > 4: ex.y = b[4]
		if d.size() > 3: ex.merge(d[3])
		f.bichos.append(["Bicho%d" % i, b[1], b[2], b[3], ex])
	for k in ["tramos", "casas", "anillos", "gemas", "corazones", "bloques", "rios", "muros", "avisos", "plano"]: f.erase(k)
	f.secretos = N.corazones.size(); raiz.ficha = f
	ambiente(); if N.get("luz", "") == "atardecer": atardecer()
	if N.get("luz", "") == "amanecer": amanecer()
	if N.get("luz", "") == "noche": noche()
	if N.get("luz", "") == "tormenta": tormenta()
	mundo(); vegetacion(); juego_(); plataformas(); pistas(); agua(); viento(); bosque(); pueblo(); personajes()
	var ps := PackedScene.new(); ps.pack(raiz); print("escena: ", error_string(ResourceSaver.save(ps, "res://escenas/%s.scn" % nivel, ResourceSaver.FLAG_COMPRESS))); raiz.free(); quit()

func suelo(x: float, y: float) -> Vector3: var p: Vector3 = raiz.en_carril(x); p.y = y; return p
func alto(x: float) -> float:
	var q: Array = valle.perfil; return q[clampi(roundi((x - N.limites[0] + 1.0) * 10.0), 0, q.size() - 1)][0]

func mundo() -> void:
	var g := grupo("Escenario"); var mo := mallas("montes"); var k := 0; var medio: float = valle.x0 + valle.ancho * 0.5
	for n in ["monte0", "monte1"]:
		var m: Mesh = mo[n]; m.surface_set_material(0, sh("monte", [{"bajo": Color(0.20, 0.36, 0.22), "alto": Color(0.50, 0.52, 0.56), "cota": 30.0}, {"bajo": Color(0.30, 0.42, 0.42), "alto": Color(0.78, 0.82, 0.90), "cota": 46.0}][k]))
		var bb := m.get_aabb(); var o := pieza(m, g, "Monte%d" % k, Vector3.ZERO, 0, 1, false); var es := maxf(1.0, (valle.ancho + 120.0) / bb.size.x); o.scale = Vector3(es, 1.25, 1); o.position.x = medio - bb.get_center().x * es; k += 1
	var r := mallas("rocas"); for n in r: if not n.ends_with("#t"): viste(r[n])
	var gr: Node3D = pon(Node3D.new(), g, "Rocas"); var pl := mallas("plantilla"); for n in pl: if not n.ends_with("#t"): viste(pl[n])
	for s in valle.sitios.roca: pieza(r["roca%d" % (int(s[5]) % 8)], gr, "Roca", Vector3(s[0], s[1] - 0.09 * s[4], s[2]), s[3], s[4])
	var rn := RandomNumberGenerator.new(); rn.seed = 61; var cu := mallas("cuevas")
	for i in N.cuevas.size():   # cristales y estalactitas al fondo, fuera del paso
		var c: Dictionary = N.cuevas[i]; var x: float = c.x0 + 1.4
		while x < c.x1 - 1.0:
			var z: float = raiz.en_carril(x).z
			pieza(pl["estalactita"], gr, "Estalactita", Vector3(x, c.abajo + 0.05, z - rn.randf_range(0.9, 2.3)), rn.randf() * 6.0, rn.randf_range(0.7, 1.5)); x += rn.randf_range(0.8, 1.7)
			if rn.randf() < 0.42:
				var h: float = raiz.altura(x, z - 2.0); if absf(h - alto(x)) < 0.6: pieza(pl["cristal"], g, "Cristal", Vector3(x, h, z - 2.0), rn.randf() * 6.0, rn.randf_range(0.75, 1.25))
	var ca := {}
	var ho: Node3D = pon(Node3D.new(), g, "Casas")
	for c in N.casas:
		if not ca.has(c[0]): ca[c[0]] = mallas("casas/" + c[0]); for n in ca[c[0]]: if not n.ends_with("#t"): viste(ca[c[0]][n])
		for n in ca[c[0]]: if not n.ends_with("#t"): pieza(ca[c[0]][n], ho, "Casa", Vector3(c[1], raiz.altura(c[1], c[2]) + 0.02, c[2]), c[3], 1.0, n != "cCristal")
	var il := viste(mallas("isla_lejos")["isla_lejos"], {"roca": "isla"})
	for s in [[0.30, 27.0, -47.0, 0.4, 1.7], [0.72, 24.0, -52.0, 2.0, 2.0]]: pieza(il, g, "IslaLejana", Vector3(marco.x + marco.z * s[0], s[1], s[2]), s[3], s[4])
	var halos := []; for n in g.find_children("Cristal*", "MeshInstance3D", false, false): halos.append(n.position + Vector3(0, 0.5, 0.2) * n.scale)
	agrupa(g, 16.0); for h in halos: halo(g, h, 3.6, Color(0.30, 0.65, 1.0), 0.42)
	var t := mallas("terreno"); trocea(viste(t["terreno"]), 13.0, g, "Terreno"); trocea(viste(t["acantilado"], {"roca": "acantilado"}), 26.0, g, "Acantilado")
	for n in cu: if not n.ends_with("#t"): trocea(viste(cu[n]), 13.0, g, "Losa")
	for p in N.puentes:   # el de madera del repositorio, estirado hasta apoyar en las dos orillas
		var e: Node3D = load("res://modelos/puente.glb").instantiate(); var y1 := -INF; var lo := INF; var hi := -INF
		var tab: MeshInstance3D
		for m in e.find_children("*", "MeshInstance3D", true, false):
			var bb: AABB = m.transform * m.mesh.get_aabb(); lo = minf(lo, bb.position.x); hi = maxf(hi, bb.end.x); if "Tablero" in m.name: tab = m
		var es: float = (p[2] + 0.9) / (hi - lo); var hs := PackedFloat32Array(); hs.resize(41); hs.fill(-INF)   # el arco del tablero, que es lo que se pisa
		for v in tab.mesh.get_faces(): var w: Vector3 = tab.transform * v; var u := clampi(roundi((w.x - lo) / (hi - lo) * 40.0), 0, 40); hs[u] = maxf(hs[u], w.y)
		for u in 41: if hs[u] < -99.0: hs[u] = hs[u - 1] if u > 0 and hs[u - 1] > -99.0 else hs[u + 1]
		y1 = hs[1]; var ar := PackedFloat32Array(); for u in 41: ar.append(p[1] + 0.02 + (hs[maxi(u - 1, 0)] + hs[u] + hs[mini(u + 1, 40)]) / 3.0 - y1)
		var x0: float = p[0] - p[2] / 2.0; arcos.append([x0, x0 + p[2] + 0.9, ar])
		e.scale = Vector3(es, 1, 1); e.position = suelo(p[0], p[1] + 0.02 - y1); e.position.x = x0 - lo * es; pon(e, g, "Puente"); for m in e.find_children("*", "", true, false): m.owner = raiz

func vegetacion() -> void:
	var g := grupo("Vegetacion"); var a := mallas("arboles"); for n in a: if not n.ends_with("#t"): viste(a[n])
	for t in ["cerezo", "roble", "fresno", "mata_roble", "mata_flor"]: for s in valle.sitios[t]: pieza(a[t], g, t.to_pascal_case(), Vector3(s[0], s[1], s[2]), s[3], s[4])
	var p := mallas("pinsapo")
	for n in ["tronco_medio", "copa_medio"]:
		var m: Mesh = p[n]; var o: BaseMaterial3D = m.surface_get_material(0); var mt: Material
		if n == "copa_medio": mt = sh("follaje", {"hoja": o.albedo_texture, "claro": Color(1.25, 1.35, 0.95), "hondo": Color(1.0, 1.15, 0.95), "corte": 0.35, "mece": 0.5})
		else: o.roughness = 1.0; mt = o
		m.surface_set_material(0, mt)
		for s in valle.sitios.pinsapo: var mi := pieza(m, g, "Pinsapo"); mi.transform = Transform3D(Basis(Vector3.UP, s[3]).scaled(Vector3.ONE * s[4]), Vector3(s[0], s[1] - 0.1, s[2])) * p[n + "#t"]
	var hb := mallas("hierba"); for n in hb: if not n.ends_with("#t"): viste(hb[n])
	var cesped: Node3D = pon(Node3D.new(), g, "Hierba"); mallas_hierba = hb["mata_a"].duplicate()
	raiz.mat_hierba = materiales["hierba"]; raiz.mata_ligera = hb["mata_media"]; raiz.mata_fina = hb["mata_fina"]
	for n in ["mata_a", "mata_b", "mata_lejos", "margarita", "amapola", "campanilla"]: parcelas(hb, n, siembra(n), cesped, {"mata_a": 7.0, "mata_b": 12.0}.get(n, 24.0))
	var rn := RandomNumberGenerator.new(); rn.seed = 5; var i := 0
	for c in N.cuevas:   # prado sobre el techo de la cueva, con hiedra y matas que cuelgan del borde
		var fi := []
		for k in int((c.x1 - c.x0) * 190):
			var x := rn.randf_range(c.x0 + 0.1, c.x1 - 0.1); var z0: float = raiz.en_carril(x).z; var z := z0 + rn.randf_range(-3.0, 1.75)
			if absf(z - z0) < 1.02: continue
			fi.append([Transform3D(Basis(Vector3.UP, rn.randf() * TAU).scaled(Vector3.ONE * rn.randf_range(0.5, 0.95)), Vector3(x, c.arriba - (0.04 if z - z0 < 1.5 else 0.12), z)), Color(rn.randf(), 0, 0, 0)])
		multi(hb["mata_media"], tinta(fi), cesped, "Techo%d" % i, false); i += 1
		var x: float = c.x0 + 0.8
		while x < c.x1 - 0.6:
			pieza(a["hiedra"], g, "Hiedra", Vector3(x, c.arriba - 0.18, raiz.en_carril(x).z + 2.12), rn.randf_range(-0.3, 0.3), rn.randf_range(0.55, 0.95)); x += rn.randf_range(1.5, 3.8)
	for c in JSON.parse_string(FileAccess.get_file_as_string(ruta("cornisa.json"))):
		if absf(c[0] - valle.fx) < 2.6: continue
		var v := Vector3(c[0], c[1], c[2]); var az := rn.randf()
		if az < 0.55: pieza(a["mata_roble"], g, "MataCornisa", v + Vector3(0, -0.25, -0.6), rn.randf() * 6.0, rn.randf_range(1.1, 2.0))
		if az > 0.4 and az < 0.8: pieza(a["hiedra"], g, "Hiedra", v + Vector3(0, 0.15, 0.25), rn.randf_range(-0.3, 0.3), rn.randf_range(0.9, 1.5))
		if az > 0.8: pieza(a["fresno"], g, "FresnoCornisa", v + Vector3(0, -0.3, -2.6), rn.randf() * 6.0, rn.randf_range(0.55, 0.8))
	agrupa(g, 16.0)

func juego_() -> void:
	var g := grupo("Objetos"); var pz := mallas("piezas"); for n in pz: if not n.ends_with("#t"): viste(pz[n])
	var bl := mallas("bloque"); for n in bl: if not n.ends_with("#t"): viste(bl[n])
	var gb: Node3D = pon(Node3D.new(), g, "Bloques"); var so := PackedVector4Array(); var i := 0
	for b in N.bloques: pieza(bl["estrella" if i == 1 else "ladrillos"], gb, "Bloque", suelo(b[0], b[1])); so.append(Vector4(b[0] - 0.51, b[0] + 0.51, b[1], b[1] + 1.0)); i += 1
	var pr := pieza(viste(mallas("premio")["premio"]), g, "Premio", Vector3(0, -30, 0)); halo(pr, Vector3.ZERO, 1.7, Color(1.0, 0.8, 0.25), 0.30)
	for c in N.cuevas: so.append(Vector4(c.x0, c.x1, c.abajo, c.arriba))
	raiz.solidos = so
	var co: Node3D = pon(Node3D.new(), g, "Corazones"); var fm := mallas("final"); viste(fm["corazon"]); viste(fm["meta"])
	for q in N.corazones: var p := suelo(q[0], q[1]); pieza(fm["corazon"], co, "Corazon", p, 0.3, 0.85); halo(co, p + Vector3(0, 0.34, 0), 2.0, Color(1.0, 0.35, 0.45), 0.30)
	pieza(fm["meta"], g, "Meta", suelo(N.meta, alto(N.meta)))
	var bd := mallas("bandera"); viste(bd["poste"]); viste(bd["tela"]); i = 0
	for s in valle.sitios.bandera: var v := Vector3(s[0], s[1] - 0.03, s[2]); pieza(bd["poste"], g, ["Poste", "Poste2"][i], v); pieza(bd["tela"], g, ["Bandera", "Bandera2"][i], v); i += 1
	pon(Node3D.new(), g, "PiezasAzules")
	var se := viste(mallas("seta")["seta"]); var an: Node3D = pon(Node3D.new(), g, "Anillos"); var pi := leer("pistas.json"); var ar: Array = N.anillos.duplicate()
	for q in valle.sitios.seta: pieza(se, g, "Seta", Vector3(q[0], q[1], q[2]), q[3], q[4])
	for r in pi.rulos: for k in 9: var a: float = TAU * (k + 1) / 10.0; ar.append([r[0] + sin(a) * (r[2] - 0.85), r[1] + r[2] - 0.33 - cos(a) * (r[2] - 0.85)])
	for q in ar: var p := suelo(q[0], q[1]); pieza(pz["anillo"], an, "Anillo", p, 0.5); halo(an, p + Vector3(0, 0.33, 0), 1.35, Color(1.0, 0.62, 0.15), 0.20)
	var ge: Node3D = pon(Node3D.new(), g, "Gema"); for q in N.gemas: var p := suelo(q[0], q[1]); pieza(pz["gema"], ge, "Gema", p, 0, 1.25); halo(ge, p + Vector3(0, 0.4, 0), 2.1, Color(0.25, 1.0, 0.58), 0.30)
	var pl := mallas("plantilla"); viste(pl["liana"]); for l in N.lianas:
		var y: float = l[1]; while y < l[2] - 0.05: var s := pieza(pl["liana"], g, "Liana", suelo(l[0] - l[3] * 0.13, y), y, 1.5); s.scale.y = minf(1.0, l[2] - y); y += 1.0

func plataformas() -> void:
	var g := grupo("Plataformas"); var me := mallas("plataformas"); for n in me: if not n.ends_with("#t"): viste(me[n], {"verde": "rabo"} if n == "hoja" else {})
	var ces: Mesh = viste(mallas("viento")["cesto"])
	var lu: Mesh = viste(mallas("noche")["luz"]); var pu := mallas("pueblo"); for n in pu: if not n.ends_with("#t"): viste(pu[n])
	var se: Mesh = viste(mallas("seta")["seta"].duplicate(), {"sombrero": "sombrero_salto", "motas": "motas_salto"}); var nen: Mesh = viste(mallas("final")["nenufar"]); var rep: Mesh = viste(mallas("plantilla")["repisa"]); var i := 0
	for l in N.plataformas:
		var p := suelo(l[1], l[2])
		match l[0]:
			"seta": p += Vector3(0, -0.98, -0.5); pieza(se, g, "P%d" % i, p, l[1], 1.32); mancha(g, p + Vector3(0, 0.03, 0), 1.9, 0.6, "SombraSeta")
			"nenufar": pieza(nen, g, "P%d" % i, p, l[1])
			"aspa": pieza(ces, g, "P%d" % i, p)
			"tendedero": pieza(pu["tendedero"], g, "P%d" % i, p)
			"heno": pieza(pu["heno"], g, "P%d" % i, p, 0.0)
			"luz": pieza(lu, g, "P%d" % i, p, 0, 1, false)
			"repisa": pieza(rep, g, "P%d" % i, p, 0.0, 1.0)
			_: pieza(me[l[0]], g, "P%d" % i, p)
		i += 1

func pistas() -> void:
	var g := grupo("Pistas"); var me := mallas("pistas"); var d := leer("pistas.json"); _tejados(); raiz.pistas = arcos; raiz.rulos = d.rulos; for n in me: if not n.ends_with("#t"): viste(me[n])
	var mu := PackedVector4Array(); for w in d.muros + N.muros: mu.append(Vector4(w[0], w[1], w[2], w[3]))
	raiz.muros = mu; for i in d.rulos.size(): pieza(me["rulo%d" % i], g, "Rulo%d" % i)
	var fi := []; var rn := RandomNumberGenerator.new(); rn.seed = 51
	for q in d.hierba:
		var y := Vector3(q[3], q[4], q[5]).normalized(); var x := y.cross(Vector3.BACK if absf(y.z) < 0.8 else Vector3.RIGHT).normalized().rotated(y, rn.randf() * TAU); fi.append([Transform3D(Basis(x, y, x.cross(y)).scaled(Vector3.ONE * q[6]), Vector3(q[0], q[1], q[2])), Color(rn.randf(), 0, 0, 0)])
	if fi: multi(raiz.mata_ligera, tinta(fi, false), g, "HierbaViva", false)
	var i := 0
	for x in N.turbos: var p := suelo(x, alto(x)); var t := pieza(me["turbo"], g, "Turbo%d" % i, p + Vector3(0, 0.05, 0)); t.rotation.x = 0.16; halo(g, p + Vector3(0, 0.35, 0.1), 2.2, Color(1.0, 0.5, 0.2), 0.26); i += 1

func agua() -> void:
	var g := grupo("Agua"); var a := PlaneMesh.new(); a.size = Vector2(66, 24); a.material = materiales["agua"]; pieza(a, g, "Poza", Vector3(-14 + DX, valle.nivel, -27), 0, 1, false)
	var j := leer("cascada.json"); var m := mallas("cascada"); var i := 0
	for n in ["caida", "velo_i", "velo_d"]:
		var me: Mesh = m[n]; me.surface_set_material(0, sh("cascada", {"largo": j.labio[1] - j.pie[1] + 5.0, "ancho": [3.2, 0.9, 0.95][i], "densidad": [1.0, 0.55, 0.55][i]}, 1)); pieza(me, g, n.to_pascal_case(), Vector3(DX, 0, 0), 0, 1, false); i += 1
	var fm := mallas("final"); var rs: Array = JSON.parse_string(FileAccess.get_file_as_string(ruta("rios.json"))); var rn := RandomNumberGenerator.new(); rn.seed = 3
	var q := QuadMesh.new(); q.size = Vector2(2, 2); q.material = sh("bruma", {}, 3); i = 0
	for r in rs:
		pieza(viste(fm["rio%d" % i], {"agua": "agua_clara"}), g, "Rio%d" % i, Vector3.ZERO, 0, 1, false)
		if fm.has("salto%d" % i):
			var sa: Mesh = fm["salto%d" % i]; var lar := 0.0; for u in sa.surface_get_arrays(0)[Mesh.ARRAY_TEX_UV]: lar = maxf(lar, u.y)
			sa.surface_set_material(0, sh("cascada", {"largo": lar, "ancho": r[1] * 1.2, "densidad": 1.0}, 1)); pieza(sa, g, "Salto%d" % i, Vector3.ZERO, 0, 1, false); var f := []
			for k in 12: f.append([Transform3D(Basis(), Vector3(r[0] + rn.randf_range(-0.8, 0.8) * r[1], r[2] + 0.1, r[3] + rn.randf_range(0.5, 1.4))), Color(rn.randf(), rn.randf(), rn.randf(), rn.randf())])
			var b := multi(q, f, g, "BrumaRio", false); b.custom_aabb = AABB(Vector3(r[0] - 9, r[2] - 2, r[3] - 4), Vector3(18, 9, 9))
		i += 1

func personajes() -> void:
	var g: Node3D = raiz.get_node("Personajes") if raiz.has_node("Personajes") else grupo("Personajes"); var l := [["Miko", "miko", N.inicio, alto(N.inicio), 0.92]]; var i := 0
	for b in N.bichos: l.append(["Bicho%d" % i, b[0], b[3], b[4] if b.size() > 4 else alto(b[3]), BICHOS[b[0]][0]]); i += 1
	for d in l:
		var n: Node3D = load("res://personajes/%s.glb" % d[1]).instantiate(); n.position = suelo(d[2], d[3]); n.scale = Vector3.ONE * d[4]; pon(n, g, d[0]); mancha(g, n.position + Vector3(0, 0.03, 0), 1.15 if d[1] == "miko" else 1.35, 0.62, "Sombra" + d[0])
	var c := Camera3D.new(); c.fov = 36; c.near = 0.3; c.far = 400; c.current = true; c.position = Vector3(0, 3.7, 15.2); var ca := CameraAttributesPractical.new(); ca.dof_blur_far_enabled = true; ca.dof_blur_far_distance = 24.0; ca.dof_blur_far_transition = 30.0; ca.dof_blur_near_enabled = true; ca.dof_blur_near_distance = 9.0; ca.dof_blur_near_transition = 4.0; ca.dof_blur_amount = 0.007; c.attributes = ca; pon(c, raiz, "Camara")

func atardecer() -> void:
	## Sol bajo y dorado, cielo malva y bruma naranja.
	var en: Environment = raiz.get_node("Ambiente/Entorno").environment; (en.sky.sky_material as ShaderMaterial).set_shader_parameter("tarde", 1.0)
	en.ambient_light_color = Color(0.80, 0.70, 0.96); en.ambient_light_energy = 0.46; en.fog_light_color = Color(0.98, 0.66, 0.50); en.fog_sun_scatter = 0.25
	var sol: DirectionalLight3D = raiz.get_node("Ambiente/Sol"); sol.light_color = Color(1.0, 0.70, 0.42); sol.light_energy = 1.95; sol.look_at_from_position(Vector3.ZERO, Vector3(0.80, -0.50, -0.42))
	raiz.get_node("Ambiente/Relleno").light_color = Color(0.70, 0.62, 1.0)

func viento() -> void:
	var g: Node3D = raiz.get_node("Pistas"); var vi := mallas("viento"); for n in vi: if not n.ends_with("#t"): viste(vi[n])
	var rn := RandomNumberGenerator.new(); rn.seed = 77; var i := 0
	for v in N.vientos:
		var x: float = (v[0] + v[1]) * 0.5; var an: float = v[1] - v[0]; var al: float = v[3] - v[2] + 1.9; var z: float = raiz.en_carril(x).z
		for k in 2:
			var q := QuadMesh.new(); q.size = Vector2(an * [1.15, 0.8][k], al); q.material = sh("corriente", {"alto": al, "fuerza": [0.62, 0.42][k]}, 4); pieza(q, g, "Corriente%d" % i, Vector3(x, v[2] + al * 0.5, z + [-0.55, 0.5][k]), 0, 1, false)
		var h := QuadMesh.new(); h.size = Vector2(0.17, 0.24); h.material = sh("hojas_viento", {"alto": al, "ancho": an * 0.5, "color": [Color(1.0, 0.50, 0.62), Color(1.0, 0.62, 0.25)][i % 2]}); var f := []
		for k in int(6 + al * 1.6): f.append([Transform3D(), Color(rn.randf(), rn.randf(), rn.randf(), rn.randf())])
		var mm := multi(h, f, g, "Hojas%d" % i, false); mm.position = Vector3(x, v[2], z); mm.custom_aabb = AABB(Vector3(-2, 0, -2), Vector3(4, al, 4)); i += 1
	i = 0
	for l in N.tirolinas:
		for e in [0, 2]: pieza(vi["poste"], g, "PosteTiro", suelo(l[e], l[e + 1]))
		var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var pu: Array[Vector3] = []
		for k in 41: var u := k / 40.0; pu.append(suelo(lerpf(l[0], l[2], u), lerpf(l[1], l[3], u) - 4.0 * l[4] * u * (1.0 - u)))
		for k in 40:
			for s in 5:
				var a := [Vector3(0, cos(s * TAU / 5), sin(s * TAU / 5)), Vector3(0, cos((s + 1) * TAU / 5), sin((s + 1) * TAU / 5))]
				for q in [[k, 0], [k, 1], [k + 1, 1], [k, 0], [k + 1, 1], [k + 1, 0]]: st.set_normal(a[q[1]]); st.add_vertex(pu[q[0]] + a[q[1]] * 0.032)
		var ca := pbr(Color(0.42, 0.30, 0.20), 0.8); ca.cull_mode = BaseMaterial3D.CULL_DISABLED; st.set_material(ca); pieza(st.commit(), g, "Cable%d" % i, Vector3.ZERO, 0, 1); i += 1
	if N.tirolinas: pieza(vi["polea"], g, "Polea", Vector3.ZERO)
	pieza(vi["rayo"], raiz.get_node("Objetos"), "Rayo", Vector3(0, -40, 0), 0, 1, false)
	var gp: Node3D = raiz.get_node("Plataformas"); i = 0
	for m in N.molinos: molino(vi, gp, "RotorP%d" % i, suelo(m[0], m[1]), m[2], m[3] - 0.4, 0.55 * m[2]); i += 1
	var ge: Node3D = raiz.get_node("Escenario"); i = 0
	for m in valle.get("molinos", []): molino(vi, ge, "Rotor%d" % i, Vector3(m[0], m[1] + m[3], m[2]), m[4], m[1] - 0.4, 0.62 * m[4], i * 0.6); i += 1

func molino(vi: Dictionary, g: Node3D, nombre: String, eje: Vector3, radio: float, pie: float, gordo: float, fase := 0.0) -> void:
	var es := gordo
	var t := pieza(vi["torre"], g, "Torre", eje); t.scale = Vector3(es, eje.y - pie, es); t.position.z += 2.1 * es - 2.6 - es * 0.95
	var c := pieza(vi["gorro"], g, "Gorro", eje); c.scale = Vector3.ONE * es; c.position.z = t.position.z
	var r := pieza(vi["rotor"], g, nombre, eje); r.scale = Vector3.ONE * radio; r.position.z += 0.62 * radio - 0.62; r.set_meta("fase", fase)

func noche() -> void:
	var en: Environment = raiz.get_node("Ambiente/Entorno").environment; (en.sky.sky_material as ShaderMaterial).set_shader_parameter("noche", 1.0)
	en.ambient_light_color = Color(0.42, 0.58, 0.95); en.ambient_light_energy = 0.42; en.fog_light_color = Color(0.10, 0.20, 0.36); en.fog_sun_scatter = 0.0
	var sol: DirectionalLight3D = raiz.get_node("Ambiente/Sol"); sol.light_color = Color(0.62, 0.76, 1.0); sol.light_energy = 0.95; raiz.get_node("Ambiente/Relleno").light_color = Color(0.4, 0.7, 1.0)

func tormenta() -> void:
	var en: Environment = raiz.get_node("Ambiente/Entorno").environment; (en.sky.sky_material as ShaderMaterial).set_shader_parameter("tormenta", 1.0)
	en.ambient_light_color = Color(0.60, 0.70, 0.92); en.ambient_light_energy = 0.46; en.fog_light_color = Color(0.26, 0.32, 0.43); en.fog_sun_scatter = 0.0
	var sol: DirectionalLight3D = raiz.get_node("Ambiente/Sol"); sol.light_color = Color(0.72, 0.80, 1.0); sol.light_energy = 1.0

func bosque() -> void:
	var g: Node3D = raiz.get_node("Pistas"); var no := mallas("noche"); for n in no: if not n.ends_with("#t"): viste(no[n])
	var rn := RandomNumberGenerator.new(); rn.seed = 151; var i := 0
	for f in N.faroles:
		var p := suelo(f[0], f[1]); p.z -= 0.7; pieza(no["farol"], g, "Farol", p); pieza(no["llama"], g, "Llama%d" % i, p, 0, 1, false)
		halo(g, p + Vector3(0.62, 1.74, -0.2), 3.4, Color(1.0, 0.72, 0.30), 0.6); g.get_child(-1).name = "HaloFarol%d" % i; i += 1
	i = 0; var li: Mesh = mallas("plantilla")["liana"]; viste(li); var isl: Mesh = viste(mallas("isla_lejos")["isla_lejos"], {"roca": "isla"})
	for q in N.columpios:   # cuelga de un islote; el nudo de abajo es donde te agarras
		var o: Node3D = pon(Node3D.new(), g, "Cuerda%d" % i); o.position = suelo(q[0], q[1]); var k := 0.0
		while k < q[2] - 0.02: var s := pieza(li, o, "Tramo", Vector3(0, -minf(k + 1.0, q[2]), 0), k, 1.0); s.scale.y = minf(1.0, q[2] - k); k += 1.0
		pieza(no["nudo"], o, "Nudo", Vector3(0, -q[2], 0)); var bb := isl.get_aabb(); var e: float = 2.6 / bb.size.x
		var ip := pieza(isl, g, "Islote%d" % i, suelo(q[0], q[1]) - Vector3(0, (bb.position.y + bb.size.y * 0.30) * e, 0.0), i * 1.7, e); ip.position.z -= 0.2; i += 1
	if N.get("luz", "") == "noche":
		var qm := QuadMesh.new(); qm.size = Vector2(2, 2); qm.material = sh("luciernagas", {}, 3); var x0: float = -8.0
		while x0 < N.largo + 8.0:
			var f := []
			for k in 26:
				var x := x0 + rn.randf() * 14.0; var z := rn.randf_range(-9.0, 4.0); f.append([Transform3D(Basis(), Vector3(x, raiz.altura(x, z) + rn.randf_range(0.5, 3.6), z)), Color(rn.randf(), rn.randf(), rn.randf(), rn.randf())])
			multi(qm, f, g, "Luciernagas", false); x0 += 14.0
		var ob: Node3D = raiz.get_node("Objetos"); for s in valle.sitios.seta: halo(ob, Vector3(s[0], s[1] + 0.35 * s[4], s[2] + 0.2), 2.2 * s[4], Color(0.20, 0.95, 0.75), 0.34)
	if N.get("jefe"):
		for k in 2: pieza(no["zarza"], g, "Zarza%d" % k, suelo(N.jefe.ruedo[k], N.jefe.suelo), k * 2.0)
		for k in 4: pieza(no["onda"], g, "Onda%d" % k, Vector3(0, -50, 0))
		for k in 3: halo(g, Vector3(0, -50, 0), 2.6, Color(1.0, 0.95, 0.35), 0.9); g.get_child(-1).name = "Marca%d" % k
		var qm := QuadMesh.new(); qm.size = Vector2(1, 1); qm.material = sh("lluvia", {}, 3); var f := []
		for k in 420: f.append([Transform3D(), Color(rn.randf(), rn.randf(), rn.randf(), rn.randf())])
		var mm := multi(qm, f, g, "Lluvia", false); mm.custom_aabb = AABB(Vector3(-16, -9, -8), Vector3(32, 20, 16))
		var co: Node3D = load("res://personajes/cornelio.glb").instantiate(); co.scale = Vector3.ONE * 1.22; pon(co, raiz.get_node("Personajes") if raiz.has_node("Personajes") else grupo("Personajes"), "Cornelio"); mancha(co.get_parent(), Vector3(0, -50, 0), 1.6, 0.7, "SombraCornelio")

func amanecer() -> void:
	## Sol bajo por la izquierda, cielo melocotón y bruma rosada.
	var en: Environment = raiz.get_node("Ambiente/Entorno").environment; (en.sky.sky_material as ShaderMaterial).set_shader_parameter("tarde", 0.42)
	en.ambient_light_color = Color(0.86, 0.80, 0.98); en.ambient_light_energy = 0.50; en.fog_light_color = Color(1.0, 0.80, 0.70); en.fog_sun_scatter = 0.2
	var sol: DirectionalLight3D = raiz.get_node("Ambiente/Sol"); sol.light_color = Color(1.0, 0.84, 0.64); sol.light_energy = 1.95; sol.look_at_from_position(Vector3.ZERO, Vector3(0.72, -0.66, -0.55))

func _tejados() -> void:
	## Cada tejado es una pista que se atraviesa desde abajo; el mismo perfil que en blender/plantilla.py.
	var g: Node3D = raiz.get_node("Escenario") if raiz.has_node("Escenario") else grupo("Escenario"); if not N.get("tejados"): return
	var me := mallas("tejados"); var i := 0
	for t in N.tejados:
		var L: float = t[1] - t[0]; var h := PackedFloat32Array(); var n := roundi(L * 10.0)
		for k in n + 1: var x := L * k / n; h.append(t[2] + t[3] + t[4] * (smoothstep(0.0, 2.0, x) - smoothstep(L - 2.0, L, x)))
		arcos.append([t[0], t[1], h]); pieza(viste(me["casaT%d" % i]), g, "CasaTejado%d" % i, suelo((t[0] + t[1]) * 0.5, t[2])); i += 1

func pueblo() -> void:
	var pu := mallas("pueblo"); for n in pu: if not n.ends_with("#t"): viste(pu[n])
	var g: Node3D = raiz.get_node("Pistas"); var e: Node3D = raiz.get_node("Escenario"); var rn := RandomNumberGenerator.new(); rn.seed = 111; var i := 0
	for p in N.get("placas", []): pieza(pu["losa"], g, "Losa%d" % i, suelo(p[0], p[1])); halo(g, suelo(p[0], p[1] + 0.25), 2.2, Color(0.45, 0.85, 1.0), 0.28); i += 1
	i = 0
	for p in N.get("puertas", []): pieza(pu["muralla"], e, "Muralla", suelo(p[0], p[1])); pieza(pu["reja"], g, "Reja%d" % i, suelo(p[0], p[1])); i += 1
	for r in N.get("ruedas", []): var o := pieza(pu["rueda"], raiz.get_node("Plataformas"), "RotorP%d" % (N.molinos.size()), suelo(r[0], r[1])); o.scale = Vector3(r[2], r[2], 2.4); o.position.z -= 0.15; o.set_meta("fase", 0.0)
	for h in N.get("huertos", []):
		var x: float = h[0]
		while x < h[1]:
			var z: float = raiz.en_carril(x).z
			for f in 3: var zz := z - 2.9 - f * 0.85; pieza(pu["calabaza" if int(x / 3.0) % 2 else "col"], e, "Huerto", Vector3(x + f * 0.2, raiz.altura(x, zz) - 0.02, zz), rn.randf() * 6.0, rn.randf_range(0.85, 1.2))
			x += 0.95
		x = h[0] + 0.7
		while x < h[1]: var zv: float = raiz.en_carril(x).z - 2.1; pieza(pu["valla"], e, "Valla", Vector3(x, raiz.altura(x, zv), zv)); x += 2.2
		var xm: float = (h[0] + h[1]) * 0.5; var zm: float = raiz.en_carril(xm).z - 3.4; pieza(pu["espantapajaros"], e, "Espantapajaros", Vector3(xm, raiz.altura(xm, zm), zm), 0.2, 1.1)
	if N.get("robo"):
		var c: Array = N.robo.campana; var p := Vector3(c[0], c[1], raiz.en_carril(c[0]).z + c[2]); raiz.ficha.robo.campana = [p.x, p.y, p.z]
		pieza(pu["campanario"], e, "Campanario", Vector3(p.x, p.y - 7.6, p.z)); pieza(pu["campana"], e, "Campana", p)
		var co: Node3D = load("res://personajes/cornelio.glb").instantiate(); co.scale = Vector3.ONE * 1.22; pon(co, raiz.get_node("Personajes") if raiz.has_node("Personajes") else grupo("Personajes"), "Ladron")
	elif N.get("jefe"): pieza(pu["campana"], g, "Campana", Vector3(0, -50, 0), 0, 1.3)
