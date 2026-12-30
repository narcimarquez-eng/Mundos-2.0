extends "res://pruebas/fotos.gd"
## El 1-4 en acción: MITAD=0|1 SAL=carpeta … -s pruebas/fotos_n14.gd -- --como-web
func vuela(x: float, y: float, vx: float, s: float) -> void: lleva(x, y); e.m.suelo = false; e.m.y = y; e.m.vx = vx; e.seg.coloca(x, y, e.en_perfil(x).z); await pasa(s)
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/n14.scn").instantiate(); root.add_child(e); await process_frame; e.mandos.tactil = false; var j = e.partida.j; var q = e.plat; e.demo = false
	if OS.get_environment("MITAD") == "0":
		await vuela(11.5, 1.0, 0.0, 0.45); await foto()
		await vuela(28.4, 3.0, 0.0, 0.7); await foto()
		lleva(54.0, 5.2); await pasa(0.1); var p: Dictionary = q.todas[0]
		for a in q.todas: if a.tipo == "aspa" and a.x < p.x: p = a
		e.m.x = p.x; e.m.y = p.y; e.m.suelo = true; await pasa(1.1); await foto()
		lleva(68.5, 11.2)
		var i := 0
		while i < 400 and not (j.bichos[2].get("reloj", 0.0) > 2.82 and j.bichos[2].reloj < 2.95): await process_frame; i += 1
		await foto()
	else:
		var l: Array = e.m.tirolinas[0]; await vuela(l[0] + 1.0, e.m.alto_tiro(0, l[0] + 1.0) - e.m.MANO, 5.0, 1.6); print("tiro ", e.m.tiro, " x ", e.m.x); await foto()
		await vuela(159.5, 3.5, 3.0, 0.15); await foto()
		await vuela(181.0, 3.0, 0.0, 1.0); await foto()
		lleva(216.0); await pasa(0.4); await foto()
	quit()
