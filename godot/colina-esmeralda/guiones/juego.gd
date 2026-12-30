extends RefCounted
## Reglas de juego, sin nodos (se prueban en pruebas/juego.gd). Siguen docs/JUEGO-25D.md: con anillos un golpe te los quita,
## sin ellos cuesta una vida; 100 anillos, una vida; 3 gemas por nivel. Lo que pasa se apunta en `sucesos` y partida.gd lo pinta.

const M := preload("res://guiones/movimiento.gd")
const REBOTE := 8.0              # ficha de Mariquín: pisable.reboteMs
const ALTO_BICHO := 0.84; const RADIO_BICHO := 0.50
const SIN_DANO := 1.8; const ESTRELLA := 30.0; const PIERDE := 20; const RENACE := 14.0
const MUERE := 1.7; const REMOJO := 0.95
const PUNTO2 := 59.2; const META := 109.6

var jefe      # jefe.gd, solo en su nivel
var eco       # eco.gd, la vida pasada
var deuda := [3, 0]; var quieto := 0.0     # lo que tenías antes de morir; quieto: segundos sin mando, en una escena
var m: M; var p1 := -INF; var p2 := PUNTO2; var xmeta := META   # p1: control que se toca al pasar (si no, son las cuatro piezas)
var anillos := 0; var gemas := 0; var vidas := 3; var piezas := 0; var vencidos := 0
var punto := -19.3; var activo := false; var activo2 := false
var protegido := 0.0; var estrella := 0.0; var aturdido := 0.0; var muerto := 0.0
var secretos := 0; var tiempo := 0.0; var fin := -1.0      # fin: segundos desde la meta
var rios := []; var orilla := -19.3; var mojado := false    # rios: [centro, medio ancho con orilla, nivel]
var cosas: Array[Dictionary] = []      # tipo (anillo, gema, pieza), x, y (centro), ida
var bichos: Array[Dictionary] = []     # x, dir, x0, x1, vencido (segundos desde el pisotón; -1 si está vivo)
var bloques := {}                      # índice en m.solidos -> {tipo: ladrillo|estrella, gema, usado}
var sueltos: Array[Dictionary] = []    # anillos que se te caen
var premio := {}                       # la estrella, cuando sale del bloque
var sucesos: Array[Array] = []

func di(que: String, x := 0.0, y := 0.0, extra = null) -> void: sucesos.append([que, x, y, extra])

func objetivo(d: float) -> float:
	if fin >= 0.0: return M.ANDAR if m.x < xmeta + 1.0 else 0.0
	return 0.0 if muerto > 0.0 or quieto > 0.0 else (m.vx if aturdido > 0.0 else d)

func paso() -> void:
	## Va justo detrás de m.paso().
	var dt := M.PASO
	if fin >= 0.0: fin += dt; return
	tiempo += dt
	if muerto > 0.0:
		muerto -= dt
		if muerto <= 0.0: _renace()
		return
	quieto = maxf(quieto - dt, 0.0); protegido = maxf(protegido - dt, 0.0); aturdido = maxf(aturdido - dt, 0.0)
	if estrella > 0.0:
		estrella -= dt
		if estrella <= 0.0: estrella = 0.0; di("sin_estrella"); _repone_estrella()
	m.doble = estrella > 0.0
	if m.cabezazo >= 0: _cabezazo(m.cabezazo); m.cabezazo = -1
	_agua()
	if muerto > 0.0: return
	if jefe: jefe.paso()
	_bichos(dt); _sueltos(dt); _premio(dt)
	if p1 > -INF and not activo and m.x >= p1 and m.y > m.terreno.call(p1) - 1.0: activo = true; punto = p1; di("punto"); di("aviso", 0, 0, "¡Punto de control!")
	if m.x >= p2 and punto < p2: punto = p2; activo2 = true; di("punto2"); di("aviso", 0, 0, "¡Punto de control!")
	if m.x >= xmeta and not (jefe and jefe.estado != "vencido"): fin = 0.0; protegido = 0.0; aturdido = 0.0; sueltos.clear(); di("meta", m.x, m.y); return
	for i in cosas.size():
		var c := cosas[i]
		if not c.ida and _toca(c.x, c.y, 0.30): c.ida = true; _coge(c, i)

func _agua() -> void:
	## Caer al agua cuesta como un golpe, pero te devuelve a la orilla.
	for r in rios:
		var d: float = absf(m.x - r[0]) - r[1]
		if d < 0.0 and m.y < r[2] - 0.45:
			mojado = true; m.vx = 0.0; di("agua", m.x, r[2])
			deuda = [vidas, anillos]
			if anillos > 0: var n := mini(anillos, PIERDE); anillos -= n; muerto = REMOJO
			else: vidas -= 1; muerto = MUERE; mojado = false; di("ahogo")
			return
		if d < 0.7: return
	if m.suelo and m.soporte < 0 and m.rulo < 0 and absf(m.y - m.terreno.call(m.x)) < 0.05: orilla = m.x

