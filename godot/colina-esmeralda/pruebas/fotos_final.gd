extends "res://pruebas/fotos.gd"
## Como fotos.gd, para la colina, los ríos y la meta.
func hasta(c: Callable) -> void:
	for i in 500:
		await process_frame
		if c.call(): return
	print("no llegó")
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame; var m = e.m; e.mandos.tactil = false; e.partida.j.protegido = 0.0
	for b in e.partida.j.bichos: b.vencido = 1.5
	lleva(25.0, 9.0); await pasa(0.6); await foto()            # 0 arroyo
	lleva(53.5, 3.5); await pasa(0.6); await foto()            # 1 colina
	lleva(60.8, 9.0); await pasa(1.6); await foto()            # 2 bandera y desfiladero
	lleva(67.9, 9.0); await pasa(0.7); await foto()            # 3 islote
	lleva(67.2, 0.2); await pasa(0.6); await foto()            # 4 nenúfares
	lleva(75.6, 9.0); e.partida.j.anillos = 30; m.vx = 4.0; e.demo = true; var corre := func(): e.t = 1.5
	process_frame.connect(corre); await hasta(func(): return m.x > 82.0); await foto()   # 5 ladera
	await hasta(func(): return m.x > 89.2); m.pulsa_salto(); await hasta(func(): return m.x > 93.5); await foto()   # 6 río
	await hasta(func(): return e.partida.j.fin > 2.6 or m.x > 106.0 and m.vx < .2 and m.pulsa_salto()); await foto()    # 7 meta
	print(["anillos", e.partida.j.anillos]); quit()
