extends SceneTree
## Recorre la escena real sin pantalla: escalones, islas, techo de bloques y extremos.
## godot --headless --path . -s pruebas/tramo.gd
const M := preload("res://guiones/movimiento.gd")
var fallos := 0
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func _initialize() -> void:
	var e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame
	var m = e.m; e.set_process(false)
	ok("empieza en el suelo del centro", m.suelo and absf(m.x - 0.2) < 0.01, [m.x, m.y])
	m.pulsa_salto(); m.x = -1.3; var tope := 0.0
	for i in 60: m.paso(0, true); tope = maxf(tope, m.y)
	ok("la cabeza da en los bloques", absf(tope + M.ALTO - 3.0) < 0.03, tope)
	# hacia la izquierda, saltando al chocar o al llegar a un borde
	var pisadas := {}; var i := 0
	while m.x > -18.0 and i < 2400:
		var h: float = m.apoyo(m.x - 0.42, m.y + 0.1)
		if m.suelo and (m.vx > -0.2 and i > 60 or m.y - h > 0.5): m.pulsa_salto()
		m.paso(-M.ANDAR, true); i += 1
		if m.suelo: pisadas[snappedf(m.y - e.alto_camino(-11.9), 0.5)] = snappedf(m.x, 0.1)
	ok("llega a la isla más alta por los escalones", m.x <= -18.0 and m.y - e.alto_camino(m.x) > 4.0, [m.x, m.y, i / 120.0, pisadas])
	for k in 600: m.paso(-M.CORRER, false)
	ok("cae y para en el extremo izquierdo", m.suelo and is_equal_approx(m.x, e.LIMITES.x) and absf(m.y - e.alto_camino(m.x)) < 0.05, [m.x, m.y])
	m.x = -13.2; m.y = e.alto_camino(m.x)
	for k in 240: m.paso(M.CORRER, false)
	ok("los ladrillos cierran el paso por la izquierda", m.x < -12.9, m.x); m.pulsa_salto()
	for k in 1200:
		if m.suelo and m.vx < 0.2: m.pulsa_salto()
		m.paso(M.CORRER, true)
	for k in 120: m.paso(0, false)
	ok("vuelve hasta el extremo derecho", is_equal_approx(m.x, e.LIMITES.y) and m.suelo, [m.x, m.y])
	print("FALLOS: ", fallos); quit(int(fallos > 0))
