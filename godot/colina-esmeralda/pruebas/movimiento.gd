extends SceneTree
## godot --headless --path . -s pruebas/movimiento.gd
const M := preload("res://guiones/movimiento.gd"); const C := preload("res://guiones/seguimiento.gd"); const T := preload("res://guiones/mandos.gd")
var fallos := 0
func ok(n: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", n, "  ", d); fallos += int(not v)
func nuevo(h := func(_x): return 0.0) -> M: var m := M.new(); m.terreno = h; m.y = h.call(0.0); return m
func corre(m: M, s: float, v: float, man := false) -> void: for i in roundi(s / M.PASO): m.paso(v, man)
func alto_salto(pulsado: float) -> float:
	var m := nuevo(); m.pulsa_salto(); var a := 0.0
	for i in 200: m.paso(0, i * M.PASO < pulsado); a = maxf(a, m.y)
	return a
func _init() -> void:
	var a := alto_salto(1); var b := alto_salto(0.0); var c := alto_salto(0.15)
	ok("salto completo de 2,35 m", absf(a - 2.35) < 0.05, a); ok("toque corto, menos de 1 m", b < 1.0 and b > 0.5, b); ok("intermedio entre los dos", c > b + 0.2 and c < a - 0.2, c)
	var m := nuevo(); corre(m, 1, M.ANDAR); ok("andar", is_equal_approx(m.vx, M.ANDAR)); corre(m, 1, M.CORRER); ok("correr", is_equal_approx(m.vx, M.CORRER))
	var x := m.x; corre(m, 1, 0); ok("frena en menos de 1 m", m.vx == 0 and m.x - x < 1.0, m.x - x)
	corre(m, 1, M.CORRER); m.paso(-M.CORRER, false); ok("derrapa al girar", m.derrapa); corre(m, 0.35, -M.CORRER); ok("gira en 0,35 s", m.vx < -3, m.vx)
	# borde: salto con retraso
	for r in [[0.07, true], [0.16, false]]:
		m = nuevo(); m.solidos = PackedVector4Array([Vector4(-5, 1, 1, 3)]); m.y = 3; m.x = 0
		while m.suelo: m.paso(M.ANDAR, false)
		corre(m, r[0], M.ANDAR); m.pulsa_salto(); m.paso(M.ANDAR, true); ok("salto %.2f s tras el borde: %s" % [r[0], r[1]], (m.vy > 5) == r[1])
	m = nuevo(); m.y = 1.0; m.suelo = false; m.coyote = 0
	while m.y > 0.35: m.paso(0, false)
	m.pulsa_salto(); var hubo := false
	for i in 30: m.paso(0, true); hubo = hubo or m.vy > 5
	ok("salto pulsado antes de caer no se pierde", hubo)
	# bloques
	m = nuevo(); m.solidos = PackedVector4Array([Vector4(2, 3, 0, 1)]); corre(m, 1.5, M.CORRER); ok("la pared para", is_equal_approx(m.x, 2 - M.RADIO), m.x)
	m.pulsa_salto(); corre(m, 0.3, M.ANDAR, true); corre(m, 0.45, 0.3, true); ok("sube al bloque de 1 m", m.suelo and is_equal_approx(m.y, 1.0), [m.x, m.y])
	m = nuevo(); m.solidos = PackedVector4Array([Vector4(-1, 1, 2.8, 3.8)]); m.pulsa_salto(); var t := 0.0
	for i in 60: m.paso(0, true); t = maxf(t, m.y)
	ok("la cabeza choca con el techo", absf(t + M.ALTO - 2.8) < 0.03, t); ok("y vuelve a bajar", m.suelo or m.vy < 0)
	m = nuevo(); m.solidos = PackedVector4Array([Vector4(0.12, 1, 2.8, 3.8)]); m.pulsa_salto(); t = 0
	for i in 60: m.paso(0, true); t = maxf(t, m.y)
	ok("si roza el canto, pasa", t > 2.2, [t, m.x])
	# cuestas y límites
	for s in [-0.4, 0.4]:
		m = nuevo(func(q): return q * s); var pegado := true
		for i in 300: m.paso(M.CORRER, false); pegado = pegado and m.suelo and absf(m.y - m.x * s) < 0.001
		ok("pegado a la cuesta %.1f" % s, pegado)
	m = nuevo(); m.limites = Vector2(-3, 3); corre(m, 2, M.CORRER); ok("límite del tramo", m.x == 3.0)
	# cámara
	var k := C.new(); k.coloca(0, 0, 0); var p := 0.0
	for i in 180: p += M.CORRER / 60; k.sigue(1.0 / 60, p, 0, 0, M.CORRER, true, M.CORRER)
	ok("la cámara se adelanta al correr", k.x - p > 1.2 and k.x - p < 3.4, k.x - p)
	var k2 := C.new(); k2.coloca(0, 0, 0); p = 0
	for i in 90: p += M.CORRER / 30; k2.sigue(1.0 / 30, p, 0, 0, M.CORRER, true, M.CORRER)
	ok("igual a 30 que a 60 imágenes", absf(k2.x - k.x) < 0.12, k2.x - k.x)
	k.coloca(0, 0, 0); for i in 24: k.sigue(1.0 / 60, 0, 2.3 * sin(i / 24.0 * PI), 0, 0, false, M.CORRER)
	ok("no sube con un salto", absf(k.y) < 0.05, k.y)
	for i in 90: k.sigue(1.0 / 60, 0, 3.3, 0, 0, true, M.CORRER)
	ok("sube al pisar una plataforma", absf(k.y - 3.3) < 0.1, k.y)
	ok("palanca: quieta, paseo, andar, correr", T.velocidad(.1) == 0 and T.velocidad(.3) < 3 and is_equal_approx(T.velocidad(.7), M.ANDAR) and T.velocidad(-1) == -M.CORRER)
	print("FALLOS: ", fallos); quit(int(fallos > 0))
