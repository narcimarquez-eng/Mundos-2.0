extends "res://pruebas/fotos.gd"
## El 1-1 con teclas de verdad: robo de la campana, puerta con la vida pasada y gema a hombros del fantasma. Con SAL hace fotos.
## godot --headless --path . --fixed-fps 60 -s pruebas/partida_n11.gd
var fallos := 0
func ok(q: String, v: bool, d = "") -> void: print("  bien  " if v else "  FALLA ", q, "  ", d); fallos += int(not v)
func tecla(k: Key, si: bool) -> void: var ev := InputEventKey.new(); ev.physical_keycode = k; ev.pressed = si; Input.parse_input_event(ev)
func va(x: float, s := 12.0) -> bool:
	for i in roundi(s * 60):
		var d: float = x - e.m.x; tecla(KEY_RIGHT, d > 0.12); tecla(KEY_LEFT, d < -0.12)
		if absf(d) < 0.2 and absf(e.m.vx) < 0.4: break
		await process_frame
	tecla(KEY_RIGHT, false); tecla(KEY_LEFT, false); await pasa(0.2); return absf(x - e.m.x) < 0.5
func toque(k: Key, s := 0.1) -> void: tecla(k, true); await pasa(s); tecla(k, false)
func foto_() -> void: if OS.get_environment("SAL"): await foto()
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false; var N: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://niveles/n11/nivel.json"))
	e = load("res://escenas/n11.scn").instantiate(); root.add_child(e); await process_frame; e.mandos.tactil = false; e.demo = false; var j = e.partida.j; var lo: float = N.placas[0][0]; var pu: float = N.puertas[0][0]; var gx: float = N.con_eco[0]
	ok("al empezar no tiene la vida pasada", not e.eco.activo); lleva(N.robo.x - 2.5); tecla(KEY_RIGHT, true); await pasa(1.0); tecla(KEY_RIGHT, false); ok("Cornelio llega", e.partida.t_robo >= 0.0); await pasa(3.0)
	ok("te tira del tejado", e.m.suelo and e.m.y < 1.0, [e.m.x, e.m.y]); await pasa(3.5); ok("y ganas la vida pasada", e.eco.activo)
	await va(lo - 3.0); await va(pu, 4.0); ok("la reja está cerrada", e.m.x < pu - 0.5, e.m.x); await foto_()
	await va(lo); await pasa(0.4); await toque(KEY_C); ok("rebobina", e.rebobina > 0.0); await pasa(0.15); await foto_(); await pasa(0.6); ok("hay fantasma", e.eco.vivo)
	await va(pu - 1.2, 8.0); await pasa(0.2)
	while e.eco.vivo and e.eco.i < e.eco.vida.size(): await process_frame
	await pasa(0.5); await foto_(); await va(pu + 3.0, 4.0); ok("cruza mientras él pisa la losa", e.m.x > pu + 2.0, e.m.x)
	await pasa(5.0); await va(gx - 2.0); await pasa(0.5); await va(gx); await pasa(0.8); await toque(KEY_C); await pasa(0.8); var antes: int = j.gemas
	while e.eco.vivo and e.eco.i < e.eco.vida.size(): await process_frame
	await va(gx - 1.3, 3.0); tecla(KEY_SPACE, true); await pasa(0.12); tecla(KEY_RIGHT, true); await pasa(0.26); tecla(KEY_RIGHT, false); tecla(KEY_SPACE, false); await pasa(0.5); ok("se sube a su fantasma", e.m.soporte == e.eco.k, [e.m.x, e.m.y, e.eco.x]); await foto_()
	tecla(KEY_SPACE, true); await pasa(0.7); tecla(KEY_SPACE, false); ok("y alcanza la gema", j.gemas == antes + 1)
	await pasa(6.0); e.mandos.tactil = true; e.eco.carga = 1.0; var y0: float = e.m.y; var to := InputEventScreenTouch.new(); to.index = 0; to.pressed = true; to.position = e.mandos.sitio_eco(); root.push_input(to, true); await process_frame; await process_frame; ok("el botón táctil rebobina y no salta", e.rebobina > 0.0 and e.mandos.dedo_salto < 0 and e.m.y <= y0 + 0.05)
	to = to.duplicate(); to.pressed = false; root.push_input(to, true); await pasa(1.0); to = to.duplicate(); to.pressed = true; to.position = e.mandos.sitio_salto(); root.push_input(to, true); await pasa(0.15); ok("y el de saltar, salta", not e.m.suelo)
	print("FALLOS: ", fallos); quit(fallos)
