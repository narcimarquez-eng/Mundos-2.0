extends SceneTree
## Cornelio se puede vencer: un jugador sencillo que esquiva y pisa. Y sin pisarlo, no se gana. godot --headless --path . -s pruebas/jefe.gd
const M := preload("res://guiones/movimiento.gd"); const J := preload("res://guiones/juego.gd"); const F := preload("res://guiones/jefe.gd")
var fallos := 0
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func llano(_x: float) -> float: return 0.0
func nuevo() -> J:
	var j := J.new(); j.m = M.new(); j.m.terreno = llano; j.punto = 0.0; j.xmeta = 200.0; j.p2 = 1e6; j.jefe = F.new(); var f = j.jefe; f.m = j.m; f.j = j; f.inicio = 5.0; f.fin = 60.0; f.ruedo = Vector2(80, 97); f.alturas = llano; return j
func paso(j: J, d: float, man: bool) -> void: j.m.paso(j.objetivo(d), man); j.paso(); if j.jefe.dentro(): j.m.x = clampf(j.m.x, 80.3, 96.7)
func hubo(j: J, q: String) -> bool: return j.sucesos.any(func(s): return s[0] == q)
func juega(j: J, s: float, pisa := true) -> void:
	var f = j.jefe; var m = j.m; var salta := 0.0
	for i in roundi(s / M.PASO):
		var d := 0.0; var h: float = f.x - m.x; salta -= M.PASO
		var peligro := false
		for o in f.ondas: if (m.x - o.x) * o.dir > 0.0 and absf(o.x - m.x) < 1.9: peligro = true
		for r in f.rayos: if absf(r.x - m.x) < 1.3: d = signf(m.x - r.x + 0.01) * 7.4 * (1.0 if m.x > 82.5 and m.x < 94.5 else -1.0)
		match f.estado:
			"embiste": if absf(h) < 3.4 and signf(-h) == f.dir: peligro = true; d = signf(h) * 7.4
			"acecha", "apunta", "cae": d = 7.4 if f.ruedo.y - m.x > 3.0 and (f.ruedo.y - m.x > 10.0 or h < 0.0) else -7.4
			"mareado", "clavado": if pisa and f.t > 0.3: d = clampf(h * 3.0, -7.4, 7.4); if absf(h) < 2.6 and m.suelo: peligro = true
			"espera", "sube", "avisa": d = -signf(h) * 7.4 if absf(h) < 5.0 else 0.0
		if peligro and m.suelo and salta < 0.0: m.pulsa_salto(); salta = 0.3
		paso(j, d, true)
		if f.estado == "vencido": return
func _init() -> void:
	if OS.get_environment("DEP"):
		var q := nuevo(); q.m.x = 84.0; q.vidas = 99
		for k in 60: juega(q, 0.5); print(snappedf(q.tiempo, 0.1), " ", q.jefe.estado, " t", snappedf(q.jefe.t, 0.1), " x", snappedf(q.jefe.x, 0.1), " yo ", snappedf(q.m.x, 0.1), ",", snappedf(q.m.y, 0.1), " vida", q.jefe.vida, " ", q.vidas, " an", q.anillos, " mu", q.muerto)
		quit(); return
	var j := nuevo(); j.m.x = 4.0
	for i in 120 * 9: paso(j, 7.4, false)
	ok("corriendo no te alcanza", j.vidas == 3 and hubo(j, "jefe") and not hubo(j, "muere"), snappedf(j.m.x, 0.1))
	j = nuevo(); j.m.x = 4.0; for i in 120 * 7: paso(j, 4.4, false)
	ok("andando sí", j.vidas == 2)
	j = nuevo(); j.m.x = 84.0; j.vidas = 99; juega(j, 40.0, false); ok("sin pisarlo no pierde vida", j.jefe.vida == 6, j.jefe.estado)
	var ganadas := 0; var tiempos := []; var golpes := []
	for k in 6:
		j = nuevo(); j.m.x = 83.0 + k * 1.1; j.vidas = 99; juega(j, 150.0); ganadas += int(j.jefe.estado == "vencido"); tiempos.append(snappedf(j.tiempo, 1)); golpes.append(99 - j.vidas)
	ok("se le puede vencer", ganadas == 6, [ganadas, "segundos", tiempos, "golpes recibidos", golpes, "vida", j.jefe.vida])
	ok("al vencerlo se abre la meta", hubo(j, "jefe_fuera")); j.m.x = 201.0; j.protegido = 9.0; paso(j, 0, false); ok("y se puede acabar", j.fin >= 0.0)
	j = nuevo(); j.m.x = 201.0; j.jefe.ruedo.x = 1e5; j.jefe.inicio = 1e6; paso(j, 0, false); ok("sin vencerlo no hay meta", j.fin < 0.0)
	print("FALLOS: ", fallos); quit(fallos)
