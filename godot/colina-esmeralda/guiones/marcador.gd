extends Control
## Marcador: vidas, anillos, gemas, piezas azules y lo que queda de estrella. Solo se redibuja cuando algo cambia.
const Mandos := preload("res://guiones/mandos.gd")
const LETRA := preload("res://letra/baloo2-800.woff2")
var titulo := "¡Colina superada!"; var tesoros := 3
var mision := -1.0      # 0..1, lo que llevas andado hacia el faro; -1 si el nivel no tiene
var eco; var jefe; var j; var _antes := []; var salta := 0.0; var aviso := ""; var t_aviso := 0.0; var telon := 0.0

func _ready() -> void: set_anchors_preset(Control.PRESET_FULL_RECT); mouse_filter = Control.MOUSE_FILTER_IGNORE
func di(t: String) -> void: aviso = t; t_aviso = 2.6
func bota() -> void: salta = 1.0

func _process(dt: float) -> void:
	salta = maxf(salta - dt * 5.0, 0.0); t_aviso = maxf(t_aviso - dt, 0.0)
	var meta := 1.0 if j.muerto > 0.0 and j.muerto < 0.45 else 0.0; telon = move_toward(telon, meta, dt * 3.0)
	var a := [j.anillos, j.gemas, j.vidas, j.piezas, j.activo, ceili(j.estrella * 4), salta, ceilf(t_aviso * 30) if t_aviso < 0.4 or t_aviso > 2.4 else 9.0, telon, get_viewport_rect().size, clampf(j.fin, 1.0, 1.8), j.fin > 2.5, jefe.vida if jefe and jefe.dentro() else -1, ceili(eco.carga * 24) if eco and eco.activo else -1, snappedf(mision, 0.004)]
	if a != _antes: _antes = a; queue_redraw()

func _texto(p: Vector2, t: String, tam: float, col := Color.WHITE) -> void:
	draw_string_outline(LETRA, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(tam), int(tam * 0.28), Color(0.05, 0.15, 0.14, 0.9 * col.a)); draw_string(LETRA, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(tam), col)

func _figura(c: Vector2, pts: Array, e: float, col: Color, lleno := true) -> void:
	var v := PackedVector2Array(); for p in pts: v.append(c + Vector2(p[0], p[1]) * e)
	draw_colored_polygon(v, col if lleno else Color(0.05, 0.15, 0.14, 0.5))
	var w := v.duplicate(); w.append(v[0]); draw_polyline(w, Color(0.05, 0.15, 0.14, 0.9) if lleno else Color(1, 1, 1, 0.75), e * 0.13, true)

const GEMA := [[-.55, -.75], [.55, -.75], [1, -.2], [0, 1], [-1, -.2]]
const PIEZA := [[0, -1], [.5, 0], [0, 1], [-.5, 0]]

func corazon(c: Vector2, e: float) -> void:
	var p := []
	for i in 28: var a := TAU * i / 28.0; p.append([pow(sin(a), 3.0), -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16.0])
	_figura(c, p, e, Color(0.96, 0.24, 0.30)); draw_circle(c + Vector2(-.42, -.38) * e, e * 0.17, Color(1, 1, 1, 0.8), true, -1, true)

func _centro(o: Vector2, w: float, y: float, t: String, tam: float, col: Color) -> void: _texto(o + Vector2((w - LETRA.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, int(tam)).x) / 2, y), t, tam, col)

