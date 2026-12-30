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
	var mm := BoxMesh.new(); mm.size = Vector3(0.3, 0.2, 0.2); var lm: Mesh = bloques[0].mesh if bloques else null; if not lm: mm.material = StandardMaterial3D.new(); mm.material.albedo_color = Color(0.50, 0.36, 0.24)
	if lm: for i in lm.get_surface_count(): if lm.surface_get_material(i).albedo_texture: mm.material = lm.surface_get_material(i)   # el ladrillo, no el mortero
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
	if c.ficha and c.ficha.get("jefe"): _prepara_jefe()
	_prepara_eco()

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
			"losa": c.son.toca("golpe", 0.8 if d.pisada else 1.1)
			"puerta": c.son.toca("puerta"); c.sacude = 0.05
			"heno": c.son.toca("nube", 0.7); suelta(paja, en(d.x, d.y + 0.2)); _regala(d)
			"farol": c.son.toca("farol"); suelta(chispa, en(d.x + 0.6, d.y + 1.8)); c.sacude = 0.02
			"tiembla", "deshace", "florece": c.son.toca("nube"); suelta(pet, en(d.x, d.y - 0.2))
			"brota": c.son.toca("brota"); semilla.visible = false; c.sacude = 0.12; suelta(chispa, semilla.position); marcador.di("¡Un tallo gigante!")
	q.sucesos.clear()
	for i in turbos.size(): giro_t[i] = maxf(giro_t[i] - dt * 0.9, 0.0); turbos[i].rotate_object_local(Vector3.UP, -dt * (2.6 + giro_t[i] * 26.0)); turbos[i].scale = Vector3.ONE * (1.0 + giro_t[i] * 0.25)
	_mueve_molinos(dt); _noche(dt); _jefe(dt); _eco(dt); _pueblo(dt)
	if rueda: rueda.rotation.z = -q.t * q.VUELTA
	for i in pl.size():
		var p: Dictionary = q.todas[i]; var n := pl[i]; var z: float = c.en_perfil(p.x0 if p.tipo != "cesta" else q.NORIA.x).z
		match p.tipo:
			"seta": var a: float = p.get("ap", 0.0); p["ap"] = maxf(a - dt * 1.7, 0.0); var o := sin(a * 22.0) * a * a * 0.30; n.scale = Vector3(1 - o * 0.6, 1 + o, 1 - o * 0.6) * 1.32
			"luz", "heno", "firme": pass
			"barca": n.position = Vector3(p.x, p.y, z); n.rotation = Vector3(0, 0, sin(q.t * 1.15 + p.x0 + 0.9) * 0.05)
			"tendedero": var a: float = p.get("ap", 0.0); p["ap"] = maxf(a - dt * 1.7, 0.0); n.scale = Vector3(1.0, 1.0 + sin(a * 22.0) * a * a * 0.5, 1.0)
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
		"chilla": if absf(x - c.m.x) < 14.0: c.son.toca("chilla")
		"jefe": _jefe_estado(d)
		"jefe_golpe": c.son.toca("pisoton"); c.sacude = 0.20; suelta(trozos, en(x, y + 0.3)); c.levanta(en(x - 1.0, y + 0.1)); c.levanta(en(x + 1.0, y + 0.1))
		"jefe_duro": c.son.toca("golpe"); suelta(chispa, en(x, y))
		"jefe_dano": c.son.toca("pisa"); c.son.toca("rugido", 1.5); suelta(chispa, en(x, y)); c.sacude = 0.12
		"jefe_rayo": destella(x, y + 7.0)
		"jefe_fuera": marcador.di("¡Cornelio vencido!"); c.son.toca("gema", 0.8); escampa = 0.0; suelta(pet, en(x, y + 1.0)); if campana: t_campana = 0.0; campana.visible = true; campana.position = en(x, y + 2.0)
		"eco": c.son.toca("eco"); suelta(humo, en(x, y + 0.8))
		"eco_fin": c.son.toca("nube", 1.3); suelta(humo, en(x, y + 0.6))
		"rescate": marcador.di("¡Salvado por tu vida pasada!")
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

