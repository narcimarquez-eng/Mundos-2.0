extends Node3D
## Pinta lo que decide juego.gd: recoger, romper, pisar, daño, estrella y bandera.
const Juego := preload("res://guiones/juego.gd")
const Marcador := preload("res://guiones/marcador.gd")
var j := Juego.new(); var c; var marcador: Control
var nodos := []            # por cosa: [nodo, halo, y del suelo del modelo]
var bichos := []           # [nodo, sombra, animaciones, giro, escala]
var bloques := []; var anillo: Mesh; var caidos: MultiMeshInstance3D
var chispa: CPUParticles3D; var trozos: CPUParticles3D; var estrella: Node3D; var tela: MeshInstance3D; var tela_y := 0.0; var izada := 0.0
var pl: Array[Node3D] = []; var rueda: Node3D; var tallo: Node3D; var pet: CPUParticles3D; var semilla: Node3D
var turbos: Array[Node3D] = []; var giro_t := [0.0, 0.0, 0.0, 0.0]; var salpica: CPUParticles3D; var salpica2: CPUParticles3D; var tela2: MeshInstance3D; var tela2_y := 0.0; var izada2 := 0.0; var m2: ShaderMaterial
var gastado: StandardMaterial3D; var t := 0.0
const BAJADA := 0.95

func prepara(colina: Node3D, capa: CanvasLayer) -> void:
	c = colina; j.m = c.m; j.punto = c.INICIO; var o: Node = c.get_node("Objetos")
	for g in [["Anillos", "anillo", 0.33], ["Gema", "gema", 0.42], ["PiezasAzules", "pieza", 0.32], ["Corazones", "corazon", 0.36]]:
		var hs := o.get_node(g[0]).get_children()
		for i in range(0, hs.size(), 2):   # cada uno va con su halo detrás
			nodos.append([hs[i], hs[i + 1], g[2]]); j.cosas.append({"tipo": g[1], "x": hs[i].position.x, "y": hs[i].position.y + g[2], "ida": false})
	anillo = nodos[0][0].mesh; bloques = o.get_node("Bloques").get_children()
	for i in bloques.size(): j.bloques[i] = {"tipo": "estrella" if i == 1 else "ladrillo", "usado": false, "gema": i == 0}
	var gente: Array = c.ficha.bichos if c.ficha else [["Mariquin", 2.5, 5.4, 4.2], ["Mariquin3", 60.5, 62.2, 61.5], ["Mariquin4", 105.6, 107.4, 106.5], ["Mariquin2", -15.2, -13.95, -14.2]]
	for d in gente:
		var n: Node3D = c.get_node("Personajes/" + d[0]); var ap: AnimationPlayer = n.find_children("*", "AnimationPlayer", true, false)[0]
		ap.get_animation("Walk").loop_mode = Animation.LOOP_LINEAR; ap.play("Walk"); bichos.append([n, c.get_node("Personajes/Sombra" + d[0]), ap, 0.7, n.scale.x]); j.bichos.append({"x": d[3], "dir": 1.0, "x0": d[1], "x1": d[2], "vencido": -1.0})
		if d.size() > 4: j.bichos[-1].merge(d[4])
	tela = o.get_node("Bandera"); tela_y = tela.position.y; tela2 = o.get_node("Bandera2"); tela2_y = tela2.position.y; m2 = tela.mesh.surface_get_material(0).duplicate(); tela2.set_surface_override_material(0, m2)
	for r in c.plat.rios: j.rios.append([r[0], r[1] + c.plat.ORILLA, r[2]])
	j.orilla = c.INICIO; salpica = c.emisor({"n": 26, "vida": 0.9, "vel": Vector2(2.0, 6.0), "tam": 0.26, "col": Color(0.86, 0.97, 1.0, 0.95), "g": -13.0, "abre": 38.0})
	salpica2 = c.emisor({"n": 7, "vida": 0.45, "vel": Vector2(1.0, 2.6), "tam": 0.16, "col": Color(0.9, 0.98, 1.0, 0.9), "g": -11.0, "abre": 60.0})
	estrella = o.get_node("Premio"); estrella.visible = false
	gastado = StandardMaterial3D.new(); gastado.albedo_color = Color(0.42, 0.30, 0.22); gastado.roughness = 0.9
	chispa = c.emisor({"n": 14, "vida": 0.55, "vel": Vector2(1.2, 3.4), "tam": 0.17, "col": Color(1.0, 0.88, 0.45), "g": -3.0, "abre": 180.0})
	var mm := BoxMesh.new(); mm.size = Vector3(0.3, 0.2, 0.2); var lm: Mesh = bloques[0].mesh
	for i in lm.get_surface_count(): if lm.surface_get_material(i).albedo_texture: mm.material = lm.surface_get_material(i)   # el ladrillo, no el mortero
	trozos = c.emisor({"n": 12, "vida": 1.0, "vel": Vector2(2.5, 5.5), "tam": 1.0, "col": Color.WHITE, "g": -15.0, "abre": 70.0, "malla": mm})
	caidos = MultiMeshInstance3D.new(); caidos.multimesh = MultiMesh.new(); caidos.multimesh.transform_format = MultiMesh.TRANSFORM_3D; caidos.multimesh.mesh = anillo; caidos.multimesh.instance_count = 24; caidos.multimesh.visible_instance_count = 0
	caidos.custom_aabb = AABB(Vector3(-40, -12, -10), Vector3(170, 30, 25)); add_child(caidos)
	for i in c.plat.todas.size(): pl.append(c.get_node("Plataformas/P%d" % i))
	for i in c.plat.turbos.size(): turbos.append(c.get_node("Pistas/Turbo%d" % i))
	rueda = c.get_node_or_null("Plataformas/Rueda"); tallo = c.get_node_or_null("Plataformas/Tallo"); semilla = c.get_node_or_null("Plataformas/Semilla")
	if c.ficha: j.p1 = c.ficha.control1; j.p2 = c.ficha.control2; j.xmeta = c.ficha.meta; j.rios = []
	if c.ficha: _viento_y_molinos()
	pet = c.emisor({"n": 22, "vida": 1.1, "vel": Vector2(0.6, 2.4), "tam": 0.20, "col": Color(1.0, 0.62, 0.80), "g": -2.6, "abre": 180.0})
	marcador = Marcador.new(); marcador.j = j; if c.ficha: marcador.titulo = "¡Nivel superado!"; marcador.tesoros = c.ficha.secretos
	capa.add_child(marcador)

