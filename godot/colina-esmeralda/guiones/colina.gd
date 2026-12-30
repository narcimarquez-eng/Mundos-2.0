@tool
extends Node3D
## Une la física (movimiento.gd), la cámara (seguimiento.gd) y los mandos (mandos.gd) con la escena, y anima el decorado.

@export var alturas: PackedFloat32Array
@export var nx := 0
@export var paso := 0.25
@export var origen := Vector2.ZERO
@export var carril: PackedVector2Array
@export var solidos: PackedVector4Array   # x0, x1, base, techo

const M := preload("res://guiones/movimiento.gd")
const Seguimiento := preload("res://guiones/seguimiento.gd")
const Mandos := preload("res://guiones/mandos.gd")
const Partida := preload("res://guiones/partida.gd")
const Eco := preload("res://guiones/eco.gd")
const Sonido := preload("res://guiones/sonido.gd")
const Plataformas := preload("res://guiones/plataformas.gd")
var INICIO := -19.3        # se juega de izquierda a derecha
var REFERENCIA := 0.2      # donde se ajustó el encuadre
var LIMITES := Vector2(-20.6, 113.0)
var LADERA := Vector2(75.4, 88.4)   # aquí el propio camino resbala
const ESCALA := 0.92
@export var ficha: Dictionary          # lo que sale de la plantilla (blender/plantilla.py); vacía en la Colina
var alza_ := 0.62; var tope_cam := Vector2(-16.8, 109.4)
@export var pistas: Array
@export var rulos: Array
@export var muros: PackedVector4Array
var aleja := 0.0; var lado := 0.0; var inclino := 0.0     # en los loops el héroe pasa de detrás a delante
@export var mat_hierba: ShaderMaterial
@export var mata_ligera: Mesh       # las dos que usa la web, cerca y lejos
@export var mata_fina: Mesh
var densidad: Array = [1.0, 0.75, 0.6, 0.48, 0.38]
var m := M.new(); var plat := Plataformas.new(); var seg := Seguimiento.new(); var mandos: Control
var eco := Eco.new(); var rebobina := 0.0; var son: Node; var acum := 0.0; var antes := Vector2.ZERO; var mira := 1.0; var aplasta := 0.0; var paso_polvo := 0.0
var perfil := PackedVector2Array()        # altura y z del camino cada 10 cm
var polvo: CPUParticles3D; var giro_heroe := 0.62
var t := 0.0; var anim := ""
var demo := false
var costa: Node; var partida: Node3D; var sacude := 0.0; var fijos := {}   # fijos: lo ya recogido, que no flota
var bases := {}
@onready var heroe: Node3D = get_node_or_null("Personajes/Miko")
@onready var camara: Camera3D = get_node_or_null("Camara")

func altura(px: float, pz: float) -> float:
	var u := (px - origen.x) / paso; var v := (pz - origen.y) / paso; var i := int(u); var j := int(v); var a := u - i; var b := v - j; var k := j * nx + i
	return lerpf(lerpf(alturas[k], alturas[k + 1], a), lerpf(alturas[k + nx], alturas[k + nx + 1], a), b)

func en_carril(px: float) -> Vector3:
	for i in carril.size() - 1:
		if carril[i + 1].x >= px or i == carril.size() - 2:
			var z := lerpf(carril[i].y, carril[i + 1].y, clampf((px - carril[i].x) / (carril[i + 1].x - carril[i].x), 0, 1)); return Vector3(px, altura(px, z), z)
	return Vector3.ZERO

func en_perfil(px: float) -> Vector3:
	var u := clampf((px - LIMITES.x + 1.0) * 10.0, 0, perfil.size() - 1.001); var i := int(u); var q := perfil[i].lerp(perfil[i + 1], u - i); return Vector3(px, q.x, q.y)
func alto_camino(px: float) -> float:
	var r := plat.rio(px)
	if r >= 0: return plat.rios[r][2] - 1.3
	return en_perfil(px).y

func _ladera() -> Array:
	var h := PackedFloat32Array(); var n := roundi((LADERA.y - LADERA.x) * 10.0)
	for i in n + 1: h.append(alto_camino(LADERA.x + i * 0.1))
	return [LADERA.x, LADERA.y, h]