func _draw() -> void:
	var s := get_viewport_rect().size; var e := clampf(minf(s.x * 0.62, s.y) / 460.0, 0.6, 3.0); var x := 26 * e; var y := 34 * e
	corazon(Vector2(x, y), 14 * e); _texto(Vector2(x + 21 * e, y + 10 * e), str(j.vidas), 28 * e)
	x += 78 * e; var r := (12 + salta * 4) * e; draw_arc(Vector2(x, y), r, 0, TAU, 32, Color(0.05, 0.15, 0.14, 0.9), 9 * e, true); draw_arc(Vector2(x, y), r, 0, TAU, 32, Color(1.0, 0.74, 0.13), 5.5 * e, true)
	_texto(Vector2(x + 22 * e, y + 10 * e), str(j.anillos), 28 * e)
	x = 26 * e; y += 42 * e
	for i in 3: _figura(Vector2(x + i * 31 * e, y), GEMA, 11 * e, Color(0.12, 0.80, 0.45) if i < j.gemas else Color(0, 0, 0, 0.25), i < j.gemas)
	if not j.activo and j.piezas > 0:
		for i in 4: _figura(Vector2(x + 160 * e + i * 20 * e, y), PIEZA, 13 * e, Color(0.16, 0.48, 1.0), i < j.piezas)
	if eco and eco.activo:
		var c := Vector2(x + 116 * e, y); var lista: bool = eco.carga >= 1.0; Mandos.fantasma(self, c, 10 * e, Color(0.55, 0.92, 1.0, 1.0 if lista else 0.35)); draw_arc(c, 17 * e, -PI / 2, -PI / 2 + TAU * maxf(eco.carga, 0.02), 32, Color(0.55, 0.92, 1.0, 0.95), 3 * e, true)
	if j.estrella > 0.0:
		y += 42 * e; var c := Vector2(x, y); var p := []
		for i in 10: var a := i * PI / 5; var q := 1.0 if i % 2 == 0 else 0.5; p.append([sin(a) * q, -cos(a) * q])
		if j.estrella > 5.0 or fmod(j.estrella, 0.5) > 0.22: _figura(c, p, 14 * e, Color(1.0, 0.82, 0.2))
		draw_line(c + Vector2(24, 0) * e, c + Vector2(108, 0) * e, Color(0.05, 0.15, 0.14, 0.8), 12 * e); draw_line(c + Vector2(26, 0) * e, c + Vector2(26 + 80 * j.estrella / 30.0, 0) * e, Color(1.0, 0.82, 0.2), 7 * e)
	if jefe and jefe.dentro():
		var w := 34 * e; var x0 := s.x / 2 - w * 2.5; var yb := s.y - 34 * e; _centro(Vector2.ZERO, s.x, yb - 20 * e, "Cornelio", 24 * e, Color(1.0, 0.85, 0.5))
		for i in 6:
			var viva: bool = i < jefe.vida; var c := Vector2(x0 + i * w, yb); draw_circle(c, 12.5 * e, Color(0.05, 0.15, 0.14, 0.9), true, -1, true); draw_circle(c, 9 * e, Color(0.95, 0.22, 0.16) if viva else Color(0.25, 0.25, 0.28), true, -1, true)
	if mision >= 0.0 and j.fin < 0.0:   # el camino al faro
		var w := minf(230 * e, s.x * 0.34); var o := Vector2(s.x * 0.5 - w * 0.5, 30 * e); var p := o + Vector2(w * mision, 0); var os := Color(0.05, 0.15, 0.14, 0.8)
		draw_line(o, o + Vector2(w, 0), os, 8 * e, true); draw_line(o, o + Vector2(w, 0), Color(1, 1, 1, 0.45), 3 * e, true); draw_line(o, p, Color(1.0, 0.80, 0.30), 4 * e, true)
		var f := o + Vector2(w + 13 * e, 6 * e); _figura(f, [[-.55, .9], [-.34, -.7], [.34, -.7], [.55, .9]], 13 * e, Color(0.95, 0.92, 0.86)); draw_rect(Rect2(f + Vector2(-5.2, -3) * e, Vector2(10.4, 6) * e), Color(0.78, 0.22, 0.18)); draw_circle(f + Vector2(0, -13) * e, 5 * e, os, true, -1, true); draw_circle(f + Vector2(0, -13) * e, 3.4 * e, Color(0.45, 0.50, 0.55), true, -1, true)
		_figura(p, [[-.8, .75], [-.85, -.95], [-.35, -.45], [.35, -.45], [.85, -.95], [.8, .75]], 8.5 * e, Color(0.98, 0.60, 0.22))
	if t_aviso > 0.0 and j.fin < 0.0:
		var f := minf(1.0, t_aviso / 0.35); var tam := 34 * e; var an := LETRA.get_string_size(aviso, HORIZONTAL_ALIGNMENT_LEFT, -1, int(tam)).x
		if an > s.x * 0.92: tam *= s.x * 0.92 / an; an = s.x * 0.92
		_texto(Vector2((s.x - an) / 2, maxf(s.y * 0.27, 162 * e) - (1 - f) * 14 * e), aviso, tam, Color(1, 0.95, 0.72, f))
	if j.fin > 1.2:
		var f := smoothstep(1.2, 1.7, j.fin); var w := 330 * e; var h := 262 * e; var o := Vector2(s.x * 0.05 if s.x > s.y * 1.3 else (s.x - w) / 2, maxf((s.y - h) * (0.56 if s.x > s.y * 1.3 else 0.24), 8 * e) + (1 - f) * 24 * e)
		var caja := StyleBoxFlat.new(); caja.bg_color = Color(0.05, 0.20, 0.15, 0.86 * f); caja.set_corner_radius_all(int(20 * e)); caja.border_color = Color(1.0, 0.82, 0.3, f); caja.set_border_width_all(int(3 * e)); draw_style_box(caja, Rect2(o, Vector2(w, h)))
		_centro(o, w, 44 * e, titulo, 31 * e, Color(1, 0.92, 0.55, f)); var y1 := 84 * e
		for q in [["Anillos", str(j.anillos)], ["Gemas", "%d de 3" % j.gemas], ["Secretos", "%d de %d" % [j.secretos, tesoros]], ["Tiempo", "%d:%02d" % [int(j.tiempo) / 60, int(j.tiempo) % 60]]]:
			_texto(o + Vector2(34 * e, y1), q[0], 23 * e, Color(1, 1, 1, f)); var an := LETRA.get_string_size(q[1], HORIZONTAL_ALIGNMENT_LEFT, -1, int(23 * e)).x; _texto(o + Vector2(w - 34 * e - an, y1), q[1], 23 * e, Color(1, 0.95, 0.72, f)); y1 += 34 * e
		if j.fin > 2.5: _centro(o, w, 240 * e, "Salta para jugar otra vez", 20 * e, Color(1, 1, 1, 0.95))
	if telon > 0.0: draw_rect(Rect2(Vector2.ZERO, s), Color(0.05, 0.16, 0.14, telon))
