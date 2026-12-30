extends "res://pruebas/fotos.gd"
## El 1-5 en acción: MITAD=0|1 SAL=carpeta … -s pruebas/fotos_n15.gd -- --como-web
func luz(g: int) -> void: e.plat.enc[g] = 9.0
func cuelga(i: int, s: float) -> void: e.m.columpio = i; e.m.suelo = false; var p: Vector2 = e.m.punta(i, e.m.reloj); e.m.x = p.x; e.m.y = p.y - 1.5; e.seg.coloca(p.x, p.y - 1.5, e.en_perfil(p.x).z); await pasa(s)
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/n15.scn").instantiate(); root.add_child(e); await process_frame; e.mandos.tactil = false; e.partida.j.protegido = 99.0
	if OS.get_environment("MITAD") == "0":
		await pasa(0.3); await foto()
		lleva(11.0); await pasa(0.8); await foto()
		luz(0); lleva(18.7, 2.0); e.m.y = 1.0; await pasa(0.5); await foto()
		await cuelga(0, 0.5); await foto()
	else:
		luz(1); lleva(66.0); await pasa(0.5); await foto()
		luz(2); lleva(112.0, 6.0); await pasa(0.6); luz(2); await foto()
		lleva(156.0); await pasa(0.5); await foto()
		lleva(208.0); await pasa(0.5); await foto()
	quit()
