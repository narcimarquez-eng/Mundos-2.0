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
const BORDE := 0.55           # si faltan estos metros para llegar arriba, se sube
const TECHO := 2.5            # desde este ancho, un sólido es techo: frena poco a poco en vez de cortar el salto
const RADIO := 0.28
const ALTO := 1.62
const ESQUINA := 0.24         # si la cabeza roza un canto, se aparta en vez de frenar

const TOPE := 14.0            # lo máximo, con tobogán o turbo
const CUESTA := 18.0          # lo que empuja una bajada
const ENTRA := 6.6            # velocidad mínima para que un loop te coja
const PESO_LOOP := 6.5; const EMPUJA_LOOP := 4.0

const HONDO := 0.95           # con el agua por el pecho se nada
const VADEA := 0.68; const NADA := 3.3; const BRAZADA := 4.7; const FLOTA := 7.0; const HUNDE := 1.9
const TREPA := 3.6
var aguas: Array = []         # [x0, x1, nivel]
var moja := 0.0; var nada := false; var chapuza := 0.0; var brazada := false     # chapuza: velocidad al entrar; quien la lee la pone a 0
var lianas: Array = []        # [x de la pared, pie, cima, lado de la pared (1 derecha)]
var liana := -1; var suelta := 0.0; var trepando := 0.0; var inercia := 0.0      # inercia: lo que aún sube al coger una liana de un salto

const SOPLA := 7.2; const MANO := 1.74; const TIRO := 11.0
var vientos: Array = []       # corrientes que suben: [x0, x1, pie, cima]; arriba te sostienen
var viento := -1
var tirolinas: Array = []     # [x0, y0, x1, y1, comba]; se cogen al vuelo y se baja hacia x1
var tiro := -1; var colgado := false      # colgado: acaba de cogerla; quien lo lee lo apaga

func alto_tiro(i: int, px: float) -> float:
	var l: Array = tirolinas[i]; var u := clampf((px - l[0]) / (l[2] - l[0]), 0.0, 1.0); return lerpf(l[1], l[3], u) - 4.0 * l[4] * u * (1.0 - u)

func _cuelga() -> bool:
	if suelo or suelta > 0.0: return false
	for i in tirolinas.size():
		var l: Array = tirolinas[i]
		if x > l[0] - 0.1 and x < l[2] - 1.5 and absf(y + MANO - alto_tiro(i, x)) < 0.26: tiro = i; vx = maxf(vx, 3.0); vy = 0.0; saltando = false; coyote = 0.0; colgado = true; return true
	return false

func _desliza(dt: float) -> void:
	var l: Array = tirolinas[tiro]; vx = move_toward(vx, TIRO, 9.0 * dt); x += vx * dt; memoria -= dt
	var antes_ := y; y = alto_tiro(tiro, x) - MANO; vy = (y - antes_) / dt
	if memoria > 0.0: vy = IMPULSO * 0.9; saltando = true; despega = true; memoria = 0.0; tiro = -1; suelta = 0.35
	elif x > l[2] - 0.5: vx *= 0.75; vy = 3.0; tiro = -1; suelta = 0.5

func _sopla() -> void:
	viento = -1
	for i in vientos.size(): var v: Array = vientos[i]; if x > v[0] and x < v[1] and y > v[2] - 0.3 and y < v[3] + 0.4: viento = i

const ASE := 1.5
var columpios: Array = []     # lianas que se balancean: [x, y del nudo, largo, amplitud, fase]
var columpio := -1; var reloj := 0.0
func angulo_col(i: int, cuando: float) -> float: var c: Array = columpios[i]; return c[3] * sin(cuando * 2.95 / sqrt(c[2]) + c[4])
func punta(i: int, cuando: float) -> Vector2: var c: Array = columpios[i]; var a := angulo_col(i, cuando); return Vector2(c[0] + sin(a) * c[2], c[1] - cos(a) * c[2])

func _ase() -> bool:
	if suelo or suelta > 0.0: return false
	for i in columpios.size():
		var p := punta(i, reloj)
		if absf(p.x - x) < 0.55 and y + ASE > p.y - 0.5 and y + ASE < p.y + 1.3: columpio = i; saltando = false; coyote = 0.0; colgado = true; _balancea(PASO); return true
	return false

func _balancea(dt: float) -> void:
	var p := punta(columpio, reloj); var a := punta(columpio, reloj - dt); x = p.x; y = p.y - ASE; vx = (p.x - a.x) / dt; vy = (p.y - a.y) / dt; memoria -= dt
	if memoria > 0.0: vx *= 1.25; vy = maxf(vy * 0.5, 0.0) + IMPULSO * 0.88; saltando = true; despega = true; memoria = 0.0; columpio = -1; suelta = 0.5

func _moja() -> void:
	var antes_ := moja; moja = 0.0
	for a in aguas: if x >= a[0] and x <= a[1] and y < a[2]: moja = a[2] - y
	nada = moja > HONDO
	if antes_ <= 0.0 and moja > 0.0: chapuza = maxf(absf(vy), 1.0)

