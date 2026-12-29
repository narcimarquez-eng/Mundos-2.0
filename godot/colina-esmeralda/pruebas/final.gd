extends SceneTree
## Colina, desfiladero, ladera, valle, ríos, secretos y meta: godot --headless --path . -s pruebas/final.gd
const M := preload("res://guiones/movimiento.gd")
var fallos := 0; var e; var m; var q; var j; var vmax := 0.0; var alto := -99.0
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func tic(d := 0.0, man := false) -> void: q.antes(); m.paso(j.objetivo(d), man and j.muerto <= 0.0); q.despues(); j.paso(); vmax = maxf(vmax, absf(m.vx)); alto = maxf(alto, m.y)
func pon(x: float, y := 99.0, v := 0.0) -> void: m.x = x; m.y = m.apoyo(x, y); m.vx = v; m.vy = 0; m.suelo = true; m.saltando = false; m.rulo = -1; m.pista = -1; m.soporte = m._soporte(); m.memoria = 0; j.muerto = 0.0; j.mojado = false; vmax = 0; alto = -99.0
func plat(tipo: String, x: float) -> Dictionary:
	for p in q.todas: if p.tipo == tipo and absf(p.x0 - x) < 0.1: return p
	return {}
func salta_a(p: Dictionary, s := 3.0) -> bool:
	## Salta y dirige hacia la plataforma, como haría un jugador.
	m.pulsa_salto()
	for i in roundi(s / M.PASO):
		tic(clampf((p.x - m.x) * 6.0, -M.CORRER, M.CORRER), true)
		if i > 10 and m.suelo and m.soporte == p.k: return true
	return false
func espera(p: Dictionary, lejos: float) -> void:
	for i in 1200: if absf(p.x - m.x) < lejos: return; tic()