func _toca(x: float, y: float, r: float) -> bool:
	if m.rulo >= 0: return Vector2(x - m.x + sin(m.angulo) * 0.8, y - m.y - cos(m.angulo) * 0.8).length() < 0.75 + r
	return absf(x - m.x) < M.RADIO + r and y > m.y - r and y < m.y + M.ALTO + r

func _coge(c: Dictionary, i: int) -> void:
	di(c.tipo, c.x, c.y, i)
	match c.tipo:
		"anillo": _suma()
		"gema": gemas += 1; di("aviso", 0, 0, "¡Gema %d de 3!" % gemas)
		"corazon": secretos += 1; vidas += 1; di("aviso", 0, 0, "¡Secreto %d de 3! Una vida más" % secretos)
		"pieza":
			piezas += 1
			if piezas == 4: activo = true; punto = punto if activo2 else -4.3; di("punto"); di("aviso", 0, 0, "¡Punto de control!")

func _suma() -> void:
	anillos += 1
	if anillos % 100 == 0: vidas += 1; di("aviso", 0, 0, "¡Vida extra!")

func _cabezazo(k: int) -> void:
	if not bloques.has(k): return
	var b: Dictionary = bloques[k]; var s := m.solidos[k]; var x := (s.x + s.y) * 0.5
	# lo que esté encima del bloque sale volando
	for e in bichos: if e.vencido < 0.0 and absf(e.x - x) < 0.8 and absf(m.terreno.call(e.x) - s.w) < 0.3: _vence(e)
	if b.tipo == "ladrillo":
		m.solidos[k] = Vector4(1e6, 1e6, 1e6, 1e6); di("rompe", x, s.z, k)
		if b.get("gema", false): cosas.append({"tipo": "gema", "x": x, "y": s.z + 0.5, "ida": true}); _coge(cosas[-1], cosas.size() - 1)
	elif not b.usado:
		b.usado = true; di("golpea", x, s.z, k); premio = {"x": x, "y": s.w + 0.3, "vx": 2.2, "vy": 6.5, "t": 0.0}; di("sale_estrella", x, s.w)
	else: di("tope", x, s.z, k)

func _repone_estrella() -> void:
	for k in bloques: if bloques[k].tipo == "estrella" and bloques[k].usado: bloques[k].usado = false; di("repone", 0, 0, k)

func _premio(dt: float) -> void:
	if premio.is_empty(): return
	premio.t += dt; premio.vy -= 20.0 * dt; premio.x += premio.vx * dt; premio.y += premio.vy * dt
	var h: float = m.terreno.call(premio.x) + 0.55
	if premio.y < h: premio.y = h; premio.vy = 4.2 if premio.t < 2.5 else 0.0; premio.vx *= 0.6 if premio.t < 2.5 else 0.0
	if premio.t > 0.35 and _toca(premio.x, premio.y, 0.35):
		di("estrella", premio.x, premio.y); premio = {}; estrella = ESTRELLA; di("aviso", 0, 0, "¡Doble salto! Pulsa otra vez en el aire")
	elif premio.t > 25.0: premio = {}; di("pierde_estrella"); _repone_estrella()

func alto_de(e: Dictionary) -> float: return e.get("alto", ALTO_BICHO)
func _rayo(e: Dictionary, dt: float) -> void:
	## Nimbo: se para, chisporrotea y suelta un rayo debajo.
	var r: float = e.get("reloj", 0.0); e.reloj = fmod(r + dt, 3.4)
	if r < 2.0 and e.reloj >= 2.0: di("carga", e.x, base(e), bichos.find(e))
	if r < 2.8 and e.reloj >= 2.8: di("rayo", e.x, base(e), bichos.find(e))
	if e.reloj > 2.8 and e.reloj < 3.1 and absf(e.x - m.x) < 0.75 and m.y < base(e): hiere(e.x)

func base(e: Dictionary) -> float: return (e.y if e.has("y") else m.terreno.call(e.x)) + e.get("h", 0.0)
func _vence(e: Dictionary) -> void: e.vencido = 0.0; vencidos += 1; di("pisa", e.x, base(e), bichos.find(e))

