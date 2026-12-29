# 1-2 · Colina Esmeralda (muestra visual, Godot 4.8)

Un solo encuadre de ~17 m para aprobar el aspecto del juego. Abre `project.godot` con Godot 4.8 y pulsa F5.
Flechas o A/D para andar, Mayús para correr, espacio para saltar (mantener = más alto). También mando y dos pulgares en táctil.
Reglas (siguen `docs/JUEGO-25D.md`): con anillos un golpe te los quita, sin ellos cuesta una vida; 100 anillos, una vida; 3 gemas; las 4 piezas azules encienden el punto de control; la estrella del bloque da doble salto 30 s.

| Carpeta | Qué hay |
| --- | --- |
| `escenas/colina.scn` | La escena, ya montada (la genera `guiones/montaje.gd`) |
| `personajes/` | Miko (héroe) y Mariquín (enemiga), copiados de `Enemigos-juveniles-/kit-web/glb` |
| `texturas/` | Fotos de `assets/` pasadas por un filtro pictórico (`blender/texturas.py`) |
| `modelos/` | Lo modelado con Blender (`blender/modelos.py`), rocas y pinsapo de este repositorio, y la siembra |
| `guiones/` | `movimiento.gd` (física), `seguimiento.gd` (cámara), `mandos.gd` (teclado, mando, táctil), `colina.gd` (los une), `juego.gd` (reglas), `plataformas.gd` (seta trampolín, noria, nubes de cerezo, islote y tallo), `partida.gd` (las pinta), `marcador.gd` |
| `pruebas/` | `godot --headless --path . -s pruebas/movimiento.gd`, `pruebas/juego.gd`, `pruebas/plataformas.gd` y `pruebas/tramo.gd`; `pruebas/fotos.gd` juega sola y saca fotos; `pruebas/peso.gd` mide triángulos y dibujos a la vista (`-- --como-web` para la versión web) |
| `pagina/` | La página web: vídeo en bucle (escritorio) y, al tocarlo, la versión jugable; `pagina/preparar.sh` exporta a `salida/pagina` |

Rehacerlo todo (Python con `bpy`, `scipy`, `pillow`):

```bash
python blender/texturas.py && python blender/modelos.py && python blender/siembra.py
godot --path . --import && godot --path . -s guiones/montaje.gd   # sin --headless: en ese modo las MultiMesh se guardan vacías
```

`modelos/pinsapo.glb` es `glb/arboles/pinsapo.glb` sin compresión meshopt y solo con su nivel medio.
El motor web (Compatibility) trabaja en sRGB: los sombreadores convierten con `L()` y `S()` (`comun.gdshaderinc`), y `ajusta_web()` en `colina.gd` iguala la luz con la de escritorio (Forward+).
Los guiones nuevos hay que añadirlos a `export_files` en `export_presets.cfg`, o la web no los incluye.
La letra del marcador es Baloo 2 (licencia OFL, en `letra/OFL.txt`).
Se juega de izquierda a derecha: empieza en x −19,3 y el punto de control está en x −4,3.
Tramo de la derecha (x 8 a 47): `blender/pistas.py` hace el tobogán, la rampa, las lomas y los loops de terreno, y la flor turbo y escribe `modelos/pistas.json`, que usa la física de `movimiento.gd`. Se prueba en `pruebas/pistas.gd`; fotos con `pruebas/fotos_pistas.gd`.
