extends "res://pruebas/fotos.gd"
## El 1-3 en movimiento, corriendo siempre a la derecha: MITAD=0|1 SAL=carpeta … -s pruebas/fotos_n13.gd -- --como-web
func hasta(c: Callable) -> void:
	for i in 500:
		await process_frame
		if c.call(): return
	print("no llegó")
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/n13.scn").instantiate(); root.add_child(e); await process_frame; var m = e.m; e.mandos.tactil = false; e.partida.j.protegido = 1e9
	await pasa(0.3); e.demo = true; process_frame.connect(func(): e.t = 1.5; e.partida.j.protegido = 0.05)
	if OS.get_environment("MITAD") == "0":
		lleva(14.5); await pasa(0.5); await foto()                                       # vadear
		lleva(28.0, 0.5); await hasta(func(): return m.liana >= 0 and m.y > 1.8); await foto()   # trepar
		lleva(47.5, 5.0); await hasta(func(): return m.x > 53.6); await foto()            # entrar en la poza
	else:
		lleva(146.5); await hasta(func(): return m.nada and m.x > 151.0); await foto()    # nadar
		lleva(170.5); await hasta(func(): return m.rulo >= 0 and m.angulo > 2.2); await foto()   # loop delante de la casa
		lleva(186.5); await hasta(func(): return e.partida.j.fin >= 0.0); await pasa(1.6); await foto()   # meta
	quit()
