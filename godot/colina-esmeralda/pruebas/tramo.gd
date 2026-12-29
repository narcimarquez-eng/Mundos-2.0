extends SceneTree
## Recorre la escena real sin pantalla: escalones, islas, techo de bloques y extremos.
## godot --headless --path . -s pruebas/tramo.gd
const M := preload("res://guiones/movimiento.gd")
var fallos := 0
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func _initialize() -> void:
	var e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame
	var m = e.m; e.set_process(false)
	ok("empieza a la izquierda", m.suelo and is_equal_approx(m.x, e.INICIO) and e.INICIO < -15, [m.x, m.y])
	m.pulsa_salto(); m.x = -1.3; m.y = e.alto_camino(-1.3); var tope := 0.0
	for i in 60: m.paso(0, true); tope = maxf(tope, m.y)
	ok("la cabeza da en los bloques", absf(tope + M.ALTO - 3.0) < 0.03, tope)
	# de izquierda a derecha por el suelo, saltando al chocar
	m.x = e.INICIO; m.y = e.alto_camino(m.x); m.vx = 0; m.vy = 0; m.suelo = true; var i := 0
	while m.x < 47.0 and i < 3600:
		if m.suelo and (m.vx < 0.2 and i > 60 or e.plat.en_rio(m.x + 0.4) >= 0): m.pulsa_salto()
		m.paso(M.ANDAR, true); i += 1
	for k in 60: m.paso(0, false)
	ok("cruza hasta el extremo derecho", m.x > 46.9 and m.suelo, [m.x, i / 120.0])
	for k in 3600:
		if m.suelo and (m.vx > -0.2 or e.plat.en_rio(m.x - 0.9) >= 0): m.pulsa_salto()
		m.paso(-M.ANDAR, true)
	for k in 60: m.paso(0, false)
	ok("y vuelve al izquierdo", m.suelo and is_equal_approx(m.x, e.LIMITES.x), [m.x, m.y])
	# gema de la isla derecha: solo con la estrella
	var j = e.partida.j
	for con in [false, true]:
		m.x = 3.6; m.y = e.alto_camino(3.6); m.vx = 0; m.vy = 0; m.suelo = true; j.gemas = 0; j.estrella = 30.0 if con else 0.0; j.protegido = 99.0; m.pulsa_salto()
		for k in 260:
			if con and k == 44: m.pulsa_salto()
			m.paso(M.ANDAR if m.y > 3.3 or m.x < 4.2 else 0.0, true); j.paso()
		ok("gema de la isla %s la estrella" % ["sin", "con"][int(con)], (j.gemas == 1) == con, [m.x, m.y])
	m.x = -19.2; m.y = m.apoyo(-19.2, 99.0); m.suelo = true; j.gemas = 0
	for k in 90: m.paso(M.ANDAR * 0.5, false); j.paso()
	ok("gema de la isla izquierda", j.gemas == 1, [m.x, m.y])
	print("FALLOS: ", fallos); quit(int(fallos > 0))
