extends RefCounted
## Plataformas con vida, sin nodos (se prueban en pruebas/plataformas.gd): seta trampolín, noria, nubes de cerezo, islote volador y tallo que brota.
## Son sólidos de un solo sentido: se atraviesan saltando desde abajo y se pisan por arriba.

const M := preload("res://guiones/movimiento.gd")
const LEJOS := Vector4(1e6, 1e6, 1e6, -1e6)
const SALTO_SETA := 16.6                 # sube unos 4,7 m
const NORIA := Vector2(-8.5, 3.85); const RADIO_NORIA := 2.0; const VUELTA := 0.50   # x y altura sobre el camino; rad/s
const AGUANTA := 0.75; const VUELVE := 2.6; const BROTA := 1.5
# tipo, x, altura, medio ancho; la altura va sobre el camino salvo en islote y hoja (absoluta)
const LISTA := [
	["seta", -16.3, 0.98, 0.62], ["seta", 1.25, 0.98, 0.62],
	["cesta", 0.0, 0.0, 0.62], ["cesta", 1.0, 0.0, 0.62], ["cesta", 2.0, 0.0, 0.62], ["cesta", 3.0, 0.0, 0.62],
	["nube", -5.55, 4.35, 0.72], ["nube", -3.95, 4.25, 0.72],
	["islote", 2.5, 3.35, 0.82],
	["hoja", 1.25, 5.1, 0.70], ["hoja", 2.95, 6.2, 0.70], ["hoja", 4.65, 7.1, 0.70],
	# colina: seta y nubes hacia el primer corazón
	["seta", 51.2, 0.98, 0.62], ["nube", 53.2, 3.45, 0.72], ["nube", 55.0, 3.7, 0.72],
	# desfiladero: por arriba, nubes e islote; abajo, nenúfares y una seta que te devuelve arriba (alturas absolutas)
	["nube", 65.0, 5.15, 0.72], ["islote", 68.0, 5.3, 0.82], ["nube", 71.0, 5.2, 0.72],
	["nenufar", 64.9, -0.24, 0.66], ["nenufar", 67.2, -0.24, 0.66], ["nenufar", 69.4, -0.24, 0.66], ["nenufar", 71.5, -0.24, 0.66], ["seta", 71.5, 0.68, 0.62, 18.4],
	# río del valle
	["nenufar", 91.4, -3.49, 0.66], ["nenufar", 94.5, -3.49, 0.66], ["nenufar", 97.6, -3.49, 0.66],
	["seta", 102.6, 0.98, 0.62], ["nube", 104.4, 3.7, 0.72], ["nube", 106.2, 4.1, 0.72]]
const RIOS := [[27.4, 1.15, -0.55], [68.0, 4.8, -0.35], [94.5, 4.3, -3.6]]   # como en blender/relieve.py: centro, medio ancho, nivel
const ORILLA := 0.3
static func en_rio(x: float) -> int:
	for i in RIOS.size(): if absf(x - RIOS[i][0]) < RIOS[i][1] + ORILLA: return i
	return -1
const TURBOS := [15.3, 21.9, 38.9, 88.95]; const TURBO := 12.5     # flores que te lanzan hacia donde miras
const VAIVEN := 1.25                     # el islote va y viene
const TALLO := Vector4(-1.9, 1.2, 3.9, 99.0)   # pisar aquí (x0, x1, y0, y1) lo hace brotar

var lista: Array = LISTA; var turbos: Array = TURBOS; var rios: Array = RIOS
func rio(x: float) -> int:
	for i in rios.size(): if absf(x - rios[i][0]) < rios[i][1] + ORILLA: return i
	return -1
var m: M; var t := 0.0; var brote := -1.0     # segundos desde que brotó; -1 = aún semilla
var todas: Array[Dictionary] = []
var sucesos: Array[Array] = []
var gasta := []
var faroles: Array = []; var enc := PackedFloat32Array()    # faroles: [x, y, grupo, segundos]; enc: lo que le queda encendido a cada grupo
func corre_luz() -> void: for i in enc.size(): enc[i] = maxf(enc[i] - M.PASO, 0.0)

func prepara(mov: M) -> void:
	m = mov; gasta.resize(turbos.size()); gasta.fill(0.0); for f in faroles: if f[2] >= enc.size(): enc.resize(f[2] + 1)
	for l in lista:
		var p := {"tipo": l[0], "x": l[1], "y": l[2], "w": l[3], "k": m.solidos.size(), "pisada": 0.0, "ida": 0.0, "hunde": 0.0, "fase": l[1], "bote": l[4] if l.size() > 4 and l[4] else SALTO_SETA}
		if l[0] in ["seta", "nube", "tendedero"] and not (l.size() > 5 and l[5]) and rio(l[1]) < 0: p.y += m.terreno.call(l[1])
		if l[0] == "luz": p.g = l[6]
		if l[0] == "aspa": p.r = l[6]; p.fase = l[7]; p.molino = l[8]
		p.x0 = p.x; p.y0 = p.y; todas.append(p); m.solidos.append(LEJOS)
	_coloca()