func en(x: float, y: float) -> Vector3: var p: Vector3 = c.en_perfil(x); p.y = y; return p
func suelta(e: CPUParticles3D, p: Vector3) -> void: e.position = p; e.restart()

func pinta(dt: float) -> void:
	t += dt
	for s in j.sucesos: _suceso(s[0], s[1], s[2], s[3])
	j.sucesos.clear()
	for i in j.bichos.size():
		var e: Dictionary = j.bichos[i]; var b: Array = bichos[i]; var n: Node3D = b[0]
		if e.vencido < 0.0:
			var p: Vector3 = c.en_perfil(e.x); var sue: float = j.base(e) - e.get("h", 0.0); p.y = sue + e.get("h", 0.0); b[3] = lerp_angle(b[3], e.dir * 0.9, 1.0 - exp(-dt * 5.0)); n.position = p; if e.get("vuela", false): sue = c.alto_camino(e.x)
			if e.get("reloj", 0.0) > 2.0 and e.reloj < 2.8: n.position.x += sin(t * 60.0) * 0.05; n.scale = Vector3.ONE * b[4] * (1.0 + 0.18 * (e.reloj - 2.0))
			elif e.get("rayo", false): n.scale = Vector3.ONE * b[4]
			n.rotation.y = b[3]; b[1].position = Vector3(p.x, sue + 0.035, p.z); if not e.has("y"): c.inclina(b[1])
		else:
			var k := 1.0 - smoothstep(0.75, 1.05, e.vencido); n.scale = Vector3.ONE * maxf(b[4] * k, 0.001); n.visible = k > 0.0; b[1].visible = n.visible; if e.get("vuela", false): n.position.y -= e.vencido * 6.0 * dt
	_plataformas(dt)
	caidos.multimesh.visible_instance_count = mini(j.sueltos.size(), 24)
	for i in mini(j.sueltos.size(), 24):
		var s: Dictionary = j.sueltos[i]; var esc := 1.0 if s.t < 3.4 or fmod(s.t, 0.16) > 0.08 else 0.0
		caidos.multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.UP, s.t * 9.0).scaled(Vector3.ONE * esc), en(s.x, s.y - 0.33)))
	if not j.premio.is_empty(): estrella.position = en(j.premio.x, j.premio.y); estrella.rotation.y = sin(t * 3.0) * 0.9
	# parpadeo tras un golpe
	c.heroe.visible = not (j.mojado and j.muerto < j.REMOJO - 0.12) and (j.protegido <= 0.0 or j.muerto > 0.0 or fmod(j.protegido, 0.16) < 0.10)
	izada = move_toward(izada, 1.0 if j.activo else 0.0, dt / 1.3); var q := izada * izada * (3.0 - 2.0 * izada)
	tela.position.y = tela_y - BAJADA * (1.0 - q); tela.mesh.surface_get_material(0).set_shader_parameter("apagada", 0.7 * (1.0 - q))
	izada2 = move_toward(izada2, 1.0 if j.activo2 else 0.0, dt / 1.3); q = izada2 * izada2 * (3.0 - 2.0 * izada2); tela2.position.y = tela2_y - BAJADA * (1.0 - q); m2.set_shader_parameter("apagada", 0.7 * (1.0 - q))

