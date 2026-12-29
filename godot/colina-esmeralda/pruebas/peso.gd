extends SceneTree
## Qué pesa de lo que ve la cámara: miles de triángulos y dibujos por grupo, en vista y con sombra.
## godot --headless --path . -s pruebas/peso.gd
func _initialize() -> void:
	var e = load("res://escenas/colina.scn").instantiate(); root.add_child(e); await process_frame
	for x in [0.2, -12.4, 17.0, 33.0, 43.0]:
		e.m.x = x; e.m.y = e.m.apoyo(x, 99 if x < 0 else 0.5); e.seg.coloca(x, e.m.y, e.en_perfil(x).z); await process_frame
		var pl: Array = e.camara.get_frustum(); var n := {}; var tot := 0.0; var som := 0.0; var dib := 0
		for m in e.find_children("*", "GeometryInstance3D", true, false):
			if not m.is_visible_in_tree(): continue
			var me = m.mesh if m is MeshInstance3D else (m.multimesh.mesh if m is MultiMeshInstance3D else null)
			if not me: continue
			var tr := 0.0
			for i in me.get_surface_count(): var a = me.surface_get_arrays(i); tr += (a[12].size() if a[12] else a[0].size()) / 3000.0
			if m is MultiMeshInstance3D: var q: int = m.multimesh.visible_instance_count; tr *= q if q >= 0 else m.multimesh.instance_count
			if m.cast_shadow: som += tr
			var c: AABB = m.global_transform * m.get_aabb(); var fuera := false
			for p in pl:
				if p.distance_to(c.get_center()) > (p.normal.abs()).dot(c.size * 0.5) + m.extra_cull_margin: fuera = true
			if fuera: continue
			var mt = me.surface_get_material(0); var k: String = str(m.name).rstrip("0123456789-_@") + " " + ((mt.shader.resource_path.get_file() if mt is ShaderMaterial else mt.resource_name) if mt else "")
			if not n.has(k): n[k] = [0, 0.0]
			n[k][0] += me.get_surface_count(); n[k][1] += tr; tot += tr; dib += me.get_surface_count()
		print("x %.1f: %d mil triángulos y %d dibujos a la vista; %d mil dan sombra" % [x, tot, dib, som])
		var ks := n.keys(); ks.sort_custom(func(a, b): return n[a][1] > n[b][1])
		for k in ks.slice(0, 24): print("   %6.0f  %3d  %s" % [n[k][1], n[k][0], k])
	quit()