func _agarra(objetivo: float) -> bool:
	if suelta > 0.0: return false
	for i in lianas.size():
		var l: Array = lianas[i]
		if objetivo * l[3] > 0.0 and absf(x - l[0] + l[3] * (RADIO + 0.03)) < 0.10 and y > l[1] - 0.2 and y < l[2] - 0.15:
			liana = i; inercia = maxf(vy, 0.0); suelo = false; saltando = false; vx = 0.0; vy = 0.0; pista = -1; soporte = -1; cuesta = 0.0; coyote = 0.0; return true
	return false

func _trepa(dt: float, objetivo: float) -> void:
	## En una liana: hacia la pared se sube, hacia fuera se baja, y con el salto te sueltas.
	var l: Array = lianas[liana]; x = l[0] - l[3] * (RADIO + 0.03); vx = 0.0; memoria -= dt
	var d: float = signf(objetivo) * l[3] if absf(objetivo) > 0.3 else 0.0; trepando = d * TREPA * (1.35 if absf(objetivo) > ANDAR + 0.1 else 1.0); inercia = maxf(inercia - GRAVEDAD * dt, 0.0); y += maxf(trepando, inercia) * dt
	if memoria > 0.0 and d <= 0.0: vx = -l[3] * 5.2; vy = IMPULSO * 0.85; saltando = true; despega = true; memoria = 0.0; liana = -1; suelta = 0.35
	elif y >= l[2]: y = l[2] + 0.01; vy = 6.2; vx = l[3] * 3.0; liana = -1; suelta = 0.3; memoria = 0.0
	elif d < 0.0 and y <= apoyo(x, l[1] + 0.3): y = apoyo(x, l[1] + 0.3); suelo = true; vy = 0.0; liana = -1; suelta = 0.3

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

func _tapado(s: Vector4, falta: float) -> bool:   # ¿hay algo encima del borde que impida subir?
	for q in solidos: if q != s and q.z < 1e5 and q.z < s.w + ALTO and q.w > s.w + 0.05 and q.x < x + 0.9 and q.y > x - 0.9 and y + ALTO + falta > q.z: return true
	return false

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
	var dt := PASO; reloj += dt
	if rulo >= 0: _gira(dt, objetivo); return
	suelta = maxf(suelta - dt, 0.0); _moja()
	if tiro >= 0: _desliza(dt); return
	if columpio >= 0: _balancea(dt); return
	if not columpios.is_empty() and _ase(): return
	if not vientos.is_empty(): _sopla()
	if not tirolinas.is_empty() and _cuelga(): return
	if liana >= 0: _trepa(dt, objetivo); return
	if not lianas.is_empty() and _agarra(objetivo): return
	if moja > 0.15:
		objetivo = clampf(objetivo, -NADA, NADA) if nada else objetivo * VADEA
		if absf(vx) > absf(objetivo) + 0.1: vx *= exp(-dt * 3.5)
	coyote = COYOTE if suelo else coyote - dt
	if viento >= 0:
		if suelo and pista < 0: suelo = false; soporte = -1; vy = 2.5; saltando = false
		if vientos[viento][3] - y < 0.9: coyote = COYOTE      # arriba del todo se puede saltar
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
	if memoria > 0.0 and nada:      # cerca de la superficie se sale de un salto; más hondo, una brazada
		memoria = 0.0; coyote = 0.0; suelo = false; pista = -1; soporte = -1
		if moja < 1.5: vy = IMPULSO; saltando = true; despega = true
		else: vy = BRAZADA; saltando = false; brazada = true
	elif memoria > 0.0 and coyote > 0.0:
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
			var falta := s.w - y
			var encima: bool = not suelo and vx * objetivo > 0.0 and falta < BORDE and vy > -9.0 and not _tapado(s, falta)      # por poco: se encarama sin perder la marcha
			if encima: vy = maxf(vy, sqrt(2.0 * GRAVEDAD * (falta + 0.04))); saltando = false
			if x <= s.x and vx > 0.0: nx = s.x - RADIO; vx = vx if encima else 0.0
			elif x >= s.y and vx < 0.0: nx = s.y + RADIO; vx = vx if encima else 0.0
	if suelo and pista < 0 and soporte < 0 and absf(vx) >= ENTRA:
		for i in rulos.size():
			var c: float = rulos[i][0]
			if (x < c and nx >= c) or (x > c and nx <= c): rulo = i; angulo = 0.0; vr = vx; x = c; y = rulos[i][1]; derrapa = false; return
	x = nx
	# vertical
	if saltando and nada and vy < 0.0: saltando = false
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
	if moja > 0.6 and not saltando:
		g = FLOTA
		if vy < -HUNDE: g = -60.0 if vy < -HUNDE - 0.6 else 0.0
	if viento >= 0:
		var quiere := clampf((vientos[viento][3] - y) * 3.0, -2.0, SOPLA)
		g = 0.0 if vy <= quiere else GRAVEDAD
		if vy < quiere: vy = move_toward(vy, quiere, 60.0 * dt)
	if vy > 0.0:
		for s in solidos:
			if s.y - s.x > TECHO and s.z < 1e5 and y + ALTO <= s.z + 0.02 and x + RADIO > s.x and x - RADIO < s.y: vy = minf(vy, sqrt(2.0 * GRAVEDAD * 1.6 * maxf(s.z - y - ALTO, 0.0)) + 0.2)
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
