extends "res://pruebas/fotos.gd"
## El 1-1 en acción: MITAD=0|1 SAL=carpeta … -s pruebas/fotos_n11.gd -- --como-web
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/n11.scn").instantiate(); root.add_child(e); await process_frame; e.mandos.tactil = false; var j = e.partida.j
	if OS.get_environment("MITAD") == "0":
		await pasa(0.3); await foto()
		lleva(20.0); await pasa(0.4); await foto()
		lleva(41.0, 0.0); await pasa(1.0); await foto()
		lleva(59.0); await pasa(0.5); await foto()
	else:
		lleva(72.5); await pasa(1.0); await foto()
		await pasa(0.95); await foto(); await pasa(7.0)
		e.partida.t_robo = 9.0; e.eco.activo = true; e.eco.carga = 1.0; lleva(86.0); Input.action_press("ui_right"); e.eco.cinta = []
		for i in 160: e.m.vx = 4.4 if e.m.x < 88.9 else 0.0; await process_frame
		e._eco(); await pasa(3.3); lleva(92.5); await pasa(0.4); await foto()
		j.protegido = 99.0; lleva(119.0, 1.0); await pasa(0.3); await foto()
	quit()
