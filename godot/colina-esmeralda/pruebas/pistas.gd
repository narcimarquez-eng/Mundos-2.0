extends SceneTree
## Tobogán, loops, rampa y olas en la escena real: godot --headless --path . -s pruebas/pistas.gd
const M := preload("res://guiones/movimiento.gd")
var fallos := 0; var e; var m; var q; var j; var alto := 0.0; var vmax := 0.0; var vueltas := 0; var antes := -1
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func tic(d := 0.0, man := false) -> void:
	q.antes(); m.paso(d, man); q.despues(); j.paso(); alto = maxf(alto, m.y); vmax = maxf(vmax, absf(m.vx))
	if antes >= 0 and m.rulo < 0 and m.suelo and absf(m.x - e.rulos[antes][0]) < 0.1: vueltas += 1
	antes = m.rulo
func pon(x: float, y := 0.0, v := 0.0) -> void: m.x = x; m.y = m.apoyo(x, y); m.vx = v; m.vy = 0; m.suelo = true; m.rulo = -1; m.angulo = 0; m.pista = -1; m.soporte = -1; alto = m.y; vmax = 0; vueltas = 0; antes = -1
func hasta(x: float, d: float, s := 12.0) -> bool:
	for i in roundi(s / M.PASO):
		tic(d); if m.x >= x and d >= 0.0 or m.x <= x and d < 0.0: return true
	return false
func _initialize() -> void:
	e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame
	m = e.m; q = e.plat; j = e.partida.j; e.set_process(false); j.protegido = 1e9
	pon(7.0, 3.6); ok("de la isla al tobogán", hasta(9.0, M.ANDAR) and m.suelo and m.pista == 0, [m.x, m.y])
	ok("bajando sin tocar nada se acelera", hasta(13.9, 0.0) and m.suelo and vmax > 8.0, vmax)
	ok("y llega con velocidad al loop y lo completa", hasta(21.2, M.CORRER) and vueltas == 1 and alto > 4.5, [vueltas, alto, m.vx])
	pon(9.0); ok("por debajo del tobogán se pasa andando", hasta(15.0, M.ANDAR) and m.y < 0.5, m.y)
	pon(17.0); ok("despacio, el loop se cruza por el suelo", hasta(20.0, M.ANDAR) and vueltas == 0 and alto < 0.5, alto)
	pon(16.4, 0.0, 7.4); ok("corriendo, también se completa", hasta(21.2, M.CORRER) and vueltas == 1)
	pon(20.0, 0.0, -7.4); ok("y hacia la izquierda", hasta(15.6, -M.CORRER) and vueltas == 1)
	pon(16.4, 0.0, 7.0); m.pulsa_salto(); tic(); 
	pon(17.8, 0.0, 6.9)
	for i in 700: tic(0.0)
	ok("si te paras a medias, vuelves al suelo", m.rulo < 0 and m.suelo and m.y < 0.5, [m.x, m.y])
	pon(18.0, 0.0, 12.0); while m.rulo < 0 or m.angulo < 1.0: tic(7.4)
	m.pulsa_salto(); tic(7.4, true); ok("se puede saltar desde el loop", m.rulo < 0 and not m.suelo); for i in 200: tic()
	ok("y se cae bien", m.suelo)
	pon(21.0); alto = 0; ok("turbo y rampa: vuela", hasta(27.5, M.CORRER) and not m.suelo and vmax > 11.0, [m.y, vmax])
	while not m.suelo: tic(M.CORRER)
	ok("y cae en las olas", m.pista == 2 and alto > 2.6, [m.x, m.y, alto]); ok("segundo loop y final", hasta(46.9, M.CORRER) and vueltas == 1 and alto > 5.5, [m.x, alto, vueltas])
	ok("para en el extremo", m.x <= e.LIMITES.y)
	pon(47.0)
	for i in 3600:
		if m.x < 8.5: break
		if m.suelo and (absf(m.vx) < 0.2 and i > 60 or e.plat.en_rio(m.x + 0.4 * signf(m.vx)) >= 0): m.pulsa_salto()
		tic(-M.ANDAR, true)
	ok("se puede volver, saltando los cortados", m.x < 8.5, m.x)
	pon(28.9)
	for i in 1500:
		if m.suelo and (absf(m.vx) < 0.2 and i > 60 or e.plat.en_rio(m.x + 0.4 * signf(m.vx)) >= 0): m.pulsa_salto()
		tic(M.ANDAR, true)
	ok("sin volar, también se sube a las lomas", m.x > 38.0, m.x)
	print("FALLOS: ", fallos); quit(int(fallos > 0))
