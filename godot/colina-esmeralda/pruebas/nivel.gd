extends SceneTree
## Explora solo un nivel de la plantilla, como quien prueba todos los mandos en cada sitio, y dice hasta dónde se llega y qué no se alcanza.
## NIVEL=n13 [DESDE=x HASTA=x] godot --headless --path . -s pruebas/nivel.gd    (las nubes y los nenúfares se dan por quietos)
const GUARDA := ["x", "y", "vx", "vy", "suelo", "saltando", "coyote", "memoria", "soporte", "pista", "cuesta", "rulo", "angulo", "vr", "lanzado", "liana", "suelta", "inercia", "moja", "nada", "tiro", "columpio", "reloj"]
const MANDOS := [[7.4, false, false], [7.4, true, true], [4.4, true, true], [0.0, true, true], [-4.4, false, false], [-4.4, true, true], [1.5, false, false], [0.0, false, false]]   # rumbo, pulsa salto, lo mantiene
func _initialize() -> void:
	var e = load("res://escenas/%s.scn" % OS.get_environment("NIVEL")).instantiate(); root.add_child(e); await process_frame
	var m = e.m; var q = e.plat; var j = e.partida.j; e.set_process(false); var d := OS.get_environment("DESDE"); var h := OS.get_environment("HASTA"); var de := float(d) if d else float(e.INICIO); var a := float(h) if h else float(j.xmeta)
	m.x = de; m.y = m.apoyo(de, e.en_perfil(de).y + 0.5); m.suelo = true; m.soporte = -1
	q.libre = true; var solo_eco: Array = e.ficha.get("con_eco", [])      # puertas abiertas; lo que pide la vida pasada va en su prueba
	var cosas: Array = j.cosas.filter(func(c): return c.x > de + 0.5 and c.x < a and not solo_eco.any(func(x): return absf(x - c.x) < 0.05)); var hechas := {}; var vistos := {}; var cola := {}; var tope := -INF; var pasos := 0; var ini := Time.get_ticks_msec(); var lejos := de
	var gira: bool = q.todas.any(func(p): return p.tipo in ["aspa", "luz"] and p.x > de - 6.0 and p.x < a + 6.0); m.memoria = 0.0; var mece: bool = m.columpios.any(func(p): return p[0] > de - 6.0 and p[0] < a + 6.0)
	var mete := func() -> void:
		var k := Vector4i(floori(m.x / 0.45), floori(m.y / 0.45), signi(roundi(m.vx / 3.0)), (0 if m.suelo else 1) + (2 if m.liana >= 0 else 0) + (4 if m.rulo >= 0 else 0) + 8 * clampi(roundi(m.vy / 6.0), -2, 3) + (64 if m.tiro >= 0 else 0) + (128 * (1 + int(fposmod(q.t, 2.53) / 0.42)) if gira and m.soporte >= 0 else 0) + (2048 * int(fposmod(m.reloj, 4.36) / 1.09) if mece and (m.columpio >= 0 or not m.suelo) and m.columpios.any(func(p): return absf(p[0] - m.x) < 5.0) else 0) + (1 << 15 if m.columpio >= 0 else 0) + (1 << 16) * (Array(q.enc).reduce(func(s_, v): return s_ * 3 + ceili(v / 5.0), 0) % 4096))
		if vistos.has(k): return
		vistos[k] = 1; var s := []; for p in GUARDA: s.append(m.get(p))
		s.append(q.enc.duplicate()); s.append(q.t)
		var c := floori(m.x / 1.5); if not cola.has(c): cola[c] = []
		cola[c].append(s); tope = maxf(tope, c)
	mete.call(); var turno := 0
	while not cola.is_empty() and Time.get_ticks_msec() - ini < 50000:
		turno += 1; var c = cola.keys().max() if turno % 3 else cola.keys()[randi() % cola.size()]   # casi siempre lo más avanzado; a veces, lo que quedó atrás
		var s: Array = cola[c].pop_at(randi() % cola[c].size()); if cola[c].is_empty(): cola.erase(c)
		for o in MANDOS:
			for i in GUARDA.size(): m.set(GUARDA[i], s[i])
			q.t = s[-1]; q.enc = s[-2].duplicate(); q._coloca()
			if o[1]: m.pulsa_salto()
			for i in 26:
				if gira:
					var ap: Vector4 = m.solidos[m.soporte] if m.suelo and m.soporte >= 0 else Vector4.ZERO; q.t += m.PASO; q.corre_luz(); q._coloca(); if m.suelo and m.soporte >= 0 and absf(m.solidos[m.soporte].x - ap.x) < 1.0: m.x += m.solidos[m.soporte].x - ap.x
				m.paso(o[0], o[2]); q.despues(); q.sucesos.clear(); pasos += 1
				if i % 4 == 0: for n in cosas.size(): if not hechas.has(n) and absf(cosas[n].x - m.x) < 0.7 and cosas[n].y > m.y - 0.35 and cosas[n].y < m.y + 1.95: hechas[n] = 1
				if m.rulo >= 0: continue
			lejos = maxf(lejos, m.x)
			if m.x < a + 1.5 and m.x > de - 6.0: mete.call()
		if lejos >= a and hechas.size() == cosas.size(): break
	var faltan := []; for n in cosas.size(): if not hechas.has(n): faltan.append([cosas[n].tipo, snappedf(cosas[n].x, 0.1), snappedf(cosas[n].y, 0.1)])
	print("%s  %s: de %.1f a %.1f, llega a %.1f · recoge %d de %d %s" % ["bien" if lejos >= a and faltan.is_empty() else "FALLA", OS.get_environment("NIVEL"), de, a, lejos, hechas.size(), cosas.size(), faltan]); print("  sitios ", vistos.size(), " pasos ", pasos, " s ", (Time.get_ticks_msec() - ini) / 1000.0); quit()