func _initialize() -> void:
	e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame
	m = e.m; q = e.plat; j = e.partida.j; e.set_process(false); j.protegido = 1e9; j.bichos.clear()   # sin mariquitas, para medir solo el terreno
	var y0: float = e.alto_camino(48.0); var cima: float = e.alto_camino(60.0); var valle: float = e.alto_camino(89.3)
	ok("hay desnivel de verdad", cima - y0 > 4.5 and cima - valle > 7.5, [y0, cima, valle])
	pon(47.0, 1.0); for i in 700: tic(M.ANDAR); if m.x > 60.5: break
	ok("se sube la colina andando", m.x > 59.5 and m.suelo and j.punto == j.PUNTO2, [m.x, m.y])
	# por arriba
	pon(62.4); j.orilla = 62.0; ok("nube 1", salta_a(plat("nube", 65.0))); var isl := plat("islote", 68.0); ok("islote", salta_a(isl)); espera(plat("nube", 71.0), 2.9); ok("nube 2", salta_a(plat("nube", 71.0))); m.pulsa_salto(); for i in 100: tic(M.CORRER, true)
	ok("al otro lado del desfiladero", m.suelo and m.soporte < 0 and m.x > 73.0 and m.y > 4.5, [m.x, m.y])
	# por abajo, y vuelta arriba
	pon(62.7); var nf := plat("nenufar", 64.9); m.vx = 1.0
	for i in 400:
		tic(clampf((nf.x - m.x) * 5.0, -3.0, 3.0)); if m.suelo and m.soporte == nf.k: break
	ok("se baja al nenúfar", m.soporte == nf.k, [m.x, m.y]); var vid: int = j.vidas; ok("salto al del corazón", salta_a(plat("nenufar", 67.2))); ok("secreto del desfiladero", j.secretos == 1 and j.vidas == vid + 1); ok("tercero", salta_a(plat("nenufar", 69.4)))
	var se: Dictionary = q.todas.filter(func(p): return p.tipo == "seta" and p.x0 == 71.5)[0]; m.pulsa_salto()
	for i in 420: tic(clampf((71.5 - m.x) * 6.0, -4.0, 4.0) if m.vy < 13.0 and m.y < 4.0 else M.CORRER, true); if m.suelo and m.soporte < 0 and m.y > 4.0: break
	ok("la seta te devuelve arriba", m.suelo and m.y > 4.2 and m.x > 72.0, [m.x, m.y, se.k])
	# agua
	pon(60.0); j.anillos = 25; vid = j.vidas; for i in 40: tic()
	m.x = 66.1; m.y = 3.0; m.suelo = false; for i in 60: tic()
	ok("caer al agua quita 20 anillos", j.anillos == 5 and j.vidas == vid and j.mojado, [j.anillos, j.vidas]); for i in 200: tic()
	ok("y te devuelve a la orilla", m.suelo and absf(m.x - 60.0) < 0.3 and j.muerto <= 0.0, m.x)
	j.anillos = 0; m.x = 66.1; m.y = 3.0; m.suelo = false; for i in 60: tic()
	ok("sin anillos cuesta una vida", j.vidas == vid - 1); for i in 300: tic()
	ok("y sales del punto de control", absf(m.x - j.PUNTO2) < 0.1, m.x)
	pon(66.1); m.y = -1.0; for i in 100: tic(M.CORRER)
	ok("no se trepa por la pared", m.y < 0.0 or absf(m.x - j.PUNTO2) < 3.0 , [m.x, m.y]); for i in 400: tic()
	# ladera
	pon(75.6, 99.0, 2.0); for i in 1200: tic(M.ANDAR); if m.x > 88.0: break
	ok("la ladera se baja deslizando y muy deprisa", vmax > 11.0 and m.suelo, vmax)
	pon(75.6, 99.0, 2.0); for i in 1200: tic(M.CORRER); if m.x > 89.2: break
	m.pulsa_salto(); for i in 160: tic(M.CORRER, true)
	ok("y con el impulso se cruza el río de un salto", m.suelo and m.soporte < 0 and m.x > 99.3 and j.muerto <= 0.0, [m.x, m.y, vmax])
	pon(89.2)
	for x in [91.4, 94.5, 97.6]: var p := plat("nenufar", x); espera(p, 3.2); ok("nenúfar %s" % x, salta_a(p))
	m.pulsa_salto(); for i in 120: tic(M.CORRER, true)
	ok("otra orilla", m.suelo and m.soporte < 0 and m.x > 99.3, m.x)
	pon(88.0); for i in 1500: tic(-M.ANDAR); if m.x < 75.0: break
	ok("la ladera también se sube", m.x < 75.0, m.x)
	# otros dos corazones
	for w in [[51.2, 53.2, 55.0], [102.6, 104.4, 106.2]]:
		var s0: int = j.secretos; pon(w[0] - 1.4); m.pulsa_salto(); var n1 := plat("nube", w[1]); var bien := false; var sube := false
		for i in 600:
			sube = sube or m.vy > 13.0; tic(clampf(((n1.x if sube and m.y > n1.y0 - 1.5 else w[0]) - m.x) * 6.0, -M.ANDAR, M.ANDAR), true); if m.suelo and m.soporte == n1.k: bien = true; break
		ok("de la seta a la nube", bien, [m.x, m.y]); ok("a la segunda", salta_a(plat("nube", w[2]))); ok("corazón", j.secretos == s0 + 1, j.secretos)
	# arroyo
	pon(29.0, 1.0); m.x = 28.9; m.pulsa_salto(); for i in 90: tic(-M.CORRER, true)
	ok("el arroyo se salta", m.x < 26.1 and m.y > -0.5, [m.x, m.y])
	pon(107.0, 0.0); for i in 1500: tic(M.CORRER)
	ok("la meta acaba el nivel", j.fin > 3.0 and absf(m.vx) < 0.1 and m.x < e.LIMITES.y - 1.0, [j.fin, m.x])
	var tt: float = j.tiempo; for i in 60: tic()
	ok("y para el reloj", j.tiempo == tt); print("FALLOS: ", fallos); quit(int(fallos > 0))