func _bichos(dt: float) -> void:
	for e in bichos:
		if e.get("salta", false) and e.vencido < 0.0:
			e.espera = e.get("espera", 1.0) - dt; e.vh = e.get("vh", 0.0) - 20.0 * dt; e.h = maxf(e.get("h", 0.0) + e.vh * dt, 0.0)
			if e.h == 0.0: e.vh = 0.0; if e.espera < 0.0: e.vh = 8.0; e.espera = 1.9
		if e.vencido >= 0.0:
			e.vencido += dt
			if e.vencido > RENACE and absf(e.x - m.x) > 9.0: e.vencido = -1.0; di("vuelve", e.x, 0, bichos.find(e))
			continue
		if e.get("rayo", false): _rayo(e, dt)
		if e.has("pica"):   # Noctul: al tenerte cerca chilla y baja en picado
			var px: float = eco.x if cebo(e.x, e.y) else m.x; e.reloj2 = e.get("reloj2", 3.0) + dt; if e.reloj2 > 3.0 and absf(e.x - px) < 3.6 and (px != m.x or m.y < e.y + 1.0): e.reloj2 = 0.0; e.dir = signf(px - e.x + 0.01); di("chilla", e.x, e.y)
			e.h = -e.pica * sin(PI * clampf((e.reloj2 - 0.35) / 1.3, 0.0, 1.0)) + sin(tiempo * 3.0) * 0.12
		elif e.get("vuela", false) and not e.get("rayo", false): e.h = sin(tiempo * 2.2 + e.x0) * 0.45
		e.x += e.dir * (0.0 if e.get("reloj", 0.0) > 2.0 else 1.5 if e.get("vuela", false) else 0.85 if not e.get("salta", false) else 2.0 if e.h > 0.0 else 0.0) * dt
		if cebo(e.x, base(e)) and absf(eco.x - e.x) > 0.3: e.dir = signf(eco.x - e.x)     # van a por el fantasma
		if e.x > e.x1: e.dir = -1.0
		if e.x < e.x0: e.dir = 1.0
		var y := base(e); var dx := absf(e.x - m.x)
		# el pisotón se mira antes que el daño
		if not m.suelo and m.vy < 0.0 and dx < RADIO_BICHO + 0.25 and m.y < y + e.get("alto", ALTO_BICHO) and m.y > y + e.get("alto", ALTO_BICHO) * 0.35: _vence(e); m.rebota(11.5 if e.get("vuela", false) else REBOTE)
		elif dx < RADIO_BICHO * 0.8 + M.RADIO and m.y < y + e.get("alto", ALTO_BICHO) * 0.75 and m.y + M.ALTO > y: hiere(e.x)

func hiere(desde: float) -> void:
	if protegido > 0.0 or muerto > 0.0: return
	var lado := signf(m.x - desde) if m.x != desde else 1.0
	if anillos == 0:
		deuda = [vidas, anillos]; vidas -= 1; muerto = MUERE; m.vx = 0.0; di("muere", m.x, m.y); return
	var n := mini(anillos, PIERDE); anillos -= n; protegido = SIN_DANO; aturdido = 0.32; m.vx = lado * 4.5; m.vy = 6.0; m.suelo = false; m.saltando = false
	for i in mini(n, 12): sueltos.append({"x": m.x, "y": m.y + 0.9, "vx": cos(PI * (i + 0.5) / mini(n, 12)) * 4.5, "vy": 5.0 + sin(PI * (i + 0.5) / mini(n, 12)) * 3.5, "t": 0.0})
	di("hiere", m.x, m.y, n)

func _sueltos(dt: float) -> void:
	for i in range(sueltos.size() - 1, -1, -1):
		var s := sueltos[i]; s.t += dt; s.vy -= 20.0 * dt; s.x = clampf(s.x + s.vx * dt, m.limites.x, m.limites.y); s.y += s.vy * dt
		var h: float = m.terreno.call(s.x) + 0.33
		if s.y < h: s.y = h; s.vy = absf(s.vy) * 0.6; s.vx *= 0.75
		if s.t > 0.6 and _toca(s.x, s.y, 0.25): di("anillo", s.x, s.y, -1); _suma(); sueltos.remove_at(i)
		elif s.t > 4.5: sueltos.remove_at(i)

func rescata() -> void: vidas = deuda[0]; anillos = deuda[1]; muerto = 0.0; mojado = false; di("rescate", m.x, m.y)
func cebo(ex: float, ey: float) -> bool: return eco != null and eco.vivo and absf(eco.x - ex) < 6.5 and absf(eco.y - ey) < 4.5

func _renace() -> void:
	if eco: eco.acaba(); eco.olvida()
	if vidas <= 0: vidas = 3; anillos = 0; di("aviso", 0, 0, "Sigues desde el " + ("punto de control" if activo or activo2 else "principio"))
	sueltos.clear(); estrella = 0.0; m.rulo = -1; m.liana = -1; m.tiro = -1; m.columpio = -1; if jefe: jefe.reinicia()
	m.angulo = 0.0; m.x = orilla if mojado else punto; m.y = m.terreno.call(m.x); m.vx = 0.0; m.vy = 0.0; m.suelo = true; m.saltando = false; m.memoria = 0.0; protegido = SIN_DANO
	if mojado: mojado = false; di("renace", m.x, m.y); return
	_repone_estrella()
	if not premio.is_empty(): premio = {}; di("pierde_estrella")
	for e in bichos: if e.vencido >= 0.0: e.vencido = -1.0; di("vuelve", e.x, 0, bichos.find(e))
	di("renace", m.x, m.y)
