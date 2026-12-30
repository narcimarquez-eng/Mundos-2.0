extends "res://pruebas/fotos.gd"
## Fotos de cualquier escenario, repartidas por el recorrido: kit/fotos.sh ID [cuántas]
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/%s.scn" % OS.get_environment("NIVEL")).instantiate(); root.add_child(e); RenderingServer.render_loop_enabled = true; for i in 8: await process_frame
	RenderingServer.render_loop_enabled = false; e.mandos.tactil = false; e.demo = false; e.partida.marcador.visible = false; var k := int(OS.get_environment("CUANTAS"))
	for i in k:
		e.partida.j.protegido = 0.0; var x: float = lerpf(3.0, e.partida.j.xmeta - 1.0, float(i) / maxi(k - 1, 1)); while x < e.partida.j.xmeta and e.m.aguas.any(func(a): return x > a[0] - 0.5 and x < a[1] + 0.5): x += 0.5
		lleva(x, e.en_perfil(x).y + 0.4); await pasa(0.5); await foto()
	quit()