func _ready() -> void:
	if Engine.is_editor_hint(): return
	if ficha:
		INICIO = ficha.inicio; REFERENCIA = ficha.inicio; LIMITES = Vector2(ficha.limites[0], ficha.limites[1]); tope_cam = Vector2(LIMITES.x + 3.8, LIMITES.y - 3.6); alza_ = 1.0
		plat.lista = ficha.plataformas; plat.turbos = ficha.turbos; plat.rios = []; m.aguas = ficha.aguas; m.lianas = ficha.lianas; m.vientos = ficha.get("vientos", []); m.tirolinas = ficha.get("tirolinas", []); m.columpios = ficha.get("columpios", []); plat.faroles = ficha.get("faroles", [])
	demo = "--demo" in OS.get_cmdline_user_args()
	if ficha: for q in ficha.perfil: perfil.append(Vector2(q[0], q[1]))
	else: for i in roundi((LIMITES.y - LIMITES.x + 2.0) * 10.0) + 1: var q := en_carril(LIMITES.x - 1.0 + i * 0.1); perfil.append(Vector2(q.y, q.z))
	m.terreno = alto_camino; m.solidos = solidos.duplicate(); m.solidos.append_array(muros); m.limites = LIMITES; plat.prepara(m); plat.pon_puertas(ficha.get("placas", []), ficha.get("puertas", [])); m.pistas = pistas + (ficha.laderas.map(func(l): LADERA = Vector2(l[0], l[1]); return _ladera()) if ficha else [_ladera()]); m.rulos = rulos; m.x = INICIO
	for a in OS.get_cmdline_user_args(): if a.begins_with("--en="): m.x = float(a.substr(5))
	m.y = m.apoyo(m.x, 99.0 if m.x != INICIO else 0.5); antes = Vector2(m.x, m.y)
	seg.limites = tope_cam; seg.coloca(m.x, m.y, en_perfil(m.x).z)
	son = Sonido.new(); add_child(son)
	mandos = Mandos.new(); mandos.salto.connect(_salta); var capa := CanvasLayer.new(); add_child(capa)
	polvo = emisor({"n": 9, "vida": 0.5, "vel": Vector2(0.5, 1.5), "tam": 0.42, "col": Color(0.93, 0.80, 0.58, 0.55), "g": -0.6, "abre": 75.0})
	eco.m = m; partida = Partida.new(); add_child(partida); eco.prepara(m, partida.j); plat.eco = eco; mandos.eco.connect(_eco); eco.activo = not ficha.get("robo"); partida.prepara(self, capa); capa.add_child(mandos)
	if RenderingServer.get_current_rendering_method() == "gl_compatibility": ajusta_web()
	if OS.has_feature("web") or "--como-web" in OS.get_cmdline_user_args():
		$Ambiente/Sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS; $Ambiente/Sol.directional_shadow_split_1 = 0.45
		for n in $Escenario.get_children() + $Vegetacion.get_children(): if n.name.begins_with("Fondo") or n.name.begins_with("Terreno"): n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		densidad = [0.62, 0.52, 0.44, 0.37, 0.30]
		for n in $Vegetacion/Hierba.get_children():
			n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if n.name.begins_with("mata_a"): var mm: MultiMesh = n.multimesh; mm.mesh = mata_fina if n.name.get_slice("_", 3).to_int() < 0 else mata_ligera
		if OS.has_feature("web_android") or OS.has_feature("web_ios"): nivel = 1
		calidad()
	for p in [heroe]:
		var ap: AnimationPlayer = p.find_children("*", "AnimationPlayer", true, false)[0]; bases[p] = ap
		for a in ["Idle", "Walk", "Run", "Fall"]: if ap.has_animation(a): ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	if ficha.get("mision"): costa = load("res://guiones/costa.gd").new(); add_child(costa); costa.prepara(self)
	calienta()
	pon_anim("Idle")
	for g in [$Objetos/PiezasAzules, $Objetos/Anillos, $Objetos/Gema, $Objetos/Corazones]: for n in g.get_children(): n.set_meta("y", n.position.y)

