extends RefCounted
## Física del héroe en el plano del camino (x a lo largo, y arriba). No sabe de nodos: se prueba en pruebas/movimiento.gd.
## Se llama siempre con el mismo paso (PASO), para que salte igual a 30 que a 144 imágenes por segundo.

const PASO := 1.0 / 120.0
const ANDAR := 4.4            # m/s sin correr
const CORRER := 7.4
const ACELERA := 24.0
const FRENA := 34.0           # al soltar
const GIRA := 52.0            # al cambiar de sentido
const AIRE := 20.0
const GRAVEDAD := 29.4        # sube 2,35 m en 0,4 s
const IMPULSO := 11.75
const CAE := 1.35             # baja más deprisa de lo que sube
const CORTE := 2.8            # al soltar el salto antes de tiempo
const CAIDA_MAX := 18.0
const COYOTE := 0.10          # aún se puede saltar tras salir de un borde
const MEMORIA := 0.12         # un salto pulsado justo antes de caer no se pierde
const RADIO := 0.28
const ALTO := 1.62
const ESQUINA := 0.24         # si la cabeza roza un canto, se aparta en vez de frenar

var x := 0.0; var y := 0.0; var vx := 0.0; var vy := 0.0
var suelo := true; var saltando := false; var derrapa := false
var coyote := 0.0; var memoria := 0.0
var limites := Vector2(-1000, 1000)
var solidos := PackedVector4Array()   # x0, x1, base, techo
var terreno: Callable                 # x -> altura del camino
var golpe := 0.0                      # velocidad del último aterrizaje; quien lo lee lo pone a 0
var despega := false                  # igual, para el salto
var soporte := -1                     # sólido que se está pisando; -1 es el camino
var cabezazo := -1                    # sólido en el que acaba de dar con la cabeza
var doble := false                    # con la estrella: otro salto en el aire
var en_aire := 0; var voltereta := false

func rebota(v: float) -> void: vy = v; suelo = false; saltando = true; coyote = 0.0; en_aire = 0

func pulsa_salto() -> void: memoria = MEMORIA

func apoyo(px: float, hasta: float) -> float:
	## Lo más alto que hay bajo los pies sin pasar de `hasta`. El camino cuenta siempre.
	var h: float = terreno.call(px)
	for s in solidos:
		if px + RADIO * 0.7 > s.x and px - RADIO * 0.7 < s.y and s.w <= hasta: h = maxf(h, s.w)
	return h

func _soporte() -> int:
	for i in solidos.size():
		var s := solidos[i]
		if absf(s.w - y) < 0.002 and x + RADIO * 0.7 > s.x and x - RADIO * 0.7 < s.y: return i
	return -1

func paso(objetivo: float, mantiene: bool) -> void:
	## objetivo: velocidad deseada con su signo. mantiene: el botón de salto sigue pulsado.
	var dt := PASO
	coyote = COYOTE if suelo else coyote - dt
	derrapa = suelo and vx * objetivo < 0.0 and absf(vx) > 3.0
	var a := FRENA
	if not suelo: a = AIRE if objetivo else AIRE * 0.4
	elif vx * objetivo < 0.0: a = GIRA
	elif objetivo and absf(objetivo) > absf(vx): a = ACELERA
	elif objetivo: a = FRENA * 0.4
	vx = move_toward(vx, objetivo, a * dt)
	if memoria > 0.0 and coyote > 0.0:
		vy = IMPULSO; suelo = false; saltando = true; despega = true; memoria = 0.0; coyote = 0.0
	elif memoria > 0.0 and doble and not suelo and en_aire == 0:
		vy = IMPULSO * 0.9; en_aire = 1; saltando = true; memoria = 0.0; voltereta = true
	if suelo: en_aire = 0
	memoria -= dt
	# horizontal
	var nx := clampf(x + vx * dt, limites.x, limites.y)
	if nx == limites.x or nx == limites.y: vx = 0.0
	for s in solidos:
		if y < s.w - 0.06 and y + ALTO > s.z + 0.02 and nx + RADIO > s.x and nx - RADIO < s.y:
			if x <= s.x and vx > 0.0: nx = s.x - RADIO; vx = 0.0
			elif x >= s.y and vx < 0.0: nx = s.y + RADIO; vx = 0.0
	x = nx
	# vertical
	if suelo:
		var h := apoyo(x, y + 0.2)
		if y - h > 0.15: suelo = false; vy = 0.0; saltando = false
		else: y = h; soporte = _soporte()
		return
	soporte = -1
	var g := GRAVEDAD
	if vy <= 0.0: g *= CAE
	elif saltando and not mantiene: g *= CORTE
	var antes := vy; vy = maxf(vy - g * dt, -CAIDA_MAX)
	var ny := y + (antes + vy) * 0.5 * dt
	if vy > 0.0:
		var cual := -1; var cerca := 9.0; var aparta := x
		for i in solidos.size():
			var s := solidos[i]
			if y + ALTO <= s.z + 0.02 and ny + ALTO > s.z and x + RADIO > s.x and x - RADIO < s.y:
				var d := maxf(maxf(s.x - x, x - s.y), 0.0)      # el bloque que queda más encima
				if d < cerca: cerca = d; cual = i
				if x + RADIO - s.x < ESQUINA: aparta = s.x - RADIO
				elif s.y - (x - RADIO) < ESQUINA: aparta = s.y + RADIO
		if cual >= 0:
			if aparta != x and cerca > 0.0: x = aparta
			else: ny = solidos[cual].z - ALTO; vy = 0.0; cabezazo = cual
		ny = maxf(ny, terreno.call(x))
	else:
		var h := apoyo(x, y + 0.02)
		if ny <= h: ny = h; golpe = -vy; vy = 0.0; suelo = true; saltando = false; y = ny; soporte = _soporte()
	y = ny