# --- bosque de noche
var luces := []; var llamas := []; var cuerdas: Array[Node3D] = []; var lampara: OmniLight3D; var listo := false
func _noche(dt: float) -> void:
	if not listo:
		listo = true
		for i in c.plat.todas.size(): if c.plat.todas[i].tipo == "luz":
			var ma: ShaderMaterial = pl[i].mesh.surface_get_material(0).duplicate(); pl[i].set_surface_override_material(0, ma); luces.append([pl[i], ma, c.plat.todas[i], 0.0])
		for i in c.plat.faroles.size():
			var n: MeshInstance3D = c.get_node("Pistas/Llama%d" % i); var ma: StandardMaterial3D = n.mesh.surface_get_material(0).duplicate(); n.set_surface_override_material(0, ma); llamas.append([ma, c.get_node("Pistas/HaloFarol%d" % i), c.plat.faroles[i][2]])
		for i in c.m.columpios.size(): cuerdas.append(c.get_node("Pistas/Cuerda%d" % i))
		if c.ficha and c.ficha.get("luz", "") == "noche": lampara = OmniLight3D.new(); lampara.light_color = Color(1.0, 0.80, 0.48); lampara.omni_range = 6.5; lampara.light_energy = 1.1; lampara.omni_attenuation = 1.2; add_child(lampara)
	if lampara: lampara.position = c.heroe.position + Vector3(0.2, 1.9, 1.3)
	for q in luces:
		var queda: float = c.plat.enc[q[2].g]; var meta := 1.0 if queda > 1.4 or (queda > 0.0 and fmod(queda, 0.28) > 0.12) else 0.15 if queda > 0.0 else 0.0
		q[3] = move_toward(q[3], meta, dt * 7.0); q[1].set_shader_parameter("viva", q[3]); q[0].scale = Vector3.ONE * (0.86 + 0.14 * q[3])
	for q in llamas: var e: float = c.plat.enc[q[2]]; q[0].emission_energy_multiplier = 2.4 if e > 0.0 else 0.35; q[1].visible = e > 0.0
	for i in cuerdas.size(): cuerdas[i].rotation.z = c.m.angulo_col(i, c.m.reloj)

# --- Cornelio
const Jefe := preload("res://guiones/jefe.gd")
var jf; var cor: Node3D; var cor_ap: AnimationPlayer; var cor_giro := 0.0; var muros := []; var k_muros := 0; var sube := 0.0; var no: Array[Node3D] = []; var marcas: Array[Node3D] = []; var escampa := -1.0; var lluvia: MultiMeshInstance3D; var sol0 := 0.0; var amb0 := 0.0; var centella := 3.0; var estrellas: Array[MeshInstance3D] = []; var rayo_luz := 0.0
func _prepara_jefe() -> void:
	var d: Dictionary = c.ficha.jefe; jf = Jefe.new(); jf.m = c.m; jf.j = j; j.jefe = jf; jf.inicio = d.inicio; jf.fin = d.fin; jf.ruedo = Vector2(d.ruedo[0], d.ruedo[1]); jf.suelo = d.suelo; marcador.jefe = jf
	jf.alturas = func(x: float) -> float:
		var h := -1e6
		for k in 5: h = maxf(h, c.alto_camino(x - 2.0 + k))
		return h
	cor = c.get_node("Personajes/Cornelio"); cor_ap = cor.find_children("*", "AnimationPlayer", true, false)[0]; for a in ["Idle", "Walk"]: cor_ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	cor.visible = false; muros = [c.get_node("Pistas/Zarza0"), c.get_node("Pistas/Zarza1")]; k_muros = c.m.solidos.size(); c.m.solidos.append(c.plat.LEJOS); c.m.solidos.append(c.plat.LEJOS)
	for i in 4: no.append(c.get_node("Pistas/Onda%d" % i))
	for i in 3: marcas.append(c.get_node("Pistas/Marca%d" % i))
	lluvia = c.get_node("Pistas/Lluvia"); sol0 = c.get_node("Ambiente/Sol").light_energy; amb0 = c.get_node("Ambiente/Entorno").environment.ambient_light_energy

