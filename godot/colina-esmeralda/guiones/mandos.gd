extends Control
## Teclado, mando y pantalla táctil. En táctil: pulgar izquierdo, palanca que aparece donde tocas; derecho, saltar.

signal salto
const M := preload("res://guiones/movimiento.gd")
const RECORRIDO := 62.0
var tactil := false
var dedo := -1; var centro := Vector2.ZERO; var punta := Vector2.ZERO
var dedo_salto := -1
var usados := 0.0            # segundos de uso: la ayuda se borra al aprenderla
var _tecla := false

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT); mouse_filter = Control.MOUSE_FILTER_IGNORE; tactil = DisplayServer.is_touchscreen_available()

func escala() -> float: var s := get_viewport_rect().size; return minf(s.x, s.y) / 460.0
func sitio_salto() -> Vector2: var s := get_viewport_rect().size; return Vector2(s.x - 92 * escala(), s.y - 92 * escala())
func sitio_palanca() -> Vector2: var s := get_viewport_rect().size; return Vector2(104 * escala(), s.y - 92 * escala())

func _input(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		tactil = true
		if e.pressed and not e.canceled:
			if e.position.x < get_viewport_rect().size.x * 0.5:
				if dedo < 0: dedo = e.index; centro = e.position; punta = e.position
			else: dedo_salto = e.index; salto.emit()
		else:
			if e.index == dedo: dedo = -1
			if e.index == dedo_salto: dedo_salto = -1
	elif e is InputEventScreenDrag and e.index == dedo:
		punta = e.position; var r := RECORRIDO * escala(); var d := punta.x - centro.x
		if absf(d) > r: centro.x = punta.x - signf(d) * r      # la palanca sigue al dedo: girar es inmediato

func _notification(q: int) -> void:
	if q == NOTIFICATION_APPLICATION_FOCUS_OUT or q == NOTIFICATION_WM_WINDOW_FOCUS_OUT: dedo = -1; dedo_salto = -1

static func velocidad(v: float) -> float:
	## Recorrido de la palanca (-1..1) a velocidad: poco = paseo, casi a tope = correr.
	var a := absf(v)
	if a < 0.16: return 0.0
	return signf(v) * (lerpf(1.6, M.ANDAR, minf((a - 0.16) / 0.5, 1.0)) if a < 0.82 else M.CORRER)

func objetivo() -> float:
	if dedo >= 0: return velocidad(clampf((punta.x - centro.x) / (RECORRIDO * escala()), -1, 1))
	var p := Input.get_joy_axis(0, JOY_AXIS_LEFT_X)
	if absf(p) > 0.16: return velocidad(p)
	var d := float(_k(KEY_RIGHT) or _k(KEY_D) or Input.is_joy_button_pressed(0, JOY_BUTTON_DPAD_RIGHT)) - float(_k(KEY_LEFT) or _k(KEY_A) or Input.is_joy_button_pressed(0, JOY_BUTTON_DPAD_LEFT))
	return d * (M.CORRER if _k(KEY_SHIFT) or Input.is_joy_button_pressed(0, JOY_BUTTON_X) else M.ANDAR)
func _k(t: Key) -> bool: return Input.is_physical_key_pressed(t)

func mantiene() -> bool:
	return dedo_salto >= 0 or _k(KEY_SPACE) or _k(KEY_UP) or _k(KEY_W) or Input.is_joy_button_pressed(0, JOY_BUTTON_A)

func _process(dt: float) -> void:
	var t := mantiene()
	if t and not _tecla and dedo_salto < 0: salto.emit()
	_tecla = t
	if tactil:
		if dedo >= 0 or dedo_salto >= 0: usados += dt
		queue_redraw()

func _draw() -> void:
	if not tactil: return
	var e := escala(); var reposo := lerpf(0.42, 0.16, clampf(usados / 6.0, 0, 1))
	var c := centro if dedo >= 0 else sitio_palanca(); var f := reposo + (0.2 if dedo >= 0 else 0.0)
	var v := clampf(punta.x - centro.x, -RECORRIDO * e, RECORRIDO * e) if dedo >= 0 else 0.0
	draw_circle(c, 58 * e, Color(0.03, 0.16, 0.12, f * 0.55), true, -1, true); draw_arc(c, 58 * e, 0, TAU, 48, Color(1, 1, 1, f), 2.5 * e, true)
	for s in [-1, 1]: _punta(c + Vector2(s * 40 * e, 0), Vector2(s, 0), 9 * e, Color(1, 1, 1, f))
	draw_circle(c + Vector2(v, 0), 25 * e, Color(1, 1, 1, f + 0.12), true, -1, true)
	c = sitio_salto(); f = reposo + (0.3 if dedo_salto >= 0 else 0.0)
	draw_circle(c, 46 * e, Color(0.03, 0.16, 0.12, f * 0.55), true, -1, true); draw_arc(c, 46 * e, 0, TAU, 48, Color(1, 1, 1, f), 2.5 * e, true); _punta(c, Vector2(0, -1), 17 * e, Color(1, 1, 1, f + 0.12))

func _punta(c: Vector2, d: Vector2, r: float, col: Color) -> void:
	var n := Vector2(-d.y, d.x); draw_colored_polygon(PackedVector2Array([c + d * r, c - d * r * 0.6 + n * r, c - d * r * 0.6 - n * r]), col)
