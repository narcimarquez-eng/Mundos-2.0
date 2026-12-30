extends RefCounted
## Cornelio, el jefe del mundo 1, sin nodos (se prueba en pruebas/jefe.gd). Primero te persigue; luego pelea en un ruedo.
## Fase 1: embiste y se estampa. Fase 2: vuela y cae a plomo, con ondas. Fase 3: todo más rápido y con rayos.
## Solo se le hace daño pisándolo mientras está mareado o clavado.
const M := preload("res://guiones/movimiento.gd")
const ALTO := 1.95; const RADIO := 0.85; const VIDA := 6; const VUELO := 6.2
var m: M; var j      # j: juego.gd
var inicio := 0.0; var fin := 0.0; var ruedo := Vector2.ZERO; var suelo := 0.0     # persecución de inicio a fin; ruedo: paredes
var estado := "oculto"; var t := 0.0; var x := 0.0; var y := 0.0; var vx := 0.0; var vy := 0.0; var dir := 1.0
var vida := VIDA; var turno := 0; var ondas: Array[Dictionary] = []; var rayos: Array[Dictionary] = []; var reloj := 0.0; var intocable := 0.0
var alturas: Callable        # x -> suelo que pisa él (no baja a los ríos)

func fase() -> int: return 1 if vida > 4 else 2 if vida > 2 else 3
func rapido() -> float: return [1.0, 1.0, 1.0, 1.35][fase()]
func pasa(e: String) -> void: estado = e; t = 0.0; j.di("jefe", x, y, e)
func dentro() -> bool: return estado not in ["oculto", "persigue", "vencido", "ido"]
func debil() -> bool: return estado in ["mareado", "clavado"]

func presa() -> float: return j.eco.x if j.eco and j.eco.vivo and j.eco.x > ruedo.x and j.eco.x < ruedo.y else m.x     # prefiere al fantasma

