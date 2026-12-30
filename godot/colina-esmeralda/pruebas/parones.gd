extends SceneTree
## Busca parones en el aire: salta desde cada punto del nivel, corriendo y andando, y apunta dónde se pierde de golpe la marcha o la subida.
## NIVEL=n21 godot --headless --path . -s pruebas/parones.gd
func _initialize() -> void:
	var e = load("res://escenas/%s.scn" % OS.get_environment("NIVEL")).instantiate(); root.add_child(e); await process_frame; e.set_process(false)
	var m = e.m; var q = e.plat; var x: float = e.INICIO; var r := {}; var saltos := 0; var alturas := [0.0]
	for p in q.todas: alturas.append(p.y)
	while x < e.partida.j.xmeta:
		for v in [7.4, 4.4]:
			for base in [99.0, 0.5]:
				m.x = x; m.y = m.apoyo(x, 99.0 if base > 50.0 else e.en_perfil(x).y + base); m.vx = v; m.vy = 0.0; m.suelo = true; m.saltando = false; m.liana = -1; m.tiro = -1; m.columpio = -1; m.rulo = -1; m.suelta = 0.0; m.coyote = 0.1; m.pista = -1; m.soporte = -1; m.cuesta = 0.0; m.pulsa_salto(); saltos += 1
				for i in 200:
					var ax: float = m.vx; var ay: float = m.vy; var aire: bool = not m.suelo; m.cabezazo = -1; m.paso(v, true); q.despues(); q.sucesos.clear()
					if m.suelo and i > 3: break
					if not aire: continue
					var que := ""
					if m.liana >= 0: que = "liana"
					elif m.tiro >= 0 or m.columpio >= 0 or m.rulo >= 0: break
					elif ax > 2.0 and m.vx < 0.5: que = "pared"
					elif m.cabezazo >= 0 and ay > 1.5: que = "techo"
					if que: var k := "%s x=%.0f y=%.1f" % [que, m.x, snappedf(m.y, 0.5)]; r[k] = r.get(k, 0) + 1; break
		x += 0.15
	print(OS.get_environment("NIVEL"), " saltos ", saltos); var l := r.keys(); l.sort(); for k in l: print("  ", k, " · ", r[k])
	quit()
