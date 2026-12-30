extends SceneTree
## Desde la última nube se sube al techo de la cueva del 1-5 y se recorre entero. godot --headless --path . -s pruebas/techo_n15.gd
func _initialize() -> void:
	var e = load("res://escenas/n15.scn").instantiate(); root.add_child(e); await process_frame; var m = e.m; e.set_process(false)
	var N: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://niveles/n15/nivel.json")); var falta := []
	for a in N.anillos: if a[0] > 107 and a[0] < 134 and a[1] > 12.0: falta.append(Vector2(a[0], a[1]))
	for a in N.corazones: if a[0] > 107 and a[0] < 134: falta.append(Vector2(a[0], a[1]))
	var total := falta.size(); m.x = 104.1; m.y = 11.6; m.suelo = true; m.pulsa_salto(); var bajo := 99.0
	for i in 120 * 8:
		m.paso(7.4, true)
		if m.x > 108.5 and m.x < 134.0: bajo = minf(bajo, m.y)
		falta = falta.filter(func(q): return Vector2(m.x, m.y + 0.8).distance_to(q) > 0.8)
		if m.x > 133.5: break
	print("bien" if total > 0 and falta.is_empty() and bajo > 12.7 else "FALLA", "  llega a ", snappedf(m.x, 0.1), " altura mínima ", bajo, " recoge ", total - falta.size(), " de ", total, " ", falta); quit()
