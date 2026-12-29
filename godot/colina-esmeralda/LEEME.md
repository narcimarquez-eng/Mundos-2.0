# 1-2 · Colina Esmeralda (muestra visual, Godot 4.8)

Un solo encuadre de ~17 m para aprobar el aspecto del juego. Abre `project.godot` con Godot 4.8 y pulsa F5.
Flechas o A/D para andar, espacio para saltar. No hay más mecánicas a propósito.

| Carpeta | Qué hay |
| --- | --- |
| `escenas/colina.scn` | La escena, ya montada (la genera `guiones/montaje.gd`) |
| `personajes/` | Miko (héroe) y Mariquín (enemiga), copiados de `Enemigos-juveniles-/kit-web/glb` |
| `texturas/` | Fotos de `assets/` pasadas por un filtro pictórico (`blender/texturas.py`) |
| `modelos/` | Lo modelado con Blender (`blender/modelos.py`), rocas y pinsapo de este repositorio, y la siembra |
| `pagina/` | La página web: vídeo en bucle (escritorio) y, al tocarlo, la versión jugable; `pagina/preparar.sh` exporta a `salida/pagina` |

Rehacerlo todo (Python con `bpy`, `scipy`, `pillow`):

```bash
python blender/texturas.py && python blender/modelos.py && python blender/siembra.py
godot --path . --import && godot --path . -s guiones/montaje.gd   # sin --headless: en ese modo las MultiMesh se guardan vacías
```

`modelos/pinsapo.glb` es `glb/arboles/pinsapo.glb` sin compresión meshopt y solo con su nivel medio.
El motor web (Compatibility) trabaja en sRGB: los sombreadores convierten con `L()` y `S()` (`comun.gdshaderinc`), y `ajusta_web()` en `colina.gd` iguala la luz con la de escritorio (Forward+).