func _jefe_estado(e: String) -> void:
	match e:
		"persigue": c.son.toca("rugido"); marcador.di("¡Cornelio! ¡Corre!"); c.son.apura(true)
		"ido": marcador.di("¡Uf! ¿Adónde ha ido?"); c.son.apura(false)
		"llega": c.son.apura(true)
		"ruge": c.son.toca("rugido"); marcador.di(["", "Písalo cuando se maree", "¡Ahora vuela! Salta las ondas", "¡Está furioso! Ojo con los rayos"][jf.fase()]); c.sacude = 0.15
		"avisa": c.son.toca("carga", 0.7)
		"embiste": c.son.toca("turbo", 0.7)
		"apunta": c.son.toca("chilla", 0.6)
		"oculto": c.son.apura(false)
		"vencido": c.son.apura(false)

func _jefe(dt: float) -> void:
	if not jf: return
	var e: String = jf.estado; cor.visible = e != "oculto" and not (e == "vencido" and jf.t > 2.6) and (jf.intocable <= 0.0 or fmod(t, 0.14) > 0.05)
	if e == "persigue" and jf.t < 0.3: cor.visible = true
	if cor.visible:
		var p := en(jf.x, jf.y); var meta: float = jf.dir * 1.25 if e in ["persigue", "embiste", "ido"] else jf.dir * 0.75; var an := "Idle"; var ve := 1.0; var in_ := 0.0; var es := Vector3.ONE
		match e:
			"persigue": an = "Walk"; ve = 2.6; in_ = -0.22; if fmod(t, 0.16) < dt: c.levanta(p); if fmod(t, 0.42) < dt: c.sacude = maxf(c.sacude, 0.035)
			"embiste": an = "Walk"; ve = 3.4; in_ = -0.45 * jf.dir; if fmod(t, 0.08) < dt: c.levanta(p)
			"avisa": an = "Attack"; p.x += sin(t * 50.0) * 0.04; in_ = 0.18 * jf.dir
			"ruge", "llega": an = "SpecialSkill"
			"sube", "acecha", "ido": an = "SpecialSkill"; p.y += sin(t * 9.0) * 0.12; in_ = sin(t * 5.0) * 0.08
			"apunta": in_ = 0.0; es = Vector3(0.9, 1.12, 0.9); p.y += jf.t * 0.6
			"cae": es = Vector3(0.86, 1.18, 0.86); cor_giro += dt * 14.0
			"mareado": an = "Hit"; ve = 0.5; in_ = sin(t * 6.0) * 0.16; meta = sin(t * 3.0) * 0.8
			"clavado": an = "Idle"; ve = 2.5; es = Vector3(1.1, 0.80, 1.1); in_ = sin(t * 22.0) * 0.06; p.y -= 0.12
			"herido": an = "Hit"; es = Vector3(1.0, lerpf(0.55, 1.0, minf(jf.t * 2.0, 1.0)), 1.0)
			"vencido": an = "Death"; es = Vector3.ONE * (1.0 - smoothstep(2.0, 2.5, jf.t))
		if cor_ap.current_animation != an and not (an == "Death" and jf.t > 0.3): cor_ap.play(an, 0.12)
		cor_ap.speed_scale = ve; cor_giro = lerp_angle(cor_giro, meta, 1.0 - exp(-dt * 10.0)) if e != "cae" else cor_giro
		cor.position = p; cor.basis = Basis(Vector3.BACK, in_) * Basis(Vector3.UP, cor_giro) * Basis.from_scale(es.maxf(0.001) * 1.22)
		var so: Node3D = c.get_node("Personajes/SombraCornelio"); so.visible = e != "persigue"; so.position = en(jf.x, (jf.suelo if jf.dentro() else c.alto_camino(jf.x)) + 0.05); so.scale = Vector3.ONE * (1.9 if e in ["acecha", "apunta", "cae"] else 1.3)
	else: c.get_node("Personajes/SombraCornelio").visible = false
	if estrellas.is_empty():
		for i in 3: var s := MeshInstance3D.new(); s.mesh = estrella.mesh; s.scale = Vector3.ONE * 0.38; add_child(s); estrellas.append(s)
	for i in 3:   # estrellitas: ahora se le puede pisar
		estrellas[i].visible = jf.debil(); var a := t * 4.0 + i * TAU / 3.0; estrellas[i].position = en(jf.x, jf.y + (2.95 if e == "mareado" else 2.35)) + Vector3(cos(a) * 0.95, sin(a * 2.0) * 0.08, sin(a) * 0.6); estrellas[i].rotation.y = a
	# muros: el de salida está hasta vencerlo; el de entrada se cierra al empezar
	sube = move_toward(sube, 1.0 if jf.dentro() else 0.0, dt * 3.0); var ab: float = clampf(jf.t - 0.5, 0.0, 1.0) if e == "vencido" else 0.0
	for i in 2:
		var x: float = jf.ruedo.x - 0.5 if i == 0 else jf.ruedo.y + 0.5; var al: float = sube if i == 0 else 1.0 - ab; muros[i].position = en(x, jf.suelo - 7.2 * (1.0 - al)); muros[i].visible = al > 0.01
		c.m.solidos[k_muros + i] = Vector4(x - 0.5, x + 0.5, jf.suelo - 1.0, jf.suelo + 40.0) if (jf.dentro() if i == 0 else e != "vencido") else c.plat.LEJOS
	for i in no.size():
		no[i].visible = i < jf.ondas.size()
		if no[i].visible: var o: Dictionary = jf.ondas[i]; no[i].position = en(o.x, jf.suelo + absf(sin(t * 25.0)) * 0.08); no[i].scale = Vector3(-o.dir, 1.0, 1.0); if fmod(t, 0.1) < dt: c.levanta(no[i].position)
	for i in marcas.size():
		marcas[i].visible = i < jf.rayos.size() and jf.rayos[i].t < 1.0
		if marcas[i].visible: marcas[i].position = en(jf.rayos[i].x, jf.suelo + 0.4); marcas[i].scale = Vector3.ONE * (0.6 + jf.rayos[i].t * 0.9)
	# la tormenta: relámpagos hasta ganar; después escampa
	var sol: DirectionalLight3D = c.get_node("Ambiente/Sol"); var env: Environment = c.get_node("Ambiente/Entorno").environment; lluvia.position = c.camara.position + Vector3(0, -1.0, -11.0)
	centella -= dt; rayo_luz = maxf(rayo_luz - dt * 3.5, 0.0)
	if centella < 0.0 and escampa < 0.0: centella = randf_range(4.0, 9.0); rayo_luz = 1.0; c.son.toca("trueno", randf_range(0.8, 1.1))
	if escampa >= 0.0:
		var a := escampa; escampa = minf(escampa + dt / 2.6, 1.0); var q := smoothstep(0.0, 1.0, escampa); (lluvia.multimesh.mesh.material as ShaderMaterial).set_shader_parameter("fuerza", 1.0 - q); lluvia.visible = q < 0.99
		if int(a * 9.0) != int(escampa * 9.0) or escampa == 1.0 and a < 1.0: (env.sky.sky_material as ShaderMaterial).set_shader_parameter("tormenta", 1.0 - q)
		sol.light_color = Color(0.72, 0.80, 1.0).lerp(Color(1.0, 0.91, 0.76), q); sol.light_energy = lerpf(sol0, 0.62, q); env.adjustment_saturation = lerpf(0.98, 1.16, q); env.ambient_light_energy = lerpf(amb0, 0.54, q); env.fog_light_color = Color(0.26, 0.32, 0.43).lerp(Color(0.60, 0.77, 0.94), q)
	else: sol.light_energy = sol0 + rayo_luz * rayo_luz * 1.1

