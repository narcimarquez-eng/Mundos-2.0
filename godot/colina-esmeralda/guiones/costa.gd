extends Node
## Lo propio de los riscos: la tarde que cae según avanzas, el faro que se ve a lo lejos y se acerca, y su luz al llegar.
var c; var u := 0.0; var puesto := -1.0; var arde := 0.0; var t := 0.0; var dicho := false
var en: Environment; var sol: DirectionalLight3D; var cielo: ShaderMaterial; var mar: ShaderMaterial; var mar2: ShaderMaterial; var lejos: Node3D; var haz: Node3D; var lente: StandardMaterial3D; var brillo: ShaderMaterial; var halos := []; var e_sol := 1.0; var e_amb := 1.0
# avance, color y fuerza del sol, hacia dónde da, luz ambiente, bruma, tarde y noche del cielo
const DIA := [
	[0.0, Color(1.0, 0.94, 0.82), 1.10, Vector3(0.62, -0.70, -0.40), Color(0.68, 0.80, 0.96), 1.0, Color(0.66, 0.82, 0.93), 0.0, 0.0],
	[0.40, Color(1.0, 0.86, 0.64), 1.12, Vector3(0.72, -0.56, -0.42), Color(0.74, 0.76, 0.94), 0.95, Color(0.90, 0.80, 0.74), 0.38, 0.0],
	[0.72, Color(1.0, 0.64, 0.36), 1.10, Vector3(0.82, -0.40, -0.42), Color(0.74, 0.62, 0.90), 0.88, Color(0.98, 0.62, 0.46), 1.0, 0.0],
	[1.0, Color(0.80, 0.50, 0.66), 0.42, Vector3(0.85, -0.34, -0.40), Color(0.50, 0.52, 0.92), 0.84, Color(0.42, 0.36, 0.56), 0.85, 0.62]]

func prepara(colina) -> void:
	c = colina; en = c.get_node("Ambiente/Entorno").environment; sol = c.get_node("Ambiente/Sol"); cielo = en.sky.sky_material; var g: Node = c.get_node("Escenario"); mar = c.get_node("Agua/Mar").mesh.surface_get_material(0); mar2 = c.get_node("Agua/MarLejos").mesh.surface_get_material(0)
	lejos = g.get_node("FaroLejos"); haz = g.get_node("Haz"); lente = g.get_node("Lente").mesh.surface_get_material(0); brillo = haz.get_child(0).mesh.surface_get_material(0); halos = [g.get_node("HaloFaro"), g.get_node("HaloFaro2")]
	for h in halos: h.set_meta("tam", h.scale)
	e_sol = sol.light_energy; e_amb = en.ambient_light_energy; var f: Dictionary = c.ficha.mision; c.partida.marcador.titulo = f.fin; _luz(0.0)

func _luz(x: float) -> void:
	puesto = x; var k := 0; while k < DIA.size() - 2 and DIA[k + 1][0] < x: k += 1
	var a: Array = DIA[k]; var b: Array = DIA[k + 1]; var q := smoothstep(a[0], b[0], x); var d: Vector3 = a[3].lerp(b[3], q)
	sol.light_color = a[1].lerp(b[1], q); sol.light_energy = e_sol * lerpf(a[2], b[2], q); sol.look_at_from_position(Vector3.ZERO, d)
	en.ambient_light_color = a[4].lerp(b[4], q); en.ambient_light_energy = e_amb * lerpf(a[5], b[5], q); en.fog_light_color = a[6].lerp(b[6], q)
	cielo.set_shader_parameter("dir_luna", Vector3(-0.112, lerpf(-0.30, 0.158, smoothstep(0.55, 0.95, x)), -1.0))   # la luna sale al final
	for m in [cielo, mar, mar2]: m.set_shader_parameter("tarde", lerpf(a[7], b[7], q)); m.set_shader_parameter("noche", lerpf(a[8], b[8], q))

func pinta(dt: float) -> void:
	t += dt; var x0: float = c.INICIO; var av := clampf((c.seg.x - x0) / (c.ficha.meta - x0), 0.0, 1.0); u = lerpf(u, av, 1.0 - exp(-dt * 1.2)) if puesto >= 0.0 and absf(av - u) < 0.2 else av
	if absf(u - puesto) > 0.012: _luz(u)      # a pasos: cambiar el cielo obliga a rehacer sus reflejos
	if c.partida.marcador: c.partida.marcador.mision = av
	if t > 0.8 and not dicho: dicho = true; c.partida.marcador.di(c.ficha.mision.aviso); c.partida.marcador.t_aviso = 4.5
	# el faro lejano se acerca despacio por el horizonte; al entrar en la cueva se pierde y al salir está el de verdad
	var p := clampf((c.seg.x - x0) / (102.0 - x0), 0.0, 1.0); var z := lerpf(-165.0, -78.0, p); lejos.visible = c.seg.x < 103.0
	var g: float = c._vista(c.seg.x).y; var r := Vector3(0, 0, z).rotated(Vector3.UP, -g - lerpf(0.30, 0.34, p)); lejos.position = Vector3(c.camara.position.x + r.x, 0.0, r.z)
	var fin: bool = c.partida.j.fin >= 0.0; arde = move_toward(arde, 1.0 if fin and c.partida.j.fin > 0.5 else 0.0, dt / 1.4); var s := arde * (1.0 + 0.04 * sin(t * 9.0))
	lente.emission_energy_multiplier = 0.02 + 5.0 * s; haz.visible = arde > 0.01; haz.rotation.y = t * 0.55; brillo.set_shader_parameter("fuerza", s)
	for h in halos: h.visible = arde > 0.01; h.scale = h.get_meta("tam") * maxf(s, 0.01)
