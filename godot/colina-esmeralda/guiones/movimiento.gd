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

const TOPE := 14.0            # lo máximo, con tobogán o turbo
const CUESTA := 18.0          # lo que empuja una bajada
const ENTRA := 6.6            # velocidad mínima para que un loop te coja
const PESO_LOOP := 6.5; const EMPUJA_LOOP := 4.0

var pistas: Array = []        # toboganes y rampas: [x0, x1, alturas a paso fijo]; se atraviesan desde abajo
var rulos: Array = []         # loops: [x del centro, y de la base, radio]
var pista := -1; var cuesta := 0.0      # la que se pisa y su pendiente
var rulo := -1; var angulo := 0.0; var vr := 0.0; var lanzado := false

func alto_pista(i: int, px: float) -> float:
	var p: Array = pistas[i]
	if px < p[0] or px > p[1]: return -1e6
	var h: PackedFloat32Array = p[2]; var u: float = (px - p[0]) / (p[1] - p[0]) * (h.size() - 1); var k := mini(int(u), h.size() - 2); return lerpf(h[k], h[k + 1], u - k)

func _mira_pista() -> void:
	pista = -1; cuesta = 0.0
	for i in pistas.size():
		if absf(alto_pista(i, x) - y) < 0.004:
			pista = i; var a := maxf(x - 0.06, pistas[i][0]); var b := minf(x + 0.06, pistas[i][1]); cuesta = (alto_pista(i, b) - alto_pista(i, a)) / (b - a)

func _gira(dt: float, objetivo: float) -> void:
	## Dentro de un loop: pesa al subir y empuja al bajar; con el mando a favor siempre se completa.
	var c: Array = rulos[rulo]; vr -= PESO_LOOP * sin(angulo) * dt
	if objetivo * vr > 0.0: vr += signf(vr) * EMPUJA_LOOP * dt
	vr = clampf(vr, -TOPE, TOPE); angulo += vr / c[2] * dt; memoria -= dt
	x = c[0] + sin(angulo) * c[2]; y = c[1] + (1.0 - cos(angulo)) * c[2]; vx = vr * cos(angulo); vy = 0.0
	if absf(angulo) >= TAU or (angulo * vr <= 0.0 and absf(angulo) < 0.05):
		x = c[0] + signf(vr) * 0.02; y = terreno.call(x); vx = vr; rulo = -1; angulo = 0.0
	elif memoria > 0.0:
		vx = vr * cos(angulo) - sin(angulo) * IMPULSO * 0.8; vy = vr * sin(angulo) + cos(angulo) * IMPULSO * 0.8
		suelo = false; saltando = false; despega = true; memoria = 0.0; coyote = 0.0; rulo = -1; angulo = 0.0
	elif cos(angulo) < 0.2 and absf(vr) < 2.4: vy = vr * sin(angulo); suelo = false; saltando = false; coyote = 0.0; rulo = -1; angulo = 0.0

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
	for i in pistas.size():
		var a := alto_pista(i, px)
		if a <= hasta + minf(absf(vx) * PASO * 1.6, 0.18): h = maxf(h, a)
	return h

func _soporte() -> int:
	for i in solidos.size():
		var s := solidos[i]
		if absf(s.w - y) < 0.002 and x + RADIO * 0.7 > s.x and x - RADIO * 0.7 < s.y: return i
	return -1

func paso(objetivo: float, mantiene: bool) -> void:
	## objetivo: velocidad deseada con su signo. mantiene: el botón de salto sigue pulsado.
	var dt := PASO
	if rulo >= 0: _gira(dt, objetivo); return
	coyote = COYOTE if suelo else coyote - dt
	derrapa = suelo and vx * objetivo < 0.0 and absf(vx) > 3.0
	var a := FRENA
	if not suelo: a = AIRE if objetivo else AIRE * 0.4
	elif vx * objetivo < 0.0: a = GIRA
	elif objetivo and absf(objetivo) > absf(vx): a = ACELERA
	elif objetivo: a = FRENA * 0.4
	if absf(vx) > CORRER + 0.05 and vx * objetivo >= 0.0: a = 2.2 if objetivo else 7.0     # la velocidad ganada se conserva
	if pista >= 0 and suelo:
		if cuesta * vx <= 0.0 and absf(cuesta) > 0.15 and vx * objetivo >= 0.0 and (not objetivo or absf(vx) >= absf(objetivo) - 0.01): a = 0.0   # cuesta abajo se desliza
		vx -= CUESTA * (1.0 if cuesta * vx <= 0.0 else 0.35) * cuesta / (1.0 + cuesta * cuesta) * dt
	vx = clampf(move_toward(vx, objetivo, a * dt), -TOPE, TOPE)
	if memoria > 0.0 and coyote > 0.0:
		vy = IMPULSO + clampf(cuesta * vx, 0.0, 9.0) * 0.45; suelo = false; saltando = true; despega = true; memoria = 0.0; coyote = 0.0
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
	if suelo and pista < 0 and soporte < 0 and absf(vx) >= ENTRA:
		for i in rulos.size():
			var c: float = rulos[i][0]
			if (x < c and nx >= c) or (x > c and nx <= c): rulo = i; angulo = 0.0; vr = vx; x = c; y = rulos[i][1]; derrapa = false; return
	x = nx
	# vertical
	if suelo:
		var h := apoyo(x, y + 0.2)
		if y - h > 0.15 + absf(vx) * dt * (1.2 if pista >= 0 else 0.0):
			vy = clampf(cuesta * vx, 0.0, 10.0) if pista >= 0 else 0.0; lanzado = vy > 3.0; suelo = false; saltando = false
			if lanzado: coyote = 0.0
			pista = -1; cuesta = 0.0
		else: y = h; soporte = _soporte(); _mira_pista()
		return
	soporte = -1; pista = -1; cuesta = 0.0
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
		if ny <= h: ny = h; golpe = -vy; vy = 0.0; suelo = true; saltando = false; y = ny; soporte = _soporte(); _mira_pista()
	y = ny
