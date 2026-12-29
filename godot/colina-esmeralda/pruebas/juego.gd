extends SceneTree
## Reglas de juego sobre un suelo llano: godot --headless --path . -s pruebas/juego.gd
const M := preload("res://guiones/movimiento.gd"); const J := preload("res://guiones/juego.gd")
var fallos := 0
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func nuevo() -> J: var j := J.new(); j.m = M.new(); j.m.terreno = llano; j.punto = 0.0; return j
func llano(_x: float) -> float: return 0.0
func corre(j: J, s: float, d := 0.0, man := false) -> void: for i in roundi(s / M.PASO): j.m.paso(j.objetivo(d), man); j.paso()
func hubo(j: J, q: String) -> bool: return j.sucesos.any(func(s): return s[0] == q)
func _init() -> void:
	var j := nuevo(); for i in 5: j.cosas.append({"tipo": "anillo", "x": 1.0 + i, "y": 0.8, "ida": false})
	corre(j, 2, M.ANDAR); ok("recoge anillos al pasar", j.anillos == 5, j.anillos)
	j = nuevo(); j.anillos = 99; j.cosas.append({"tipo": "anillo", "x": 0.5, "y": 0.8, "ida": false}); corre(j, 0.5, M.ANDAR); ok("100 anillos, una vida", j.vidas == 4 and j.anillos == 100)
	j = nuevo(); j.cosas.append({"tipo": "anillo", "x": 0.0, "y": 4.5, "ida": false}); j.m.pulsa_salto(); corre(j, 1, 0, true); ok("lo que está alto no se coge de un salto normal", j.anillos == 0)
	# enemigo
	j = nuevo(); j.bichos.append({"x": 0.0, "dir": 1.0, "x0": -0.2, "x1": 0.2, "vencido": -1.0}); j.m.y = 3; j.m.suelo = false; var alto := 0.0
	for i in 200:
		j.m.paso(0, false); j.paso()
		if j.vencidos and j.m.vy > 0: alto = maxf(alto, j.m.y)
	ok("pisar vence y rebota", j.vencidos == 1 and j.vidas == 3 and alto > 0.9, alto)
	j = nuevo(); j.anillos = 30; j.bichos.append({"x": 2.0, "dir": 1.0, "x0": 1.9, "x1": 2.1, "vencido": -1.0}); corre(j, 0.6, M.ANDAR)
	ok("de lado quita 20 anillos, no vida", j.anillos == 10 and j.vidas == 3 and j.protegido > 0 and j.sueltos.size() == 12, [j.anillos, j.vidas]); ok("empuja hacia atrás", j.m.vx < 0 or j.m.x < 1.4, j.m.x)
	corre(j, 0.8); var n := j.anillos; j.sueltos[0].x = j.m.x; j.sueltos[0].y = j.m.y + 0.5; j.paso(); ok("se recuperan los caídos", j.anillos == n + 1); corre(j, 5); ok("y los demás desaparecen", j.sueltos.is_empty())
	j = nuevo(); j.bichos.append({"x": 1.5, "dir": 1.0, "x0": 1.4, "x1": 1.6, "vencido": -1.0}); corre(j, 0.6, M.ANDAR); ok("sin anillos cuesta una vida", j.vidas == 2 and j.muerto > 0)
	corre(j, 2, 0); ok("renace en el punto", j.muerto <= 0 and absf(j.m.x) < 0.01 and hubo(j, "renace"), j.m.x)
	j.vidas = 1; j.protegido = 0; j.hiere(1); corre(j, 2); ok("sin vidas sigue con 3 y sin anillos", j.vidas == 3 and j.anillos == 0)
	# bloques
	j = nuevo(); j.m.solidos = PackedVector4Array([Vector4(-1.53, -0.51, 3, 4), Vector4(-0.51, 0.51, 3, 4), Vector4(0.51, 1.53, 3, 4)]); j.bloques = {0: {"tipo": "ladrillo", "usado": false, "gema": true}, 1: {"tipo": "estrella", "usado": false}, 2: {"tipo": "ladrillo", "usado": false}}
	j.m.x = -1.0; j.m.pulsa_salto(); corre(j, 1, 0, true); ok("rompe el ladrillo y sale la gema", hubo(j, "rompe") and j.gemas == 1 and j.m.solidos[0].x > 1e5)
	j.m.x = -0.4; j.m.pulsa_salto(); corre(j, 1, 0, true); ok("pegado al borde da en el bloque que tiene encima", j.bloques[1].usado and is_equal_approx(j.m.solidos[2].x, 0.51), j.m.x)
	corre(j, 1.2); ok("la estrella sale", not j.premio.is_empty()); j.m.x = j.premio.x if not j.premio.is_empty() else 0.0; corre(j, 0.8); ok("y da 30 s de doble salto", j.estrella > 28 and j.m.doble, j.estrella)
	j.m.x = 6; j.m.pulsa_salto(); corre(j, 0.38, 0, true); j.m.pulsa_salto(); alto = 0
	for i in 90: j.m.paso(0, true); j.paso(); alto = maxf(alto, j.m.y)
	ok("el doble salto llega a 3,9 m o más", alto > 3.9, alto); corre(j, 31); ok("se acaba y el bloque se repone", j.estrella == 0 and not j.m.doble and not j.bloques[1].usado)
	# punto de control
	j = nuevo(); for i in 4: j.cosas.append({"tipo": "pieza", "x": 1.0 + i * 0.5, "y": 1.0, "ida": false})
	corre(j, 0.4, M.ANDAR); ok("con menos de 4 piezas no se activa", not j.activo, j.piezas); corre(j, 1.5, M.ANDAR); ok("con las 4, sí", j.activo and j.punto < -4, j.punto)
	print("FALLOS: ", fallos); quit(int(fallos > 0))