static var caliente := false
func calienta() -> void:
	## Dibuja una vez todo el nivel bajo un telón, para que nada se prepare a mitad de un salto.
	if caliente or DisplayServer.get_name() == "headless": return
	caliente = true; var telon := CanvasLayer.new(); telon.layer = 90; var co := ColorRect.new(); co.color = Color(0.55, 0.78, 0.90); co.set_anchors_preset(Control.PRESET_FULL_RECT); telon.add_child(co); add_child(telon)
	var l := []
	for n in find_children("*", "Node3D", true, false):
		var g := n as GeometryInstance3D; l.append([n, n.visible, g.extra_cull_margin if g else 0.0]); n.visible = true
		if g: g.extra_cull_margin = 16384.0
	set_process(false)
	for i in 3: await RenderingServer.frame_post_draw
	for q in l:
		if not is_instance_valid(q[0]): continue
		q[0].visible = q[1]
		if q[0] is GeometryInstance3D: q[0].extra_cull_margin = q[2]
	set_process(true); await get_tree().process_frame; telon.queue_free()

static var hechos := {}     # los materiales se comparten al volver a empezar
func ajusta_web() -> void:
	# El motor web no tiene SSIL ni translucidez: se compensa con la luz y el contraste.
	var en: Environment = $Ambiente/Entorno.environment
	en.tonemap_mode = Environment.TONE_MAPPER_LINEAR; en.adjustment_contrast = 1.06; en.adjustment_saturation = 1.16; en.ambient_light_energy = 0.60; en.tonemap_exposure = 1.0; en.ssil_enabled = false
	(en.sky.sky_material as ShaderMaterial).set_shader_parameter("web", true)
	for m in $Objetos.find_children("*", "MeshInstance3D", true, false):
		for i in m.mesh.get_surface_count():
			var o = m.mesh.surface_get_material(i)
			if o is StandardMaterial3D and o.emission_enabled and not hechos.has(o): hechos[o] = 1; o.emission_energy_multiplier *= 1.5; o.metallic *= 0.55
	materiales_web()
	camara.attributes = null; $Ambiente/Sol.light_energy = 0.66
	if ficha and ficha.get("luz", "") == "noche": $Ambiente/Sol.light_energy = 0.42; en.ambient_light_energy = 0.52; en.adjustment_contrast = 1.02
	if ficha and ficha.get("luz", "") == "tormenta": $Ambiente/Sol.light_energy = 0.24; en.ambient_light_energy = 0.40; en.adjustment_saturation = 0.98

var nivel := 0; var reloj := -3.0; var lentos := 0; var holgados := 0; var techo := 0; var subio := -99.0
func calidad() -> void:
	# 0 completa … 4 mínima
	get_viewport().scaling_3d_scale = [1.0, 0.9, 0.8, 0.68, 0.55][nivel]
	for n in $Vegetacion/Hierba.get_children(): n.multimesh.visible_instance_count = int(n.multimesh.instance_count * densidad[nivel])
	$Ambiente/Sol.directional_shadow_max_distance = [46.0, 42.0, 38.0, 34.0, 30.0][nivel]
	get_viewport().msaa_3d = Viewport.MSAA_DISABLED if nivel > 3 else Viewport.MSAA_2X
	$Ambiente/Entorno.environment.glow_enabled = nivel < 4

func vigila() -> void:
	# Baja si no llega a 57 imágenes por segundo; prueba a subir si va sobrado y, si no aguanta, no insiste.
	var ya := Time.get_ticks_msec() / 1000.0
	if reloj < 0.0: reloj = ya + 3.0   # deja pasar la compilación de los sombreadores
	if ya - reloj < 1.0: return
	reloj = ya; var f := Engine.get_frames_per_second(); lentos = lentos + 1 if f < 57 else 0; holgados = holgados + 1 if f >= 58 else 0
	if lentos >= 3 and nivel < 4:
		if ya - subio < 8.0: techo = nivel + 1
		cambia(nivel + 1, ya)
	elif holgados >= 5 and nivel > techo: subio = ya; cambia(nivel - 1, ya)
func cambia(n: int, ya: float) -> void: nivel = n; lentos = 0; holgados = 0; reloj = ya + 1.0; calidad(); print("calidad ", n)