# --- la vida pasada: el gato fantasma
var fan: Node3D; var fan_ap: AnimationPlayer; var fan_mat: ShaderMaterial; var humo: CPUParticles3D; var paja: CPUParticles3D; var sat := 1.0
func _prepara_eco() -> void:
	marcador.eco = c.eco; fan = load("res://personajes/miko.glb").instantiate(); add_child(fan); fan_ap = fan.find_children("*", "AnimationPlayer", true, false)[0]; fan_mat = ShaderMaterial.new(); fan_mat.shader = preload("res://sombreadores/fantasma.gdshader")
	for n in fan.find_children("*", "MeshInstance3D", true, false): n.material_override = fan_mat; n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for a in ["Idle", "Walk", "Run", "Fall"]: if fan_ap.has_animation(a): fan_ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	fan.position = Vector3(c.m.x, c.m.y - 6.0, 0.0)     # se dibuja una vez bajo el suelo, para compilar el sombreador al cargar
	humo = c.emisor({"n": 16, "vida": 0.7, "vel": Vector2(0.8, 2.6), "tam": 0.30, "col": Color(0.55, 0.92, 1.0, 0.8), "g": 1.2, "abre": 180.0})
	var br := BoxMesh.new(); br.size = Vector3(0.22, 0.02, 0.02); br.material = StandardMaterial3D.new(); br.material.albedo_color = Color(0.93, 0.76, 0.32); paja = c.emisor({"n": 26, "vida": 1.0, "vel": Vector2(1.5, 4.5), "tam": 1.0, "col": Color.WHITE, "g": -7.0, "abre": 80.0, "malla": br})
	sat = c.get_node("Ambiente/Entorno").environment.adjustment_saturation; _prepara_pueblo()

