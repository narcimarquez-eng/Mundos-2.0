extends SceneTree
## La vida pasada: rebobina, repite, hace de escalón, abre puertas, rescata y engaña. godot --headless --path . -s pruebas/eco.gd
const M := preload("res://guiones/movimiento.gd"); const J := preload("res://guiones/juego.gd"); const F := preload("res://guiones/jefe.gd"); const E := preload("res://guiones/eco.gd"); const P := preload("res://guiones/plataformas.gd")
var fallos := 0; var j: J; var m: M; var e: E; var p: P
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func llano(_x: float) -> float: return 0.0
func nuevo() -> void: j = J.new(); m = M.new(); j.m = m; m.terreno = llano; j.punto = 0.0; j.xmeta = 300.0; j.p2 = 1e6; p = P.new(); p.lista = []; p.turbos = []; p.rios = []; p.prepara(m); e = E.new(); e.prepara(m, j); p.eco = e
func anda(s: float, d := 0.0, man := false) -> void: for i in roundi(s / M.PASO): p.antes(); e.antes(); m.paso(j.objetivo(d), man); p.despues(); j.paso(); e.graba()
func hubo(q: String) -> bool: return j.sucesos.any(func(s): return s[0] == q)
func _init() -> void:
	nuevo(); ok("sin pasado no hace nada", not e.usa()); anda(3.0, 4.4); var x1 := m.x; ok("se usa", e.usa()); ok("vuelve al principio", absf(m.x) < 0.1, m.x); anda(3.0); ok("el fantasma llega donde estabas", absf(e.x - x1) < 0.05, [e.x, x1]); ok("aún no se puede repetir", not e.usa())
	anda(4.6); ok("y se desvanece", not e.vivo); anda(1.0, 4.4); ok("y se vuelve a cargar", e.usa())
	nuevo(); anda(8.0, 4.4); x1 = m.x; e.usa(); ok("como mucho cinco segundos", absf(x1 - m.x - 22.0) < 0.6, x1 - m.x)
	# escalón: andar 2 m, esperar, rebobinar; subirse a él y saltar
	nuevo(); anda(0.5, 4.4); anda(1.0); x1 = m.x; e.usa(); anda(1.6); m.pulsa_salto(); anda(0.05, 4.4, true); while not m.suelo: anda(M.PASO, clampf((x1 - m.x) * 6.0, -4.4, 4.4), true)
	ok("se le puede pisar", m.soporte == e.k and absf(m.y - 1.46) < 0.02, m.y); m.pulsa_salto(); var alto := 0.0; for i in 60: anda(M.PASO, 0.0, true); alto = maxf(alto, m.y)
	ok("y se llega más alto", alto > 3.6, alto)
	# escalón en el aire: rebobinar en lo alto del salto
	nuevo(); anda(1.0); m.pulsa_salto(); anda(0.38, 0.0, true); alto = m.y; e.usa(); anda(1.6); ok("se queda en el aire hecho una bola", absf(e.y - alto) < 0.05 and absf(e.alto - 0.6) < 0.01, [e.y, e.alto])
	# va encima del fantasma cuando anda
	nuevo(); anda(1.5); anda(3.0, 4.4); e.usa(); m.pulsa_salto(); anda(0.7, 0.0, true); ok("se monta en él", m.soporte == e.k); anda(2.5); ok("y lo lleva", m.soporte == e.k and m.x > 6.0, m.x)
	# puerta
	nuevo(); p.pon_puertas([[8.0, 0.0, 0]], [[14.0, 0.0, 0]]); anda(4.0, 7.4); ok("la puerta cierra el paso", m.x < 13.7, m.x)
	nuevo(); p.pon_puertas([[8.0, 0.0, 0]], [[14.0, 0.0, 0]]); while m.x < 7.9: anda(M.PASO, 4.4)
	anda(0.3); e.usa(); anda(4.5, 4.4); ok("con el fantasma en la losa se cruza", m.x > 14.5, m.x)
	# rescate
	nuevo(); j.vidas = 1; anda(2.0, 4.4); j.hiere(m.x + 1.0); ok("sin anillos muere", j.muerto > 0.0 and j.vidas == 0); anda(0.5); ok("y el pasado lo salva", e.usa() and j.vidas == 1 and j.muerto <= 0.0 and m.x < 0.2)
	# cebo
	nuevo(); j.bichos.append({"x": 8.5, "dir": 1.0, "x0": 5.0, "x1": 11.0, "vencido": -1.0}); j.protegido = 99.0; anda(1.8, 4.4); e.usa(); anda(3.0); ok("los enemigos van a por él", j.bichos[0].dir < 0.0, j.bichos[0].x)
	nuevo(); var f := F.new(); j.jefe = f; f.m = m; f.j = j; f.inicio = 1e6; f.fin = 1e6; f.ruedo = Vector2(80, 97); f.alturas = llano; m.x = 84.0; j.protegido = 99.0; anda(1.0)
	while f.estado != "avisa": anda(M.PASO)
	anda(0.3, 7.4); while f.estado == "avisa" and f.t < 0.6: anda(M.PASO, -4.4 if m.x > 85.0 else 0.0)
	ok("también con Cornelio", e.usa()); while f.estado in ["avisa", "embiste"]: anda(M.PASO)
	ok("se estrella contra el fantasma", f.estado == "mareado" and not e.vivo and f.x > 82.0, [f.estado, f.x])
	print("FALLOS: ", fallos); quit(fallos)