func _coloca() -> void:
	var eje: float = m.terreno.call(NORIA.x) + NORIA.y
	for p in todas:
		match p.tipo:
			"cesta": var a: float = p.fase * PI / 2 - t * VUELTA; p.x = NORIA.x + cos(a) * RADIO_NORIA; p.y = eje + sin(a) * RADIO_NORIA
			"islote": p.x = p.x0 + sin(t * 0.8) * VAIVEN; p.y = p.y0 + sin(t * 1.3) * 0.12
			"repisa", "luz", "heno", "firme": pass
			"barca": p.x = p.x0 + sin(t * 0.5 + p.x0) * 0.22; p.y = p.y0 + sin(t * 1.15 + p.x0) * 0.20
			"aspa": var a: float = p.fase - t * 0.62; p.x = p.x0 + cos(a) * p.r; p.y = p.y0 + sin(a) * p.r
			"nenufar": p.x = p.x0 + (sin(t * 0.7 + p.x0) * 0.35 if p.get("vaga", p.x0 > 80.0) else 0.0); p.y = p.y0 + sin(t * 1.5 + p.x0) * 0.03
			_: p.y = p.y0
		p.y -= p.hunde
		var hay: bool = p.ida <= 0.0 and (p.tipo != "luz" or enc[p.g] > 0.0) and (p.tipo != "hoja" or brote > BROTA * (p.y0 - 3.6) / 3.5)
		m.solidos[p.k] = Vector4(p.x - p.w, p.x + p.w, 1e6, p.y) if hay else LEJOS

func antes() -> void:
	## Antes de m.paso(): mueve las plataformas y lleva consigo a quien va encima.
	t += M.PASO; corre_luz()
	if brote >= 0.0: brote += M.PASO
	var sobre := {}
	if m.suelo and m.soporte >= 0: for p in todas: if p.k == m.soporte: sobre = p
	var x0: float = sobre.x if sobre else 0.0
	for p in todas:
		var encima: bool = sobre and sobre.k == p.k
		p.hunde = lerpf(p.hunde, (0.03 if p.tipo == "nenufar" else 0.0 if p.tipo in ["repisa", "firme"] else 0.10) if encima and p.tipo not in ["seta", "tendedero"] else 0.0, 0.07)
		if p.has("harto"): p.harto = maxf(p.harto - M.PASO, 0.0)
		if p.tipo == "nube":
			if p.ida > 0.0:
				p.ida -= M.PASO
				if p.ida <= 0.0: p.pisada = 0.0; sucesos.append(["florece", p])
			elif encima or p.pisada > 0.0:
				if p.pisada == 0.0: sucesos.append(["tiembla", p])
				p.pisada += M.PASO
				if p.pisada > AGUANTA: p.ida = VUELVE; sucesos.append(["deshace", p])
	_coloca()
	if sobre: m.x = clampf(m.x + sobre.x - x0, m.limites.x, m.limites.y)

var eco; var placas: Array[Dictionary] = []; var puertas: Array[Dictionary] = []; var libre := false     # libre: puertas siempre abiertas, para el explorador
func pon_puertas(ps: Array, gs: Array) -> void:
	for p in ps: placas.append({"x": p[0], "y": p[1], "g": p[2], "pisada": false})
	for g in gs: puertas.append({"x": g[0], "y": g[1], "g": g[2], "ab": 0.0, "k": m.solidos.size()}); m.solidos.append(Vector4(g[0] - 0.35, g[0] + 0.35, g[1] - 2.0, g[1] + 3.0))

func _esta(x: float, r: float, y0: float, y1: float) -> bool:
	## ¿Hay alguien ahí, Miko o su fantasma?
	return (absf(m.x - x) < r and m.y > y0 and m.y < y1) or (eco != null and eco.vivo and absf(eco.x - x) < r and eco.y > y0 and eco.y < y1)

func _puertas() -> void:
	## Una losa pisada abre las puertas de su grupo; al soltarla se cierran.
	for p in placas:
		var si := _esta(p.x, 0.7, p.y - 0.3, p.y + 0.25)
		if si != p.pisada: p.pisada = si; sucesos.append(["losa", p])
	for g in puertas:
		var si: bool = libre or placas.any(func(p): return p.g == g.g and p.pisada); var antes_: float = g.ab; var en_medio: bool = absf(m.x - g.x) < 0.8 and m.y < g.y + 3.0 and g.ab > 0.5
		g.ab = move_toward(g.ab, 1.0 if si or en_medio else 0.0, M.PASO * (2.6 if si else 1.8))
		if antes_ == 0.0 and g.ab > 0.0: sucesos.append(["puerta", g])
		m.solidos[g.k] = LEJOS if g.ab > 0.55 else Vector4(g.x - 0.35, g.x + 0.35, g.y - 2.0, g.y + 3.0)

func despues() -> void:
	for f in faroles:
		if _esta(f[0], 0.8, f[1] - 1.0, f[1] + 2.6):
			if enc[f[2]] < f[3] - 0.5: sucesos.append(["farol", {"x": f[0], "y": f[1], "g": f[2]}])
			enc[f[2]] = f[3]
	_puertas()
	for i in turbos.size():
		gasta[i] = maxf(gasta[i] - M.PASO, 0.0)
		if gasta[i] == 0.0 and m.suelo and m.rulo < 0 and m.soporte < 0 and m.pista < 0 and absf(m.x - turbos[i]) < 0.5 and absf(m.vx) > 0.5:
			m.vx = signf(m.vx) * maxf(absf(m.vx), TURBO); gasta[i] = 0.6; sucesos.append(["turbo", {"i": i, "x": turbos[i]}])
	if m.suelo and m.soporte >= 0:
		for p in todas:
			if p.k == m.soporte and p.tipo == "heno" and p.get("harto", 0.0) <= 0.0 and m.golpe > 7.0: p.harto = 6.0; sucesos.append(["heno", p])
			if p.k == m.soporte and p.tipo in ["seta", "tendedero"]: m.rebota(p.bote); m.saltando = false; m.golpe = 0.0; sucesos.append(["bota", p])
	if brote < 0.0 and m.suelo and m.x > TALLO.x and m.x < TALLO.y and m.y > TALLO.z: brote = 0.0; sucesos.append(["brota", null])