func _plataformas(dt: float) -> void:
	var q = c.plat
	for s in q.sucesos:
		var d = s[1]
		match s[0]:
			"bota": c.son.toca("bota"); d["ap"] = 1.0; c.pon_anim("Jump", 0.03); c.aplasta = -0.16; suelta(chispa, en(d.x, d.y + 0.1))
			"turbo": c.son.toca("turbo"); giro_t[d.i] = 1.0; c.levanta(en(d.x, c.alto_camino(d.x))); suelta(chispa, en(d.x, c.alto_camino(d.x) + 0.4)); c.sacude = 0.05
			"tiembla", "deshace", "florece": c.son.toca("nube"); suelta(pet, en(d.x, d.y - 0.2))
			"brota": c.son.toca("brota"); semilla.visible = false; c.sacude = 0.12; suelta(chispa, semilla.position); marcador.di("¡Un tallo gigante!")
	q.sucesos.clear()
	for i in turbos.size(): giro_t[i] = maxf(giro_t[i] - dt * 0.9, 0.0); turbos[i].rotate_object_local(Vector3.UP, -dt * (2.6 + giro_t[i] * 26.0)); turbos[i].scale = Vector3.ONE * (1.0 + giro_t[i] * 0.25)
	_mueve_molinos(dt)
	if rueda: rueda.rotation.z = -q.t * q.VUELTA
	for i in pl.size():
		var p: Dictionary = q.todas[i]; var n := pl[i]; var z: float = c.en_perfil(p.x0 if p.tipo != "cesta" else q.NORIA.x).z
		match p.tipo:
			"seta": var a: float = p.get("ap", 0.0); p["ap"] = maxf(a - dt * 1.7, 0.0); var o := sin(a * 22.0) * a * a * 0.30; n.scale = Vector3(1 - o * 0.6, 1 + o, 1 - o * 0.6) * 1.32
			"cesta", "islote", "nenufar", "repisa", "aspa": n.position = Vector3(p.x, p.y, z)
			"nube":
				var k := 1.0 if p.ida <= 0.0 else maxf(0.0, 1.0 - (q.VUELVE - p.ida) * 5.0); if p.ida > 0.0 and p.ida < 0.3: k = 1.0 - p.ida / 0.3
				n.visible = k > 0.01; n.scale = Vector3.ONE * maxf(k, 0.01); var te: float = 0.035 if p.pisada > 0.0 and p.ida <= 0.0 else 0.0
				n.position = Vector3(p.x + sin(t * 55.0) * te, p.y + (0.0 if te else sin(t * 1.6 + p.x) * 0.02), z)
			"hoja":
				var a: float = clampf((q.brote - q.BROTA * (p.y0 - 3.6) / 3.5 + 0.12) / 0.45, 0.0, 1.0) if q.brote >= 0.0 else 0.0; var k := 1.0 + 2.7 * pow(a - 1.0, 3.0) + 1.7 * pow(a - 1.0, 2.0)
				n.visible = a > 0.0; n.scale = Vector3.ONE * maxf(k, 0.01); n.position = Vector3(p.x, p.y, z); n.rotation = Vector3(0.38, 0, sin(t * 1.3 + i) * 0.025)
	if not tallo: pass
	elif q.brote >= 0.0: tallo.visible = true; tallo.mesh.surface_get_material(0).set_shader_parameter("crece", clampf(q.brote / q.BROTA, 0.0, 1.0) * 7.8)
	else: semilla.rotation.y += dt * 1.5