func materiales_web() -> void:
	($Objetos/Gema/Gema.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("brillo", 0.62)

func pon_anim(a: String, mez := 0.16, vel := 1.0) -> void:
	if a == anim: return
	anim = a; bases[heroe].speed_scale = 1.0; bases[heroe].play(a, mez, vel)

func emisor(o: Dictionary) -> CPUParticles3D:
	var e := CPUParticles3D.new(); e.emitting = false; e.one_shot = true; e.explosiveness = 0.95; e.amount = o.n; e.lifetime = o.vida; e.local_coords = false
	e.direction = Vector3.UP; e.spread = o.abre; e.initial_velocity_min = o.vel.x; e.initial_velocity_max = o.vel.y; e.gravity = Vector3(0, o.g, 0); e.scale_amount_min = 0.6; e.scale_amount_max = 1.2
	e.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if o.has("malla"): e.mesh = o.malla; e.angle_max = 360.0; e.angular_velocity_min = -400.0; e.angular_velocity_max = 400.0
	else:
		e.damping_min = 1.5; e.damping_max = 2.5; var c := Curve.new(); c.add_point(Vector2(0, 0.45)); c.add_point(Vector2(0.4, 1)); c.add_point(Vector2(1, 0.8)); e.scale_amount_curve = c
		var g := Gradient.new(); g.set_color(0, o.col); g.set_color(1, Color(o.col, 0.0)); e.color_ramp = g
		var f := GradientTexture2D.new(); f.width = 48; f.height = 48; f.fill = GradientTexture2D.FILL_RADIAL; f.fill_from = Vector2(0.5, 0.5); f.fill_to = Vector2(0.5, 0.0); f.gradient = Gradient.new(); f.gradient.set_color(0, Color.WHITE); f.gradient.set_color(1, Color(1, 1, 1, 0))
		var ma := StandardMaterial3D.new(); ma.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; ma.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; ma.vertex_color_use_as_albedo = true; ma.albedo_texture = f; ma.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
		var q := QuadMesh.new(); q.size = Vector2(o.tam, o.tam); q.material = ma; e.mesh = q
	add_child(e); e.position = Vector3(0, -3, 0); e.restart(); return e   # una vez bajo el suelo, para compilar el sombreador al cargar

func _eco() -> void:
	if rebobina <= 0.0 and eco.usa(): rebobina = 0.55; antes = Vector2(m.x, m.y); acum = 0.0; aplasta = 0.0; lado = 0.0; anim = ""

func _rebobina(dt: float) -> void:
	## Todo se para y Miko vuelve sobre sus pasos a toda prisa.
	rebobina = maxf(rebobina - dt, 0.0); var u := smoothstep(0.0, 1.0, rebobina / 0.55); var c: Array = eco.camino; var q: Array = c[clampi(int(u * (c.size() - 1)), 0, c.size() - 1)]; var p := en_perfil(q[0]); p.y = q[1]
	if q[4]: p.z += q[4][3]; if anim != q[4][0]: pon_anim(q[4][0], 0.0)
	heroe.position = p; heroe.visible = true; if q[4]: heroe.basis = Basis(Vector3.BACK, q[4][1]) * Basis(Vector3.UP, q[4][2]) * Basis.from_scale(Vector3.ONE * ESCALA)
	$Personajes/SombraMiko.visible = false; seg.coloca(p.x, p.y, en_perfil(p.x).z); partida.rebobina(u, dt); encuadra(dt)
	if rebobina <= 0.0: anim = ""; pon_anim("Idle", 0.0); giro_heroe = 0.62

func renace() -> void:
	antes = Vector2(m.x, m.y); seg.coloca(m.x, m.y, en_perfil(m.x).z); mira = 1.0; pon_anim("Idle", 0.0)

func _salta() -> void:
	if partida.j.fin > 2.5: get_tree().reload_current_scene()
	elif partida.j.fin < 0.0 and partida.j.muerto <= 0.0: m.pulsa_salto()

func levanta(p: Vector3) -> void: polvo.position = p + Vector3(0, 0.06, 0.12); polvo.restart()

func mando() -> float:
	if not demo: return mandos.objetivo()
	if (t > 1.2 and t < 1.25) or (t > 2.6 and t < 2.65): m.pulsa_salto()
	return M.CORRER * (1.0 if t > 0.4 and t < 3.2 else 0.0)

func _process(dt: float) -> void:
	if Engine.is_editor_hint(): return
	if OS.has_feature("web"): vigila()
	dt = minf(dt, 0.05); t += dt; mandos.carga = eco.carga if eco.activo else -1.0
	if rebobina > 0.0: _rebobina(dt); return
	var d := mando(); var pulsado: bool = mandos.mantiene() or demo; acum += dt
	while acum >= M.PASO: acum -= M.PASO; antes = Vector2(m.x, m.y); plat.antes(); eco.antes(); m.paso(partida.j.objetivo(d), pulsado and partida.j.muerto <= 0.0); plat.despues(); partida.j.paso(); eco.graba([anim, inclino, giro_heroe, lado, bases[heroe].speed_scale])
	var v := antes.lerp(Vector2(m.x, m.y), acum / M.PASO); var p := en_perfil(v.x); p.y = v.y
	var vivo: bool = partida.j.muerto <= 0.0; if d and vivo and partida.j.aturdido <= 0.0: mira = signf(d)
	if m.lanzado: m.lanzado = false; anim = ""; pon_anim("DoubleJump", 0.06); levanta(p)
	if m.voltereta: m.voltereta = false; son.toca("salto", 1.25); pon_anim("DoubleJump", 0.04); aplasta = -0.10; levanta(p)
	if m.chapuza > 0.0:
		if m.chapuza > 2.5: son.toca("chapuzon", 1.15); partida.suelta(partida.salpica, Vector3(p.x, v.y + m.moja, p.z)); sacude = 0.03
		m.chapuza = 0.0
	if m.colgado: m.colgado = false; son.toca("tirolina" if m.tiro >= 0 else "nube"); sacude = 0.03
	if m.brazada: m.brazada = false; son.toca("nube", 0.8); anim = ""; pon_anim("DoubleJump", 0.10, 0.8)
	if m.despega: m.despega = false; son.toca("salto"); pon_anim("Jump", 0.05); aplasta = -0.10; levanta(p)
	if m.golpe > 0.0:
		if m.golpe > 5.0: aplasta = 0.16; levanta(p); if absf(m.vx) < 1.0: pon_anim("Land", 0.04)
		m.golpe = 0.0
	var r := absf(m.vx)
	if not vivo or partida.j.aturdido > 0.0: pass
	elif partida.j.fin > 0.0 and m.suelo and r < 0.3: pon_anim("Victory", 0.15); mira = 0.35
	elif m.liana >= 0:
		pon_anim("Climb", 0.1); bases[heroe].speed_scale = absf(m.trepando) / 2.6
	elif m.tiro >= 0:
		pon_anim("Climb", 0.08); bases[heroe].speed_scale = 0.0; mira = 1.0; if fmod(t, 0.18) < dt: partida.suelta(partida.chispa, en_perfil(p.x) * Vector3(1, 0, 1) + Vector3(0, v.y + m.MANO, 0))
	elif m.columpio >= 0: pon_anim("Climb", 0.08); bases[heroe].speed_scale = 0.0
	elif m.viento >= 0: pon_anim("Fall", 0.2)
	elif m.nada and not m.suelo:
		if anim != "DoubleJump" or m.vy < 0.5: pon_anim("Fall", 0.25)
	elif not m.suelo:
		if m.vy < -1.0 and (anim != "DoubleJump" or m.vy < -5.0): pon_anim("Fall", 0.14)
	elif m.rulo >= 0: pon_anim("Run", 0.1); bases[heroe].speed_scale = clampf(absf(m.vr) / 5.0, 1.0, 2.0)
	elif m.cuesta * m.vx < -1.2 and r > 4.0:
		pon_anim("Crouch", 0.12); if paso_polvo <= 0.0: paso_polvo = 0.12; levanta(p)
	elif r > 3.0: pon_anim("Run", 0.12); bases[heroe].speed_scale = clampf(r / 4.6, 0.8, 2.0)
	elif r > 0.35: pon_anim("Walk", 0.14); bases[heroe].speed_scale = clampf(r / 1.9, 0.6, 1.6)
	elif anim in ["Run", "Walk", "Fall", "Jump", "DoubleJump", "Hit", "Crouch"] or not bases[heroe].is_playing(): pon_anim("Idle", 0.2)
	paso_polvo -= dt
	if m.suelo and m.moja > 0.05 and r > 0.8 and paso_polvo <= 0.0: paso_polvo = 0.22; partida.suelta(partida.salpica2, Vector3(p.x, v.y + m.moja, p.z + 0.1))
	if m.suelo and m.moja <= 0.0 and (m.derrapa or r > 6.6) and paso_polvo <= 0.0: paso_polvo = 0.12 if m.derrapa else 0.42; levanta(p)
	var meta := 0.0
	if m.rulo >= 0: meta = lerpf(-0.75, 0.75, fposmod(m.angulo, TAU) / TAU)
	else:
		for c in rulos:   # corriendo se entra por detrás y se sale por delante; despacio se pasa por delante de todo
			var lejos := absf(v.x - c[0])
			if lejos < c[2] + 1.6 and m.pista < 0: meta = signf(v.x - c[0]) * 0.75 * smoothstep(c[2] + 1.2, c[2], lejos) if r > M.ENTRA - 0.4 and (m.suelo or lado * m.vx < 0.0) else 1.75 * smoothstep(c[2] + 1.5, c[2] + 0.4, lejos)
	lado = lerpf(lado, meta, 1.0 - exp(-dt * 16.0)); p.z += lado
	if m.liana >= 0: mira = m.lianas[m.liana][3]
	if m.nada and not m.suelo and m.rulo < 0: inclino = lerp_angle(inclino, -clampf(m.vx / 3.3, -1, 1) * 1.0, 1.0 - exp(-dt * 6.0))
	elif m.columpio >= 0: inclino = lerp_angle(inclino, m.angulo_col(m.columpio, m.reloj) * 1.1, 1.0 - exp(-dt * 12.0))
	elif m.tiro >= 0: inclino = lerp_angle(inclino, 0.30, 1.0 - exp(-dt * 7.0))
	elif m.viento >= 0 and not m.suelo: inclino = lerp_angle(inclino, -clampf(m.vx / 7.0, -1, 1) * 0.7 + sin(t * 3.0) * 0.08, 1.0 - exp(-dt * 7.0))
	elif m.rulo >= 0: inclino = fposmod(m.angulo + PI, TAU) - PI
	else: inclino = lerp_angle(inclino, atan(m.cuesta) * 0.85, 1.0 - exp(-dt * 14.0))
	heroe.position = p; aplasta = lerpf(aplasta, 0.0, 1.0 - exp(-dt * 13.0)); heroe.scale = Vector3(1 + aplasta * 0.55, 1 - aplasta, 1 + aplasta * 0.55) * ESCALA
	var giro := mira * (1.35 if r > 0.4 or not m.suelo else 0.62); giro_heroe = lerp_angle(giro_heroe, giro, 1.0 - exp(-dt * 16.0)); heroe.basis = Basis(Vector3.BACK, inclino) * Basis(Vector3.UP, giro_heroe) * Basis.from_scale(heroe.scale)
	var s: MeshInstance3D = $Personajes/SombraMiko; var pie := m.apoyo(v.x, v.y + 0.1); s.position = Vector3(p.x, pie + 0.035, p.z); s.scale = Vector3.ONE / (1.0 + (v.y - pie) * 0.5)
	s.visible = m.rulo < 0
	if m.pista >= 0: s.basis = Basis(Vector3.BACK, atan(m.cuesta)) * Basis.from_scale(s.scale)
	elif pie - alto_camino(v.x) < 0.05: inclina(s)
	else: s.rotation = Vector3.ZERO
	if m.liana >= 0 or m.moja > 0.2: s.visible = false
	partida.pinta(dt)
	var cer: Dictionary = partida.j.bichos[0] if partida.j.bichos else {"x": v.x, "vencido": 0.0}
	for b in partida.j.bichos: if absf(b.x - v.x) < absf(cer.x - v.x): cer = b
	mat_hierba.set_shader_parameter("pisada", p); mat_hierba.set_shader_parameter("pisada2", en_perfil(cer.x) if cer.vencido < 0.0 else Vector3(0, -99, 0))
	var cerca := 0.6 * smoothstep(16.0, 2.0, absf(v.x - 7.5))
	for q in m.aguas: cerca = maxf(cerca, smoothstep(14.0, 0.0, maxf(q[0] - v.x, v.x - q[1])))
	for q in plat.rios: cerca = maxf(cerca, smoothstep(15.0, 0.0, absf(v.x - q[0]) - q[1]) * (0.5 if q[1] < 2.0 else 1.0))
	var aire := 1.0 if m.viento >= 0 else 0.0
	for q in m.vientos: aire = maxf(aire, 0.45 * smoothstep(9.0, 1.0, absf(v.x - (q[0] + q[1]) * 0.5)))
	son.sopla(dt, maxf(aire, 0.7 if m.tiro >= 0 else 0.0)); son.oye(dt, cerca, partida.j.fin >= 0.0)
	flota($Objetos/Corazones, 0.09, 1.3); flota($Objetos/PiezasAzules, 0.07, 1.4); flota($Objetos/Anillos, 0.05, 1.9); flota($Objetos/Gema, 0.08, 1.0)
	if m.rulo >= 0: var c: Array = rulos[m.rulo]; seg.sigue(dt, lerpf(c[0], v.x, 0.3), lerpf(c[1], v.y, 0.35), en_perfil(c[0]).z, signf(m.vr) * 5.0, true, M.CORRER)
	elif partida.j.jefe and partida.j.jefe.dentro(): var w: Vector2 = partida.j.jefe.ruedo; seg.sigue(dt, lerpf((w.x + w.y) * 0.5, v.x, 0.12), partida.j.jefe.suelo + clampf(v.y - partida.j.jefe.suelo - 3.0, 0.0, 3.0), en_perfil((w.x + w.y) * 0.5).z, 0.0, true, M.CORRER)
	elif partida.j.jefe and partida.j.jefe.estado == "persigue": seg.sigue(dt, v.x - 2.6, v.y, p.z - lado, 0.0, m.suelo, M.CORRER)
	else: seg.sigue(dt, v.x, v.y, p.z - lado, m.vx, m.suelo, M.CORRER)
	if partida.j.jefe: aleja = lerpf(aleja, 3.6 if partida.j.jefe.dentro() else 1.2 if partida.j.jefe.estado == "persigue" else 0.0, 1.0 - exp(-dt * 1.8))
	encuadra(dt)

func encuadra(dt: float) -> void:
	var o := en_perfil(REFERENCIA); var dz := maxf(seg.z - o.z, 0.0) + minf(seg.z - o.z, 0.0) * 0.3; var alza := maxf(seg.y - o.y, 0.0) * alza_ + minf(seg.y - o.y, 0.0)
	if ficha and ficha.get("alto"): alza = seg.y - 0.4      # el nivel no empieza a ras del suelo
	var vert := get_viewport().get_visible_rect().size; var asp := vert.x / vert.y; camara.fov = (36.0 if asp > 1.5 else rad_to_deg(2.0 * atan(tan(deg_to_rad(18.0)) * minf(1.5 / asp, 1.55)))) + seg.abre * 2.5
	sacude = maxf(sacude - dt * 0.4, 0.0); alza += sin(t * 70.0) * sacude; var vi := _vista(seg.x); alza += vi.z; vi.x += aleja
	camara.position = Vector3(seg.x, 3.7 + alza + sin(t * 0.5) * 0.02, 15.2 + dz + vi.x); var a := Vector3(seg.x - clampf(seg.x, -5, 5) * 0.06, 2.72 + alza + vi.x * 0.16, dz)
	if vi.y: camara.position = a + (camara.position - a).rotated(Vector3.UP, -vi.y); a.x += vi.y * 3.0; camara.position.x += vi.y * 3.0
	camara.look_at(a)
	if costa: costa.pinta(dt)

func _vista(x: float) -> Vector3:
	## Encuadre propio de cada sitio: lo que se aleja la cámara, lo que gira hacia delante y lo que sube.
	var l: Array = ficha.get("vistas", []) if ficha else []; if l.is_empty(): return Vector3.ZERO
	var k := 0; while k < l.size() - 2 and l[k + 1][0] < x: k += 1
	var u := smoothstep(l[k][0], l[k + 1][0], x); return Vector3(lerpf(l[k][1], l[k + 1][1], u), deg_to_rad(lerpf(l[k][2], l[k + 1][2], u)), lerpf(l[k][3], l[k + 1][3], u))

func flota(g: Node, amp: float, giro: float) -> void:
	var i := 0
	for n in g.get_children():
		if fijos.has(n): pass
		elif n.name.begins_with("Halo"): n.position.y = n.get_meta("y") + sin(t * 1.9 + (i - 1) * 0.35) * amp
		else: n.position.y = n.get_meta("y") + sin(t * 1.9 + i * 0.35) * amp; n.rotation.y += get_process_delta_time() * giro
		i += 1

func inclina(s: Node3D) -> void:
	var p := s.position; var e := 0.3; var nn := Vector3(altura(p.x - e, p.z) - altura(p.x + e, p.z), 2 * e, altura(p.x, p.z - e) - altura(p.x, p.z + e)).normalized()
	var esc := s.scale; s.basis = Basis(Quaternion(Vector3.UP, nn)).scaled(esc)
