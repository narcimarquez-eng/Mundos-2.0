extends "res://pruebas/fotos.gd"
## Victoria y vuelta a empezar, con la escena principal de verdad (mismas opciones que fotos.gd).
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	change_scene_to_file("res://escenas/colina.scn"); await pasa(0.3); e = current_scene; e.mandos.tactil = false
	lleva(109.7); e.partida.j.anillos = 7; await pasa(2.2); await foto(); await pasa(1.4); await foto(); print("anim ", e.anim)
	var antes = e.get_instance_id(); e._salta(); await pasa(1.0); e = current_scene
	print("nueva: ", e.get_instance_id() != antes, " x=", e.m.x, " anillos=", e.partida.j.anillos, " fin=", e.partida.j.fin); await foto(); quit()