func _suceso(que: String, x: float, y: float, d) -> void:
	if que in ["gema", "pieza", "corazon", "punto", "rompe", "estrella", "pisa", "hiere", "muere", "meta"]: c.son.toca(que)
	match que:
		"anillo", "gema", "pieza", "corazon":
			suelta(chispa, en(x, y) if que != "pieza" and d == -1 else (nodos[d][0].position + Vector3(0, 0.3, 0) if d < nodos.size() else en(x, y)))
			if que == "anillo": marcador.bota(); c.son.anillo()
			if d >= 0 and d < nodos.size():
				var n: Node3D = nodos[d][0]; nodos[d][1].visible = false; var w := create_tween().set_parallel(); c.fijos[n] = true
				if que == "pieza":   # vuela hasta la bandera
					w.tween_property(n, "position", tela.position + Vector3(0, 1.6, 0.1), 0.6).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_IN); w.tween_property(n, "scale", Vector3.ONE * 0.01, 0.2).set_delay(0.45)
				else: w.tween_property(n, "position:y", n.position.y + 0.9, 0.3).set_ease(Tween.EASE_OUT); w.tween_property(n, "rotation:y", n.rotation.y + 9.0, 0.3); w.tween_property(n, "scale", Vector3.ONE * 0.01, 0.14).set_delay(0.18)
				w.chain().tween_callback(n.hide)
		"rompe": bloques[d].visible = false; suelta(trozos, en(x, y + 0.5)); c.sacude = 0.10
		"golpea", "tope":
			c.son.toca("golpe")
			var n: Node3D = bloques[d]; var y0: float = n.get_meta("y0", n.position.y); n.set_meta("y0", y0); var w := create_tween(); w.tween_property(n, "position:y", y0 + 0.22, 0.07); w.tween_property(n, "position:y", y0, 0.14)
			if que == "golpea": _apaga(n, true)
		"repone": _apaga(bloques[d], false)
		"sale_estrella": estrella.visible = true; suelta(chispa, en(x, y + 0.3))
		"estrella": estrella.visible = false; suelta(chispa, en(x, y))
		"pierde_estrella": estrella.visible = false
		"pisa": var b: Array = bichos[d]; b[2].play("Stomped" if b[2].has_animation("Stomped") else "Death", 0.03, 2.0); c.levanta(en(x, y + 0.2)); c.sacude = 0.05
		"vuelve": var b: Array = bichos[d]; b[0].visible = true; b[1].visible = true; b[0].scale = Vector3.ONE * b[4]; b[2].play("Walk")
		"hiere": c.pon_anim("Hit", 0.04); c.sacude = 0.12
		"muere": c.pon_anim("Death", 0.05); c.sacude = 0.12
		"agua": c.son.toca("chapuzon"); suelta(salpica, en(x, y)); c.sacude = 0.08
		"carga": if absf(x - c.m.x) < 14.0: c.son.toca("carga"); suelta(chispa, en(x, y + 0.3))
		"rayo": destella(x, y)
		"ahogo": c.son.toca("muere")
		"punto2": c.son.toca("punto"); suelta(chispa, tela2.position + Vector3(0.5, 2.6, 0.2))
		"meta": suelta(chispa, en(x, y + 1.0)); suelta(pet, en(j.xmeta, y + 4.0))
		"renace": c.renace()
		"punto": suelta(chispa, tela.position + Vector3(0.5, 2.6, 0.2))
		"aviso": marcador.di(d)

func _apaga(n: MeshInstance3D, si: bool) -> void:
	for i in n.mesh.get_surface_count():
		if n.mesh.surface_get_material(i) == estrella.mesh.surface_get_material(0): n.set_surface_override_material(i, gastado if si else null)

var molinos: Array[Node3D] = []; var polea: Node3D; var luz_rayo: MeshInstance3D; var apaga_rayo := 0.0
func _viento_y_molinos() -> void:
	for n in c.get_node("Plataformas").get_children(): if n.name.begins_with("Rotor"): molinos.append(n)
	for n in c.get_node("Escenario").get_children(): if n.name.begins_with("Rotor"): molinos.append(n)
	polea = c.get_node_or_null("Pistas/Polea"); luz_rayo = c.get_node_or_null("Objetos/Rayo")
	if polea: polea.visible = false
	if luz_rayo: luz_rayo.visible = false

func destella(x: float, y: float) -> void:
	if not luz_rayo or absf(x - c.m.x) > 16.0: return
	var pie: float = c.alto_camino(x); luz_rayo.visible = true; apaga_rayo = 0.3; luz_rayo.position = en(x, pie); luz_rayo.scale = Vector3(1.0, (y - pie + 0.2) / 3.0, 1.0); c.son.toca("rayo"); c.sacude = 0.07; suelta(chispa, en(x, pie + 0.2))

func _mueve_molinos(dt: float) -> void:
	for n in molinos: n.rotation.z = -c.plat.t * (0.62 if n.name.begins_with("RotorP") else 0.35) + n.get_meta("fase", 0.0)
	if polea: polea.visible = c.m.tiro >= 0; if polea.visible: polea.position = en(c.m.x, c.m.y + c.m.MANO)
	if apaga_rayo > 0.0:
		apaga_rayo -= dt; luz_rayo.scale.x = (1.0 if fmod(apaga_rayo, 0.1) > 0.04 else -0.7) * minf(apaga_rayo * 8.0, 1.0) + 0.001; if apaga_rayo <= 0.0: luz_rayo.visible = false
