extends "res://pruebas/fotos.gd"
## Como fotos.gd, para el tramo de toboganes y loops.
func hasta(c: Callable) -> void:
	for i in 400:
		await process_frame
		if c.call(): return
	print("no llegó")
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame; var m = e.m; e.mandos.tactil = false; e.partida.j.protegido = 0.0
	await pasa(0.3); e.demo = true
	var corre := func(): e.t = 1.5
	process_frame.connect(corre)
	lleva(7.2, 3.6); await hasta(func(): return m.x > 11.0); await foto()             # 0 tobogán
	await hasta(func(): return m.rulo >= 0 and m.angulo > 1.3); await foto()           # 1 loop, subiendo
	await hasta(func(): return m.angulo > 3.2); await foto()                           # 2 boca abajo
	await hasta(func(): return m.angulo > 5.3); await foto()                           # 3 bajando
	await hasta(func(): return m.x > 27.2 and not m.suelo); await foto()               # 4 vuelo
	await hasta(func(): return m.x > 34.0); await foto()                               # 5 olas
	await hasta(func(): return m.rulo == 1 and m.angulo > 2.6); await foto()           # 6 loop grande
	await hasta(func(): return m.x > 46.9); await pasa(1.0); await foto()              # 7 final
	print(["anillos", e.partida.j.anillos]); quit()
