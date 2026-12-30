extends Node
## Efectos, música y rumor del agua. Todo sale de sonidos/crear.py.
const VOL := {"anillo": -9.0, "salto": -13.0, "nube": -12.0, "golpe": -8.0, "bota": -8.0, "turbo": -7.0, "meta": -3.0, "pieza": -7.0, "chilla": -12.0, "pisoton": -2.0, "rugido": -4.0}
var voces: Array[AudioStreamPlayer] = []; var sig := 0; var tonos := {}
var musica: AudioStreamPlayer; var rio: AudioStreamPlayer; var viento: AudioStreamPlayer; var racha := 0; var ult := -9.0; var t := 0.0

func _ready() -> void:
	for n in ["anillo", "salto", "gema", "corazon", "pieza", "punto", "pisa", "bota", "turbo", "golpe", "rompe", "hiere", "muere", "estrella", "brota", "chapuzon", "nube", "meta", "tirolina", "rayo", "carga", "farol", "eco", "puerta", "campana", "chilla", "pisoton", "rugido", "trueno"]: tonos[n] = load("res://sonidos/%s.ogg" % n)
	for i in 10: var v := AudioStreamPlayer.new(); add_child(v); voces.append(v)
	musica = _bucle("musica", -15.0); rio = _bucle("rio", -60.0); viento = _bucle("viento", -60.0)

func _bucle(n: String, db: float) -> AudioStreamPlayer:
	var s: AudioStreamOggVorbis = load("res://sonidos/%s.ogg" % n); s.loop = true; var p := AudioStreamPlayer.new(); p.stream = s; p.volume_db = db; add_child(p); p.play(); return p

func toca(n: String, tono := 1.0) -> void:
	var v := voces[sig]; sig = (sig + 1) % voces.size(); v.stop(); v.stream = tonos[n]; v.volume_db = VOL.get(n, -6.0); v.pitch_scale = tono; v.play()

func sopla(dt: float, cuanto: float) -> void: viento.volume_db = lerpf(viento.volume_db, linear_to_db(maxf(cuanto * 0.30, 0.0005)), 1.0 - exp(-dt * 5.0))

func apura(si: bool) -> void: create_tween().tween_property(musica, "pitch_scale", 1.14 if si else 1.0, 0.6)

func anillo() -> void:
	racha = racha + 1 if t - ult < 0.7 else 0; ult = t; toca("anillo", pow(2.0, mini(racha, 7) / 12.0))   # sube al encadenarlos

func oye(dt: float, cerca: float, fin: bool) -> void:
	## cerca: 0 lejos del agua, 1 en la orilla.
	t += dt; rio.volume_db = lerpf(rio.volume_db, linear_to_db(maxf(cerca * 0.16, 0.0005)), 1.0 - exp(-dt * 4.0))
	if fin: musica.volume_db = move_toward(musica.volume_db, -60.0, dt * 60.0)
