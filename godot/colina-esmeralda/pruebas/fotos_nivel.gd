extends "res://pruebas/fotos.gd"
## Fotos de cualquier nivel de la plantilla en los sitios pedidos: NIVEL=n13 SITIOS=3,17,31@1.5 (x o x@altura) SAL=carpeta … -s pruebas/fotos_nivel.gd -- --como-web
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/%s.scn" % OS.get_environment("NIVEL")).instantiate(); root.add_child(e); await process_frame; e.mandos.tactil = false; e.partida.j.protegido = 0.0
	for s in OS.get_environment("SITIOS").split(","):
		var q := s.split("@"); lleva(float(q[0]), float(q[1]) if q.size() > 1 else 0.0 if false else -99.0); await pasa(0.35); await foto()
	quit()
