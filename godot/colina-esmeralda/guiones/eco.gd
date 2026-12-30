extends RefCounted
## La vida pasada, sin nodos (se prueba en pruebas/eco.gd). Miko vuelve a donde estaba hace cinco segundos y un gato fantasma repite lo que
## acababa de hacer. El fantasma es sólido por arriba, pisa losas, enciende faroles, aplasta enemigos y los distrae.
const M := preload("res://guiones/movimiento.gd")
const DURA := 5.0; const MINIMO := 0.8; const QUEDA := 4.5; const RECARGA := 6.0
const DE_PIE := 1.46; const BOLA := 0.60; const ANCHO := 0.42     # en el aire se hace una bola, para poder subirse a su salto
const LEJOS := Vector4(1e6, 1e6, 1e6, -1e6)
# cada paso guardado: x, y, suelo, en loop, y lo que haga falta para pintarlo
var m: M; var j; var k := -1
var activo := true; var carga := 1.0; var cinta: Array = []
var vivo := false; var vida: Array = []; var i := 0; var queda := 0.0
var x := 0.0; var y := 0.0; var suelo := true; var alto := DE_PIE; var vista = null
var camino: Array = []        # lo que se acaba de rebobinar, para enseñarlo

func prepara(mov: M, juego) -> void: m = mov; j = juego; j.eco = self; k = m.solidos.size(); m.solidos.append(LEJOS)
func olvida() -> void: cinta.clear()

func graba(pinta = null) -> void:
	## Va detrás de m.paso() y j.paso().
	if j.muerto > 0.0 or j.fin >= 0.0: return
	carga = minf(carga + M.PASO / RECARGA, 1.0); cinta.append([m.x, m.y, m.suelo, m.rulo >= 0, pinta])
	if cinta.size() > 1400: cinta = cinta.slice(-600)

func cabe(px: float, py: float) -> bool:
	for s in m.solidos: if py < s.w - 0.06 and py + M.ALTO > s.z + 0.02 and px + M.RADIO > s.x and px - M.RADIO < s.y: return false
	return true

func tramo() -> Array:
	## Los últimos cinco segundos, empezando donde se pueda volver a estar de pie.
	var q := cinta.slice(-roundi(DURA / M.PASO)); var ini := 0; var f = j.jefe
	if f and f.dentro(): while ini < q.size() and (q[ini][0] < f.ruedo.x + 0.6 or q[ini][0] > f.ruedo.y - 0.6): ini += 1
	for n in range(ini, q.size()): if q[n][2] and not q[n][3] and cabe(q[n][0], q[n][1]): return q.slice(n)
	return []

func usa() -> bool:
	if not activo or carga < 1.0 or j.fin >= 0.0: return false
	var q := tramo()
	if q.size() < roundi(MINIMO / M.PASO): return false
	camino = q; vida = q; i = 0; queda = 0.0; vivo = true; alto = DE_PIE; carga = 0.0; cinta = []
	if j.muerto > 0.0: j.rescata()
	m.x = q[0][0]; m.y = q[0][1]; m.vx = 0.0; m.vy = 0.0; m.rulo = -1; m.angulo = 0.0; m.liana = -1; m.tiro = -1; m.columpio = -1; m.pista = -1; m.soporte = -1; m.cuesta = 0.0; m.saltando = false; m.memoria = 0.0; m.coyote = 0.0; m.golpe = 0.0; m.lanzado = false
	m.suelo = absf(m.apoyo(m.x, m.y + 0.05) - m.y) < 0.12; j.aturdido = 0.0; j.protegido = maxf(j.protegido, 1.0)
	if j.jefe and j.jefe.estado == "persigue": j.jefe.x = minf(j.jefe.x, m.x - 7.0)
	_lee(); j.di("eco", m.x, m.y); return true

func acaba() -> void:
	if not vivo: return
	vivo = false; m.solidos[k] = LEJOS; j.di("eco_fin", x, y)

func _lee() -> void: var p: Array = vida[mini(i, vida.size() - 1)]; x = p[0]; y = p[1]; suelo = p[2]; vista = p[4]; m.solidos[k] = LEJOS if p[3] else Vector4(x - ANCHO, x + ANCHO, 1e6, y + alto)

func antes() -> void:
	## Va delante de m.paso(): mueve al fantasma y lleva a quien vaya encima.
	if not vivo or j.muerto > 0.0: return
	var ex := x; var ey := y; var sobre: bool = m.suelo and m.soporte == k
	if i < vida.size():
		i += 1; if i == vida.size(): queda = QUEDA
	else:
		queda -= M.PASO
		if queda <= 0.0: acaba(); return
	alto = move_toward(alto, DE_PIE if suelo else BOLA, 5.0 * M.PASO); _lee()
	if sobre:
		if m.solidos[k].x < 1e5 and cabe(m.x + x - ex, y + alto): m.x += x - ex; m.y = y + alto
		else: m.suelo = false; m.soporte = -1
	if not suelo and y < ey - 0.01:
		for e in j.bichos:
			var b: float = j.base(e); var h: float = j.alto_de(e)
			if e.vencido < 0.0 and absf(e.x - x) < 0.75 and y < b + h and y > b + h * 0.3: j._vence(e)
