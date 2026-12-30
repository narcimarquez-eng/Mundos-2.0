extends SceneTree
## Mide tirones de dibujo: recorre el nivel dos veces y dice qué fotogramas tardan mucho más que sus vecinos (y si justo cambió la luz).
## NIVEL=n21 xvfb-run … --resolution 320x180 -s pruebas/tirones.gd -- --como-web
func _initialize() -> void:
	var e = load("res://escenas/%s.scn" % OS.get_environment("NIVEL")).instantiate(); root.add_child(e); await process_frame; e.set_process(false); e.mandos.visible = false
	for i in 14: await process_frame
	e.set_process(false)
	e.get_viewport().scaling_3d_scale = 0.4; e.get_node("Ambiente/Sol").shadow_enabled = false; e.get_node("Vegetacion").visible = false
	if e.costa:   # quieto en un sitio: lo que cuesta solo el cambio de luz
		var c := [0.0, 0.0]
		for i in 16:
			if i % 2: e.costa._luz(0.3 + i * 0.01)
			var t := Time.get_ticks_usec(); await process_frame; await RenderingServer.frame_post_draw; c[i % 2] += (Time.get_ticks_usec() - t) / 8000.0
		print("pasada quieta: sin cambio %.0f ms, con cambio de luz %.0f ms" % c)
	for pasada in 2:
		var ms := []; var luz := []; var x := 3.0
		while x < e.ficha.meta:
			var antes: float = e.costa.puesto if e.costa else 0.0; var p: Vector3 = e.en_perfil(x); e.seg.coloca(x, p.y, p.z); e.m.x = x; e.encuadra(1.0 / 60.0); luz.append(e.costa != null and e.costa.puesto != antes)
			var t := Time.get_ticks_usec(); await process_frame; await RenderingServer.frame_post_draw; ms.append((Time.get_ticks_usec() - t) / 1000.0); x += 3.0
		var con := []; var sin_ := []; var picos := []
		for i in ms.size():
			(con if luz[i] else sin_).append(ms[i]); var v: Array = ms.slice(maxi(i - 4, 0), i + 5); v.sort()
			if ms[i] > v[v.size() / 2] * 1.6 + 8.0: picos.append("x=%d +%dms%s" % [3 + i * 3, ms[i] - v[v.size() / 2], " luz" if luz[i] else ""])
		con.sort(); sin_.sort(); print("pasada ", pasada, " mediana con luz ", con[con.size() / 2] if con else -1, " (", con.size(), ") sin luz ", sin_[sin_.size() / 2] if sin_ else -1, " picos ", picos)
	quit()
