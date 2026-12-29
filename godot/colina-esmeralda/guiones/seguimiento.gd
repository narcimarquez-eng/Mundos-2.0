extends RefCounted
## Cámara de juego: se adelanta hacia donde corres, no sube en cada salto y acompaña las curvas del camino.

var x := 0.0; var y := 0.0; var z := 0.0; var abre := 0.0   # posición suavizada; abre: 0..1 al correr
var delante := 0.0
var limites := Vector2(-1000, 1000)
var _vx := 0.0; var _vy := 0.0; var _vz := 0.0; var _pisado := 0.0

func coloca(px: float, py: float, pz: float) -> void:
	x = clampf(px, limites.x, limites.y); y = py; z = pz; _pisado = py; delante = 0.0; _vx = 0.0; _vy = 0.0; _vz = 0.0

static func _muelle(v: float, meta: float, vel: float, t: float, dt: float) -> Vector2:
	# amortiguado crítico: llega sin rebotar y no depende de los fotogramas
	var w := 2.0 / t; var d := v - meta; var c := vel + w * d; var e := exp(-w * dt)
	return Vector2(meta + (d + c * dt) * e, (vel - w * c * dt) * e)

func sigue(dt: float, px: float, py: float, pz: float, vx: float, suelo: bool, vmax: float) -> void:
	var r := absf(vx) / vmax
	var meta := signf(vx) * lerpf(1.1, 3.4, smoothstep(0.45, 1.0, r)) if r > 0.12 else delante * 0.0
	delante = lerpf(delante, meta, 1.0 - exp(-dt * (2.6 if r > 0.12 else 0.9)))
	if suelo or py < _pisado: _pisado = py            # en el aire espera a ver dónde cae
	elif py - _pisado > 2.5: _pisado = py - 2.5       # salvo que se vaya a salir del cuadro
	var a := _muelle(x, clampf(px + delante, limites.x, limites.y), _vx, 0.20, dt); x = a.x; _vx = a.y
	a = _muelle(y, _pisado, _vy, 0.34, dt); y = a.x; _vy = a.y
	a = _muelle(z, pz, _vz, 0.5, dt); z = a.x; _vz = a.y
	abre = lerpf(abre, smoothstep(0.65, 1.0, r), 1.0 - exp(-dt * 2.2))
