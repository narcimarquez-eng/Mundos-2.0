@tool
extends Node3D
## Cámara de juego, animación ligera y un paseo de prueba para el héroe (andar y saltar).

@export var alturas: PackedFloat32Array
@export var nx := 0
@export var paso := 0.25
@export var origen := Vector2.ZERO
@export var carril: PackedVector2Array

const VEL := 4.2
const GRAVEDAD := 22.0
var x := 0.2; var vx := 0.0; var y := 0.0; var vy := 0.0; var suelo := true; var mira := 1.0
var ex := 2.7; var ed := 1.0; var t := 0.0; var cam := 0.0; var anim := ""
var demo := false; var toque := {}
var bases := {}
@onready var heroe: Node3D = get_node_or_null("Personajes/Miko")
@onready var bicho: Node3D = get_node_or_null("Personajes/Mariquin")
@onready var camara: Camera3D = get_node_or_null("Camara")

func altura(px: float, pz: float) -> float:
	var u := (px - origen.x) / paso; var v := (pz - origen.y) / paso; var i := int(u); var j := int(v); var a := u - i; var b := v - j; var k := j * nx + i
	return lerpf(lerpf(alturas[k], alturas[k + 1], a), lerpf(alturas[k + nx], alturas[k + nx + 1], a), b)

func en_carril(px: float) -> Vector3:
	for i in carril.size() - 1:
		if carril[i + 1].x >= px or i == carril.size() - 2:
			var z := lerpf(carril[i].y, carril[i + 1].y, clampf((px - carril[i].x) / (carril[i + 1].x - carril[i].x), 0, 1)); return Vector3(px, altura(px, z), z)
	return Vector3.ZERO

func _ready() -> void:
	if Engine.is_editor_hint(): return
	demo = "--demo" in OS.get_cmdline_user_args()
	if demo: x = -3.6; cam = -1.6
	if RenderingServer.get_current_rendering_method() == "gl_compatibility": ajusta_web()
	var movil := OS.has_feature("web_android") or OS.has_feature("web_ios")
	if movil: nivel = 1; calidad()
	for p in [heroe, bicho]:
		var ap: AnimationPlayer = p.find_children("*", "AnimationPlayer", true, false)[0]; bases[p] = ap
		for a in ["Idle", "Walk", "Run", "Fall"]: if ap.has_animation(a): ap.get_animation(a).loop_mode = Animation.LOOP_LINEAR
	bases[bicho].play("Walk"); pon_anim("Idle")
	for g in [$Objetos/PiezasAzules, $Objetos/Anillos, $Objetos/Gema]: for n in g.get_children(): n.set_meta("y", n.position.y)

func ajusta_web() -> void:
	# El motor web no tiene SSIL ni translucidez: se compensa con la luz y el contraste.
	var en: Environment = $Ambiente/Entorno.environment
	en.tonemap_mode = Environment.TONE_MAPPER_LINEAR; en.adjustment_contrast = 1.06; en.adjustment_saturation = 1.16; en.ambient_light_energy = 0.60; en.tonemap_exposure = 1.0; en.ssil_enabled = false
	(en.sky.sky_material as ShaderMaterial).set_shader_parameter("web", true)
	var hechos := {}
	for m in $Objetos.find_children("*", "MeshInstance3D", true, false):
		for i in m.mesh.get_surface_count():
			var o = m.mesh.surface_get_material(i)
			if o is StandardMaterial3D and o.emission_enabled and not hechos.has(o): hechos[o] = 1; o.emission_energy_multiplier *= 1.5; o.metallic *= 0.55
	materiales_web()
	camara.attributes = null; $Ambiente/Sol.light_energy = 0.66

var nivel := 0; var reloj := -3.0; var lentos := 0
func calidad() -> void:
	# 0 completa … 4 mínima. Solo baja: así no parpadea entre niveles.
	get_viewport().scaling_3d_scale = [1.0, 0.85, 0.72, 0.6, 0.5][nivel]
	for n in $Vegetacion/Hierba.get_children(): n.multimesh.visible_instance_count = int(n.multimesh.instance_count * [1.0, 0.7, 0.55, 0.45, 0.35][nivel])
	$Ambiente/Sol.directional_shadow_max_distance = [75.0, 60.0, 45.0, 40.0, 34.0][nivel]
	if nivel > 1: $Ambiente/Sol.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS; get_viewport().msaa_3d = Viewport.MSAA_DISABLED if nivel > 3 else Viewport.MSAA_2X
	if nivel > 2: $Ambiente/Entorno.environment.glow_enabled = false

func vigila() -> void:
	var ya := Time.get_ticks_msec() / 1000.0
	if reloj < 0.0: reloj = ya + 3.0   # deja pasar la compilación de los shaders
	if ya - reloj < 1.0 or nivel >= 4: return
	reloj = ya; lentos = lentos + 1 if Engine.get_frames_per_second() < 42 else 0
	if lentos >= 2: lentos = 0; reloj = ya + 1.0; nivel += 1; calidad(); print("calidad ", nivel)