func rebobina(u: float, _dt: float) -> void:
	var en_: Environment = c.get_node("Ambiente/Entorno").environment; if sat_antes < 0.0: sat_antes = en_.adjustment_saturation
	en_.adjustment_saturation = sat_antes * (1.0 - 0.75 * sin(PI * clampf(u, 0.0, 1.0))); fan.visible = false
	for s in j.sucesos: _suceso(s[0], s[1], s[2], s[3])
	j.sucesos.clear()
	if c.rebobina <= 0.0: en_.adjustment_saturation = sat_antes; sat_antes = -1.0
var sat_antes := -1.0

func _eco(dt: float) -> void:
	var q = c.eco
	if not q.vivo:
		if t > 0.5: fan.visible = false
	else:
		fan.visible = true; var v = q.vista; var p := en(q.x, q.y); var gi: float = v[2] if v else 1.3; var inc: float = v[1] if v else 0.0; var an: String = v[0] if v else "Idle"; var acabo: bool = q.i >= q.vida.size(); var s: Vector3 = Vector3.ONE * float(c.ESCALA)
		if v: p.z += v[3]
		if q.suelo:
			if acabo: an = "Idle"; gi = 0.62; inc = 0.0
		else: var b: float = 1.0 - (q.alto - q.BOLA) / (q.DE_PIE - q.BOLA); an = "Crouch"; s.y *= lerpf(1.0, 0.72, b); if acabo: inc = 0.0; gi = 0.62; p.y += sin(t * 2.5) * 0.04
		if fan_ap.current_animation != an: fan_ap.play(an, 0.1)
		fan_ap.speed_scale = v[4] if v and not acabo else 1.0; fan.position = p; fan.basis = Basis(Vector3.BACK, inc) * Basis(Vector3.UP, gi) * Basis.from_scale(s)
		fan_mat.set_shader_parameter("viva", 1.0 if not acabo or q.queda > 1.4 or fmod(q.queda, 0.24) > 0.10 else 0.25)

# --- el pueblo: puertas, losas, heno y el robo de la campana
var losas: Array[Node3D] = []; var rejas: Array[Node3D] = []; var campana: Node3D; var t_campana := -1.0; var robo := {}; var t_robo := -1.0; var ladron: Node3D; var ladron_ap: AnimationPlayer; var pistas_vistas := {}
func _prepara_pueblo() -> void:
	for i in c.plat.placas.size(): losas.append(c.get_node("Pistas/Losa%d" % i))
	for i in c.plat.puertas.size(): rejas.append(c.get_node("Pistas/Reja%d" % i))
	campana = c.get_node_or_null("Escenario/Campana"); if not campana: campana = c.get_node_or_null("Pistas/Campana")
	if jf and campana: campana.visible = false
	if c.ficha and c.ficha.get("robo"): robo = c.ficha.robo; ladron = c.get_node("Personajes/Ladron"); ladron_ap = ladron.find_children("*", "AnimationPlayer", true, false)[0]; ladron.visible = false

func _regala(d: Dictionary) -> void:
	if d.has("dado"): return
	d.dado = true
	for i in 5: j.sueltos.append({"x": d.x, "y": d.y + 0.8, "vx": (i - 2) * 1.3, "vy": 6.5, "t": 0.0})

