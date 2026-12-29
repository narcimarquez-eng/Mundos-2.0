extends Node3D
## Pinta lo que decide juego.gd: recoger, romper, pisar, daño, estrella y bandera.
const Juego := preload("res://guiones/juego.gd")
const Marcador := preload("res://guiones/marcador.gd")
var j := Juego.new(); var c; var marcador: Control
var nodos := []            # por cosa: [nodo, halo, y del suelo del modelo]
var bichos := []           # [nodo, sombra, animaciones, giro, escala]
var bloques := []; var anillo: Mesh; var caidos: MultiMeshInstance3D
var chispa: CPUParticles3D; var trozos: CPUParticles3D; var estrella: Node3D; var tela: MeshInstance3D; var tela_y := 0.0; var izada := 0.0
var gastado: StandardMaterial3D; var t := 0.0
const BAJADA := 0.95

func prepara(colina: Node3D, capa: CanvasLayer) -> void:
	c = colina; j.m = c.m; j.punto = c.INICIO; var o: Node = c.get_node("Objetos")
	for g in [["Anillos", "anillo", 0.33], ["Gema", "gema", 0.42], ["PiezasAzules", "pieza", 0.32]]:
		var hs := o.get_node(g[0]).get_children()
		for i in range(0, hs.size(), 2):   # cada uno va con su halo detrás
			nodos.append([hs[i], hs[i + 1], g[2]]); j.cosas.append({"tipo": g[1], "x": hs[i].position.x, "y": hs[i].position.y + g[2], "ida": false})
	anillo = nodos[0][0].mesh; bloques = o.get_node("Bloques").get_children()
	for i in 3: j.bloques[i] = {"tipo": "estrella" if i == 1 else "ladrillo", "usado": false, "gema": i == 0}
	for d in [["Mariquin", 1.9, 5.2, 2.7], ["Mariquin2", -18.9, -14.4, -15.5]]:
		var n: Node3D = c.get_node("Personajes/" + d[0]); var ap: AnimationPlayer = n.find_children("*", "AnimationPlayer", true, false)[0]
		ap.get_animation("Walk").loop_mode = Animation.LOOP_LINEAR; ap.play("Walk"); bichos.append([n, c.get_node("Personajes/Sombra" + d[0]), ap, 0.7, n.scale.x]); j.bichos.append({"x": d[3], "dir": 1.0, "x0": d[1], "x1": d[2], "vencido": -1.0})
	tela = o.get_node("Bandera"); tela_y = tela.position.y
	estrella = o.get_node("Premio"); estrella.visible = false
	gastado = StandardMaterial3D.new(); gastado.albedo_color = Color(0.42, 0.30, 0.22); gastado.roughness = 0.9
	chispa = c.emisor({"n": 14, "vida": 0.55, "vel": Vector2(1.2, 3.4), "tam": 0.17, "col": Color(1.0, 0.88, 0.45), "g": -3.0, "abre": 180.0})
	var mm := BoxMesh.new(); mm.size = Vector3(0.3, 0.2, 0.2); var lm: Mesh = bloques[0].mesh
	for i in lm.get_surface_count(): if lm.surface_get_material(i).albedo_texture: mm.material = lm.surface_get_material(i)   # el ladrillo, no el mortero
	trozos = c.emisor({"n": 12, "vida": 1.0, "vel": Vector2(2.5, 5.5), "tam": 1.0, "col": Color.WHITE, "g": -15.0, "abre": 70.0, "malla": mm})
	caidos = MultiMeshInstance3D.new(); caidos.multimesh = MultiMesh.new(); caidos.multimesh.transform_format = MultiMesh.TRANSFORM_3D; caidos.multimesh.mesh = anillo; caidos.multimesh.instance_count = 24; caidos.multimesh.visible_instance_count = 0
	caidos.custom_aabb = AABB(Vector3(-40, -5, -10), Vector3(60, 20, 25)); add_child(caidos)
	marcador = Marcador.new(); marcador.j = j; capa.add_child(marcador)

func en(x: float, y: float) -> Vector3: var p: Vector3 = c.en_perfil(x); p.y = y; return p
func suelta(e: CPUParticles3D, p: Vector3) -> void: e.position = p; e.restart()

