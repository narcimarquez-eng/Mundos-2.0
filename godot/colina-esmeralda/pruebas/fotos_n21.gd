extends "res://pruebas/fotos.gd"
## Los riscos, sitio por sitio: XS=4,34.3 (o «fin») SAL=carpeta … -s pruebas/fotos_n21.gd -- --como-web
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/n21.scn").instantiate(); root.add_child(e); await process_frame; e.mandos.tactil = false; e.demo = false
	if OS.get_environment("LIMPIA"): e.partida.marcador.visible = false
	for q in OS.get_environment("XS").split(","):
		e.partida.j.protegido = 0.0
		if q == "fin":
			lleva(168.5)
			for i in 200: e.m.vx = 4.0 if e.m.x < 170.0 else 0.0; await process_frame
			print("dato fin ", e.partida.j.fin, " ", e.m.x)
		else: var x := float(q); lleva(x, 8.5 if x == 108.0 else -99.0); await pasa(0.6); print("dato ", x, " ", e.m.x, " ", e.m.y)
		await foto()
	quit()