func paso() -> void:
	var dt := M.PASO; t += dt; intocable = maxf(intocable - dt, 0.0)
	if j.muerto > 0.0 or j.fin >= 0.0: return
	match estado:
		"oculto":
			if m.x > ruedo.x + 2.5: x = ruedo.y - 3.0; y = suelo + 9.0; vy = 0.0; dir = -1.0; pasa("llega")
			elif m.x > inicio and m.x < fin - 10.0: x = m.x - 9.5; y = alturas.call(x) + 5.0; dir = 1.0; pasa("persigue")
		"persigue":
			var d := m.x - x; vx = 6.2 + clampf(d - 6.0, -0.8, 5.0)
			if t < 0.7: vx = m.vx
			x += vx * dt; y = lerpf(y, alturas.call(x), 1.0 - exp(-dt * 9.0)); dir = 1.0
			if absf(m.x - x) < RADIO + 0.2 and m.y < y + ALTO and m.y + M.ALTO > y and j.protegido <= 0.0: j.hiere(x); x -= 5.0
			if m.x > fin: pasa("ido")
		"ido":
			y += 9.0 * dt; x += 6.0 * dt
			if t > 1.5: estado = "oculto"; inicio = 1e6
		"llega":
			vy -= 30.0 * dt; y += vy * dt
			if y <= suelo: y = suelo; vy = 0.0; j.di("jefe_golpe", x, y); pasa("ruge")
		"ruge":
			if t > 1.3: _elige()
		"avisa":
			var a := presa(); dir = signf(a - x) if a != x else dir
			if t > 0.95 / rapido(): vx = dir * 9.5 * rapido(); pasa("embiste")
		"embiste":
			x += vx * dt; _toca()
			if j.eco and j.eco.vivo and absf(j.eco.x - x) < RADIO + 0.25 and j.eco.y < y + ALTO * 0.8 and t > 0.05: j.eco.acaba(); j.di("jefe_golpe", x, y); pasa("mareado"); return
			if x < ruedo.x + RADIO or x > ruedo.y - RADIO: x = clampf(x, ruedo.x + RADIO, ruedo.y - RADIO); j.di("jefe_golpe", x, y); pasa("mareado")
		"mareado", "clavado":
			_pisa()
			if t > 3.3 / rapido() and debil(): pasa("espera")
		"espera":
			_toca()
			if t > 0.7 / rapido(): _elige()
		"sube":
			y = move_toward(y, suelo + VUELO, 11.0 * dt); if t < 0.2: _toca()
			if y >= suelo + VUELO: pasa("acecha")
		"acecha":
			x = move_toward(x, clampf(presa(), ruedo.x + 1.2, ruedo.y - 1.2), 7.5 * rapido() * dt); dir = signf(m.x - x) if absf(m.x - x) > 0.3 else dir
			if t > 1.7 / rapido(): pasa("apunta")
		"apunta":
			if t > 0.45: vy = -4.0; pasa("cae")
		"cae":
			vy -= 60.0 * dt; y += vy * dt; _toca()
			if y <= suelo:
				y = suelo; vy = 0.0; j.di("jefe_golpe", x, y)
				for s in [-1.0, 1.0]: ondas.append({"x": x + s, "dir": s, "v": 6.6 * rapido()})
				pasa("clavado")
		"herido":
			if t > 1.0:
				if vida <= 0: pasa("vencido"); rayos.clear(); ondas.clear(); j.di("jefe_fuera", x, y)
				elif vida in [4, 2]: pasa("ruge")
				else: _elige()
	for i in range(ondas.size() - 1, -1, -1):
		var o := ondas[i]; o.x += o.dir * o.v * dt
		if absf(o.x - m.x) < 0.5 and m.y < suelo + 0.65: j.hiere(o.x)
		if o.x < ruedo.x or o.x > ruedo.y: ondas.remove_at(i)
	if dentro() and fase() == 3 and estado != "herido":
		reloj -= dt
		if reloj <= 0.0: reloj = 1.9; rayos.append({"x": clampf(m.x + [0.0, 2.6, -2.6][turno % 3], ruedo.x + 0.5, ruedo.y - 0.5), "t": 0.0}); turno += 1
	for i in range(rayos.size() - 1, -1, -1):
		var r := rayos[i]; var a: float = r.t; r.t += dt
		if a < 1.0 and r.t >= 1.0: j.di("jefe_rayo", r.x, suelo)
		if r.t > 1.0 and r.t < 1.2 and absf(r.x - m.x) < 0.7 and m.y < suelo + 6.0: j.hiere(r.x)
		if r.t > 1.35: rayos.remove_at(i)

var ult := 0
func _elige() -> void:
	ult += 1
	if fase() == 1 or (ult % 2 == 0): pasa("avisa")
	else: pasa("sube")

func _toca() -> void:
	if absf(m.x - x) < RADIO + M.RADIO * 0.6 and m.y < y + ALTO * 0.9 and m.y + M.ALTO > y + 0.1: j.hiere(x)
	elif not m.suelo and m.vy < 0.0 and absf(m.x - x) < RADIO + 0.2 and m.y < y + ALTO + 0.1 and m.y > y + ALTO * 0.5: m.rebota(9.0); m.vx = signf(m.x - x + 0.01) * 6.0; j.di("jefe_duro", m.x, m.y)   # el cuerno no se pisa

func _pisa() -> void:
	if intocable > 0.0 or m.suelo or m.vy >= 0.0 or absf(m.x - x) > RADIO + 0.35 or m.y > y + ALTO or m.y < y + ALTO * 0.3: return
	vida -= 1; intocable = 1.2; m.rebota(10.5); m.vx = signf(m.x - x + 0.01) * 5.0; j.vencidos += int(vida == 0); j.di("jefe_dano", x, y + ALTO)
	for i in 5: j.sueltos.append({"x": x, "y": y + 1.5, "vx": cos(PI * (i + 0.5) / 5) * 3.5, "vy": 6.0, "t": 0.0})
	pasa("herido")

func reinicia() -> void:
	## Al perder una vida se vuelve a la entrada; conserva los golpes que ya le has dado.
	ondas.clear(); rayos.clear(); reloj = 1.0
	if estado == "vencido": return
	if estado != "oculto": estado = "oculto"; t = 0.0; j.di("jefe", x, y, "oculto")