func pinta(dt: float) -> void:
	t += dt
	for s in j.sucesos: _suceso(s[0], s[1], s[2], s[3])
	j.sucesos.clear()
	for i in j.bichos.size():
		var e: Dictionary = j.bichos[i]; var b: Array = bichos[i]; var n: Node3D = b[0]
		if e.vencido < 0.0:
			var p: Vector3 = c.en_perfil(e.x); b[3] = lerp_angle(b[3], e.dir * 0.9, 1.0 - exp(-dt * 5.0)); n.position = p; n.rotation.y = b[3]; b[1].position = p + Vector3(0, 0.035, 0); c.inclina(b[1])
		else:
			var k := 1.0 - smoothstep(0.75, 1.05, e.vencido); n.scale = Vector3.ONE * maxf(b[4] * k, 0.001); n.visible = k > 0.0; b[1].visible = n.visible
	caidos.multimesh.visible_instance_count = mini(j.sueltos.size(), 24)
	for i in mini(j.sueltos.size(), 24):
		var s: Dictionary = j.sueltos[i]; var esc := 1.0 if s.t < 3.4 or fmod(s.t, 0.16) > 0.08 else 0.0
		caidos.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.UP, s.t * 9.0).scaled(Vector3.ONE * esc), en(s.x, s.y - 0.33)))
	if not j.premio.is_empty(): estrella.position = en(j.premio.x, j.premio.y); estrella.rotation.y = sin(t * 3.0) * 0.9
	# parpadeo tras un golpe
	c.heroe.visible = j.protegido <= 0.0 or j.muerto > 0.0 or fmod(j.protegido, 0.16) < 0.10
	izada = move_toward(izada, 1.0 if j.activo else 0.0, dt / 1.3); var q := izada * izada * (3.0 - 2.0 * izada)
	tela.position.y = tela_y - BAJADA * (1.0 - q); tela.mesh.surface_get_material(0).set_shader_parameter("apagada", 0.7 * (1.0 - q))

func _suceso(que: String, x: float, y: float, d) -> void:
	match que:
		"anillo", "gema", "pieza":
			suelta(chispa, en(x, y) if que != "pieza" and d == -1 else (nodos[d][0].position + Vector3(0, 0.3, 0) if d < nodos.size() else en(x, y)))
			if que == "anillo": marcador.bota()
			if d >= 0 and d < nodos.size():
				var n: Node3D = nodos[d][0]; nodos[d][1].visible = false; var w := create_tween().set_parallel(); c.fijos[n] = true
				if que == "pieza":   # vuela hasta la bandera
					w.tween_property(n, "position", tela.position + Vector3(0, 1.6, 0.1), 0.6).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_IN); w.tween_property(n, "scale", Vector3.ONE * 0.01, 0.2).set_delay(0.45)
				else: w.tween_property(n, "position:y", n.position.y + 0.9, 0.3).set_ease(Tween.EASE_OUT); w.tween_property(n, "rotation:y", n.rotation.y + 9.0, 0.3); w.tween_property(n, "scale", Vector3.ONE * 0.01, 0.14).set_delay(0.18)
				w.chain().tween_callback(n.hide)
		"rompe": bloques[d].visible = false; suelta(trozos, en(x, y + 0.5)); c.sacude = 0.10
		"golpea", "tope":
			var n: Node3D = bloques[d]; var y0: float = n.get_meta("y0", n.position.y); n.set_meta("y0", y0); var w := create_tween(); w.tween_property(n, "position:y", y0 + 0.22, 0.07); w.tween_property(n, "position:y", y0, 0.14)
			if que == "golpea": _apaga(n, true)
		"repone": _apaga(bloques[d], false)
		"sale_estrella": estrella.visible = true; suelta(chispa, en(x, y + 0.3))
		"estrella": estrella.visible = false; suelta(chispa, en(x, y))
		"pierde_estrella": estrella.visible = false
		"pisa": var b: Array = bichos[d]; b[2].play("Stomped", 0.03); c.levanta(en(x, y + 0.2)); c.sacude = 0.05
		"vuelve": var b: Array = bichos[d]; b[0].visible = true; b[1].visible = true; b[0].scale = Vector3.ONE * b[4]; b[2].play("Walk")
		"hiere": c.pon_anim("Hit", 0.04); c.sacude = 0.12
		"muere": c.pon_anim("Death", 0.05); c.sacude = 0.12
		"renace": c.renace()
		"punto": suelta(chispa, tela.position + Vector3(0.5, 2.6, 0.2))
		"aviso": marcador.di(d)

func _apaga(n: MeshInstance3D, si: bool) -> void:
	for i in n.mesh.get_surface_count():
		if n.mesh.surface_get_material(i) == estrella.mesh.surface_get_material(0): n.set_surface_override_material(i, gastado if si else null)