func materiales_web() -> void:
	($Objetos/Gema/Gema.mesh.surface_get_material(0) as ShaderMaterial).set_shader_parameter("brillo", 0.62)

func pon_anim(a: String, mez := 0.16, vel := 1.0) -> void:
	if a == anim: return
	anim = a; bases[heroe].play(a, mez, vel)

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed: toque[e.index] = [e.position, e.position]
		else: toque.erase(e.index)
	elif e is InputEventScreenDrag and toque.has(e.index):
		if toque[e.index][0].y - e.position.y > 60: salta(); toque[e.index][0] = e.position
		toque[e.index][1] = e.position

func salta() -> void:
	if suelo: suelo = false; vy = 9.6; pon_anim("Jump", 0.08)

func mando() -> float:
	if demo:
		if t > 5.3 and t < 5.35: salta()
		return 1.0 if t > 0.7 and t < 1.72 else 0.0
	var d := float(Input.is_physical_key_pressed(KEY_RIGHT) or Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_LEFT) or Input.is_physical_key_pressed(KEY_A))
	if Input.is_physical_key_pressed(KEY_SPACE) or Input.is_physical_key_pressed(KEY_UP) or Input.is_physical_key_pressed(KEY_W): salta()
	for k in toque: d = 1.0 if toque[k][1].x > get_viewport().get_visible_rect().size.x * 0.5 else -1.0
	return d

func _process(dt: float) -> void:
	if Engine.is_editor_hint(): return
	if OS.has_feature("web"): vigila()
	dt = minf(dt, 0.05); t += dt
	var d := mando(); vx = move_toward(vx, d * VEL, dt * 22.0); x = clampf(x + vx * dt, -7.0, 7.4); if d: mira = d
	var p := en_carril(x)
	if not suelo:
		vy -= GRAVEDAD * dt; y += vy * dt
		if vy > 0.0 and x > -3.1 and x < 0.45 and p.y + y + 1.74 > 3.0: vy = -0.5   # tope con los bloques
		if vy < -1.0: pon_anim("Fall")
		if y <= 0.0: y = 0.0; vy = 0.0; suelo = true; pon_anim("Land", 0.05)
	elif absf(vx) > 0.4: pon_anim("Run", 0.12)
	elif anim == "Run" or not bases[heroe].is_playing(): pon_anim("Idle", 0.22)
	heroe.position = p + Vector3(0, y, 0)
	var giro := mira * (1.35 if absf(vx) > 0.4 or not suelo else 0.62); heroe.rotation.y = lerp_angle(heroe.rotation.y, giro, 1.0 - exp(-dt * 12.0))
	var s: MeshInstance3D = $Personajes/SombraMiko; s.position = p + Vector3(0, 0.035, 0); s.scale = Vector3.ONE * (1.0 / (1.0 + y * 0.5)); inclina(s)
	# la mariquita patrulla
	ex += ed * dt * 0.42
	if ex > 3.35: ed = -1.0
	if ex < 2.05: ed = 1.0
	bicho.position = en_carril(ex); bicho.rotation.y = lerp_angle(bicho.rotation.y, ed * 0.72, 1.0 - exp(-dt * 4.0))
	s = $Personajes/SombraMariquin; s.position = bicho.position + Vector3(0, 0.035, 0); inclina(s)
	for m in ["Cerca", "Alta", "Lejos"]:
		var sm: ShaderMaterial = get_node("Vegetacion/Hierba/" + m).multimesh.mesh.surface_get_material(0); sm.set_shader_parameter("pisada", p + Vector3(0, y, 0)); sm.set_shader_parameter("pisada2", bicho.position)
	flota($Objetos/PiezasAzules, 0.07, 1.4); flota($Objetos/Anillos, 0.05, 1.9); flota($Objetos/Gema, 0.08, 1.0)
	cam = lerpf(cam, clampf(x * 0.75, -5.0, 5.0), 1.0 - exp(-dt * 2.6))
	var vert := get_viewport().get_visible_rect().size; var asp := vert.x / vert.y; camara.fov = 36.0 if asp > 1.5 else rad_to_deg(2.0 * atan(tan(deg_to_rad(18.0)) * minf(1.5 / asp, 1.55)))
	camara.position = Vector3(cam, 3.7 + sin(t * 0.5) * 0.02, 15.2); camara.look_at(Vector3(cam * 0.94, 2.72, 0))

func flota(g: Node, amp: float, giro: float) -> void:
	var i := 0
	for n in g.get_children():
		if n.name.begins_with("Halo"): n.position.y = n.get_meta("y") + sin(t * 1.9 + (i - 1) * 0.35) * amp
		else: n.position.y = n.get_meta("y") + sin(t * 1.9 + i * 0.35) * amp; n.rotation.y += get_process_delta_time() * giro
		i += 1

func inclina(s: Node3D) -> void:
	var p := s.position; var e := 0.3; var nn := Vector3(altura(p.x - e, p.z) - altura(p.x + e, p.z), 2 * e, altura(p.x, p.z - e) - altura(p.x, p.z + e)).normalized()
	var esc := s.scale; s.basis = Basis(Quaternion(Vector3.UP, nn)).scaled(esc)
