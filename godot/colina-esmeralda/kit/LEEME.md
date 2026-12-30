# Kit de escenarios

Un escenario es una ficha de texto. De ella salen el relieve, la física, el agua, las cuevas, las plantas, la luz, la cámara, los enemigos y la versión web, y un explorador comprueba que se puede terminar.

## En este juego
1. `kit/nuevo.sh ID ESTILO "Nombre"` — da de alta el escenario y crea `niveles/ID/ficha.json`.
2. Cambia la ficha (piezas y cosas: [niveles/LEEME.md](../niveles/LEEME.md)).
3. `niveles/rehacer.sh ID` — lo construye y lo prueba (medio minuto la costa; algo más de uno los demás).
4. `kit/fotos.sh ID 6` — seis fotos por el recorrido y la portada.
5. `pagina/preparar.sh ID` — versión de navegador en `salida/pagina_ID`.

| Estilo | Escenario |
|---|---|
| `costa_corta` | riscos, mar y faro, corto: el mejor punto de partida; el relieve se inventa solo |
| `costa` | Los Riscos del Faro completo, con el relieve puesto a mano y el barco |
| `pueblo` | tejados al amanecer |
| `cueva` | acantilado, ríos y cueva |
| `viento` | desfiladero, corrientes y tirolinas |
| `noche` | bosque, faroles y luciérnagas |
| `tormenta` | persecución y jefe |

Otra `"semilla"` da otra roca, otras plantas y otros islotes con el mismo recorrido. En los estilos de tierra tiene que quedar al menos un `agua` con `salto`.

## Que se invente solo, con mucho desnivel
`kit/inventa.py ID SEMILLA "Nombre"` escribe la ficha entera: playa, pico a 14-17 m, cueva con camino por dentro y por el techo, pilares, puente natural, lianas, corrientes de aire, setas, toboganes y tirolina, alternados. Luego `niveles/rehacer.sh ID`. Otra semilla, otro escenario (unos 200-250 m). La ficha se puede retocar a mano después.

## En un trabajo nuevo
`kit/lleva.sh /ruta "Nombre del juego"` crea un proyecto de Godot con el kit entero (unos 60 MB) y sin los niveles de este. Dentro se trabaja igual.

Para cambiar de protagonista: `personajes/miko.glb` con las animaciones Idle, Walk, Run, Jump, DoubleJump, Fall, Land, Climb, Crouch, Hit y Victory.

## Hace falta
Godot 4.8 con sus plantillas web, Python con `bpy`, `numpy`, `scipy`, `scikit-image` y `Pillow` (`PY=/ruta/python`), `xvfb-run` y `ffmpeg`.

## Pruebas
`NIVEL=ID godot --headless --path . -s pruebas/parones.gd` dice dónde se corta un salto. `pruebas/tirones.gd` mide congelaciones de imagen.
