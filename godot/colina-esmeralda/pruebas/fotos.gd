extends SceneTree
## Partida guionizada con fotos: SAL=carpeta xvfb-run -a godot --path . --rendering-method gl_compatibility --rendering-driver opengl3 --resolution 960x540 --fixed-fps 60 -s pruebas/fotos.gd -- --como-web
# el dibujo se apaga entre foto y foto (necesita --fixed-fps)
var e; var n := 0
func pasa(s: float) -> void: for i in roundi(s * 60): await process_frame
func foto() -> void:
	RenderingServer.render_loop_enabled = true
	for i in 2: await process_frame
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s/p%d.png" % [OS.get_environment("SAL"), n]); n += 1
	RenderingServer.render_loop_enabled = false
func lleva(x: float, y := -99.0) -> void: e.m.x = x; e.m.y = e.m.apoyo(x, 99.0 if y < -50 else y); e.m.vx = 0; e.m.vy = 0; e.m.suelo = true; e.seg.coloca(x, e.m.y, e.en_perfil(x).z)
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame; var j = e.partida.j; e.mandos.tactil = false
	await pasa(0.5); await foto()                                   # 0 inicio, con la bandera apagada
	lleva(-2.35, 0.5); await pasa(0.2); e.m.pulsa_salto(); e.demo = true; e.t = 100; await pasa(0.24); await foto()   # 1 rompe el ladrillo
	await pasa(1.0); lleva(-1.33, 0.5); e.m.pulsa_salto(); await pasa(0.75); await foto()                         # 2 sale la estrella
	await pasa(1.6); lleva(j.premio.x if not j.premio.is_empty() else 0.0, 0.5); await pasa(0.5); await foto()                         # 3 doble salto activo
	lleva(5.2, 0.5); j.bichos[0].x = 5.1; j.bichos[0].dir = 1; e.m.y += 2.5; e.m.suelo = false; await pasa(0.42); await foto()  # 4 pisotón
	for q in 8: lleva(-4.9 - q * 0.3, 0.5); await pasa(0.1)
	await pasa(0.35); await foto()                                  # 5 las 4 piezas vuelan a la bandera
	lleva(-4.0, 0.5); await pasa(1.6); await foto()                # 6 bandera encendida
	j.anillos = 27; lleva(-15.0, 0.6); j.bichos[1].x = -14.6; await pasa(0.35); await foto()   # 7 golpe con anillos
	print(["anillos", j.anillos, "gemas", j.gemas, "piezas", j.piezas, "vidas", j.vidas, "vencidos", j.vencidos]); quit()
