extends SceneTree
## Partida guionizada con fotos: SAL=carpeta xvfb-run -a godot --path . --rendering-method gl_compatibility --rendering-driver opengl3 --resolution 960x540 --fixed-fps 60 -s pruebas/fotos.gd -- --como-web
# el dibujo se apaga entre foto y foto (necesita --fixed-fps)
var e; var n := 0
func pasa(s: float) -> void: for i in roundi(s * 60): await process_frame
func foto() -> void:
	RenderingServer.render_loop_enabled = true
	for i in (9 if n == 0 else 2): await process_frame      # antes de la primera, el juego se dibuja entero bajo un telón
	await RenderingServer.frame_post_draw; root.get_texture().get_image().save_png("%s/p%d.png" % [OS.get_environment("SAL"), n]); n += 1
	RenderingServer.render_loop_enabled = false
func lleva(x: float, y := -99.0) -> void: e.m.x = x; e.m.y = e.m.apoyo(x, 99.0 if y < -50 else y); e.m.vx = 0; e.m.vy = 0; e.m.suelo = true; e.seg.coloca(x, e.m.y, e.en_perfil(x).z)
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame; var j = e.partida.j; e.mandos.tactil = false
	var q = e.plat; j.protegido = 0.0
	await pasa(0.5); await foto()                                              # 0 salida
	lleva(-16.3, 0.0); await pasa(0.40); await foto()                          # 1 seta trampolín
	lleva(-11.1, 9.0); await pasa(0.3); e.m.x = q.todas[2].x; e.m.y = q.todas[2].y; e.m.suelo = true; await pasa(1.0); await foto()   # 2 noria
	lleva(-5.55, 9.0); await pasa(0.80); await foto()                          # 3 la nube se deshace
	lleva(-2.3, 9.0); e.seg.coloca(-0.5, 4.0, 0.0); await pasa(0.85); await foto()                            # 4 brota el tallo
	lleva(-0.5, 9.0); await pasa(1.4); lleva(2.95, 9.0); await pasa(0.6); await foto()   # 5 arriba del tallo
	lleva(q.todas[8].x, 3.6); await pasa(0.8); await foto()                    # 6 islote
	for u in 8: lleva(-6.9 + u * 0.3, 0.5); await pasa(0.1)
	await pasa(1.5); await foto()
	print(["anillos", j.anillos, "gemas", j.gemas, "piezas", j.piezas, "vidas", j.vidas]); quit()