func boton() -> String: return "Toca el fantasma azul" if c.mandos.tactil else "Pulsa C"
func _pueblo(dt: float) -> void:
	var q = c.plat
	for i in losas.size(): losas[i].position.y = move_toward(losas[i].position.y, q.placas[i].y - (0.09 if q.placas[i].pisada else 0.0), dt * 1.2)
	for i in rejas.size(): rejas[i].position.y = q.puertas[i].y + 2.75 * smoothstep(0.0, 1.0, q.puertas[i].ab)
	if t_campana >= 0.0:   # al vencer a Cornelio cae rodando y suena
		t_campana += dt; var y0: float = jf.suelo if jf else campana.position.y; campana.position.y = y0 + 0.72 + absf(cos(t_campana * 4.0)) * 1.6 * exp(-t_campana * 1.4); campana.rotation.z = sin(t_campana * 9.0) * 0.45 * exp(-t_campana * 0.8)
		if t_campana - dt <= 0.4 and t_campana > 0.4: c.son.toca("campana"); marcador.di("¡La campana vuelve a casa!")
	if robo.is_empty(): return
	if t_robo < 0.0:
		if c.m.x > robo.x and j.muerto <= 0.0 and j.fin < 0.0: t_robo = 0.0; ladron.visible = true; j.quieto = 1.75; j.protegido = 0.0; c.son.toca("rugido"); marcador.di("¡Es Cornelio!"); ladron_ap.play("Walk")
	elif t_robo < 9.0: _robo(dt)
	for g in q.puertas:   # el consejo de la primera puerta
		if c.eco.activo and t_robo > 5.0 and not pistas_vistas.has(g.k) and absf(c.m.x - g.x) < 9.0 and c.m.x < g.x: pistas_vistas[g.k] = 1; marcador.di("Pisa la losa, y luego: " + boton().to_lower())

func _robo(dt: float) -> void:
	var a := t_robo; t_robo += dt; var cam := Vector3(robo.campana[0], robo.campana[1], robo.campana[2]); var mi: Vector3 = c.heroe.position; var p := cam
	if t_robo < 0.9: var u := smoothstep(0.0, 1.0, t_robo / 0.9); p = cam + Vector3(-9.0 * (1.0 - u), 5.0 * (1.0 - u) - 0.5, 2.2)
	elif t_robo < 1.7: var u := (t_robo - 0.9) / 0.8; p = (cam + Vector3(0, -0.5, 2.2)).lerp(mi + Vector3(-0.6, 0.6, 0.0), u * u)
	else: var u := t_robo - 1.7; p = Vector3(lado_robo.x + u * 8.0, lado_robo.y + u * u * 4.5 + u * 1.0, lado_robo.z - u * 1.5)
	if a < 0.9 and t_robo >= 0.9: c.son.toca("campana"); c.sacude = 0.1
	if a < 1.7 and t_robo >= 1.7:
		lado_robo = p; j.quieto = 0.0; c.m.rebota(8.0); c.m.saltando = false; c.m.vx = 5.5; j.aturdido = 0.9; j.protegido = 2.0; c.pon_anim("Hit", 0.04); c.son.toca("hiere"); c.sacude = 0.16; marcador.di("¡Se lleva la campana!"); suelta(chispa, mi + Vector3(0, 1, 0))
	ladron.position = p; ladron.basis = Basis(Vector3.BACK, sin(t_robo * 11.0) * 0.08 - (0.35 if t_robo > 0.9 else 0.0)) * Basis(Vector3.UP, 1.25) * Basis.from_scale(Vector3.ONE * 1.22)
	if t_robo > 0.9: campana.position = p + Vector3(0.1, -0.75, 0.3); campana.rotation.z = sin(t_robo * 9.0) * 0.3
	if t_robo > 4.2: ladron.visible = false; campana.visible = false
	if a < 3.4 and t_robo >= 3.4: suelta(humo, mi + Vector3(0, 0.9, 0)); c.son.toca("eco", 1.2); marcador.di("Te queda una vida pasada…")
	if a < 5.8 and t_robo >= 5.8: c.eco.activo = true; marcador.di(boton() + ": vuelves atrás y ella repite tus pasos")
	if t_robo >= 9.0: t_robo = 9.0
var lado_robo := Vector3.ZERO
