extends "res://pruebas/fotos.gd"
## Cornelio en acción: MITAD=0|1 SAL=carpeta … -s pruebas/fotos_n16.gd -- --como-web
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	e = load("res://escenas/n16.scn").instantiate(); root.add_child(e); await process_frame; e.mandos.tactil = false; var j = e.partida.j; var f = j.jefe
	if OS.get_environment("MITAD") == "0":
		e.demo = false; await pasa(0.2); lleva(13.0); e.m.vx = 7.4; Input.action_press("ui_right")
		for i in 200: e.m.vx = 7.4; await process_frame
		print("dato ", f.estado, " ", f.x, " yo ", e.m.x); await foto(); Input.action_release("ui_right")
		await entra(f); await hasta(f, "ruge", 0.6); await foto()
		await hasta(f, "embiste", 0.35); await foto()
		await hasta(f, "mareado", 0.6); await foto()
	else:
		await entra(f); f.vida = 4; await hasta(f, "ruge", 0.1); await hasta(f, "apunta", 0.2); j.protegido = 99.0; await foto()
		await hasta(f, "clavado", 0.22); j.protegido = 0.05; await foto()
		j.protegido = 99.0; j.vidas = 9; f.vida = 2; await hasta(f, "avisa", 0.1); await pasa(1.2)
		for i in 300: if not f.rayos.is_empty() and f.rayos[0].t > 1.03: break
		await foto()
		f.vida = 0; f.pasa("herido"); await pasa(4.6); await foto()
	quit()
func entra(f) -> void: f.inicio = 1e6; f.estado = "oculto"; e.partida.j.protegido = 99.0; lleva(f.ruedo.x + 3.5); await pasa(0.3)
func hasta(f, q: String, s: float) -> void:
	for i in 1500:
		if f.estado == q and f.t >= s: return
		await process_frame
	print("dato no llega a ", q, " está en ", f.estado)
