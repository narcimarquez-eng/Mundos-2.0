extends SceneTree
## Recorre el camino alto de la escena real, de izquierda a derecha: godot --headless --path . -s pruebas/plataformas.gd
const M := preload("res://guiones/movimiento.gd")
var fallos := 0; var e; var m; var q; var j; var alto := 0.0
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func tic(d := 0.0, man := true) -> void: q.antes(); m.paso(d, man); q.despues(); j.paso(); alto = maxf(alto, m.y)
func pon(x: float, y := 0.3) -> void: m.x = x; m.y = m.apoyo(x, y); m.vx = 0; m.vy = 0; m.suelo = true; alto = m.y; tic()
func p(i: int) -> Dictionary: return q.todas[i]
func vuela(a: Callable, s := 2.5) -> bool:   # en el aire, se corrige hacia donde está el destino
	for i in roundi(s / M.PASO):
		tic(clampf((a.call().x - m.x) * 6.0, -M.CORRER, M.CORRER))
		if m.suelo and m.soporte == a.call().k: return true
	return false
func _initialize() -> void:
	e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame
	m = e.m; q = e.plat; j = e.partida.j; e.set_process(false); j.protegido = 1e9
	pon(-16.3, 0.0); m.y += 1.5; m.suelo = false
	for i in 200: tic(0, false)
	ok("la seta lanza a más de 4 m sin mantener el botón", alto - e.alto_camino(-16.3) > 5.0, alto)
	var isla := {"x": -14.6, "k": -9}
	for i in 600:
		tic(clampf((isla.x - m.x) * 6, -5, 5) if m.y > 2.6 or m.x > -15.4 else clampf((-16.3 - m.x) * 6, -3, 3))
		if m.suelo and m.soporte >= 0: break
	ok("y desde ella se llega a la isla", m.suelo and m.y - e.alto_camino(m.x) > 3.3, [m.x, m.y])
	# gema de la isla alta, saltando hacia atrás
	m.x = -15.2; m.pulsa_salto(); for i in 150: tic(-M.ANDAR if m.x > -18.0 else 0.0)
	ok("de ahí a la gema de la isla alta", j.gemas == 1, [m.x, m.y])
	# noria: desde el escalón alto, cuando pasa la cesta de la izquierda
	pon(-11.1, 9); var c := 2
	for i in 4000:
		tic(); var b := -1
		for k in [2, 3, 4, 5]: if p(k).x < -9.9 and absf(p(k).y - m.y - 1.0) < 0.05: b = k
		if b > 0: c = b; break
	m.pulsa_salto(); ok("se sube a la noria", vuela(func(): return p(c)), [m.x, m.y, p(c).x, p(c).y])
	for i in 40: tic()   # que pierda la inercia
	var dx: float = m.x - p(c).x; var arriba := 0.0
	for i in 700: if p(c).x < q.NORIA.x + 1.7: tic(); arriba = maxf(arriba, m.y)
	ok("te lleva por arriba sin resbalar", m.suelo and absf(m.x - p(c).x - dx) < 0.02 and arriba > p(6).y + 1.0, [m.x, arriba])
	m.pulsa_salto(); ok("de la noria a la nube", vuela(func(): return p(6)), [m.x, m.y])
	var n := 0
	while m.suelo and n < 400: tic(); n += 1
	ok("la nube se deshace enseguida", absf(n * M.PASO - q.AGUANTA) < 0.1, n * M.PASO)
	for i in 400: tic()
	ok("y vuelve a florecer", p(6).ida <= 0 and m.solidos[p(6).k].x < 100)
	pon(p(6).x, 9); m.pulsa_salto(); ok("de nube en nube", vuela(func(): return p(7)))
	m.pulsa_salto(); for i in 160: tic(M.ANDAR if m.x < -1.6 else 0.0)
	ok("de la nube a los bloques", m.suelo and is_equal_approx(m.y, 4.0), [m.x, m.y]); ok("pisarlos hace brotar el tallo", q.brote > 0)
	for i in 240: tic(clampf((-0.1 - m.x) * 6, -4, 4))
	for k in [9, 10, 11]:
		m.pulsa_salto(); ok("hoja %d" % (k - 8), vuela(func(): return p(k)), [m.x, m.y])
		while m.x < p(k).x0 + 0.3: tic(2.0)
	for i in 300: tic(M.ANDAR if m.x < 6.4 else 0.0)
	ok("y de la última, a la isla de la gema", m.suelo and absf(m.y - e.solidos[-3].w) < 0.01, [m.x, m.y])
	pon(p(8).x, 3.6); dx = m.x - p(8).x; for i in 900: tic()
	ok("el islote te lleva", m.suelo and absf(m.x - p(8).x - dx) < 0.03, m.x - p(8).x); ok("tres gemas posibles", j.gemas >= 1, j.gemas)
	print("FALLOS: ", fallos); quit(int(fallos > 0))
